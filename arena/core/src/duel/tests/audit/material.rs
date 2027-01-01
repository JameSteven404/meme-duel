//! SUM-25 · Konami DB 13222. Tách vai trò của lá khỏi nguyên nhân đưa lá xuống Mộ.
use super::super::play::{book, table};
use crate::duel::*;
use std::sync::OnceLock;

/// Chỉ thêm bộ lọc cho GYMUST trong kho giả của phép thử. Hiệu ứng +200 có sẵn.
fn fixture() -> State {
    static CARDS: OnceLock<Rules> = OnceLock::new();
    let rules = CARDS.get_or_init(|| {
        let mut rows = book().rows.clone();
        let Some(On::ToGrave(w)) = &mut rows[book().print("GYMUST") as usize].fx[0].on else {
            unreachable!()
        };
        w.why = vec![Via::Effect];
        Rules::new(rows)
    });
    let mut s = table();
    s.r = rules;
    s
}

fn verify(d: &Duel, u: Uid, reason: Why, by_effect: bool) {
    let n = d
        .past
        .iter()
        .find(|n| {
            n.card.is_some_and(|o| o.uid == u)
                && matches!(
                    n.fact,
                    Fact::Moved {
                        to: Zone::Grave,
                        ..
                    }
                )
        })
        .unwrap();
    assert!(matches!(n.fact, Fact::Moved { why, .. } if why == reason));
    let s = &d.base;
    let mut e = s.r.rows[s.r.print("GYMUST") as usize].fx[0].clone();
    let mut hears = |on| {
        e.on = Some(on);
        s.hears(&e, u, n)
    };
    let watch = |v| Watch {
        this: true,
        why: vec![v],
        ..Watch::default()
    };
    assert!(!hears(On::Destroyed(Watch {
        this: true,
        ..Watch::default()
    })));
    assert_eq!(hears(On::ToGrave(watch(Via::Effect))), by_effect);
    assert_eq!(
        hears(On::Left(watch(Via::Effect))),
        by_effect && n.from.unwrap().zone == Zone::Monster
    );
    assert_eq!(
        hears(On::ToGrave(watch(Via::Material))),
        reason == Why::Material
    );
    assert_eq!(
        hears(On::ToGrave(watch(Via::Tribute))),
        reason == Why::Tribute
    );
    if by_effect || reason == Why::Cost {
        assert_eq!(hears(On::ToGrave(watch(Via::Cost))), reason == Why::Cost);
    }
}

#[test]
fn spells_send_fusion_materials_and_ritual_tributes_by_effect() {
    for (spell, boss, zone, reason) in [
        ("FUSE", "FUSV", Zone::Extra, Why::Material),
        ("RITE", "RIT6", Zone::Hand, Why::Tribute),
    ] {
        for from in [Zone::Monster, Zone::Hand] {
            let mut s = fixture();
            let (a, b) = (s.add(0, "GYMUST", from), s.hand(0, "V3"));
            let (spell, boss) = (s.hand(0, spell), s.add(0, boss, zone));
            let mut d = s.duel();
            d.use_(spell).take(a).calm();
            assert_eq!((d.zone(boss), d.zone(b)), (Zone::Monster, Zone::Grave));
            assert_eq!(d.lp(0), 8200, "{reason:?} từ {from:?}");
            verify(&d, a, reason, true);
        }
    }
}

#[test]
fn procedures_and_costs_do_not_count_as_spells_sending_materials() {
    for (action, code) in [
        (Act::Summon, "V6"),
        (Act::Synchro, "SYN6"),
        (Act::Link, "LINK2"),
    ] {
        let mut s = fixture();
        let a = s.unit(0, "GYMUST");
        let (boss, why) = if action == Act::Summon {
            (s.hand(0, code), Why::Tribute)
        } else {
            s.unit(0, "T2");
            (s.extra(0, code), Why::Material)
        };
        let mut d = s.duel();
        d.go(action, boss);
        if d.q().ask == Ask::Material {
            d.take(a);
        }
        d.calm();
        assert_eq!((d.zone(boss), d.lp(0)), (Zone::Monster, 8000));
        verify(&d, a, why, false);
    }
    let mut s = fixture();
    let (a, b, spell) = (s.unit(0, "XTRIB"), s.hand(0, "GYMUST"), s.hand(0, "SHY"));
    let mut d = s.duel();
    d.use_(spell).calm().use_(a).calm();
    assert_eq!(d.lp(0), 8000);
    verify(&d, a, Why::Tribute, false);
    verify(&d, b, Why::Cost, false);
}

/// NEG-9, DB 23083. Vẫn rời sân, xuống Mộ và được tính hiến tế khi lượt gọi bị vô hiệu.
#[test]
fn negation_keeps_the_move_and_tribute_but_not_the_material_condition() {
    for (action, code) in [
        (Act::Summon, "V6"),
        (Act::Link, "LINK2"),
        (Act::Synchro, "SYN6"),
    ] {
        let tribute = action == Act::Summon;
        for left in [false, true] {
            for filtered in [false, true] {
                let mut rows = book().rows.clone();
                let mut w = Watch {
                    this: true,
                    ..Watch::default()
                };
                if filtered {
                    w.why
                        .push(if tribute { Via::Tribute } else { Via::Material });
                }
                rows[book().print("GYMUST") as usize].fx[0].on =
                    Some(if left { On::Left(w) } else { On::ToGrave(w) });
                let rules = Box::leak(Box::new(Rules::new(rows)));
                for negate in [false, true] {
                    let mut s = table();
                    s.r = rules;
                    let a = s.unit(0, "GYMUST");
                    let boss = if tribute {
                        s.hand(0, code)
                    } else {
                        s.unit(0, "T2");
                        s.extra(0, code)
                    };
                    let deny = s.set(1, "SOLEMN");
                    let mut d = s.duel();
                    d.go(action, boss);
                    if d.q().ask == Ask::Material {
                        d.take(a);
                    }
                    if negate {
                        d.use_(deny);
                    }
                    d.calm();
                    assert_eq!(d.zone(a), Zone::Grave);
                    assert_eq!(
                        d.zone(boss),
                        if negate { Zone::Grave } else { Zone::Monster }
                    );
                    let expected = if filtered && negate && !tribute {
                        8000
                    } else {
                        8200
                    };
                    assert_eq!(
                        d.lp(0),
                        expected,
                        "{action:?} left={left} filtered={filtered} negate={negate}"
                    );
                }
            }
        }
    }
}

// Hiệu ứng nhanh theo dõi từ sân dùng danh sách sự kiện khác với trigger.
#[test]
fn negation_removes_material_from_the_fast_response_window() {
    for filtered in [false, true] {
        let mut rows = book().rows.clone();
        let mut fx = rows[book().print("GYMUST") as usize].fx[0].clone();
        fx.kind = Kind::Quick;
        fx.must = false;
        let mut w = Watch {
            from: vec![Zone::Monster],
            ..Watch::default()
        };
        if filtered {
            w.why.push(Via::Material);
        }
        fx.on = Some(On::ToGrave(w));
        rows[book().print("XWARD") as usize].fx[0] = fx;
        let rules = Box::leak(Box::new(Rules::new(rows)));
        for negate in [false, true] {
            let mut s = table();
            s.r = rules;
            let observer = s.unit(1, "XWARD");
            let a = s.unit(0, "T2");
            s.unit(0, "V6");
            let boss = s.extra(0, "LINK2");
            let deny = negate.then(|| s.set(1, "SOLEMN"));
            let mut d = s.duel();
            d.go(Act::Link, boss);
            if d.q().ask == Ask::Material {
                d.take(a);
            }
            if let Some(deny) = deny {
                d.use_(deny);
            }
            assert_eq!(
                d.may_use(observer),
                !filtered || !negate,
                "filtered={filtered} negate={negate}"
            );
            assert!(d.past.iter().any(|n| n.card.is_some_and(|o| o.uid == a)
                && matches!(
                    n.fact,
                    Fact::Moved {
                        why: Why::Material,
                        ..
                    }
                )));
        }
    }
}
