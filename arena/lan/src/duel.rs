//! Host-only state. The room replay and the other seat's observation never enter
//! a message. Surrender is a room result, not a made-up move in the rules engine.
use super::clock::{Clock, BANK, FILM};
use super::protocol::{preset, random, Command, Fault, Result, ResultAck, Style};
use super::toss::Toss;
use super::wire::STATE_LIMIT;
use meme_duel_core::duel::{pool, told, AskView, TAPE as RULES};
use meme_duel_room::Room;
use serde::de::IgnoredAny;
use serde::{Deserialize, Serialize};
use serde_json::{
    json,
    value::{to_raw_value, RawValue},
    Value,
};
use std::time::Instant;

/// Trần cho một danh sách và cho lời của một lá trong gói của khách. Gói thật dài nhất 83 sự kiện, 564 byte lời.
const LONGEST: usize = 4096;

#[derive(Deserialize)]
struct Snapshot {
    tape: String,
    packets: [Box<RawValue>; 2],
    over: bool,
}

fn ask(room: &mut Room, request: Value) -> Result<Snapshot> {
    let response = room.request(request.to_string().as_bytes());
    if response.starts_with("{\"error\"") {
        #[derive(Deserialize)]
        struct Failure<'a> {
            error: &'a str,
        }
        let f: Failure = serde_json::from_str(&response).map_err(|_| Fault::Internal)?;
        return Err(match f.error {
            "deck" => Fault::Deck,
            "rev" => Fault::Rev,
            "turn" => Fault::Turn,
            "index" => Fault::Index,
            "over" => Fault::Over,
            _ => Fault::Internal,
        });
    }
    let snapshot: Snapshot = serde_json::from_str(&response).map_err(|_| Fault::Internal)?;
    if snapshot
        .packets
        .iter()
        .any(|p| p.get().len() + 512 > STATE_LIMIT)
    {
        return Err(Fault::Internal);
    }
    Ok(snapshot)
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
struct State<'a> {
    kind: &'a str,
    seat: usize,
    round: u32,
    first: u8,
    /// Tăng một mỗi khi gói của ghế nhận đổi. Gửi lại gói cũ thì giữ số cũ.
    serial: u32,
    home: &'a str,
    away: &'a str,
    home_ready: bool,
    away_ready: bool,
    resumed: bool,
    home_skin: u32,
    away_skin: u32,
    home_familiar: u32,
    away_familiar: u32,
    home_stand: u32,
    away_stand: u32,
    home_ring: u32,
    away_ring: u32,
    /// Giờ còn lại của hai ghế, tính bằng mili giây, lúc gói được gửi.
    clock: [u32; 2],
    /// Ghế đang phải trả lời, -1 khi hết ván. Giờ của ghế đó chỉ trừ sau `grace` mili giây.
    ticking: i32,
    grace: u32,
    #[serde(borrow)]
    packet: &'a RawValue,
}

// The guest accepts exactly its own envelope, even before Unity verifies the board.
// Unity then reads the packet as it was checked here, not the bytes that came in.
pub(crate) fn verify_guest(body: &mut Vec<u8>) -> Result<Option<ResultAck>> {
    let event: State = serde_json::from_slice(body).map_err(|_| Fault::Protocol)?;
    if event.kind != "state" || event.seat != 1 || event.round == 0 || event.first > 1 {
        return Err(Fault::Protocol);
    }
    Style {
        skin: event.home_skin,
        familiar: event.home_familiar,
        stand: event.home_stand,
        ring: event.home_ring,
    }
    .check()?;
    Style {
        skin: event.away_skin,
        familiar: event.away_familiar,
        stand: event.away_stand,
        ring: event.away_ring,
    }
    .check()?;
    preset(event.home)?;
    preset(event.away)?;
    #[derive(Deserialize)]
    #[serde(deny_unknown_fields)]
    struct Packet {
        rules: u32,
        rev: u32,
        hint: i32,
        state: Board,
    }
    #[derive(Deserialize)]
    struct Board {
        actor: i32,
        winner: i32,
        ask: Ask,
        actions: Vec<IgnoredAny>,
        sides: [Cards; 2],
    }
    #[derive(Deserialize)]
    struct Ask {
        kind: String,
    }
    #[derive(Deserialize)]
    struct Cards {
        hand: Vec<i32>,
        extra: Vec<i32>,
        units: [Unit; 7],
        supports: [Support; 5],
        ground: Support,
    }
    #[derive(Deserialize)]
    struct Unit {
        id: i32,
        atk: i32,
        def: i32,
        level: i32,
        hidden: bool,
        negated: bool,
        overlay: Vec<i32>,
        counters: Vec<IgnoredAny>,
        marks: Vec<IgnoredAny>,
    }
    #[derive(Deserialize)]
    struct Support {
        id: i32,
        hidden: bool,
        negated: bool,
    }
    let mut whole: Value = serde_json::from_str(event.packet.get()).map_err(|_| Fault::Protocol)?;
    let p = Packet::deserialize(&whole).map_err(|_| Fault::Protocol)?;
    if !drawable("", &mut whole["state"]) {
        return Err(Fault::Protocol);
    }
    let (b, count) = (&p.state, p.state.actions.len());
    let over = b.winner != -2;
    let mine = b.actor == 1 && !over;
    // Ghế đang được hỏi luôn có ít nhất một lựa chọn, ghế kia không bao giờ có.
    if p.rules != RULES
        || !(-1..=1).contains(&b.actor)
        || !(-2..=1).contains(&b.winner)
        || (b.actor == -1) != over
        || event.ticking != b.actor
        || event
            .clock
            .iter()
            .any(|ms| u128::from(*ms) > BANK.as_millis())
        || u128::from(event.grace) > FILM.as_millis()
        || (count > 0) != mine
        || (b.ask.kind != if over { "" } else { "wait" }) != mine
        || (if mine {
            p.hint < 0 || p.hint as usize >= count
        } else {
            p.hint != -1
        })
    {
        return Err(Fault::Protocol);
    }
    for (seat, side) in b.sides.iter().enumerate() {
        // Lá kín của mình thì biết mã, của người kia thì không bao giờ.
        let wrong = |id: i32| if seat == 1 { id < 0 } else { id != -1 };
        let leak = |u: &Unit| {
            wrong(u.id)
                || u.negated
                || !(u.counters.is_empty() && u.marks.is_empty())
                // Quái Xyz lật úp vẫn giữ nguyên liệu, và nguyên liệu là tin công khai.
                || u.overlay.iter().any(|id| *id < 0)
                || seat == 0 && (u.atk, u.def, u.level) != (0, 0, 0)
        };
        let back = side.supports.iter().chain([&side.ground]);
        if side.hand.iter().chain(&side.extra).any(|id| wrong(*id))
            || side.units.iter().any(|u| u.hidden && leak(u))
            || back
                .into_iter()
                .any(|s| s.hidden && (wrong(s.id) || s.negated))
        {
            return Err(Fault::Protocol);
        }
    }
    let ack = over.then_some(ResultAck {
        round: event.round,
        rev: p.rev,
        winner: b.winner,
    });
    let packet = &to_raw_value(&whole).map_err(|_| Fault::Internal)?;
    let checked = State { packet, ..event };
    *body = serde_json::to_vec(&checked).map_err(|_| Fault::Internal)?;
    Ok(ack)
}

/// Màn hình của khách vẽ được bàn này: ghế, ô và mã lá có thật. Lời thì khách tự dựng lại từ `words`,
/// nên chủ phòng không đặt được chữ của mình lên đó.
fn drawable(key: &str, v: &mut Value) -> bool {
    match v {
        Value::Array(all) => all.len() <= LONGEST && all.iter_mut().all(|v| drawable(key, v)),
        Value::Object(o) => {
            let last = match o.get("zone").and_then(Value::as_str) {
                Some("monster") => 6,
                Some("support") => 4,
                Some("ground") => 0,
                _ => i64::from(i8::MAX),
            };
            if o.contains_key("text") || o.contains_key("words") {
                let words = o.get("words").and_then(Value::as_str).unwrap_or("");
                let text = told(words);
                if text.is_none() {
                    o.insert("words".into(), "".into());
                }
                o.insert("text".into(), text.unwrap_or_default().into());
            }
            o.get("slot")
                .and_then(Value::as_i64)
                .is_none_or(|n| n <= last)
                && o.iter_mut().all(|(k, v)| drawable(k, v))
        }
        Value::String(s) => match key {
            "text" | "words" => s.len() <= LONGEST,
            "name" => told(&format!("={s}")).is_some(),
            _ => s.len() <= 32,
        },
        Value::Number(n) => n.as_i64().is_some_and(|n| match key {
            "active" | "seat" => (0..=1).contains(&n),
            "side" | "by" | "host_side" => (-1..=1).contains(&n),
            "slot" => n >= -1,
            "host_slot" | "places" => (-1..=6).contains(&n),
            "id" | "hand" | "extra" | "grave" | "out" | "overlay" => {
                (-2..pool().rules.rows.len() as i64).contains(&n)
            }
            _ => i32::try_from(n).is_ok(),
        }),
        Value::Bool(_) => true,
        Value::Null => false,
    }
}

#[derive(Deserialize)]
struct Head {
    rev: u32,
    state: Table,
}
#[derive(Deserialize)]
struct Table {
    turn: u32,
    active: usize,
    actor: i32,
    events: Vec<IgnoredAny>,
}

pub(crate) struct Duel {
    room: Room,
    current: Snapshot,
    round: u32,
    first: u8,
    /// Số câu mỗi ghế đã trả lời, và số lần gói của ghế đó đã đổi nội dung trong hiệp này.
    revs: [u32; 2],
    serials: [u32; 2],
    /// Thứ gần nhất đã gửi cho mỗi ghế: hiệp, số thứ tự gói, ai đã xin tái đấu.
    told: [Option<(u32, u32, [bool; 2])>; 2],
    decks: [String; 2],
    styles: [Style; 2],
    ready: [Option<String>; 2],
    acknowledged: bool,
    clock: Clock,
}

#[cfg(test)]
#[path = "duel_tests.rs"]
mod tests;

#[cfg(test)]
#[test]
fn confirmation_requires_the_current_final_result_once() {
    let mut table = Duel::start(["meo".into(), "ai-hoi".into()], 0, [Style::default(); 2]).unwrap();
    let expected = ResultAck {
        round: 1,
        rev: 0,
        winner: 1,
    };
    assert_eq!(verify_guest(&mut table.event(1, false).unwrap()), Ok(None));
    assert_eq!(table.acknowledge(expected), Ok(None));
    table
        .apply(0, Command::Surrender { round: 1, rev: 0 }, Instant::now())
        .unwrap();
    for wrong in [
        ResultAck {
            round: 2,
            ..expected
        },
        ResultAck { rev: 1, ..expected },
        ResultAck {
            winner: 0,
            ..expected
        },
        ResultAck {
            winner: -1,
            ..expected
        },
        ResultAck {
            winner: -2,
            ..expected
        },
    ] {
        assert_eq!(table.acknowledge(wrong), Ok(None));
    }
    for resumed in [false, true] {
        let ack = verify_guest(&mut table.event(1, resumed).unwrap())
            .unwrap()
            .unwrap();
        assert_eq!(ack, expected);
        assert_eq!(table.acknowledge(ack), Ok((!resumed).then_some(ack)));
    }
    for seat in [0, 1] {
        table
            .apply(
                seat,
                Command::Rematch {
                    round: 1,
                    deck: "meo".into(),
                },
                Instant::now(),
            )
            .unwrap();
    }
    table = Duel::begin(["meo".into(), "meo".into()], 1, 2, [Style::default(); 2]).unwrap();
    table
        .apply(0, Command::Surrender { round: 2, rev: 0 }, Instant::now())
        .unwrap();
    assert_eq!(table.acknowledge(expected), Ok(None));
    let second = ResultAck {
        round: 2,
        ..expected
    };
    assert_eq!(table.acknowledge(second), Ok(Some(second)));
}

impl Duel {
    #[cfg(test)]
    pub(crate) fn start(decks: [String; 2], first: u8, styles: [Style; 2]) -> Result<Self> {
        Self::begin(decks, first, 1, styles)
    }
    pub(crate) fn begin(
        decks: [String; 2],
        first: u8,
        round: u32,
        styles: [Style; 2],
    ) -> Result<Self> {
        let mut room = Room::default();
        let seed = u64::from_be_bytes(random()?);
        let current = ask(
            &mut room,
            json!({
                "op":"start","rules":RULES,"home":decks[0],"away":decks[1],
                "first":first,"seed":format!("{seed:016x}")
            }),
        )?;
        let mut table = Self {
            room,
            current,
            round,
            first,
            revs: [0; 2],
            serials: [0; 2],
            told: [None; 2],
            decks,
            styles,
            ready: [None, None],
            acknowledged: false,
            clock: Clock::new(),
        };
        table.wake()?;
        Ok(table)
    }
    pub(crate) fn round(&self) -> u32 {
        self.round
    }
    /// Đủ hai phiếu đấu lại thì tung xu cho hiệp sau.
    pub(crate) fn rematch(&self) -> Result<Option<Toss>> {
        let [Some(home), Some(away)] = &self.ready else {
            return Ok(None);
        };
        let round = self.round.checked_add(1).ok_or(Fault::Internal)?;
        let decks = [home.clone(), away.clone()];
        Ok(Some(Toss::new(decks, self.styles, round)))
    }
    /// Khách đã đọc kết quả thật của hiệp này, kể cả hoà. Mỗi hiệp báo một lần, theo số câu của chủ phòng.
    pub(crate) fn acknowledge(&mut self, ack: ResultAck) -> Result<Option<ResultAck>> {
        if self.acknowledged
            || !self.current.over
            || verify_guest(&mut self.event(1, false)?)? != Some(ack)
        {
            return Ok(None);
        }
        self.acknowledged = true;
        Ok(Some(ResultAck {
            rev: self.revs[0],
            ..ack
        }))
    }
    pub(crate) fn event(&self, seat: usize, resumed: bool) -> Result<Vec<u8>> {
        let now = Instant::now();
        serde_json::to_vec(&State {
            kind: "state",
            seat,
            round: self.round,
            first: self.first,
            serial: self.serials[seat],
            home: &self.decks[0],
            away: &self.decks[1],
            home_ready: self.ready[0].is_some(),
            away_ready: self.ready[1].is_some(),
            home_skin: self.styles[0].skin,
            away_skin: self.styles[1].skin,
            home_familiar: self.styles[0].familiar,
            away_familiar: self.styles[1].familiar,
            home_stand: self.styles[0].stand,
            away_stand: self.styles[1].stand,
            home_ring: self.styles[0].ring,
            away_ring: self.styles[1].ring,
            resumed,
            clock: self.clock.left(now).map(|d| d.as_millis() as u32),
            ticking: self.clock.due().map_or(-1, |(seat, _)| seat as i32),
            grace: self.clock.grace(now).as_millis() as u32,
            packet: &self.current.packets[seat],
        })
        .map_err(|_| Fault::Internal)
    }
    /// Có gì mới cho ghế này không. Ghế không được hỏi mà nhận thêm gói là đã biết đối thủ vừa chọn mấy lần.
    pub(crate) fn news(&mut self, seat: usize) -> bool {
        let ready = self.ready.each_ref().map(Option::is_some);
        let now = Some((self.round, self.serials[seat], ready));
        std::mem::replace(&mut self.told[seat], now) != now
    }
    /// `at`: lúc câu trả lời được đưa ra, có thể trước lúc nó được xử vì phải chờ gói của khách.
    fn show(&mut self, next: Snapshot, at: Instant) -> Result<()> {
        for seat in 0..2 {
            if next.packets[seat].get() != self.current.packets[seat].get() {
                self.serials[seat] += 1;
            }
        }
        self.current = next;
        let heads = self.heads()?;
        self.revs = heads.each_ref().map(|h| h.rev);
        let now = Instant::now();
        self.clock.stop(at);
        // Ghế đang bị hỏi thấy bàn mới nhất, ghế kia có thể còn ở lượt trước.
        let [a, b] = heads.map(|h| h.state);
        let last = if a.turn > b.turn { &a } else { &b };
        self.clock.turn(last.turn, last.active);
        for (seat, board) in [&a, &b].into_iter().enumerate() {
            if board.actor == seat as i32 {
                self.clock.ask(seat, board.events.len(), now);
            }
        }
        Ok(())
    }
    fn heads(&self) -> Result<[Head; 2]> {
        let [a, b] = &self.current.packets;
        let read = |p: &RawValue| serde_json::from_str(p.get()).map_err(|_| Fault::Internal);
        Ok([read(a)?, read(b)?])
    }
    /// Đầu hiệp và sau khi nối lại: màn hình phải dựng cả bàn, nên chờ phim lâu nhất có thể.
    pub(crate) fn wake(&mut self) -> Result<()> {
        if let Ok(seat) = usize::try_from(self.heads()?[0].state.actor) {
            self.clock.ask(seat, usize::MAX, Instant::now());
        }
        Ok(())
    }
    #[cfg(test)]
    pub(crate) fn leave(&mut self, seat: usize, left: std::time::Duration) {
        self.clock.ask(seat, 0, Instant::now() + left - BANK);
    }
    /// Mất kết nối từ lúc `since`: đồng hồ dừng tới khi nối lại.
    // shortcut: rút mạng nhiều lần thì câu được giờ; cần giới hạn số lần nối lại nếu có đấu xếp hạng.
    pub(crate) fn hold(&mut self, since: Instant) {
        self.clock.stop(since);
    }
    pub(crate) fn due(&self) -> Option<Instant> {
        self.clock.due().map(|(_, at)| at)
    }
    /// Ghế đang phải trả lời đã hết giờ.
    pub(crate) fn expire(&mut self) -> Result<()> {
        let (seat, _) = self.clock.due().ok_or(Fault::Over)?;
        self.finish(1 - seat, "time", Instant::now())
    }
    fn check(&self, seat: usize, round: u32, rev: u32) -> Result<()> {
        if round != self.round {
            return Err(Fault::Round);
        }
        if rev != self.revs[seat] {
            return Err(Fault::Rev);
        }
        if self.current.over {
            return Err(Fault::Over);
        }
        Ok(())
    }
    /// Xin thua hay hết giờ không phải một câu trả lời, nên không vào băng. Sự kiện giữ nguyên để phim không chiếu lại.
    fn finish(&mut self, winner: usize, reason: &str, at: Instant) -> Result<()> {
        let packets = self.current.packets.each_ref().map(|packet| {
            let mut value: Value = serde_json::from_str(packet.get()).ok()?;
            let state = &mut value["state"];
            state["winner"] = json!(winner);
            state["reason"] = json!(reason);
            state["actor"] = json!(-1);
            state["ask"] = json!(AskView::default());
            state["actions"] = json!([]);
            state["chain"] = json!([]);
            value["hint"] = json!(-1);
            to_raw_value(&value).ok()
        });
        let [Some(home), Some(away)] = packets else {
            return Err(Fault::Internal);
        };
        let next = Snapshot {
            tape: self.current.tape.clone(),
            packets: [home, away],
            over: true,
        };
        self.show(next, at)
    }
    pub(crate) fn apply(&mut self, seat: usize, command: Command, at: Instant) -> Result<()> {
        match command {
            Command::Play { round, rev, index } => {
                self.check(seat, round, rev)?;
                let next = ask(
                    &mut self.room,
                    json!({
                        "op":"play","tape":self.current.tape,"seat":seat,"rev":rev,"index":index
                    }),
                )?;
                self.show(next, at)?;
            }
            Command::Surrender { round, rev } => {
                self.check(seat, round, rev)?;
                self.finish(1 - seat, "surrender", at)?;
            }
            Command::Rematch { round, deck } => {
                if round != self.round {
                    return Err(Fault::Round);
                }
                if !self.current.over {
                    return Err(Fault::Playing);
                }
                if self.ready[seat].is_some() {
                    return Err(Fault::Ready);
                }
                preset(&deck)?;
                self.ready[seat] = Some(deck);
            }
            // Báo muộn cho gói cũ thì bỏ qua, không phải lỗi của người chơi.
            Command::Seen { round, serial } => {
                if (round, serial) == (self.round, self.serials[seat]) {
                    self.clock.seen(seat, at);
                }
            }
            Command::Sync {} => (),
            Command::Face { .. } | Command::Order { .. } | Command::Drop {} => {
                return Err(Fault::Request)
            }
        }
        Ok(())
    }
}
