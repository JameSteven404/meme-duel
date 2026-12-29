//! Kích hoạt, chuỗi, và trigger. Bảng Fast Effect Timing nằm ở `turn.rs`.
use super::data::*;
use super::state::*;
use super::stats::side;

/// Việc mà lá "khi một hiệu ứng làm X" nghe được (NEG-12). Rút, tìm, gọi thì phần có thể xảy ra cũng tính.
/// Phá, trục xuất, gây sát thương, vô hiệu thì phải chắc chắn làm.
pub fn does(e: &Effect) -> Vec<Does> {
    let maybe = |d: &Does| {
        matches!(
            d,
            Does::Draw | Does::Search | Does::Summon | Does::GraveSummon
        )
    };
    let mut out = acts(e, &e.run);
    for op in ops(&e.run).flat_map(Op::deep) {
        for run in op.inner() {
            out.extend(acts(e, run).into_iter().filter(maybe));
        }
    }
    out
}
fn acts(e: &Effect, run: &[Item]) -> Vec<Does> {
    let mut out = vec![];
    let graves = |f: &Filter| f.at == [Zone::Grave];
    for op in ops(run) {
        match op {
            Op::Draw(_) => out.push(Does::Draw),
            // Mặt nào cũng làm thì mới là chắc chắn.
            Op::Coin { heads, tails } => {
                let other = acts(e, tails);
                out.extend(acts(e, heads).into_iter().filter(|d| other.contains(d)));
            }
            Op::Choose(all) => {
                let each: Vec<_> = all.iter().map(|run| acts(e, run)).collect();
                if let Some((first, rest)) = each.split_first() {
                    out.extend(first.iter().filter(|d| rest.iter().all(|r| r.contains(d))));
                }
            }
            Op::ToHand(Sel::Pick(Pick { of, .. }) | Sel::All(of))
                if of.at.contains(&Zone::Deck) =>
            {
                out.push(Does::Search)
            }
            Op::Summon { what, .. } => {
                out.push(Does::Summon);
                let from = match what {
                    Sel::Pick(p) => graves(&p.of),
                    Sel::All(f) => graves(f),
                    Sel::Target => e.target.first().is_some_and(|p| graves(&p.of)),
                    Sel::Second => e.target.get(1).is_some_and(|p| graves(&p.of)),
                    Sel::This => e.from == [Zone::Grave],
                    _ => false,
                };
                if from {
                    out.push(Does::GraveSummon);
                }
            }
            Op::Fuse { .. } | Op::RiteSummon { .. } | Op::Token { .. } => out.push(Does::Summon),
            Op::Destroy(_) => out.push(Does::Destroy),
            Op::Banish(_) => out.push(Does::Banish),
            Op::Damage(_) => out.push(Does::Burn),
            Op::Negate(_) => out.push(Does::Negate),
            _ => {}
        }
    }
    out
}
/// Nhịp nào của Damage Step dùng được hiệu ứng nhanh này (DMG-2, DMG-3, DMG-5).
fn fits_damage(r: &Row, e: &Effect, stage: Stage) -> bool {
    let early = matches!(stage, Stage::DmgStart | Stage::DmgBefore);
    match e.damage_step {
        Some(false) => return false,
        Some(true) if early => return true,
        // Lá chờ sát thương hoặc chờ quái bị phá thì chỉ dùng được sau khi tính sát thương.
        Some(true)
            if matches!(
                e.on,
                Some(On::Damaged(..) | On::Destroyed(_) | On::BeatInBattle(_) | On::ToGrave(_))
            ) =>
        {
            return true
        }
        _ => {}
    }
    let changes = |g: &Give| {
        matches!(
            g,
            Give::Atk(_)
                | Give::Def(_)
                | Give::AtkIs(_)
                | Give::DefIs(_)
                | Give::OriginalAtk(_)
                | Give::OriginalTimes(_)
                | Give::AtkHalved
                | Give::Swapped
        )
    };
    // Bẫy duy trì đổi ATK, DEF bằng hiệu ứng duy trì của nó thì cũng là lá đổi ATK, DEF (DMG-2).
    let lasts = |x: &&Effect| {
        std::ptr::eq(*x, e) || e.kind == Kind::Activate && x.kind == Kind::Static && r.ty.stays()
    };
    let stats = r.fx.iter().filter(lasts).any(|x| {
        ops(&x.run).any(|o| matches!(o, Op::Give { give, .. } if give.iter().any(changes)))
    });
    let stops = matches!(e.on, Some(On::Activated(_)))
        && ops(&e.run).any(|o| matches!(o, Op::Negate(What::Activation)));
    r.ty == Type::Counter || stops || stats && early || matches!(e.on, Some(On::Fight(..)))
}
fn hand_starter(e: &Effect) -> bool {
    e.kind == Kind::Trigger
        && e.from.contains(&Zone::Hand)
        && ops(&e.run).any(|o| {
            matches!(
                o,
                Op::Summon {
                    what: Sel::This,
                    ..
                }
            )
        })
}
fn same_way(how: &[How], h: How) -> bool {
    // Fusion, Synchro… cũng là gọi đặc biệt.
    how.is_empty()
        || how.contains(&h)
        || how.contains(&How::Special) && !matches!(h, How::Normal | How::Tribute | How::Flip)
}
fn same_why(via: &[Via], why: Why) -> bool {
    via.is_empty()
        || via.iter().any(|v| match v {
            Via::Battle => why == Why::ByBattle,
            Via::Effect => matches!(why, Why::Effect | Why::ByEffect),
            Via::Cost => why == Why::Cost,
            Via::Tribute => why == Why::Tribute,
            Via::Material => why == Why::Material,
        })
}
/// WIN-6, DB 12465. Một phí lấy N lá từ bộ của mình, rồi chỉ rút số cố định.
/// Không suy rộng cho số lá biến thiên, các bước nối hoặc rút của đối thủ.
fn deck_reserve(e: &Effect) -> usize {
    let [Op::Banish(Sel::Pick(p)) | Op::Send(Sel::Pick(p)) | Op::ToHand(Sel::Pick(p))] =
        e.cost.as_slice()
    else {
        return 0;
    };
    if e.must || p.up_to || p.by != Side::Mine || p.of.side != Side::Mine || p.of.at != [Zone::Deck]
    {
        return 0;
    }
    let [Item::Op(Op::Draw(d))] = e.run.as_slice() else {
        return 0;
    };
    match d {
        Dose::Usual(Num::N(n))
        | Dose::To {
            who: Side::Mine,
            n: Num::N(n),
        } => usize::from(p.n) + usize::try_from(*n).unwrap_or_default(),
        _ => 0,
    }
}
/// Lá đã gây ra trigger, và lá ở đầu kia.
type Cause = (Vec<Obj>, Option<Obj>);

impl State {
    // ---- nghe sự kiện ----
    pub(super) fn hears(&self, e: &Effect, u: Uid, ev: &Event) -> bool {
        let flip = On::Flipped(Watch {
            this: true,
            ..Watch::default()
        });
        let on = match &e.on {
            Some(on) => on,
            None if e.kind == Kind::Flip => &flip,
            None => return false,
        };
        let saw = |w: &Watch, why: Why| self.saw(w, e, u, ev, why);
        match (on, &ev.fact) {
            (On::Summoned(w), Fact::Summoned(h)) => same_way(&w.how, *h) && saw(w, Why::Rule),
            (On::Flipped(w), Fact::Flipped) => saw(w, Why::Rule),
            // Từ vùng trục xuất về Mộ là "trả về", không phải "gửi" (MOVE-3).
            (
                On::ToGrave(w),
                Fact::Moved {
                    to: Zone::Grave,
                    from,
                    why,
                },
            ) => *from != Zone::Out && saw(w, *why),
            (
                On::Destroyed(w),
                Fact::Moved {
                    why: why @ (Why::ByBattle | Why::ByEffect | Why::ByRule),
                    ..
                },
            ) => saw(w, *why),
            (
                On::Banished(w),
                Fact::Moved {
                    to: Zone::Out, why, ..
                },
            ) => saw(w, *why),
            // Về bộ bài thì chính nó không kích được, lá khác vẫn thấy nó rời sân (MOVE-6).
            (On::Left(w), Fact::Moved { from, to, why }) => {
                on_field(*from)
                    && !on_field(*to)
                    && *to != Zone::Under
                    && !(w.this && matches!(to, Zone::Deck | Zone::Extra))
                    && saw(w, *why)
            }
            // `how` là cách con quái kia được gọi. Lượt gọi bị vô hiệu thì nó không có cách nào.
            (On::Used(w), Fact::Used(why)) => {
                let how = ev.partner.and_then(|o| self.c(o.uid).how);
                let way = w.how.is_empty() || how.is_some_and(|h| same_way(&w.how, h));
                way && saw(w, *why)
            }
            (On::BeatInBattle(w), Fact::Beat) => {
                (!w.this || ev.card.is_some_and(|o| self.here(o))) && saw(w, Why::ByBattle)
            }
            (On::AttackDeclared(w), Fact::Attack(_)) | (On::Aimed(w), Fact::Aimed) => {
                saw(w, Why::ByBattle)
            }
            (On::Fight(at, w), Fact::Fight(now)) => at == now && saw(w, Why::ByBattle),
            (
                On::Damaged(who, w),
                Fact::Lp {
                    seat,
                    n,
                    why: why @ (Why::ByBattle | Why::Effect),
                },
            ) => *n < 0 && side(*who, *seat, self.c(u).ctrl) && saw(w, *why),
            _ => false,
        }
    }
    fn saw(&self, w: &Watch, e: &Effect, u: Uid, ev: &Event, why: Why) -> bool {
        let c = self.c(u);
        let me = c.ctrl;
        let card = ev.card.map(|o| o.uid);
        let mut by = side(w.by, ev.by.unwrap_or(me), me) && (w.by == Side::Both || ev.by.is_some());
        let who = if w.this {
            // "Bị lá của đối thủ phá" cần lá đang do chính chủ điều khiển (MOVE-9).
            by &= w.by == Side::Both || ev.was.is_some_and(|s| s.ctrl == c.owner);
            // Đã rời chỗ rồi trở lại thì là lá khác, không còn là lá gặp việc đó (TRG-8).
            card == Some(u)
                && ev.card.is_some_and(|o| self.here(o))
                && (e.from.is_empty() || e.from.contains(&c.zone))
        } else if w.host {
            c.host.is_some() && c.host == ev.card
        } else {
            // Lá úp không nghe sự kiện, dù có ghi rõ vùng (TRG-9). Bẫy úp và hiệu ứng nhanh thì `can` xét chỗ đứng.
            let place = !matches!(e.kind, Kind::Trigger | Kind::Flip)
                || self.flips(u, e)
                || if e.from.is_empty() {
                    self.working(u)
                } else {
                    e.from.contains(&c.zone) && (!on_field(c.zone) || self.working(u))
                };
            place
                && w.of.as_ref().is_none_or(|f| {
                    ev.was
                        .is_some_and(|s| self.matches(f, &s, me, Some(u), false))
                })
        };
        let from = w.from.is_empty()
            || match ev.fact {
                Fact::Moved { from, .. } => w.from.contains(&from),
                Fact::Used(_) => ev.was.is_some_and(|s| w.from.contains(&s.zone)),
                _ => card
                    .and_then(|x| self.c(x).came)
                    .is_some_and(|z| w.from.contains(&z)),
            };
        // SUM-25, DB 13222. Lúc giải phép Dung hợp hay Nghi lễ, nguyên liệu hoặc
        // vật hiến tế còn là lá xuống Mộ bởi hiệu ứng. Chỉ lần chuyển có chủ
        // hiệu ứng (actor). Phí và thủ tục gọi không qua chuỗi chưa có actor.
        let sent = || {
            w.why.contains(&Via::Effect)
                && ev.by.is_some()
                && matches!(
                    ev.fact,
                    Fact::Moved {
                        to: Zone::Grave,
                        why: Why::Material | Why::Tribute,
                        ..
                    }
                )
        };
        who && by && from && (same_why(&w.why, why) || sent())
    }
    /// Loạt vừa rồi kích hoạt những gì, xét khi các lá còn đứng ở chỗ lúc việc xảy ra (TRG-9, TRG-10).
    pub(super) fn collect(&mut self) {
        let raw = std::mem::take(&mut self.raw);
        if raw.is_empty() {
            return;
        }
        for u in self.everyone() {
            for (k, e) in self.row(u).fx.iter().enumerate() {
                if !matches!(e.kind, Kind::Trigger | Kind::Flip) || self.flips(u, e) {
                    continue;
                }
                let heard: Vec<&Event> = raw.iter().filter(|ev| self.hears(e, u, ev)).collect();
                if let Some(first) = heard.first() {
                    let cause = heard.iter().filter_map(|ev| ev.card).collect();
                    self.pending.push(Pending {
                        src: self.obj(u),
                        effect: k as u8,
                        batch: first.batch,
                        cause,
                        partner: first.partner,
                    });
                }
            }
        }
        self.new.extend(raw);
    }

    // ---- hợp lệ ----
    /// Bẫy duy trì đang úp: lật nó lên được dùng luôn một hiệu ứng của nó, chung một mắt xích (ST-16).
    // shortcut: chỉ cho lá có lượt kích hoạt trống, thêm phí hay mục tiêu vào đó thì phải gộp hai phần.
    pub(super) fn flips(&self, u: Uid, e: &Effect) -> bool {
        let (c, row) = (self.c(u), self.row(u));
        let bare = |x: &Effect| {
            x.run.is_empty()
                && x.cost.is_empty()
                && x.target.is_empty()
                && x.cond.is_empty()
                && x.on.is_none()
                && x.limit.is_none()
        };
        row.ty == Type::Lasting
            && c.zone == Zone::Support
            && !c.up
            && matches!(e.kind, Kind::Trigger | Kind::Quick)
            && (e.from.is_empty() || e.from.contains(&Zone::Support))
            && row.fx.iter().all(|x| x.kind != Kind::Activate || bare(x))
    }
    pub(super) fn cx(&self, seat: Seat, u: Uid, e: &'static Effect, why: Why, cause: Cause) -> Cx {
        Cx {
            seat,
            src: self.obj(u),
            fx: Some(e),
            why,
            cause: cause.0,
            partner: cause.1,
            answered: self.chain.len().checked_sub(1),
            ..self.quiet_cx(u)
        }
    }
    /// Giới hạn lượt của hiệu ứng `k` còn cho dùng nữa không.
    pub(super) fn limit_ok(&self, u: Uid, k: usize) -> bool {
        let (c, e) = (self.c(u), &self.row(u).fx[k]);
        let key = e.share.unwrap_or(k as u8);
        let copy = |bits: u32| (bits >> (4 * key) & 15) as u8;
        let times = |duel: bool| {
            self.spent
                .iter()
                .filter(|s| {
                    s.seat == c.ctrl
                        && s.print == c.print
                        && s.effect == key
                        && matches!(s.limit, Limit::Duel(_)) == duel
                })
                .count()
        };
        match e.limit {
            None => true,
            Some(Limit::Copy(n)) => copy(c.used) < n,
            Some(Limit::FaceUp(n)) => copy(c.used_up) < n,
            Some(Limit::Use(n) | Limit::Activate(n)) => times(false) < n as usize,
            Some(Limit::Duel(n)) => times(true) < n as usize,
        }
    }
    /// Vô hiệu KÍCH HOẠT thì trả lại lượt của giới hạn theo lần kích hoạt (OPT-4). Các giới hạn khác vẫn mất.
    pub(super) fn refund(&mut self, i: usize) {
        let l = &self.chain[i];
        let key = self.r.rows[l.print as usize].fx[l.effect as usize]
            .share
            .unwrap_or(l.effect);
        let same = |s: &Spent| {
            s.seat == l.seat
                && s.print == l.print
                && s.effect == key
                && matches!(s.limit, Limit::Activate(_))
        };
        if let Some(j) = self.spent.iter().rposition(same) {
            self.spent.remove(j);
        }
    }
    /// Lá chọn làm mục tiêu được, cho nhóm thứ `i`.
    fn targets(&self, e: &Effect, i: usize, cx: &Cx) -> Vec<Uid> {
        let (p, me) = (&e.target[i], cx.seat);
        let mine = if i == 0 { Sel::Target } else { Sel::Second };
        let uses: Vec<&Op> = ops(&e.run)
            .flat_map(Op::deep)
            .filter(|o| o.sels().contains(&&mine))
            .collect();
        let mut v = self.all(&p.of, me, Some(cx.src.uid));
        v.retain(|u| {
            let c = self.c(*u);
            !cx.gone.contains(u)
                // Quái đã thua trận không làm mục tiêu được nữa (DMG-9). Hiệu ứng không chọn mục tiêu thì vẫn diệt, trục xuất được.
                && c.marked.is_none()
                && (!p.of.cause || cx.cause.contains(&self.obj(*u)))
                && (c.ctrl == me
                    || c.zone != Zone::Monster
                    || !self.has(*u, |g| *g == Give::Untargetable))
                && uses.iter().all(|op| {
                    self.apt(
                        super::ops::For {
                            op,
                            seat: me,
                            cost: false,
                            gone: &cx.gone,
                        },
                        *u,
                    )
                })
        });
        v
    }
    /// Đủ mục tiêu cho mọi nhóm, không lá nào dùng hai lần.
    fn enough_targets(&self, e: &Effect, cx: &Cx) -> bool {
        let need = |p: &Pick| if p.up_to { 1 } else { p.n as usize };
        let all: Vec<Vec<Uid>> = (0..e.target.len())
            .map(|i| self.targets(e, i, cx))
            .collect();
        let sum: usize = e.target.iter().map(need).sum();
        let mut both = all.concat();
        both.sort_by_key(|u| u.0);
        both.dedup();
        e.target.iter().zip(&all).all(|(p, v)| v.len() >= need(p)) && both.len() >= sum
    }
    /// Trả xong phí bằng những lá `gone` thì hiệu ứng còn mục tiêu và còn làm được gì không.
    pub(super) fn after_cost(&self, cx: &Cx, gone: &[Uid]) -> bool {
        let Some(e) = cx.fx else { return true };
        let cx = Cx {
            gone: [&cx.gone[..], gone].concat(),
            ..cx.clone()
        };
        // Đã gọi bằng lượt thêm thì trong lượt không bật được hiệu ứng cùng loại nào nữa, dù còn
        // phần rút hay tìm bài (DB 24288).
        let me = &self.p[cx.seat as usize];
        let spent =
            me.boosted && me.normal == 0 && ops(&e.run).any(|o| matches!(o, Op::MoreSummon(_)));
        // Hiệu ứng bắt buộc vẫn kích dù biết trước là không làm được, như rút khi hết bộ bài (TRG-1).
        e.must
            || !spent
                && self.enough_targets(e, &cx)
                && self.can_items(&e.run, &cx)
                && self.can_draw(&e.run, &cx, false)
    }
    fn payable(&self, cx: &Cx, cost: &[Op]) -> bool {
        // Chỉ tính trước khi trả phí, không tính lại ở mỗi lần chọn.
        if !cost.is_empty()
            && cx
                .fx
                .is_some_and(|e| deck_reserve(e) > self.p[cx.seat as usize].deck.len())
        {
            return false;
        }
        let mut gone = vec![];
        for o in cost {
            if matches!(
                o,
                Op::Banish(Sel::This)
                    | Op::Send(Sel::This)
                    | Op::Discard(Sel::This)
                    | Op::Tribute(Sel::This)
                    | Op::ToHand(Sel::This)
                    | Op::ToDeck(Sel::This)
            ) {
                gone.push(cx.src.uid);
            }
        }
        if !cost.iter().all(|o| self.can_op(o, cx, true)) {
            return false;
        }
        let picks: Vec<(&Op, &Pick)> = cost
            .iter()
            .filter_map(|o| {
                o.sels().into_iter().find_map(|s| {
                    if let Sel::Pick(p) = s {
                        Some((o, p))
                    } else {
                        None
                    }
                })
            })
            .collect();
        let Some((op, p)) = picks.first() else {
            return self.after_cost(cx, &gone);
        };
        // shortcut: với phí từ hai lá trở lên chỉ xét từng lá một; đủ khi phí và mục tiêu hiếm khi tranh nhau cùng một chỗ.
        let w = super::ops::For {
            op,
            seat: cx.seat,
            cost: true,
            gone: &[],
        };
        self.all(&p.of, cx.seat, Some(cx.src.uid))
            .into_iter()
            .any(|u| {
                !cx.gone.contains(&u)
                    && self.apt(w, u)
                    && self.after_cost(cx, &[&gone[..], &[u]].concat())
            })
    }
    fn speed_of(&self, l: &Link) -> u8 {
        let row = &self.r.rows[l.print as usize];
        row.fx[l.effect as usize].speed(row.ty)
    }
    /// Lá, hiệu ứng này có đang đáp đúng thứ nó chờ không. Trả về lá đã gây ra.
    pub(super) fn heard(&self, seat: Seat, u: Uid, e: &Effect) -> Option<Cause> {
        let none = Some((vec![], None));
        match &e.on {
            None => none,
            Some(On::Activated(w)) => {
                let l = self.chain.last()?;
                let row = &self.r.rows[l.print as usize];
                let fits = side(w.side, l.seat, seat)
                    // "Kích hoạt lá phép" là bật cả lá, không phải dùng hiệu ứng của phép đã ngửa sẵn.
                    && (w.class.is_empty()
                        || w.class.contains(&row.ty.class())
                            && (l.whole || row.ty.class() == Class::Monster))
                    && (w.does.is_empty()
                        || does(&row.fx[l.effect as usize])
                            .iter()
                            .any(|d| w.does.contains(d)));
                fits.then(|| (vec![l.src], None))
            }
            Some(On::Summoning(w)) => {
                let t = self
                    .summon
                    .as_ref()
                    .filter(|_| self.chain.is_empty() && matches!(self.win, Win::Negation(_)))?;
                let fits = side(w.by, t.seat, seat)
                    && same_way(&w.how, t.how)
                    && w.of
                        .as_ref()
                        .is_none_or(|f| self.suits(f, t.card.uid, seat));
                fits.then(|| (vec![t.card], None))
            }
            Some(On::Phase(..)) => None,
            // Chờ đúng nhịp của Damage Step, dùng được suốt nhịp đó chứ không chỉ ở chuỗi đầu (DMG-6).
            Some(On::Fight(..)) => {
                let ev = self
                    .beat_events()
                    .into_iter()
                    .find(|ev| self.hears(e, u, ev))?;
                Some((ev.card.into_iter().collect(), ev.partner))
            }
            Some(_) => {
                // "Khi" chỉ đáp được việc vừa xảy ra sau cùng (TRG-6).
                let all: Vec<&Event> = self
                    .fresh
                    .iter()
                    .filter(|ev| (!e.when || ev.batch == self.offered) && self.hears(e, u, ev))
                    .collect();
                let first = all.first()?;
                Some((all.iter().filter_map(|ev| ev.card).collect(), first.partner))
            }
        }
    }
    /// Hiệu ứng "trong chặng này" chọn được lúc không ai đang làm gì, luôn mở một chuỗi riêng (TURN-6).
    fn phase_ready(&self, seat: Seat, u: Uid, k: usize, e: &Effect) -> bool {
        let Some(On::Phase(at, whose)) = &e.on else {
            return false;
        };
        let turn = match self.win {
            Win::Open => seat == self.active,
            Win::Closing => seat != self.active,
            Win::Forced => true,
            _ => false,
        };
        turn && self.chain.is_empty()
            && *at == self.stage.phase()
            && side(*whose, self.active, seat)
            && !self.phased.contains(&(self.obj(u), k as u8))
    }
    /// SS-6: đúng lúc, đúng chỗ, đủ điều kiện, trả được phí, có mục tiêu, và làm được gì đó.
    pub(super) fn can(&self, seat: Seat, u: Uid, k: usize, trigger: Option<&Pending>) -> bool {
        let (c, row) = (self.c(u), self.row(u));
        let e = &row.fx[k];
        // shortcut: chuỗi dừng ở 250 mắt vì số mắt ghi bằng u8, đổi kiểu nếu có lá cần chuỗi dài hơn.
        if c.ctrl != seat || e.kind == Kind::Static || self.chain.len() >= 250 {
            return false;
        }
        let phase = trigger.is_none() && self.phase_ready(seat, u, k, e);
        let flip = trigger.is_none() && self.flips(u, e);
        let speed = if flip { 2 } else { e.speed(row.ty) };
        let own = self.active == seat;
        if trigger.is_none() && !phase {
            // Quái đã thua trận chỉ còn dùng được trigger của nó (DMG-10).
            if matches!(e.kind, Kind::Trigger | Kind::Flip) && !flip || c.marked.is_some() {
                return false;
            }
            let open = self.win == Win::Open && own && self.stage.phase() == PhaseIs::Main;
            let floor = self
                .chain
                .last()
                .map_or(1, |l| self.speed_of(l))
                .max(if open { 1 } else { 2 });
            if speed < floor {
                return false;
            }
            if self.stage.damage() && !fits_damage(row, e, self.stage) {
                return false;
            }
            // Cửa sổ vô hiệu chỉ mở bằng lá vô hiệu lượt gọi (FET-21).
            if matches!(self.win, Win::Negation(_))
                && self.chain.is_empty()
                && !matches!(e.on, Some(On::Summoning(_)))
            {
                return false;
            }
        }
        if trigger.is_some() && self.stage.damage() {
            // "Nếu có quái được gọi" của lá khác thì không dùng được ở đây, trừ khi bắt buộc (DMG-4).
            let watch = !e.must && matches!(&e.on, Some(On::Summoned(w)) if !w.this);
            if e.damage_step.map_or(watch, |yes| !yes) {
                return false;
            }
        }
        // Chỉ bẫy phản đòn mới đáp được bẫy phản đòn, kể cả với trigger trên tay (SS-2).
        if speed < 3 && self.chain.last().is_some_and(|l| self.speed_of(l) == 3) {
            return false;
        }
        // Lá đang kích hoạt trong chuỗi thì chưa dùng thêm hiệu ứng nào; lá ngửa sẵn thì được (SS-9).
        if self.chain.iter().any(|l| l.whole && l.src == self.obj(u)) {
            return false;
        }
        let whole = e.kind == Kind::Activate || flip;
        let place = if whole {
            let spell = row.ty.class() == Class::Spell;
            let room = row.ty == Type::Field || !self.gaps(seat, Zone::Support).is_empty();
            // Dòng "được kích hoạt từ tay" chỉ mở thêm chỗ kích hoạt: nơi nào dòng thường đã dùng được thì không mời lần thứ hai.
            let plain = |x: &Effect| x.kind == Kind::Activate && x.from.is_empty();
            let extra = e.from == [Zone::Hand] && row.fx.iter().any(plain);
            match c.zone {
                Zone::Hand if extra => room && !(spell && own),
                Zone::Hand => room && (spell && own || e.from.contains(&Zone::Hand)),
                // Phép nhanh và bẫy phải đợi sang lượt sau (ST-4, ST-5). Phép khác thì không (ST-3).
                Zone::Support | Zone::Ground => {
                    !c.up && !extra && (speed == 1 || c.placed < self.turn)
                }
                _ => false,
            }
        } else if e.from.is_empty() {
            // Trigger của chính lá vừa rời sân thì kích ở nơi nó tới.
            on_field(c.zone) && c.up || trigger.is_some() && !on_field(c.zone)
        } else {
            e.from.contains(&c.zone) && (c.up || !on_field(c.zone))
        };
        if !place
            || !self.limit_ok(u, k)
            || self.barred(
                seat,
                // Cấm "kích hoạt lá bẫy" là cấm bật cả lá; bẫy đã ngửa vẫn dùng hiệu ứng được.
                |n| {
                    let all = |f: &Filter| f.class.is_none_or(|c| c == Class::Monster);
                    matches!(n, No::Activate(f) if (whole || all(f)) && self.suits(f, u, seat))
                },
            )
        {
            return false;
        }
        // Mỗi chuỗi chỉ một lá tự gọi mình từ tay cho mỗi người (TRG-14).
        let starter = |l: &Link| {
            l.seat == seat && hand_starter(&self.r.rows[l.print as usize].fx[l.effect as usize])
        };
        if hand_starter(e) && c.zone == Zone::Hand && self.chain.iter().any(starter) {
            return false;
        }
        let cause = match trigger {
            Some(p) => (p.cause.clone(), p.partner),
            None if phase => (vec![], None),
            None => match self.heard(seat, u, e) {
                Some(c) => c,
                None => return false,
            },
        };
        let mut cx = self.cx(seat, u, e, Why::Cost, cause);
        // Lá đang được kích hoạt từ tay thì không còn là lá trên tay (SS-6).
        if e.kind == Kind::Activate && c.zone == Zone::Hand {
            cx.gone.push(u);
        }
        self.conds(&e.cond, seat, u, true) && self.payable(&cx, &e.cost)
    }
    pub(super) fn activations(&self, seat: Seat) -> Vec<Opt> {
        let _cold = self.freeze();
        let mut out = vec![];
        if self.chain.last().is_some_and(|l| {
            l.seat != seat && self.r.rows[l.print as usize].fx[l.effect as usize].no_reply
        }) {
            return out; // FET-11
        }
        for u in self.everyone() {
            let c = self.c(u);
            if c.ctrl != seat
                || matches!(c.zone, Zone::Deck | Zone::Extra | Zone::Under | Zone::Void)
            {
                continue;
            }
            for k in 0..self.row(u).fx.len() {
                if self.can(seat, u, k, None) {
                    out.push(Opt {
                        act: Act::Activate,
                        card: Some(u),
                        n: k as u8,
                    });
                }
            }
        }
        // Trigger ở chỗ kín vào chuỗi như một câu đáp (TRG-4, TRG-5).
        for p in self
            .pending
            .iter()
            .filter(|p| self.ready(p) && self.c(p.src.uid).zone == Zone::Hand)
        {
            let o = Opt {
                act: Act::Activate,
                card: Some(p.src.uid),
                n: p.effect,
            };
            if !out.contains(&o) && self.can(seat, p.src.uid, p.effect as usize, Some(p)) {
                out.push(o);
            }
        }
        out
    }
    /// Trigger sinh ra sau lần gom gần nhất thì đợi hết chuỗi (SS-5). Nằm dưới quái Xyz thì không có hiệu ứng nào (SUM-52).
    fn ready(&self, p: &Pending) -> bool {
        p.batch <= self.offered && self.here(p.src) && self.c(p.src.uid).zone != Zone::Under
    }

    // ---- kích hoạt ----
    pub(super) fn activate(&mut self, seat: Seat, o: Opt) -> Go {
        let (u, k) = (o.card.expect("lá"), o.n);
        let row = self.row(u);
        let e = &row.fx[k as usize];
        let old = self.obj(u);
        let trigger = self
            .pending
            .iter()
            .position(|p| p.src == old && p.effect == k && p.batch <= self.offered)
            .map(|i| self.pending.remove(i));
        let cause = match trigger {
            Some(p) => (p.cause, p.partner),
            None => self.heard(seat, u, e).unwrap_or_default(),
        };
        if matches!(e.on, Some(On::Phase(..))) {
            self.phased.push((old, k));
        }
        self.split();
        let from = self.c(u).zone;
        let whole = e.kind == Kind::Activate || self.flips(u, e);
        if whole {
            if from == Zone::Hand {
                self.lay(seat, u)?;
            }
            self.m(u).up = true;
        }
        let key = e.share.unwrap_or(k);
        let print = self.c(u).print;
        match e.limit {
            Some(Limit::Copy(_)) => self.m(u).used += 1 << (4 * key),
            Some(Limit::FaceUp(_)) => self.m(u).used_up += 1 << (4 * key),
            Some(limit) => self.spent.push(Spent {
                seat,
                print,
                effect: key,
                limit,
            }),
            None => {}
        }
        // Đang dính vô hiệu kéo dài thì rời sân để trả phí cũng không thoát (NEG-6).
        let src = self.obj(u);
        let muted = self
            .mods
            .iter()
            .any(|m| m.to == src && m.give == Give::Negated);
        let mut cx = self.cx(seat, u, e, Why::Cost, cause);
        for o in &e.cost {
            self.exec(&mut cx, o)?;
        }
        // Phí cũng có thể gom đủ bộ thắng (WIN-8).
        self.check_win()?;
        cx.src = self.obj(u);
        let mut targets = [vec![], vec![]];
        // Hiệu ứng bắt buộc không có mục tiêu vẫn lên chuỗi, rồi không làm gì (TGT-3).
        let groups = if self.enough_targets(e, &cx) {
            e.target.len()
        } else {
            0
        };
        for i in 0..groups {
            let p = &e.target[i];
            let taken: Vec<Uid> = targets.concat().iter().map(|o: &Obj| o.uid).collect();
            let offer = |s: &Self, got: &[Uid]| {
                let mut v = s.targets(e, i, &cx);
                v.retain(|u| !got.contains(u) && !taken.contains(u));
                // Nhóm sau vẫn phải còn mục tiêu.
                if i == 0 && e.target.len() > 1 {
                    let rest = |u: &Uid| {
                        s.targets(e, 1, &cx)
                            .iter()
                            .filter(|x| *x != u && !got.contains(x))
                            .count()
                    };
                    v.retain(|u| {
                        rest(u)
                            >= if e.target[1].up_to {
                                1
                            } else {
                                e.target[1].n as usize
                            }
                    });
                }
                v
            };
            let n = p.n as usize;
            let got = self.choose(
                (seat, Ask::Target, u),
                [if p.up_to { 1 } else { n }, n],
                &offer,
                &|_, _| p.up_to,
            )?;
            targets[i] = got.into_iter().map(|u| self.obj(u)).collect();
        }
        for o in targets.concat() {
            self.tell(Some(o), None, Some(cx.src), Some(seat), Fact::Targeted);
        }
        let Cx {
            src,
            cause,
            partner,
            paid,
            ..
        } = cx;
        self.chain.push(Link {
            seat,
            src,
            print,
            effect: k,
            from,
            whole,
            targets,
            cause,
            partner,
            paid,
            no_act: false,
            no_fx: false,
            done: false,
            muted,
        });
        // Phần duy trì vừa bật vì lá này lên sân có mốc ngay, trước mọi mắt xích sau (ATK-4).
        // Phải sau `push`, để trang bị vừa bật được coi là chưa có hiệu lực.
        self.settle();
        self.tell(
            Some(src),
            None,
            None,
            Some(seat),
            Fact::Activated {
                effect: k,
                link: self.chain.len() as u8,
            },
        );
        Ok(())
    }
    /// Đặt phép, bẫy từ tay xuống sân. Phép sân mới đẩy lá cũ xuống Mộ, không phải bị phá (ST-8).
    pub(super) fn lay(&mut self, seat: Seat, u: Uid) -> Go {
        if self.row(u).ty == Type::Field {
            let old = self.field(seat).find(|x| self.c(*x).zone == Zone::Ground);
            if let Some(x) = old {
                self.mv(x, Zone::Grave, 0, Why::Rule);
            }
            self.mv(u, Zone::Ground, 0, Why::Rule);
        } else {
            let opts = self
                .gaps(seat, Zone::Support)
                .into_iter()
                .map(|n| Opt {
                    act: Act::Slot,
                    card: None,
                    n,
                })
                .collect();
            let n = self.ask_one(seat, Ask::Slot, Some(u), opts)?.n;
            self.mv(u, Zone::Support, n, Why::Rule);
        }
        Ok(())
    }
    /// Chỉ xét tin công khai: ghế này còn lá kín, và trong cả kho có lá đáp được ở cửa sổ này (mục 5.4 của bản thiết kế).
    /// shortcut: quét cả kho ở mỗi cửa sổ, chỉ khi đấu mạng; chậm thì lập bảng lúc nạp.
    pub(super) fn might(&self, seat: Seat) -> bool {
        let hand = !self.p[seat as usize].hand.is_empty();
        let set = self.field(seat).any(|u| !self.c(u).up);
        let fits = |r: &Row, e: &Effect| {
            let hidden = match e.kind {
                Kind::Quick | Kind::Trigger if set && r.ty == Type::Lasting => true,
                Kind::Quick => hand && e.from.contains(&Zone::Hand),
                Kind::Trigger => hand && e.from.contains(&Zone::Hand) && !self.fresh.is_empty(),
                Kind::Activate => {
                    hand && r.ty == Type::Quick && seat == self.active
                        || hand && e.from.contains(&Zone::Hand)
                        || set && (r.ty == Type::Quick || r.ty.class() == Class::Trap)
                }
                _ => false,
            };
            hidden
                && (!matches!(self.win, Win::Negation(_))
                    || matches!(e.on, Some(On::Summoning(..))))
                && (!self.stage.damage()
                    || e.kind == Kind::Trigger && e.damage_step != Some(false)
                    || fits_damage(r, e, self.stage))
        };
        (hand || set) && self.r.rows.iter().any(|r| r.fx.iter().any(|e| fits(r, e)))
    }
    /// Hỏi một người có muốn đáp không.
    pub(super) fn respond(&mut self, seat: Seat) -> Go<bool> {
        let mut opts = self.activations(seat);
        opts.push(Opt::plain(Act::Pass));
        let bait = self.decoy && self.might(seat);
        let p = Prompt {
            seat,
            ask: Ask::Respond,
            source: self.chain.last().map(|l| l.src.uid),
            picked: 0,
            min: 1,
            max: 1,
            opts,
        };
        let o = self.ask_or(p, bait)?;
        if o.act == Act::Pass {
            return Ok(false);
        }
        self.activate(seat, o)?;
        Ok(true)
    }

    // ---- trigger ----
    pub(super) fn check(&mut self) -> Go {
        self.settle();
        self.stir();
        self.check_win()?;
        self.collect();
        let last = self.batch;
        self.offered = last;
        self.fresh = std::mem::take(&mut self.new);
        let mut wait = std::mem::take(&mut self.pending);
        let fx = |s: &Self, p: &Pending| &s.row(p.src.uid).fx[p.effect as usize];
        // Bắt buộc thì không bao giờ lỡ thời điểm (TRG-7).
        wait.retain(|p| {
            self.here(p.src) && {
                let e = fx(self, p);
                !e.when || e.must || p.batch == last
            }
        });
        match self.stage {
            Stage::DmgBefore => {
                let flips = |p: &Pending| {
                    let e = fx(self, p);
                    e.kind == Kind::Flip || matches!(e.on, Some(On::Flipped(_)))
                };
                let (hold, rest): (Vec<_>, Vec<_>) = wait.into_iter().partition(flips);
                self.held.extend(hold);
                wait = rest;
            }
            Stage::DmgStart | Stage::DmgCalc => {}
            // Battle Phase bị kết thúc giữa chừng thì hiệu ứng FLIP cũng không đợi sang trận khác.
            _ => {
                let held = std::mem::take(&mut self.held);
                wait.extend(
                    held.into_iter()
                        .filter(|p| self.here(p.src))
                        .map(|p| Pending { batch: last, ..p }),
                );
            }
        }
        self.pending = wait;
        if self.stage == Stage::BattleStep && self.fight.is_some() && self.charging().is_none() {
            self.fight = None;
            self.settle();
        }
        self.win = Win::Order(0);
        Ok(())
    }
    /// TRG-3: bắt buộc của người đang lượt, bắt buộc của người kia, rồi tuỳ chọn theo cùng thứ tự.
    pub(super) fn order(&mut self, group: u8) -> Go {
        let seat = if group.is_multiple_of(2) {
            self.active
        } else {
            1 - self.active
        };
        let must = group < 2;
        let mut opts: Vec<Opt> = vec![];
        let mut bait = false;
        for p in &self.pending {
            let u = p.src.uid;
            if !self.ready(p)
                || self.row(u).fx[p.effect as usize].must != must
                || self.c(u).zone == Zone::Hand
            {
                continue;
            }
            // Trigger ai cũng thấy mà không kích được: lý do có thể nằm trên tay hay trong bộ bài, nên vẫn hỏi (FET-13).
            bait |= self.decoy && !must && self.c(u).ctrl == seat && self.public(u);
            if self.can(seat, u, p.effect as usize, Some(p)) {
                let o = Opt {
                    act: Act::Activate,
                    card: Some(u),
                    n: p.effect,
                };
                // Hai việc ở hai lúc khác nhau thì kích hai lần (TRG-10), nhưng mỗi lần chỉ hỏi một dòng.
                if !opts.contains(&o) {
                    opts.push(o);
                }
            }
        }
        if !opts.is_empty() || bait {
            if !must {
                opts.push(Opt::plain(Act::Pass));
            }
            let p = Prompt {
                seat,
                ask: if must { Ask::Order } else { Ask::Trigger },
                source: None,
                picked: 0,
                min: 1,
                max: 1,
                opts,
            };
            let o = self.ask_or(p, bait)?;
            if o.act == Act::Activate {
                return self.activate(seat, o);
            }
        }
        if group < 3 {
            self.win = Win::Order(group + 1);
            return Ok(());
        }
        let hand = |s: &Self, p: &Pending| p.batch > s.offered || s.c(p.src.uid).zone == Zone::Hand;
        let mut wait = std::mem::take(&mut self.pending);
        wait.retain(|p| hand(self, p));
        self.pending = wait;
        match self.chain.last() {
            Some(l) => {
                self.win = Win::Chain {
                    seat: 1 - l.seat,
                    passes: 0,
                }
            }
            // Bỏ bài cuối lượt chỉ cho đúng một chuỗi trigger, không có cửa sổ nào khác (TURN-13).
            None if self.stage == Stage::HandLimit => self.leave(),
            None => self.win = Win::Fast(self.active),
        }
        Ok(())
    }

    // ---- giải chuỗi ----
    pub(super) fn resolve(&mut self) -> Go {
        let Some(i) = self.chain.iter().rposition(|l| !l.done) else {
            return self.unchain();
        };
        self.split();
        let mut l = self.chain[i].clone();
        let row = &self.r.rows[l.print as usize];
        let e = &row.fx[l.effect as usize];
        let c = *self.c(l.src.uid);
        // ST-13 cũng áp dụng cho hiệu ứng của lá đã ngửa. Chỉ xét lúc
        // kích hoạt lá hoặc dùng từ sân. Nguồn ghi nhận sau khi trả phí.
        let gone = row.ty.stays() && (l.whole || on_field(l.from)) && !self.here(l.src);
        // Bàn trước khi giải. Phép, bẫy duy trì có hiệu lực ngay khi `done`.
        let (charge, before) = (self.charging(), self.shown());
        self.chain[i].done = true;
        let quiet = on_field(l.from)
            && self.here(l.src)
            && c.up
            && on_field(c.zone)
            && self.negated(l.src.uid);
        let mut end = if l.no_act || l.no_fx {
            Fate::Negated
        } else if gone {
            Fate::Lost
        } else if l.muted || quiet {
            Fate::Muted
        } else {
            Fate::Applied
        };
        self.actor = Some(l.seat);
        let mut over = false;
        if end == Fate::Applied {
            // TGT-3 chỉ bỏ cả mắt xích nếu chưa từng chọn được mục tiêu.
            // Mất mục tiêu sau đó làm hỏng thao tác cần lá ấy. items() vẫn
            // xử lý các phần độc lập và kiểm từng từ nối (TRG-20 đến TRG-23).
            let declared = e.target.is_empty() || l.targets.iter().any(|t| !t.is_empty());
            // "Lá đó" phải còn ở chỗ cũ và còn đúng mô tả (TGT-4, TGT-5).
            for (k, p) in e.target.iter().enumerate() {
                l.targets[k]
                    .retain(|o| self.here(*o) && self.fits(&p.of, o.uid, l.seat, Some(l.src.uid)));
            }
            let mut cx = Cx {
                seat: l.seat,
                src: l.src,
                fx: Some(e),
                gone: vec![],
                targets: l.targets,
                cause: l.cause,
                partner: l.partner,
                paid: l.paid,
                it: vec![],
                why: Why::Effect,
                answered: i.checked_sub(1),
            };
            let old = (self.log.len(), self.mods.len());
            self.acted = false;
            if declared {
                match self.items(&mut cx, &e.run) {
                    // Ván hết ngay trong lúc giải: mắt xích này vẫn là đã làm xong việc của nó.
                    Err(Halt::Over) => over = true,
                    ran => _ = ran?,
                }
            }
            // Kích hoạt chỉ để đặt lá xuống sân thì không có việc gì để hỏng.
            if !e.run.is_empty() && !self.acted && !over && (self.log.len(), self.mods.len()) == old
            {
                end = Fate::Lost;
            }
        }
        if !over {
            self.settle();
            // Quái đến ở mắt xích này rồi đi ở mắt xích sau vẫn là đã đổi (BAT-7).
            self.stir();
            // Quái đánh rời sân hoặc đổi chủ thì sự kiện của việc đó đã nói rồi.
            let halted = |o: &Obj| self.here(*o) && self.c(o.uid).ctrl == self.active;
            if let Some(o) = charge.filter(|o| halted(o) && self.charging().is_none()) {
                self.hint(o, Fact::Stopped);
            }
            for now in self.shown() {
                if before.iter().any(|old| old.0 == now.0 && *old != now) {
                    self.hint(now.0, Fact::Changed);
                }
            }
        }
        self.tell(
            Some(l.src),
            None,
            None,
            Some(l.seat),
            Fact::Resolved {
                link: i as u8 + 1,
                end,
            },
        );
        self.actor = None;
        if over {
            return Err(Halt::Over);
        }
        self.check_win()
    }
    /// Hết chuỗi: dọn phép, bẫy đã dùng. Việc này không tính là việc xảy ra sau cùng.
    fn unchain(&mut self) -> Go {
        for l in std::mem::take(&mut self.chain) {
            let row = &self.r.rows[l.print as usize];
            if self.here(l.src) && l.whole && (l.no_act || !row.ty.stays()) {
                self.mv(l.src.uid, Zone::Grave, 0, Why::Rule);
            }
        }
        self.fresh.clear();
        let old = self.offered;
        self.pending.retain(|p| p.batch > old);
        if self.summon.is_some() {
            self.land();
        }
        // Lúc tính sát thương cũng chỉ có đúng một chuỗi (DMG-7).
        if matches!(self.stage, Stage::HandLimit | Stage::DmgCalc) {
            self.leave();
        } else {
            self.win = Win::Check;
        }
        Ok(())
    }
}
