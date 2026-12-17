//! Loopback-only adapter. The LAN DLL owns game authentication and reconnects.
//! Unity passes one command over stdin and owns this process via the same pipe.
//! The manual lab protocol is separate and cannot talk to Unity sessions.
use anyhow::{bail, ensure, Result};
use data_encoding::HEXLOWER;
use iroh::endpoint::{presets, Connection, RecvStream, SendStream};
use iroh::{Endpoint, EndpointId};
use std::io::{BufRead, Read, Write};
use std::net::Ipv4Addr;
use std::process::ExitCode;
use std::time::Duration;
use subtle::ConstantTimeEq;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use tokio::task::JoinSet;
use tokio::time::timeout;

const LOCAL: Ipv4Addr = Ipv4Addr::LOCALHOST;
const STARTUP: Duration = Duration::from_secs(20);
const HANDSHAKE: Duration = Duration::from_secs(5);
const MAX_PEERS: usize = 4;
const MAX_STREAMS: usize = 4;
const USAGE: &str = "iroh-tunnel --stdio | host <LAN_PORT> | join <TICKET> <LOCAL_PORT>";

#[derive(Clone, Copy)]
enum Protocol {
    Lab,
    // The endpoint ID is discoverable, so require an independent bearer
    // capability *before* any TCP dial. The LAN code never enters this process.
    Unity([u8; 32]),
}

impl Protocol {
    fn alpn(&self) -> &'static [u8] {
        match self {
            Self::Lab => b"meme-duel/tunnel/0",
            Self::Unity(_) => b"meme-duel/tunnel/1",
        }
    }

    fn hello(&self) -> &[u8] {
        match self {
            Self::Lab => &[0x4d],
            Self::Unity(secret) => secret,
        }
    }

    async fn authenticate(self, mut reader: impl tokio::io::AsyncRead + Unpin) -> Result<()> {
        let mut bytes = [0; 32];
        let received = &mut bytes[..self.hello().len()];
        reader.read_exact(received).await?;
        ensure!(bool::from(self.hello().ct_eq(received)), "unauthorized");
        Ok(())
    }
}

enum Command {
    Host(u16),
    Join(EndpointId, u16),
}

fn command(input: impl BufRead) -> Result<(Command, Protocol)> {
    let mut line = String::new();
    input.take(160).read_line(&mut line)?;
    let line = line.strip_prefix('\u{feff}').unwrap_or(&line);
    let line = line
        .strip_suffix('\n')
        .ok_or_else(|| anyhow::anyhow!("expected newline"))?;
    let line = line.strip_suffix('\r').unwrap_or(line);
    if let Some(port) = line.strip_prefix("host ") {
        ensure!(port.bytes().all(|b| b.is_ascii_digit()), "invalid port");
        let port = port.parse()?;
        ensure!(port != 0, "invalid port");
        let mut secret = [0; 32];
        getrandom::fill(&mut secret).map_err(|_| anyhow::anyhow!("random unavailable"))?;
        Ok((Command::Host(port), Protocol::Unity(secret)))
    } else if let Some(ticket) = line.strip_prefix("join ") {
        ensure!(ticket.len() == 128 && ticket.is_ascii(), "invalid ticket");
        let mut bytes = [0; 64];
        HEXLOWER
            .decode_mut(ticket.as_bytes(), &mut bytes)
            .map_err(|_| anyhow::anyhow!("invalid ticket"))?;
        let id = ticket[..64].parse()?;
        Ok((
            Command::Join(id, 0),
            Protocol::Unity(bytes[32..].try_into()?),
        ))
    } else {
        bail!(USAGE)
    }
}

#[tokio::main(worker_threads = 2)]
async fn main() -> ExitCode {
    let args: Vec<_> = std::env::args().skip(1).collect();
    if args == ["--stdio"] {
        // Release the stdin lock before starting the EOF monitor.
        let request = command(std::io::stdin().lock());
        let Ok((request, protocol)) = request else {
            let _ = writeln!(std::io::stdout(), "error");
            return ExitCode::FAILURE;
        };
        // Tokio's stdin can block runtime shutdown after a failed dial. Use a
        // detached reader instead, and cancel startup too if Unity disappears.
        let (stop, closed) = tokio::sync::oneshot::channel();
        std::thread::spawn(move || {
            let _ = std::io::stdin().read(&mut [0]);
            let _ = stop.send(());
        });
        tokio::select! {
            biased;
            _ = closed => ExitCode::SUCCESS,
            _ = run_stdio(request, protocol) => ExitCode::FAILURE,
        }
    } else if run_lab(&args).await.is_err() {
        eprintln!("Failed to start or continue the tunnel. Usage: {USAGE}");
        ExitCode::FAILURE
    } else {
        ExitCode::SUCCESS
    }
}

async fn run_stdio(request: Command, protocol: Protocol) -> Result<()> {
    // Never print diagnostic chains containing remote addresses or tickets.
    let Ok(Ok(tunnel)) = timeout(STARTUP, start(request, protocol)).await else {
        writeln!(std::io::stdout(), "error")?;
        bail!("startup failed")
    };
    tunnel.ready(protocol)?;
    tunnel.serve(protocol).await
}

async fn run_lab(args: &[String]) -> Result<()> {
    let request = match args.iter().map(String::as_str).collect::<Vec<_>>()[..] {
        ["host", port] => Command::Host(port.parse()?),
        ["join", ticket, port] => Command::Join(ticket.parse()?, port.parse()?),
        _ => bail!(USAGE),
    };
    let tunnel = timeout(STARTUP, start(request, Protocol::Lab)).await??;
    tunnel.ready(Protocol::Lab)?;
    tunnel.serve(Protocol::Lab).await
}

enum Tunnel {
    Host(Endpoint, u16),
    Join(Endpoint, TcpListener, Connection),
}

async fn start(request: Command, protocol: Protocol) -> Result<Tunnel> {
    match request {
        Command::Host(port) => {
            ensure!(port > 0, "invalid port");
            let ep = Endpoint::builder(presets::N0)
                .alpns(vec![protocol.alpn().to_vec()])
                .bind()
                .await?;
            ep.online().await;
            Ok(Tunnel::Host(ep, port))
        }
        Command::Join(ticket, port) => {
            let ep = Endpoint::bind(presets::N0).await?;
            // Dial before opening the port, including in fixed-port lab mode.
            // The LAN handshake timeout is
            // shorter than a cold network discovery and relay negotiation.
            let conn = ep.connect(ticket, protocol.alpn()).await?;
            let listener = TcpListener::bind((LOCAL, port)).await?;
            Ok(Tunnel::Join(ep, listener, conn))
        }
    }
}

impl Tunnel {
    fn ready(&self, protocol: Protocol) -> Result<()> {
        let mut out = std::io::stdout().lock();
        match (self, protocol) {
            (Self::Host(ep, _), Protocol::Lab) => writeln!(out, "ticket: {}", ep.id())?,
            (Self::Host(ep, _), Protocol::Unity(secret)) => {
                writeln!(out, "ready {}{}", ep.id(), HEXLOWER.encode(&secret))?
            }
            (Self::Join(_, listener, _), Protocol::Lab) => {
                writeln!(out, "listening on {}", listener.local_addr()?)?
            }
            (Self::Join(_, listener, _), Protocol::Unity(_)) => {
                writeln!(out, "ready {}", listener.local_addr()?.port())?
            }
        }
        out.flush()?;
        Ok(())
    }

    async fn serve(self, protocol: Protocol) -> Result<()> {
        match self {
            Self::Host(ep, port) => host(ep, port, protocol).await,
            Self::Join(ep, listener, conn) => join(ep, listener, conn, protocol).await,
        }
    }
}

async fn host(ep: Endpoint, port: u16, protocol: Protocol) -> Result<()> {
    let mut peers = JoinSet::new();
    loop {
        tokio::select! {
            _ = peers.join_next(), if !peers.is_empty() => (),
            incoming = ep.accept() => {
                let Some(incoming) = incoming else { bail!("endpoint closed") };
                if peers.len() >= MAX_PEERS {
                    incoming.refuse();
                    continue;
                }
                let Ok(accepting) = incoming.accept() else { continue };
                peers.spawn(async move {
                    if let Ok(Ok(conn)) = timeout(HANDSHAKE, accepting).await {
                        serve_peer(conn, port, protocol).await;
                    }
                });
            }
        }
    }
}

async fn serve_peer(conn: Connection, port: u16, protocol: Protocol) {
    if matches!(protocol, Protocol::Lab) {
        tokio::spawn(report(conn.clone()));
    }
    let mut streams = JoinSet::new();
    // Don't retain idle, unauthenticated peers indefinitely.
    let first = timeout(Duration::from_secs(15), conn.accept_bi()).await;
    let Ok(Ok((send, mut recv))) = first else {
        return;
    };
    if !matches!(
        timeout(HANDSHAKE, protocol.authenticate(&mut recv)).await,
        Ok(Ok(()))
    ) {
        return;
    }
    streams.spawn(to_lan(port, send, recv));
    loop {
        tokio::select! {
            _ = streams.join_next(), if !streams.is_empty() => (),
            result = conn.accept_bi() => {
                let Ok((send, mut recv)) = result else { break };
                if streams.len() < MAX_STREAMS {
                    streams.spawn(async move {
                        if matches!(timeout(HANDSHAKE, protocol.authenticate(&mut recv)).await, Ok(Ok(()))) {
                            to_lan(port, send, recv).await;
                        }
                    });
                }
            }
        }
    }
}

async fn to_lan(port: u16, send: SendStream, recv: RecvStream) {
    if let Ok(Ok(tcp)) = timeout(HANDSHAKE, TcpStream::connect((LOCAL, port))).await {
        pipe(tcp, send, recv).await;
    }
}

async fn open_stream(conn: &Connection, protocol: Protocol) -> Result<(SendStream, RecvStream)> {
    let (mut send, recv) = conn.open_bi().await?;
    send.write_all(protocol.hello()).await?;
    Ok((send, recv))
}

async fn join(
    ep: Endpoint,
    listener: TcpListener,
    conn: Connection,
    protocol: Protocol,
) -> Result<()> {
    let ticket = conn.remote_id();
    let mut streams = JoinSet::new();
    if matches!(protocol, Protocol::Lab) {
        tokio::spawn(report(conn.clone()));
    }
    let mut current = Some(conn);
    loop {
        let tcp = tokio::select! {
            _ = streams.join_next(), if !streams.is_empty() => continue,
            result = listener.accept() => result?.0,
        };
        if streams.len() >= MAX_STREAMS {
            continue;
        }
        // A failed re-dial must not terminate the adapter: the LAN client
        // keeps retrying through its 45-second recovery window.
        if current.is_none() {
            let Ok(Ok(next)) = timeout(HANDSHAKE, ep.connect(ticket, protocol.alpn())).await else {
                continue;
            };
            if matches!(protocol, Protocol::Lab) {
                tokio::spawn(report(next.clone()));
            }
            current = Some(next);
        }
        if let Some(active) = &current {
            match timeout(HANDSHAKE, open_stream(active, protocol)).await {
                Ok(Ok((send, recv))) => {
                    streams.spawn(pipe(tcp, send, recv));
                }
                _ => {
                    active.close(0u32.into(), b"redial");
                    current = None;
                }
            }
        }
    }
}

async fn pipe(tcp: TcpStream, mut send: SendStream, mut recv: RecvStream) {
    let _ = tcp.set_nodelay(true);
    let (mut r, mut w) = tcp.into_split();
    let up = async {
        let _ = tokio::io::copy(&mut r, &mut send).await;
        let _ = send.finish();
    };
    let down = async {
        let _ = tokio::io::copy(&mut recv, &mut w).await;
        let _ = w.shutdown().await;
    };
    // Allow final buffered events in the opposite direction to drain, but
    // never pin a stream slot forever after a unilateral disconnect.
    tokio::pin!(up, down);
    tokio::select! {
        _ = &mut up => { let _ = timeout(HANDSHAKE, down).await; }
        _ = &mut down => { let _ = timeout(HANDSHAKE, up).await; }
    }
}

/// Prints the selected path whenever its kind changes, plus RTT every 10 s:
/// the numbers the two-network test needs.
async fn report(conn: Connection) {
    let mut last = "";
    let mut tick = tokio::time::interval(Duration::from_secs(1));
    let mut n = 0u32;
    while conn.close_reason().is_none() {
        tick.tick().await;
        let paths = conn.paths();
        let Some(p) = paths.iter().find(|p| p.is_selected()) else {
            continue;
        };
        let kind = if p.is_relay() { "relay" } else { "direct" };
        if kind != last || n.is_multiple_of(10) {
            println!("path: {kind} rtt={}ms", p.rtt().as_millis());
            last = kind;
        }
        n += 1;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    const ID: &str = "ae58ff8833241ac82d6ff7611046ed67b5072d142c588d0063e942d9a75502b6";

    #[test]
    fn bounded_command_and_valid_port() {
        for bad in [
            "",
            "host 0\n",
            "host -1\n",
            "host 65536\n",
            "host +1\n",
            "host 80",
            "host 8123 extra\n",
            "host 1\r\r\n",
            "host 0.0.0.0:83\n",
        ] {
            assert!(command(bad.as_bytes()).is_err());
        }
        assert!(command(format!("host {}1\n", "0".repeat(200)).as_bytes()).is_err());
        assert!(matches!(
            command(b"\xef\xbb\xbfhost 65535\r\n".as_slice()),
            Ok((Command::Host(65535), Protocol::Unity(_)))
        ));
    }

    #[test]
    fn ticket_roundtrip_and_freshness() {
        let (_, first) = command(b"host 4567\n".as_slice()).unwrap();
        let (_, second) = command(b"host 4567\n".as_slice()).unwrap();
        assert_ne!(first.hello(), second.hello());
        assert_ne!(first.alpn(), Protocol::Lab.alpn());
        let ticket = format!("{ID}{}", HEXLOWER.encode(first.hello()));
        let (Command::Join(id, 0), decoded) =
            command(format!("join {ticket}\r\n").as_bytes()).unwrap()
        else {
            panic!()
        };
        assert_eq!(id.to_string(), ID);
        assert_eq!(decoded.hello(), first.hello());
        for bad in [
            ID.into(),
            ticket.to_uppercase(),
            format!("{ticket}0"),
            format!("{ID}{}", "€".repeat(21) + "b"),
        ] {
            assert!(command(format!("join {bad}\n").as_bytes()).is_err());
        }
    }

    #[tokio::test]
    async fn authenticates_before_forwarding_and_preserves_payload() {
        let proto = Protocol::Unity([7; 32]);
        for bad in [&[0x4d][..], &[7; 31], &[6; 32]] {
            assert!(proto.authenticate(bad).await.is_err());
        }
        let packet = [proto.hello(), &b"payload"[..]].concat();
        let mut rest = packet.as_slice();
        proto.authenticate(&mut rest).await.unwrap();
        assert_eq!(rest, b"payload");
    }
}
