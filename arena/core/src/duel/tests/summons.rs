//! Bước 6: gọi thường, hiến tế, lật, úp, cách riêng, và cửa sổ vô hiệu lượt gọi.
use super::play::*;
use crate::duel::*;
use Act::*;

#[test]
fn t021_a_summon_walks_through_every_window_in_order() {
    let mut s = table();
    let v = s.hand(0, "V4");
    let d = s.duel();
    let mut s = d.base.clone();
    s.answers = vec![d.find(Summon, Some(v)).unwrap() as u16, 0];
    let mut seen = vec![];
    loop {
        assert!(s.step().is_ok());
        s.answers.clear();
        seen.push(s.win);
        if s.win == Win::Open {
            break;
        }
    }
    use Win::*;
    assert_eq!(
        seen,
        [
            Negation(0),
            Negation(1),
            Check,
            Order(0),
            Order(1),
            Order(2),
            Order(3),
            Fast(0),
            Fast(1),
            Open
        ]
    );
}
#[test]
fn t022_t025_the_turn_player_answers_first_and_the_whole_chain_replies_to_the_summon() {
    let mut s = table();
    let (v, up, t) = (s.hand(0, "V4"), s.hand(0, "UP"), s.set(1, "TORRENT"));
    let mut d = s.duel();
    d.go(Summon, v);
    assert_eq!((d.who(), d.q().ask, d.may_use(up)), (0, Ask::Respond, true));
    d.use_(up);
    assert_eq!((d.who(), d.links(), d.may_use(t)), (1, vec![up], true));
    d.use_(t);
    assert_eq!(d.zone(v), Zone::Grave);
}
#[test]
fn t023_an_old_summon_cannot_be_answered() {
    let mut s = table();
    let (v, i, t) = (s.hand(0, "V4"), s.unit(0, "IGN"), s.set(1, "TORRENT"));
    let mut d = s.duel();
    d.go(Summon, v);
    assert!(d.who() == 1 && d.may_use(t));
    d.pass().use_(i);
    assert!(d.idle() && d.lp(0) == 8500 && d.zone(v) == Zone::Monster);
}
#[test]
fn t024_the_opponent_answers_before_the_turn_player_acts_again() {
    let mut s = table();
    let (v, i, t) = (s.hand(0, "V4"), s.unit(0, "IGN"), s.set(1, "TORRENT"));
    let mut d = s.duel();
    d.go(Summon, v).use_(t);
    assert_eq!((d.zone(v), d.zone(i)), (Zone::Grave, Zone::Grave));
}
#[test]
fn t026_the_second_chain_is_not_a_reply() {
    let mut s = table();
    let (v, m, t) = (s.hand(0, "V4"), s.set(0, "TD1"), s.set(1, "TORRENT"));
    let mut d = s.duel();
    d.go(Summon, v).use_(m);
    assert!(d.who() == 1 && d.may_use(t));
    d.pass();
    assert!(d.idle() && d.held(0) == 1 && d.zone(v) == Zone::Monster);
}
#[test]
fn t028_only_fast_effects_right_after_a_summon() {
    let mut s = table();
    let (v, w, a, up) = (
        s.hand(0, "V4"),
        s.hand(0, "V3"),
        s.hand(0, "DRAW2"),
        s.hand(0, "UP"),
    );
    let mut d = s.duel();
    d.go(Summon, v);
    assert!(d.may_use(up) && !d.may_use(a) && !d.can(Set, a) && !d.can(Summon, w));
    d.pass();
    assert!(d.idle() && d.may_use(a) && d.can(Set, a));
}
#[test]
fn t033_a_negated_summon_is_gone_and_still_spent() {
    let mut s = table();
    let (v, w, n) = (s.hand(0, "V4"), s.hand(0, "V3"), s.set(1, "SOLEMN"));
    let mut d = s.duel();
    d.go(Summon, v);
    assert_eq!((d.who(), d.live.win), (1, Win::Negation(1)));
    d.use_(n);
    assert_eq!((d.lp(1), d.zone(v)), (4000, Zone::Grave));
    assert!(!d.news().iter().any(|e| matches!(e.fact, Fact::Summoned(_))));
    assert!(d.idle() && !d.can(Summon, w) && !d.can(Set, w));
}
#[test]
fn t036_setting_is_not_summoning() {
    let mut s = table();
    let v = s.hand(0, "V4");
    s.set(1, "TORRENT");
    s.set(1, "TRAPHOLE");
    let mut d = s.duel();
    d.go(Set, v);
    let c = *d.live.c(v);
    assert!(d.idle() && !c.up && c.guard && c.zone == Zone::Monster);
}
#[test]
fn t037_a_flip_summon_can_be_answered_and_is_not_the_normal_one() {
    let mut s = table();
    let (w, v, t) = (
        s.hand(0, "V3"),
        s.wall(0, "V4", false),
        s.set(1, "TRAPHOLE"),
    );
    let mut d = s.duel();
    d.go(Flip, v);
    assert_eq!(d.who(), 1);
    d.use_(t);
    assert!(d.zone(v) == Zone::Grave && d.can(Summon, w));
}
#[test]
fn flip_5_a_flip_summon_can_be_negated() {
    let mut s = table();
    let (v, n) = (s.wall(0, "FLIPKILL", false), s.set(1, "SOLEMN"));
    let mut d = s.duel();
    d.go(Flip, v).use_(n);
    assert!(d.idle() && d.zone(v) == Zone::Grave);
}
#[test]
fn t093_t094_turning_a_new_monster_waits_a_turn() {
    let mut s = table();
    let (v, w) = (s.hand(0, "V4"), s.hand(0, "V3"));
    s.p[0].normal = 2;
    let mut d = s.duel();
    d.go(Set, v).go(Summon, w);
    assert!(!d.can(Flip, v) && !d.can(Turn, w));
    d.turn().turn();
    assert!(d.live.turn == 5 && d.can(Flip, v) && d.can(Turn, w));
    d.go(Flip, v).go(Turn, w);
    let (a, b) = (*d.live.c(v), *d.live.c(w));
    assert!(a.up && !a.guard && b.up && b.guard && !d.can(Turn, v) && !d.can(Turn, w));
}
#[test]
fn t097_t098_tributes() {
    let mut s = table();
    let (a, b) = (s.hand(0, "V6"), s.hand(0, "V8"));
    let v = s.unit(0, "V4");
    let mut d = s.clone().duel();
    assert!(d.can(Summon, a) && !d.can(Summon, b) && !d.can(Set, b));
    d.go(Summon, a);
    assert_eq!(
        (d.zone(v), d.live.c(a).how),
        (Zone::Grave, Some(How::Tribute))
    );
    let all: Vec<Uid> = (0..4).map(|_| s.unit(0, "V4")).collect();
    let mut d = s.duel();
    d.go(Summon, b).take(all[0]).take(all[1]);
    assert_eq!(
        (d.zone(b), d.zone(all[0]), d.zone(all[1]), d.zone(all[2])),
        (Zone::Monster, Zone::Grave, Zone::Grave, Zone::Monster)
    );
}
#[test]
fn sum_3_the_tribute_has_to_open_a_main_zone() {
    let mut s = table();
    let a = s.hand(0, "V6");
    let l = s.unit(0, "LINK1");
    s.m(l).slot = 5;
    let v = s.unit(0, "V4");
    for _ in 0..4 {
        s.unit(0, "V4");
    }
    let mut d = s.duel();
    d.go(Summon, a);
    assert!(d.q().ask == Ask::Tribute && d.can(Card, v) && !d.can(Card, l));
}
#[test]
fn t107_the_own_way_makes_no_chain_and_keeps_the_normal_summon() {
    let mut s = table();
    let (h, w) = (s.hand(0, "HANDSS"), s.hand(0, "V3"));
    s.unit(1, "V4");
    let n = s.set(1, "SOLEMN");
    let mut d = s.clone().duel();
    d.go(OwnWay, h);
    assert!(d.who() == 1 && d.links().is_empty() && d.may_use(n));
    d.pass();
    assert!(d.zone(h) == Zone::Monster && d.can(Summon, w));
    s.unit(0, "V4");
    assert!(!s.duel().can(OwnWay, h));
}
#[test]
fn t117_must_be_summoned_its_own_way_first() {
    let mut s = table();
    let (b, r) = (s.grave(0, "BOSS"), s.hand(0, "REVIVE"));
    let v = s.grave(0, "V4");
    let c = s.hand(0, "BOSS");
    let mut d = s.duel();
    assert!(!d.can(Summon, c) && d.can(OwnWay, c));
    d.go(OwnWay, c);
    if d.q().ask == Ask::Cost {
        d.take(v);
    }
    d.calm();
    assert_eq!((d.zone(c), d.zone(v)), (Zone::Monster, Zone::Out));
    assert!(
        !d.may_use(r),
        "BOSS bị bỏ thẳng xuống Mộ thì không hồi sinh được"
    );
    assert_eq!(d.zone(b), Zone::Grave);
}
#[test]
fn bans_and_extra_summons() {
    let mut s = table();
    let (a, b, r, t) = (
        s.hand(0, "V4"),
        s.hand(0, "V3"),
        s.hand(0, "REVIVE"),
        s.hand(0, "TWICE"),
    );
    s.grave(0, "V4");
    let mut d = s.clone().duel();
    d.go(Summon, a);
    assert!(!d.can(Summon, b));
    d.use_(t);
    assert!(d.can(Summon, b) && d.may_use(r));
    s.unit(1, "BANNER");
    assert!(!s.clone().duel().may_use(r));
    s.unit(1, "V4");
    let h = s.hand(0, "HANDSS");
    assert!(s.clone().duel().can(OwnWay, h));
    s.open(1, "BAN1");
    assert!(!s.duel().can(OwnWay, h));
}
/// Sân có vừa đủ quái thì lõi không hỏi hiến tế lá nào, nên chính nước gọi phải nói trước là mất mấy quái (SUM-3).
#[test]
fn a_summon_says_how_many_monsters_it_costs() {
    let mut s = table();
    let hand = ["V4", "V6", "V8"].map(|code| s.hand(0, code));
    s.unit(0, "V3");
    s.unit(0, "V3");
    let d = s.duel();
    let actions = d.view(0).actions;
    for (cost, unit) in (0..).zip(hand) {
        for act in [Summon, Set] {
            let at = d.find(act, Some(unit)).unwrap();
            assert_eq!(actions[at].n, cost, "{act:?}");
        }
    }
}
