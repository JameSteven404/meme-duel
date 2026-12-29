//! Gói gửi cho một ghế. Mọi lá kín thành -1; `Uid`, hạt giống và thứ tự bộ bài không bao giờ rời lõi (INFO-9).
//! Trường nào cũng phẳng vì `JsonUtility` của Unity không đọc được `null`, từ điển hay dữ liệu đa hình.
use super::data::*;
use super::phrase::Say;
use super::run::Duel;
use super::state::*;
use super::text::{choice_text, effect_text};
use serde::Serialize;

/// Ô trống, và lá không được biết.
pub const EMPTY: i32 = -2;
pub const HIDDEN: i32 = -1;

#[derive(Clone, PartialEq, Debug, Serialize)]
pub struct View {
    pub rev: u32,
    pub turn: u16,
    pub stage: Stage,
    pub active: Seat,
    pub actor: i8,
    pub winner: i8,
    pub reason: &'static str,
    pub ask: AskView,
    pub actions: Vec<ActView>,
    pub chain: Vec<LinkView>,
    pub summon: SummonView,
    pub fight: FightView,
    pub events: Vec<EventView>,
    pub sides: [SideView; 2],
}
#[derive(Clone, PartialEq, Debug, Default, Serialize)]
pub struct AskView {
    pub kind: String,
    #[serde(flatten)]
    pub card: CardView,
    pub effect: i8,
    pub min: u8,
    pub max: u8,
    pub picked: u8,
    /// Được chen vì đối thủ muốn rời chặng, không phải vì vừa có chuyện gì xảy ra.
    pub closing: bool,
    /// Hỏi ngay sau việc của chính mình, và bỏ qua thì không mất gì: đối thủ cũng bỏ qua là mọi lá đang mời lại dùng được.
    pub spare: bool,
}
/// Một lá và chỗ nó đứng. Không có lá thì `zone` rỗng.
#[derive(Clone, PartialEq, Debug, Serialize)]
pub struct CardView {
    pub side: i8,
    pub zone: String,
    pub slot: i8,
    pub id: i32,
}
impl Default for CardView {
    fn default() -> Self {
        Self {
            side: -1,
            zone: String::new(),
            slot: -1,
            id: EMPTY,
        }
    }
}
#[derive(Clone, PartialEq, Debug, Serialize)]
pub struct ActView {
    pub act: String,
    /// Chặng muốn tới, chỉ khi `act` là `go`.
    pub stage: String,
    #[serde(flatten)]
    pub card: CardView,
    pub effect: i8,
    pub n: u8,
    /// Ô thả được khi kéo lá: quái đối thủ được phép đánh (-1 là đánh thẳng), hoặc ô mà quái Bộ phụ vào được.
    pub places: Vec<i8>,
    pub text: String,
    /// `text` tách thành cụm từ, cho bản dịch.
    pub words: String,
}
#[derive(Clone, PartialEq, Debug, Serialize)]
pub struct LinkView {
    pub seat: Seat,
    #[serde(flatten)]
    pub card: CardView,
    pub effect: u8,
    /// Lời của hiệu ứng đó, `words` như ở `ActView`.
    pub text: String,
    pub words: String,
    pub targets: Vec<CardView>,
    /// `waiting`, `done` hoặc `negated`.
    pub state: &'static str,
}
/// Lượt gọi còn vô hiệu được. Không có thì `id` là -2.
#[derive(Clone, PartialEq, Debug, Default, Serialize)]
pub struct SummonView {
    #[serde(flatten)]
    pub card: CardView,
    pub how: String,
    /// Sẽ đứng thế thủ.
    pub guard: bool,
}
/// Đòn đánh đang diễn ra. `to` để trống khi đánh trực tiếp, và cả khi mục tiêu đã rời sân: chỉ `direct` phân biệt được.
#[derive(Clone, PartialEq, Debug, Default, Serialize)]
pub struct FightView {
    pub from: CardView,
    pub to: CardView,
    pub direct: bool,
}
#[derive(Clone, PartialEq, Debug, Serialize)]
pub struct EventView {
    pub kind: String,
    /// Những việc cùng số thì xảy ra cùng lúc. Đếm lại từ 0 trong mỗi gói.
    pub batch: u32,
    #[serde(flatten)]
    pub card: CardView,
    pub from: CardView,
    pub to: CardView,
    pub by: i8,
    pub why: String,
    pub n: i32,
    /// Lời của hiệu ứng vừa kích hoạt. Sự kiện khác thì không gửi hai trường này.
    #[serde(skip_serializing_if = "String::is_empty")]
    pub text: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub words: String,
}
#[derive(Clone, PartialEq, Debug, Serialize)]
pub struct Counter {
    pub name: String,
    pub n: u8,
}
#[derive(Clone, PartialEq, Debug, Serialize)]
pub struct UnitView {
    pub id: i32,
    pub atk: i32,
    pub def: i32,
    pub level: i32,
    pub guard: bool,
    pub hidden: bool,
    pub negated: bool,
    /// Số lần đã đánh trong lượt.
    pub attacks: u8,
    pub overlay: Vec<i32>,
    pub counters: Vec<Counter>,
    /// Những gì đang tác động lên quái ngửa này.
    pub marks: Vec<Mark>,
}
/// `id`: lá đang gây ra, hoặc -1 khi hiệu ứng đã giải xong và lá đó không còn liên quan.
#[derive(Clone, PartialEq, Debug, Serialize)]
pub struct Mark {
    pub id: i32,
    pub text: String,
    pub words: String,
}
impl Mark {
    pub(super) fn new(id: i32, s: Say) -> Self {
        Self {
            id,
            text: s.text(),
            words: s.words(),
        }
    }
}
#[derive(Clone, PartialEq, Debug, Serialize)]
pub struct SupportView {
    pub id: i32,
    pub hidden: bool,
    pub negated: bool,
    /// Quái đang mang trang bị này.
    pub host_side: i8,
    pub host_slot: i8,
    pub counters: Vec<Counter>,
}
/// Một hiệu ứng đang bị chính giới hạn lượt của nó chặn. `words` như ở `ActView`.
#[derive(Clone, PartialEq, Debug, Serialize)]
pub struct SpentView {
    #[serde(flatten)]
    pub card: CardView,
    pub effect: u8,
    pub text: String,
    pub words: String,
}
#[derive(Clone, PartialEq, Debug, Serialize)]
pub struct SideView {
    pub lp: i32,
    pub deck: usize,
    pub normal: u8,
    pub hand: Vec<i32>,
    pub extra: Vec<i32>,
    pub grave: Vec<i32>,
    pub out: Vec<i32>,
    /// Bảy ô: năm ô chính rồi hai Extra Monster Zone.
    pub units: Vec<UnitView>,
    pub supports: Vec<SupportView>,
    pub ground: SupportView,
    /// Những gì người này đang không được làm.
    pub bans: Vec<Mark>,
    /// Hiệu ứng đã hết lượt dùng, trên những lá người xem được biết. Không kể bộ bài và nguyên liệu.
    pub spent: Vec<SpentView>,
}

/// Tên của một nhánh không mang dữ liệu, đúng chữ đã khai trong serde.
fn word(v: &impl Serialize) -> String {
    match serde_json::to_value(v).expect("enum") {
        serde_json::Value::String(s) => s,
        serde_json::Value::Object(m) => m.keys().next().cloned().unwrap_or_default(),
        _ => String::new(),
    }
}
struct Eye<'a> {
    s: &'a State,
    me: Seat,
}
impl Eye<'_> {
    fn id(&self, u: Uid) -> i32 {
        let c = self.s.c(u);
        // Bộ bài chính thì cả chủ cũng không được xem (INFO-3).
        let mine = c.ctrl == self.me && c.zone != Zone::Deck;
        if mine || self.s.public(u) {
            i32::from(c.print)
        } else {
            HIDDEN
        }
    }
    fn at(&self, s: Spot, id: i32) -> CardView {
        let own = s.seat == self.me;
        CardView {
            side: s.seat as i8,
            zone: word(&s.zone),
            slot: if s.zone == Zone::Extra && !own {
                -1
            } else {
                s.slot
            },
            id,
        }
    }
    /// Lá đang ở đâu lúc này.
    fn card(&self, u: Uid) -> CardView {
        self.at(self.s.spot(u), self.id(u))
    }
    fn obj(&self, o: Obj) -> CardView {
        if self.s.here(o) {
            self.card(o.uid)
        } else {
            CardView::default()
        }
    }
    fn counters(&self, u: Uid) -> Vec<Counter> {
        let o = self.s.obj(u);
        let mine = self.s.counters.iter().filter(|c| c.0 == o);
        mine.map(|c| Counter {
            name: c.1.clone(),
            n: c.2,
        })
        .collect()
    }
    fn unit(&self, u: Uid) -> UnitView {
        let c = self.s.c(u);
        let id = self.id(u);
        // Quái đã thua trận giữ con số lúc tính sát thương (DMG-17).
        let v = self.s.look(u, true);
        let known = |n: i32| if id == HIDDEN { 0 } else { n };
        UnitView {
            id,
            atk: known(v.atk),
            def: known(v.def),
            level: known(v.level),
            guard: c.guard,
            hidden: !c.up,
            negated: c.up && self.s.negated(u),
            attacks: c.attacks,
            overlay: self
                .s
                .under(self.s.obj(u))
                .map(|m| i32::from(self.s.c(m).print))
                .collect(),
            counters: self.counters(u),
            marks: if c.up { self.s.marks(u) } else { vec![] },
        }
    }
    fn support(&self, u: Option<Uid>) -> SupportView {
        let host = u.and_then(|u| self.s.c(u).host).filter(|h| self.s.here(*h));
        let host = host.map(|h| self.s.spot(h.uid));
        SupportView {
            id: u.map_or(EMPTY, |u| self.id(u)),
            hidden: u.is_some_and(|u| !self.s.c(u).up),
            negated: u.is_some_and(|u| self.s.c(u).up && self.s.negated(u)),
            host_side: host.map_or(-1, |h| h.seat as i8),
            host_slot: host.map_or(-1, |h| h.slot),
            counters: u.map_or(vec![], |u| self.counters(u)),
        }
    }
    fn side(&self, seat: Seat) -> SideView {
        let p = &self.s.p[seat as usize];
        let ids = |l: &[Uid]| l.iter().map(|u| self.id(*u)).collect();
        let on = |z: Zone, k: u8| {
            self.s
                .field(seat)
                .find(|u| self.s.c(*u).zone == z && self.s.c(*u).slot == k)
        };
        let blank = UnitView {
            id: EMPTY,
            atk: 0,
            def: 0,
            level: 0,
            guard: false,
            hidden: false,
            negated: false,
            attacks: 0,
            overlay: vec![],
            counters: vec![],
            marks: vec![],
        };
        SideView {
            lp: p.lp,
            deck: p.deck.len(),
            normal: p.normal,
            hand: ids(&p.hand),
            extra: ids(&p.extra),
            grave: ids(&p.grave),
            out: ids(&p.out),
            units: (0..7)
                .map(|k| on(Zone::Monster, k).map_or(blank.clone(), |u| self.unit(u)))
                .collect(),
            supports: (0..5).map(|k| self.support(on(Zone::Support, k))).collect(),
            ground: self.support(on(Zone::Ground, 0)),
            bans: self.s.bans(seat),
            spent: self.spent(seat),
        }
    }
    fn spent(&self, seat: Seat) -> Vec<SpentView> {
        let mut all = vec![];
        for u in self.s.everyone() {
            let c = self.s.c(u);
            let shown = on_field(c.zone)
                || matches!(c.zone, Zone::Hand | Zone::Grave | Zone::Out | Zone::Extra);
            if c.ctrl != seat || !shown || self.id(u) == HIDDEN {
                continue;
            }
            for k in 0..self.s.row(u).fx.len() {
                if !self.s.limit_ok(u, k) {
                    let say = effect_text(&self.s.r.rows, c.print, k);
                    all.push(SpentView {
                        card: self.card(u),
                        effect: k as u8,
                        text: say.text(),
                        words: say.words(),
                    });
                }
            }
        }
        all
    }
    fn places(&self, p: &Prompt, o: &Opt) -> Vec<i8> {
        let Some(u) = o.card.filter(|_| p.ask == Ask::Act) else {
            return vec![];
        };
        match o.act {
            Act::Attack => {
                let (aims, direct, _) = self.s.aims(u);
                let units = aims.iter().map(|t| self.s.c(t.uid).slot as i8);
                units.chain(direct.then_some(-1)).collect()
            }
            // Nguyên liệu chưa chọn. Chọn bộ không mở được ô đó thì lõi hỏi lại ô.
            Act::Synchro | Act::Xyz | Act::Link => {
                self.s.reach(u).into_iter().map(|k| k as i8).collect()
            }
            _ => vec![],
        }
    }
    fn act(&self, p: &Prompt, o: &Opt) -> ActView {
        let rows = &self.s.r.rows;
        // Đang giải mắt xích nào thì các nhánh là của hiệu ứng đó.
        let link = || {
            self.s
                .chain
                .iter()
                .find(|l| l.done && Some(l.src.uid) == p.source)
        };
        let text = match (o.act, o.card) {
            (Act::Activate, Some(u)) => effect_text(rows, self.s.c(u).print, o.n as usize),
            (Act::Number, _) if p.ask == Ask::Option => link().map_or(Say::Nil, |l| {
                choice_text(rows, l.print, l.effect as usize, o.n as usize)
            }),
            _ => Say::Nil,
        };
        // Lá trong bộ bài chỉ lộ ra khi luật cho tìm, và chỉ lộ mã, không lộ chỗ.
        let card = o.card.map_or(CardView::default(), |u| {
            let mut v = self.card(u);
            if self.s.c(u).zone == Zone::Deck {
                v.id = i32::from(self.s.c(u).print);
            }
            v
        });
        ActView {
            act: word(&o.act),
            stage: if let Act::Go(to) = &o.act {
                word(to)
            } else {
                String::new()
            },
            card,
            effect: if o.act == Act::Activate {
                o.n as i8
            } else {
                -1
            },
            n: o.n,
            places: self.places(p, o),
            text: text.text(),
            words: text.words(),
        }
    }
    fn event(&self, n: &Note, batch: u32) -> EventView {
        let holds = |s: Option<Spot>| {
            s.is_some_and(|s| s.seat == self.me && !matches!(s.zone, Zone::Deck | Zone::Void))
        };
        let id = match n.card {
            None => EMPTY,
            Some(o) if n.open || holds(n.at) || holds(n.from) => i32::from(self.s.c(o.uid).print),
            Some(_) => HIDDEN,
        };
        // Rời ô nào trên tay thì chỉ chủ nó biết, nếu không lá vừa tìm rồi úp sẽ lộ (INFO-9).
        let spot = |s: Option<Spot>| {
            s.map_or(CardView::default(), |mut s| {
                if s.zone == Zone::Hand && s.seat != self.me {
                    s.slot = -1;
                }
                self.at(s, HIDDEN)
            })
        };
        let mut card = n.at.map_or(CardView::default(), |s| self.at(s, id));
        let (kind, why, v) = match &n.fact {
            Fact::Moved { why, .. } => ("moved", Some(*why), 0),
            Fact::Used(why) => ("used", Some(*why), 0),
            Fact::Summoned(_) => ("summoned", None, 0),
            Fact::SetDown => ("set", None, 0),
            Fact::Flipped => ("flipped", None, 0),
            Fact::Turned => ("turned", None, 0),
            Fact::Attack(_) => ("attack", None, 0),
            Fact::Aimed => ("aimed", None, 0),
            Fact::Targeted => ("targeted", None, 0),
            Fact::Beat => ("beat", None, 0),
            Fact::Fight(_) => ("fight", None, 0),
            Fact::Lp { n, why, .. } => ("lp", Some(*why), *n),
            Fact::Activated { link, .. } => ("activated", None, i32::from(*link)),
            Fact::Resolved { link, .. } => ("resolved", None, i32::from(*link)),
            Fact::Enter(_) => ("enter", None, 0),
            Fact::Shuffled(_) => ("shuffled", None, 0),
            Fact::Shown => ("shown", None, 0),
            Fact::Tossed(up) => ("tossed", None, i32::from(*up)),
            Fact::Spared(broke) => ("spared", None, i32::from(*broke)),
            Fact::Stopped => ("stopped", None, 0),
            Fact::Changed => ("changed", None, 0),
        };
        let say = match (&n.fact, u16::try_from(id)) {
            (Fact::Activated { effect, .. }, Ok(print)) => {
                effect_text(&self.s.r.rows, print, *effect as usize)
            }
            _ => Say::Nil,
        };
        // Với sự kiện của một người chứ không của một lá, `side` là người đó.
        match n.fact {
            Fact::Lp { seat, .. } | Fact::Shuffled(seat) => card.side = seat as i8,
            _ => {}
        }
        EventView {
            kind: kind.into(),
            batch,
            card,
            from: spot(n.from),
            to: spot(n.to),
            by: n.by.map_or(-1, |s| s as i8),
            why: match &n.fact {
                Fact::Summoned(how) => word(how),
                Fact::Enter(to) => word(to),
                Fact::Fight(at) => word(at),
                Fact::Resolved { end, .. } => word(end),
                _ => why.map_or(String::new(), |w| word(&w)),
            },
            n: v,
            text: say.text(),
            words: say.words(),
        }
    }
}
impl Duel {
    /// `rev` của ghế: số câu ghế đó đã trả lời. Dùng độ dài băng thì đối thủ đếm được bạn đã chọn mấy lần.
    pub fn rev(&self, seat: Seat) -> u32 {
        self.own[seat as usize]
    }
    pub fn view(&self, me: Seat) -> View {
        let asked = self.ask.as_ref().filter(|p| p.seat == me);
        // Ghế không được hỏi chỉ thấy những gì đã xong, hoặc những gì chính nó đã thấy lúc trả lời.
        // Hết giờ hay xin thua giữa chừng thì mỗi ghế giữ nguyên bàn đang thấy.
        let near = asked.is_some() || self.halted == Some(me);
        let s = match &self.mid[me as usize] {
            _ if near => &self.live,
            Some(m) => m,
            None => &self.base,
        };
        let eye = Eye { s, me };
        let mut notes: Vec<&Note> = self.past.iter().skip(self.seen[me as usize]).collect();
        if near {
            let skip = self.seen[me as usize].saturating_sub(self.past.len());
            notes.extend(self.live.log.iter().skip(skip));
        }
        let (mut events, mut last, mut batch) = (vec![], None, 0);
        for n in notes {
            if last.is_some_and(|b| b != n.batch) {
                batch += 1;
            }
            last = Some(n.batch);
            events.push(eye.event(n, batch));
        }
        let over = self.base.over;
        View {
            rev: self.rev(me),
            turn: s.turn,
            stage: s.stage,
            active: s.active,
            actor: self.ask.as_ref().map_or(-1, |p| p.seat as i8),
            winner: over.map_or(-2, |o| o.0),
            reason: match over.map(|o| o.1) {
                None => "",
                Some(Reason::Lp) => "lp",
                Some(Reason::Deck) => "deck",
                Some(Reason::WinCard) => "win_card",
                Some(Reason::Surrender) => "surrender",
                Some(Reason::Time) => "time",
                Some(Reason::Aborted) => "aborted",
            },
            ask: match asked {
                Some(p) => AskView {
                    kind: word(&p.ask),
                    card: p.source.map_or(CardView::default(), |u| eye.card(u)),
                    effect: -1,
                    min: p.min,
                    max: p.max,
                    picked: p.picked,
                    closing: s.win == Win::Closing && s.chain.is_empty(),
                    // Trigger trên tay và lá "khi có chuyện vừa xảy ra" chỉ dùng được đúng lúc này (TRG-6, TRG-10).
                    spare: p.ask == Ask::Respond
                        && s.win == Win::Fast(s.active)
                        && s.chain.is_empty()
                        && !s.stage.damage()
                        // Khi cả hai bỏ qua, chọn lại mục tiêu diễn ra trước khi bàn mở (BAT-7).
                        && s.replay_attacker().is_none()
                        && !p.opts.iter().any(|o| {
                            o.card
                                .is_some_and(|u| s.row(u).fx[o.n as usize].on.is_some())
                        }),
                },
                None => AskView {
                    kind: if self.ask.is_some() {
                        "wait".into()
                    } else {
                        String::new()
                    },
                    effect: -1,
                    ..AskView::default()
                },
            },
            actions: asked.map_or(vec![], |p| p.opts.iter().map(|o| eye.act(p, o)).collect()),
            chain: s
                .chain
                .iter()
                // Hết giờ hay xin thua thì chuỗi đang chờ không bao giờ giải quyết.
                .filter(|_| self.halted.is_none())
                .map(|l| (l, effect_text(&s.r.rows, l.print, l.effect as usize)))
                .map(|(l, say)| LinkView {
                    seat: l.seat,
                    card: CardView {
                        id: i32::from(l.print),
                        ..eye.obj(l.src)
                    },
                    effect: l.effect,
                    text: say.text(),
                    words: say.words(),
                    targets: l.targets.concat().into_iter().map(|o| eye.obj(o)).collect(),
                    state: match l {
                        l if l.no_act || l.no_fx => "negated",
                        l if l.done => "done",
                        _ => "waiting",
                    },
                })
                .collect(),
            summon: s
                .summon
                .as_ref()
                .map_or(SummonView::default(), |t| SummonView {
                    card: CardView {
                        side: t.seat as i8,
                        zone: word(&Zone::Monster),
                        slot: t.slot as i8,
                        id: i32::from(s.c(t.card.uid).print),
                    },
                    how: word(&t.how),
                    guard: t.guard,
                }),
            fight: s
                .fight
                .as_ref()
                .map_or(FightView::default(), |f| FightView {
                    from: eye.obj(f.from),
                    to: f.to.map_or(CardView::default(), |t| eye.obj(t)),
                    direct: f.to.is_none(),
                }),
            events,
            sides: [eye.side(0), eye.side(1)],
        }
    }
}

/// Ván giả cho bot. Không dùng bộ thật của đối thủ, thứ tự rút của cả hai hay xúc xắc của ván.
pub fn imagine(s: &State, seat: Seat, seed: u64) -> State {
    project(s, seat, seed, None)
}

/// Chấm ngay trên bản này để cả điều kiện, con số và phép lọc trong hiệu ứng cũng không thấy bài kín.
pub(super) fn observed(s: &State, p: &Prompt) -> State {
    project(s, p.seat, 0, Some(p))
}

fn project(s: &State, seat: Seat, seed: u64, prompt: Option<&Prompt>) -> State {
    let mut w = s.clone();
    w.dream = true;
    let mut r = Rng(seed);
    // Rút theo Uid trong deck. Chỉ tráo mặt lá mà giữ dãy Uid thật vẫn để lộ thứ tự rút.
    for side in &mut w.p {
        side.deck.sort_unstable_by_key(|u| u.0);
        r.shuffle(&mut side.deck);
    }
    let foe = &mut w.p[1 - seat as usize];
    foe.hand.sort_unstable_by_key(|u| u.0);
    foe.extra.sort_unstable_by_key(|u| u.0);
    let dark = |u: &Uid| {
        let c = s.c(*u);
        let mine = c.ctrl == seat && c.zone != Zone::Deck;
        // Tên quái sắp triệu hồi và lá được phép chọn khi tìm trong bộ hiện trên View.
        let named = s.summon.as_ref().is_some_and(|t| t.card.uid == *u)
            || c.zone == Zone::Deck
                && prompt.is_some_and(|p| p.opts.iter().any(|o| o.card == Some(*u)));
        !mine && !named && !s.public(*u)
    };
    // Biết thành phần bộ của chính mình, chỉ giữ tên trên các lựa chọn đang hiện.
    let mine = || s.everyone().filter(|u| s.c(*u).ctrl == seat && dark(u));
    let mut prints: Vec<_> = mine().map(|u| s.c(u).print).collect();
    prints.sort_unstable();
    for (u, print) in mine().zip(prints) {
        w.m(u).print = print;
    }
    // Đoán theo các hệ xuất hiện nhiều nhất trong những lá đã lộ.
    // Khi hòa, lấy cả các hệ dẫn đầu. Khi chưa thấy lá nào, dùng cả kho.
    // Chọn lá có Uid nhỏ nhất sẽ làm dự đoán phụ thuộc thứ tự cấp mã.
    let mut themes: Vec<_> = s
        .everyone()
        .filter(|&u| s.c(u).owner != seat && s.c(u).zone != Zone::Void && s.public(u))
        .map(|u| s.row(u))
        .filter(|row| row.ty != Type::Token && !row.theme.is_empty())
        .map(|row| row.theme.as_str())
        .collect();
    themes.sort_unstable();
    let groups = || themes.chunk_by(|a, b| a == b);
    let most = groups().map(|group| group.len()).max().unwrap_or(0);
    let leaders: Vec<_> = groups()
        .filter(|group| group.len() == most)
        .map(|group| group[0])
        .collect();
    // Lần lượt là tay hoặc bộ chính, bộ phụ, ô sân, hàng quái và hàng hỗ trợ.
    let mut choices = <[Vec<Print>; 5]>::default();
    let mut fallback = [None; 5];
    for (i, row) in s.r.rows.iter().enumerate() {
        let mut add = |k: usize| {
            fallback[k].get_or_insert(i as Print);
            if leaders.is_empty() || leaders.contains(&row.theme.as_str()) {
                choices[k].push(i as Print);
            }
        };
        if row.ty.extra() {
            add(1);
        } else if row.ty != Type::Token {
            add(0);
            match row.ty {
                Type::Field => add(2),
                ty if ty.class() == Class::Monster => add(3),
                ty if ty.class() == Class::Trap || ty == Type::Quick => add(4),
                _ => {}
            }
        }
    }
    // Kho luật nhỏ có thể chỉ có phép thường để úp ở hàng sau.
    if fallback[4].is_none() {
        fallback[4] =
            s.r.rows
                .iter()
                .position(|r| r.ty.class() == Class::Spell && r.ty != Type::Field)
                .map(|i| i as Print);
    }
    // Cùng góc nhìn phải cho cùng mẫu. Nếu rải mặt giả theo Uid xuyên
    // các vùng, chỉ việc đổi số giữa tay và bộ đối thủ cũng đổi dự đoán.
    // Giữ Uid thật cho các liên kết, nhưng chia mẫu theo vùng và ô công khai.
    let mut hidden: Vec<_> = s
        .everyone()
        .filter(|u| s.c(*u).ctrl != seat && dark(u))
        .collect();
    hidden.sort_unstable_by_key(|&u| {
        let c = s.c(u);
        let (zone, slot) = match c.zone {
            Zone::Deck => (0, 0),
            Zone::Hand => (1, 0),
            Zone::Extra => (2, 0),
            Zone::Ground => (3, c.slot),
            Zone::Monster => (4, c.slot),
            Zone::Support => (5, c.slot),
            _ => (6, 0),
        };
        (zone, slot, u.0)
    });
    for u in hidden {
        let k = match s.c(u).zone {
            Zone::Extra => 1,
            Zone::Ground => 2,
            Zone::Monster => 3,
            Zone::Support => 4,
            _ => 0,
        };
        let v = &choices[k];
        w.m(u).print = v
            .get(r.below(v.len()))
            .copied()
            .or(fallback[k])
            .unwrap_or(0);
    }
    // Trigger đang chờ của lá kín có thể không tồn tại trên lá giả.
    w.pending.retain(|p| !dark(&p.src.uid));
    w.held.retain(|p| !dark(&p.src.uid));
    w.rng = r;
    w
}
