use serde::{Deserialize, Serialize};

pub type Print = u16;

macro_rules! words { ($($(#[$m:meta])* $n:ident { $($(#[$a:meta])* $v:ident),+ $(,)? })+) => { $(
    $(#[$m])* #[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Debug, Hash, Serialize, Deserialize)]
    #[serde(rename_all = "snake_case")] pub enum $n { $($(#[$a])* $v),+ }
)+ } }

words! {
    Zone { Deck, Hand, Monster, Support, Ground, Grave, Out, Extra, Under, Void }
    Type { Normal, Effect, Ritual, Fusion, Synchro, Xyz, Link, Token,
           Spell, Quick, Continuous, Equip, Field, Rite, Trap, Lasting, Counter }
    Class { Monster, Spell, Trap }
    #[derive(Default)] Side { Mine, Theirs, #[default] Both }
    Face { Up, Down }
    Pose { Attack, Defense, Down, Swap }
    Kind { Activate, Ignition, Trigger, Quick, Flip, Static }
    How { Normal, Tribute, Flip, Special, Fusion, Ritual, Synchro, Xyz, Link }
    Join { Then, IfSo, And, Also }
    /// `end_phase` trả lại trong End Phase, `turn_end` hết hạn khi lượt đóng (TURN-15).
    /// `their_turn_end` là hết lượt kế tiếp của đối thủ, dùng trong lượt của ai cũng vậy.
    Until { DamageEnd, EndPhase, TurnEnd, NextTurnEnd, TheirTurnEnd, Forever }
    By { Battle, Effect, Any }
    /// Vì sao một lá rời chỗ hoặc vì sao mất LP.
    Via { Battle, Effect, Cost, Tribute, Material }
    /// Suy ra từ các bước, không ai ghi tay (NEG-12).
    Does { Draw, Search, Summon, Destroy, Banish, Burn, Negate, GraveSummon }
    What { Activation, Effect, Summon, Attack }
    PhaseIs { Draw, Standby, Main, Battle, End }
    FightAt { Start, Before, Calc, After, End }
}

impl Type {
    pub fn class(self) -> Class {
        use Type::*;
        match self {
            Normal | Effect | Ritual | Fusion | Synchro | Xyz | Link | Token => Class::Monster,
            Spell | Quick | Continuous | Equip | Field | Rite => Class::Spell,
            Trap | Lasting | Counter => Class::Trap,
        }
    }
    /// Quái nằm trong Extra Deck.
    pub fn extra(self) -> bool {
        matches!(self, Type::Fusion | Type::Synchro | Type::Xyz | Type::Link)
    }
}
fn no(b: &bool) -> bool {
    !*b
}
fn one() -> u8 {
    1
}
fn is_one(n: &u8) -> bool {
    *n == 1
}
fn both(s: &Side) -> bool {
    *s == Side::Both
}
fn mine() -> Side {
    Side::Mine
}
fn is_mine(s: &Side) -> bool {
    *s == Side::Mine
}

/// Trường nào có mặt thì phải đúng. Trường vắng mặt không giới hạn gì.
#[derive(Clone, PartialEq, Debug, Default, Serialize, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct Filter {
    #[serde(skip_serializing_if = "both")]
    pub side: Side,
    /// Để trống là vùng quái.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub at: Vec<Zone>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub class: Option<Class>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub types: Vec<Type>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub theme: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub card: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub except: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub level: Option<[i32; 2]>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub atk: Option<[i32; 2]>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub face: Option<Face>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pose: Option<Pose>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tuner: Option<bool>,
    /// Quái có hiệu ứng, kể cả quái từ Extra Deck.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub effect: Option<bool>,
    /// Trừ chính lá này.
    #[serde(skip_serializing_if = "no")]
    pub other: bool,
    /// Chỉ lá đã gây ra sự kiện.
    #[serde(skip_serializing_if = "no")]
    pub cause: bool,
}
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Pick {
    #[serde(default = "one", skip_serializing_if = "is_one")]
    pub n: u8,
    #[serde(default, skip_serializing_if = "no")]
    pub up_to: bool,
    #[serde(default, skip_serializing_if = "no")]
    pub random: bool,
    /// Ai chọn. `both`: mỗi người chọn phần mình, người đang lượt trước (RES-2), và `side` trong `of` tính từ người chọn.
    #[serde(default = "mine", skip_serializing_if = "is_mine")]
    pub by: Side,
    pub of: Filter,
}
/// Lá mà một bước tác động tới. `it` là lá của bước ngay trước, `answered` là lá của mắt xích
/// hoặc lượt gọi đang bị đáp, `paid` là lá đã trả phí, `partner` là lá ở đầu kia của sự kiện.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Sel {
    Target,
    Second,
    This,
    It,
    Cause,
    Partner,
    Answered,
    Host,
    Paid,
    Pick(Pick),
    All(Filter),
}

#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(untagged, deny_unknown_fields)]
pub enum Num {
    N(i32),
    Per {
        per: i32,
        each: Filter,
    },
    Among {
        per: i32,
        among: Box<Sel>,
    },
    Half {
        half_lp: Side,
    },
    Atk {
        atk_of: Box<Sel>,
        #[serde(default, skip_serializing_if = "no")]
        half: bool,
    },
    Def {
        def_of: Box<Sel>,
    },
}
/// `500`, hoặc `{"n":500,"who":"both"}` khi người nhận khác mặc định của lệnh.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(untagged, deny_unknown_fields)]
pub enum Dose {
    Usual(Num),
    To { n: Num, who: Side },
}

#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Give {
    Atk(Num),
    Def(Num),
    AtkIs(Num),
    DefIs(Num),
    OriginalAtk(i32),
    OriginalTimes(u8),
    AtkHalved,
    Swapped,
    Level(i32),
    NoDestroy(By),
    /// Lần bị diệt kế tiếp thì không bị diệt. Từ hiệu ứng đã giải: dùng xong là hết. Từ hiệu ứng duy trì: lần đầu mỗi lượt.
    Shield(By),
    Untargetable,
    Negated,
    Pierce,
    NoAttack,
    Direct,
    Attacks(u8),
    /// Quái của đối thủ nếu tấn công thì phải tấn công quái này.
    Lure,
    /// Không bị chọn để đánh, và không cản đánh trực tiếp.
    Hidden,
}
impl Give {
    /// Chỉ đụng tới thủ, thứ mà quái Link không có (POS-7).
    pub fn guards(&self) -> bool {
        matches!(self, Self::Def(_) | Self::DefIs(_) | Self::Swapped)
    }
    pub fn stat(&self) -> bool {
        matches!(
            self,
            Self::Atk(_)
                | Self::Def(_)
                | Self::AtkIs(_)
                | Self::DefIs(_)
                | Self::OriginalAtk(_)
                | Self::OriginalTimes(_)
                | Self::AtkHalved
                | Self::Swapped
                | Self::Level(_)
        )
    }
}
/// Điều bị cấm.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum No {
    NormalSummon,
    SpecialSummon(Filter),
    Activate(Filter),
    Attack,
    EnterBattle,
    Search,
}

#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case", deny_unknown_fields)]
pub enum Op {
    Draw(Dose),
    Mill(Dose),
    Damage(Dose),
    Gain(Dose),
    Pay(Num),
    Destroy(Sel),
    Banish(Sel),
    Send(Sel),
    Discard(Sel),
    Tribute(Sel),
    Detach(u8),
    ToHand(Sel),
    ToDeck(Sel),
    ToField(Sel),
    Reveal(Sel),
    Summon {
        what: Sel,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        pose: Option<Pose>,
    },
    Fuse {
        of: Filter,
        with: Filter,
    },
    RiteSummon {
        of: Filter,
        with: Filter,
        #[serde(default, skip_serializing_if = "no")]
        exact: bool,
    },
    Token {
        n: u8,
        card: String,
    },
    Negate(What),
    Give {
        to: Sel,
        give: Vec<Give>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        until: Option<Until>,
    },
    Lock {
        who: Side,
        no: No,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        until: Option<Until>,
    },
    Turn {
        what: Sel,
        to: Pose,
    },
    Control {
        what: Sel,
        until: Until,
    },
    Equip(Sel),
    Attach(Sel),
    Counter {
        on: Sel,
        name: String,
        n: i32,
    },
    /// Thêm lượt gọi thường trong lượt này.
    MoreSummon(u8),
    EndBattle,
    If {
        test: Vec<Cond>,
        run: Vec<Item>,
    },
    Coin {
        heads: Vec<Item>,
        tails: Vec<Item>,
    },
    Choose(Vec<Vec<Item>>),
    Later {
        at: PhaseIs,
        run: Vec<Item>,
    },
    Win,
}
/// `"do": [bước, "then", bước]`. Chuỗi là từ nối, đối tượng là bước. Riêng `"win"` và `"end_battle"` là bước.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(try_from = "serde_json::Value", into = "serde_json::Value")]
#[allow(clippy::large_enum_variant)] // Danh sách bước ngắn và chỉ đọc, đóng hộp chỉ thêm một lần nhảy.
pub enum Item {
    Join(Join),
    Op(Op),
}
impl TryFrom<serde_json::Value> for Item {
    type Error = String;
    fn try_from(v: serde_json::Value) -> Result<Self, String> {
        // Không dùng `untagged`: cách này giữ nguyên câu báo lỗi của serde khi gõ sai tên lệnh.
        if v.is_string() && v != "win" && v != "end_battle" {
            serde_json::from_value(v)
                .map(Self::Join)
                .map_err(|e| e.to_string())
        } else {
            serde_json::from_value(v)
                .map(Self::Op)
                .map_err(|e| e.to_string())
        }
    }
}
impl From<Item> for serde_json::Value {
    fn from(i: Item) -> Self {
        match i {
            Item::Join(j) => serde_json::to_value(j),
            Item::Op(o) => serde_json::to_value(o),
        }
        .expect("dữ liệu thuần")
    }
}

/// Sự kiện nói về lá nào, xảy ra thế nào, do ai.
#[derive(Clone, PartialEq, Debug, Default, Serialize, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct Watch {
    #[serde(skip_serializing_if = "no")]
    pub this: bool,
    #[serde(skip_serializing_if = "no")]
    pub host: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub of: Option<Filter>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub how: Vec<How>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub from: Vec<Zone>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub why: Vec<Via>,
    #[serde(skip_serializing_if = "both")]
    pub by: Side,
}
#[derive(Clone, PartialEq, Debug, Default, Serialize, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct LinkWatch {
    #[serde(skip_serializing_if = "both")]
    pub side: Side,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub class: Vec<Class>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub does: Vec<Does>,
}
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum On {
    // Việc đã xảy ra.
    Summoned(Watch),
    Flipped(Watch),
    ToGrave(Watch),
    Destroyed(Watch),
    Left(Watch),
    Banished(Watch),
    /// `used`: dùng làm nguyên liệu hoặc hiến tế, phát sau khi gọi thành công. `partner` là quái vừa gọi.
    Used(Watch),
    /// `attack_declared` xem quái đánh, `aimed` xem quái bị chọn (có phát lại khi chọn lại mục tiêu, BAT-10).
    AttackDeclared(Watch),
    Aimed(Watch),
    Fight(FightAt, Watch),
    BeatInBattle(Watch),
    /// `Side` là bên mất LP, `Watch` là lá gây ra.
    Damaged(Side, Watch),
    /// Không phải trigger: chọn ở `Open` hoặc `Closing` của chặng đó, một lần mỗi chặng (TURN-6).
    Phase(PhaseIs, Side),
    // Việc còn đang treo: chỉ hiệu ứng nhanh và bẫy đáp được.
    Activated(LinkWatch),
    Summoning(Watch),
}
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Cond {
    Have {
        of: Filter,
        #[serde(default = "one", skip_serializing_if = "is_one")]
        min: u8,
    },
    /// Số lá khớp `more` nhiều hơn số lá khớp `than`.
    Compare {
        more: Filter,
        than: Filter,
    },
    None(Filter),
    Turn(Side),
    Phase(Vec<PhaseIs>),
    LpAtMost(Side, i32),
    LpBehind,
}
/// Theo bản lá, theo tên khi dùng, theo tên khi kích hoạt, cả ván, khi còn ngửa (OPT-1 đến OPT-6).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Limit {
    Copy(u8),
    Use(u8),
    Activate(u8),
    Duel(u8),
    FaceUp(u8),
}

#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Effect {
    pub kind: Kind,
    /// Để trống là chỗ thường dùng của loại lá đó.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub from: Vec<Zone>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub on: Option<On>,
    /// true là "Khi" (có thể lỡ thời điểm), false là "Nếu".
    #[serde(default, skip_serializing_if = "no")]
    pub when: bool,
    /// Bắt buộc. Áp dụng như nhau cho mọi loại, kể cả `flip`: vắng mặt nghĩa là "bạn có thể".
    #[serde(default, skip_serializing_if = "no")]
    pub must: bool,
    #[serde(default, rename = "if", skip_serializing_if = "Vec::is_empty")]
    pub cond: Vec<Cond>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub cost: Vec<Op>,
    /// Tối đa hai nhóm mục tiêu: `target` và `second`.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub target: Vec<Pick>,
    #[serde(rename = "do")]
    pub run: Vec<Item>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub limit: Option<Limit>,
    /// Dùng chung giới hạn với hiệu ứng số mấy của cùng lá.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub share: Option<u8>,
    /// Đối thủ không được đáp lại mắt xích này (FET-11).
    #[serde(default, skip_serializing_if = "no")]
    pub no_reply: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub damage_step: Option<bool>,
    /// Người viết xác nhận hiệu ứng không giới hạn, không tốn gì là cố ý.
    #[serde(default, skip_serializing_if = "no")]
    pub free: bool,
}
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Part {
    pub n: [u8; 2],
    pub of: Filter,
}
/// Tự gọi từ tay, không qua chuỗi.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct OwnWay {
    #[serde(default, rename = "if", skip_serializing_if = "Vec::is_empty")]
    pub cond: Vec<Cond>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub cost: Vec<Op>,
    /// Lần đầu phải gọi bằng cách này (REV-1).
    #[serde(default, skip_serializing_if = "no")]
    pub only: bool,
}
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Row {
    pub code: String,
    pub name: String,
    #[serde(rename = "type")]
    pub ty: Type,
    #[serde(default)]
    pub theme: String,
    #[serde(default)]
    pub level: i32,
    #[serde(default)]
    pub atk: i32,
    #[serde(default)]
    pub def: i32,
    #[serde(default, skip_serializing_if = "no")]
    pub tuner: bool,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub arrows: Vec<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub needs: Vec<Part>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub own_way: Option<OwnWay>,
    /// Mỗi lượt chỉ gọi đặc biệt lá cùng tên một lần. Lượt gọi bị vô hiệu không tính (OPT-7).
    #[serde(default, skip_serializing_if = "no")]
    pub summon_once: bool,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub fx: Vec<Effect>,
}

/// Các bước trong một dãy, bỏ từ nối.
pub fn ops(run: &[Item]) -> impl Iterator<Item = &Op> {
    run.iter().filter_map(|i| match i {
        Item::Op(o) => Some(o),
        Item::Join(_) => None,
    })
}
impl Op {
    /// Các dãy bước nằm bên trong lệnh này.
    pub fn inner(&self) -> Vec<&[Item]> {
        match self {
            Op::If { run, .. } | Op::Later { run, .. } => vec![run],
            Op::Coin { heads, tails } => vec![heads, tails],
            Op::Choose(all) => all.iter().map(Vec::as_slice).collect(),
            _ => vec![],
        }
    }
    /// Mọi con số trong lệnh này, không tính các bước bên trong.
    pub fn nums(&self) -> Vec<&Num> {
        match self {
            Op::Draw(d) | Op::Mill(d) | Op::Damage(d) | Op::Gain(d) => match d {
                Dose::Usual(n) | Dose::To { n, .. } => vec![n],
            },
            Op::Pay(n) => vec![n],
            Op::Give { give, .. } => give
                .iter()
                .filter_map(|g| match g {
                    Give::Atk(n) | Give::Def(n) | Give::AtkIs(n) | Give::DefIs(n) => Some(n),
                    _ => None,
                })
                .collect(),
            _ => vec![],
        }
    }
    /// Mọi chỗ lệnh này nhắc tới lá bài, kể cả trong con số. Không có nhánh `_`: thêm lệnh mới mà quên thì không biên dịch.
    pub fn sels(&self) -> Vec<&Sel> {
        fn num(n: &Num) -> Option<&Sel> {
            match n {
                Num::N(_) | Num::Per { .. } | Num::Half { .. } => None,
                Num::Among { among: s, .. }
                | Num::Atk { atk_of: s, .. }
                | Num::Def { def_of: s } => Some(s),
            }
        }
        match self {
            Op::Draw(_) | Op::Mill(_) | Op::Damage(_) | Op::Gain(_) | Op::Pay(_) => {
                self.nums().into_iter().filter_map(num).collect()
            }
            Op::Destroy(s)
            | Op::Banish(s)
            | Op::Send(s)
            | Op::Discard(s)
            | Op::Tribute(s)
            | Op::ToHand(s)
            | Op::ToDeck(s)
            | Op::ToField(s)
            | Op::Reveal(s)
            | Op::Equip(s)
            | Op::Attach(s)
            | Op::Summon { what: s, .. }
            | Op::Turn { what: s, .. }
            | Op::Control { what: s, .. }
            | Op::Counter { on: s, .. } => vec![s],
            Op::Give { to, .. } => std::iter::once(to)
                .chain(self.nums().into_iter().filter_map(num))
                .collect(),
            Op::Detach(_)
            | Op::Fuse { .. }
            | Op::RiteSummon { .. }
            | Op::Token { .. }
            | Op::Negate(_)
            | Op::Lock { .. }
            | Op::MoreSummon(_)
            | Op::EndBattle
            | Op::If { .. }
            | Op::Coin { .. }
            | Op::Choose(_)
            | Op::Later { .. }
            | Op::Win => vec![],
        }
    }
    /// Lệnh này và mọi lệnh bên trong nó.
    pub fn deep(&self) -> Vec<&Op> {
        std::iter::once(self)
            .chain(self.inner().into_iter().flat_map(ops).flat_map(Op::deep))
            .collect()
    }
}
impl Effect {
    /// SS-1.
    pub fn speed(&self, ty: Type) -> u8 {
        match (self.kind, ty) {
            (Kind::Activate, Type::Counter) => 3,
            (Kind::Activate, Type::Quick | Type::Trap | Type::Lasting) | (Kind::Quick, _) => 2,
            _ => 1,
        }
    }
}
