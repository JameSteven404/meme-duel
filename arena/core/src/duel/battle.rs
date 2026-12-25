//! Đánh nhau: tuyên bố, chọn lại mục tiêu, năm nhịp của Damage Step.
use super::data::*;
use super::state::*;

/// Đánh được ai: mọi quái đối thủ, mục tiêu hợp lệ, có được đánh trực tiếp không.
type Aims = (Vec<Obj>, Vec<Obj>, bool);

impl State {
    pub(super) fn aims(&self, u: Uid) -> Aims {
        let foes: Vec<Uid> = self.units(1 - self.c(u).ctrl).collect();
        let lures: Vec<Uid> = foes
            .iter()
            .copied()
            .filter(|f| self.has(*f, |g| *g == Give::Lure))
            .collect();
        let open = |f: &Uid| !self.has(*f, |g| *g == Give::Hidden);
        // Quái "phải bị đánh" thắng mọi lệnh cấm chọn (BAT-15).
        // shortcut: có nhiều quái như vậy thì người đánh tự chọn; muốn đúng hẳn thì để bên thủ chọn.
        let aims: Vec<Uid> = if lures.is_empty() {
            foes.iter().copied().filter(open).collect()
        } else {
            lures.clone()
        };
        let direct = lures.is_empty() && (aims.is_empty() || self.has(u, |g| *g == Give::Direct));
        let objs = |v: Vec<Uid>| v.into_iter().map(|f| self.obj(f)).collect();
        (objs(foes), objs(aims), direct)
    }
    pub(super) fn may_attack(&self, u: Uid) -> bool {
        let c = self.c(u);
        // shortcut: quái đánh nhiều lần được chọn tự do giữa đánh quái và đánh thẳng; có lá cần thì mới chặn theo BAT-14.
        c.up && !c.guard
            && c.attacks < self.swings(u)
            && !self.has(u, |g| *g == Give::NoAttack)
            && !self.barred(c.ctrl, |n| *n == No::Attack)
            && {
                let (_, aims, direct) = self.aims(u);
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
        let (foes, aims, direct) = self.aims(u);
        let mut opts: Vec<Opt> = aims.iter().map(|o| Opt::card(Act::Card, o.uid)).collect();
        if direct {
            opts.push(Opt::plain(Act::Attack));
        }
        if again {
            opts.push(Opt::plain(Act::Pass));
        }
        let o = self.ask_one(
            self.active,
            if again { Ask::Replay } else { Ask::Victim },
            Some(u),
            opts,
        )?;
        if o.act == Act::Pass {
            self.fight = None;
            return Ok(None);
        }
        let to = o.card.map(|t| self.obj(t));
        self.fight = Some(Fight {
            from: self.obj(u),
            to,
            foes,
            aims,
            direct,
            over: false,
        });
        Ok(Some(to))
    }
    /// BAT-7: bên thủ đổi quái hoặc đổi mục tiêu hợp lệ thì người đánh chọn lại. Không phải tuyên bố mới (BAT-10).
    pub(super) fn replay(&mut self) -> Go<bool> {
        let Some(f) = self.fight.clone() else {
            return Ok(false);
        };
        if self.aims(f.from.uid) == (f.foes, f.aims, f.direct) {
            return Ok(false);
        }
        self.split();
        if let Some(to) = self.aim(f.from.uid, true)? {
            self.aimed(f.from, to);
        }
        Ok(true)
    }

    // ---- Damage Step ----
    /// Không tính sát thương được nữa (DMG-12). Chỉ mất quyền đánh trực tiếp thì đòn vẫn tiếp tục.
    pub(super) fn broken(&self) -> bool {
        self.fight.as_ref().is_none_or(|f| {
            let a = self.c(f.from.uid);
            f.over
                || !self.here(f.from)
                || a.guard
                || !a.up
                || self.has(f.from.uid, |g| *g == Give::NoAttack)
                || f.to
                    .is_some_and(|t| !self.here(t) || self.c(t.uid).ctrl == a.ctrl)
        })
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
        let Some(f) = self.fight.clone() else {
            return Ok(());
        };
        let (tp, a) = (self.c(f.from.uid).ctrl, f.from.uid);
        let atk = self.stats(a).atk;
        let mut lp = [0; 2];
        if let Some(t) = f.to {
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
                self.mark(a);
                self.mark(v);
            }
        } else {
            lp[1 - tp as usize] = -atk;
        }
        let from = if lp[tp as usize] < 0 {
            f.to
        } else {
            Some(f.from)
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
        for u in dead {
            let foe = if u == f.from.uid { f.to } else { Some(f.from) };
            let by = foe.map(|o| self.c(o.uid).ctrl);
            let old = self.obj(u);
            self.mv_by(u, Zone::Grave, 0, Why::ByBattle, by);
            if let Some(o) = foe.filter(|o| self.here(*o)) {
                self.tell(Some(o), None, Some(old), by, Fact::Beat);
            }
        }
    }
}
