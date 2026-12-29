//! Máy cửa sổ (bảng Fast Effect Timing), các chặng của một lượt, và việc làm lúc không ai đang làm gì.
use super::data::*;
use super::state::*;

const HAND: usize = 6;

impl State {
    /// Đúng một chuyển động của máy trạng thái.
    pub fn step(&mut self) -> Go {
        self.at = 0;
        self.log.clear();
        // Bản cũ của lá đã rời chỗ chỉ cần tới khi không còn gì nhắc tới nó.
        if self.win == Win::Open && self.due.is_empty() {
            self.ghosts.clear();
        }
        let (tp, ntp) = (self.active, 1 - self.active);
        match self.win {
            Win::Enter => self.enter()?,
            Win::Open => self.idle()?,
            Win::Check => self.check()?,
            Win::Order(group) => self.order(group)?,
            Win::Fast(seat) => {
                if self.respond(seat)? {
                    self.win = Win::Chain {
                        seat: 1 - seat,
                        passes: 0,
                    };
                } else if seat == tp {
                    self.win = Win::Fast(ntp);
                } else if self.stage.damage() {
                    self.leave();
                } else {
                    self.win = Win::Open;
                }
            }
            Win::Negation(seat) => {
                if self.respond(seat)? {
                    self.win = Win::Chain {
                        seat: 1 - seat,
                        passes: 0,
                    };
                } else if seat == tp {
                    self.win = Win::Negation(ntp);
                } else {
                    self.land();
                }
            }
            Win::Closing => {
                self.win = if self.respond(ntp)? {
                    Win::Chain {
                        seat: tp,
                        passes: 0,
                    }
                } else {
                    Win::Forced
                }
            }
            Win::Forced => self.forced()?,
            Win::Chain { seat, passes } => {
                self.win = if self.respond(seat)? {
                    Win::Chain {
                        seat: 1 - seat,
                        passes: 0,
                    }
                } else if passes == 0 {
                    Win::Chain {
                        seat: 1 - seat,
                        passes: 1,
                    }
                } else {
                    Win::Resolve
                }
            }
            Win::Resolve => self.resolve()?,
        }
        Ok(())
    }

    // ---- lúc trống ----
    fn idle(&mut self) -> Go {
        self.fresh.clear();
        self.pending.clear();
        let tp = self.active;
        // Đòn bị chặn thì không tới lúc kết thúc: hết đòn là hết hạn.
        let short = |u: &Until| *u == Until::DamageEnd;
        if self.fight.is_none()
            && (self.mods.iter().any(|m| short(&m.until))
                || self.bars.iter().any(|b| short(&b.until))
                || self.loans.iter().any(|l| short(&l.until)))
        {
            self.expire(Until::DamageEnd);
            self.win = Win::Check;
            return Ok(());
        }
        if self.stage == Stage::BattleStep && self.replay()? {
            self.win = Win::Check;
            return Ok(());
        }
        let opts = self.open_options();
        // Ở chặng chính thì lá nào trên tay cũng có thể là việc để làm, ở chặng khác chỉ có phép nhanh và bẫy.
        // Hết tay mà còn bộ phụ thì cũng vậy: tự bỏ qua là nói bộ phụ không gọi được gì (FET-13).
        let me = &self.p[tp as usize];
        let main = matches!(self.stage, Stage::Main1 | Stage::Main2)
            && !(me.hand.is_empty() && me.extra.is_empty());
        let bait = self.decoy && (main || self.might(tp));
        let p = Prompt {
            seat: tp,
            ask: Ask::Act,
            source: None,
            picked: 0,
            min: 1,
            max: 1,
            opts,
        };
        let o = self.ask_or(p, bait)?;
        match o.act {
            Act::Go(to) => (self.want, self.win) = (to, Win::Closing),
            Act::Activate => {
                self.activate(tp, o)?;
                self.win = Win::Chain {
                    seat: 1 - tp,
                    passes: 0,
                };
            }
            _ => {
                self.split();
                self.win = Win::Check;
                self.action(o)?;
            }
        }
        Ok(())
    }
    fn open_options(&self) -> Vec<Opt> {
        let _cold = self.freeze();
        let tp = self.active;
        let mut out = self.activations(tp);
        match self.stage {
            Stage::Main1 | Stage::Main2 => {
                self.summon_options(&mut out);
                let room = !self.gaps(tp, Zone::Support).is_empty();
                for &u in &self.p[tp as usize].hand {
                    let ty = self.row(u).ty;
                    if ty.class() != Class::Monster && (room || ty == Type::Field) {
                        out.push(Opt::card(Act::Set, u));
                    }
                }
                for u in self.units(tp) {
                    let c = self.c(u);
                    if !c.turned
                        && c.placed < self.turn
                        && (self.stage == Stage::Main1 || c.attacks == 0)
                        && self.row(u).ty != Type::Link
                    {
                        out.push(Opt::card(if c.up { Act::Turn } else { Act::Flip }, u));
                    }
                }
                if self.stage == Stage::Main1
                    && self.turn > 1
                    && !self.barred(tp, |n| *n == No::EnterBattle)
                {
                    out.push(Opt::plain(Act::Go(Stage::BattleStart)));
                }
                out.push(Opt::plain(Act::Go(Stage::End)));
            }
            Stage::BattleStep if self.fight.is_none() => {
                out.extend(
                    self.units(tp)
                        .filter(|u| self.may_attack(*u))
                        .map(|u| Opt::card(Act::Attack, u)),
                );
                out.push(Opt::plain(Act::Go(Stage::BattleEnd)));
            }
            _ => out.push(Opt::plain(Act::Go(self.after()))),
        }
        out
    }
    fn action(&mut self, o: Opt) -> Go {
        let (tp, u) = (self.active, o.card.expect("lá"));
        match o.act {
            Act::Set if self.row(u).ty.class() != Class::Monster => {
                self.lay(tp, u)?;
                self.m(u).up = false;
                self.renote(u);
                self.emit(Some(self.obj(u)), Fact::SetDown);
            }
            Act::Turn => {
                let c = self.m(u);
                (c.guard, c.turned) = (!c.guard, true);
                self.emit(Some(self.obj(u)), Fact::Turned);
            }
            Act::Attack => self.declare(u)?,
            _ => self.procedure(o.act, u)?,
        }
        Ok(())
    }

    // ---- chặng ----
    /// Chặng kế tiếp khi cả hai đã bỏ qua.
    fn after(&self) -> Stage {
        use Stage::*;
        match self.stage {
            Draw => Standby,
            Standby => Main1,
            Main1 if self.want == BattleStart => BattleStart,
            Main1 | Main2 => End,
            BattleStart => BattleStep,
            BattleStep if self.fight.is_some() => DmgStart,
            BattleStep => BattleEnd,
            DmgStart | DmgBefore | DmgCalc if self.broken() => DmgEnd,
            DmgStart => DmgBefore,
            DmgBefore => DmgCalc,
            DmgCalc => DmgAfter,
            DmgAfter => DmgEnd,
            DmgEnd => BattleStep,
            BattleEnd => Main2,
            End => HandLimit,
            HandLimit => TurnEnd,
            TurnEnd => Draw,
        }
    }
    pub(super) fn leave(&mut self) {
        if self.stage == Stage::DmgEnd {
            self.fight = None;
            self.expire(Until::DamageEnd);
        }
        // Trigger trên tay mà chủ nó bỏ qua thì mất, không sang chặng sau (TRG-10).
        let old = self.offered;
        self.pending.retain(|p| p.batch > old);
        let to = self.after();
        if to.phase() != self.stage.phase() || self.stage == Stage::TurnEnd {
            self.phased.clear();
        }
        (self.stage, self.win) = (to, Win::Enter);
        self.enters(to);
    }
    /// Chỉ để người xem biết: vào chặng không kích trigger nào (TURN-6).
    pub(super) fn enters(&mut self, to: Stage) {
        self.note(Event {
            batch: self.batch,
            card: None,
            was: None,
            partner: None,
            by: None,
            fact: Fact::Enter(to),
        });
    }
    /// Việc cố định khi vào chặng.
    fn enter(&mut self) -> Go {
        self.split();
        self.win = Win::Check;
        match self.stage {
            // Lượt đầu không rút (TURN-3), nhưng tay vừa chia đã có thể là tay thắng (WIN-8).
            Stage::Draw if self.turn == 1 => {
                self.check_win()?;
                self.win = Win::Open;
            }
            Stage::Draw => {
                let mut n = [0; 2];
                n[self.active as usize] = 1;
                // Lượt rút đầu lượt là việc theo luật, không phải hiệu ứng (TURN-2).
                self.draw(n, Why::Rule)?;
            }
            Stage::DmgStart
            | Stage::DmgBefore
            | Stage::DmgCalc
            | Stage::DmgAfter
            | Stage::DmgEnd => self.enter_damage()?,
            Stage::HandLimit => self.trim()?,
            Stage::TurnEnd => {
                // Lần bỏ bài thứ hai không kích gì (TURN-13).
                self.trim()?;
                self.raw.clear();
                self.new.clear();
                self.pending.clear();
                self.expire(Until::TurnEnd);
                self.pass_turn();
            }
            _ if self.new.is_empty() && self.pending.is_empty() => self.win = Win::Open,
            _ => {}
        }
        Ok(())
    }
    fn trim(&mut self) -> Go {
        let tp = self.active;
        while self.p[tp as usize].hand.len() > HAND {
            let opts = self.p[tp as usize]
                .hand
                .iter()
                .map(|u| Opt::card(Act::Card, *u))
                .collect();
            let over = (self.p[tp as usize].hand.len() - HAND) as u8;
            let o = self.ask(Prompt {
                seat: tp,
                ask: Ask::Discard,
                source: None,
                picked: 0,
                min: over,
                max: over,
                opts,
            })?;
            self.mv(o.card.expect("lá"), Zone::Grave, 0, Why::Rule);
        }
        Ok(())
    }
    fn pass_turn(&mut self) {
        self.active = 1 - self.active;
        self.turn += 1;
        self.spent.retain(|s| matches!(s.limit, Limit::Duel(_)));
        for c in &mut self.cards {
            (c.attacks, c.turned, c.used) = (0, false, 0);
        }
        for p in &mut self.p {
            (p.normal, p.boosted) = (1, false);
            p.called.clear();
        }
        self.phased.clear();
        self.saved.clear();
        (self.stage, self.win) = (Stage::Draw, Win::Enter);
        self.enters(Stage::Draw);
    }
    /// Cả hai đã bỏ qua mà chặng còn việc bắt buộc: người đang lượt làm của mình trước (TURN-6).
    fn forced(&mut self) -> Go {
        let phase = self.stage.phase();
        for seat in [self.active, 1 - self.active] {
            // Việc hẹn giờ không tạo chuỗi.
            if let Some(i) = self
                .due
                .iter()
                .position(|d| d.at == phase && d.cx.seat == seat)
            {
                let Due { run, mut cx, .. } = self.due.remove(i);
                self.split();
                self.actor = Some(seat);
                self.items(&mut cx, run)?;
                self.actor = None;
                self.win = Win::Check;
                return Ok(());
            }
            let mut opts = self.activations(seat);
            opts.retain(|o| {
                let e = &self.row(o.card.expect("lá")).fx[o.n as usize];
                e.must && matches!(e.on, Some(On::Phase(..)))
            });
            if !opts.is_empty() {
                let o = self.ask_one(seat, Ask::Order, None, opts)?;
                self.activate(seat, o)?;
                self.win = Win::Chain {
                    seat: 1 - seat,
                    passes: 0,
                };
                return Ok(());
            }
        }
        if self.stage == Stage::End && self.expire(Until::EndPhase) {
            self.win = Win::Check;
            return Ok(());
        }
        self.leave();
        Ok(())
    }
    /// Hết hạn. Trả về có gì vừa đổi trên sân không.
    fn expire(&mut self, now: Until) -> bool {
        let turn = self.turn;
        let done = |until: Until, from: u16| {
            until == now
                || now == Until::TurnEnd
                    && (until == Until::EndPhase
                        || matches!(until, Until::NextTurnEnd | Until::TheirTurnEnd) && from < turn)
        };
        let before = (self.mods.len(), self.bars.len(), self.loans.len());
        self.mods.retain(|m| !done(m.until, m.turn));
        self.bars.retain(|b| !done(b.until, b.turn));
        // Lá bị mượn qua mượn lại: khoản mượn cũ hết thì khoản mới hơn nhận luôn chỗ phải trả.
        let mut home: Vec<Loan> = vec![];
        for mut l in std::mem::take(&mut self.loans) {
            let old = home.iter().position(|h| h.card == l.card);
            if done(l.until, l.turn) {
                if old.is_none() {
                    home.push(l);
                }
            } else {
                if let Some(i) = old {
                    l.back = home.remove(i).back;
                }
                self.loans.push(l);
            }
        }
        let changed = before != (self.mods.len(), self.bars.len(), self.loans.len());
        if !home.is_empty() {
            self.split();
        }
        for l in home.into_iter().rev() {
            if !self.here(l.card) || self.c(l.card.uid).ctrl == l.back {
                continue;
            }
            // Trả về ô chính; hết chỗ thì bị phá (CTRL-1, CTRL-2).
            match self.gaps(l.back, Zone::Monster).first() {
                Some(&slot) => self.hand_over(l.card.uid, l.back, slot),
                None => self.mv_by(l.card.uid, Zone::Grave, 0, Why::ByRule, None),
            }
        }
        self.settle();
        changed
    }
}
