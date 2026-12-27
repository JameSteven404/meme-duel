//! Bước 9: giới hạn mỗi lượt, vô hiệu kích hoạt và vô hiệu hiệu ứng, lá đã đổi chỗ.
use super::play::*;
use crate::duel::*;
use Act::*;

#[test]
fn t034_t035_an_effect_that_summons_opens_no_window() {
    let mut s = table();
    let (r, v) = (s.hand(0, "REVIVE"), s.grave(0, "V4"));
    let mut t = s.clone();
    t.set(1, "SOLEMN");
    let mut d = t.duel();
    d.use_(r);
    assert!(d.idle() && d.zone(v) == Zone::Monster);
    let n = s.set(1, "NOPE");
    let mut d = s.duel();
    d.use_(r).use_(n);
    assert_eq!((d.zone(r), d.zone(v)), (Zone::Grave, Zone::Grave));
}
#[test]
fn t051_t052_ash() {
    let mut s = table();
    let (a, b, c) = (
        s.hand(0, "SEARCHDRAW"),
        s.hand(0, "DRAW2"),
        s.hand(0, "DRAW2"),
    );
    let (x, y) = (s.hand(1, "ASH"), s.hand(1, "ASH"));
    s.deck(0, "V4");
    let mut d = s.duel();
    d.use_(a).use_(x);
    assert_eq!((d.zone(a), d.held(0)), (Zone::Grave, 2));
    d.use_(b);
    assert!(d.idle(), "ASH thứ hai không dùng được trong cùng lượt");
    assert_eq!((d.held(0), d.zone(y)), (3, Zone::Hand));
    d.use_(c);
    assert_eq!(d.held(0), 4);
}
#[test]
fn t055_t056_t063_t151_a_card_that_left_is_a_new_card() {
    let mut s = table();
    let (v, u, b) = (s.unit(0, "V4"), s.hand(0, "UP"), s.set(1, "BLINK"));
    let mut d = s.clone().duel();
    d.use_(u).use_(b);
    assert_eq!((d.zone(v), d.atk(v)), (Zone::Monster, 1500));
    let w = s.hand(0, "WIPE");
    let mut d = s.clone().duel();
    d.use_(w).use_(b).calm();
    assert_eq!(d.zone(v), Zone::Grave);
    let e = s.gear(0, "EQ", v);
    let mut d = s.duel();
    d.end(Stage::End).use_(b).calm();
    assert_eq!(
        (d.zone(v), d.atk(v), d.zone(e)),
        (Zone::Monster, 1500, Zone::Grave)
    );

    let mut s = table();
    let (i, b) = (s.unit(0, "IGN"), s.hand(0, "BLINK"));
    let mut d = s.duel();
    d.use_(i);
    assert!(!d.may_use(i));
    d.use_(b);
    assert!(d.may_use(i));
}
#[test]
fn t059_t060_once_per_turn_by_name() {
    let mut s = table();
    let (a, b, n, r) = (
        s.unit(0, "HARD"),
        s.unit(0, "HARD"),
        s.set(1, "NOPE"),
        s.hand(0, "REVIVE"),
    );
    let mut d = s.duel();
    d.use_(a).use_(n);
    assert_eq!((d.zone(a), d.lp(0)), (Zone::Grave, 8000));
    assert!(!d.may_use(b));
    d.use_(r);
    assert!(d.zone(a) == Zone::Monster && !d.may_use(a));
}
#[test]
fn t061_t062_negating_the_activation_gives_the_use_back() {
    for (stop, again) in [("NOPE", true), ("XMUTE", false)] {
        let mut s = table();
        let (a, b, n) = (s.set(0, "LIM"), s.set(0, "LIM"), s.set(1, stop));
        let mut d = s.duel();
        d.use_(a).use_(n);
        assert_eq!((d.lp(0), d.may_use(b)), (8000, again), "{stop}");
    }
}
#[test]
fn t069_t071_guard() {
    let mut s = theirs();
    let g = s.unit(0, "GUARD");
    let (a, b) = (s.hand(1, "DRAW2"), s.hand(1, "BURN"));
    let mut d = s.duel();
    d.use_(a);
    assert_eq!(d.who(), 0);
    d.use_(g);
    assert_eq!((d.held(1), d.zone(a)), (1, Zone::Grave));
    d.use_(b);
    assert_eq!(d.lp(0), 7000);

    let mut s = theirs();
    let (g, i, x) = (s.unit(0, "GUARD"), s.unit(1, "IGN"), s.set(1, "XBOUNCE"));
    let mut d = s.duel();
    d.use_(i).use_(g).use_(x);
    assert_eq!((d.zone(i), d.lp(1)), (Zone::Hand, 8000));
}
#[test]
fn t070_t145_a_lasting_negation() {
    let mut s = table();
    let (i, m, x) = (s.unit(0, "IGN"), s.hand(0, "MUST4"), s.set(1, "DRAIN"));
    let mut d = s.duel();
    d.use_(i).use_(x);
    assert_eq!((d.lp(0), d.lp(1), d.may_use(i)), (8000, 7000, false));
    d.go(Summon, m);
    assert!(d.idle() && d.lp(0) == 8000);
    assert!(
        d.news()
            .iter()
            .any(|e| e.fact == Fact::Activated { effect: 0, link: 1 }),
        "vẫn phải kích hoạt, chỉ là không ra gì"
    );
}
#[test]
fn t146_leaving_as_the_cost_escapes_only_the_lasting_kind() {
    let mut s = table();
    let x = s.unit(0, "XTRIB");
    let mut t = s.clone();
    t.open(1, "DRAIN");
    let mut d = t.duel();
    d.use_(x);
    assert_eq!((d.held(0), d.zone(x)), (2, Zone::Grave));
    let (v, h) = (s.hand(0, "V4"), s.hand(1, "VEIL"));
    let mut d = s.duel();
    d.go(Summon, v).use_(h).take(x).use_(x);
    assert_eq!((d.held(0), d.zone(x)), (0, Zone::Grave));
}
#[test]
fn t126_a_continuous_trap_destroyed_before_it_resolves() {
    let mut s = table();
    let (c, g, h) = (s.set(0, "CALL"), s.grave(0, "GYIF"), s.set(1, "SHOT"));
    let mut d = s.duel();
    d.use_(c).use_(h);
    assert_eq!((d.zone(c), d.zone(g)), (Zone::Grave, Zone::Grave));
}
#[test]
fn t157_the_zone_waits_for_the_pending_summon() {
    for (n, offered) in [(3, true), (4, false)] {
        let mut s = table();
        for _ in 0..n {
            s.unit(0, "V4");
        }
        let (c, i, x) = (s.set(0, "CALL"), s.hand(0, "IGN"), s.unit(1, "XWARD"));
        s.grave(0, "V4");
        let mut d = s.duel();
        d.go(Summon, i).use_(x);
        // Sau khi lượt gọi đã bị huỷ thì ô trống lại, nên chỉ xét lúc chuỗi còn đó.
        assert_eq!(d.may_use(c) && d.links() == [x], offered);
        d.calm();
        assert_eq!(d.zone(i), Zone::Grave);
    }
}
#[test]
fn t158_what_a_change_of_hands_keeps() {
    let mut s = table();
    let i = s.unit(0, "IGN");
    let (b, r) = (s.hand(0, "BOOK"), s.hand(0, "XRISE"));
    let mut d = s.duel();
    d.use_(i);
    let mut back = d.live.clone();
    back.hand_over(i, 1, 0);
    back.hand_over(i, 0, 0);
    assert!(!back.duel().may_use(i));
    d.use_(b).use_(r);
    assert!(d.may_use(i));
}
#[test]
fn t159_returned_to_the_deck_still_left_the_field() {
    let mut s = table();
    let (a, b, t) = (s.unit(0, "XLEFT"), s.unit(1, "XSEE"), s.hand(0, "XTUCK"));
    let mut d = s.duel();
    d.use_(t).take(a);
    assert!(d.idle() && d.zone(a) == Zone::Deck && d.zone(b) == Zone::Monster);
    assert_eq!((d.lp(1), d.held(0)), (8300, 0));
}
