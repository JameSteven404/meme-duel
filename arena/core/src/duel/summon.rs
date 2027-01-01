//! Mọi cách đưa quái lên sân: gọi thường, hiến tế, lật, cách riêng, Fusion, Ritual, Synchro, Xyz, Link, và gọi bằng hiệu ứng.
use super::data::*;
use super::state::*;
use super::stats::side;

/// Nguyên liệu phải cộng lại thành gì.
#[derive(Clone, Copy)]
enum Sum {
    Free,
    /// Đúng bằng cấp này.
    Level(i32),
    /// Bằng hoặc hơn, nhưng không được thừa lá nào (SUM-31).
    AtLeast(i32),
    /// Quái Link tính là 1 hoặc bằng Rating của nó (SUM-60).
    Rating(i32),
}
/// Công thức của một lượt gọi, đã tính sẵn lá nào hợp phần nào. Các hàm bên dưới dùng số thứ tự trong `pool`.
struct Mix {
    boss: Uid,
    seat: Seat,
    pool: Vec<Uid>,
    parts: Vec<([usize; 2], Vec<bool>)>,
    worth: Vec<i32>,
    sum: Sum,
    /// Lá đã rời sân để trả phí, ô của nó cũng trống (SUM-12).
    gone: Vec<Uid>,
    /// Chỉ tính những bộ nguyên liệu mở được đúng ô này.
    want: Option<u8>,
}
impl Mix {
    fn assign(&self, part: usize, took: usize, left: &[usize]) -> bool {
        let Some((n, fit)) = self.parts.get(part) else {
            return left.is_empty();
        };
        if took >= n[0] && self.assign(part + 1, 0, left) {
            return true;
        }
        // Lá đầu tiên còn lại phải vào phần này hoặc phần sau, nên thử từng lá hợp phần này.
        took < n[1]
            && left.iter().enumerate().any(|(i, u)| {
                fit[*u] && {
                    let rest: Vec<usize> =
                        left[..i].iter().chain(&left[i + 1..]).copied().collect();
                    self.assign(part, took + 1, &rest)
                }
            })
    }
    fn adds_up(&self, got: &[usize]) -> bool {
        let total: i32 = got.iter().map(|i| self.worth[*i]).sum();
        match self.sum {
            Sum::Free => true,
            Sum::Level(n) => total == n,
            Sum::AtLeast(n) => total >= n && got.iter().all(|i| total - self.worth[*i] < n),
            Sum::Rating(n) => {
                let mut can = vec![0];
                for i in got {
                    let w = self.worth[*i];
                    can = can
                        .iter()
                        .flat_map(|c| [c + 1, c + w])
                        .filter(|c| *c <= n)
                        .collect();
                }
                can.contains(&n)
            }
        }
    }
    fn full(&self, s: &State, got: &[usize]) -> bool {
        let used = got.iter().map(|i| self.pool[*i]);
        let cards = || used.chain(self.gone.iter().copied()).collect::<Vec<_>>();
        !got.is_empty() && self.adds_up(got) && self.assign(0, 0, got) && {
            let open = s.spots(self.seat, self.boss, &cards());
            self.want.map_or(!open.is_empty(), |k| open.contains(&k))
        }
    }
    fn max(&self) -> usize {
        self.parts
            .iter()
            .map(|p| p.0[1])
            .sum::<usize>()
            .min(self.pool.len())
    }
    /// Còn thêm được lá từ `from` trở đi để thành một bộ hợp lệ không.
    fn grows(&self, s: &State, got: &mut Vec<usize>, from: usize) -> bool {
        if self.full(s, got) {
            return true;
        }
        let total: i32 = got.iter().map(|i| self.worth[*i]).sum();
        let past = match self.sum {
            Sum::Level(n) | Sum::AtLeast(n) => total >= n,
            Sum::Rating(n) => got.len() as i32 >= n,
            Sum::Free => false,
        };
        if past || got.len() >= self.max() {
            return false;
        }
        (from..self.pool.len()).any(|i| {
            !got.contains(&i) && {
                got.push(i);
                let ok = self.grows(s, got, i + 1);
                got.pop();
                ok
            }
        })
    }
    fn possible(&self, s: &State) -> bool {
        self.grows(s, &mut vec![], 0)
    }
}

/// Toạ độ của ô quái, nhìn từ ghế 0. Hai ô Extra Monster Zone nằm giữa hai hàng, ở cột 1 và cột 3 của ghế 0.
fn place(seat: Seat, slot: u8) -> (i8, i8) {
    match slot {
        5 => (1, 1),
        6 => (3, 1),
        n if seat == 0 => (n as i8, 0),
        n => (4 - n as i8, 2),
    }
}
fn arrow(name: &str, seat: Seat) -> (i8, i8) {
    let has = |s: &str| i8::from(name.contains(s));
    let (x, y) = (has("right") - has("left"), has("top") - has("bottom"));
    if seat == 0 {
        (x, y)
    } else {
        (-x, -y)
    }
}

impl State {
    // ---- ô đứng ----
    fn points(&self, u: Uid) -> Vec<(i8, i8)> {
        let c = self.c(u);
        let (x, y) = place(c.ctrl, c.slot);
        self.row(u)
            .arrows
            .iter()
            .map(|a| arrow(a, c.ctrl))
            .map(|(dx, dy)| (x + dx, y + dy))
            .collect()
    }
    fn links(&self) -> impl Iterator<Item = Uid> + '_ {
        self.everyone().filter(|u| {
            self.c(*u).zone == Zone::Monster && self.c(*u).up && self.row(*u).ty == Type::Link
        })
    }
    /// Hai ô Extra cùng một người chỉ khi các quái Link trỏ vào nhau nối liền hai ô (ZONE-7).
    fn extra_link(&self, seat: Seat, boss: Uid, slot: u8, gone: &[Uid]) -> bool {
        let all: Vec<Uid> = self.links().filter(|u| !gone.contains(u)).collect();
        let (bx, by) = place(seat, slot);
        let boss_points: Vec<(i8, i8)> = self
            .row(boss)
            .arrows
            .iter()
            .map(|a| arrow(a, seat))
            .map(|(dx, dy)| (bx + dx, by + dy))
            .collect();
        let at = |u: Uid| place(self.c(u).ctrl, self.c(u).slot);
        let mut seen: Vec<Uid> = all
            .iter()
            .copied()
            .filter(|u| boss_points.contains(&at(*u)) && self.points(*u).contains(&(bx, by)))
            .collect();
        let mut i = 0;
        while i < seen.len() {
            let u = seen[i];
            i += 1;
            for v in &all {
                if !seen.contains(v)
                    && self.points(u).contains(&at(*v))
                    && self.points(*v).contains(&at(u))
                {
                    seen.push(*v);
                }
            }
        }
        seen.iter()
            .any(|u| self.c(*u).ctrl == seat && self.c(*u).slot > 4)
    }
    /// Ô mà quái này được vào sau khi `gone` đã rời sân (ZONE-2 đến ZONE-7).
    pub(super) fn spots(&self, seat: Seat, u: Uid, gone: &[Uid]) -> Vec<u8> {
        let mut free = self.gaps(seat, Zone::Monster);
        free.extend(
            gone.iter()
                .filter(|g| {
                    self.c(**g).zone == Zone::Monster
                        && self.c(**g).ctrl == seat
                        && self.c(**g).slot < 5
                })
                .map(|g| self.c(*g).slot),
        );
        free.sort_unstable();
        free.dedup();
        if self.c(u).zone != Zone::Extra {
            return free;
        }
        if self.row(u).ty == Type::Link {
            let aimed: Vec<(i8, i8)> = self
                .links()
                .filter(|l| !gone.contains(l))
                .flat_map(|l| self.points(l))
                .collect();
            free.retain(|k| aimed.contains(&place(seat, *k)));
        }
        let holder = |k: u8| {
            self.everyone().find(|x| {
                self.c(*x).zone == Zone::Monster && self.c(*x).slot == k && !gone.contains(x)
            })
        };
        let kept = |k: u8| self.summon.as_ref().is_some_and(|t| t.slot == k);
        // Quái đang chờ lên ô phụ cũng đã giữ ô phụ của người gọi (ZONE-6).
        let coming = |t: &Try| t.seat == seat && t.slot > 4;
        let mine = self.summon.as_ref().is_some_and(coming)
            || [5, 6]
                .into_iter()
                .any(|k| holder(k).is_some_and(|x| self.c(x).ctrl == seat));
        free.extend([5, 6].into_iter().filter(|k| {
            holder(*k).is_none()
                && !kept(*k)
                && (!mine || self.row(u).ty == Type::Link && self.extra_link(seat, u, *k, gone))
        }));
        free
    }
    pub(super) fn has_gap(&self, seat: Seat, gone: &[Uid]) -> bool {
        !self.gaps(seat, Zone::Monster).is_empty()
            || gone.iter().any(|g| {
                self.c(*g).zone == Zone::Monster && self.c(*g).ctrl == seat && self.c(*g).slot < 5
            })
    }
    pub(super) fn ask_slot(&mut self, seat: Seat, u: Uid) -> Go<u8> {
        let opts = self
            .spots(seat, u, &[])
            .into_iter()
            .map(|n| Opt {
                act: Act::Slot,
                card: None,
                n,
            })
            .collect();
        Ok(self.ask_one(seat, Ask::Slot, Some(u), opts)?.n)
    }
    /// Thế khi được gọi đặc biệt: 0 là công, 1 là thủ (POS-2). Quái Link luôn ở thế công (POS-7).
    pub(super) fn ask_stance(&mut self, seat: Seat, u: Uid, pose: Option<Pose>) -> Go<bool> {
        match pose {
            _ if self.row(u).ty == Type::Link => Ok(false),
            Some(Pose::Attack) => Ok(false),
            Some(Pose::Defense | Pose::Down) => Ok(true),
            _ => {
                let opts = (0..2)
                    .map(|n| Opt {
                        act: Act::Number,
                        card: None,
                        n,
                    })
                    .collect();
                Ok(self.ask_one(seat, Ask::Stance, Some(u), opts)?.n == 1)
            }
        }
    }

    // ---- được gọi hay không ----
    /// Có lệnh nào cấm gọi đặc biệt lá này từ vùng đó không, kể cả "mỗi lượt chỉ gọi một lần" (OPT-7).
    pub(super) fn no_special(&self, seat: Seat, print: Print, from: Zone) -> bool {
        let row = &self.r.rows[print as usize];
        let nobody = Obj {
            uid: Uid(u16::MAX),
            visit: 0,
        };
        let seen = Seen {
            obj: nobody,
            print,
            ctrl: seat,
            zone: from,
            up: true,
            guard: false,
            atk: row.atk,
            def: row.def,
            level: row.level,
        };
        // Lượt gọi còn treo rồi sẽ thành công, nên cũng đã tính; bị vô hiệu thì không (OPT-7).
        let due = self.summon.as_ref().is_some_and(|t| {
            let special = !matches!(t.how, How::Normal | How::Tribute | How::Flip);
            special && !t.negated && t.seat == seat && self.c(t.card.uid).print == print
        });
        row.summon_once && (due || self.p[seat as usize].called.contains(&print))
            || self.barred(
                seat,
                |n| matches!(n, No::SpecialSummon(f) if self.matches(f, &seen, seat, None, true)),
            )
    }
    /// Quái phải được gọi đúng cách lần đầu rồi mới hồi sinh được (REV-1, REV-2).
    pub(super) fn special_ok(&self, seat: Seat, u: Uid, gone: &[Uid]) -> bool {
        let (c, row) = (self.c(u), self.row(u));
        let only = row.own_way.as_ref().is_some_and(|w| w.only) || row.ty == Type::Ritual;
        let locked = !c.proper && (only || row.ty.extra() && c.zone != Zone::Extra);
        row.ty.class() == Class::Monster
            && !on_field(c.zone)
            && !(row.ty == Type::Token && c.zone == Zone::Void)
            && !locked
            && !self.spots(seat, u, gone).is_empty()
            && !self.no_special(seat, c.print, c.zone)
    }

    // ---- lên sân ----
    pub(super) fn arrive(
        &mut self,
        u: Uid,
        seat: Seat,
        (slot, guard): (u8, bool),
        how: How,
        proper: bool,
        came: Zone,
    ) {
        // Nguyên liệu Xyz đã nằm sẵn dưới lá này thì đi theo nó.
        let next = Obj {
            uid: u,
            visit: self.c(u).visit + 1,
        };
        for m in self.under(self.obj(u)).collect::<Vec<_>>() {
            self.m(m).host = Some(next);
        }
        self.mv(u, Zone::Monster, slot, Why::Rule);
        let special = !matches!(how, How::Normal | How::Tribute | How::Flip);
        let c = self.m(u);
        (c.ctrl, c.guard, c.how) = (seat, guard, Some(how));
        c.came = special.then_some(came);
        c.proper |= proper;
        let print = c.print;
        self.renote(u);
        if special {
            self.p[seat as usize].called.push(print);
        }
        self.settle();
        self.emit(Some(next), Fact::Summoned(how));
    }
    /// Lượt gọi không qua chuỗi: quái rời chỗ cũ, treo lại cho tới khi hết cửa sổ vô hiệu (FET-20).
    fn launch(&mut self, u: Uid, slot: u8, guard: bool, how: How, paid: Vec<Obj>) {
        self.split();
        let came = self.c(u).zone;
        let proper = !matches!(how, How::Normal | How::Tribute | How::Flip);
        if how == How::Flip {
            // Nó bị vô hiệu với tư cách quái ngửa trên sân (NEG-11).
            let c = self.m(u);
            (c.up, c.guard) = (true, false);
        } else {
            self.mv(u, Zone::Void, 0, Why::Rule);
        }
        self.summon = Some(Try {
            card: self.obj(u),
            seat: self.active,
            slot,
            guard,
            how,
            proper,
            came,
            paid,
            negated: false,
        });
        // Trang bị trên vật hiến tế, nguyên liệu mất chỗ bám ngay, trước cửa sổ vô hiệu (ST-11).
        self.settle();
        self.win = Win::Negation(self.active);
    }
    /// Hết cửa sổ vô hiệu: gọi thành công, hoặc xuống Mộ.
    pub(super) fn land(&mut self) {
        let t = self.summon.take().expect("đang gọi");
        self.split();
        self.win = Win::Check;
        let u = t.card.uid;
        if t.negated || !self.here(t.card) {
            if self.here(t.card) {
                self.mv(u, Zone::Grave, 0, Why::Rule);
            }
        } else if t.how == How::Flip {
            // Đã ngửa từ lúc gọi, và giữ thế mà một lá đáp vừa đổi (DB 24013).
            self.actor = Some(t.seat);
            self.settle();
            self.emit(Some(t.card), Fact::Flipped);
            self.emit(Some(t.card), Fact::Summoned(How::Flip));
        } else {
            // Gọi thường không qua chuỗi vẫn là "do người đó gọi".
            self.actor = Some(t.seat);
            self.arrive(u, t.seat, (t.slot, t.guard), t.how, t.proper, t.came);
        }
        // Lượt gọi bị vô hiệu thì nguyên liệu không tính là đã làm nguyên liệu, còn hiến tế thì vẫn tính (NEG-9).
        if t.how == How::Tribute {
            self.used(&t.paid, u, Why::Tribute);
        } else if !t.negated {
            self.used(&t.paid, u, Why::Material);
        } else if matches!(t.how, How::Synchro | How::Link) {
            self.cancel_material(&t.paid);
        }
        self.actor = None;
    }
    // NEG-9, DB 23083. split() đã thu hiệu ứng trước cửa sổ vô hiệu. Giữ
    // việc rời sân và xuống Mộ, chỉ rút điều kiện "làm nguyên liệu" của
    // đúng lần chuyển đó. Nhật ký công khai vẫn mô tả động tác khi gọi.
    fn cancel_material(&mut self, paid: &[Obj]) {
        // Các trả lời nhanh sẽ đọc các sự kiện này ở cửa sổ kế.
        for ev in &mut self.new {
            let Fact::Moved { why, .. } = &mut ev.fact else {
                continue;
            };
            if *why == Why::Material && ev.card.is_some_and(|o| paid.contains(&o)) {
                *why = Why::Rule;
            }
        }
        // Không xét lại điều kiện của các lá bằng trạng thái sau chuỗi.
        let mut wait = std::mem::take(&mut self.pending);
        wait.retain_mut(|p| {
            let e = &self.row(p.src.uid).fx[p.effect as usize];
            match &e.on {
                Some(On::ToGrave(w) | On::Left(w) | On::Banished(w))
                    if w.why.contains(&Via::Material) =>
                {
                    p.cause.retain(|o| !paid.contains(o));
                    !p.cause.is_empty()
                }
                _ => true,
            }
        });
        self.pending = wait;
    }
    fn used(&mut self, paid: &[Obj], boss: Uid, why: Why) {
        let boss = Some(self.obj(boss));
        // Gọi thường, úp quái và lượt gọi bị vô hiệu vẫn là người đang lượt hiến tế.
        let by = self.actor.or(Some(self.active));
        for o in paid {
            self.tell(Some(*o), None, boss, by, Fact::Used(why));
        }
    }

    // ---- lúc trống ở Main Phase ----
    fn tributes(&self, u: Uid) -> usize {
        match self.row(u).level {
            ..=4 => 0,
            5 | 6 => 1,
            _ => 2,
        }
    }
    pub(super) fn summon_options(&self, out: &mut Vec<Opt>) {
        let tp = self.active;
        let p = &self.p[tp as usize];
        let normal = p.normal > 0 && !self.barred(tp, |n| *n == No::NormalSummon);
        let gap = !self.gaps(tp, Zone::Monster).is_empty();
        let main = self.units(tp).any(|x| self.c(x).slot < 5);
        // Tính một lần cho cả vòng: phần lớn thời gian chẳng có lệnh cấm nào.
        let banned = self.barred(tp, |n| matches!(n, No::SpecialSummon(_)));
        let ready = self.units(tp).filter(|x| self.c(*x).up).count();
        for &u in p.hand.iter().chain(&p.extra) {
            let (row, from) = (self.row(u), self.c(u).zone);
            if row.ty.class() != Class::Monster {
                continue;
            }
            let need = self.tributes(u);
            let only = row.own_way.as_ref().is_some_and(|w| w.only) || row.ty == Type::Ritual;
            if normal
                && from == Zone::Hand
                && !only
                && self.units(tp).count() >= need
                && (gap || need > 0 && main)
            {
                // Mất mấy quái thì nói trước, vì sân có vừa đủ quái là lõi không hỏi lại.
                out.extend([Act::Summon, Act::Set].map(|act| Opt {
                    act,
                    card: Some(u),
                    n: need as u8,
                }));
            }
            let print = self.c(u).print;
            if row.summon_once && p.called.contains(&print)
                || banned && self.no_special(tp, print, from)
            {
                continue;
            }
            if let Some(w) = &row.own_way {
                let mut cx = self.quiet_cx(u);
                cx.why = Why::Cost;
                // shortcut: ô trống tính cả lá sẽ trả làm phí nếu phí lấy quái trên sân; đủ cho phí một nhóm lá.
                let gone: Vec<Uid> = w
                    .cost
                    .iter()
                    .flat_map(Op::sels)
                    .filter_map(|s| {
                        if let Sel::Pick(p) = s {
                            Some(self.all(&p.of, tp, Some(u)))
                        } else {
                            None
                        }
                    })
                    .flatten()
                    .collect();
                if !self.spots(tp, u, &gone).is_empty()
                    && self.conds(&w.cond, tp, u, true)
                    && w.cost.iter().all(|c| self.can_op(c, &cx, true))
                {
                    out.push(Opt::card(Act::OwnWay, u));
                }
            }
            let act = match row.ty {
                Type::Synchro => Act::Synchro,
                Type::Xyz => Act::Xyz,
                Type::Link => Act::Link,
                _ => continue,
            };
            let least: usize = row.needs.iter().map(|p| usize::from(p.n[0])).sum();
            if !only && least <= ready && self.mix(u).possible(self) {
                out.push(Opt::card(act, u));
            }
        }
    }
    /// Nguyên liệu trên sân cho Synchro, Xyz, Link: quái ngửa của mình (SUM-40, 50, 60).
    fn mix(&self, boss: Uid) -> Mix {
        let (seat, row) = (self.active, self.row(boss));
        let mut pool: Vec<Uid> = self.units(seat).filter(|u| self.c(*u).up).collect();
        pool.retain(|u| match (row.ty, self.row(*u).ty) {
            (Type::Synchro, t) => !matches!(t, Type::Xyz | Type::Link),
            (Type::Xyz, t) => t != Type::Token,
            _ => true,
        });
        let sum = match row.ty {
            Type::Synchro => Sum::Level(row.level),
            Type::Link => Sum::Rating(row.level),
            _ => Sum::Free,
        };
        self.recipe(seat, boss, pool, sum)
    }
    /// Ô mà ít nhất một bộ nguyên liệu hợp lệ đưa quái Synchro, Xyz, Link này vào được.
    pub(super) fn reach(&self, boss: Uid) -> Vec<u8> {
        let mut mix = self.mix(boss);
        let opens = |k: &u8| {
            mix.want = Some(*k);
            mix.possible(self)
        };
        (0..7).filter(opens).collect()
    }
    fn recipe(&self, seat: Seat, boss: Uid, mut pool: Vec<Uid>, sum: Sum) -> Mix {
        let needs = &self.row(boss).needs;
        pool.retain(|u| needs.iter().any(|p| self.suits(&p.of, *u, seat)));
        let link = matches!(sum, Sum::Rating(_));
        let worth = |u: &Uid| {
            if link && self.row(*u).ty != Type::Link {
                1
            } else if link {
                self.row(*u).level
            } else {
                self.level_of(*u)
            }
        };
        Mix {
            boss,
            seat,
            parts: needs
                .iter()
                .map(|p| {
                    (
                        p.n.map(usize::from),
                        pool.iter().map(|u| self.suits(&p.of, *u, seat)).collect(),
                    )
                })
                .collect(),
            worth: pool.iter().map(worth).collect(),
            pool,
            sum,
            gone: vec![],
            want: None,
        }
    }
    fn level_of(&self, u: Uid) -> i32 {
        if self.c(u).zone == Zone::Monster {
            self.level(u)
        } else {
            self.row(u).level
        }
    }
    fn gather(&mut self, ask: Ask, mix: &Mix) -> Go<Vec<Uid>> {
        let index = |got: &[Uid]| -> Vec<usize> {
            got.iter()
                .map(|u| mix.pool.iter().position(|x| x == u).expect("trong bộ"))
                .collect()
        };
        let offer = |s: &Self, got: &[Uid]| {
            let got = index(got);
            let fits =
                |i: &usize| !got.contains(i) && mix.grows(s, &mut [&got[..], &[*i]].concat(), 0);
            (0..mix.pool.len())
                .filter(fits)
                .map(|i| mix.pool[i])
                .collect()
        };
        self.choose(
            (mix.seat, ask, mix.boss),
            [1, mix.max()],
            &offer,
            &|s, got| mix.full(s, &index(got)),
        )
    }
    /// Những lượt gọi không qua chuỗi.
    pub(super) fn procedure(&mut self, act: Act, u: Uid) -> Go {
        let tp = self.active;
        match act {
            Act::Flip => {
                self.m(u).turned = true;
                self.launch(u, self.c(u).slot, false, How::Flip, vec![]);
            }
            Act::Summon | Act::Set => {
                let need = self.tributes(u);
                let main = |s: &Self, x: &Uid| s.c(*x).slot < 5;
                let offer = |s: &Self, got: &[Uid]| {
                    let mut v: Vec<Uid> = s.units(tp).filter(|x| !got.contains(x)).collect();
                    // Lá cuối cùng phải mở được một ô chính (SUM-3).
                    if got.len() + 1 == need
                        && s.gaps(tp, Zone::Monster).is_empty()
                        && !got.iter().any(|x| main(s, x))
                    {
                        v.retain(|x| main(s, x));
                    }
                    v
                };
                let got =
                    self.choose((tp, Ask::Tribute, u), [need, need], &offer, &|_, _| false)?;
                let paid = self.send(&got, Why::Tribute);
                self.p[tp as usize].normal -= 1;
                let slot = self.ask_slot(tp, u)?;
                if act == Act::Set {
                    self.split();
                    self.mv(u, Zone::Monster, slot, Why::Rule);
                    let c = self.m(u);
                    (c.up, c.guard) = (false, true);
                    self.renote(u);
                    self.emit(Some(self.obj(u)), Fact::SetDown);
                    self.used(&paid, u, Why::Tribute);
                } else {
                    self.launch(
                        u,
                        slot,
                        false,
                        if need > 0 { How::Tribute } else { How::Normal },
                        paid,
                    );
                }
            }
            Act::OwnWay => {
                let mut cx = self.quiet_cx(u);
                cx.why = Why::Cost;
                for c in &self.row(u).own_way.as_ref().expect("có cách riêng").cost {
                    self.exec(&mut cx, c)?;
                }
                let slot = self.ask_slot(tp, u)?;
                let guard = self.ask_stance(tp, u, None)?;
                self.launch(u, slot, guard, How::Special, vec![]);
            }
            Act::Synchro | Act::Xyz | Act::Link => {
                let mix = self.mix(u);
                let got = self.gather(Ask::Material, &mix)?;
                let under = act == Act::Xyz;
                let paid = if under {
                    got.iter().map(|m| self.lift(*m)).collect()
                } else {
                    self.send(&got, Why::Material)
                };
                let slot = self.ask_slot(tp, u)?;
                let guard = self.ask_stance(tp, u, None)?;
                let how = match act {
                    Act::Synchro => How::Synchro,
                    Act::Xyz => How::Xyz,
                    _ => How::Link,
                };
                self.launch(u, slot, guard, how, paid);
                if under {
                    for m in got {
                        self.m(m).host = Some(self.obj(u));
                    }
                }
            }
            _ => unreachable!("không phải cách gọi quái"),
        }
        Ok(())
    }
    fn lift(&mut self, u: Uid) -> Obj {
        self.mv(u, Zone::Under, 0, Why::Material);
        self.obj(u)
    }
    /// Cùng rời đi một lúc.
    fn send(&mut self, all: &[Uid], why: Why) -> Vec<Obj> {
        let by = self.actor;
        self.shot(all.iter().copied())
            .into_iter()
            .map(|was| {
                self.mv_as(was, Zone::Grave, 0, why, by);
                self.obj(was.obj.uid)
            })
            .collect()
    }

    // ---- Fusion và Ritual, chọn lúc giải (SUM-21, SUM-30) ----
    fn fusion_mix(&self, boss: Uid, with: &Filter, seat: Seat, gone: &[Uid]) -> Mix {
        let mut pool = self.all(with, seat, None);
        // Quái úp của đối thủ không làm nguyên liệu được (SUM-23).
        pool.retain(|u| {
            !gone.contains(u)
                && self.row(*u).ty.class() == Class::Monster
                && (self.c(*u).ctrl == seat || self.c(*u).up || self.c(*u).zone != Zone::Monster)
        });
        Mix {
            gone: gone.to_vec(),
            ..self.recipe(seat, boss, pool, Sum::Free)
        }
    }
    pub(super) fn fusions(&self, of: &Filter, with: &Filter, seat: Seat, gone: &[Uid]) -> Vec<Uid> {
        let mut v = self.p[seat as usize].extra.clone();
        v.retain(|x| {
            let row = self.row(*x);
            row.ty == Type::Fusion
                && self.suits(of, *x, seat)
                && !self.no_special(seat, self.c(*x).print, Zone::Extra)
                && self.fusion_mix(*x, with, seat, gone).possible(self)
        });
        v
    }
    pub(super) fn fuse(&mut self, cx: &mut Cx, of: &Filter, with: &Filter) -> Go<bool> {
        let bosses = self.fusions(of, with, cx.seat, &[]);
        self.brew(cx, bosses, How::Fusion, Why::Material, &|s, boss| {
            s.fusion_mix(boss, with, cx_seat(s, boss), &[])
        })
    }
    fn rite_mix(&self, host: Uid, with: &Filter, exact: bool, seat: Seat, gone: &[Uid]) -> Mix {
        let mut pool = self.all(with, seat, None);
        // Quái Xyz và Link không có Cấp để cộng (SUM-55).
        pool.retain(|u| {
            *u != host
                && !gone.contains(u)
                && self.row(*u).ty.class() == Class::Monster
                && !matches!(self.row(*u).ty, Type::Xyz | Type::Link)
                && side(Side::Mine, self.c(*u).ctrl, seat)
        });
        let want = self.row(host).level;
        let n = pool.len();
        Mix {
            boss: host,
            seat,
            parts: vec![([1, n.max(1)], vec![true; n])],
            worth: pool.iter().map(|u| self.level_of(*u)).collect(),
            pool,
            sum: if exact {
                Sum::Level(want)
            } else {
                Sum::AtLeast(want)
            },
            gone: gone.to_vec(),
            want: None,
        }
    }
    pub(super) fn rites(
        &self,
        of: &Filter,
        with: &Filter,
        exact: bool,
        seat: Seat,
        gone: &[Uid],
    ) -> Vec<Uid> {
        let mut v = self.all(of, seat, None);
        v.retain(|h| {
            self.row(*h).ty == Type::Ritual
                && !gone.contains(h)
                && !self.no_special(seat, self.c(*h).print, self.c(*h).zone)
                && self.rite_mix(*h, with, exact, seat, gone).possible(self)
        });
        v
    }
    pub(super) fn rite(
        &mut self,
        cx: &mut Cx,
        of: &Filter,
        with: &Filter,
        exact: bool,
    ) -> Go<bool> {
        let hosts = self.rites(of, with, exact, cx.seat, &[]);
        self.brew(cx, hosts, How::Ritual, Why::Tribute, &|s, host| {
            s.rite_mix(host, with, exact, cx_seat(s, host), &[])
        })
    }
    /// Chọn quái, chọn nguyên liệu, rồi gọi. Không cửa sổ nào xen giữa.
    fn brew(
        &mut self,
        cx: &mut Cx,
        bosses: Vec<Uid>,
        how: How,
        why: Why,
        mix: &dyn Fn(&Self, Uid) -> Mix,
    ) -> Go<bool> {
        if bosses.is_empty() {
            return Ok(false);
        }
        let me = cx.seat;
        let opts = bosses.iter().map(|u| Opt::card(Act::Card, *u)).collect();
        let boss = self
            .ask_one(me, Ask::Pick, Some(cx.src.uid), opts)?
            .card
            .expect("lá");
        let mix = mix(self, boss);
        let got = self.gather(
            if why == Why::Tribute {
                Ask::Tribute
            } else {
                Ask::Material
            },
            &mix,
        )?;
        let came = self.c(boss).zone;
        let paid = self.send(&got, why);
        self.split();
        let slot = self.ask_slot(me, boss)?;
        let guard = self.ask_stance(me, boss, None)?;
        self.arrive(boss, me, (slot, guard), how, true, came);
        self.used(&paid, boss, why);
        cx.it = vec![self.obj(boss)];
        Ok(true)
    }
}
/// Quái Fusion, Ritual luôn được gọi từ tay hoặc bộ phụ của chính người gọi.
fn cx_seat(s: &State, u: Uid) -> Seat {
    s.c(u).ctrl
}
