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
    // Chỉ dành cho người xem, không trigger nào nghe.
    let quiet = match c.0 {
        Spared => Some(Fact::Spared(true)),
        Stopped => Some(Fact::Stopped),
        Changed => Some(Fact::Changed),
        _ => None,
    };
    if let Some(fact) = quiet {
        s.actor = Some(who);
        s.hint(s.obj(u), fact);
        assert!(s.raw.is_empty());
        return;
    }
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
        Enter | Moved | Shuffled | Spared | Stopped | Changed => unreachable!(),
    };
    let by = if matches!(c.0, Attack | Aimed) {
        s.active
    } else {
        who
    };
    s.tell(source, None, None, Some(by), fact);
}

/// Dùng đúng bộ lọc của collect. Thay đổi điều kiện trên bản sao tạm thời để thử cả nhánh có và không.
fn heard(s: &State, u: Uid, n: &Note, side: Side, matches: bool) -> bool {
    let mut e = s.row(u).fx[0].clone();
    let watch = Watch {
        of: Some(Filter {
            side,
            at: PLACES.to_vec(),
            ..Filter::default()
        }),
        ..Watch::default()
    };
    let mut accepted = false;
    let mut check = |on, yes| {
        e.on = Some(on);
        let heard = s.hears(&e, u, n);
        accepted |= heard;
        assert_eq!(
            heard,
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
    accepted
}

fn check(d: &mut Duel, c: Cell, listeners: [Uid; 2]) -> bool {
    let mut accepted = [false; 2];
    let who = d.base.active ^ u8::from(c.3);
    publish(&mut d.base, c, who, listeners);
    d.past.append(&mut d.base.log);
    assert_eq!(d.past.len(), 1);
    let n = &d.past[0];
    assert_eq!(Cell::from_note(n), c);
    for (me, u) in [0, 1].into_iter().zip(listeners) {
        let own = heard(&d.base, u, n, Side::Mine, me == who);
        let other = heard(&d.base, u, n, Side::Theirs, me != who);
        accepted[me as usize] = own || other;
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
    assert_eq!(accepted[0], accepted[1], "hai ghế khác nhau ở {c:?}");
    accepted[0]
}

/// Đếm ô riêng biệt. Đảo người đi trước phải cho đúng cùng kết luận ở từng ô.
pub(super) fn all_cells() -> (usize, usize) {
    let mut forward = BTreeMap::new();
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
                            let accepts = check(&mut blank.clone(), c, listeners);
                            if active == 0 {
                                assert_eq!(forward.insert(c.key(), accepts), None);
                            } else {
                                assert_eq!(forward.get(&c.key()), Some(&accepts), "{c:?}");
                            }
                        }
                    }
                }
            }
        }
    }
    (forward.len(), forward.values().filter(|&&x| x).count())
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
    let (tested, accepts) = all_cells();
    assert_eq!((tested, accepts), (2733, 782));
    println!(
        "{tested} ô ở hai lượt đi trước và hai góc nhìn, {accepts} ô nhận ít nhất một điều kiện."
    );
}

/// Cửa đáp chỉ nhận mắt xích trên cùng. Bản tin Activated trong lịch sử
/// không được kéo một hiệu ứng cũ trở lại sau khi đã giải xong.
#[test]
fn activation_tracks_the_last_live_link_for_each_seat() {
    use crate::duel::tests::play::{table, theirs};
    for mut s in [table(), theirs()] {
        let a = s.active;
        let spell = s.hand(a, "DRAW2");
        let trap = s.set(1 - a, "TD1");
        let replies = [0, 1].map(|me| s.set(me, "NOPE"));
        let mut d = s.duel();
        let check = |s: &State, expected: Option<(Seat, Uid, Class)>| {
            for (me, u) in [0, 1].into_iter().zip(replies) {
                let mut e = s.row(u).fx[0].clone();
                for side in [Side::Mine, Side::Theirs, Side::Both] {
                    for class in [Class::Spell, Class::Trap, Class::Monster] {
                        e.on = Some(On::Activated(LinkWatch {
                            side,
                            class: vec![class],
                            does: vec![Does::Draw],
                        }));
                        let want = expected
                            .filter(|&(by, _, kind)| {
                                kind == class
                                    && (side == Side::Both || (side == Side::Mine) == (by == me))
                            })
                            .map(|(_, source, _)| (vec![s.obj(source)], None));
                        assert_eq!(s.heard(me, u, &e), want, "{a} {me} {side:?} {class:?}");
                    }
                }
                e.on = Some(On::Activated(LinkWatch {
                    does: vec![Does::Destroy],
                    ..Default::default()
                }));
                assert_eq!(s.heard(me, u, &e), None);
            }
        };
        check(&d.live, None);
        d.use_(spell);
        assert!(d.may_use(replies[(1 - a) as usize]));
        check(&d.live, Some((a, spell, Class::Spell)));
        d.use_(trap);
        assert!(d.may_use(replies[a as usize]));
        check(&d.live, Some((1 - a, trap, Class::Trap)));
        d.calm();
        check(&d.live, None);
        assert_eq!((d.held(a as usize), d.held((1 - a) as usize)), (2, 1));
    }
}

/// Thử cả khi cho qua, khi vô hiệu, và khi đã thêm lệnh đáp lên chuỗi.
#[test]
fn only_an_unanswered_summon_has_a_negation_window() {
    use crate::duel::tests::play::{table, theirs};
    for mut s in [table(), theirs()] {
        let a = s.active;
        let other = 1 - a;
        let monster = s.hand(a, "V4");
        let stop = s.set(other, "SOLEMN");
        let counter = s.set(a, "NOPE");
        let mut d = s.duel();
        let check = |s: &State, pending: bool| {
            let mut e = s.row(stop).fx[0].clone();
            for (by, how, fits) in [
                (Side::Theirs, How::Normal, true),
                (Side::Mine, How::Normal, false),
                (Side::Theirs, How::Special, false),
            ] {
                e.on = Some(On::Summoning(Watch {
                    by,
                    how: vec![how],
                    ..Default::default()
                }));
                let want = (pending && fits).then(|| (vec![s.obj(monster)], None));
                assert_eq!(s.heard(other, stop, &e), want, "{a} {by:?} {how:?}");
            }
        };
        check(&d.live, false);
        d.go(Act::Summon, monster);
        assert!(d.may_use(stop));
        check(&d.live, true);
        let mut allowed = d.clone();
        allowed.calm();
        assert_eq!(allowed.zone(monster), Zone::Monster);
        check(&allowed.live, false);
        d.use_(stop);
        assert!(d.may_use(counter) && d.live.summon.is_some());
        check(&d.live, false);
        d.calm();
        assert_eq!(d.zone(monster), Zone::Grave);
        check(&d.live, false);
    }
}

/// Hai bên có cùng lá. Cuối lượt lần lượt mở quyền cho bên đang đi và
/// bên kia. Không trộn cửa này với trigger của một sự kiện hoặc chuỗi.
#[test]
fn phase_choices_follow_seat_window_and_spent_marker() {
    use crate::duel::tests::play::{table, theirs};
    for mut s in [table(), theirs()] {
        let a = s.active;
        let units = [0, 1].map(|me| s.unit(me, "XENDMAY"));
        let draw = s.hand(a, "DRAW2");
        s.set(1 - a, "TD1");
        for (stage, win, allowed) in [
            (Stage::Main1, Win::Open, None),
            (Stage::End, Win::Open, Some(a)),
            (Stage::End, Win::Fast(a), None),
            (Stage::End, Win::Closing, Some(1 - a)),
        ] {
            s.stage = stage;
            s.win = win;
            for (me, u) in [0, 1].into_iter().zip(units) {
                assert_eq!(s.heard(me, u, &s.row(u).fx[0]), None);
                assert_eq!(
                    s.can(me, u, 0, None),
                    allowed == Some(me),
                    "{a} {me} {win:?}"
                );
                s.phased.push((s.obj(u), 0));
                assert!(!s.can(me, u, 0, None));
                s.phased.clear();
            }
        }
        let mut d = s.at(Stage::Main1).duel();
        d.use_(draw);
        assert!(!d.live.chain.is_empty());
        d.live.stage = Stage::End;
        d.live.win = Win::Open;
        assert!(!d.live.can(a, units[a as usize], 0, None));
    }
}
