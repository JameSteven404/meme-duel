//! Đánh nhau: tuyên bố, chọn lại mục tiêu, năm nhịp của Damage Step.
use super::data::*;
use super::state::*;

/// Đánh được ai: mục tiêu hợp lệ, có được đánh trực tiếp không, và bên thủ có phải chọn hộ không.
type Aims = (Vec<Obj>, bool, bool);

impl State {
    pub(super) fn aims(&self, u: Uid) -> Aims {
        let mut foes: Vec<Uid> = self.units(1 - self.c(u).ctrl).collect();
        self.line_up(&mut foes);
        let lures: Vec<Uid> = foes
            .iter()
            .copied()
            .filter(|f| self.has(*f, |g| *g == Give::Lure))
            .collect();
        let open = |f: &Uid| !self.has(*f, |g| *g == Give::Hidden);
        // Quái "phải bị đánh" thắng mọi lệnh cấm chọn (BAT-15).
        let aims: Vec<Uid> = if lures.is_empty() {
            foes.iter().copied().filter(open).collect()
        } else {
            lures.clone()
        };
        let direct = lures.is_empty() && (aims.is_empty() || self.has(u, |g| *g == Give::Direct));
        let objs = |v: Vec<Uid>| v.into_iter().map(|f| self.obj(f)).collect();
        (objs(aims), direct, lures.len() > 1)
    }
    pub(super) fn may_attack(&self, u: Uid) -> bool {
        let c = self.c(u);
        // shortcut: quái đánh nhiều lần được chọn tự do giữa đánh quái và đánh thẳng; có lá cần thì mới chặn theo BAT-14.
        c.up && !c.guard
            && c.attacks < self.swings(u)
            && !self.has(u, |g| *g == Give::NoAttack)
            && !self.barred(c.ctrl, |n| *n == No::Attack)
            && {
                let (aims, direct, _) = self.aims(u);
                direct || !aims.is_empty()
            }
    }
    pub(super) fn declare(&mut self, u: Uid) -> Go {
        let to = self
            .aim(u, false)?
            .expect("đánh lần đầu thì không thôi được");
        self.m(u).attacks += 1;
        let from = self.obj(u);
        self.tell(Some(from), None, to, Some(self.active), Fact::Attack(to));
        self.aimed(from, to);
        Ok(())
    }
    fn aimed(&mut self, from: Obj, to: Option<Obj>) {
        if to.is_some() {
            self.tell(to, None, Some(from), Some(self.active), Fact::Aimed);
        }
    }
    /// `None` là thôi đánh, `Some(None)` là đánh trực tiếp.
    fn aim(&mut self, u: Uid, again: bool) -> Go<Option<Option<Obj>>> {
        let (aims, direct, forced) = self.aims(u);
        let foes = self.foes(u);
        let mut opts: Vec<Opt> = aims.iter().map(|o| Opt::card(Act::Card, o.uid)).collect();
        let lures = opts.clone();
        if direct {
            opts.push(Opt::plain(Act::Attack));
        }
        if again && forced {
            opts = vec![Opt::plain(Act::Done)];
        }
        if again {
            opts.push(Opt::plain(Act::Pass));
        }
        // Nhiều quái "phải đánh lá này" thì bên thủ chọn con bị đánh (BAT-15). Chọn lại thì người đánh nói đánh tiếp hay thôi trước.
        let mut o = Opt::plain(Act::Done);
        if again || !forced {
            let ask = if again { Ask::Replay } else { Ask::Victim };
            o = self.ask_one(self.active, ask, Some(u), opts)?;
        }
        if o.act == Act::Pass {
            self.fight = None;
            self.settle();
            return Ok(None);
        }
        if forced {
            o = self.ask_one(1 - self.active, Ask::Victim, Some(u), lures)?;
        }
        let to = o.card.map(|t| self.obj(t));
        self.fight = Some(Fight {
            from: self.obj(u),
            to,
            foes,
            moved: false,
            over: false,
            calculated: false,
        });
        Ok(Some(to))
    }
    fn foes(&self, u: Uid) -> Vec<Obj> {
        let all = self.units(1 - self.c(u).ctrl);
        all.map(|f| self.obj(f)).collect()
    }
    /// Quái bên thủ đã đổi thì vẫn phải chọn lại, dù ngay sau đó sân trở về như cũ (BAT-7).
    pub(super) fn stir(&mut self) {
        let Some(f) = &self.fight else { return };
        if self.stage == Stage::BattleStep && self.foes(f.from.uid) != f.foes {
            self.fight.as_mut().expect("đang đánh").moved = true;
        }
    }
    /// BAT-7: bên thủ thêm, bớt quái, hoặc không được đánh trực tiếp nữa, thì người đánh chọn lại.
    /// Chỉ đổi luật chọn mục tiêu thì đòn đánh vẫn tiếp tục.
    pub(super) fn aims_anew(&self) -> bool {
        self.stage == Stage::BattleStep
            && self.fight.as_ref().is_some_and(|f| {
                let u = f.from.uid;
                f.moved || self.foes(u) != f.foes || f.to.is_none() && !self.aims(u).1
            })
    }
    /// Không phải tuyên bố mới (BAT-10).
    pub(super) fn replay(&mut self) -> Go<bool> {
        let Some(f) = self.fight.clone() else {
            return Ok(false);
        };
        if !self.aims_anew() {
            return Ok(false);
        }
        self.split();
        if let Some(to) = self.aim(f.from.uid, true)? {
            self.aimed(f.from, to);
        }
        Ok(true)
    }

    // ---- Damage Step ----
    /// Không tính sát thương được nữa (DMG-12). Chỉ mất quyền đánh trực tiếp thì đòn vẫn tiếp tục;
    /// đã vào Damage Step thì bị cấm đánh cũng vậy.
    pub(super) fn broken(&self) -> bool {
        self.fight.as_ref().is_none_or(|f| {
            let a = self.c(f.from.uid);
            f.over
                || !self.here(f.from)
                || a.guard
                || !a.up
                || f.to
                    .is_some_and(|t| !self.here(t) || self.c(t.uid).ctrl == a.ctrl)
        })
    }
    /// Quái đang có một đòn còn đi tiếp được và chưa tính sát thương.
    pub(super) fn charging(&self) -> Option<Obj> {
        let f = self.fight.as_ref().filter(|f| !f.calculated)?;
        let ended = if self.stage == Stage::BattleStep {
            // DMG-12
            f.over || !self.here(f.from) || self.has(f.from.uid, |g| *g == Give::NoAttack)
        } else {
            self.broken()
        };
        (!ended).then_some(f.from)
    }
    /// Sự kiện của nhịp hiện tại cho hai quái đang đánh nhau.
    pub(super) fn beat_events(&self) -> Vec<Event> {
        let at = match self.stage {
            Stage::DmgStart => FightAt::Start,
            Stage::DmgBefore => FightAt::Before,
            Stage::DmgCalc => FightAt::Calc,
            Stage::DmgAfter => FightAt::After,
            Stage::DmgEnd => FightAt::End,
            _ => return vec![],
        };
        let Some(f) = &self.fight else { return vec![] };
        // DMG-13, DB 9205. DmgEnd vẫn dọn bàn sau đòn bị ngắt.
        // Chỉ báo các quái đã giao tranh nếu đòn đi qua tính sát thương.
        if at == FightAt::End && !f.calculated {
            return vec![];
        }
        let one = |card: Obj, partner: Option<Obj>| {
            let was = Some(self.look(card.uid, true));
            Event {
                batch: self.batch,
                card: Some(card),
                was,
                partner,
                by: None,
                fact: Fact::Fight(at),
            }
        };
        let mut out = vec![one(f.from, f.to)];
        out.extend(f.to.map(|t| one(t, Some(f.from))));
        out.retain(|e| e.card.is_some_and(|o| self.here(o)));
        out
    }
    pub(super) fn enter_damage(&mut self) -> Go {
        let to = self
            .fight
            .as_ref()
            .and_then(|f| f.to)
            .filter(|t| self.here(*t));
        match self.stage {
            // Lật quái bị đánh. Trigger "khi bị lật" đợi tới sau khi tính sát thương (DMG-8).
            Stage::DmgBefore => {
                if let Some(t) = to.filter(|t| !self.c(t.uid).up) {
                    self.m(t.uid).up = true;
                    self.settle();
                    self.emit(Some(t), Fact::Flipped);
                }
            }
            Stage::DmgAfter => self.calc()?,
            Stage::DmgEnd => self.bury(),
            _ => {}
        }
        let all = self.beat_events();
        for ev in &all {
            self.note(ev.clone());
        }
        self.raw.extend(all);
        Ok(())
    }
    fn mark(&mut self, u: Uid) {
        if !self.spared(u, By::Battle) {
            self.m(u).marked = Some(self.look(u, true));
        }
    }
    fn calc(&mut self) -> Go {
        let Some(f) = self.fight.as_mut() else {
            return Ok(());
        };
        f.calculated = true;
        let (attacker, defender) = (f.from, f.to);
        let (tp, a) = (self.c(attacker.uid).ctrl, attacker.uid);
        let atk = self.stats(a).atk;
        let mut lp = [0; 2];
        if let Some(t) = defender {
            let v = t.uid;
            let (guard, foe) = (self.c(v).guard, self.stats(v));
            let gap = atk - if guard { foe.def } else { foe.atk };
            if gap > 0 {
                if !guard || self.has(a, |g| *g == Give::Pierce) {
                    lp[1 - tp as usize] = -gap;
                }
                self.mark(v);
            } else if gap < 0 {
                lp[tp as usize] = gap;
                if !guard {
                    self.mark(a);
                }
            } else if !guard && atk > 0 {
                // Hai bên bằng nhau và có công thì cùng chết; 0 công không phá được gì (BAT-24).
                // Xét cả hai trước khi đánh dấu con nào: quái đã đánh dấu thì hiệu ứng duy trì của nó tắt.
                let dead: Vec<Seen> = [a, v]
                    .into_iter()
                    .filter(|u| !self.spared(*u, By::Battle))
                    .collect::<Vec<_>>()
                    .into_iter()
                    .map(|u| self.look(u, true))
                    .collect();
                for s in dead {
                    self.m(s.obj.uid).marked = Some(s);
                }
            }
        } else {
            lp[1 - tp as usize] = -atk;
        }
        let from = if lp[tp as usize] < 0 {
            defender
        } else {
            Some(attacker)
        };
        self.lp(lp, Why::ByBattle, from)
    }
    /// Quái thua trận rời sân ở nhịp cuối.
    pub(super) fn bury(&mut self) {
        let dead: Vec<Uid> = self
            .everyone()
            .filter(|u| self.c(*u).marked.is_some())
            .collect();
        let Some(f) = self.fight.clone() else { return };
        let foe_of = |u: Uid| if u == f.from.uid { f.to } else { Some(f.from) };
        // Ghi hết trước khi dời lá nào, vì quái mượn rời sân là về tay chủ.
        let blow = |u: Uid| (u, foe_of(u), foe_of(u).map(|o| self.c(o.uid).ctrl));
        let dead: Vec<_> = dead.into_iter().map(blow).collect();
        let seen = self.shot(dead.iter().map(|d| d.0));
        // Cùng chết: lá khác vẫn thấy mỗi con phá một con, còn chính chúng đã rời sân nên không kích được (BAT-20).
        let tie = dead.len() > 1;
        if tie {
            for (u, foe, by) in &dead {
                self.tell(*foe, None, Some(self.obj(*u)), *by, Fact::Beat);
            }
        }
        for ((u, foe, by), was) in dead.into_iter().zip(seen) {
            let old = self.obj(u);
            self.mv_as(was, Zone::Grave, 0, Why::ByBattle, by);
            if let Some(o) = foe.filter(|o| !tie && self.here(*o)) {
                self.tell(Some(o), None, Some(old), by, Fact::Beat);
            }
        }
    }
}
