//! Lỗi luật do lượt soát trên PR tìm ra.
use super::play::*;
use crate::duel::*;

fn wait(d: &mut Duel, to: Stage) {
    while d.live.stage != to {
        d.pass();
    }
}
#[test]
fn negating_an_effect_is_not_for_the_damage_step() {
    let mut s = table();
    s.p[0].deck.truncate(3);
    let (a, b) = (s.unit(0, "XAFTER"), s.unit(1, "V3"));
    let h = s.hand(1, "ASH");
    let n = s.set(1, "NOPE");
    let mut d = s.duel();
    d.hit(a, Some(b));
    wait(&mut d, Stage::DmgAfter);
    assert_eq!(d.links(), [a]);
    assert!(d.may_use(n) && !d.may_use(h), "DMG-2, DMG-5");
}
#[test]
fn a_late_return_keeps_the_pose() {
    let mut s = table();
    let (v, b) = (s.wall(1, "V4", true), s.hand(0, "LATER"));
    let mut d = s.duel();
    d.use_(b).calm();
    assert!(d.idle() && d.zone(v) == Zone::Out);
    d.end(Stage::End).calm();
    let c = d.live.c(v);
    assert!(c.zone == Zone::Monster && c.up && c.guard);
}
#[test]
fn a_card_whose_activation_was_negated_never_works() {
    let mut s = table();
    let (i, t, n) = (s.unit(0, "IGN"), s.set(1, "DRAIN"), s.set(0, "XMUTE2"));
    let mut d = s.duel();
    d.use_(i).use_(t).use_(n).calm();
    assert_eq!(d.lp(0), 8500);
}
#[test]
fn a_forced_draw_from_an_empty_deck_loses() {
    let mut s = table();
    s.p[0].deck.clear();
    let (a, b) = (s.unit(0, "XAFTER"), s.unit(1, "V3"));
    let mut d = s.duel();
    d.hit(a, Some(b));
    while d.ask.is_some() && !d.idle() {
        d.pass();
    }
    assert_eq!(d.winner().map(|w| w.0), Some(1));
}
#[test]
fn both_sides_of_a_coin_draw() {
    let mut s = table();
    let (c, h) = (s.hand(0, "COINDRAW"), s.hand(1, "ASH"));
    let mut d = s.clone().duel();
    d.use_(c);
    assert!(d.may_use(h), "NEG-12: mặt nào cũng rút");
    let c = s.hand(0, "FLIPCOIN");
    let mut d = s.duel();
    d.use_(c);
    assert!(d.idle(), "không mặt nào rút");
}
#[test]
fn a_hand_trigger_cannot_answer_a_counter_trap() {
    let mut s = table();
    let (i, h, n) = (s.hand(0, "IF4"), s.hand(0, "HANDWATCH"), s.set(1, "NOPE"));
    let mut d = s.duel();
    d.go(Act::Summon, i);
    d.use_(i);
    while !d.may_use(n) {
        d.pass();
    }
    d.use_(n);
    assert!(!d.may_use(h), "SS-2");
}
#[test]
fn an_attacker_that_may_not_attack_stops() {
    for at in [Stage::BattleStep, Stage::DmgStart] {
        let mut s = table();
        let (a, v) = (s.unit(0, "V4"), s.unit(1, "V3"));
        let f = s.set(
            1,
            if at == Stage::BattleStep {
                "FREEZE"
            } else {
                "FREEZE2"
            },
        );
        let mut d = s.duel();
        d.hit(a, Some(v));
        wait(&mut d, at);
        while !d.may_use(f) {
            d.pass();
        }
        d.use_(f).calm();
        assert!(d.idle() && !d.can(Act::Attack, a), "{at:?}");
        assert_eq!((d.zone(v), d.lp(1)), (Zone::Monster, 8000), "{at:?}");
    }
}
