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
/// Bị cấm đánh ở Battle Step thì đòn dừng; đã vào Damage Step thì vẫn tính sát thương (DMG-12, DB 8033).
#[test]
fn an_attacker_that_may_not_attack_stops() {
    for (at, end) in [
        (Stage::BattleStep, (Zone::Monster, 8000)),
        (Stage::DmgStart, (Zone::Grave, 7500)),
    ] {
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
        assert_eq!((d.zone(v), d.lp(1)), end, "{at:?}");
    }
}
/// Phim cần biết vì sao một mắt xích không chạy.
#[test]
fn each_link_says_how_it_ended() {
    let ends = |d: &Duel| -> Vec<(i32, String)> {
        d.view(0)
            .events
            .iter()
            .filter(|e| e.kind == "resolved")
            .map(|e| (e.n, e.why.clone()))
            .collect()
    };
    let told = |list: &[(i32, &str)]| -> Vec<(i32, String)> {
        list.iter().map(|(n, w)| (*n, w.to_string())).collect()
    };
    let mut s = table();
    let (a, n) = (s.hand(0, "DRAW2"), s.set(1, "NOPE"));
    let mut d = s.duel();
    d.use_(a).use_(n);
    assert_eq!(ends(&d), told(&[(2, "applied"), (1, "negated")]));

    let mut s = table();
    let (i, t) = (s.unit(0, "IGN"), s.open(1, "DRAIN"));
    let mut d = s.duel();
    d.use_(i).calm();
    assert!(d.zone(t) == Zone::Support);
    assert_eq!(ends(&d), told(&[(1, "muted")]));

    let mut s = table();
    let (v, u, b) = (s.unit(0, "V4"), s.hand(0, "UP"), s.set(1, "BLINK"));
    let mut d = s.duel();
    d.use_(u).use_(b).calm();
    assert!(d.zone(v) == Zone::Monster);
    assert_eq!(ends(&d), told(&[(2, "applied"), (1, "lost")]));

    // Làm được một nửa thì vẫn là có làm.
    let mut s = table();
    let h = s.hand(0, "HALFWAY");
    let mut d = s.duel();
    d.use_(h).calm();
    assert_eq!((d.held(0), ends(&d)), (1, told(&[(1, "applied")])));

    // Vô hiệu được rồi, vế "nếu" sau đó không đạt thì mắt xích vẫn là có làm.
    let mut s = table();
    let (a, n) = (s.hand(0, "DRAW2"), s.set(1, "NOPEIF"));
    let mut d = s.duel();
    d.use_(a).use_(n);
    assert_eq!(ends(&d), told(&[(2, "applied"), (1, "negated")]));

    // Đòn kết liễu cũng là một mắt xích đã giải.
    let mut s = table();
    let b = s.hand(0, "BURN");
    s.p[1].lp = 500;
    let mut d = s.duel();
    d.use_(b).calm();
    assert_eq!(ends(&d), told(&[(1, "applied")]));
    assert_eq!(d.view(0).winner, 0);
}
#[test]
fn a_new_turn_is_told() {
    let mut d = table().duel();
    let now = d.view(1).turn;
    d.turn();
    let told = |d: &Duel| {
        d.view(1)
            .events
            .iter()
            .any(|e| e.kind == "enter" && e.why == "draw")
    };
    assert_eq!(d.view(1).turn, now + 1);
    assert!(told(&d));
}
