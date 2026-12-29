//! Chạy các bước của một hiệu ứng. Trước khi kích hoạt, `can_op` hỏi bước đó có làm được gì không.
use super::data::*;
use super::state::*;
use super::stats::side;

/// Lá này đang được chọn làm gì.
#[derive(Clone, Copy)]
pub(super) struct For<'a> {
    pub op: &'a Op,
    pub seat: Seat,
    pub cost: bool,
    /// Lá sẽ rời chỗ trước khi bước này chạy.
    pub gone: &'a [Uid],
}

impl State {
    /// Bước này có thật sự tác động được lên lá đó không.
    pub(super) fn apt(&self, w: For, u: Uid) -> bool {
        let (c, ty) = (self.c(u), self.row(u).ty);
        if self.voided(self.obj(u)) {
            return false;
        }
        // Quái đã thua trận không dùng làm phí được (DMG-10).
        if w.cost && c.marked.is_some() {
            return false;
        }
        let busy = || {
            self.chain
                .iter()
                .any(|l| l.src == self.obj(u) && !ty.stays() && l.whole)
        };
        match w.op {
            Op::ToHand(_) | Op::ToDeck(_) => {
                c.marked.is_none()
                    && !busy()
                    && !(c.zone == Zone::Deck
                        && matches!(w.op, Op::ToHand(_))
                        && self.barred(w.seat, |n| *n == No::Search))
            }
            // Quái Link không đứng thế thủ được (POS-7).
            Op::Summon { pose, .. } => {
                !(ty == Type::Link && matches!(pose, Some(Pose::Defense | Pose::Down)))
                    && self.special_ok(w.seat, u, w.gone)
            }
            Op::Discard(_) => c.zone == Zone::Hand,
            Op::Turn { to, .. } => match to {
                Pose::Down => c.up && !matches!(ty, Type::Token | Type::Link),
                Pose::Defense => ty != Type::Link && !(c.guard && c.up),
                Pose::Attack => c.guard || !c.up,
                Pose::Swap => c.up && ty != Type::Link,
            },
            Op::Control { .. } => {
                c.ctrl != w.seat && c.zone == Zone::Monster && self.has_gap(w.seat, w.gone)
            }
            Op::Equip(_) => c.zone == Zone::Monster && c.up,
            // Quái đang úp không nhận thay đổi chỉ số, và hiệu ứng nó tự cho mình cũng không còn chỗ bám.
            Op::Give { to, give, .. } => {
                let bare = *to == Sel::This || give.iter().any(Give::stat);
                let idle = ty == Type::Link && give.iter().all(Give::guards);
                !idle && (c.up || !bare || c.zone != Zone::Monster)
            }
            Op::Attach(_) => ty != Type::Token,
            _ => true,
        }
    }
    /// Lá có lượt kích hoạt đã bị vô hiệu: còn nằm chờ dọn nhưng không tính là ở trên sân (NEG-2).
    pub(super) fn voided(&self, o: Obj) -> bool {
        self.chain.iter().any(|l| l.src == o && l.whole && l.no_act)
    }
    /// Con số đọc từ một mục tiêu không còn đó: không có gì để chép, khác với chép số 0.
    fn unread(&self, g: &Give, cx: &Cx) -> bool {
        let (Give::Atk(n) | Give::Def(n) | Give::AtkIs(n) | Give::DefIs(n)) = g else {
            return false;
        };
        let (Num::Atk { atk_of: s, .. } | Num::Def { def_of: s }) = n else {
            return false;
        };
        matches!(**s, Sel::Target | Sel::Second) && self.named(s, cx, true).is_empty()
    }
    pub(super) fn dose(&self, d: &Dose, usual: Seat, cx: &Cx) -> [i32; 2] {
        let mut out = [0; 2];
        match d {
            Dose::Usual(n) => out[usual as usize] = self.num(n, cx, true).max(0),
            Dose::To { n, who } => {
                let n = self.num(n, cx, true).max(0);
                for s in 0..2 {
                    if side(*who, s, cx.seat) {
                        out[s as usize] = n;
                    }
                }
            }
        }
        out
    }
    pub(super) fn can_items(&self, run: &[Item], cx: &Cx) -> bool {
        // Bước đầu phải làm được. Nối bằng "and" thì cả cụm phải làm được, nối bằng "also" thì một bước là đủ (SS-6).
        let mut join = Join::Also;
        let mut any = None;
        for i in run {
            match i {
                Item::Join(Join::Then | Join::IfSo) => break,
                Item::Join(j) => join = *j,
                Item::Op(o) => {
                    let can = self.can_op(o, cx, false);
                    // Phép Dung hợp, Nghi lễ phải gọi được một con, dù còn việc khác để làm (SUM-22).
                    if !can && matches!(o, Op::Fuse { .. } | Op::RiteSummon { .. }) {
                        return false;
                    }
                    any = Some(match (any, join) {
                        (None, _) => can,
                        (Some(a), Join::And) => a && can,
                        (Some(a), _) => a || can,
                    });
                }
            }
        }
        any.unwrap_or(true)
    }
    /// Có lá rút sau "rồi" hay "nếu làm được" thì bộ bài phải đủ cho mọi lá rút chắc chắn, kể cả lá lấy ra trước đó (WIN-6).
    /// `sure`: lá rút nối bằng "đồng thời" cũng phải đủ bài. Đồng xu cần ít nhất một mặt như vậy.
    pub(super) fn can_draw(&self, run: &[Item], cx: &Cx, sure: bool) -> bool {
        let mut need = [0; 2];
        let (mut late, mut asked) = (false, sure);
        for i in run {
            match i {
                Item::Join(j) => late |= matches!(j, Join::Then | Join::IfSo),
                Item::Op(Op::Draw(d)) => {
                    asked |= late;
                    let n = self.dose(d, cx.seat, cx);
                    need = [need[0] + n[0], need[1] + n[1]];
                }
                Item::Op(
                    Op::ToHand(Sel::Pick(p))
                    | Op::Summon {
                        what: Sel::Pick(p), ..
                    },
                ) if p.of.at == [Zone::Deck] && p.of.side == Side::Mine && !p.up_to => {
                    need[cx.seat as usize] += i32::from(p.n);
                }
                Item::Op(Op::Coin { heads, tails })
                    if !self.can_draw(heads, cx, true) && !self.can_draw(tails, cx, true) =>
                {
                    return false
                }
                Item::Op(_) => {}
            }
        }
        !asked || (0..2).all(|i| self.p[i].deck.len() >= need[i] as usize)
    }
    pub(super) fn can_op(&self, o: &Op, cx: &Cx, cost: bool) -> bool {
        let seat = cx.seat;
        let w = For {
            op: o,
            seat,
            cost,
            gone: &cx.gone,
        };
        let free = |u: &Uid| !cx.gone.contains(u);
        let some = |s: &Sel| match s {
            Sel::Pick(p) => {
                let need = if p.up_to { 1 } else { p.n as usize };
                let enough = |by: Seat, me: Seat| {
                    let n = self
                        .all(&p.of, me, Some(cx.src.uid))
                        .into_iter()
                        .filter(|u| free(u) && self.apt(For { seat: by, ..w }, *u))
                        .count();
                    n >= if cost { need } else { need.min(1) }
                };
                match p.by {
                    Side::Both => enough(0, 0) || enough(1, 1),
                    _ => enough(seat, seat),
                }
            }
            Sel::All(f) => self
                .all(f, seat, Some(cx.src.uid))
                .into_iter()
                .any(|u| free(&u) && self.apt(w, u)),
            Sel::This => self.here(cx.src) && self.apt(w, cx.src.uid),
            // Lúc kích hoạt chưa chọn mục tiêu. Lúc giải thì mục tiêu phải còn đó (TRG-22).
            Sel::Target | Sel::Second if cx.why != Why::Cost => self
                .named(s, cx, true)
                .iter()
                .any(|o| self.here(*o) && self.apt(w, o.uid)),
            _ => true,
        };
        match o {
            Op::Draw(d) => {
                let n = self.dose(d, seat, cx);
                (0..2).all(|i| self.p[i].deck.len() >= n[i] as usize) && n != [0; 2]
            }
            Op::Mill(d) => {
                let n = self.dose(d, seat, cx);
                (0..2).all(|i| self.p[i].deck.len() >= n[i] as usize) && n != [0; 2]
            }
            Op::Pay(n) => self.p[seat as usize].lp >= self.num(n, cx, true),
            Op::Detach(n) => self.under(self.obj(cx.src.uid)).count() >= *n as usize,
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
            | Op::Control { what: s, .. } => some(s),
            Op::Give { to, .. } => some(to),
            Op::Counter { on, name, n } => {
                *n > 0 && some(on)
                    || *n < 0
                        && self.named(on, cx, true).iter().any(|o| {
                            self.counters
                                .iter()
                                .any(|c| c.0 == *o && c.1 == *name && i32::from(c.2) + n >= 0)
                        })
            }
            Op::Fuse { of, with } => !self.fusions(of, with, seat, &cx.gone).is_empty(),
            Op::RiteSummon { of, with, exact } => {
                !self.rites(of, with, *exact, seat, &cx.gone).is_empty()
            }
            Op::Token { n, card } => {
                let freed = |u: &&Uid| {
                    let c = self.c(**u);
                    c.zone == Zone::Monster && c.ctrl == seat && c.slot < 5
                };
                let room =
                    self.gaps(seat, Zone::Monster).len() + cx.gone.iter().filter(freed).count();
                // Đủ ô cho mọi token hoặc không gọi con nào (TOK-5).
                room >= *n as usize && !self.no_special(seat, self.r.print(card), Zone::Void)
            }
            Op::Coin { heads, tails } => self.can_items(heads, cx) || self.can_items(tails, cx),
            Op::Choose(all) => all.iter().any(|run| self.can_items(run, cx)),
            Op::If { test, run } => {
                self.conds(test, seat, cx.src.uid, true) && self.can_items(run, cx)
            }
            // Lượt này không gọi thường được nữa thì có thêm lượt gọi cũng vô ích (RES-4).
            Op::MoreSummon(_) => {
                self.active == seat
                    && !self.p[seat as usize].boosted
                    && !matches!(self.stage, Stage::End | Stage::HandLimit | Stage::TurnEnd)
                    && !self.barred(seat, |n| *n == No::NormalSummon)
            }
            Op::Damage(_)
            | Op::Gain(_)
            | Op::Negate(_)
            | Op::Lock { .. }
            | Op::EndBattle
            | Op::Later { .. }
            | Op::Win => true,
        }
    }

    // ---- chọn lá lúc giải ----
    /// Lá mà bước này tác động tới. Lá đã rời chỗ thì không còn là lá đó (TGT-5).
    pub(super) fn select(&mut self, cx: &Cx, s: &Sel, op: &Op, cost: bool) -> Go<Vec<Obj>> {
        let Sel::Pick(p) = s else {
            let mut v = self.named(s, cx, true);
            // Quái đã định bị phá bởi chiến đấu thì không về tay hay bộ bài được nữa (DMG-10).
            let back = matches!(op, Op::ToHand(_) | Op::ToDeck(_));
            v.retain(|o| {
                self.here(*o)
                    && !(back && self.c(o.uid).marked.is_some())
                    && (*s == Sel::Answered || !self.voided(*o))
            });
            if matches!(s, Sel::All(_)) {
                // Nhật ký của một loạt lá úp cũng không được theo thứ tự bộ bài.
                let mut all: Vec<Uid> = v.iter().map(|o| o.uid).collect();
                self.line_up(&mut all);
                v = all.into_iter().map(|u| self.obj(u)).collect();
                v.retain(|o| {
                    self.apt(
                        For {
                            op,
                            seat: cx.seat,
                            cost,
                            gone: &[],
                        },
                        o.uid,
                    )
                });
            }
            return Ok(v);
        };
        let me = cx.seat;
        let turns = match p.by {
            Side::Mine => vec![(me, me)],
            Side::Theirs => vec![(1 - me, me)],
            // RES-2: người đang lượt chọn trước, mỗi người chọn phần của mình.
            Side::Both => vec![
                (self.active, self.active),
                (1 - self.active, 1 - self.active),
            ],
        };
        let mut out = vec![];
        for (by, view) in turns {
            let pool = |s: &Self, got: &[Uid]| -> Vec<Uid> {
                let mut v = s.all(&p.of, view, Some(cx.src.uid));
                v.retain(|u| {
                    !got.contains(u)
                        && s.apt(
                            For {
                                op,
                                seat: if p.by == Side::Both { by } else { me },
                                cost,
                                gone: &[],
                            },
                            *u,
                        )
                });
                v
            };
            let n = p.n as usize;
            let from = pool(self, &[]);
            let got = if p.random {
                let (mut from, mut got) = (from, vec![]);
                while got.len() < n && !from.is_empty() {
                    let i = self.rng.below(from.len());
                    got.push(from.remove(i));
                }
                got
            } else if !p.up_to
                && from.len() <= n
                && !(self.decoy && from.iter().any(|u| !self.public(*u)))
            {
                from
            } else {
                let offer = |s: &Self, got: &[Uid]| {
                    let mut v = pool(s, got);
                    if cost {
                        v.retain(|u| s.after_cost(cx, &[got, &[*u]].concat()));
                    }
                    v
                };
                let ask = if cost { Ask::Cost } else { Ask::Pick };
                self.choose(
                    (by, ask, cx.src.uid),
                    [if p.up_to { 1 } else { n }, n],
                    &offer,
                    &|_, _| p.up_to,
                )?
            };
            // Hai người cùng chọn một lá thì lá đó vẫn chỉ bị tác động một lần.
            for o in got.into_iter().map(|u| self.obj(u)) {
                if !out.contains(&o) {
                    out.push(o);
                }
            }
        }
        Ok(out)
    }

    // ---- chạy ----
    /// Trả về việc cuối cùng có xảy ra không.
    pub(super) fn items(&mut self, cx: &mut Cx, run: &'static [Item]) -> Go<bool> {
        let (mut ok, mut join, mut at) = (true, Join::Also, 0);
        while at < run.len() {
            let Item::Op(op) = &run[at] else {
                let Item::Join(j) = &run[at] else {
                    unreachable!()
                };
                join = *j;
                at += 1;
                continue;
            };
            // "A and B" là cùng làm hoặc cùng không (TRG-22): gom cả cụm rồi mới xét.
            let mut group = vec![op];
            while let (Some(Item::Join(Join::And)), Some(Item::Op(o))) =
                (run.get(at + 1), run.get(at + 2))
            {
                group.push(o);
                at += 2;
            }
            at += 1;
            // Hai từ nối này đòi việc trước phải xảy ra (TRG-20, TRG-21).
            if matches!(join, Join::Then | Join::IfSo) && !ok {
                continue;
            }
            if join == Join::Then {
                self.split();
            }
            ok = group.len() == 1 || group.iter().all(|o| self.can_op(o, cx, false));
            if ok {
                for o in group {
                    let done = self.exec(cx, o)?;
                    // Vế rẽ nhánh tự ghi những bước nằm trong nó.
                    self.acted |= done && !matches!(o, Op::If { .. } | Op::Coin { .. });
                    ok &= done;
                    self.settle();
                }
            }
            join = Join::Also;
        }
        Ok(ok)
    }
    pub(super) fn exec(&mut self, cx: &mut Cx, op: &'static Op) -> Go<bool> {
        let cost = cx.why == Why::Cost;
        let (me, foe) = (cx.seat, 1 - cx.seat);
        let src = Some(cx.src);
        match op {
            Op::Draw(d) => {
                let n = self.dose(d, me, cx).map(|n| n as usize);
                self.draw(n, Why::Effect)?;
                return Ok(n != [0; 2]);
            }
            Op::Mill(d) => {
                let n = self.dose(d, me, cx);
                cx.it.clear();
                for seat in [self.active, foe_of(self.active)] {
                    for _ in 0..n[seat as usize] {
                        let Some(&u) = self.p[seat as usize].deck.last() else {
                            break;
                        };
                        self.mv(u, Zone::Grave, 0, cx.why);
                        cx.it.push(self.obj(u));
                    }
                }
                return Ok(!cx.it.is_empty());
            }
            Op::Damage(d) => {
                let n = self.dose(d, foe, cx).map(|n| -n);
                self.lp(n, Why::Effect, src)?;
                return Ok(n != [0; 2]);
            }
            Op::Gain(d) => {
                let n = self.dose(d, me, cx);
                self.lp(n, Why::Rule, src)?;
                return Ok(n != [0; 2]);
            }
            Op::Pay(n) => {
                let mut all = [0; 2];
                all[me as usize] = -self.num(n, cx, true);
                self.lp(all, Why::Cost, src)?;
            }
            Op::Detach(n) => {
                let host = self.obj(cx.src.uid);
                let offer =
                    |s: &Self, got: &[Uid]| s.under(host).filter(|u| !got.contains(u)).collect();
                let n = *n as usize;
                let got =
                    self.choose((me, Ask::Cost, cx.src.uid), [n, n], &offer, &|_, _| false)?;
                cx.it.clear();
                for u in &got {
                    self.pay_with(cx, *u);
                    self.mv(*u, Zone::Grave, 0, cx.why);
                    cx.it.push(self.obj(*u));
                }
                return Ok(got.len() == n);
            }
            Op::Destroy(s) => {
                // Bị vô hiệu kích hoạt thì lá phép không còn được coi là đang ở trên sân: không gì bảo vệ được (NEG-2).
                let void = *s == Sel::Answered
                    && cx.answered.is_some_and(|i| {
                        let l = &self.chain[i];
                        // Lá đã ngửa sẵn thì vẫn là lá trên sân.
                        l.no_act && l.whole
                    });
                let mut v = self.select(cx, s, op, cost)?;
                if let Some(i) = cx.answered.filter(|_| *s == Sel::Answered) {
                    // Đã rời chỗ kích hoạt để trả phí thì không bị phá nữa (NEG-4).
                    let l = &self.chain[i];
                    let stays = |z: Zone| {
                        if l.whole {
                            on_field(z)
                        } else {
                            z == l.from && z != Zone::Grave
                        }
                    };
                    v.retain(|o| stays(self.c(o.uid).zone));
                }
                let safe: Vec<Obj> = v
                    .into_iter()
                    .filter(|o| void || !self.spared(o.uid, By::Effect))
                    .collect();
                cx.it.clear();
                let by = self.actor;
                for was in self.shot(safe.iter().map(|o| o.uid)) {
                    self.mv_as(was, Zone::Grave, 0, Why::ByEffect, by);
                    cx.it.push(self.obj(was.obj.uid));
                }
                return Ok(!cx.it.is_empty());
            }
            Op::Banish(s)
            | Op::Send(s)
            | Op::Discard(s)
            | Op::Tribute(s)
            | Op::ToHand(s)
            | Op::ToDeck(s) => {
                let to = match op {
                    Op::Banish(_) => Zone::Out,
                    Op::ToHand(_) => Zone::Hand,
                    Op::ToDeck(_) => Zone::Deck,
                    _ => Zone::Grave,
                };
                let why = if matches!(op, Op::Tribute(_)) {
                    Why::Tribute
                } else {
                    cx.why
                };
                let v = self.select(cx, s, op, cost)?;
                let mut mixed: Vec<Seat> = vec![];
                cx.it.clear();
                let (by, seen) = (self.actor, self.shot(v.iter().map(|o| o.uid)));
                if cost {
                    cx.paid.extend(&seen);
                }
                for (o, was) in v.iter().zip(seen) {
                    let (from, owner) = (self.c(o.uid).zone, self.c(o.uid).owner);
                    self.mv_as(was, to, 0, why, by);
                    let now = self.obj(o.uid);
                    if from == Zone::Deck && to == Zone::Hand {
                        self.emit(Some(now), Fact::Shown); // INFO-7
                    }
                    if (from == Zone::Deck || self.c(o.uid).zone == Zone::Deck)
                        && !mixed.contains(&owner)
                    {
                        mixed.push(owner);
                    }
                    cx.it.push(now);
                }
                if let Op::Tribute(_) = op {
                    for o in cx.it.clone() {
                        self.emit(Some(o), Fact::Used(Why::Tribute));
                    }
                }
                for seat in mixed {
                    self.shuffle(seat);
                }
                // Quái Extra Deck không bao giờ về tay, nên phần nối sau không coi là đã trả về tay (SET-4, DB 14027).
                if matches!(op, Op::ToHand(_)) {
                    return Ok(cx.it.iter().any(|o| self.c(o.uid).zone == Zone::Hand));
                }
                return Ok(!v.is_empty());
            }
            Op::ToField(s) => {
                let v = self.select(cx, s, op, cost)?;
                cx.it.clear();
                for o in v {
                    // Token rời sân là mất hẳn (TOK-2).
                    if self.row(o.uid).ty == Type::Token {
                        continue;
                    }
                    let c = *self.c(o.uid);
                    let Some(slot) = self.gaps(c.owner, Zone::Monster).first().copied() else {
                        continue;
                    };
                    let was = self
                        .ghosts
                        .iter()
                        .rev()
                        .find(|g| g.obj.uid == o.uid && g.zone == Zone::Monster)
                        .copied();
                    self.mv(o.uid, Zone::Monster, slot, Why::Rule);
                    let turn = self.turn.saturating_sub(1);
                    let n = self.m(o.uid);
                    // Trục xuất tạm rồi về thì vẫn là quái được gọi theo cách cũ, và được đổi thế ngay (POS-6, POS-10).
                    (n.how, n.came, n.placed) = (c.how, c.came, turn);
                    if let Some(w) = was {
                        (n.up, n.guard) = (w.up, w.guard);
                    }
                    self.renote(o.uid);
                    cx.it.push(self.obj(o.uid));
                }
                return Ok(!cx.it.is_empty());
            }
            Op::Reveal(s) => {
                let v = self.select(cx, s, op, cost)?;
                for o in &v {
                    self.emit(Some(*o), Fact::Shown);
                }
                cx.it.clone_from(&v);
                return Ok(!v.is_empty());
            }
            Op::Summon { what, pose } => {
                let v = self.select(cx, what, op, cost)?;
                let mut decks = vec![];
                cx.it.clear();
                for o in v {
                    let w = For {
                        op,
                        seat: me,
                        cost,
                        gone: &[],
                    };
                    if !self.apt(w, o.uid) {
                        continue;
                    }
                    let c = *self.c(o.uid);
                    let slot = self.ask_slot(me, o.uid)?;
                    let guard = self.ask_stance(me, o.uid, *pose)?;
                    self.arrive(o.uid, me, (slot, guard), How::Special, false, c.zone);
                    if c.zone == Zone::Deck && !decks.contains(&c.owner) {
                        decks.push(c.owner);
                    }
                    cx.it.push(self.obj(o.uid));
                }
                for seat in decks {
                    self.shuffle(seat);
                }
                return Ok(!cx.it.is_empty());
            }
            Op::Token { n, card } => {
                cx.it.clear();
                if !self.can_op(op, cx, false) {
                    return Ok(false);
                }
                for _ in 0..*n {
                    let u = self.add(me, card, Zone::Void);
                    let slot = self.ask_slot(me, u)?;
                    let guard = self.ask_stance(me, u, None)?;
                    self.arrive(u, me, (slot, guard), How::Special, false, Zone::Void);
                    cx.it.push(self.obj(u));
                }
                return Ok(!cx.it.is_empty());
            }
            Op::Fuse { of, with } => return self.fuse(cx, of, with),
            Op::RiteSummon { of, with, exact } => return self.rite(cx, of, with, *exact),
            // Quái đang lật mà đã rời sân hay bị úp thì không còn lượt gọi nào để vô hiệu.
            Op::Negate(What::Summon) => {
                let card = self.summon.as_ref().map(|t| t.card);
                if !card.is_some_and(|o| self.here(o)) {
                    return Ok(false);
                }
                self.summon.as_mut().expect("vừa xét").negated = true;
            }
            // Quái đánh đã đổi thế hay rời sân thì đòn đã hết, không còn gì để vô hiệu (BAT-12, BAT-16).
            Op::Negate(What::Attack) => {
                let f = self.fight.take();
                return Ok(f.is_some_and(|f| !f.over && self.here(f.from)));
            }
            Op::Negate(w) => {
                let Some(i) = cx.answered.filter(|i| !self.chain[*i].done) else {
                    return Ok(false);
                };
                if *w == What::Effect {
                    self.chain[i].no_fx = true;
                } else {
                    self.chain[i].no_act = true;
                    self.refund(i);
                }
            }
            Op::Give { to, give, until } => {
                let mut v = self.select(cx, to, op, cost)?;
                let give: Vec<&Give> = give.iter().filter(|g| !self.unread(g, cx)).collect();
                let w = For {
                    op,
                    seat: me,
                    cost,
                    gone: &[],
                };
                v.retain(|o| !give.is_empty() && self.apt(w, o.uid));
                for o in &v {
                    // Quái Link không có thủ để đổi, kể cả khi lệnh ghi chung với việc khác (POS-7).
                    let link = self.row(o.uid).ty == Type::Link;
                    for &g in give.iter().filter(|g| !(link && g.guards())) {
                        self.give(*o, g, until.unwrap_or(Until::Forever), cx);
                        if *g == Give::Negated {
                            for l in self.chain.iter_mut().filter(|l| !l.done && l.src == *o) {
                                l.muted = true;
                            }
                        }
                    }
                }
                cx.it.clone_from(&v);
                return Ok(!v.is_empty());
            }
            Op::Lock { who, no, until } => {
                for seat in 0..2 {
                    if side(*who, seat, me) {
                        self.bars.push(Bar {
                            seat,
                            no: no.clone(),
                            until: until.unwrap_or(Until::TurnEnd),
                            turn: self.born(until.unwrap_or(Until::TurnEnd), me),
                        });
                    }
                }
            }
            Op::Turn { what, to } => {
                let v = self.select(cx, what, op, cost)?;
                cx.it.clear();
                for o in v {
                    if self.apt(
                        For {
                            op,
                            seat: me,
                            cost,
                            gone: &[],
                        },
                        o.uid,
                    ) {
                        self.turn_to(o.uid, *to);
                        cx.it.push(o);
                    }
                }
                return Ok(!cx.it.is_empty());
            }
            Op::Control { what, until } => {
                let v = self.select(cx, what, op, cost)?;
                cx.it.clear();
                for o in v {
                    if self.apt(
                        For {
                            op,
                            seat: me,
                            cost,
                            gone: &[],
                        },
                        o.uid,
                    ) {
                        let slot = self.ask_slot(me, o.uid)?;
                        let back = self.c(o.uid).ctrl;
                        self.hand_over(o.uid, me, slot);
                        // Người mượn sau cùng trả về chủ trước đó: mỗi lần mượn là một khoản riêng.
                        if *until != Until::Forever {
                            self.loans.push(Loan {
                                card: o,
                                back,
                                until: *until,
                                turn: self.born(*until, me),
                            });
                        } else {
                            self.loans.retain(|l| l.card != o);
                        }
                        cx.it.push(o);
                    }
                }
                return Ok(!cx.it.is_empty());
            }
            Op::Equip(s) => {
                let v = self.select(cx, s, op, cost)?;
                let Some(h) = v
                    .first()
                    .copied()
                    .filter(|h| self.here(cx.src) && self.c(h.uid).up)
                else {
                    return Ok(false);
                };
                self.m(cx.src.uid).host = Some(h);
            }
            Op::Attach(s) => {
                if !self.here(cx.src) || self.c(cx.src.uid).zone != Zone::Monster {
                    return Ok(false);
                }
                let v = self.select(cx, s, op, cost)?;
                for o in &v {
                    self.mv(o.uid, Zone::Under, 0, Why::Effect);
                    self.m(o.uid).host = Some(cx.src);
                }
                return Ok(!v.is_empty());
            }
            Op::Counter { on, name, n } => {
                let mut v = self.select(cx, on, op, cost)?;
                // Lá úp không mang dấu (CNT-2). Không đủ dấu để gỡ thì không gỡ dấu nào.
                let has = |s: &Self, o: &Obj| {
                    let mine = s.counters.iter().find(|c| c.0 == *o && c.1 == *name);
                    mine.map_or(0, |c| i32::from(c.2))
                };
                v.retain(|o| {
                    if *n < 0 {
                        has(self, o) + n >= 0
                    } else {
                        self.c(o.uid).up
                    }
                });
                for o in &v {
                    let i = self
                        .counters
                        .iter()
                        .position(|c| c.0 == *o && c.1 == *name)
                        .unwrap_or_else(|| {
                            self.counters.push((*o, name.clone(), 0));
                            self.counters.len() - 1
                        });
                    self.counters[i].2 = (i32::from(self.counters[i].2) + n).clamp(0, 255) as u8;
                }
                self.counters.retain(|c| c.2 > 0);
                return Ok(!v.is_empty());
            }
            // Mỗi lượt chỉ được thêm một lần, dù dùng mấy lá (DB 24288).
            Op::MoreSummon(n) => {
                let p = &mut self.p[me as usize];
                if p.boosted {
                    return Ok(false);
                }
                (p.boosted, p.normal) = (true, p.normal.saturating_add(*n));
            }
            Op::EndBattle => {
                if self.stage.phase() != PhaseIs::Battle {
                    return Ok(false);
                }
                // Quái đã thua trận vẫn xuống Mộ, không nằm lại chờ trận sau.
                self.bury();
                self.fight = None;
                if self.stage != Stage::BattleEnd {
                    self.stage = Stage::BattleEnd;
                    self.enters(Stage::BattleEnd);
                }
            }
            Op::If { test, run } => {
                return if self.conds(test, me, cx.src.uid, true) {
                    self.items(cx, run)
                } else {
                    Ok(false)
                }
            }
            Op::Coin { heads, tails } => {
                let up = self.rng.below(2) == 1;
                self.emit(src, Fact::Tossed(up));
                return self.items(cx, if up { heads } else { tails });
            }
            Op::Choose(all) => {
                let opts: Vec<Opt> = (0..all.len())
                    .filter(|i| self.can_items(&all[*i], cx))
                    .map(|i| Opt {
                        act: Act::Number,
                        card: None,
                        n: i as u8,
                    })
                    .collect();
                if opts.is_empty() {
                    return Ok(false);
                }
                let n = self.ask_one(me, Ask::Option, Some(cx.src.uid), opts)?.n;
                return self.items(cx, &all[n as usize]);
            }
            Op::Later { at, run } => self.due.push(Due {
                at: *at,
                run,
                cx: Cx {
                    why: Why::Effect,
                    answered: None,
                    ..cx.clone()
                },
            }),
            Op::Win => return self.end(me as i8, Reason::WinCard),
        }
        Ok(true)
    }
    /// Ghi lại lá trước khi nó rời đi làm phí, để hiệu ứng đọc được ATK của nó.
    fn pay_with(&self, cx: &mut Cx, u: Uid) {
        if cx.why == Why::Cost {
            cx.paid.push(self.look(u, true));
        }
    }
    /// Có gì giữ lá này khỏi bị phá không. Lá chắn dùng một lần thì mất ở đây, và một lần bị phá
    /// dùng hết mọi lá chắn đang có chứ không thành nhiều lần thoát (DB 23950, 24283).
    pub(super) fn spared(&mut self, u: Uid, by: By) -> bool {
        let fits = |b: &By| *b == By::Any || *b == by;
        let o = self.obj(u);
        if self.has(u, |g| matches!(g, Give::NoDestroy(b) if fits(b))) {
            self.hint(o, Fact::Spared(false));
            return true;
        }
        let shield = |g: &Give| matches!(g, Give::Shield(b) if fits(b));
        // Lá chắn quái tự cho mình tắt khi nó bị vô hiệu (ATK-14).
        let mute = self.negated(u);
        let live = |m: &Mod| m.to == o && shield(&m.give) && !(m.own && mute);
        let had = self.mods.len();
        self.mods.retain(|m| !live(m));
        let broke = self.mods.len() < had;
        // Còn lại là lá chắn duy trì: mỗi nguồn cứu một lần mỗi lượt (DB 17684, 19606).
        let mut fresh = vec![];
        self.gifts(u, |s, g| {
            let pair = (o, s.obj(g.src));
            if shield(g.give) && !s.saved.contains(&pair) {
                fresh.push(pair);
            }
            None::<()>
        });
        let kept = broke || !fresh.is_empty();
        self.saved.append(&mut fresh);
        if kept {
            self.hint(o, Fact::Spared(broke));
        }
        kept
    }
    /// Đổi thế, úp hoặc lật bằng hiệu ứng.
    pub(super) fn turn_to(&mut self, u: Uid, to: Pose) {
        let o = self.obj(u);
        let was = *self.c(u);
        let c = self.m(u);
        match to {
            Pose::Down => {
                // POS-8, OPT-1: úp xuống là mất dấu, thay đổi và lượt đã dùng.
                (c.up, c.guard, c.used, c.used_up, c.came) = (false, true, 0, 0, None);
                self.shed(o);
                // Úp xuống cũng hết vô hiệu, nên mắt xích đang chờ của nó chạy lại được (NEG-6, DB 12314).
                for l in self.chain.iter_mut().filter(|l| !l.done && l.src == o) {
                    l.muted = false;
                }
                // Đang lật để gọi mà bị úp thì lượt gọi đó hết, không thành công cũng không bị vô hiệu.
                self.summon.take_if(|t| t.card == o && !t.negated);
            }
            Pose::Attack => (c.up, c.guard) = (true, false),
            Pose::Defense => (c.up, c.guard) = (true, true),
            Pose::Swap => c.guard = !c.guard,
        }
        let c = *self.c(u);
        if let Some(f) = &mut self.fight {
            f.over |= f.from == o && (!c.up || c.guard);
        }
        self.emit(
            Some(o),
            if c.up && !was.up {
                Fact::Flipped
            } else {
                Fact::Turned
            },
        );
    }
    pub(super) fn hand_over(&mut self, u: Uid, to: Seat, slot: u8) {
        let o = self.obj(u);
        let c = self.m(u);
        (c.ctrl, c.slot) = (to, slot);
        if let Some(f) = &mut self.fight {
            f.over |= f.from == o;
        }
        self.emit(Some(o), Fact::Turned);
    }
}
pub(super) fn foe_of(seat: Seat) -> Seat {
    1 - seat
}
impl Type {
    /// Ở lại sân sau khi giải (ST-2).
    pub fn stays(self) -> bool {
        matches!(
            self,
            Self::Continuous | Self::Equip | Self::Field | Self::Lasting
        )
    }
}
