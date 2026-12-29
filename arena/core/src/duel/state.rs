//! Trạng thái ván đấu, và những cửa duy nhất được phép đổi nó: `mv`, `emit`, `lp`.
use super::data::*;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

pub type Seat = u8;
/// Một lá bài vật lý, giữ nguyên cả ván. Không bao giờ gửi ra khỏi lõi.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash)]
pub struct Uid(pub u16);
/// Lá đó trong một lần ở yên một chỗ. Rời chỗ là `visit` tăng, nên mục tiêu cũ tự mất hiệu lực.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash)]
pub struct Obj {
    pub uid: Uid,
    pub visit: u16,
}

/// Kho lá đã nạp, sống suốt chương trình.
pub struct Rules {
    pub rows: Vec<Row>,
    codes: HashMap<String, Print>,
    /// Lá nào có hiệu ứng duy trì, để khỏi dò từng lá mỗi lần tính chỉ số.
    lasting: Vec<bool>,
    pub(super) wins: bool,
}
impl Rules {
    pub fn new(rows: Vec<Row>) -> Self {
        let lasting = |r: &Row| r.fx.iter().any(|e| e.kind == Kind::Static);
        Self {
            codes: rows
                .iter()
                .enumerate()
                .map(|(i, r)| (r.code.clone(), i as Print))
                .collect(),
            lasting: rows.iter().map(lasting).collect(),
            wins: rows
                .iter()
                .flat_map(|r| &r.fx)
                .any(|e| e.kind == Kind::Static && ops(&e.run).any(|o| *o == Op::Win)),
            rows,
        }
    }
    pub fn find(&self, code: &str) -> Option<Print> {
        self.codes.get(code).copied()
    }
    pub fn print(&self, code: &str) -> Print {
        self.find(code)
            .unwrap_or_else(|| panic!("không có lá {code}"))
    }
    pub(super) fn lasting(&self, p: Print) -> bool {
        self.lasting[p as usize]
    }
}
impl PartialEq for Rules {
    fn eq(&self, other: &Self) -> bool {
        std::ptr::eq(self, other)
    }
}
impl std::fmt::Debug for Rules {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{} lá", self.rows.len())
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct Inst {
    pub print: Print,
    pub owner: Seat,
    pub ctrl: Seat,
    /// Ô quái 0 đến 4 là vùng chính, 5 và 6 là Extra Monster Zone dùng chung.
    pub zone: Zone,
    pub slot: u8,
    pub visit: u16,
    pub up: bool,
    pub guard: bool,
    /// Đã từng được gọi đúng cách (REV-3).
    pub proper: bool,
    pub how: Option<How>,
    /// Được gọi đặc biệt từ vùng nào (POS-9, POS-10).
    pub came: Option<Zone>,
    pub placed: u16,
    pub attacks: u8,
    pub turned: bool,
    /// Bốn bit mỗi hiệu ứng: số lần đã dùng trong lượt, và khi còn ngửa.
    pub used: u32,
    pub used_up: u32,
    /// Quái đang mang trang bị này, hoặc quái Xyz đang giữ nguyên liệu này.
    pub host: Option<Obj>,
    /// Thua đòn đánh, chờ rời sân ở nhịp cuối Damage Step. Giữ chỉ số lúc tính sát thương (DMG-17).
    pub marked: Option<Seen>,
}
/// Dữ liệu của một lá ở một thời điểm.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct Seen {
    pub obj: Obj,
    pub print: Print,
    pub ctrl: Seat,
    pub zone: Zone,
    pub up: bool,
    pub guard: bool,
    pub atk: i32,
    pub def: i32,
    pub level: i32,
}

#[derive(Clone, PartialEq, Eq, Debug)]
pub struct Player {
    pub lp: i32,
    /// Số lần gọi thường còn lại.
    pub normal: u8,
    /// Lượt này đã được một hiệu ứng cho thêm lượt gọi thường.
    pub boosted: bool,
    /// Tên đã gọi đặc biệt thành công trong lượt (OPT-7).
    pub called: Vec<Print>,
    pub deck: Vec<Uid>,
    pub hand: Vec<Uid>,
    pub grave: Vec<Uid>,
    pub out: Vec<Uid>,
    pub extra: Vec<Uid>,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Stage {
    Draw,
    Standby,
    Main1,
    BattleStart,
    BattleStep,
    DmgStart,
    DmgBefore,
    DmgCalc,
    DmgAfter,
    DmgEnd,
    BattleEnd,
    Main2,
    End,
    HandLimit,
    TurnEnd,
}
impl Stage {
    pub fn phase(self) -> PhaseIs {
        match self {
            Self::Draw => PhaseIs::Draw,
            Self::Standby => PhaseIs::Standby,
            Self::Main1 | Self::Main2 => PhaseIs::Main,
            Self::End | Self::HandLimit | Self::TurnEnd => PhaseIs::End,
            _ => PhaseIs::Battle,
        }
    }
    pub fn damage(self) -> bool {
        matches!(
            self,
            Self::DmgStart | Self::DmgBefore | Self::DmgCalc | Self::DmgAfter | Self::DmgEnd
        )
    }
}
/// Bảng Fast Effect Timing. Mỗi mũi tên của bảng là một bước.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Win {
    /// Việc cố định khi vào chặng: rút, lật quái bị đánh, dọn quái thua trận.
    Enter,
    /// Người đang lượt được làm mọi việc.
    Open,
    /// Gom trigger, bỏ cái đã hết hợp lệ.
    Check,
    /// Nhóm 0 đến 3 của TRG-3. Mỗi bước xếp một lá.
    Order(u8),
    Fast(Seat),
    /// Người đang lượt muốn rời chặng, đối thủ được chen.
    Closing,
    /// Cả hai đã bỏ qua mà chặng còn việc bắt buộc (TURN-6).
    Forced,
    /// Một lượt gọi không qua chuỗi đang treo.
    Negation(Seat),
    Chain {
        seat: Seat,
        passes: u8,
    },
    /// Mỗi bước giải một mắt xích, từ cuối về đầu.
    Resolve,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Why {
    Rule,
    Cost,
    Effect,
    Tribute,
    Material,
    ByBattle,
    ByEffect,
    /// Bị phá theo luật, không bởi ai: trang bị mất chủ, quái mượn không còn chỗ về (ST-11, CTRL-2).
    /// Với giao diện vẫn là một lần bị phá như trên.
    #[serde(rename = "by_effect")]
    ByRule,
}
#[derive(Clone, PartialEq, Eq, Debug)]
pub enum Fact {
    Moved {
        from: Zone,
        to: Zone,
        why: Why,
    },
    /// Làm nguyên liệu hoặc bị hiến tế, phát sau khi lượt gọi xong.
    Used(Why),
    Summoned(How),
    SetDown,
    Flipped,
    Turned,
    Attack(Option<Obj>),
    Aimed,
    Targeted,
    Beat,
    Fight(FightAt),
    Lp {
        seat: Seat,
        n: i32,
        why: Why,
    },
    Activated {
        effect: u8,
        link: u8,
    },
    Resolved {
        link: u8,
        end: Fate,
    },
    Enter(Stage),
    Shuffled(Seat),
    Shown,
    Tossed(bool),
    /// Ba việc sau chỉ `note` cho người xem, không trigger nào nghe.
    /// Có thứ giữ lá này khỏi bị phá. `true`: lá chắn đó mất luôn, `false`: nó còn hoặc lượt sau lại có.
    Spared(bool),
    /// Mắt xích vừa giải làm đòn của quái này hết trước khi tính sát thương.
    Stopped,
    /// Mắt xích vừa giải làm công, thủ hoặc tình trạng vô hiệu của quái này đổi, kể cả qua hiệu ứng duy trì.
    Changed,
}
/// Một mắt xích kết thúc ra sao.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Fate {
    Applied,
    /// Một mắt xích sau nó đã vô hiệu nó.
    Negated,
    /// Lá của nó đang bị vô hiệu trên sân.
    Muted,
    /// Mục tiêu hoặc chính lá đó không còn, hoặc không làm được gì.
    Lost,
}
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct Event {
    /// Những việc xảy ra cùng lúc có cùng số loạt.
    pub batch: u32,
    pub card: Option<Obj>,
    /// Lá đó lúc sự kiện xảy ra. Nếu là rời chỗ thì ngay trước khi rời, vì sau đó chủ, vùng và chỉ số đã khác (MOVE-9).
    pub was: Option<Seen>,
    /// Lá ở đầu kia: quái đang giao chiến với nó, hoặc quái vừa được gọi bằng nó.
    pub partner: Option<Obj>,
    /// Ai gây ra.
    pub by: Option<Seat>,
    pub fact: Fact,
}

/// Chỗ đứng của một lá, để người xem biết chiếu phim ở đâu. Trong hai bộ bài thì ô là -1.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct Spot {
    pub seat: Seat,
    pub zone: Zone,
    pub slot: i8,
}
/// Sự kiện dành cho người xem: thêm chỗ đứng lúc đó, và cả hai có biết đó là lá gì không.
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct Note {
    /// Mốc dùng khi soát, kể cả lúc hiệu ứng chuyển chặng ngay giữa bước.
    #[cfg(test)]
    pub(super) timing: (Stage, Seat),
    pub ev: Event,
    pub at: Option<Spot>,
    pub from: Option<Spot>,
    pub to: Option<Spot>,
    pub open: bool,
}
impl std::ops::Deref for Note {
    type Target = Event;
    fn deref(&self) -> &Event {
        &self.ev
    }
}

/// Không ghi ghế: ai đang điều khiển lá lúc `Check` thì người đó được kích hoạt (TRG-15).
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct Pending {
    pub src: Obj,
    pub effect: u8,
    pub batch: u32,
    pub cause: Vec<Obj>,
    pub partner: Option<Obj>,
}
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct Link {
    pub seat: Seat,
    pub src: Obj,
    pub print: Print,
    pub effect: u8,
    pub from: Zone,
    /// Chính lá phép, bẫy đang được kích hoạt, không phải hiệu ứng của lá đã ngửa sẵn (ST-16).
    pub whole: bool,
    pub targets: [Vec<Obj>; 2],
    pub cause: Vec<Obj>,
    pub partner: Option<Obj>,
    pub paid: Vec<Seen>,
    /// Hai cách vô hiệu có hậu quả khác nhau (NEG-1 đến NEG-4).
    pub no_act: bool,
    pub no_fx: bool,
    pub done: bool,
    /// Nguồn đã dính vô hiệu kéo dài khi mắt xích còn chờ. Nguồn rời sân cũng không gỡ được (NEG-6).
    pub muted: bool,
}
/// Lượt gọi còn vô hiệu được. Quái chưa lên sân nằm ở `Zone::Void`; Flip Summon thì quái đã ở trên sân.
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct Try {
    pub card: Obj,
    pub seat: Seat,
    pub slot: u8,
    pub guard: bool,
    pub how: How,
    pub proper: bool,
    pub came: Zone,
    /// Quái đã hiến tế hoặc làm nguyên liệu.
    pub paid: Vec<Obj>,
    pub negated: bool,
}
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct Fight {
    pub from: Obj,
    pub to: Option<Obj>,
    /// Quái của bên thủ lúc chọn mục tiêu, và chúng đã đổi lần nào chưa (BAT-7).
    pub foes: Vec<Obj>,
    pub moved: bool,
    /// Quái đánh đã bị đổi thế, bị úp hoặc đổi chủ. Quay lại như cũ cũng không cứu được đòn (BAT-12).
    pub over: bool,
    /// Đã thực sự tính sát thương, kể cả khi không ai mất LP (DMG-13).
    pub calculated: bool,
}
/// Thay đổi do hiệu ứng đã giải. Số trong `give` đã tính xong.
#[derive(Clone, PartialEq, Debug)]
pub struct Mod {
    pub to: Obj,
    pub give: Give,
    pub until: Until,
    pub turn: u16,
    pub stamp: u32,
    /// Quái chỉ tự tăng cho chính nó: hết tác dụng khi nó bị vô hiệu (ATK-14).
    pub own: bool,
}
#[derive(Clone, PartialEq, Debug)]
pub struct Bar {
    pub seat: Seat,
    pub no: No,
    pub until: Until,
    pub turn: u16,
}
/// Quyền điều khiển mượn, sẽ trả lại (CTRL-1).
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct Loan {
    pub card: Obj,
    pub back: Seat,
    pub until: Until,
    pub turn: u16,
}
#[derive(Clone, PartialEq, Debug)]
pub struct Due {
    pub at: PhaseIs,
    pub run: &'static [Item],
    pub cx: Cx,
}
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct Spent {
    pub seat: Seat,
    pub print: Print,
    pub effect: u8,
    pub limit: Limit,
}
/// Những gì một hiệu ứng đang chạy có thể nhắc tới.
#[derive(Clone, PartialEq, Debug)]
pub struct Cx {
    pub seat: Seat,
    pub src: Obj,
    /// Hiệu ứng đang được kích hoạt hoặc đang giải.
    pub fx: Option<&'static Effect>,
    /// Lá sẽ rời chỗ để trả phí, nên không còn tính là ở đó khi xét hiệu ứng làm được gì.
    pub gone: Vec<Uid>,
    pub targets: [Vec<Obj>; 2],
    pub cause: Vec<Obj>,
    pub partner: Option<Obj>,
    pub paid: Vec<Seen>,
    pub it: Vec<Obj>,
    pub why: Why,
    /// Mắt xích đang bị đáp.
    pub answered: Option<usize>,
}
/// splitmix64. Nằm trong State nên chạy lại vẫn ra cùng kết quả.
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct Rng(pub u64);
impl Rng {
    pub fn below(&mut self, n: usize) -> usize {
        self.0 = self.0.wrapping_add(0x9e37_79b9_7f4a_7c15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
        ((u128::from(z ^ (z >> 31)) * n as u128) >> 64) as usize
    }
    pub fn shuffle<T>(&mut self, v: &mut [T]) {
        for i in (1..v.len()).rev() {
            v.swap(i, self.below(i + 1));
        }
    }
}
#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Reason {
    Lp,
    Deck,
    WinCard,
    Surrender,
    /// Hết giờ khi đang phải trả lời.
    Time,
    Aborted,
}

#[derive(Clone, PartialEq, Debug)]
pub struct State {
    pub r: &'static Rules,
    pub rng: Rng,
    pub turn: u16,
    pub active: Seat,
    pub stage: Stage,
    pub win: Win,
    /// Chặng người đang lượt muốn tới.
    pub want: Stage,
    pub p: [Player; 2],
    pub cards: Vec<Inst>,
    pub batch: u32,
    pub stamp: u32,
    /// Loạt mới nhất đã được đem ra hỏi.
    pub offered: u32,
    /// Sự kiện chưa dò trigger, sự kiện chờ lần `Check` tới, và sự kiện đang được phép đáp (FET-10).
    pub raw: Vec<Event>,
    pub new: Vec<Event>,
    pub fresh: Vec<Event>,
    /// Mọi sự kiện của bước đang chạy, cho người xem.
    pub log: Vec<Note>,
    /// Từ lúc mắt xích này bắt đầu giải đã có bước nào làm được chưa.
    pub acted: bool,
    pub pending: Vec<Pending>,
    /// Trigger "khi bị lật" sinh ra ở `DmgBefore`, đợi tới `DmgAfter` (DMG-8).
    pub held: Vec<Pending>,
    /// Hiệu ứng `on: phase` đã dùng trong chặng này.
    pub phased: Vec<(Obj, u8)>,
    /// Lượt này lá nào đã được "lần đầu bị phá thì không bị phá" của lá duy trì nào cứu.
    pub saved: Vec<(Obj, Obj)>,
    pub chain: Vec<Link>,
    pub summon: Option<Try>,
    pub fight: Option<Fight>,
    pub mods: Vec<Mod>,
    /// Từng hiệu ứng duy trì đang có tác dụng, và lúc nó bắt đầu.
    pub began: Vec<(Obj, u8, u32)>,
    pub bars: Vec<Bar>,
    pub loans: Vec<Loan>,
    pub due: Vec<Due>,
    pub spent: Vec<Spent>,
    pub counters: Vec<(Obj, String, u8)>,
    /// Bản cuối cùng của những lá vừa rời chỗ, để đọc ATK của lá đã bị diệt.
    pub ghosts: Vec<Seen>,
    /// Có người ngồi máy khác: cửa sổ nào cũng hỏi, kể cả khi không có gì để đáp.
    pub decoy: bool,
    /// Bản bot nghĩ thử: không ai xem, nên khỏi so bàn trước và sau mỗi mắt xích.
    pub dream: bool,
    /// Ai đang gây ra việc: chủ mắt xích đang giải.
    pub actor: Option<Seat>,
    /// 0, 1, hoặc -1 là không ai thắng, kèm lý do.
    pub over: Option<(i8, Reason)>,
    /// Các câu trả lời của bước đang chạy, đọc lần lượt.
    pub answers: Vec<u16>,
    pub at: usize,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Ask {
    Act,
    Respond,
    Trigger,
    Order,
    Target,
    Cost,
    Pick,
    Tribute,
    Material,
    Slot,
    Stance,
    Victim,
    Replay,
    Discard,
    Option,
}
#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Act {
    Pass,
    Done,
    Go(Stage),
    Summon,
    Set,
    Flip,
    Turn,
    OwnWay,
    Synchro,
    Xyz,
    Link,
    Attack,
    Activate,
    Card,
    Slot,
    Number,
    /// Bỏ các câu vừa trả lời trong bước này.
    Back,
}
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct Opt {
    pub act: Act,
    pub card: Option<Uid>,
    pub n: u8,
}
impl Opt {
    pub fn plain(act: Act) -> Self {
        Self {
            act,
            card: None,
            n: 0,
        }
    }
    pub fn card(act: Act, u: Uid) -> Self {
        Self {
            act,
            card: Some(u),
            n: 0,
        }
    }
}
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct Prompt {
    pub seat: Seat,
    pub ask: Ask,
    pub source: Option<Uid>,
    /// Đã chọn mấy lá, cần ít nhất và nhiều nhất mấy lá.
    pub picked: u8,
    pub min: u8,
    pub max: u8,
    pub opts: Vec<Opt>,
}
pub enum Halt {
    Ask(Prompt),
    Over,
}
pub type Go<T = ()> = Result<T, Halt>;

pub fn on_field(z: Zone) -> bool {
    matches!(z, Zone::Monster | Zone::Support | Zone::Ground)
}

impl State {
    /// Bàn trống ở Main 1. Mọi thế cờ dựng tay đều bắt đầu từ đây rồi `add` từng lá.
    pub fn empty(r: &'static Rules, turn: u16, active: Seat) -> Self {
        let p = || Player {
            lp: 8000,
            normal: 1,
            boosted: false,
            called: vec![],
            deck: vec![],
            hand: vec![],
            grave: vec![],
            out: vec![],
            extra: vec![],
        };
        Self {
            r,
            rng: Rng(1),
            turn,
            active,
            stage: Stage::Main1,
            win: Win::Open,
            want: Stage::Main1,
            p: [p(), p()],
            cards: vec![],
            batch: 0,
            stamp: 0,
            offered: 0,
            raw: vec![],
            new: vec![],
            fresh: vec![],
            log: vec![],
            acted: false,
            pending: vec![],
            held: vec![],
            phased: vec![],
            saved: vec![],
            chain: vec![],
            summon: None,
            fight: None,
            mods: vec![],
            began: vec![],
            bars: vec![],
            loans: vec![],
            due: vec![],
            spent: vec![],
            counters: vec![],
            decoy: false,
            ghosts: vec![],
            actor: None,
            over: None,
            dream: false,
            answers: vec![],
            at: 0,
        }
    }
    /// Xáo bài rồi chia năm lá trên cùng, không đổi bài (SET-5).
    pub fn deal(
        r: &'static Rules,
        main: [&[String]; 2],
        extra: [&[String]; 2],
        seed: u64,
        first: Seat,
    ) -> Self {
        let mut s = Self::empty(r, 1, first);
        s.rng = Rng(seed);
        for seat in 0..2 {
            for c in main[seat] {
                s.add(seat as Seat, c, Zone::Deck);
            }
            s.rng.shuffle(&mut s.p[seat].deck);
            for c in extra[seat] {
                s.add(seat as Seat, c, Zone::Extra);
            }
            for _ in 0..5 {
                let Some(u) = s.p[seat].deck.pop() else { break };
                s.p[seat].hand.push(u);
                s.m(u).zone = Zone::Hand;
            }
        }
        (s.stage, s.win) = (Stage::Draw, Win::Enter);
        s
    }
    /// Đặt một lá vào bàn mà không phát sự kiện nào.
    pub fn add(&mut self, seat: Seat, code: &str, zone: Zone) -> Uid {
        let uid = Uid(self.cards.len() as u16);
        let slot = if matches!(zone, Zone::Monster | Zone::Support) {
            self.gaps(seat, zone)[0]
        } else {
            0
        };
        self.cards.push(Inst {
            print: self.r.print(code),
            owner: seat,
            ctrl: seat,
            zone,
            slot,
            visit: 0,
            up: zone == Zone::Monster,
            guard: false,
            proper: false,
            how: None,
            came: None,
            placed: 0,
            attacks: 0,
            turned: false,
            used: 0,
            used_up: 0,
            host: None,
            marked: None,
        });
        if let Some(l) = self.pile(seat, zone) {
            l.push(uid);
        }
        uid
    }

    pub fn c(&self, u: Uid) -> &Inst {
        &self.cards[u.0 as usize]
    }
    pub(super) fn m(&mut self, u: Uid) -> &mut Inst {
        &mut self.cards[u.0 as usize]
    }
    pub fn obj(&self, uid: Uid) -> Obj {
        Obj {
            uid,
            visit: self.c(uid).visit,
        }
    }
    pub fn here(&self, o: Obj) -> bool {
        self.c(o.uid).visit == o.visit
    }
    pub fn row(&self, u: Uid) -> &'static Row {
        &self.r.rows[self.c(u).print as usize]
    }
    pub fn everyone(&self) -> impl Iterator<Item = Uid> + use<> {
        (0..self.cards.len() as u16).map(Uid)
    }
    pub(super) fn pile(&mut self, seat: Seat, z: Zone) -> Option<&mut Vec<Uid>> {
        let p = &mut self.p[seat as usize];
        Some(match z {
            Zone::Deck => &mut p.deck,
            Zone::Hand => &mut p.hand,
            Zone::Grave => &mut p.grave,
            Zone::Out => &mut p.out,
            Zone::Extra => &mut p.extra,
            _ => return None,
        })
    }
    pub fn field(&self, seat: Seat) -> impl Iterator<Item = Uid> + '_ {
        self.everyone()
            .filter(move |u| self.c(*u).ctrl == seat && on_field(self.c(*u).zone))
    }
    pub fn units(&self, seat: Seat) -> impl Iterator<Item = Uid> + '_ {
        self.field(seat)
            .filter(|u| self.c(*u).zone == Zone::Monster)
    }
    /// Quái nằm dưới một quái Xyz.
    pub fn under(&self, host: Obj) -> impl Iterator<Item = Uid> + '_ {
        self.everyone()
            .filter(move |u| self.c(*u).zone == Zone::Under && self.c(*u).host == Some(host))
    }
    /// Ô trống trong năm ô chính. Lượt gọi đang treo đã giữ ô của nó (T157).
    pub(super) fn gaps(&self, seat: Seat, z: Zone) -> Vec<u8> {
        let kept = |k: u8| {
            z == Zone::Monster
                && self
                    .summon
                    .as_ref()
                    .is_some_and(|t| t.seat == seat && t.slot == k)
        };
        (0..5)
            .filter(|k| {
                !kept(*k)
                    && !self
                        .cards
                        .iter()
                        .any(|c| c.zone == z && c.ctrl == seat && c.slot == *k)
            })
            .collect()
    }

    // ---- sự kiện ----
    pub(super) fn emit(&mut self, card: Option<Obj>, fact: Fact) {
        self.tell(card, None, None, self.actor, fact);
    }
    pub(super) fn tell(
        &mut self,
        card: Option<Obj>,
        was: Option<Seen>,
        partner: Option<Obj>,
        by: Option<Seat>,
        fact: Fact,
    ) {
        // Thua trận thì lá ở đầu kia là quái đã hạ nó.
        let partner = partner.or_else(|| {
            let f = self.fight.as_ref().filter(|_| {
                matches!(
                    fact,
                    Fact::Moved {
                        why: Why::ByBattle,
                        ..
                    }
                )
            })?;
            if card.is_some_and(|o| o.uid == f.from.uid) {
                f.to
            } else {
                Some(f.from)
            }
        });
        // Lá đã dùng làm nguyên liệu thì nhớ nó như lúc còn đứng ở chỗ cũ.
        let was = was.or_else(|| {
            let old = |o: Obj| {
                self.ghosts
                    .iter()
                    .rfind(|g| g.obj.uid == o.uid && g.obj.visit + 1 == o.visit)
                    .copied()
            };
            card.filter(|_| matches!(fact, Fact::Used(_))).and_then(old)
        });
        let was = was.or_else(|| card.map(|o| self.look(o.uid, true)));
        let e = Event {
            batch: self.batch,
            card,
            was,
            partner,
            by,
            fact,
        };
        self.note(e.clone());
        self.raw.push(e);
    }
    pub(super) fn spot(&self, u: Uid) -> Spot {
        let c = self.c(u);
        let p = &self.p[c.owner as usize];
        let at = |l: &[Uid]| l.iter().rposition(|x| *x == u).map_or(-1, |i| i as i8);
        let slot = match c.zone {
            Zone::Hand => at(&p.hand),
            Zone::Grave => at(&p.grave),
            Zone::Out => at(&p.out),
            Zone::Deck | Zone::Extra | Zone::Void => -1,
            _ => c.slot as i8,
        };
        Spot {
            seat: c.ctrl,
            zone: c.zone,
            slot,
        }
    }
    /// Thứ tự lá đưa ra không được nói gì về bộ bài hay lá úp: xếp theo chỗ đứng, trong bộ bài thì theo mã in (INFO-9).
    pub(super) fn line_up(&self, v: &mut [Uid]) {
        v.sort_by_cached_key(|u| {
            let (c, s) = (self.c(*u), self.spot(*u));
            let print = if c.zone == Zone::Deck { c.print } else { 0 };
            (c.zone == Zone::Deck, print, s.seat, s.zone as u8, s.slot)
        });
    }
    /// Cả hai cùng biết đó là lá gì.
    pub fn public(&self, u: Uid) -> bool {
        let c = self.c(u);
        match c.zone {
            Zone::Hand | Zone::Deck | Zone::Extra => false,
            z => c.up || !on_field(z),
        }
    }
    /// Chuyện của một lá mà chỉ người xem cần biết.
    pub(super) fn hint(&mut self, card: Obj, fact: Fact) {
        self.note(Event {
            batch: self.batch,
            card: Some(card),
            was: None,
            partner: None,
            by: self.actor,
            fact,
        });
    }
    /// Ghi cho người xem.
    pub(super) fn note(&mut self, ev: Event) {
        let card = ev.card.map(|o| o.uid);
        let to = match ev.fact {
            Fact::Attack(to) => to,
            _ => ev.partner,
        };
        let open = matches!(ev.fact, Fact::Shown | Fact::Activated { .. })
            || card.is_some_and(|u| self.public(u))
            || ev.was.is_some_and(|w| w.up && on_field(w.zone));
        self.log.push(Note {
            #[cfg(test)]
            timing: (self.stage, self.active),
            at: card.map(|u| self.spot(u)),
            from: None,
            to: to.map(|o| self.spot(o.uid)),
            open,
            ev,
        });
    }
    /// Lá vừa đổi chỗ còn được chỉnh chủ, ô hay mặt úp: ghi lại chỗ đứng cho đúng.
    pub(super) fn renote(&mut self, u: Uid) {
        let (at, public) = (self.spot(u), self.public(u));
        if let Some(n) = self.log.iter_mut().rev().find(|n| {
            n.ev.card.is_some_and(|o| o.uid == u) && matches!(n.ev.fact, Fact::Moved { .. })
        }) {
            n.at = Some(at);
            n.open = public
                || n.ev.was.is_some_and(|w| {
                    w.up && on_field(w.zone) || matches!(w.zone, Zone::Grave | Zone::Out)
                });
        }
    }
    /// Việc sau đây xảy ra sau việc trước đó, không cùng lúc.
    pub(super) fn split(&mut self) {
        self.collect();
        self.batch += 1;
    }
    pub(super) fn tick(&mut self) -> u32 {
        self.stamp += 1;
        self.stamp
    }

    // ---- đổi chỗ ----
    pub(super) fn mv(&mut self, u: Uid, to: Zone, slot: u8, why: Why) {
        let by = self.actor;
        self.mv_by(u, to, slot, why, by);
    }
    /// Chụp cả nhóm sắp rời chỗ cùng lúc: chỉ số của lá sau không được đổi vì lá trước đã đi (MOVE-7).
    pub(super) fn shot(&self, all: impl Iterator<Item = Uid>) -> Vec<Seen> {
        let _cold = self.freeze();
        all.map(|u| self.look(u, true)).collect()
    }
    pub(super) fn mv_by(&mut self, u: Uid, to: Zone, slot: u8, why: Why, by: Option<Seat>) {
        self.mv_as(self.look(u, true), to, slot, why, by);
    }
    /// Dời lá đã chụp sẵn. Lá đã đổi chỗ từ lúc chụp thì đọc lại.
    pub(super) fn mv_as(&mut self, was: Seen, to: Zone, slot: u8, why: Why, by: Option<Seat>) {
        let u = was.obj.uid;
        let was = if self.here(was.obj) {
            was
        } else {
            self.look(u, true)
        };
        let left = self.spot(u);
        let old = *self.c(u);
        let ty = self.row(u).ty;
        let to = match to {
            Zone::Hand | Zone::Deck if ty.extra() => Zone::Extra,
            // Token rời sân là biến mất (TOK-2).
            _ if ty == Type::Token && !on_field(to) => Zone::Void,
            _ => to,
        };
        if let Some(l) = self.pile(old.owner, old.zone) {
            if let Some(i) = l.iter().rposition(|x| *x == u) {
                l.remove(i);
            }
        }
        let stay = on_field(to);
        let keep = stay || matches!(to, Zone::Grave | Zone::Out | Zone::Void | Zone::Under);
        *self.m(u) = Inst {
            ctrl: if stay || to == Zone::Void {
                old.ctrl
            } else {
                old.owner
            },
            zone: to,
            slot,
            visit: old.visit + 1,
            up: stay,
            guard: false,
            proper: old.proper && keep,
            how: old.how.filter(|_| to == Zone::Out),
            came: old.came.filter(|_| to == Zone::Out),
            placed: self.turn,
            attacks: 0,
            turned: false,
            used: 0,
            used_up: 0,
            host: None,
            marked: None,
            ..old
        };
        if let Some(l) = self.pile(old.owner, to) {
            l.push(u);
        }
        self.shed(was.obj);
        self.ghosts.push(was);
        let now = self.obj(u);
        self.tell(
            Some(now),
            Some(was),
            None,
            by,
            Fact::Moved {
                from: old.zone,
                to,
                why,
            },
        );
        self.log.last_mut().expect("vừa ghi").from = Some(left);
        self.renote(u);
        // Quái Xyz rời sân thì nguyên liệu xuống Mộ, không phải "tách" (SUM-53).
        for m in self.under(was.obj).collect::<Vec<_>>() {
            self.mv_by(m, Zone::Grave, 0, Why::Rule, by);
        }
    }
    /// Lá rời chỗ hoặc bị úp: mọi thay đổi và dấu trên nó mất hết (ATK-15, CNT-2).
    pub(super) fn shed(&mut self, o: Obj) {
        self.mods.retain(|m| m.to != o);
        self.counters.retain(|c| c.0 != o);
        self.saved.retain(|s| s.0 != o && s.1 != o);
        // Việc hẹn "tới End Phase" trên nó cũng hết (POS-8, POS-11).
        for d in &mut self.due {
            let Cx { it, targets, .. } = &mut d.cx;
            for v in targets.iter_mut().chain([it]) {
                v.retain(|x| *x != o);
            }
        }
    }
    pub(super) fn shuffle(&mut self, seat: Seat) {
        self.rng.shuffle(&mut self.p[seat as usize].deck);
        self.emit(None, Fact::Shuffled(seat));
    }

    // ---- LP, rút bài, hết ván ----
    pub(super) fn end<T>(&mut self, winner: i8, why: Reason) -> Go<T> {
        self.over = Some((winner, why));
        Err(Halt::Over)
    }
    /// Đổi LP của cả hai cùng lúc rồi mới xét thua, nên cùng về 0 là hoà (WIN-2).
    /// Dấu `?` ở mọi chỗ gọi chặn phần còn lại của hiệu ứng, chuỗi và trigger (WIN-3).
    pub(super) fn lp(&mut self, n: [i32; 2], why: Why, card: Option<Obj>) -> Go {
        for seat in [self.active, 1 - self.active] {
            let d = n[seat as usize];
            if d != 0 {
                let p = &mut self.p[seat as usize];
                p.lp = (p.lp + d).max(0);
                self.tell(card, None, None, self.actor, Fact::Lp { seat, n: d, why });
            }
        }
        match (self.p[0].lp, self.p[1].lp) {
            (0, 0) => self.end(-1, Reason::Lp),
            (0, _) => self.end(1, Reason::Lp),
            (_, 0) => self.end(0, Reason::Lp),
            _ => Ok(()),
        }
    }
    /// Thiếu bài cho một lần rút là thua (WIN-5); cả hai cùng thiếu là hoà (WIN-7).
    pub(super) fn draw(&mut self, n: [usize; 2], why: Why) -> Go {
        let short = |i: usize| self.p[i].deck.len() < n[i];
        match (short(0), short(1)) {
            (true, true) => return self.end(-1, Reason::Deck),
            (true, _) => return self.end(1, Reason::Deck),
            (_, true) => return self.end(0, Reason::Deck),
            _ => {}
        }
        for seat in [self.active, 1 - self.active] {
            for _ in 0..n[seat as usize] {
                let u = *self.p[seat as usize].deck.last().expect("đã đếm");
                self.mv(u, Zone::Hand, 0, why);
            }
        }
        Ok(())
    }

    // ---- hỏi ----
    /// Câu hỏi chỉ có một đáp án thì không hỏi, nên cũng không có trên băng.
    pub(super) fn ask(&mut self, p: Prompt) -> Go<Opt> {
        // Tự chọn hộ khi chỉ còn một lá kín hợp lệ là nói cho đối thủ biết chỉ có một lá như vậy.
        let secret = |o: &Opt| o.card.is_some_and(|u| !self.public(u));
        let bait = self.decoy && p.opts.iter().any(secret);
        self.ask_or(p, bait)
    }
    /// Câu mồi (`bait`) thì hỏi cả khi chỉ có một đáp án, để khoảng dừng không nói ra điều gì.
    pub(super) fn ask_or(&mut self, p: Prompt, bait: bool) -> Go<Opt> {
        debug_assert!(!p.opts.is_empty(), "câu hỏi không có đáp án: {p:?}");
        let i = match self.answers.get(self.at) {
            _ if p.opts.len() == 1 && !bait => 0,
            Some(i) => {
                self.at += 1;
                *i as usize
            }
            None => return Err(Halt::Ask(p)),
        };
        Ok(p.opts[i])
    }
    pub(super) fn ask_one(
        &mut self,
        seat: Seat,
        ask: Ask,
        source: Option<Uid>,
        opts: Vec<Opt>,
    ) -> Go<Opt> {
        self.ask(Prompt {
            seat,
            ask,
            source,
            picked: 0,
            min: 1,
            max: 1,
            opts,
        })
    }
    /// Chọn nhiều lá, mỗi lần một lá. `offer` chỉ đưa lá còn dẫn tới một bộ hợp lệ; `done` cho biết dừng được chưa.
    pub(super) fn choose(
        &mut self,
        (seat, ask, source): (Seat, Ask, Uid),
        [min, max]: [usize; 2],
        offer: &dyn Fn(&Self, &[Uid]) -> Vec<Uid>,
        done: &dyn Fn(&Self, &[Uid]) -> bool,
    ) -> Go<Vec<Uid>> {
        let mut got = vec![];
        while got.len() < max {
            let mut from = offer(self, &got);
            let deck = |u: &Uid| self.c(*u).zone == Zone::Deck;
            self.line_up(&mut from);
            from.dedup_by(|a, b| deck(a) && deck(b) && self.c(*a).print == self.c(*b).print);
            if from.is_empty() {
                break;
            }
            let mut opts: Vec<Opt> = from.iter().map(|u| Opt::card(Act::Card, *u)).collect();
            if got.len() >= min && done(self, &got) {
                opts.push(Opt::plain(Act::Done));
            }
            let (picked, min, max) = (got.len() as u8, min as u8, max as u8);
            match self
                .ask(Prompt {
                    seat,
                    ask,
                    source: Some(source),
                    picked,
                    min,
                    max,
                    opts,
                })?
                .card
            {
                Some(u) => got.push(u),
                None => break,
            }
        }
        Ok(got)
    }
}
