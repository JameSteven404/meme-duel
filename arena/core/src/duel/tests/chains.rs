use super::play::*;
use crate::duel::*;

#[test]
fn t010_trap_in_the_draw_phase() {
    let mut s = table();
    let t = s.set(1, "TD1");
    s.set(0, "TD1");
    let mut d = s.at(Stage::Draw).duel();
    d.calm();
    d.end(Stage::Standby).use_(t).calm();
    assert_eq!(
        (d.held(1), d.live.stage, d.who(), d.q().ask),
        (1, Stage::Draw, 0, Ask::Act)
    );
}
#[test]
fn t012_burn_ends_the_duel_at_once() {
    let mut s = table();
    s.p[1].lp = 1000;
    let b = s.hand(0, "BURN");
    let mut d = s.duel();
    d.use_(b);
    assert_eq!((d.winner(), d.lp(1)), (Some((0, Reason::Lp)), 0));
}
#[test]
fn t013_both_at_zero_is_a_draw() {
    let mut s = table();
    (s.p[0].lp, s.p[1].lp) = (1000, 1000);
    let b = s.set(0, "BOTHBURN");
    let mut d = s.duel();
    d.use_(b);
    assert_eq!(d.winner(), Some((-1, Reason::Lp)));
}
#[test]
fn t016_t017_a_fixed_draw_needs_the_cards_at_activation_only() {
    let mut s = table();
    s.p[0].deck.truncate(1);
    let a = s.hand(0, "DRAW2");
    s.hand(0, "V4");
    assert!(!s.duel().may_use(a));
    let mut s = table();
    s.p[0].deck.truncate(2);
    let (a, b) = (s.hand(0, "DRAW2"), s.set(0, "TD1"));
    let mut d = s.duel();
    d.use_(a);
    assert_eq!(d.who(), 0, "ghế 1 không có gì để đáp");
    d.use_(b);
    assert_eq!((d.winner(), d.held(0)), (Some((1, Reason::Deck)), 1));
}
#[test]
fn t018_t019_paying_life() {
    for (lp, legal) in [(1000, true), (900, false)] {
        let mut s = table();
        s.p[0].lp = lp;
        let t = s.set(0, "DRAIN");
        s.unit(1, "IF4");
        let mut d = s.duel();
        assert_eq!(d.may_use(t), legal);
        if legal {
            d.use_(t);
            assert_eq!((d.winner(), d.lp(0)), (Some((1, Reason::Lp)), 0));
        }
    }
}
#[test]
fn t027_chain_to_your_own_link() {
    let mut s = table();
    let (shot, t) = (s.hand(0, "SHOT"), s.set(0, "TD1"));
    let mut d = s.duel();
    d.use_(t).use_(shot);
    assert_eq!(
        (d.held(0), d.zone(t), d.zone(shot)),
        (1, Zone::Grave, Zone::Grave)
    );
}
#[test]
fn t029_acting_before_the_end_keeps_the_phase_open() {
    let mut s = table();
    let (v, t) = (s.hand(0, "V4"), s.set(1, "TD1"));
    let mut d = s.duel();
    d.end(Stage::End).use_(t).calm();
    assert_eq!((d.live.stage, d.held(1)), (Stage::Main1, 1));
    assert!(d.can(Act::Summon, v));
}
#[test]
fn t032_quick_play_from_hand_in_the_battle_phase() {
    let mut s = table();
    let (shot, t) = (s.hand(0, "SHOT"), s.set(1, "TD1"));
    let mut d = s.duel();
    d.end(Stage::BattleStart).calm();
    assert_eq!(d.live.stage, Stage::BattleStart);
    d.use_(shot).calm();
    assert_eq!(d.zone(t), Zone::Grave);
}
#[test]
fn t040_t041_speeds() {
    let mut s = table();
    let (a, t, n) = (s.hand(0, "DRAW2"), s.set(1, "TD1"), s.set(1, "NOPE"));
    let mut d = s.duel();
    d.use_(a).use_(t).use_(n);
    assert_eq!(
        (d.held(0), d.held(1), d.zone(t), d.zone(n)),
        (2, 0, Zone::Grave, Zone::Grave)
    );
    let mut s = table();
    let (a, n, t, m) = (
        s.hand(0, "DRAW2"),
        s.set(1, "NOPE"),
        s.set(0, "TD1"),
        s.set(0, "NOPE"),
    );
    let mut d = s.duel();
    d.use_(a).use_(n);
    assert!(!d.may_use(t));
    d.use_(m);
    assert_eq!((d.held(0), d.zone(n)), (2, Zone::Grave));
}
#[test]
fn t053_cost_is_never_refunded() {
    let mut s = table();
    s.p[0].lp = 3000;
    let (t, n) = (s.set(0, "DRAIN"), s.set(1, "NOPE"));
    let mut d = s.duel();
    d.use_(t).use_(n);
    assert_eq!((d.lp(0), d.zone(t)), (2000, Zone::Grave));
}
#[test]
fn t057_t058_searching() {
    let mut s = table();
    let a = s.hand(0, "SEARCHDRAW");
    s.hand(0, "V4");
    assert!(!s.duel().may_use(a));
    let run = || {
        let mut s = table();
        s.p[0].deck.truncate(8);
        let a = s.hand(0, "SEARCHDRAW");
        let four = [s.deck(0, "V4"), s.deck(0, "V4B")];
        let before = s.p[0].deck.clone();
        let mut d = s.duel();
        d.use_(a);
        assert_eq!((d.q().ask, d.q().opts.len()), (Ask::Pick, 2));
        d.take(four[1]);
        assert_eq!(
            (d.held(0), d.live.p[0].deck.len(), d.zone(four[1])),
            (2, 8, Zone::Hand)
        );
        assert_ne!(d.live.p[0].deck[..], before[..8], "phải xáo lại");
        d.live.p[0].hand.clone()
    };
    assert_eq!(run(), run());
}
#[test]
fn t064_no_limit_means_no_limit() {
    let mut s = table();
    let a: Vec<Uid> = (0..3).map(|_| s.hand(0, "DRAW2")).collect();
    let mut d = s.duel();
    for u in a {
        d.use_(u);
    }
    assert_eq!(d.held(0), 6);
}
#[test]
fn t066_t068_continuous_must_survive_but_a_normal_spell_need_not() {
    for (code, cards) in [("ENTRY", 0), ("DRAW2", 2)] {
        let mut s = table();
        let (a, shot) = (s.hand(0, code), s.set(1, "SHOT"));
        let mut d = s.duel();
        d.use_(a).use_(shot);
        assert_eq!(
            (d.lp(0), d.held(0), d.zone(a)),
            (8000, cards, Zone::Grave),
            "{code}"
        );
    }
}
#[test]
fn t067_negated_activation_leaves_the_field() {
    let mut s = table();
    let (a, n) = (s.hand(0, "ENTRY"), s.set(1, "NOPE"));
    let mut d = s.duel();
    d.use_(a).use_(n);
    assert_eq!((d.lp(0), d.zone(a)), (8000, Zone::Grave));
}
#[test]
fn t119_t120_t121_t122_set_cards_and_quick_plays() {
    let mut s = table();
    let (t, q, n) = (s.hand(0, "TD1"), s.hand(0, "SHOT"), s.hand(0, "DRAW2"));
    let (mine, prey) = (s.hand(1, "SHOT"), s.set(1, "TD1"));
    s.hand(0, "V8");
    let mut d = s.duel();
    assert!(!d.may_use(t) && d.may_use(q));
    for u in [t, q, n] {
        d.go(Act::Set, u).calm();
    }
    assert!(!d.may_use(t) && !d.may_use(q) && d.may_use(n));
    d.end(Stage::End);
    assert!(
        !d.live.can(1, mine, 0, None),
        "tay của ghế 1 không dùng được trong lượt ghế 0"
    );
    while d.live.turn == 3 {
        d.pass();
    }
    assert_eq!((d.live.turn, d.live.stage, d.who()), (4, Stage::Draw, 1));
    d.pass();
    assert_eq!(d.who(), 0);
    assert!(d.may_use(t) && d.may_use(q) && !d.may_use(n));
    d.use_(q).take(prey).calm();
    assert_eq!(d.zone(prey), Zone::Grave);
}
#[test]
fn t123_a_full_row_still_takes_a_field_spell() {
    let mut s = table();
    for _ in 0..5 {
        s.set(0, "TD1");
    }
    let (a, f, g) = (s.hand(0, "DRAW2"), s.hand(0, "FIELD"), s.hand(0, "FIELD"));
    let mut d = s.duel();
    assert!(!d.may_use(a) && !d.can(Act::Set, a) && d.may_use(f));
    d.use_(f).calm();
    assert_eq!(d.zone(f), Zone::Ground);
    d.use_(g).calm();
    assert_eq!((d.zone(f), d.zone(g)), (Zone::Grave, Zone::Ground));
}
#[test]
fn fet11_no_reply_covers_one_link() {
    let mut s = table();
    let (h, t) = (s.hand(0, "HUSH"), s.set(1, "TD1"));
    let mine = s.set(0, "TD1");
    let mut d = s.duel();
    d.use_(h);
    assert_eq!(d.who(), 0);
    d.use_(mine);
    assert_eq!(d.who(), 1);
    assert!(d.may_use(t));
}
#[test]
fn a_duel_reopened_in_the_middle_of_a_chain_is_the_same() {
    let mut s = table();
    let (a, t, n) = (s.hand(0, "SEARCHDRAW"), s.set(1, "TD1"), s.set(1, "NOPE"));
    s.deck(0, "V4");
    s.deck(0, "V4B");
    let first = s.clone();
    let mut d = s.duel();
    d.use_(a).use_(t);
    let mut again = Duel::at(first);
    for i in d.moves.clone() {
        again.play(i as usize).unwrap();
    }
    assert_eq!((&d.live, &d.ask), (&again.live, &again.ask));
    d.use_(n);
    again.use_(n);
    assert_eq!((&d.live, &d.ask), (&again.live, &again.ask));
}
#[test]
fn costs_and_effects_remember_the_attack_of_what_left() {
    let mut s = table();
    let (a, v) = (s.hand(0, "SHY"), s.hand(0, "V8"));
    let (b, w) = (s.hand(0, "REAP"), s.unit(1, "V4"));
    let mut d = s.duel();
    d.use_(b).calm();
    assert_eq!((d.lp(0), d.zone(w)), (9500, Zone::Grave));
    d.use_(a).calm();
    assert_eq!((d.lp(1), d.zone(v)), (5000, Zone::Grave));
}
#[test]
fn spells_and_traps_leave_after_the_whole_chain() {
    // Câu hỏi 8 của bản thiết kế, đã đối chiếu với ocgcore.
    let mut s = table();
    let (a, b) = (s.hand(0, "DRAW2"), s.set(0, "TD1"));
    let mut d = s.duel();
    d.use_(a).use_(b).calm();
    let kinds: Vec<String> = d
        .view(0)
        .events
        .iter()
        .filter(|e| e.kind == "resolved" || e.kind == "moved" && e.card.zone == "grave")
        .map(|e| e.kind.clone())
        .collect();
    assert_eq!(kinds, ["resolved", "resolved", "moved", "moved"]);
}
