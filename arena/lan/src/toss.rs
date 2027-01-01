//! Tung xu trước mỗi hiệp (SET-8): ai bấm trước lấy mặt đó, người thắng chọn đi trước hay đi sau,
//! rồi mới chia bài. Máy chủ phòng tung.
use super::duel::{verify_guest, Duel};
use super::protocol::{random, Command, Fault, Result, ResultAck, Style};
use super::wire;
use serde::{Deserialize, Serialize};
use std::time::{Duration, Instant};

/// Giờ để bấm ở mỗi bước. Hết giờ thì máy chủ chọn hộ.
const THINK: Duration = Duration::from_secs(20);
/// Cảnh đồng xu bay, cộng thêm vào giờ của người thắng.
const SPIN: Duration = Duration::from_secs(5);

/// Không có tên bộ bài: biết bộ của đối thủ rồi mới chọn lượt là lợi thế.
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
struct State<'a> {
    kind: &'a str,
    seat: usize,
    round: u32,
    /// `face`: cả hai được chọn mặt. `order`: xu đã ngửa, ghế `chooser` chọn lượt.
    stage: &'a str,
    /// Mặt của từng ghế, mặt đang ngửa và ghế thắng. Chưa có thì -1.
    faces: [i32; 2],
    side: i32,
    chooser: i32,
    remaining_ms: u32,
    resumed: bool,
    home_skin: u32,
    away_skin: u32,
    home_familiar: u32,
    away_familiar: u32,
    home_stand: u32,
    away_stand: u32,
    home_ring: u32,
    away_ring: u32,
}

pub(crate) struct Toss {
    round: u32,
    decks: [String; 2],
    styles: [Style; 2],
    /// Mặt của chủ phòng và mặt ngửa, khi đã tung.
    flip: Option<[u8; 2]>,
    until: Option<Instant>,
    /// Mỗi ghế đã nhận bước hiện tại chưa.
    told: [bool; 2],
}
impl Toss {
    pub(crate) fn new(decks: [String; 2], styles: [Style; 2], round: u32) -> Self {
        Self {
            round,
            decks,
            styles,
            flip: None,
            until: Some(Instant::now() + THINK),
            told: [false; 2],
        }
    }
    fn chooser(&self) -> Option<usize> {
        self.flip.map(|[home, side]| usize::from(home != side))
    }
    /// Ghế này lấy mặt này, ghế kia nhận mặt còn lại, rồi tung luôn.
    fn throw(&mut self, seat: usize, face: u8) -> Result<()> {
        self.flip = Some([face ^ seat as u8, random::<1>()?[0] & 1]);
        self.told = [false; 2];
        self.wake();
        Ok(())
    }
    fn wake(&mut self) {
        let spin = if self.flip.is_some() {
            SPIN
        } else {
            Duration::ZERO
        };
        self.until = Some(Instant::now() + THINK + spin);
    }
    fn event(&self, seat: usize, resumed: bool) -> Result<Vec<u8>> {
        let [home, side] = self.flip.map_or([-1; 2], |f| f.map(i32::from));
        let left = self
            .until
            .map_or(THINK, |t| t.saturating_duration_since(Instant::now()));
        serde_json::to_vec(&State {
            kind: "toss",
            seat,
            round: self.round,
            stage: if self.flip.is_some() { "order" } else { "face" },
            faces: if home < 0 { [-1; 2] } else { [home, 1 - home] },
            side,
            chooser: self.chooser().map_or(-1, |s| s as i32),
            remaining_ms: left.as_millis() as u32,
            resumed,
            home_skin: self.styles[0].skin,
            away_skin: self.styles[1].skin,
            home_familiar: self.styles[0].familiar,
            away_familiar: self.styles[1].familiar,
            home_stand: self.styles[0].stand,
            away_stand: self.styles[1].stand,
            home_ring: self.styles[0].ring,
            away_ring: self.styles[1].ring,
        })
        .map_err(|_| Fault::Internal)
    }
    fn deal(&self, first: usize) -> Result<Table> {
        let duel = Duel::begin(self.decks.clone(), first as u8, self.round, self.styles)?;
        Ok(Table::Duel(Box::new(duel)))
    }
}

/// Khách chỉ nhận gói tung xu gửi cho ghế của mình và tự khớp với nhau.
fn verify(bytes: &[u8]) -> Result<()> {
    let e: State = serde_json::from_slice(bytes).map_err(|_| Fault::Protocol)?;
    for (skin, familiar, stand, ring) in [
        (e.home_skin, e.home_familiar, e.home_stand, e.home_ring),
        (e.away_skin, e.away_familiar, e.away_stand, e.away_ring),
    ] {
        Style {
            skin,
            familiar,
            stand,
            ring,
        }
        .check()?;
    }
    let fits = match e.stage {
        "face" => (e.faces, e.side, e.chooser) == ([-1; 2], -1, -1),
        "order" => {
            matches!(e.faces, [0, 1] | [1, 0])
                && usize::try_from(e.chooser).is_ok_and(|s| e.faces.get(s) == Some(&e.side))
        }
        _ => false,
    };
    let time = u128::from(e.remaining_ms) <= (THINK + SPIN).as_millis();
    (e.kind == "toss" && e.seat == 1 && e.round > 0 && fits && time)
        .then_some(())
        .ok_or(Fault::Protocol)
}
/// Gói máy chủ gửi cho khách. `None` là loại gói khác.
pub(crate) fn receive(kind: u8, body: &mut Vec<u8>) -> Option<Result<Option<ResultAck>>> {
    match kind {
        wire::STATE => Some(verify_guest(body)),
        wire::TOSS => Some(verify(body).map(|_| None)),
        _ => None,
    }
}

/// Phòng của chủ: đang tung xu hoặc đang đấu.
pub(crate) enum Table {
    Toss(Toss),
    Duel(Box<Duel>),
}
impl Table {
    /// Loại gói chở `event` cho khách.
    pub(crate) fn kind(&self) -> u8 {
        match self {
            Self::Toss(_) => wire::TOSS,
            Self::Duel(_) => wire::STATE,
        }
    }
    pub(crate) fn event(&self, seat: usize, resumed: bool) -> Result<Vec<u8>> {
        match self {
            Self::Toss(t) => t.event(seat, resumed),
            Self::Duel(d) => d.event(seat, resumed),
        }
    }
    pub(crate) fn news(&mut self, seat: usize) -> bool {
        match self {
            Self::Toss(t) => !std::mem::replace(&mut t.told[seat], true),
            Self::Duel(d) => d.news(seat),
        }
    }
    pub(crate) fn due(&self) -> Option<Instant> {
        match self {
            Self::Toss(t) => t.until,
            Self::Duel(d) => d.due(),
        }
    }
    pub(crate) fn expire(&mut self) -> Result<()> {
        match self {
            Self::Toss(t) => match t.chooser() {
                None => t.throw(0, random::<1>()?[0] & 1)?,
                Some(seat) => *self = t.deal(seat)?,
            },
            Self::Duel(d) => d.expire()?,
        }
        Ok(())
    }
    pub(crate) fn hold(&mut self, since: Instant) {
        match self {
            Self::Toss(t) => t.until = None,
            Self::Duel(d) => d.hold(since),
        }
    }
    pub(crate) fn wake(&mut self) -> Result<()> {
        match self {
            Self::Toss(t) => t.wake(),
            Self::Duel(d) => d.wake()?,
        }
        Ok(())
    }
    pub(crate) fn acknowledge(&mut self, ack: ResultAck) -> Result<Option<ResultAck>> {
        match self {
            Self::Toss(_) => Ok(None),
            Self::Duel(d) => d.acknowledge(ack),
        }
    }
    pub(crate) fn apply(&mut self, seat: usize, command: Command, at: Instant) -> Result<()> {
        let now = match self {
            Self::Toss(t) => t.round,
            Self::Duel(d) => d.round(),
        };
        match (&mut *self, command) {
            (_, Command::Face { round, .. } | Command::Order { round, .. }) if round != now => {
                Err(Fault::Round)
            }
            (_, Command::Face { face: 2.., .. }) => Err(Fault::Request),
            (Self::Toss(t), Command::Face { face, .. }) if t.flip.is_none() => t.throw(seat, face),
            (Self::Toss(t), Command::Order { first, .. }) => {
                if t.chooser() != Some(seat) {
                    return Err(Fault::Turn);
                }
                *self = t.deal(if first { seat } else { 1 - seat })?;
                Ok(())
            }
            // Bấm muộn hơn người kia hoặc hơn đồng hồ thì bỏ qua, không phải lỗi của người chơi.
            (_, Command::Face { .. } | Command::Order { .. }) => Ok(()),
            (Self::Toss(_), Command::Seen { .. } | Command::Sync {}) => Ok(()),
            (Self::Toss(_), Command::Rematch { .. }) => Err(Fault::Playing),
            (Self::Toss(_), Command::Play { .. } | Command::Surrender { .. }) => Err(Fault::Turn),
            (Self::Toss(_), Command::Drop {}) => Err(Fault::Request),
            (Self::Duel(d), command) => {
                d.apply(seat, command, at)?;
                if let Some(toss) = d.rematch()? {
                    *self = Self::Toss(toss);
                }
                Ok(())
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{json, Value};

    fn open() -> Table {
        let decks = ["meo".into(), "ai-hoi".into()];
        Table::Toss(Toss::new(decks, [Style::default(); 2], 1))
    }
    fn seen(t: &Table, seat: usize) -> Value {
        serde_json::from_slice(&t.event(seat, false).unwrap()).unwrap()
    }
    fn face(face: u8) -> Command {
        Command::Face { round: 1, face }
    }
    fn order(first: bool) -> Command {
        Command::Order { round: 1, first }
    }

    #[test]
    fn the_first_pick_takes_the_face_and_the_winner_picks_the_turn() {
        let mut won = [0; 2];
        for n in 0..200 {
            let (seat, side, first) = (n % 2, (n / 2 % 2) as u8, n / 4 % 2 == 0);
            let mut t = open();
            assert!(t.news(0) && t.news(1) && !t.news(0) && !t.news(1));
            assert_eq!(t.apply(seat, order(true), Instant::now()), Err(Fault::Turn));
            t.apply(seat, face(side), Instant::now()).unwrap();
            let e = [seen(&t, 0), seen(&t, 1)];
            assert!(t.news(0) && t.news(1));
            assert_eq!(e[1]["faces"][seat], side);
            assert_eq!(e[1]["faces"][1 - seat], 1 - side);
            // Người kia cũng vừa bấm: không lỗi, không đổi kết quả, không thêm gói.
            t.apply(1 - seat, face(side), Instant::now()).unwrap();
            assert!(!t.news(0) && !t.news(1));
            for key in ["faces", "side", "chooser", "stage", "round"] {
                assert_eq!(e[0][key], e[1][key]);
                assert_eq!(e[0][key], seen(&t, 0)[key]);
            }
            let winner = e[0]["chooser"].as_u64().unwrap() as usize;
            assert_eq!(e[0]["faces"][winner], e[0]["side"]);
            won[winner] += 1;
            assert_eq!(
                t.apply(1 - winner, order(true), Instant::now()),
                Err(Fault::Turn)
            );
            t.apply(winner, order(first), Instant::now()).unwrap();
            let start = seen(&t, 1);
            let goes = if first { winner } else { 1 - winner };
            assert_eq!(
                (&start["kind"], &start["first"]),
                (&json!("state"), &json!(goes))
            );
            assert_eq!(start["packet"]["state"]["active"], goes);
            // Bấm muộn khi đã chia bài cũng chỉ bị bỏ qua.
            t.apply(winner, order(!first), Instant::now()).unwrap();
            assert_eq!(seen(&t, 1)["first"], goes);
        }
        assert!(won.iter().all(|n| *n > 60), "xu lệch: {won:?}");
    }
    #[test]
    fn nobody_can_stall_the_toss() {
        let mut t = open();
        assert!(t.due().unwrap() <= Instant::now() + THINK);
        t.expire().unwrap();
        let e = seen(&t, 1);
        assert_eq!(e["stage"], "order");
        assert!(e["remainingMs"].as_u64().unwrap() > THINK.as_millis() as u64);
        // Mất mạng thì đồng hồ dừng, nối lại thì có đủ giờ và cùng một kết quả.
        t.hold(Instant::now());
        assert_eq!(t.due(), None);
        t.wake().unwrap();
        assert!(t.due().unwrap() > Instant::now() + THINK);
        assert_eq!(
            (&seen(&t, 1)["side"], &seen(&t, 1)["faces"]),
            (&e["side"], &e["faces"])
        );
        t.expire().unwrap();
        assert_eq!(
            seen(&t, 1)["first"],
            e["chooser"],
            "hết giờ thì người thắng đi trước"
        );
    }
    #[test]
    fn only_toss_commands_of_this_round_count() {
        let mut t = open();
        let stale = Command::Face { round: 2, face: 0 };
        assert_eq!(t.apply(0, stale, Instant::now()), Err(Fault::Round));
        assert_eq!(t.apply(0, face(2), Instant::now()), Err(Fault::Request));
        let play = Command::Play {
            round: 1,
            rev: 0,
            index: 0,
        };
        assert_eq!(t.apply(0, play, Instant::now()), Err(Fault::Turn));
        let deck = "meo".into();
        assert_eq!(
            t.apply(0, Command::Rematch { round: 1, deck }, Instant::now()),
            Err(Fault::Playing)
        );
        assert_eq!(seen(&t, 0)["stage"], "face");
    }
    #[test]
    fn the_guest_checks_the_toss_and_never_hears_a_deck() {
        let mut t = open();
        let check = |v: &Value| receive(wire::TOSS, &mut serde_json::to_vec(v).unwrap()).unwrap();
        for _ in 0..2 {
            let good = seen(&t, 1);
            assert_eq!(check(&good), Ok(None));
            assert!(!good.to_string().contains("ai-hoi") && !good.to_string().contains("meo"));
            for (key, value) in [
                ("seat", json!(0)),
                ("round", json!(0)),
                ("stage", json!("done")),
                ("faces", json!([0, 0])),
                ("side", json!(2)),
                ("chooser", json!(2)),
                ("remainingMs", json!(60_000)),
                ("home", json!("meo")),
            ] {
                let mut bad = good.clone();
                bad[key] = value;
                assert_eq!(check(&bad), Err(Fault::Protocol), "{key}");
            }
            for key in [
                "homeSkin",
                "awaySkin",
                "homeStand",
                "awayStand",
                "homeRing",
                "awayRing",
            ] {
                let mut bad = good.clone();
                bad[key] = json!(5);
                assert_eq!(check(&bad), Err(Fault::Request), "{key}");
                bad.as_object_mut().unwrap().remove(key);
                assert_eq!(check(&bad), Err(Fault::Protocol), "{key}");
            }
            t.apply(1, face(1), Instant::now()).unwrap();
        }
        let mut bad = seen(&t, 1);
        bad["chooser"] = json!(1 - bad["chooser"].as_i64().unwrap());
        assert_eq!(check(&bad), Err(Fault::Protocol));
    }
}
