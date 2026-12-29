//! Lá nào khớp mô tả nào, hiệu ứng duy trì nào đang sống, và ATK DEF hiện tại. Không lưu gì lên lá: tính khi cần.
use super::data::*;
use super::state::*;
use super::text::{ban_text, give_text};
use super::view::Mark;
use std::cell::RefCell;
use std::marker::PhantomData;
use std::rc::Rc;

#[derive(Clone, Copy, PartialEq, Debug)]
enum Change {
    Gain(i32),
    Is(i32),
    Original(i32),
    Half,
}
/// `stamp`: lúc áp dụng, hoặc lúc nguồn duy trì bắt đầu có tác dụng.
#[derive(Clone, Copy, PartialEq, Debug)]
struct Layer {
    stamp: u32,
    lasting: bool,
    change: Change,
}
fn newest(layers: &[Layer], test: fn(&Change) -> bool) -> Option<&Layer> {
    layers
        .iter()
        .filter(|l| test(&l.change))
        .max_by_key(|l| l.stamp)
}
fn origin(layers: &[Layer]) -> Option<&Layer> {
    newest(layers, |c| matches!(c, Change::Original(_)))
}
/// "Trở thành" đang có hiệu lực.
fn becomes(layers: &[Layer]) -> Option<&Layer> {
    // "Gốc trở thành" từ hiệu ứng đã giải xoá "trở thành" có trước nó (ATK-6).
    let wiped = origin(layers).filter(|l| !l.lasting).map_or(0, |l| l.stamp);
    newest(layers, |c| matches!(c, Change::Is(_))).filter(|l| l.lasting || l.stamp >= wiped)
}
/// Cộng trừ có trước mốc này không còn được tính: "trở thành" từ hiệu ứng đã giải
/// chứa sẵn chúng (ATK-4), loại duy trì thì không (ATK-7).
fn after(layers: &[Layer]) -> u32 {
    becomes(layers)
        .filter(|l| !l.lasting)
        .map_or(0, |l| l.stamp)
}
/// Số bên trong, có thể âm (ATK-11). Hiện ra thì lấy `max(0)`.
fn value(printed: i32, layers: &[Layer]) -> i32 {
    let number = |l: &Layer| match l.change {
        Change::Original(n) | Change::Is(n) | Change::Gain(n) => n,
        Change::Half => 0,
    };
    let start = becomes(layers).or(origin(layers)).map_or(printed, number);
    let after = after(layers);
    let gains: i32 = layers
        .iter()
        .filter(|l| matches!(l.change, Change::Gain(_)) && l.stamp >= after)
        .map(number)
        .sum();
    layers
        .iter()
        .filter(|l| l.change == Change::Half)
        .fold(start + gains, |n, _| half(n))
}
/// Số lẻ làm tròn lên từ một nửa (ATK-10).
pub(super) fn half(n: i32) -> i32 {
    (n + 1).div_euclid(2)
}

/// Một lệnh `give` đang có tác dụng lên một lá.
pub(super) struct Gift<'a> {
    pub give: &'a Give,
    stamp: u32,
    lasting: bool,
    pub src: Uid,
}
pub struct Stats {
    pub atk: i32,
    pub def: i32,
}

/// Các hiệu ứng duy trì còn sống, và các lá đang bị vô hiệu.
type Lasting = (Vec<(Uid, u8, &'static Effect)>, Vec<Uid>);
type Cold = Option<(*const State, Option<Rc<Lasting>>)>;
thread_local! {
    /// Bàn đang bị `freeze` và kết quả đã tính cho nó. Con trỏ chỉ để so, không bao giờ được đọc.
    static COLD: RefCell<Cold> = const { RefCell::new(None) };
}
pub(super) struct Frozen<'a>(Cold, PhantomData<&'a State>);
impl Drop for Frozen<'_> {
    fn drop(&mut self) {
        COLD.set(self.0.take());
    }
}

impl State {
    // ---- lá khớp mô tả ----
    /// `deep` tính cả hiệu ứng duy trì. Lúc đang tính chính hiệu ứng duy trì thì đọc số in trên lá, để không quay vòng.
    pub(super) fn look(&self, u: Uid, deep: bool) -> Seen {
        let (c, row) = (self.c(u), self.row(u));
        if let Some(s) = c.marked {
            return Seen {
                ctrl: c.ctrl,
                zone: c.zone,
                up: c.up,
                guard: c.guard,
                ..s
            };
        }
        let live = deep && c.zone == Zone::Monster;
        let Stats { atk, def } = if live {
            self.stats(u)
        } else {
            Stats {
                atk: row.atk,
                def: row.def,
            }
        };
        let level = if live { self.level(u) } else { row.level };
        Seen {
            obj: self.obj(u),
            print: c.print,
            ctrl: c.ctrl,
            zone: c.zone,
            up: c.up,
            guard: c.guard,
            atk,
            def,
            level,
        }
    }
    /// Con số và tình trạng vô hiệu mà bàn đang ghi trên từng quái ngửa.
    pub(super) fn shown(&self) -> Vec<(Obj, i32, i32, bool)> {
        if self.dream {
            return vec![];
        }
        let _cold = self.freeze();
        let up = |u: &Uid| self.c(*u).zone == Zone::Monster && self.c(*u).up;
        self.everyone()
            .filter(up)
            .map(|u| {
                let v = self.look(u, true);
                (v.obj, v.atk, v.def, self.negated(u))
            })
            .collect()
    }
    /// `anywhere`: mô tả không ghi vùng thì vùng nào cũng được, thay vì chỉ vùng quái.
    pub(super) fn matches(
        &self,
        f: &Filter,
        s: &Seen,
        me: Seat,
        src: Option<Uid>,
        anywhere: bool,
    ) -> bool {
        let row = &self.r.rows[s.print as usize];
        let class = row.ty.class();
        let place = if f.at.is_empty() {
            anywhere || s.zone == Zone::Monster
        } else {
            f.at.contains(&s.zone)
        };
        place
            && side(f.side, s.ctrl, me)
            && f.class.is_none_or(|k| k == class)
            // Token là Quái thường (TOK-1).
            && (f.types.is_empty() || f.types.contains(&row.ty) || row.ty == Type::Token && f.types.contains(&Type::Normal))
            && f.theme.as_ref().is_none_or(|t| *t == row.theme)
            && f.card.as_ref().is_none_or(|k| *k == row.code)
            && f.except.as_ref().is_none_or(|k| *k != row.code)
            // Quái Xyz có Rank, quái Link có Rating, không có Cấp (SUM-55).
            && f.level.is_none_or(|[a, b]| class == Class::Monster && !matches!(row.ty, Type::Xyz | Type::Link) && (a..=b).contains(&s.level))
            && f.atk.is_none_or(|[a, b]| (a..=b).contains(&s.atk))
            && f.face.is_none_or(|x| (x == Face::Up) == s.up)
            && f.pose.is_none_or(|p| match p {
                Pose::Attack => !s.guard,
                Pose::Defense => s.guard,
                Pose::Down => !s.up,
                Pose::Swap => true,
            })
            && f.tuner.is_none_or(|t| t == row.tuner)
            && f.effect.is_none_or(|e| e == (class == Class::Monster && (row.ty == Type::Effect || !row.fx.is_empty())))
            && !(f.other && src == Some(s.obj.uid))
    }
    fn fits_raw(&self, f: &Filter, u: Uid, me: Seat, src: Option<Uid>, deep: bool) -> bool {
        // Phần lớn lá nằm sai vùng, loại trước cho nhanh. `matches` vẫn xét lại đủ.
        let zone = self.c(u).zone;
        if zone != Zone::Monster && f.at.is_empty() || !f.at.is_empty() && !f.at.contains(&zone) {
            return false;
        }
        // Lá bị vô hiệu kích hoạt còn nằm chờ dọn nhưng không được đếm là lá trên sân (NEG-2, DB 24148).
        if on_field(zone) && self.voided(self.obj(u)) {
            return false;
        }
        self.matches(
            f,
            &self.look(u, deep && (f.atk.is_some() || f.level.is_some())),
            me,
            src,
            false,
        )
    }
    pub(super) fn fits(&self, f: &Filter, u: Uid, me: Seat, src: Option<Uid>) -> bool {
        self.fits_raw(f, u, me, src, true)
    }
    /// Như `fits`, nhưng mô tả không ghi vùng thì vùng nào cũng được.
    pub(super) fn suits(&self, f: &Filter, u: Uid, me: Seat) -> bool {
        self.matches(
            f,
            &self.look(u, f.atk.is_some() || f.level.is_some()),
            me,
            None,
            true,
        )
    }
    fn all_raw(&self, f: &Filter, me: Seat, src: Option<Uid>, deep: bool) -> Vec<Uid> {
        let mut v: Vec<Uid> = self
            .everyone()
            .filter(|u| self.fits_raw(f, *u, me, src, deep))
            .collect();
        // Thứ tự không được nói gì về thứ tự bộ bài.
        if f.at.contains(&Zone::Deck) {
            v.sort_by_key(|u| (self.c(*u).zone, self.c(*u).print, u.0));
        }
        v
    }
    pub(super) fn all(&self, f: &Filter, me: Seat, src: Option<Uid>) -> Vec<Uid> {
        self.all_raw(f, me, src, true)
    }

    // ---- điều kiện và con số ----
    pub(super) fn conds(&self, cs: &[Cond], me: Seat, src: Uid, deep: bool) -> bool {
        let count = |f: &Filter| self.all_raw(f, me, Some(src), deep).len();
        cs.iter().all(|c| match c {
            Cond::Have { of, min } => count(of) >= *min as usize,
            Cond::Compare { more, than } => count(more) > count(than),
            Cond::None(f) => count(f) == 0,
            Cond::Turn(s) => side(*s, self.active, me),
            Cond::Phase(p) => p.contains(&self.stage.phase()),
            Cond::LpAtMost(s, n) => (0..2).any(|i| side(*s, i, me) && self.p[i as usize].lp <= *n),
            Cond::LpBehind => self.p[me as usize].lp < self.p[1 - me as usize].lp,
        })
    }
    /// ATK, DEF của một lá mà hiệu ứng nhắc tới: đang ở đâu thì đọc ở đó, đã rời sân thì đọc bản cuối cùng trên sân.
    fn recall(&self, o: Obj, deep: bool) -> Seen {
        let gone = |s: &&Seen| {
            s.obj.uid == o.uid
                && s.zone == Zone::Monster
                && (s.obj.visit == o.visit || s.obj.visit + 1 == o.visit)
        };
        if self.here(o) && self.c(o.uid).zone == Zone::Monster {
            return self.look(o.uid, deep);
        }
        self.ghosts
            .iter()
            .rev()
            .find(gone)
            .copied()
            .unwrap_or_else(|| self.look(o.uid, deep))
    }
    pub(super) fn num(&self, n: &Num, cx: &Cx, deep: bool) -> i32 {
        let sum = |s: &Sel, get: fn(&Seen) -> i32| -> i32 {
            if *s == Sel::Paid {
                return cx.paid.iter().map(get).sum();
            }
            self.named(s, cx, deep)
                .into_iter()
                .map(|o| get(&self.recall(o, deep)))
                .sum()
        };
        match n {
            Num::N(n) => *n,
            Num::Per { per, each } => {
                per * self.all_raw(each, cx.seat, Some(cx.src.uid), deep).len() as i32
            }
            Num::Among { per, among } => {
                per * if **among == Sel::Paid {
                    cx.paid.len()
                } else {
                    self.named(among, cx, deep).len()
                } as i32
            }
            Num::Half { half_lp } => half(
                self.p[if *half_lp == Side::Mine {
                    cx.seat
                } else {
                    1 - cx.seat
                } as usize]
                    .lp,
            ),
            Num::Atk { atk_of, half: h } => {
                let n = sum(atk_of, |s| s.atk);
                if *h {
                    half(n)
                } else {
                    n
                }
            }
            Num::Def { def_of } => sum(def_of, |s| s.def),
        }
    }
    /// Những lá đã biết sẵn, không cần hỏi ai. Không xét lá đó còn ở chỗ cũ không.
    pub(super) fn named(&self, s: &Sel, cx: &Cx, deep: bool) -> Vec<Obj> {
        match s {
            Sel::Target => cx.targets[0].clone(),
            Sel::Second => cx.targets[1].clone(),
            Sel::This => vec![cx.src],
            Sel::It => cx.it.clone(),
            Sel::Cause => cx.cause.clone(),
            Sel::Partner => cx.partner.into_iter().collect(),
            Sel::Answered => cx
                .answered
                .map(|i| self.chain[i].src)
                .or(self.summon.as_ref().map(|t| t.card))
                .into_iter()
                .collect(),
            Sel::Host => self.c(cx.src.uid).host.into_iter().collect(),
            Sel::Paid => cx.paid.iter().map(|s| s.obj).collect(),
            Sel::All(f) => self
                .all_raw(f, cx.seat, Some(cx.src.uid), deep)
                .into_iter()
                .map(|u| self.obj(u))
                .collect(),
            Sel::Pick(_) => unreachable!("phải hỏi người chơi"),
        }
    }

    // ---- hiệu ứng duy trì ----
    pub(super) fn quiet_cx(&self, src: Uid) -> Cx {
        Cx {
            seat: self.c(src).ctrl,
            src: self.obj(src),
            fx: None,
            gone: vec![],
            targets: [vec![], vec![]],
            cause: vec![],
            partner: None,
            paid: vec![],
            it: vec![],
            why: Why::Effect,
            answered: None,
        }
    }
    /// Lá đang ngửa trên sân, đã giải xong lượt kích hoạt của chính nó.
    pub(super) fn working(&self, u: Uid) -> bool {
        let c = self.c(u);
        c.up && on_field(c.zone)
            // Quái đang lật để gọi thì chưa gọi xong, chưa có hiệu lực (FLIP-5).
            && self.summon.as_ref().is_none_or(|t| t.card.uid != u)
            && !self.chain.iter().any(|l| {
                // Lượt kích hoạt bị vô hiệu thì lá này không bao giờ có hiệu lực (NEG-1).
                (!l.done || l.no_act)
                    && l.src == self.obj(u)
                    && l.whole
            })
    }
    fn hits(&self, to: &Sel, src: Uid, u: Uid) -> bool {
        match to {
            Sel::This => src == u,
            Sel::Host => self.c(src).host == Some(self.obj(u)),
            Sel::All(f) => self.fits_raw(f, u, self.c(src).ctrl, Some(src), false),
            _ => false,
        }
    }
    /// Thứ tự cố định: ai bị vô hiệu trước, rồi mới tới ai còn ban được gì (NEG-7).
    /// Trả về các hiệu ứng duy trì còn sống, và các lá đang bị vô hiệu.
    fn lasting(&self) -> Rc<Lasting> {
        let me: *const State = self;
        let old = COLD.with_borrow(|c| match c {
            Some((s, found)) if *s == me => found.clone(),
            _ => None,
        });
        old.unwrap_or_else(|| {
            let found = Rc::new(self.find_lasting());
            COLD.with_borrow_mut(|c| {
                if let Some((_, slot)) = c.as_mut().filter(|c| c.0 == me) {
                    *slot = Some(found.clone());
                }
            });
            found
        })
    }
    /// Trong lúc giữ giá trị trả về, bàn này đang bị mượn nên không ai sửa được, vì vậy `lasting` chỉ tính một lần.
    pub(super) fn freeze(&self) -> Frozen<'_> {
        let me: *const State = self;
        let old = COLD.take();
        let found = old.as_ref().filter(|c| c.0 == me).and_then(|c| c.1.clone());
        COLD.set(Some((me, found)));
        Frozen(old, PhantomData)
    }
    fn find_lasting(&self) -> Lasting {
        let mut out: Vec<Uid> = self
            .mods
            .iter()
            .filter(|m| m.give == Give::Negated && self.here(m.to))
            .map(|m| m.to.uid)
            .collect();
        let mut all: Vec<(Uid, u8, &'static Effect)> = vec![];
        for u in self.everyone() {
            // Quái đã thua trận thì hiệu ứng duy trì của nó tắt ngay (DMG-19).
            if self.r.lasting(self.c(u).print) && self.working(u) && self.c(u).marked.is_none() {
                all.extend(
                    self.row(u)
                        .fx
                        .iter()
                        .enumerate()
                        .filter(|(_, e)| e.kind == Kind::Static && e.from.is_empty())
                        .map(|(k, e)| (u, k as u8, e)),
                );
            }
        }
        if all.is_empty() {
            return (all, out);
        }
        all.sort_by_key(|(u, k, _)| self.since(*u, *k));
        let on =
            |u: Uid, e: &Effect| e.cond.is_empty() || self.conds(&e.cond, self.c(u).ctrl, u, false);
        for &(src, _, e) in &all {
            for op in ops(&e.run) {
                if let Op::Give { to, give, .. } = op {
                    if give.contains(&Give::Negated) && !out.contains(&src) && on(src, e) {
                        out.extend(
                            self.everyone()
                                .filter(|u| on_field(self.c(*u).zone) && self.hits(to, src, *u)),
                        );
                    }
                }
            }
        }
        all.retain(|(u, _, e)| !out.contains(u) && on(*u, e));
        (all, out)
    }
    /// Lúc hiệu ứng duy trì thứ `k` của lá này bắt đầu có tác dụng.
    fn since(&self, u: Uid, k: u8) -> u32 {
        let o = self.obj(u);
        let hit = self.began.iter().find(|b| b.0 == o && b.1 == k);
        hit.map_or(u32::MAX, |b| b.2)
    }
    /// Lá trên sân này đang bị vô hiệu hiệu ứng.
    pub(super) fn negated(&self, u: Uid) -> bool {
        self.lasting().1.contains(&u)
    }
    pub(super) fn gifts<T>(
        &self,
        u: Uid,
        mut f: impl FnMut(&Self, Gift) -> Option<T>,
    ) -> Option<T> {
        let o = self.obj(u);
        let found = self.lasting();
        let (live, out) = &*found;
        // Quái Link không có thủ để tăng, giảm hay hoán đổi (POS-7).
        let link = self.row(u).ty == Type::Link;
        for m in self
            .mods
            .iter()
            .filter(|m| m.to == o && !(m.own && out.contains(&u)) && !(link && m.give.guards()))
        {
            let hit = f(
                self,
                Gift {
                    give: &m.give,
                    stamp: m.stamp,
                    lasting: false,
                    src: u,
                },
            );
            if hit.is_some() {
                return hit;
            }
        }
        for &(src, k, e) in live {
            for op in ops(&e.run) {
                if let Op::Give { to, give, .. } = op {
                    if self.hits(to, src, u) {
                        // Hiệu ứng duy trì của chính con quái luôn tính là có trước mọi "trở thành"
                        // đã giải, kể cả khi điều kiện đúng sau đó (DB 11911, 13052).
                        let stamp = if src == u { 0 } else { self.since(src, k) };
                        for give in give.iter().filter(|g| !(link && g.guards())) {
                            let hit = f(
                                self,
                                Gift {
                                    give,
                                    stamp,
                                    lasting: true,
                                    src,
                                },
                            );
                            if hit.is_some() {
                                return hit;
                            }
                        }
                    }
                }
            }
        }
        None
    }
    pub(super) fn has(&self, u: Uid, test: impl Fn(&Give) -> bool) -> bool {
        self.gifts(u, |_, g| test(g.give).then_some(())).is_some()
    }
    /// Lượt đánh mỗi Battle Phase.
    pub(super) fn swings(&self, u: Uid) -> u8 {
        let mut n = 1;
        self.gifts(u, |_, g| {
            if let Give::Attacks(k) = g.give {
                n = n.max(*k);
            }
            None::<()>
        });
        n
    }
    pub fn level(&self, u: Uid) -> i32 {
        if let Some(s) = &self.c(u).marked {
            return s.level;
        }
        let mut n = self.row(u).level;
        self.gifts(u, |_, g| {
            if let Give::Level(k) = g.give {
                n += k;
            }
            None::<()>
        });
        n.max(1)
    }
    /// Công gốc đang có: lần đổi mới nhất, không có thì số in trên lá (DB 22612).
    fn original(&self, u: Uid) -> i32 {
        let mut last = None;
        self.gifts(u, |_, g| {
            if let Give::OriginalAtk(x) = g.give {
                last = last.max(Some((g.stamp, *x)));
            }
            None::<()>
        });
        last.map_or(self.row(u).atk, |l| l.1)
    }
    /// Mọi thay đổi trên công, trên thủ, và hai số có đang đổi chỗ không.
    fn layers(&self, u: Uid) -> (Vec<Layer>, Vec<Layer>, bool) {
        let (mut atk, mut def, mut swap) = (vec![], vec![], false);
        self.gifts(u, |s, g| {
            let n = |n: &Num| s.num(n, &s.quiet_cx(g.src), false);
            let layer = |change| Layer {
                stamp: g.stamp,
                lasting: g.lasting,
                change,
            };
            match g.give {
                Give::Atk(x) => atk.push(layer(Change::Gain(n(x)))),
                Give::Def(x) => def.push(layer(Change::Gain(n(x)))),
                Give::AtkIs(x) => atk.push(layer(Change::Is(n(x)))),
                Give::DefIs(x) => def.push(layer(Change::Is(n(x)))),
                Give::OriginalAtk(x) => atk.push(layer(Change::Original(*x))),
                Give::OriginalTimes(k) => {
                    atk.push(layer(Change::Is(s.original(u) * i32::from(*k))))
                }
                Give::AtkHalved => atk.push(layer(Change::Half)),
                Give::Swapped => swap = !swap,
                _ => {}
            }
            None::<()>
        });
        (atk, def, swap)
    }
    pub(super) fn hidden_stats(&self, u: Uid) -> Stats {
        let row = self.row(u);
        let (atk, def, swap) = self.layers(u);
        let (a, d) = (value(row.atk, &atk), value(row.def, &def));
        if swap {
            Stats { atk: d, def: a }
        } else {
            Stats { atk: a, def: d }
        }
    }
    pub fn stats(&self, u: Uid) -> Stats {
        // Quái đã thua trận giữ chỉ số lúc tính sát thương tới khi rời sân (DMG-17).
        if let Some(s) = &self.c(u).marked {
            return Stats {
                atk: s.atk,
                def: s.def,
            };
        }
        let s = self.hidden_stats(u);
        Stats {
            atk: s.atk.max(0),
            def: s.def.max(0),
        }
    }
    /// Có lệnh cấm nào đang đè lên người này không.
    pub(super) fn barred(&self, seat: Seat, test: impl Fn(&No) -> bool) -> bool {
        self.bars.iter().any(|b| b.seat == seat && test(&b.no))
            || self.lasting().0.iter().any(|(src, _, e)| ops(&e.run).any(|o| matches!(o, Op::Lock { who, no, .. } if side(*who, seat, self.c(*src).ctrl) && test(no))))
    }

    /// Mọi thứ đang tác động lên một quái ngửa, bằng lời. Cộng trừ không còn được tính thì không kể.
    pub(super) fn marks(&self, u: Uid) -> Vec<Mark> {
        let mut out = vec![];
        let (atk, def, _) = self.layers(u);
        let (atk, def) = (after(&atk), after(&def));
        self.gifts(u, |s, g| {
            if matches!(g.give, Give::Atk(_)) && g.stamp < atk
                || matches!(g.give, Give::Def(_)) && g.stamp < def
            {
                return None;
            }
            let print = s.c(g.src).print;
            let id = if g.lasting { i32::from(print) } else { -1 };
            out.push(Mark::new(
                id,
                give_text(&s.r.rows, print, g.give, g.lasting),
            ));
            None::<()>
        });
        out
    }
    pub(super) fn bans(&self, seat: Seat) -> Vec<Mark> {
        let live = self.lasting();
        let made = self
            .bars
            .iter()
            .filter(|b| b.seat == seat)
            .map(|b| Mark::new(-1, ban_text(&self.r.rows, 0, &b.no)));
        let kept = live.0.iter().flat_map(|(src, _, e)| {
            let c = self.c(*src);
            ops(&e.run).filter_map(move |o| match o {
                Op::Lock { who, no, .. } if side(*who, seat, c.ctrl) => Some(Mark::new(
                    c.print.into(),
                    ban_text(&self.r.rows, c.print, no),
                )),
                _ => None,
            })
        });
        made.chain(kept).collect()
    }

    /// Dọn sau mỗi lệnh: trang bị mất chỗ bám thì bị phá, lá duy trì nào vừa có hoặc vừa hết tác dụng.
    pub(super) fn settle(&mut self) {
        // Đòn bị chặn hay thôi đánh cũng là hết đòn, trước cả lúc mở cửa đáp trả.
        if self.fight.is_none() {
            self.mods.retain(|m| m.until != Until::DamageEnd);
            self.bars.retain(|b| b.until != Until::DamageEnd);
        }
        for u in self.everyone().collect::<Vec<_>>() {
            let c = self.c(u);
            if self.row(u).ty == Type::Equip && c.zone == Zone::Support && self.working(u) {
                let holds = c.host.is_some_and(|h| {
                    self.here(h) && self.c(h.uid).zone == Zone::Monster && self.c(h.uid).up
                });
                if !holds {
                    self.mv_by(u, Zone::Grave, 0, Why::ByRule, None);
                }
            }
        }
        let live = self.lasting();
        // Chỉ số quái tự đổi cho mình mất hẳn khi nó bị vô hiệu, hết vô hiệu cũng không trở lại (ATK-14, DB 18191).
        let lost = |m: &Mod| m.own && m.give.stat() && live.1.contains(&m.to.uid);
        let kept: Vec<Mod> = self.mods.iter().filter(|m| !lost(m)).cloned().collect();
        if kept.len() < self.mods.len() {
            self.mods = kept;
        }
        let mut on: Vec<(Obj, u8)> = live.0.iter().map(|l| (self.obj(l.0), l.1)).collect();
        on.sort_by_key(|(o, k)| (o.uid.0, *k));
        self.began.retain(|b| on.contains(&(b.0, b.1)));
        for (o, k) in on {
            if !self.began.iter().any(|b| (b.0, b.1) == (o, k)) {
                let now = self.tick();
                self.began.push((o, k, now));
            }
        }
    }
    /// WIN-8: xét sau khi chia bài, trước mọi trigger, và sau mỗi mắt xích.
    pub(super) fn check_win(&mut self) -> Go {
        if !self.r.wins {
            return Ok(());
        }
        let wins = |seat: Seat| {
            self.everyone().any(|u| {
                let c = self.c(u);
                c.ctrl == seat
                    && self.row(u).fx.iter().any(|e| {
                        let place = if e.from.is_empty() {
                            self.working(u)
                        } else {
                            e.from.contains(&c.zone)
                        };
                        e.kind == Kind::Static
                            && place
                            && ops(&e.run).any(|o| *o == Op::Win)
                            && self.conds(&e.cond, seat, u, true)
                    })
            })
        };
        match (wins(0), wins(1)) {
            (true, true) => self.end(-1, Reason::WinCard),
            (true, _) => self.end(0, Reason::WinCard),
            (_, true) => self.end(1, Reason::WinCard),
            _ => Ok(()),
        }
    }
    pub(super) fn mod_num(&self, give: &Give, to: Uid, cx: &Cx) -> Give {
        let n = |n: &Num| Num::N(self.num(n, cx, true));
        let now = self.hidden_stats(to);
        match give {
            Give::Atk(x) => Give::Atk(n(x)),
            Give::Def(x) => Give::Def(n(x)),
            Give::AtkIs(x) => Give::AtkIs(n(x)),
            Give::DefIs(x) => Give::DefIs(n(x)),
            // Hiệu ứng đã giải đóng băng số hiện tại thành một con số (ATK-4).
            Give::OriginalTimes(k) => Give::AtkIs(Num::N(self.original(to) * i32::from(*k))),
            Give::AtkHalved => Give::AtkIs(Num::N(half(now.atk.max(0)))),
            other => other.clone(),
        }
    }
    /// Lượt để tính thời hạn. Dùng trong lượt đối thủ thì "lượt kế tiếp của họ" chưa phải lượt này.
    pub(super) fn born(&self, until: Until, me: Seat) -> u16 {
        self.turn + u16::from(until == Until::TheirTurnEnd && self.active != me)
    }
    pub(super) fn give(&mut self, to: Obj, give: &Give, until: Until, cx: &Cx) {
        let list = if *give == Give::Swapped {
            let s = self.stats(to.uid);
            vec![Give::AtkIs(Num::N(s.def)), Give::DefIs(Num::N(s.atk))]
        } else {
            vec![self.mod_num(give, to.uid, cx)]
        };
        // Hiệu ứng đổi được cả quái khác thì phần nó tự cho mình cũng ở lại khi nó bị vô hiệu (NEG-14).
        let alone = |e: &Effect| {
            let wide = |o: &Op| matches!(o, Op::Give { to, .. } if *to != Sel::This);
            !ops(&e.run).flat_map(Op::deep).any(wide)
        };
        let own = cx.src.uid == to.uid
            && self.row(to.uid).ty.class() == Class::Monster
            && cx.fx.is_none_or(alone);
        for give in list {
            let kills: fn(&Give) -> bool = match give {
                Give::AtkIs(_) => |g| matches!(g, Give::Atk(_) | Give::AtkIs(_)),
                Give::DefIs(_) => |g| matches!(g, Give::Def(_) | Give::DefIs(_)),
                // Công gốc mới xoá hẳn "công trở thành" cũ, hết hạn cũng không sống lại (ATK-6).
                Give::OriginalAtk(_) => |g| matches!(g, Give::AtkIs(_)),
                _ => |_| false,
            };
            self.mods.retain(|m| m.to != to || !kills(&m.give));
            let stamp = self.tick();
            self.mods.push(Mod {
                to,
                give,
                until,
                turn: self.born(until, cx.seat),
                stamp,
                own,
            });
        }
    }
}
/// `who` nhìn từ phía `me` có bao gồm ghế `seat` không.
pub(super) fn side(who: Side, seat: Seat, me: Seat) -> bool {
    who == Side::Both || (who == Side::Mine) == (seat == me)
}
