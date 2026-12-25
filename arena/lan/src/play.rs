//! One authoritative stream of accepted moves. Only guest events cross the network.
use super::protocol::{allowed, Command, Fault, Result, ResultAck};
use super::readiness::Listener;
use super::session::Worker;
use super::toss::{receive, Table};
use super::wire::{self, Wire};
use serde_json::json;
use std::net::SocketAddr;
use std::time::{Duration, Instant};

const PING_EVERY: Duration = Duration::from_secs(4);
const SILENT: Duration = Duration::from_secs(10);

pub(crate) fn publish(ui: &Worker, w: &mut Wire, table: &mut Table, resumed: bool) -> Result<()> {
    if table.news(0) || resumed {
        ui.emit(table.event(0, resumed)?)?;
    }
    if table.news(1) || resumed {
        w.send(table.kind(), &table.event(1, resumed)?)?;
    }
    Ok(())
}

fn apply(ui: &Worker, w: &mut Wire, table: &mut Table, seat: usize, cmd: Command) -> Result<()> {
    if matches!(cmd, Command::Sync {}) {
        return if seat == 0 {
            ui.emit(table.event(0, false)?)
        } else {
            w.send(table.kind(), &table.event(1, false)?)
        };
    }
    match table.apply(seat, cmd) {
        Ok(()) => publish(ui, w, table, false),
        Err(Fault::Internal) => Err(Fault::Internal),
        Err(e) if seat == 0 => ui.warn(e),
        Err(e) => w.json(wire::REJECT, &e),
    }
}

pub(crate) fn run(ui: &Worker, w: &mut Wire, host: Option<(&Listener, &mut Table)>) -> Result<()> {
    let guest = host.is_none();
    let mut sent_ack = None;
    let result = connected(ui, w, host, &mut sent_ack);
    // A poll followed immediately by lan_close can stop the worker while
    // waiting or queueing a later event. Try the receipt before BYE. A stopped
    // worker never waits for the socket to become writable.
    if guest && ui.stopped() && !matches!(result, Err(Fault::Offline | Fault::Timeout)) {
        let _ = flush_ack(ui, w, &mut sent_ack);
    }
    if !matches!(result, Err(Fault::Offline | Fault::Timeout | Fault::Closed)) {
        let _ = w.send(wire::BYE, &[]);
    }
    result
}

// One confirmation per round per link. After a reconnect the new link must
// confirm its own resumed state, even if the previous write seemed successful.
fn flush_ack(ui: &Worker, w: &mut Wire, sent: &mut Option<ResultAck>) -> Result<()> {
    if let Some(ack) = ui.take_ack() {
        if *sent != Some(ack) {
            w.json(wire::RESULT_ACK, &ack)?;
            *sent = Some(ack);
        }
    }
    Ok(())
}

fn connected(
    ui: &Worker,
    w: &mut Wire,
    mut host: Option<(&Listener, &mut Table)>,
    sent_ack: &mut Option<ResultAck>,
) -> Result<()> {
    let mut next_ping = Instant::now() + PING_EVERY;
    let mut waiting: Option<Instant> = None;
    let mut serial = 0u32;
    let mut heard = Instant::now();
    while !ui.stopped() {
        if let Some((_, table)) = host.as_mut() {
            if let Some(due) = table.due() {
                // Chỉ xử thua khi đường truyền còn sống sau lúc hết giờ. Đứt mạng thì đồng hồ dừng.
                if heard >= due {
                    table.expire()?;
                    publish(ui, w, table, false)?;
                } else if waiting.is_none() && Instant::now() >= due {
                    next_ping = due;
                }
            }
        }
        if let Some((listener, _)) = host.as_ref() {
            if let Ok((s, SocketAddr::V4(addr))) = listener.accept() {
                if allowed(*addr.ip()) {
                    Wire::full(s, ui.stop());
                }
            }
        }
        let mut idle = true;
        if w.readable()? {
            idle = false;
            let (kind, mut body) = w.read()?;
            heard = Instant::now();
            match kind {
                wire::BYE => return Err(Fault::Closed),
                wire::PING if body.len() == 4 => w.send(wire::PONG, &body)?,
                wire::PONG if body[..] == serial.to_be_bytes() => {
                    if let Some(sent) = waiting.take() {
                        // Latency samples are optional; never drop a state for a sample.
                        ui.sample(sent.elapsed().as_millis() as u32);
                    }
                }
                wire::STATE | wire::TOSS if host.is_none() => {
                    let ack = receive(kind, &body).ok_or(Fault::Protocol)??;
                    ui.enqueue(std::mem::take(&mut *body), ack)?;
                }
                wire::RESULT_ACK => {
                    let (_, table) = host.as_mut().ok_or(Fault::Protocol)?;
                    let ack: ResultAck = wire::decode(&body)?;
                    if let Some(ack) = table.acknowledge(ack)? {
                        ui.event(json!({"kind":"resultAck","round":ack.round,
                            "rev":ack.rev,"winner":ack.winner}))?;
                    }
                }
                wire::REJECT if host.is_none() => ui.warn(wire::decode(&body)?)?,
                wire::COMMAND => {
                    let (_, table) = host.as_mut().ok_or(Fault::Protocol)?;
                    apply(ui, w, table, 1, wire::decode(&body)?)?;
                }
                _ => return Err(Fault::Protocol),
            }
        }
        let command = ui.command();
        // A rematch queued immediately after poll must not overtake the ack.
        if host.is_none() {
            flush_ack(ui, w, sent_ack)?;
        }
        if let Some(cmd) = command {
            idle = false;
            // Local-only cable-pull test. A remote command can never trigger it.
            if matches!(cmd, Command::Drop {}) {
                return Err(Fault::Offline);
            }
            if let Some((_, table)) = host.as_mut() {
                apply(ui, w, table, 0, cmd)?;
            } else {
                w.json(wire::COMMAND, &cmd)?;
            }
        }
        if let Some(sent) = waiting {
            if sent.elapsed() >= SILENT {
                if let Some((_, table)) = host.as_mut() {
                    table.hold(sent);
                }
                return Err(Fault::Timeout);
            }
        } else if Instant::now() >= next_ping {
            serial = serial.wrapping_add(1);
            waiting = Some(Instant::now());
            w.send(wire::PING, &serial.to_be_bytes())?;
            next_ping = Instant::now() + PING_EVERY;
        }
        if idle {
            if let Some((listener, _)) = host.as_ref() {
                listener.arm(false)?;
            }
            let due = host.as_ref().and_then(|(_, table)| table.due());
            let next = due.map_or(next_ping, |due| due.min(next_ping));
            let wake = waiting.map_or(next, |sent| sent + SILENT);
            match w.wait(wake) {
                Err(Fault::Closed) if ui.stopped() => break,
                result => result?,
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::duel::Duel;
    use crate::protocol::Style;
    use crate::Session;
    use serde_json::Value;
    use std::net::{Ipv4Addr, TcpListener, TcpStream};
    use zeroize::Zeroizing;

    const LEFT: Duration = Duration::from_millis(400);

    /// Chủ phòng thật, khách đi trước và chỉ còn `LEFT`.
    fn hosting() -> (Session, SocketAddr) {
        let socket = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).unwrap();
        let addr = socket.local_addr().unwrap();
        let host = Session::spawn(move |ui| {
            let (stream, _) = socket.accept().unwrap();
            socket.set_nonblocking(true).unwrap();
            let mut w = Wire::accept(stream, ui.stop(), false, &Zeroizing::new([7; 32]))?;
            let listener = Listener::new(socket, ui.stop(), 1)?;
            let decks = ["meo".into(), "ai-hoi".into()];
            let mut table = Duel::start(decks, 1, [Style::default(); 2])?;
            table.leave(1, LEFT);
            let mut table = Table::Duel(Box::new(table));
            ui.online();
            publish(ui, &mut w, &mut table, false)?;
            run(ui, &mut w, Some((&listener, &mut table)))
        });
        (host.unwrap(), addr)
    }
    fn dial(addr: SocketAddr, stop: &super::super::readiness::Stop) -> Wire {
        let stream = TcpStream::connect(addr).unwrap();
        let key = Zeroizing::new([7; 32]);
        Wire::connect(stream, stop, Some(&key), None).unwrap().0
    }
    /// Lý do hết ván mà phiên này nhận được trong `wait`.
    fn reason(s: &mut Session, wait: Duration) -> Option<(Value, Duration)> {
        let start = Instant::now();
        while start.elapsed() < wait {
            let Some(raw) = s.poll() else {
                std::thread::sleep(Duration::from_millis(2));
                continue;
            };
            let e: Value = serde_json::from_slice(raw.as_bytes()).unwrap();
            assert_ne!(e["kind"], "error", "{e}");
            if e["kind"] == "state" && e["packet"]["state"]["winner"] == 0 {
                return Some((e["packet"]["state"]["reason"].clone(), start.elapsed()));
            }
        }
        None
    }

    #[test]
    fn a_silent_player_loses_on_both_screens_as_soon_as_time_is_up() {
        let (mut host, addr) = hosting();
        let mut guest = Session::spawn(move |ui| {
            let mut w = dial(addr, ui.stop());
            ui.online();
            run(ui, &mut w, None)
        })
        .unwrap();
        for s in [&mut host, &mut guest] {
            // Sớm hơn nhịp ping thường 4 giây.
            let (why, took) = reason(s, Duration::from_secs(3)).expect("phải hết giờ");
            assert!(
                why == "time" && took < Duration::from_secs(2),
                "{why} {took:?}"
            );
        }
    }
    #[test]
    fn nobody_loses_on_time_over_a_dead_link() {
        let (mut host, addr) = hosting();
        let stop = Default::default();
        // Khách treo: đã nhận bàn, giữ đường truyền nhưng không đáp ping.
        let mut dead = dial(addr, &stop);
        assert_eq!(dead.read().unwrap().0, wire::STATE);
        assert_eq!(reason(&mut host, Duration::from_secs(3)), None);
        assert_eq!(dead.read().unwrap().0, wire::PING);
        // Khách tỉnh lại thì lúc đó mới xử.
        dead.send(wire::PONG, &1u32.to_be_bytes()).unwrap();
        assert!(reason(&mut host, Duration::from_secs(1)).is_some());
    }
}
