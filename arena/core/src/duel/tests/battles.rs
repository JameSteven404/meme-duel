//! Bước 10 và 11: tuyên bố đánh, chọn lại mục tiêu, năm nhịp của Damage Step.
use super::play::*;
use crate::duel::*;
use Act::*;

/// Bỏ qua mọi cửa sổ, ghi lại những chặng mà lá này được mời dùng.
fn offered(d: &mut Duel, u: Uid) -> Vec<Stage> {
    let mut out = vec![];
    while d.q().ask == Ask::Respond {
        if d.may_use(u) && !out.contains(&d.live.stage) {
            out.push(d.live.stage);
        }
        d.pass();
    }
    out
}
/// Bàn chuẩn thêm một quái chưa đánh: còn việc để làm thì lõi mới dừng lại hỏi ở Battle Step.
fn spare() -> State {
    let mut s = table();
    s.unit(0, "Z4");
    s
}
fn wait(d: &mut Duel, stage: Stage) {
    while d.live.stage != stage {
        assert_eq!(d.q().ask, Ask::Respond, "đi quá {stage:?}");
        d.pass();
    }
}
#[test]
fn t020_damage_ends_the_duel_before_anything_dies() {
    let mut s = table();
    s.p[0].lp = 500;
    let (a, b) = (s.unit(0, "V4"), s.unit(1, "HANDSS"));
    let mut d = s.duel();
    d.hit(a, Some(b));
    assert_eq!(
        (d.winner(), d.zone(a)),
        (Some((1, Reason::Lp)), Zone::Monster)
    );
}
#[test]
fn t072_to_t075_the_four_results() {
    let run = |a: &str, b: &str, guard: bool| {
        let mut s = spare();
        let a = s.unit(0, a);
        let b = if guard {
            s.wall(1, b, true)
        } else {
            s.unit(1, b)
        };
        let mut d = s.duel();
        d.hit(a, Some(b));
        assert_eq!(d.live.stage, Stage::BattleStep);
        assert!(!d.can(Attack, a));
        (
            d.lp(0),
            d.lp(1),
            d.zone(a) == Zone::Grave,
            d.zone(b) == Zone::Grave,
        )
    };
    assert_eq!(run("V4B", "V4", false), (8000, 7700, false, true));
    assert_eq!(run("V4", "V4B", false), (7700, 8000, true, false));
    assert_eq!(run("V4", "V4", false), (8000, 8000, true, true));
    assert_eq!(run("V4", "W4", true), (7500, 8000, false, false));
    assert_eq!(run("V4", "V4", true), (8000, 8000, false, true));
    assert_eq!(run("PIERCE", "V4", true), (8000, 7200, false, true));
    assert_eq!(run("Z4", "Z4", false), (8000, 8000, false, false));
    assert_eq!(run("V4B", "STEEL", false), (8000, 7200, false, false));
    assert_eq!(run("V4B", "SAVED", false), (8000, 7200, false, false));
}
#[test]
fn t076_an_extra_zone_monster_stops_a_direct_attack() {
    let mut s = table();
    let (a, l) = (s.unit(0, "V4"), s.unit(1, "LINK1"));
    s.m(l).slot = 5;
    let mut d = s.duel();
    d.hit(a, None);
    assert_eq!((d.lp(1), d.zone(l)), (7300, Zone::Grave));
}
#[test]
fn t077_the_target_blinked() {
    let mut s = table();
    let (a, v, b) = (s.unit(0, "V4"), s.unit(1, "V3"), s.set(1, "BLINK"));
    let mut d = s.duel();
    d.hit(a, Some(v)).use_(b);
    if d.q().ask == Ask::Target {
        d.take(v);
    }
    assert!(d.q().ask == Ask::Replay && d.can(Card, v) && d.find(Attack, None).is_none());
    d.pass();
    assert!(d.idle() && !d.can(Attack, a) && d.lp(1) == 8000);
}
#[test]
fn t078_a_new_monster_arrives() {
    let mut s = table();
    let (a, c, w) = (s.unit(0, "V4"), s.set(1, "CALL"), s.grave(1, "W4"));
    let mut d = s.duel();
    d.hit(a, None).use_(c);
    assert!(d.q().ask == Ask::Replay && d.can(Card, w) && d.find(Attack, None).is_none());
}
#[test]
fn t079_t080_the_only_target_left() {
    let mut s = spare();
    let (a, b, v, h) = (
        s.unit(0, "V4"),
        s.unit(0, "V4B"),
        s.unit(1, "V3"),
        s.set(1, "HIT"),
    );
    let mut d = s.duel();
    d.hit(a, Some(v)).use_(h).take(v);
    assert!(d.q().ask == Ask::Replay && d.find(Attack, None).is_some());
    d.pass();
    assert!(!d.can(Attack, a));
    d.hit(b, None);
    assert_eq!(d.lp(1), 6200);
    d.end(Stage::BattleEnd);
    assert_eq!(d.live.stage, Stage::Main2);
    assert!(!d.can(Turn, a) && !d.can(Turn, b));
}
#[test]
fn t081_t082_answering_the_declaration() {
    let mut s = table();
    let (a, b, v) = (s.unit(0, "V4"), s.wall(0, "V4B", true), s.unit(1, "V3"));
    let (m, k) = (s.set(1, "MIRROR"), s.set(1, "BLINK"));
    let mut d = s.clone().duel();
    d.hit(a, Some(v)).use_(m);
    d.calm();
    assert_eq!(
        (d.zone(a), d.zone(b), d.lp(1)),
        (Zone::Grave, Zone::Monster, 8000)
    );
    let mut d = s.duel();
    d.hit(a, Some(v));
    assert!(d.may_use(m));
    d.pass();
    assert!(
        d.who() == 1 && !d.may_use(m),
        "cửa sổ sau đã không còn là lúc tuyên bố đánh"
    );
    d.use_(k).take(v);
    assert_eq!(d.q().ask, Ask::Replay);
    d.take(v);
    assert!(d.idle() && d.zone(m) == Zone::Support && d.zone(v) == Zone::Grave);
}
#[test]
fn t083_the_attacker_is_turned_down() {
    let mut s = table();
    let (a, v, b) = (s.unit(0, "V4"), s.unit(1, "V3"), s.set(1, "BOOK"));
    let mut d = s.duel();
    d.hit(a, Some(v)).use_(b).take(a);
    assert!(d.idle() && d.live.fight.is_none() && !d.live.c(a).up && d.zone(v) == Zone::Monster);
}
#[test]
fn t084_t085_attack_changers_work_in_the_first_two_beats() {
    let mut s = spare();
    let (a, v, u) = (s.unit(0, "V4"), s.unit(1, "V3"), s.set(1, "UP"));
    let mut d = s.clone().duel();
    d.hit(a, Some(v));
    wait(&mut d, Stage::DmgBefore);
    d.use_(u).take(v);
    assert_eq!(
        (d.zone(a), d.zone(v), d.lp(0)),
        (Zone::Grave, Zone::Monster, 7500)
    );
    let mut d = s.duel();
    d.hit(a, Some(v));
    assert_eq!(
        offered(&mut d, u),
        [Stage::BattleStep, Stage::DmgStart, Stage::DmgBefore]
    );
}
#[test]
fn t086_everything_else_is_refused_in_the_damage_step() {
    for code in ["SHOT", "TD1", "TORRENT"] {
        let mut s = table();
        let (a, v, t) = (s.unit(0, "V4"), s.unit(1, "V3"), s.set(1, code));
        s.set(1, "TD1");
        let mut d = s.duel();
        d.hit(a, Some(v));
        assert!(offered(&mut d, t).iter().all(|s| !s.damage()), "{code}");
    }
}
#[test]
fn t087_a_summon_in_the_last_beat() {
    let mut s = spare();
    let (a, f, t) = (s.unit(0, "V4B"), s.unit(1, "FLOAT"), s.set(0, "TORRENT"));
    let w = s.deck(1, "WHEN4");
    let mut d = s.duel();
    d.hit(a, Some(f));
    assert!(d.live.stage == Stage::DmgEnd && d.may_use(f) && d.zone(f) == Zone::Grave);
    d.use_(f);
    assert!(d.zone(w) == Zone::Monster && d.who() == 1 && d.may_use(w));
    d.use_(w);
    assert!(d.held(1) == 1 && d.live.stage == Stage::BattleStep && !d.may_use(t));
}
#[test]
fn t088_t089_a_flip_effect_waits_for_the_sums() {
    let mut s = table();
    let (a, f) = (s.unit(0, "V4"), s.wall(1, "FLIPKILL", false));
    let mut d = s.duel();
    d.hit(a, Some(f));
    assert_eq!(
        (d.zone(a), d.zone(f), d.lp(0), d.lp(1)),
        (Zone::Grave, Zone::Grave, 8000, 8000)
    );
    let aimed: Vec<_> = d
        .news()
        .iter()
        .filter(|e| e.fact == Fact::Targeted)
        .filter_map(|e| e.card)
        .map(|o| o.uid)
        .collect();
    assert_eq!(aimed, [a], "chính nó đã thua trận nên không chọn được");
}
#[test]
fn t090_both_sides_in_one_chain() {
    let mut s = spare();
    let (a, b) = (s.unit(0, "XAFTER"), s.unit(1, "XAFTER"));
    let mut d = s.duel();
    d.hit(a, Some(b));
    let links: Vec<_> = d
        .news()
        .iter()
        .filter_map(|e| {
            if let Fact::Activated { link, .. } = e.fact {
                Some((link, e.card.unwrap().uid))
            } else {
                None
            }
        })
        .collect();
    assert_eq!((links, d.held(0), d.held(1)), (vec![(1, a), (2, b)], 1, 1));
}
#[test]
fn t091_a_broken_battle_opens_no_more_windows() {
    let mut s = spare();
    let (a, v, w) = (s.unit(0, "XSTART"), s.unit(1, "V4"), s.unit(1, "V3"));
    let u = s.set(1, "UP");
    let mut d = s.duel();
    d.hit(a, Some(v));
    wait(&mut d, Stage::DmgStart);
    assert_eq!(d.q().ask, Ask::Trigger);
    d.use_(a).take(v);
    while d.live.stage == Stage::DmgStart {
        d.pass();
    }
    assert!(d.idle() && d.live.stage == Stage::BattleStep && !d.can(Attack, a));
    assert_eq!(
        (d.lp(0), d.lp(1), d.zone(v), d.zone(w), d.zone(u)),
        (8000, 8000, Zone::Grave, Zone::Monster, Zone::Support)
    );
}
#[test]
fn t153_t154_the_choices_changed_though_no_one_moved() {
    let mut s = table();
    let (a, h, c) = (s.unit(0, "V4"), s.unit(1, "XHIDE"), s.set(1, "CHALICE"));
    let mut d = s.duel();
    d.hit(a, None).use_(c).take(h);
    assert!(d.q().ask == Ask::Replay && d.can(Card, h) && d.find(Attack, None).is_none());

    let mut s = table();
    let (a, v, c) = (s.unit(0, "XDIRECT"), s.unit(1, "V3"), s.set(1, "CHALICE"));
    let mut d = s.clone().duel();
    d.hit(a, None).use_(c).take(a);
    assert!(d.q().ask == Ask::Replay && d.can(Card, v) && d.find(Attack, None).is_none());
    let mut d = s.duel();
    d.hit(a, None);
    wait(&mut d, Stage::DmgStart);
    d.use_(c).take(a);
    assert_eq!((d.lp(1), d.zone(v)), (6100, Zone::Monster));
}
#[test]
fn t155_turning_back_does_not_restart_the_attack() {
    let mut s = table();
    let (a, v) = (s.unit(0, "V4"), s.unit(1, "V3"));
    let (x, y) = (s.set(1, "XSPIN"), s.hand(0, "XSPIN"));
    let mut d = s.duel();
    d.hit(a, Some(v));
    d.pass().use_(x).take(a);
    if d.q().ask == Ask::Respond && !d.links().is_empty() {
        d.pass();
    }
    assert!(d.live.fight.is_none());
    d.use_(y).take(a);
    assert!(d.idle() && !d.live.c(a).guard && !d.can(Attack, a) && d.zone(v) == Zone::Monster);
}
#[test]
fn t156_a_flip_effect_when_the_battle_breaks() {
    let mut s = table();
    let (a, w, f, n) = (
        s.unit(0, "V4"),
        s.unit(0, "V3"),
        s.wall(1, "FLIPKILL", false),
        s.set(1, "SNIPE"),
    );
    let mut d = s.duel();
    d.hit(a, Some(f));
    wait(&mut d, Stage::DmgBefore);
    d.use_(n).take(a);
    assert_eq!(
        (d.live.stage, d.who(), d.q().ask),
        (Stage::DmgEnd, 1, Ask::Target)
    );
    assert!(d.live.c(f).up && d.can(Card, w));
    d.take(w);
    assert_eq!((d.zone(f), d.zone(w)), (Zone::Monster, Zone::Grave));
}
#[test]
fn attack_words() {
    let mut s = table();
    let (a, p) = (s.unit(0, "V4"), s.unit(0, "PAIR"));
    let mut t = s.clone();
    let (l, _) = (t.wall(1, "LURE", true), t.unit(1, "V3"));
    let mut d = t.duel();
    d.hit(a, None);
    assert_eq!((d.lp(0), d.zone(l)), (7500, Zone::Monster));
    let mut d = s.clone().duel();
    d.hit(p, None).hit(p, None);
    assert!(d.lp(1) == 6000 && !d.can(Attack, p));
    let x = s.set(1, "STOPATK");
    let mut d = s.clone().duel();
    d.hit(a, None).use_(x);
    assert!(d.idle() && d.lp(1) == 8000 && !d.can(Attack, a) && d.can(Attack, p));
    let x = s.set(1, "CURTAIN");
    let mut d = s.duel();
    d.hit(a, None).use_(x).calm();
    assert_eq!((d.lp(1), d.live.stage), (8000, Stage::Main2));
}

/// DMG-13, DB 9205. Một đòn kết thúc sớm vẫn qua DmgEnd để dọn bàn,
/// nhưng không kích hoạt "lá này đã giao tranh". Có tính và không mất
/// LP vẫn là giao tranh.
#[test]
fn fought_requires_a_calculation_even_if_no_life_is_lost() {
    let mut rows = book().rows.clone();
    let on = &mut rows[book().print("XAFTER") as usize].fx[0].on;
    let Some(On::Fight(at, _)) = on else {
        unreachable!()
    };
    *at = FightAt::End;
    let rules = Box::leak(Box::new(Rules::new(rows)));
    for stop in [Some(Stage::DmgStart), Some(Stage::DmgBefore), None] {
        let mut s = spare();
        s.r = rules;
        let (a, v) = (s.unit(0, "V3"), s.wall(1, "XAFTER", true));
        let trap = s.set(1, "SNIPE");
        let mut d = s.duel();
        d.hit(a, Some(v));
        if let Some(at) = stop {
            wait(&mut d, at);
            d.use_(trap).take(a);
        }
        d.calm();
        assert!(d.idle() && d.live.fight.is_none());
        assert_eq!((d.lp(0), d.lp(1)), (8000, 8000));
        assert_eq!(
            d.zone(a),
            if stop.is_none() {
                Zone::Monster
            } else {
                Zone::Grave
            }
        );
        assert_eq!(d.held(1), usize::from(stop.is_none()), "{stop:?}");
    }

    // Quái thua trận rời sân khi dọn bàn. Quái còn lại vẫn đã giao tranh.
    let mut s = spare();
    s.r = rules;
    let (a, v) = (s.unit(0, "XAFTER"), s.unit(1, "V3"));
    let mut d = s.duel();
    d.hit(a, Some(v)).calm();
    assert_eq!((d.held(0), d.zone(v), d.lp(1)), (1, Zone::Grave, 7500));
}
