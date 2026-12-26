//! Bot tham lam (mục 6 của bản thiết kế): chấm từng lựa chọn bằng tổng điểm các lệnh trong hiệu ứng.
//! Chỉ dùng điều ghế đó được biết; lá kín của đối thủ luôn được tính bằng một giá trị chung.
use super::data::*;
use super::run::Duel;
use super::state::*;
use super::stats::side;
use super::view::imagine;

const WIN: i32 = 1_000_000;
/// Giá trị của lá chưa biết là gì, trên tay hay úp trên sân.
const BLIND: i32 = 900;

/// Lệnh đưa lá rời khỏi chỗ đang đứng.
fn removes(op: &Op) -> bool {
    matches!(
        op,
        Op::Destroy(_)
            | Op::Banish(_)
            | Op::Send(_)
            | Op::ToDeck(_)
            | Op::ToHand(_)
            | Op::Control { .. }
    )
}
struct Mind<'a> {
    s: &'a State,
    me: Seat,
}

/// Nhìn trước: số lựa chọn đứng đầu, số thế giới, số lượt chơi thử, và trần số bước cho một thế giới.
/// Đã dò: nhiều thế giới hay nhiều lựa chọn hơn không thắng thêm, chỉ chậm thêm.
const TOP: usize = 4;
const WORLDS: u64 = 4;
const TURNS: u16 = 2;
const BUDGET: u32 = 1_000;
/// Nước khác phải hơn nước của bot Thường chừng này thì mới đổi, vì vài thế giới thì điểm còn may rủi.
const MARGIN: i32 = 200;

/// Chọn một lựa chọn cho ghế đang được hỏi. Không bao giờ chọn `Back`.
/// `level` 0 là Mới: cứ bốn câu thì có một câu chọn bừa. 1 là Thường. Từ 2 là Cao thủ: chơi thử tới hết lượt sau.
pub fn choose(d: &Duel, level: u8) -> Option<usize> {
    let p = d.ask.as_ref()?;
    let _cold = d.live.freeze();
    let real = |i: &usize| p.opts[*i].act != Act::Back;
    let some: Vec<usize> = (0..p.opts.len()).filter(real).collect();
    // Số câu đã trả lời là điều ai cũng biết, nên ván phát lại vẫn ra cùng nước đi.
    let mut dice = Rng(d.moves.len() as u64);
    if level == 0 && dice.below(4) == 0 {
        return Some(some[dice.below(some.len())]);
    }
    let m = Mind {
        s: &d.live,
        me: p.seat,
    };
    let score = |i: &usize| m.score(p, &p.opts[*i]);
    if level >= 2 && some.len() > 1 && d.answers.is_empty() {
        let mut best: Vec<(i32, usize)> = some.iter().map(|i| (score(i), *i)).collect();
        best.sort_by_key(|(n, i)| (-n, *i));
        best.truncate(TOP);
        if best[0].0 < WIN / 2 {
            return Some(ahead(d, p, &best));
        }
    }
    // Bằng điểm thì lấy lựa chọn đứng trước.
    some.into_iter().rev().max_by_key(score)
}
/// Chơi thử từng lựa chọn trong vài thế giới có thể xảy ra, cả hai bên đánh như bot Thường.
fn ahead(d: &Duel, p: &Prompt, best: &[(i32, usize)]) -> usize {
    let me = p.seat;
    let mut sums = vec![0i64; best.len()];
    sums[0] = i64::from(MARGIN) * WORLDS as i64;
    let play = |world: u64| -> Option<Vec<i64>> {
        // Hạt giống chỉ dựa vào số câu đã trả lời, không bao giờ vào xúc xắc thật.
        let seed = (d.moves.len() as u64) << 8 | world;
        let start = Duel::at(imagine(&d.base, me, seed));
        let q = start.ask.as_ref().filter(|q| q.seat == me)?;
        // Chỉ tính thế giới mà mọi lựa chọn đều được chơi hết, để so công bằng.
        let spots: Option<Vec<usize>> = best
            .iter()
            .map(|(_, i)| q.opts.iter().position(|o| *o == p.opts[*i]))
            .collect();
        let mut left = BUDGET;
        let mut got = vec![];
        for at in spots? {
            let mut t = start.clone();
            let _ = t.play(at);
            while t.ask.is_some() && t.live.turn < start.live.turn + TURNS && t.steps < left {
                let Some(i) = choose(&t, 1) else { break };
                let _ = t.play(i);
            }
            left = left.saturating_sub(t.steps);
            got.push(i64::from(value(&t.live, me)));
        }
        (left > 0).then_some(got)
    };
    // Mỗi thế giới một luồng: nước của máy chạy ngay trên luồng vẽ của Unity, chậm là khựng hình.
    std::thread::scope(|on| {
        let play = &play;
        let jobs: Vec<_> = (0..WORLDS).map(|w| on.spawn(move || play(w))).collect();
        for got in jobs.into_iter().filter_map(|j| j.join().expect("chơi thử")) {
            for (sum, n) in sums.iter_mut().zip(got) {
                *sum += n;
            }
        }
    });
    let top = (0..best.len()).rev().max_by_key(|k| sums[*k]);
    best[top.unwrap_or(0)].1
}
/// Thế trận đáng bao nhiêu với `me`, trừ đi phần của đối thủ.
fn value(s: &State, me: Seat) -> i32 {
    if let Some((winner, _)) = s.over {
        return match winner {
            -1 => 0,
            w if w == me as i8 => WIN,
            _ => -WIN,
        };
    }
    let side = |seat: Seat| {
        let m = Mind { s, me: seat };
        let units: i32 = s.units(seat).map(|u| m.worth(u)).sum();
        let back = s.everyone().filter(|u| {
            let c = s.c(*u);
            c.ctrl == seat && matches!(c.zone, Zone::Support | Zone::Ground)
        });
        let p = &s.p[seat as usize];
        units + 500 * back.count() as i32 + 600 * p.hand.len() as i32 + p.lp / 2
    };
    side(me) - side(1 - me)
}

impl Mind<'_> {
    fn known(&self, u: Uid) -> bool {
        let c = self.s.c(u);
        c.ctrl == self.me && c.zone != Zone::Deck || self.s.public(u)
    }
    /// Lá này đáng bao nhiêu khi nằm trên sân.
    fn worth(&self, u: Uid) -> i32 {
        let (c, row) = (self.s.c(u), self.s.row(u));
        if !self.known(u) && !(c.zone == Zone::Deck && c.owner == self.me) {
            return BLIND;
        }
        if row.ty.class() != Class::Monster {
            return 800;
        }
        let atk = if c.zone == Zone::Monster && c.up {
            self.s.stats(u).atk
        } else {
            row.atk
        };
        let fx = !row.fx.is_empty() && !(c.zone == Zone::Monster && self.s.negated(u));
        200 + atk.max(row.def / 2) + if fx { 300 } else { 0 }
    }
    /// Chủ lá mất bao nhiêu khi lá rời chỗ đang đứng.
    fn loss(&self, u: Uid) -> i32 {
        match self.s.c(u).zone {
            z if on_field(z) => self.worth(u),
            Zone::Hand => 200 + self.worth(u) / 3,
            Zone::Grave => 100,
            Zone::Deck => -150,
            _ => 50,
        }
    }
    /// Đòn đánh mạnh nhất phía bên kia có thể tung ra.
    fn threat(&self) -> i32 {
        self.s
            .units(1 - self.me)
            .filter(|u| self.s.c(*u).up)
            .map(|u| self.s.stats(u).atk)
            .max()
            .unwrap_or(0)
    }
    /// Kết quả cho bên đánh khi quái `u` đánh vào `foe`, hoặc đánh thẳng.
    fn clash(&self, u: Uid, foe: Option<Uid>) -> i32 {
        let atk = self.s.stats(u).atk;
        let own = self.s.c(u).ctrl as usize;
        let lp = self.s.p[1 - own].lp;
        let Some(x) = foe else {
            return if atk >= lp { WIN } else { atk };
        };
        let c = self.s.c(x);
        if !c.up {
            return if atk >= 1500 { BLIND } else { -100 };
        }
        let v = self.s.stats(x);
        if c.guard {
            return match atk - v.def {
                n if n > 0 => self.worth(x),
                n => n - 1,
            };
        }
        match atk - v.atk {
            n if n >= lp => WIN,
            0 if atk > 0 => self.worth(x) - self.worth(u),
            n if n > 0 => self.worth(x) + n / 2,
            n if -n >= self.s.p[own].lp => -WIN,
            n => n / 2 - self.worth(u),
        }
    }
    fn best_clash(&self, u: Uid) -> i32 {
        let (aims, direct, forced) = self.s.aims(u);
        let foes = aims.iter().map(|x| self.clash(u, Some(x.uid)));
        // Bên thủ chọn thì tính con khó đánh nhất.
        if forced {
            return foes.min().unwrap_or(0);
        }
        foes.chain(direct.then(|| self.clash(u, None)))
            .max()
            .unwrap_or(0)
    }

    // ---- điểm của một hiệu ứng ----
    fn dose(&self, d: &Dose, usual: Side, cx: &Cx) -> [i32; 2] {
        let (n, who) = match d {
            Dose::Usual(n) => (n, usual),
            Dose::To { n, who } => (n, *who),
        };
        let n = self.s.num(n, cx, false);
        // Ô 0 là của người dùng hiệu ứng, ô 1 là của người kia.
        [
            if who == Side::Theirs { 0 } else { n },
            if who == Side::Mine { 0 } else { n },
        ]
    }
    /// Những lá một bước có thể chạm tới, kèm số lá được lấy. `None` là lấy hết.
    fn reach(&self, s: &Sel, e: &Effect, cx: &Cx) -> (Vec<Uid>, Option<usize>) {
        let of = |f: &Filter| {
            let mut v = self.s.all(f, cx.seat, Some(cx.src.uid));
            if cx.seat != self.me {
                // Lá mình không biết thì không được hỏi nó có khớp không: coi như lá nào cũng khớp.
                v.retain(|u| self.known(*u));
                v.extend(self.s.everyone().filter(|u| {
                    let c = self.s.c(*u);
                    f.at.contains(&c.zone) && !self.known(*u) && side(f.side, c.ctrl, cx.seat)
                }));
            }
            v
        };
        let pick = |p: &Pick| (of(&p.of), Some(p.n as usize));
        let picked = |k: usize| {
            if !cx.targets[k].is_empty() {
                return (cx.targets[k].iter().map(|o| o.uid).collect(), None);
            }
            e.target.get(k).map_or((vec![], None), pick)
        };
        match s {
            Sel::Target => picked(0),
            Sel::Second => picked(1),
            Sel::Pick(p) => pick(p),
            Sel::All(f) => (of(f), None),
            Sel::This => (vec![cx.src.uid], None),
            Sel::Host => (
                self.s.c(cx.src.uid).host.iter().map(|h| h.uid).collect(),
                None,
            ),
            Sel::Cause => (cx.cause.iter().map(|o| o.uid).collect(), None),
            Sel::Partner => (cx.partner.iter().map(|o| o.uid).collect(), None),
            _ => (vec![], None),
        }
    }
    /// Lá này đã bị một mắt xích khác của chính người dùng nhắm tới, đánh thêm chỉ phí bài.
    fn doomed(&self, u: Uid, cx: &Cx) -> bool {
        self.s.chain.iter().any(|l| {
            let e = &self.s.r.rows[l.print as usize].fx[l.effect as usize];
            l.seat == cx.seat
                && !l.done
                && l.src != cx.src
                && l.targets[0].iter().any(|o| o.uid == u)
                && ops(&e.run).any(|o| removes(o) && o.sels().contains(&&Sel::Target))
        })
    }
    /// Một lệnh chạm vào một lá thì người dùng được lợi bao nhiêu.
    fn touch(&self, op: &Op, u: Uid, cx: &Cx) -> i32 {
        let c = self.s.c(u);
        let own = c.ctrl == cx.seat;
        let sign = if own { -1 } else { 1 };
        match op {
            _ if removes(op) && self.doomed(u, cx) => 0,
            Op::Destroy(_)
            | Op::Banish(_)
            | Op::Send(_)
            | Op::ToDeck(_)
            | Op::Discard(_)
            | Op::Tribute(_) => sign * self.loss(u),
            Op::ToHand(_) if on_field(c.zone) => {
                sign * self.loss(u) * 2 / 3 + if own { 200 } else { 0 }
            }
            Op::ToHand(_) => 500 + self.worth(u) / 4,
            Op::Summon { .. } if c.zone == Zone::Hand => self.worth(u) / 2,
            Op::Summon { .. } | Op::ToField(_) => self.worth(u),
            Op::Control { .. } => {
                if own {
                    -self.loss(u)
                } else {
                    self.loss(u) * 3 / 2
                }
            }
            Op::Turn { .. } => 100 * sign,
            Op::Equip(_) => 300,
            Op::Give { give, .. } => give.iter().map(|g| self.gift(g, u, cx)).sum(),
            _ => 0,
        }
    }
    fn gift(&self, g: &Give, u: Uid, cx: &Cx) -> i32 {
        let own = self.s.c(u).ctrl == cx.seat;
        let sign = if own { 1 } else { -1 };
        let num = |n: &Num| self.s.num(n, cx, false);
        let atk = || self.worth(u);
        sign * match g {
            Give::Atk(n) => num(n) / 2,
            Give::Def(n) => num(n) / 5,
            Give::AtkIs(n) => (num(n) - atk()) / 2,
            Give::OriginalAtk(n) => (n - atk()) / 2,
            Give::OriginalTimes(_) => atk() / 2,
            Give::AtkHalved => -atk() / 3,
            Give::Negated | Give::NoAttack => -atk() / 2,
            Give::Level(_) | Give::Swapped | Give::DefIs(_) => 20,
            _ => 200,
        }
    }
    /// `self.me` nhìn, còn `cx.seat` là người dùng. Điểm tính theo phía người dùng.
    fn op(&self, op: &Op, e: &Effect, cx: &Cx) -> i32 {
        let lp = |k: usize| self.s.p[if k == 0 { cx.seat } else { 1 - cx.seat } as usize].lp;
        let run = |v: &[Item]| self.run(v, e, cx);
        match op {
            Op::Draw(d) => {
                let [a, b] = self.dose(d, Side::Mine, cx);
                let deck = self.s.p[cx.seat as usize].deck.len() as i32;
                if a > 0 && deck <= a {
                    return -WIN;
                }
                800 * (a - b)
            }
            Op::Mill(d) => {
                let [a, b] = self.dose(d, Side::Mine, cx);
                50 * (a + b)
            }
            Op::Damage(d) => {
                let [a, b] = self.dose(d, Side::Theirs, cx);
                match (a >= lp(0), b >= lp(1)) {
                    (true, _) if a > 0 => -WIN,
                    (_, true) if b > 0 => WIN,
                    _ => (b - a) / 2,
                }
            }
            Op::Gain(d) => {
                let [a, b] = self.dose(d, Side::Mine, cx);
                (a - b) / 5
            }
            Op::Pay(n) => match self.s.num(n, cx, false) {
                n if n >= lp(0) => -WIN,
                n => -n / 4,
            },
            Op::Detach(n) => -50 * i32::from(*n),
            Op::Token { n, .. } => 300 * i32::from(*n),
            Op::Fuse { .. } | Op::RiteSummon { .. } => 1500,
            Op::Negate(What::Attack) => self.blow(cx.seat),
            Op::Negate(_) => self.stake(cx.seat),
            Op::Lock { who, .. } => match who {
                Side::Mine => -100,
                Side::Theirs => 300,
                Side::Both => 50,
            },
            Op::MoreSummon(_) => 400,
            Op::EndBattle => 300,
            Op::Win => WIN,
            Op::If { test, run: v } => {
                if self.s.conds(test, cx.seat, cx.src.uid, false) {
                    run(v)
                } else {
                    0
                }
            }
            Op::Coin { heads, tails } => (run(heads) + run(tails)) / 2,
            Op::Choose(all) => all.iter().map(|v| run(v)).max().unwrap_or(0),
            Op::Later { run: v, .. } => run(v) / 2,
            Op::Attach(_) | Op::Counter { .. } => 100,
            _ => op.sels().iter().map(|s| self.spread(op, s, e, cx)).sum(),
        }
    }
    fn spread(&self, op: &Op, s: &Sel, e: &Effect, cx: &Cx) -> i32 {
        let (cards, n) = self.reach(s, e, cx);
        let mut v: Vec<i32> = cards.iter().map(|u| self.touch(op, *u, cx)).collect();
        v.sort_unstable_by_key(|x| -x);
        v.truncate(n.unwrap_or(v.len()));
        v.iter().sum()
    }
    fn run(&self, v: &[Item], e: &Effect, cx: &Cx) -> i32 {
        ops(v).map(|o| self.op(o, e, cx)).sum()
    }
    /// Đòn đang đánh vào `seat` đau tới đâu.
    fn blow(&self, seat: Seat) -> i32 {
        let Some(f) = &self.s.fight else { return 0 };
        if self.s.c(f.from.uid).ctrl == seat {
            return 0;
        }
        let foe = Mind {
            s: self.s,
            me: 1 - seat,
        };
        foe.clash(f.from.uid, f.to.map(|o| o.uid)).max(0)
    }
    /// Điều đang bị đe doạ mà `seat` có thể chặn: mắt xích hay lượt gọi của bên kia.
    fn stake(&self, seat: Seat) -> i32 {
        if let Some(l) = self.s.chain.last().filter(|l| l.seat != seat && !l.done) {
            let e = &self.s.r.rows[l.print as usize].fx[l.effect as usize];
            if e.run.iter().any(|i| matches!(i, Item::Op(Op::Negate(_)))) {
                return 700;
            }
            let mut cx = self.s.quiet_cx(l.src.uid);
            (cx.seat, cx.src, cx.targets) = (l.seat, l.src, l.targets.clone());
            (cx.cause, cx.partner) = (l.cause.clone(), l.partner);
            return self.run(&e.run, e, &cx);
        }
        let held = self.s.summon.as_ref().filter(|t| t.seat != seat);
        held.map_or(0, |t| self.worth(t.card.uid))
    }
    /// Đáng dùng tới đâu, đã trừ phí và chính lá phép, bẫy.
    fn effect(&self, seat: Seat, u: Uid, k: usize) -> i32 {
        let e = &self.s.row(u).fx[k];
        let mut cx = self.s.quiet_cx(u);
        cx.seat = seat;
        if let Some((cause, partner)) = self.s.heard(seat, u, e) {
            (cx.cause, cx.partner) = (cause, partner);
        }
        let cost: i32 = e.cost.iter().map(|o| self.op(o, e, &cx)).sum();
        let ty = self.s.row(u).ty;
        let own = match (e.kind, ty) {
            _ if self.s.flips(u, e) => 300,
            (Kind::Activate, Type::Continuous | Type::Field | Type::Equip | Type::Lasting) => 300,
            (Kind::Activate, _) => -200,
            _ => 0,
        };
        self.run(&e.run, e, &cx) + cost + own
    }

    // ---- điểm của một lựa chọn ----
    fn score(&self, p: &Prompt, o: &Opt) -> i32 {
        match p.ask {
            Ask::Act => self.idle(o),
            Ask::Respond | Ask::Trigger | Ask::Order => match o.card {
                Some(u) => {
                    // Chặng này chỉ có một ngưỡng chung; giữ hay dùng theo từng lá làm ở bước 22.
                    // Phải hơn hẳn mới dùng, bằng điểm thì giữ.
                    let bar = if p.ask == Ask::Respond { 251 } else { 0 };
                    self.effect(self.me, u, o.n as usize) - bar
                }
                None => 0,
            },
            Ask::Victim | Ask::Replay => match (o.act, p.source) {
                (Act::Pass, _) | (_, None) => 0,
                // Mình là bên thủ thì chọn con làm bên đánh thiệt nhất.
                (_, Some(u)) if self.s.c(u).ctrl != self.me => -self.clash(u, o.card),
                (_, Some(u)) => self.clash(u, o.card),
            },
            Ask::Cost | Ask::Discard | Ask::Tribute | Ask::Material => match o.card {
                Some(u) => -self.loss(u),
                None => WIN,
            },
            Ask::Target | Ask::Pick => self.aim(p, o),
            Ask::Option => self.resolving(p).map_or(0, |(e, cx)| {
                let all = ops(&e.run).flat_map(Op::deep).find_map(|x| match x {
                    Op::Choose(all) if all.len() > o.n as usize => Some(all),
                    _ => None,
                });
                all.map_or(0, |all| self.run(&all[o.n as usize], e, &cx))
            }),
            Ask::Stance => {
                let row = p.source.map(|u| self.s.row(u));
                let weak = row.is_some_and(|r| r.def > r.atk && self.threat() > r.atk);
                i32::from((o.n == 1) == weak)
            }
            Ask::Slot => 0,
        }
    }
    fn idle(&self, o: &Opt) -> i32 {
        let Some(u) = o.card else {
            let fights = || {
                self.s
                    .units(self.me)
                    .any(|u| self.s.may_attack(u) && self.best_clash(u) > 0)
            };
            return match o.act {
                Act::Go(Stage::BattleStart) if fights() => 10,
                Act::Go(Stage::BattleStart) => 0,
                _ => 1,
            };
        };
        let (row, c) = (self.s.row(u), self.s.c(u));
        let threat = self.threat();
        let stands = || {
            let atk = self.s.stats(u).atk;
            atk >= threat.max(1) || self.best_clash(u) > 0
        };
        match o.act {
            Act::Activate => self.effect(self.me, u, o.n as usize) - 50,
            Act::Attack => self.best_clash(u),
            Act::Summon | Act::OwnWay => {
                let need = match (o.act, row.level) {
                    (Act::OwnWay, _) | (_, 1..=4) => 0,
                    (_, 5..=6) => 1,
                    _ => 2,
                };
                let safe = if row.atk >= threat {
                    row.atk
                } else {
                    row.atk / 2
                };
                200 + safe + self.arrival(u) - self.cheapest(need, &Filter::default())
            }
            Act::Set if row.ty.class() == Class::Monster => {
                let need = usize::from(row.level > 4) + usize::from(row.level > 6);
                100 + row.def / 2 - self.cheapest(need, &Filter::default())
            }
            Act::Set => {
                let waits = row.ty.class() == Class::Trap || row.ty == Type::Quick;
                if waits {
                    20
                } else {
                    -1
                }
            }
            Act::Synchro | Act::Xyz | Act::Link => {
                let paid: i32 = row
                    .needs
                    .iter()
                    .map(|n| self.cheapest(n.n[0] as usize, &n.of))
                    .sum();
                self.worth(u) + 400 + self.arrival(u) - paid
            }
            Act::Flip if stands() => 30,
            Act::Turn => {
                if c.guard == stands() {
                    25
                } else {
                    -1
                }
            }
            _ => 0,
        }
    }
    /// Hiệu ứng tự chạy khi vừa được gọi.
    fn arrival(&self, u: Uid) -> i32 {
        let fx = self.s.row(u).fx.iter().enumerate();
        fx.filter(|(_, e)| matches!(&e.on, Some(On::Summoned(w)) if w.this))
            .map(|(k, _)| self.effect(self.me, u, k).clamp(0, 1500))
            .sum()
    }
    fn cheapest(&self, n: usize, of: &Filter) -> i32 {
        let fits = |u: &Uid| self.s.suits(of, *u, self.me);
        let mut v: Vec<i32> = self
            .s
            .units(self.me)
            .filter(fits)
            .map(|u| self.worth(u))
            .collect();
        v.sort_unstable();
        v.iter().take(n).sum()
    }
    /// Hiệu ứng đang hỏi: mắt xích đang giải, hoặc hiệu ứng đang được kích hoạt của lá đó.
    fn resolving(&self, p: &Prompt) -> Option<(&'static Effect, Cx)> {
        let u = p.source?;
        let mut cx = self.s.quiet_cx(u);
        if let Some(l) = self.s.chain.iter().find(|l| l.done && l.src.uid == u) {
            (cx.seat, cx.src, cx.targets) = (l.seat, l.src, l.targets.clone());
            (cx.cause, cx.partner) = (l.cause.clone(), l.partner);
            return Some((&self.s.r.rows[l.print as usize].fx[l.effect as usize], cx));
        }
        cx.seat = p.seat;
        // shortcut: lá có hai hiệu ứng cùng chọn mục tiêu thì lấy cái đầu, ghi số hiệu ứng vào `Prompt` khi bot chọn nhầm
        let e = self.s.row(u).fx.iter().find(|e| !e.target.is_empty())?;
        Some((e, cx))
    }
    fn aim(&self, p: &Prompt, o: &Opt) -> i32 {
        let Some((e, cx)) = self.resolving(p) else {
            return 0;
        };
        // Được chọn thêm hay thôi: chỉ thêm khi có lợi.
        let Some(u) = o.card else { return 0 };
        let sign = if cx.seat == self.me { 1 } else { -1 };
        let asked = |s: &&Sel| match s {
            Sel::Target | Sel::Second => p.ask == Ask::Target,
            Sel::Pick(_) => p.ask == Ask::Pick,
            _ => false,
        };
        let all: Vec<&Op> = ops(&e.run).flat_map(Op::deep).collect();
        if all
            .iter()
            .any(|x| matches!(x, Op::Fuse { .. } | Op::RiteSummon { .. }))
        {
            return self.worth(u);
        }
        let hit = all.into_iter().filter(|x| x.sels().iter().any(asked));
        sign * hit.map(|x| self.touch(x, u, &cx)).sum::<i32>()
    }
}
