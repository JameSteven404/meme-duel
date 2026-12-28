//! Ba đối thủ dùng chung thang điểm cho các hiệu ứng và chỉ nhận những nước đi hợp lệ.
//! Chấm lá kín theo giá trị chung. Khi thử trước, bot chỉ đoán từ những lá đã hiện.
mod seal;
use super::data::*;
use super::run::Duel;
use super::state::*;
use super::stats::side;
use super::view::imagine;
use std::cell::OnceCell;

const WIN: i32 = 1_000_000;
/// Giá trị của lá chưa biết là gì, trên tay hay úp trên sân.
const BLIND: i32 = 900;
/// Đổi quái để mở đường cho đòn kết thúc ván: hơn mọi lợi ích thường, kém chính đòn thắng.
const WAY: i32 = 10_000;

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
/// Những lá các bước trước của một hiệu ứng đã đưa đi, và nơi chúng tới.
type Gone = Vec<(Uid, Zone)>;
/// Lá bị lệnh này chạm tới thì về đâu. `None` là vẫn ở trên sân.
fn sends(op: &Op) -> Option<Zone> {
    match op {
        Op::Destroy(_) | Op::Send(_) | Op::Discard(_) | Op::Tribute(_) => Some(Zone::Grave),
        Op::Banish(_) => Some(Zone::Out),
        Op::ToHand(_) => Some(Zone::Hand),
        Op::ToDeck(_) => Some(Zone::Deck),
        _ => None,
    }
}
struct Mind<'a> {
    s: &'a State,
    me: Seat,
    seal: OnceCell<Option<u8>>,
}

// Số nhánh đầu được thử. Mọi nhánh cùng bộ giả và cùng hạn mức, không phụ thuộc đồng hồ máy.
const TOP: usize = 3;
const BUDGET: u32 = 460;
const ANSWERS: usize = 68;
const MARGIN: i32 = 160;

/// Mã đã lưu trong hồ sơ: 3 Tập sự, 1 Chiến thuật, 2 Cao thủ, 0 hai chương đầu.
/// Gợi ý dùng mã 1. Giữ cách xử lý cũ cho mã lớn hơn 3. Không trả lời Back.
pub fn choose(d: &Duel, level: u8) -> Option<usize> {
    let p = d.ask.as_ref()?;
    let mut choices = playable(p);
    let first = choices.next()?;
    if choices.next().is_none() {
        return Some(first);
    }
    // Dùng số câu của chính ghế này. Độ dài băng còn tính cả lựa chọn kín của đối thủ.
    let mut dice = Rng(u64::from(d.rev(p.seat)));
    if level == 0 && dice.below(4) == 0 {
        return playable(p).nth(dice.below(playable(p).count()));
    }
    if p.ask == Ask::Slot {
        return Some(first);
    }
    let s = super::view::observed(&d.live, p);
    let _cold = s.freeze();
    let m = Mind::new(&s, p.seat);
    if level == 3 {
        // Tập sự chọn nước có lợi đầu tiên, không tối ưu thứ tự hay dựng chuỗi dài.
        // Vẫn biết kết thúc ván khi có đòn thắng ngay.
        let mut easy = None;
        let mut fallback = (i32::MIN, first);
        for i in playable(p) {
            let score = m.score(p, &p.opts[i]);
            if score >= WIN / 2 {
                return Some(i);
            }
            if easy.is_none() && score > 1 {
                easy = Some(i);
            }
            if score > fallback.0 {
                fallback = (score, i);
            }
        }
        return Some(easy.unwrap_or(fallback.1));
    }
    if level > 0 {
        if let Some(i) = m.finish(p) {
            return Some(i);
        }
    }
    if level < 2 {
        return m.greedy(p);
    }
    // Giữa một bước không phát lại câu trả lời cũ trên bộ giả.
    if d.answers.is_empty() && p.ask != Ask::Stance {
        let mut best: Vec<_> = playable(p).map(|i| (m.score(p, &p.opts[i]), i)).collect();
        best.sort_unstable_by_key(|(n, i)| (-n, *i));
        best.truncate(TOP);
        let (score, top) = best[0];
        if score >= WIN / 2 || p.ask == Ask::Respond && best[1].0 <= -250 {
            return Some(top);
        }
        return Some(ahead(d, p, &best).unwrap_or(top));
    }
    m.greedy(p)
}

fn playable(p: &Prompt) -> impl DoubleEndedIterator<Item = usize> + '_ {
    (0..p.opts.len()).filter(|i| p.opts[*i].act != Act::Back)
}

/// So ba nhánh trên cùng một bộ giả đến hết lượt sau. Không đo đồng hồ trong khi chọn.
fn ahead(d: &Duel, p: &Prompt, best: &[(i32, usize)]) -> Option<usize> {
    let seed = (u64::from(d.live.turn) << 32) | u64::from(d.rev(p.seat));
    let first = forecast(d, p, best, seed)?;
    let at = (0..best.len()).rev().max_by_key(|&i| first[i])?;
    if at == 0 {
        return Some(best[0].1);
    }
    // Chỉ tốn thêm hai nhánh nếu lần thử đầu định đổi nước. Đối chiếu
    // với một bộ giả độc lập để giảm lệ thuộc vào một tay bài may rủi.
    let pair = [best[0], best[at]];
    let other = forecast(d, p, &pair, seed | (1 << 63))?;
    let take = first[at] + other[1] > first[0] + other[0];
    Some(pair[usize::from(take)].1)
}

fn forecast(d: &Duel, p: &Prompt, best: &[(i32, usize)], seed: u64) -> Option<[i32; TOP]> {
    let me = p.seat;
    let base = imagine(&d.base, me, seed);
    let mut live = base.clone();
    let Err(Halt::Ask(q)) = live.step() else {
        return None;
    };
    if q.seat != me || p.ask != q.ask {
        return None;
    }
    // Nếu thiếu một nước hoặc một nhánh quá dài, bỏ toàn bộ phép so, tránh ưu ái nhánh ngắn.
    let mut scores = [i32::MIN; TOP];
    for (rank, &(_, i)) in best.iter().enumerate() {
        // Khi tìm bài, View hiển thị tên lá chứ không hiện vị trí trong bộ.
        // Trong bộ giả cùng lá có thể nằm ở một Uid khác.
        let shown = p.opts[i];
        let at = q.opts.iter().position(|o| {
            if let (Some(from), Some(to)) = (shown.card, o.card) {
                if d.live.c(from).zone == Zone::Deck {
                    return live.c(to).zone == Zone::Deck
                        && o.act == shown.act
                        && o.n == shown.n
                        && live.c(to).ctrl == d.live.c(from).ctrl
                        && live.c(to).print == d.live.c(from).print;
                }
            }
            *o == shown
        })?;
        scores[rank] = rollout(base.clone(), at, me)? + if rank == 0 { MARGIN } else { 0 };
    }
    Some(scores)
}

/// Vẫn dùng State::step như Duel::run. Bàn giả không ghi băng, nhật ký cả ván hay ảnh cho ghế kia.
fn rollout(mut base: State, first: usize, me: Seat) -> Option<i32> {
    let until = base.turn.saturating_add(2);
    base.answers.push(first as u16);
    let mut live = base.clone();
    let mut left = ANSWERS;
    for _ in 0..BUDGET {
        live.clone_from(&base);
        match live.step() {
            Err(Halt::Ask(p)) => {
                left = left.checked_sub(1)?;
                let _cold = live.freeze();
                let pick = Mind::new(&live, p.seat).simulated_choice(&p)?;
                base.answers.push(pick as u16);
            }
            Err(Halt::Over) => return Some(value(&live, me)),
            Ok(()) => {
                if live.turn >= until {
                    return Some(value(&live, me));
                }
                live.answers.clear();
                std::mem::swap(&mut base, &mut live);
            }
        }
    }
    None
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
    let _cold = s.freeze();
    let side = |seat: Seat| {
        let m = Mind::new(s, seat);
        let units: i32 = s.units(seat).map(|u| m.worth(u)).sum();
        let back = s.everyone().filter(|u| {
            let c = s.c(*u);
            c.ctrl == seat && matches!(c.zone, Zone::Support | Zone::Ground)
        });
        let p = &s.p[seat as usize];
        units
            + 850 * back.count() as i32
            + 800 * p.hand.len() as i32
            + p.lp / 3
            + if seat == me { m.seal_value() } else { 0 }
    };
    side(me) - side(1 - me)
}

impl<'a> Mind<'a> {
    fn new(s: &'a State, me: Seat) -> Self {
        Self {
            s,
            me,
            seal: OnceCell::new(),
        }
    }
    /// Bằng điểm thì lấy lựa chọn đứng trước.
    fn greedy(&self, p: &Prompt) -> Option<usize> {
        playable(p).rev().max_by_key(|i| self.score(p, &p.opts[*i]))
    }
    // Trong mô phỏng, thứ tự duyệt lá theo Uid có thể đổi sau một lần
    // rút hay gửi vào Mộ. Giữ thứ tự các loại hành động, chỉ phá hòa
    // giữa các lá cùng hành động bằng vị trí và mặt lá trên bàn giả.
    fn simulated_choice(&self, p: &Prompt) -> Option<usize> {
        let key = |o: &Opt| {
            o.card.map(|u| {
                let spot = self.s.spot(u);
                (
                    spot.seat,
                    spot.zone as u8,
                    spot.slot,
                    self.s.c(u).print,
                    o.n,
                )
            })
        };
        playable(p)
            .map(|i| (i, self.score(p, &p.opts[i])))
            .reduce(|best, next| {
                let (a, b) = (&p.opts[best.0], &p.opts[next.0]);
                if next.1 > best.1 || (next.1 == best.1 && a.act == b.act && key(b) < key(a)) {
                    next
                } else {
                    best
                }
            })
            .map(|(i, _)| i)
    }

    /// Dùng đòn vừa đủ để dọn quái, chừa đòn mạnh đánh thẳng.
    /// Còn lá úp hoặc luật chọn đích đặc biệt thì để lõi chơi thử.
    fn finish(&self, p: &Prompt) -> Option<usize> {
        let s = self.s;
        if s.active != self.me
            || !matches!(p.ask, Ask::Act | Ask::Victim | Ask::Replay)
            || s.field(1 - self.me).any(|u| !s.c(u).up)
        {
            return None;
        }
        let find = |act, card| p.opts.iter().position(|o| o.act == act && o.card == card);
        let enter = find(Act::Go(Stage::BattleStart), None);
        if enter.is_none() && s.stage != Stage::BattleStep {
            return None;
        }
        let ready = |s: &State| -> Vec<(i32, Uid)> {
            s.units(self.me)
                .filter(|u| s.may_attack(*u))
                .map(|u| (s.stats(u).atk, u))
                .collect()
        };
        let total = |v: &[(i32, Uid)]| v.iter().map(|(atk, _)| atk).sum::<i32>();
        let lp = s.p[1 - self.me as usize].lp;
        if total(&ready(s)) < lp {
            return None;
        }
        if s.units(1 - self.me).any(|u| {
            !s.c(u).up
                || s.has(u, |g| {
                    matches!(
                        g,
                        Give::Lure
                            | Give::Hidden
                            | Give::Shield(By::Battle | By::Any)
                            | Give::NoDestroy(By::Battle | By::Any)
                    )
                })
        }) {
            return None;
        }
        let mut choice = None;
        let (mut dealt, mut hurt) = (0, 0);
        let (mut spent, mut gone): (Vec<Uid>, Gone) = (vec![], vec![]);
        while dealt < lp {
            // Mỗi con ngã thì tính lại cả bàn: mất đồng đội là mất phần công được cộng.
            let now = self.without(&gone);
            let _cold = now.freeze();
            let mut ready = ready(&now);
            ready.retain(|(_, u)| !spent.contains(u));
            // Bằng nhau thì xét thế và ô đang thấy, không theo mã của lá. Quái khó diệt đi trước.
            ready.sort_by_key(|&(atk, u)| (atk, now.c(u).slot));
            let power = |u: Uid| {
                let v = now.stats(u);
                if now.c(u).guard {
                    v.def
                } else {
                    v.atk
                }
            };
            let Some(foe) = now
                .units(1 - self.me)
                .min_by_key(|&u| (-power(u), !now.c(u).guard, now.c(u).slot))
            else {
                if dealt + total(&ready) < lp {
                    return None;
                }
                break;
            };
            // Diệt mà không mất quái nào thì hơn, không có mới đổi ngang: tổng sát thương hai cách như nhau.
            let (need, guard) = (power(foe), now.c(foe).guard);
            let i = ready.iter().position(|&(atk, _)| atk > need).or_else(|| {
                ready
                    .iter()
                    .position(|&(atk, _)| !guard && need > 0 && atk == need)
            })?;
            let (atk, from) = ready[i];
            if !guard || now.has(from, |g| *g == Give::Pierce) {
                dealt += atk - need;
            }
            // Hiệu ứng khi bị nhắm chạy trước lúc tính sát thương, khi bị phá thì chạy sau.
            hurt += Mind::new(&now, self.me).recoil(foe, dealt < lp);
            if hurt >= s.p[self.me as usize].lp {
                return None;
            }
            spent.push(from);
            gone.push((foe, Zone::Grave));
            if atk == need {
                gone.push((from, Zone::Grave));
            }
            self.avenge(foe, &spent, &mut gone);
            if choice.is_none() {
                if p.ask == Ask::Act {
                    choice = find(Act::Attack, Some(from));
                } else if p.source == Some(from) {
                    choice = find(Act::Card, Some(foe));
                }
            }
        }
        enter.or(choice)
    }
    fn known(&self, u: Uid) -> bool {
        let c = self.s.c(u);
        c.ctrl == self.me && c.zone != Zone::Deck || self.s.public(u)
    }
    /// Lá này đáng bao nhiêu khi nằm trên sân.
    fn worth(&self, u: Uid) -> i32 {
        let c = self.s.c(u);
        if !self.known(u) && !(c.zone == Zone::Deck && c.owner == self.me) {
            return BLIND;
        }
        let row = self.s.row(u);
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
            // Quái cần hiến tế mà sân chưa đủ quái thì bỏ trước phép, bẫy đang dùng được.
            Zone::Hand if self.heavy(u) => 250 + self.piece_loss(u),
            Zone::Hand => 200 + self.worth(u) / 3 + self.piece_loss(u),
            Zone::Grave => 100,
            Zone::Deck => -150,
            _ => 50,
        }
    }
    fn heavy(&self, u: Uid) -> bool {
        let row = self.s.row(u);
        let need = usize::from(row.level > 4) + usize::from(row.level > 6);
        self.known(u)
            && row.ty.class() == Class::Monster
            && row.own_way.is_none()
            && !row.fx.iter().any(|e| e.from.contains(&Zone::Hand))
            && self.s.units(self.s.c(u).ctrl).count() < need
    }
    /// Lượt này `seat` còn vào hoặc đang ở Battle Phase, và có quái đánh được.
    fn battle_left(&self, seat: Seat) -> bool {
        self.s.active == seat
            && self.s.turn > 1
            && !matches!(
                self.s.stage,
                Stage::BattleEnd | Stage::Main2 | Stage::End | Stage::HandLimit | Stage::TurnEnd
            )
    }
    /// `u` đang giao tranh, hoặc còn trận nào trong lượt này để dùng tới công của nó.
    fn battles(&self, u: Uid, seat: Seat) -> bool {
        if let Some(f) = &self.s.fight {
            return f.from.uid == u || f.to.is_some_and(|o| o.uid == u);
        }
        let own = self.s.c(u).ctrl == seat;
        self.battle_left(seat)
            && self
                .s
                .units(seat)
                .any(|x| (x == u || !own) && self.s.may_attack(x))
    }
    /// Quái có `atk` công thắng được một quái ngửa bên kia.
    fn beats(&self, atk: i32) -> bool {
        self.s.units(1 - self.me).any(|x| {
            let (c, v) = (self.s.c(x), self.s.stats(x));
            c.up && atk > if c.guard { v.def } else { v.atk }
        })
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
    /// Sát thương bên đánh phải chịu từ hiệu ứng đang thấy của quái bị đánh.
    /// `falls` tính cả hiệu ứng khi nó bị diệt.
    fn recoil(&self, foe: Uid, falls: bool) -> i32 {
        if !self.s.c(foe).up {
            return 0;
        }
        let mut all = 0;
        for (k, e) in self.s.row(foe).fx.iter().enumerate() {
            let hit = match &e.on {
                Some(On::Aimed(w)) => w.this && !self.s.negated(foe),
                Some(On::Destroyed(w)) => falls && w.this && w.why.is_empty(),
                _ => false,
            };
            if !hit || !self.s.limit_ok(foe, k) {
                continue;
            }
            let cx = self.s.quiet_cx(foe);
            if !self.s.conds(&e.cond, cx.seat, foe, false) {
                continue;
            }
            for o in ops(&e.run) {
                if let Op::Damage(d) = o {
                    all += self.dose(d, Side::Theirs, &cx)[1];
                }
            }
        }
        all
    }
    /// Thêm vào `gone` lá mà hiệu ứng "khi bị phá" đang thấy của `foe` kéo theo được:
    /// tính con mạnh nhất còn đánh được của phe đánh.
    fn avenge(&self, foe: Uid, spent: &[Uid], gone: &mut Gone) {
        let cx = self.s.quiet_cx(foe);
        for (k, e) in self.s.row(foe).fx.iter().enumerate() {
            let hears = matches!(&e.on, Some(On::Destroyed(w)) if w.this && w.why.is_empty());
            if !hears
                || !self.s.c(foe).up
                || !self.s.limit_ok(foe, k)
                || !self.s.conds(&e.cond, cx.seat, foe, false)
            {
                continue;
            }
            for o in ops(&e.run) {
                let Some(to) = sends(o) else { continue };
                for sel in o.sels() {
                    let now = self.without(gone);
                    let _cold = now.freeze();
                    let (cards, _) = Mind::new(&now, self.me).reach(sel, e, &cx);
                    let lost = cards
                        .into_iter()
                        .filter(|u| now.c(*u).ctrl != cx.seat && now.c(*u).zone == Zone::Monster)
                        .filter(|u| !spent.contains(u) && now.may_attack(*u))
                        .max_by_key(|u| (now.stats(*u).atk, now.c(*u).slot));
                    gone.extend(lost.map(|u| (u, to)));
                }
            }
        }
    }
    /// Đổi `u` lấy `x` là mở đường thắng: `x` là quái cuối cùng chắn đường, không con nào khác
    /// diệt nó mà giữ được mình, và những con còn lại vẫn đủ đánh thẳng kết thúc ván.
    fn opens(&self, u: Uid, x: Uid) -> bool {
        let own = self.s.c(u).ctrl;
        let kept = |g: &Give| {
            matches!(
                g,
                Give::Shield(By::Battle | By::Any) | Give::NoDestroy(By::Battle | By::Any)
            )
        };
        let rest = |s: &State| -> Vec<i32> {
            s.units(own)
                .filter(|v| *v != u && s.may_attack(*v))
                .map(|v| s.stats(v).atk)
                .collect()
        };
        if self.s.active != own
            || self.s.units(1 - own).count() != 1
            || self.s.has(x, kept)
            || rest(self.s).iter().any(|atk| *atk > self.s.stats(x).atk)
        {
            return false;
        }
        let mut gone = vec![(u, Zone::Grave), (x, Zone::Grave)];
        self.avenge(x, &[], &mut gone);
        let now = self.without(&gone);
        let _cold = now.freeze();
        rest(&now).iter().sum::<i32>() >= self.s.p[1 - own as usize].lp
    }
    /// Kết quả cho bên đánh khi quái `u` đánh vào `foe`, hoặc đánh thẳng.
    fn clash(&self, u: Uid, foe: Option<Uid>) -> i32 {
        let gain = self.blows(u, foe);
        let Some(x) = foe.filter(|x| self.s.c(*x).up) else {
            return gain;
        };
        // Hiệu ứng khi bị nhắm chạy trước lúc tính sát thương, khi bị diệt thì chạy sau.
        let lp = self.s.p[self.s.c(u).ctrl as usize].lp;
        let (c, v, atk) = (self.s.c(x), self.s.stats(x), self.s.stats(u).atk);
        let falls = if c.guard {
            atk > v.def
        } else {
            atk > 0 && atk >= v.atk
        };
        if self.recoil(x, falls && gain < WIN) >= lp {
            return -WIN;
        }
        gain
    }
    fn blows(&self, u: Uid, foe: Option<Uid>) -> i32 {
        let atk = self.s.stats(u).atk;
        let own = self.s.c(u).ctrl as usize;
        let lp = self.s.p[1 - own].lp;
        let Some(x) = foe else {
            return if atk >= lp { WIN } else { atk };
        };
        let c = self.s.c(x);
        if !c.up {
            // Phần lớn quái dễ gọi có thủ dưới 1.400, đánh hụt chỉ mất phần chênh.
            return match atk {
                1500.. => BLIND,
                1100.. => BLIND / 2,
                _ => -100,
            };
        }
        let v = self.s.stats(x);
        if c.guard {
            return match atk - v.def {
                n if n > 0 && self.s.has(u, |g| *g == Give::Pierce) => {
                    if n >= lp {
                        WIN
                    } else {
                        self.worth(x) + n / 2
                    }
                }
                n if n > 0 => self.worth(x),
                n => n - 1,
            };
        }
        match atk - v.atk {
            n if n >= lp => WIN,
            0 if atk > 0 && self.opens(u, x) => WAY,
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
            Op::ToHand(_) => {
                if cx.seat == self.me {
                    if let Some(points) = self.recover(u) {
                        return points;
                    }
                }
                if on_field(c.zone) {
                    sign * self.loss(u) * 2 / 3 + if own { 200 } else { 0 }
                } else {
                    500 + self.worth(u) / 4
                }
            }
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
            // Bằng nhau thì đặt lên con mạnh nhất đang đứng công: nó là con phải đánh nhau.
            Op::Equip(_) => 300 + if c.guard { 0 } else { self.s.stats(u).atk / 40 },
            Op::Give { give, until, .. } => {
                let brief = matches!(until, Some(Until::TurnEnd | Until::DamageEnd));
                let idle = brief && !self.battles(u, cx.seat);
                give.iter()
                    .filter(|g| {
                        let strike = matches!(g, Give::Atk(_) | Give::AtkIs(_) | Give::Pierce);
                        !(idle && strike)
                    })
                    .map(|g| self.gift(g, u, cx))
                    .sum()
            }
            _ => 0,
        }
    }
    fn gift(&self, g: &Give, u: Uid, cx: &Cx) -> i32 {
        let own = self.s.c(u).ctrl == cx.seat;
        let sign = if own { 1 } else { -1 };
        let num = |n: &Num| self.s.num(n, cx, false);
        let atk = || self.worth(u);
        sign * match g {
            Give::Atk(n) => {
                let n = num(n);
                n / 2 + n.signum() * self.s.stats(u).atk / 40
            }
            Give::Def(n) => num(n) / 5,
            Give::AtkIs(n) => (num(n) - atk()) / 2,
            Give::OriginalAtk(n) => (n - atk()) / 2,
            Give::OriginalTimes(_) => atk() / 2,
            Give::AtkHalved => -atk() / 3,
            Give::Negated | Give::NoAttack => -atk() / 2,
            Give::Level(_) | Give::Swapped | Give::DefIs(_) => 20,
            Give::Shield(by) | Give::NoDestroy(by) if self.falling(u, *by, cx.seat) => atk(),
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
                // Rút lá cuối chưa thua, nhưng Draw Phase sau thì thua: chỉ rút khi chính nước này thắng.
                match deck - a {
                    _ if a == 0 => -800 * b,
                    ..0 => -WIN,
                    0 => -5000,
                    _ => 800 * (a - b),
                }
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
                // LP càng ít thì phí càng đắt.
                n => -n * 2000 / lp(0),
            },
            Op::Detach(n) => -50 * i32::from(*n),
            Op::Token { n, .. } => 300 * i32::from(*n),
            Op::Fuse { of, with } => self.fusion(of, with, cx.seat),
            Op::RiteSummon { .. } => 1500,
            Op::Negate(What::Attack) => self.blow(cx.seat),
            Op::Negate(_) => self.stake(cx.seat),
            Op::Lock { who, .. } => match who {
                Side::Mine => -100,
                Side::Theirs => 300,
                Side::Both => 50,
            },
            Op::MoreSummon(_) if self.s.p[cx.seat as usize].boosted => 0,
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
    /// Con sẽ ra trừ đi hai nguyên liệu rẻ nhất. Của đối thủ thì chỉ đoán chung.
    fn fusion(&self, of: &Filter, with: &Filter, seat: Seat) -> i32 {
        if seat != self.me {
            return 1500;
        }
        let bosses = self.s.fusions(of, with, seat, &[]);
        let Some(boss) = bosses.iter().map(|u| self.worth(*u)).max() else {
            return 1500;
        };
        let mut paid: Vec<_> = self
            .s
            .all(with, seat, None)
            .into_iter()
            .filter(|u| self.s.row(*u).ty.class() == Class::Monster && !bosses.contains(u))
            .map(|u| self.loss(u))
            .collect();
        paid.sort_unstable();
        boss + 400 - paid.iter().take(2).sum::<i32>()
    }
    /// Mắt xích cuối của bên kia đang nhắm diệt `u`, hoặc `u` sắp ngã trong trận đang đánh.
    fn falling(&self, u: Uid, by: By, seat: Seat) -> bool {
        let struck = by != By::Battle
            && self.s.chain.last().is_some_and(|l| {
                let e = &self.s.r.rows[l.print as usize].fx[l.effect as usize];
                l.seat != seat
                    && !l.done
                    && l.targets[0].iter().any(|o| o.uid == u)
                    && ops(&e.run).any(|o| matches!(o, Op::Destroy(Sel::Target)))
            });
        let beaten = by != By::Effect
            && self.s.fight.as_ref().is_some_and(|f| {
                let (a, v) = (f.from.uid, f.to.map(|o| o.uid));
                let power = |x: Uid| {
                    let v = self.s.stats(x);
                    if self.s.c(x).guard {
                        v.def
                    } else {
                        v.atk
                    }
                };
                match v {
                    Some(v) if v == u => {
                        power(a) > power(v) || power(a) == power(v) && !self.s.c(v).guard
                    }
                    Some(v) if a == u => !self.s.c(v).guard && power(v) >= power(a),
                    _ => false,
                }
            });
        struck || beaten
    }
    /// Chặn đòn này thì bỏ lỡ đòn nặng hơn bao nhiêu của con khác còn đánh được trong lượt.
    fn spare(&self, u: Uid, k: usize) -> i32 {
        let stops = ops(&self.s.row(u).fx[k].run).any(|o| matches!(o, Op::Negate(What::Attack)));
        let Some(f) = self.s.fight.as_ref().filter(|_| stops) else {
            return 0;
        };
        let now = self.blow(self.me);
        if now >= WIN / 2 {
            return 0;
        }
        let foe = Mind::new(self.s, 1 - self.me);
        let next = self
            .s
            .units(1 - self.me)
            .filter(|x| *x != f.from.uid && self.s.may_attack(*x))
            .map(|x| foe.best_clash(x))
            .max();
        (next.unwrap_or(0) - now).max(0)
    }
    /// Hiệu ứng rút hoặc tìm lá mà mọi điều kiện thưởng đã đủ: dùng trước khi gọi thường.
    fn digs(&self, u: Uid, k: usize) -> bool {
        let e = &self.s.row(u).fx[k];
        let cx = self.s.quiet_cx(u);
        let finds = |f: &Filter| f.side != Side::Theirs && f.at.contains(&Zone::Deck);
        ops(&e.run).any(|o| match o {
            Op::Draw(d) => self.dose(d, Side::Mine, &cx)[0] > 0,
            Op::ToHand(Sel::Pick(p)) => finds(&p.of),
            Op::ToHand(Sel::All(f)) => finds(f),
            _ => false,
        }) && !ops(&e.run)
            .flat_map(Op::deep)
            .any(|o| matches!(o, Op::If { test, .. } if !self.s.conds(test, self.me, u, false)))
    }
    /// Những lá một lệnh sẽ chạm tới, lá có lợi nhất cho người dùng đứng trước.
    fn hits(&self, op: &Op, s: &Sel, e: &Effect, cx: &Cx) -> Vec<(i32, Uid)> {
        let (cards, n) = self.reach(s, e, cx);
        let mut v: Vec<_> = cards.iter().map(|u| (self.touch(op, *u, cx), *u)).collect();
        // Bằng điểm thì theo ô đang thấy, không theo mã của lá.
        v.sort_by_key(|(x, u)| {
            let c = self.s.c(*u);
            (-x, c.ctrl, c.zone as u8, c.slot)
        });
        v.truncate(n.unwrap_or(v.len()));
        v
    }
    fn spread(&self, op: &Op, s: &Sel, e: &Effect, cx: &Cx) -> i32 {
        self.hits(op, s, e, cx).iter().map(|(x, _)| x).sum()
    }
    fn run(&self, v: &[Item], e: &Effect, cx: &Cx) -> i32 {
        self.sum(&mut ops(v), &mut vec![], e, cx)
    }
    /// Cộng điểm từng bước, dừng ở bước đầu tiên làm ván kết thúc như lõi (WIN-1).
    /// Điều kiện đứng sau đọc bàn khi những lá trong `gone` đã rời chỗ.
    fn sum(&self, v: &mut dyn Iterator<Item = &Op>, gone: &mut Gone, e: &Effect, cx: &Cx) -> i32 {
        let mut all = 0;
        let asks = ops(&e.run)
            .flat_map(Op::deep)
            .any(|o| matches!(o, Op::If { .. }));
        for o in v {
            let n = if matches!(o, Op::If { .. }) && !gone.is_empty() {
                let s = self.without(gone);
                let _cold = s.freeze();
                Mind::new(&s, self.me).op(o, e, cx)
            } else {
                self.op(o, e, cx)
            };
            if n.abs() >= WIN {
                return n;
            }
            all += n;
            if let Some(to) = sends(o).filter(|_| asks) {
                for s in o.sels() {
                    gone.extend(self.hits(o, s, e, cx).iter().map(|(_, u)| (*u, to)));
                }
            }
        }
        all
    }
    /// Bàn này sau khi các lá đó đã rời chỗ, chỉ để đọc điều kiện.
    fn without(&self, gone: &Gone) -> State {
        let mut s = self.s.clone();
        for &(u, to) in gone {
            let c = *s.c(u);
            if c.zone == to {
                continue;
            }
            let p = &mut s.p[c.ctrl as usize];
            for list in [&mut p.hand, &mut p.grave, &mut p.out, &mut p.deck] {
                list.retain(|x| *x != u);
            }
            let p = &mut s.p[c.owner as usize];
            match to {
                Zone::Grave => p.grave.push(u),
                Zone::Out => p.out.push(u),
                Zone::Hand => p.hand.push(u),
                _ => p.deck.push(u),
            }
            let c = s.m(u);
            (c.zone, c.ctrl) = (to, c.owner);
            c.up = matches!(to, Zone::Grave | Zone::Out);
        }
        s
    }
    /// Đòn đang đánh vào `seat` đau tới đâu.
    fn blow(&self, seat: Seat) -> i32 {
        let Some(f) = &self.s.fight else { return 0 };
        if self.s.c(f.from.uid).ctrl == seat {
            return 0;
        }
        let foe = Mind::new(self.s, 1 - seat);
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
        // Lá đã trả làm phí cũng không còn trên sân khi hiệu ứng xét điều kiện.
        let mut gone = vec![];
        let cost = self.sum(&mut e.cost.iter(), &mut gone, e, &cx);
        if cost <= -WIN {
            return cost;
        }
        let ty = self.s.row(u).ty;
        let own = match (e.kind, ty) {
            _ if self.s.flips(u, e) => 300,
            (Kind::Activate, Type::Continuous | Type::Field | Type::Equip | Type::Lasting) => 300,
            (Kind::Activate, _) => -200,
            _ => 0,
        };
        self.sum(&mut ops(&e.run), &mut gone, e, &cx) + cost + own
    }

    // ---- điểm của một lựa chọn ----
    fn score(&self, p: &Prompt, o: &Opt) -> i32 {
        match p.ask {
            Ask::Act => {
                // Tự gọi được mà không mất phí thì để dành lượt gọi thường cho lá khác.
                let free = |u: Uid| {
                    let own = self.s.row(u).own_way.as_ref();
                    own.is_some_and(|w| w.cost.is_empty())
                        && p.opts
                            .iter()
                            .any(|x| x.act == Act::OwnWay && x.card == Some(u))
                };
                if matches!(o.act, Act::Summon | Act::Set) && o.card.is_some_and(free) {
                    return 0;
                }
                self.idle(o) + self.summon_bias(p, o)
            }
            Ask::Respond | Ask::Trigger | Ask::Order => match o.card {
                Some(u) => {
                    // Chặng này chỉ có một ngưỡng chung; giữ hay dùng theo từng lá làm ở bước 22.
                    // Phải hơn hẳn mới dùng, bằng điểm thì giữ.
                    let k = o.n as usize;
                    let bar = if p.ask == Ask::Respond {
                        251 + self.spare(u, k)
                    } else {
                        0
                    };
                    self.effect(self.me, u, k) - bar
                }
                None => 0,
            },
            Ask::Victim | Ask::Replay => match (o.act, p.source) {
                (Act::Pass, _) | (_, None) => 0,
                // Đánh tiếp thì bên thủ chọn con chịu đòn, nên tính con xấu nhất cho mình.
                (Act::Done, Some(u)) => {
                    let (aims, ..) = self.s.aims(u);
                    let all = aims.iter().map(|x| self.clash(u, Some(x.uid)));
                    all.min().unwrap_or(0)
                }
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
                // Nếu nguồn còn kín trong bộ, chỉ số của mặt giả không
                // cho biết nên chọn thế nào. Dùng mặc định như khi thiếu nguồn.
                let row = p.source.filter(|&u| self.known(u)).map(|u| self.s.row(u));
                let weak = row.is_some_and(|r| {
                    let fights = self.battle_left(self.me);
                    let threat = self.threat() > r.atk;
                    threat && (r.def > r.atk || !fights || !self.beats(r.atk))
                        || r.def > r.atk && !fights
                });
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
        let stands = || {
            let atk = self.s.stats(u).atk;
            atk >= self.threat().max(1) || self.best_clash(u) > 0
        };
        match o.act {
            Act::Activate => {
                let k = o.n as usize;
                let again = row.ty == Type::Field
                    && c.zone == Zone::Hand
                    && self.s.field(self.me).any(|x| {
                        let y = self.s.c(x);
                        y.zone == Zone::Ground && y.up && y.print == c.print
                    });
                match self.effect(self.me, u, k) - 50 {
                    // Lá vừa rút, vừa tìm có thể là lá nên gọi thường.
                    n if n > 1 && self.s.p[self.me as usize].normal > 0 && self.digs(u, k) => {
                        n + 3000
                    }
                    // Đè Phép Sân của mình bằng lá y hệt thì chỉ mất bài.
                    n if again => n.min(0),
                    n => n,
                }
            }
            Act::Attack => self.best_clash(u),
            Act::Summon | Act::OwnWay => {
                let need = match (o.act, row.level) {
                    (Act::OwnWay, _) | (_, 1..=4) => 0,
                    (_, 5..=6) => 1,
                    _ => 2,
                };
                let safe = if row.atk >= self.threat() {
                    row.atk
                } else {
                    row.atk / 2
                };
                let arrive = self.arrival(u);
                // Một mình đứng công trước con mạnh hơn mà không làm được gì ngay thì mất cả quái
                // lẫn LP. Có quái ngửa khác thì con này còn là nguyên liệu.
                let lone = || {
                    let pierces = |o: &Op| matches!(o, Op::Give { give, .. } if give.iter().all(|g| *g == Give::Pierce));
                    let helps = |e: &Effect| match e.kind {
                        Kind::Ignition => true,
                        // Đâm xuyên không giúp gì khi đứng chịu đòn.
                        Kind::Static => !ops(&e.run).all(pierces),
                        _ => false,
                    };
                    !self.s.units(self.me).any(|x| self.s.c(x).up)
                        && !row.fx.iter().any(helps)
                        && !self.beats(row.atk)
                };
                let trap = row.atk < 500 && row.fx.iter().any(|e| e.from.contains(&Zone::Hand));
                if o.act == Act::Summon
                    && (trap || arrive == 0 && row.atk < self.threat() && lone())
                {
                    return 0;
                }
                200 + safe + arrive - self.cheapest(need, &Filter::default())
            }
            Act::Set if row.ty.class() == Class::Monster => {
                // Bẫy tay úp xuống sân thì không chặn được gì nữa.
                if row.atk < 500 && row.fx.iter().any(|e| e.from.contains(&Zone::Hand)) {
                    return 0;
                }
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
                // Dàn quái đang bị đè thì giữ lại cũng mất: gộp thành con vượt được là lời.
                let stuck = self.threat() > 0
                    && row.atk > self.threat()
                    && !self
                        .s
                        .units(self.me)
                        .any(|x| self.s.may_attack(x) && self.best_clash(x) > 0);
                self.worth(u) + 400 + self.arrival(u) - if stuck { paid / 2 } else { paid }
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
        if n == 0 {
            return 0;
        }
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
