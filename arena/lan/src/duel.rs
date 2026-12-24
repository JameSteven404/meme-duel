//! Host-only state. The room replay and the other seat's observation never enter
//! a message. Surrender is a room result, not a made-up move in the rules engine.
use super::protocol::{preset, random, Command, Fault, Result, ResultAck, Style};
use super::wire::STATE_LIMIT;
use meme_duel_core::duel::{AskView, TAPE as RULES};
use meme_duel_room::Room;
use serde::de::IgnoredAny;
use serde::{Deserialize, Serialize};
use serde_json::{json, value::RawValue, Value};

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
    #[serde(borrow)]
    packet: &'a RawValue,
}

// The guest accepts exactly its own envelope, even before Unity verifies the board.
pub(crate) fn verify_guest(bytes: &[u8]) -> Result<Option<ResultAck>> {
    let event: State = serde_json::from_slice(bytes).map_err(|_| Fault::Protocol)?;
    if event.kind != "state" || event.seat != 1 || event.round == 0 || event.first > 1 {
        return Err(Fault::Protocol);
    }
    Style {
        skin: event.home_skin,
        familiar: event.home_familiar,
    }
    .check()?;
    Style {
        skin: event.away_skin,
        familiar: event.away_familiar,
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
    let p: Packet = serde_json::from_str(event.packet.get()).map_err(|_| Fault::Protocol)?;
    let (b, count) = (&p.state, p.state.actions.len());
    let over = b.winner != -2;
    let mine = b.actor == 1 && !over;
    // Ghế đang được hỏi luôn có ít nhất một lựa chọn, ghế kia không bao giờ có.
    if p.rules != RULES
        || !(-1..=1).contains(&b.actor)
        || !(-2..=1).contains(&b.winner)
        || (b.actor == -1) != over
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
    Ok(over.then_some(ResultAck {
        round: event.round,
        rev: p.rev,
        winner: b.winner,
    }))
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
    assert_eq!(verify_guest(&table.event(1, false).unwrap()), Ok(None));
    assert_eq!(table.acknowledge(expected), Ok(None));
    table
        .apply(0, Command::Surrender { round: 1, rev: 0 })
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
        let ack = verify_guest(&table.event(1, resumed).unwrap())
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
            )
            .unwrap();
    }
    table
        .apply(0, Command::Surrender { round: 2, rev: 0 })
        .unwrap();
    assert_eq!(table.acknowledge(expected), Ok(None));
    let second = ResultAck {
        round: 2,
        ..expected
    };
    assert_eq!(table.acknowledge(second), Ok(Some(second)));
}

impl Duel {
    pub(crate) fn start(decks: [String; 2], first: u8, styles: [Style; 2]) -> Result<Self> {
        Self::begin(decks, first, 1, styles)
    }
    fn begin(decks: [String; 2], first: u8, round: u32, styles: [Style; 2]) -> Result<Self> {
        let mut room = Room::default();
        let seed = u64::from_be_bytes(random()?);
        let current = ask(
            &mut room,
            json!({
                "op":"start","rules":RULES,"home":decks[0],"away":decks[1],
                "first":first,"seed":format!("{seed:016x}")
            }),
        )?;
        Ok(Self {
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
        })
    }
    /// Khách đã đọc kết quả thật của hiệp này, kể cả hoà. Mỗi hiệp báo một lần, theo số câu của chủ phòng.
    pub(crate) fn acknowledge(&mut self, ack: ResultAck) -> Result<Option<ResultAck>> {
        if self.acknowledged
            || !self.current.over
            || verify_guest(&self.event(1, false)?)? != Some(ack)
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
            resumed,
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
    fn show(&mut self, next: Snapshot) -> Result<()> {
        #[derive(Deserialize)]
        struct Head {
            rev: u32,
        }
        for seat in 0..2 {
            let packet = next.packets[seat].get();
            if packet != self.current.packets[seat].get() {
                self.serials[seat] += 1;
            }
            let head: Head = serde_json::from_str(packet).map_err(|_| Fault::Internal)?;
            self.revs[seat] = head.rev;
        }
        self.current = next;
        Ok(())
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
    /// Xin thua không phải một câu trả lời, nên không vào băng. Sự kiện giữ nguyên để phim không chiếu lại.
    fn finish(&mut self, winner: usize) -> Result<()> {
        let packets = self.current.packets.each_ref().map(|packet| {
            let mut value: Value = serde_json::from_str(packet.get()).ok()?;
            let state = &mut value["state"];
            state["winner"] = json!(winner);
            state["reason"] = json!("surrender");
            state["actor"] = json!(-1);
            state["ask"] = json!(AskView::default());
            state["actions"] = json!([]);
            state["chain"] = json!([]);
            value["hint"] = json!(-1);
            serde_json::value::to_raw_value(&value).ok()
        });
        let [Some(home), Some(away)] = packets else {
            return Err(Fault::Internal);
        };
        self.show(Snapshot {
            tape: self.current.tape.clone(),
            packets: [home, away],
            over: true,
        })
    }
    pub(crate) fn apply(&mut self, seat: usize, command: Command) -> Result<()> {
        match command {
            Command::Play { round, rev, index } => {
                self.check(seat, round, rev)?;
                let next = ask(
                    &mut self.room,
                    json!({
                        "op":"play","tape":self.current.tape,"seat":seat,"rev":rev,"index":index
                    }),
                )?;
                self.show(next)?;
            }
            Command::Surrender { round, rev } => {
                self.check(seat, round, rev)?;
                self.finish(1 - seat)?;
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
                if let Some(other) = &self.ready[1 - seat] {
                    let mut decks = [deck, other.clone()];
                    if seat == 1 {
                        decks.swap(0, 1);
                    }
                    let next = self.round.checked_add(1).ok_or(Fault::Internal)?;
                    *self = Self::begin(decks, 1 - self.first, next, self.styles)?;
                } else {
                    self.ready[seat] = Some(deck);
                }
            }
            Command::Sync {} => (),
            Command::Drop {} => return Err(Fault::Request),
        }
        Ok(())
    }
}
