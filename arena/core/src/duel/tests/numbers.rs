//! Bước 8: ATK, vô hiệu, trang bị, phép sân.
use super::play::*;
use crate::duel::*;

#[test]
fn t054_the_target_is_gone() {
    let mut s = table();
    let (v, u, h) = (s.unit(0, "V4"), s.hand(0, "UP"), s.set(1, "HIT"));
    let mut d = s.duel();
    d.use_(u).use_(h);
    assert_eq!((d.zone(v), d.zone(u)), (Zone::Grave, Zone::Grave));
}
#[test]
fn t095_t158_face_down_forgets_everything() {
    let mut s = table();
    let v = s.unit(0, "V4");
    let e = s.gear(0, "EQ", v);
    s.counters.push((s.obj(v), "Dấu".into(), 1));
    let (b, r) = (s.hand(0, "BOOK"), s.hand(0, "XRISE"));
    let mut d = s.duel();
    assert_eq!(d.atk(v), 2200);
    d.use_(b);
    assert!(!d.live.c(v).up && d.zone(e) == Zone::Grave && d.live.counters.is_empty());
    d.use_(r);
    assert!(d.live.c(v).up && d.atk(v) == 1500);
}
#[test]
fn t124_t131_field_spells_and_adding_up() {
    let mut s = table();
    let f = s.open(0, "FIELD");
    let (v, w) = (s.unit(0, "V4"), s.unit(1, "V4"));
    let (g, u) = (s.hand(0, "FIELD"), s.hand(0, "UP"));
    let h = s.open(1, "FIELD");
    s.m(h).up = false;
    let mut d = s.clone().duel();
    assert_eq!((d.atk(v), d.atk(w)), (1800, 1800));
    d.use_(g).calm();
    assert_eq!(
        (d.zone(f), d.zone(g), d.zone(h), d.atk(v)),
        (Zone::Grave, Zone::Ground, Zone::Ground, 1800)
    );
    s.gear(0, "EQ", v);
    let mut d = s.duel();
    d.use_(u).take(v);
    assert_eq!(d.atk(v), 3500);
    d.turn();
    assert_eq!(d.atk(v), 2500);
}
#[test]
fn t132_below_zero_is_kept_inside() {
    let mut s = table();
    let v = s.unit(0, "V4");
    let (a, b, u) = (s.hand(0, "DOWN"), s.hand(0, "DOWN"), s.hand(0, "UP"));
    let mut d = s.duel();
    d.use_(a).calm().use_(b).calm();
    assert_eq!(d.atk(v), 0);
    d.use_(u);
    assert_eq!(d.atk(v), 900);
}
#[test]
fn t133_t134_double_the_original() {
    let mut s = table();
    let v = s.unit(0, "PIERCE");
    let (a, x) = (s.hand(0, "DOWN"), s.hand(0, "XTWICE"));
    let mut t = s.clone();
    t.gear(0, "DOUBLE", v);
    let mut d = t.duel();
    d.use_(a).calm();
    assert_eq!(d.atk(v), 3200);
    let mut d = s.duel();
    d.use_(a).calm().use_(x).calm();
    assert_eq!(d.atk(v), 4000);
}
#[test]
fn t135_t136_halving_comes_last_and_rounds_up() {
    let mut s = table();
    let v = s.unit(0, "PIERCE");
    s.gear(0, "EQ", v);
    s.open(1, "HALF");
    assert_eq!(s.stats(v).atk, 1350);
    assert_eq!(crate::duel::stats::half(725), 363);
}
#[test]
fn t137_a_resolved_halving_freezes_the_number() {
    let mut s = table();
    let v = s.unit(0, "V4");
    let (u, x, a) = (s.hand(0, "UP"), s.hand(0, "XHALVE"), s.hand(0, "DOWN"));
    let mut d = s.duel();
    d.use_(u).calm().use_(x).calm();
    assert_eq!(d.atk(v), 1250);
    d.use_(a);
    assert_eq!(d.atk(v), 450);
}
#[test]
fn t152_equipped_before_or_after_halving() {
    let mut s = table();
    let v = s.unit(0, "V4");
    let (e, x) = (s.hand(0, "EQ"), s.hand(0, "XHALVE"));
    let mut d = s.clone().duel();
    d.use_(x).calm().use_(e).calm();
    assert_eq!(d.atk(v), 1450);
    let mut d = s.duel();
    d.use_(e).calm().use_(x).calm();
    assert_eq!(d.atk(v), 1100);
}
#[test]
fn t147_the_target_no_longer_fits() {
    let mut s = table();
    let (v, u, b) = (s.unit(0, "V4"), s.hand(0, "UP"), s.set(1, "BOOK"));
    let r = s.hand(0, "XRISE");
    let mut d = s.duel();
    d.use_(u).use_(b);
    assert!(!d.live.c(v).up);
    d.use_(r);
    assert_eq!(d.atk(v), 1500);
}
#[test]
fn a_negated_card_gives_nothing_and_bans_nothing() {
    let mut s = table();
    let (b, v) = (s.unit(1, "BANNER"), s.unit(1, "V4"));
    let r = s.hand(0, "REVIVE");
    s.grave(0, "V4");
    assert_eq!((s.stats(v).atk, s.clone().duel().may_use(r)), (1800, false));
    let mut t = s.clone();
    t.open(0, "DRAIN");
    assert_eq!(
        (t.stats(v).atk, t.stats(b).atk, t.duel().may_use(r)),
        (1500, 1000, true)
    );
    let c = s.hand(0, "CHALICE");
    let mut d = s.duel();
    d.use_(c).take(b);
    assert_eq!((d.atk(v), d.atk(b), d.may_use(r)), (1500, 1400, true));
}
