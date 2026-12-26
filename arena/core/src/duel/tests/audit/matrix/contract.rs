//! Thử đầu nhận. Không tạo luật mới trong kho lá và không ép bộ phát chơi một nước trái phép.
use super::*;

fn beat(at: Stage) -> FightAt {
    match at {
        Stage::DmgStart => FightAt::Start,
        Stage::DmgBefore => FightAt::Before,
        Stage::DmgCalc => FightAt::Calc,
        Stage::DmgAfter => FightAt::After,
        Stage::DmgEnd => FightAt::End,
        _ => unreachable!(),
    }
}

fn publish(s: &mut State, c: Cell, who: Seat, listeners: [Uid; 2]) {
    s.stage = c.1;
    if c.0 == Enter {
        s.note(Event {
            batch: s.batch,
            card: None,
            was: None,
            partner: None,
            by: None,
            fact: Fact::Enter(c.1),
        });
        return;
    }
    if c.0 == Shuffled {
        s.shuffle(who);
        return;
    }
    let at = c.2.unwrap();
    if c.0 == Moved {
        let from = match at {
            Zone::Hand => Zone::Deck,
            z if on_field(z) => Zone::Hand,
            _ => Zone::Monster,
        };
        let u = s.add(who, "TG-08", from);
        s.m(u).up = false;
        let why = if at == Zone::Grave {
            Why::ByEffect
        } else {
            Why::Effect
        };
        s.mv_by(u, at, 1, why, Some(who));
        return;
    }
    let code = if at == Zone::Monster { "TG-08" } else { "BD10" };
    let u = s.add(who, code, at);
    if c.0 == Set || c.0 == Aimed {
        s.m(u).up = false;
    }
    let source = Some(s.obj(u));
    let other = Some(s.obj(listeners[1 - who as usize]));
    let fact = match c.0 {
        Used => Fact::Used(Why::Material),
        Summoned => Fact::Summoned(How::Special),
        Set => Fact::SetDown,
        Flipped => Fact::Flipped,
        Turned => Fact::Turned,
        Attack => Fact::Attack(other),
        Aimed => Fact::Aimed,
        Targeted => Fact::Targeted,
        Beat => Fact::Beat,
        Fight => Fact::Fight(beat(c.1)),
        Lp => {
            let mut delta = [0, 0];
            delta[who as usize] = -123;
            assert!(s.lp(delta, Why::Effect, source).is_ok());
            return;
        }
        Activated => Fact::Activated { effect: 0, link: 1 },
        Resolved => Fact::Resolved {
            link: 1,
            end: Fate::Applied,
        },
        Shown => Fact::Shown,
        Tossed => Fact::Tossed(true),
        Enter | Moved | Shuffled => unreachable!(),
    };
    let by = if matches!(c.0, Attack | Aimed) {
        s.active
    } else {
        who
    };
    s.tell(source, None, None, Some(by), fact);
}

/// Dùng đúng bộ lọc của collect. Thay đổi điều kiện trên bản sao tạm thời để thử cả nhánh có và không.
fn heard(s: &State, u: Uid, n: &Note, side: Side, matches: bool) {
    let mut e = s.row(u).fx[0].clone();
    let watch = Watch {
        of: Some(Filter {
            side,
            at: PLACES.to_vec(),
            ..Filter::default()
        }),
        ..Watch::default()
    };
    let mut check = |on, yes| {
        e.on = Some(on);
        assert_eq!(
            s.hears(&e, u, n),
            yes && matches,
            "người nghe {u:?}, {side:?}, {:?}, {n:?}",
            e.on
        );
    };
    let ev = Tag::of(&n.fact);
    check(On::Summoned(watch.clone()), ev == Summoned);
    check(On::Flipped(watch.clone()), ev == Flipped);
    check(On::Used(watch.clone()), ev == Used);
    check(On::AttackDeclared(watch.clone()), ev == Attack);
    check(On::Aimed(watch.clone()), ev == Aimed);
    check(On::BeatInBattle(watch.clone()), ev == Beat);
    check(On::Damaged(side, Watch::default()), ev == Lp);
    let dest = if ev == Moved {
        n.at.map(|z| z.zone)
    } else {
        None
    };
    check(On::ToGrave(watch.clone()), dest == Some(Zone::Grave));
    check(On::Destroyed(watch.clone()), dest == Some(Zone::Grave));
    check(On::Banished(watch.clone()), dest == Some(Zone::Out));
    check(
        On::Left(watch.clone()),
        n.from.is_some_and(|p| on_field(p.zone)) && dest != Some(Zone::Under),
    );
    for at in [
        FightAt::Start,
        FightAt::Before,
        FightAt::Calc,
        FightAt::After,
        FightAt::End,
    ] {
        check(
            On::Fight(at, watch.clone()),
            ev == Fight && at == beat(s.stage),
        );
    }
    // Các điều kiện dưới đây xét ở cửa sổ riêng, không tự sinh trigger khi gom sự kiện.
    check(On::Phase(s.stage.phase(), side), false);
    check(On::Activated(LinkWatch::default()), false);
    check(On::Summoning(watch), false);
}

fn check(d: &mut Duel, c: Cell, listeners: [Uid; 2]) {
    let who = d.base.active ^ u8::from(c.3);
    publish(&mut d.base, c, who, listeners);
    d.past.append(&mut d.base.log);
    assert_eq!(d.past.len(), 1);
    let n = &d.past[0];
    assert_eq!(Cell::from_note(n), c);
    for (me, u) in [0, 1].into_iter().zip(listeners) {
        heard(&d.base, u, n, Side::Mine, me == who);
        heard(&d.base, u, n, Side::Theirs, me != who);
        let v = d.view(me);
        assert_eq!((v.stage, v.events.len()), (c.1, 1));
        let event = &v.events[0];
        assert_eq!(event.kind, format!("{:?}", c.0).to_lowercase());
        assert_eq!(event.by, n.by.map_or(-1, |seat| seat as i8));
        assert_eq!(event.card.side, if c.0 == Enter { -1 } else { who as i8 });
        if let Some(z) = c.2 {
            assert_eq!(event.card.zone, format!("{z:?}").to_lowercase());
            if z == Zone::Deck || z == Zone::Extra {
                assert_eq!(event.card.slot, -1);
            }
            let concealed = matches!(c.0, Set | Aimed)
                || matches!(z, Zone::Deck | Zone::Hand | Zone::Extra)
                    && !matches!(c.0, Shown | Activated);
            if me != who && concealed {
                assert_eq!(event.card.id, HIDDEN, "{c:?}");
                assert!(event.text.is_empty() && event.words.is_empty());
            } else if n.open || me == who && (z != Zone::Deck || n.from.is_some()) {
                assert_eq!(
                    event.card.id,
                    i32::from(d.base.c(n.card.unwrap().uid).print)
                );
            } else {
                assert_eq!(event.card.id, HIDDEN, "{c:?} ghế {me}");
            }
        } else {
            assert_eq!(event.card.id, EMPTY);
        }
    }
}

pub(super) fn all_cells() -> usize {
    let mut tested = 0;
    for active in [0, 1] {
        let mut s = State::empty(&pool().rules, 3, active);
        let listeners = [0, 1].map(|seat| s.add(seat, "TG-08", Zone::Monster));
        let mut blank = Duel::at(s);
        blank.ask = None;
        assert!(blank.past.is_empty());
        for tag in TAGS {
            for when in TIMES {
                for place in PLACES.map(Some).into_iter().chain([None]) {
                    for other in [false, true] {
                        let c = Cell(tag, when, place, other);
                        if c.excluded().is_none() {
                            check(&mut blank.clone(), c, listeners);
                            tested += usize::from(active == 0);
                        }
                    }
                }
            }
        }
    }
    tested
}

/// Trạng thái mở và cửa đáp nhanh có cùng chặng nhưng không cho cùng loại hành động.
#[test]
fn speed_turn_and_set_time_are_checked_together() {
    for active in [0, 1] {
        for seat in [0, 1] {
            let mut s = crate::duel::tests::play::table();
            s.active = active;
            let normal = s.hand(seat, "DRAW2");
            let quick = s.hand(seat, "SHOT");
            let old = s.set(seat, "SHOT");
            let stat = s.set(seat, "UP");
            let trap = s.set(seat, "TD1");
            let fresh = s.set(seat, "TD1");
            s.m(fresh).placed = s.turn;
            let monster = s.unit(seat, "IGN");
            let buried = s.deck(seat, "SHOT");
            for at in TIMES.into_iter().filter(|at| *at != Stage::TurnEnd) {
                s.stage = at;
                for window in [Win::Open, Win::Fast(seat)] {
                    if window == Win::Open && (seat != active || at.damage()) {
                        continue;
                    }
                    s.win = window;
                    let options = s.activations(seat);
                    let main = window == Win::Open && matches!(at, Stage::Main1 | Stage::Main2);
                    for (u, allowed) in [
                        (normal, main),
                        (monster, main),
                        (quick, active == seat && !at.damage()),
                        (old, !at.damage()),
                        (trap, !at.damage()),
                        (
                            stat,
                            !matches!(at, Stage::DmgCalc | Stage::DmgAfter | Stage::DmgEnd),
                        ),
                        (fresh, false),
                        (buried, false),
                    ] {
                        assert_eq!(
                            options.iter().any(|o| o.card == Some(u)),
                            allowed,
                            "lượt {active}, ghế {seat}, {at:?} {window:?} {} {u:?}",
                            s.row(u).code
                        );
                    }
                }
            }
        }
    }
}

/// ST-16, SS-9. Lật không kèm hiệu ứng rồi gặp một phép mới trong cùng chuỗi
/// vẫn không được ghép thêm mắt xích của lá vừa lật. Sau chuỗi thì được.
#[test]
fn a_newly_flipped_trap_cannot_reenter_the_same_chain() {
    for me in [0, 1] {
        let mut s = State::empty(&pool().rules, 3, me);
        for seat in [0, 1] {
            for _ in 0..3 {
                s.deck(seat, "TG-08");
            }
        }
        let first = s.hand(me, "BD10");
        let later = s.hand(me, "BD10");
        let quick = s.hand(me, "TG-16");
        let trap = s.set(1 - me, "AH-19");
        let other = s.set(1 - me, "PN6");
        let mut d = s.duel();
        let options = |d: &Duel| {
            d.q()
                .opts
                .iter()
                .filter(|o| o.card == Some(trap))
                .map(|o| o.n)
                .collect::<Vec<_>>()
        };
        d.use_(first);
        assert_eq!(options(&d), [0, 2]);
        d.use_(trap).use_(quick);
        assert_eq!(d.links(), [first, trap, quick]);
        assert!(d.may_use(other));
        assert!(!d.may_use(trap));
        d.calm().use_(later);
        assert_eq!(options(&d), [2]);
        d.use_(trap).calm();
        assert_eq!(d.lp(me as usize), 7400);
    }
}

#[test]
fn every_cell_filters_events_for_both_seats() {
    let count = all_cells();
    assert!(count > 0);
    println!("{count} ô, mỗi ô thử cả hai ghế đi trước và hai góc nhìn.");
}
