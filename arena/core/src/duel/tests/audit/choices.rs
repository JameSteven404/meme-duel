//! Kiểm các phương án trước cả khi chọn. Số trên băng phải đưa tới đúng một hành động.
use crate::duel::*;

fn kind(ask: Ask, act: Act) -> bool {
    use Act::*;
    if act == Back {
        return true;
    }
    match ask {
        Ask::Act => matches!(
            act,
            Go(_) | Summon | Set | Flip | Turn | OwnWay | Synchro | Xyz | Link | Attack | Activate
        ),
        Ask::Respond | Ask::Trigger => matches!(act, Pass | Activate),
        Ask::Order => act == Activate,
        Ask::Target | Ask::Cost | Ask::Pick | Ask::Tribute | Ask::Material => {
            matches!(act, Card | Done)
        }
        Ask::Slot => act == Slot,
        Ask::Stance | Ask::Option => act == Number,
        Ask::Victim => matches!(act, Card | Attack),
        Ask::Replay => matches!(act, Card | Attack | Pass | Done),
        Ask::Discard => act == Card,
    }
}

/// Đối chiếu lại với yêu cầu trên lá nguồn, gồm cả khi người chọn là đối thủ.
fn selectable(s: &State, p: &Prompt, u: Uid) -> bool {
    let src = p.source.unwrap();
    let (card, source) = (s.c(u), s.row(src));
    let me = p.seat;
    let monster = s.row(u).ty.class() == Class::Monster;
    match p.ask {
        Ask::Tribute if source.ty != Type::Ritual => {
            monster && card.zone == Zone::Monster && card.ctrl == me
        }
        Ask::Tribute => monster && src != u && !matches!(s.row(u).ty, Type::Xyz | Type::Link),
        Ask::Material => {
            monster
                && source.needs.iter().any(|part| s.suits(&part.of, u, me))
                && match source.ty {
                    Type::Fusion => card.ctrl == me || card.up || card.zone != Zone::Monster,
                    Type::Synchro | Type::Xyz | Type::Link => {
                        card.ctrl == me
                            && card.zone == Zone::Monster
                            && card.up
                            && !matches!(
                                (source.ty, s.row(u).ty),
                                (Type::Synchro, Type::Xyz | Type::Link) | (Type::Xyz, Type::Token)
                            )
                    }
                    _ => false,
                }
        }
        Ask::Target => {
            card.marked.is_none()
                && (card.ctrl == me
                    || card.zone != Zone::Monster
                    || !s.has(u, |g| *g == Give::Untargetable))
                && source
                    .fx
                    .iter()
                    .flat_map(|e| &e.target)
                    .any(|t| s.fits(&t.of, u, me, Some(src)))
        }
        Ask::Cost | Ask::Pick => {
            let accepts = |op: &Op| match op {
                Op::Fuse { of, .. } => {
                    card.zone == Zone::Extra && s.row(u).ty == Type::Fusion && s.suits(of, u, me)
                }
                Op::RiteSummon { of, .. } => {
                    card.zone == Zone::Hand && s.row(u).ty == Type::Ritual && s.suits(of, u, me)
                }
                Op::Detach(_) => card.zone == Zone::Under && card.host == Some(s.obj(src)),
                _ => op.sels().iter().any(|sel| {
                    let Sel::Pick(t) = sel else { return false };
                    let from = if t.by == Side::Theirs { 1 - me } else { me };
                    !t.random && s.fits(&t.of, u, from, Some(src))
                }),
            };
            if p.ask == Ask::Cost {
                source
                    .fx
                    .iter()
                    .flat_map(|e| &e.cost)
                    .chain(source.own_way.iter().flat_map(|w| &w.cost))
                    .any(accepts)
            } else {
                source
                    .fx
                    .iter()
                    .flat_map(|e| ops(&e.run))
                    .flat_map(Op::deep)
                    .any(accepts)
            }
        }
        _ => false,
    }
}

fn valid(s: &State, p: &Prompt, o: Opt) -> bool {
    use Act::*;
    let seat = p.seat;
    let me = &s.p[seat as usize];
    let subject = || p.source.expect("thiếu lá đang chọn");
    let card = || o.card.expect("thiếu lá trên phương án");
    let main = matches!(s.stage, Stage::Main1 | Stage::Main2);
    match o.act {
        Pass | Back => o == Opt::plain(o.act),
        Done if p.ask == Ask::Replay => o == Opt::plain(Done) && s.aims(subject()).2,
        Done => o == Opt::plain(Done) && p.picked >= p.min,
        Go(to) => {
            o == Opt::plain(Go(to))
                && match s.stage {
                    Stage::Main1 => {
                        to == Stage::End
                            || to == Stage::BattleStart
                                && s.turn > 1
                                && !s.barred(seat, |n| *n == No::EnterBattle)
                    }
                    Stage::Main2 => to == Stage::End,
                    Stage::BattleStep => {
                        to == if s.fight.is_none() {
                            Stage::BattleEnd
                        } else {
                            Stage::DmgStart
                        }
                    }
                    Stage::Draw => to == Stage::Standby,
                    Stage::Standby => to == Stage::Main1,
                    Stage::BattleStart => to == Stage::BattleStep,
                    Stage::BattleEnd => to == Stage::Main2,
                    Stage::End => to == Stage::HandLimit,
                    Stage::HandLimit => to == Stage::TurnEnd,
                    _ => false,
                }
        }
        Summon | Set => {
            let u = card();
            let r = s.row(u);
            if !main || !me.hand.contains(&u) {
                return false;
            }
            if r.ty.class() != Class::Monster {
                return o.act == Set
                    && (r.ty == Type::Field || !s.gaps(seat, Zone::Support).is_empty());
            }
            let need = usize::from(r.level >= 5) + usize::from(r.level >= 7);
            me.normal > 0
                && !s.barred(seat, |n| *n == No::NormalSummon)
                && r.ty != Type::Ritual
                && !r.own_way.as_ref().is_some_and(|w| w.only)
                && s.units(seat).count() >= need
                && (!s.gaps(seat, Zone::Monster).is_empty()
                    || need > 0 && s.units(seat).any(|x| s.c(x).slot < 5))
        }
        OwnWay | Synchro | Xyz | Link => {
            let u = card();
            let r = s.row(u);
            main && s.c(u).ctrl == seat
                && !s.no_special(seat, s.c(u).print, s.c(u).zone)
                && match o.act {
                    OwnWay => {
                        r.own_way.is_some() && (me.hand.contains(&u) || me.extra.contains(&u))
                    }
                    other => {
                        me.extra.contains(&u)
                            && matches!(
                                (other, r.ty),
                                (Synchro, Type::Synchro) | (Xyz, Type::Xyz) | (Link, Type::Link)
                            )
                    }
                }
        }
        Flip | Turn => {
            let u = card();
            let c = s.c(u);
            main && c.zone == Zone::Monster
                && c.ctrl == seat
                && c.up == (o.act == Turn)
                && c.placed < s.turn
                && !c.turned
                && c.attacks == 0
                && s.row(u).ty != Type::Link
        }
        Attack => {
            s.stage == Stage::BattleStep
                && s.turn > 1
                && if p.ask == Ask::Act {
                    let u = card();
                    s.units(seat).any(|x| x == u) && s.fight.is_none() && s.may_attack(u)
                } else {
                    o.card.is_none() && s.aims(subject()).1
                }
        }
        Activate => {
            let u = card();
            let k = o.n as usize;
            if s.c(u).ctrl != seat || s.c(u).zone == Zone::Under || k >= s.row(u).fx.len() {
                return false;
            }
            let e = &s.row(u).fx[k];
            if p.ask == Ask::Trigger && e.must || p.ask == Ask::Order && !e.must {
                return false;
            }
            s.can(seat, u, k, None)
                || s.pending.iter().any(|v| {
                    v.src == s.obj(u)
                        && v.effect == o.n
                        && v.batch <= s.offered
                        && s.can(seat, u, k, Some(v))
                })
        }
        Slot => {
            let u = subject();
            let spots = if s.row(u).ty.class() == Class::Monster {
                s.spots(seat, u, &[])
            } else {
                s.gaps(seat, Zone::Support)
            };
            o.card.is_none() && spots.contains(&o.n)
        }
        Number => {
            o.card.is_none()
                && match p.ask {
                    Ask::Stance => o.n <= 1 && s.row(subject()).ty != Type::Link,
                    Ask::Option => s
                        .row(subject())
                        .fx
                        .iter()
                        .flat_map(|e| ops(&e.run))
                        .flat_map(Op::deep)
                        .any(|op| matches!(op, Op::Choose(paths) if (o.n as usize) < paths.len())),
                    _ => false,
                }
        }
        Card => {
            let u = card();
            let c = s.c(u);
            match p.ask {
                Ask::Victim | Ask::Replay => {
                    s.stage == Stage::BattleStep
                        && s.turn > 1
                        && c.ctrl != s.active
                        && s.aims(subject()).0.contains(&s.obj(u))
                }
                Ask::Discard => {
                    seat == s.active
                        && matches!(s.stage, Stage::HandLimit | Stage::TurnEnd)
                        && me.hand.contains(&u)
                        && me.hand.len() == 6 + usize::from(p.min)
                }
                _ => c.zone != Zone::Void && selectable(s, p, u),
            }
        }
    }
}

pub(super) fn check(d: &Duel) {
    let s = &d.live;
    let p = d.ask.as_ref().unwrap();
    assert!(p.seat < 2 && p.min <= p.max && p.picked < p.max, "{p:?}");
    assert!(p.ask != Ask::Act || s.active == p.seat && s.win == Win::Open);
    assert!(!p.opts.is_empty() && (p.opts.len() > 1 || s.decoy), "{p:?}");
    assert!(p.opts.len() <= usize::from(u16::MAX) + 1);
    for (i, o) in p.opts.iter().enumerate() {
        assert!(!p.opts[..i].contains(o), "trùng phương án {p:?}");
        if o.act == Act::Back {
            assert!(
                !d.answers.is_empty()
                    && d.mid[1 - p.seat as usize].is_none()
                    && s.rng == d.base.rng
            );
        }
        assert!(
            kind(p.ask, o.act) && valid(s, p, *o),
            "nước {} lượt {} {:?}, sai mục {i} {o:?} trong {p:?}",
            d.moves.len() + 1,
            s.turn,
            s.stage
        );
    }
}
