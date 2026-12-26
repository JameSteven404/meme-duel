//! Quyết định khi mục tiêu là đủ năm mảnh trong tay.
use super::stage;
use crate::duel::*;

fn chosen(d: &Duel, level: u8) -> Opt {
    d.q().opts[choose(d, level).unwrap()]
}

fn four() -> State {
    let mut s = stage(3);
    for code in ["X2", "X4", "X1", "X5"] {
        s.hand(0, code);
    }
    s
}

#[test]
fn recover_the_fifth_piece_before_a_stronger_monster() {
    // Q13 rút gọn từ hạt 20.265.666, sau 273 lệnh khi gặp bộ Phong Ấn còn lại.
    for (spell, ask) in [
        ("Q13", Ask::Target),
        ("TL-03", Ask::Pick),
        ("CP44", Ask::Target),
    ] {
        let mut s = four();
        let last = match spell {
            "Q13" => {
                s.grave(0, "TG-E3");
                s.grave(0, "X3")
            }
            "TL-03" => {
                s.deck(0, "TG-09");
                s.deck(0, "X3")
            }
            _ => {
                s.unit(0, "TG-09");
                s.unit(0, "X3")
            }
        };
        let source = s.hand(0, spell);
        let mut d = s.duel();
        for level in [1, 2, 3] {
            let op = chosen(&d, level);
            assert_eq!(
                (op.act, op.card),
                (Act::Activate, Some(source)),
                "{spell} mã {level}"
            );
        }
        d.use_(source).calm();
        assert_eq!(d.q().ask, ask);
        for level in [1, 2, 3] {
            assert_eq!(chosen(&d, level).card, Some(last), "{spell} mã {level}");
        }
        d.take(last).calm();
        assert_eq!(d.base.over, Some((0, Reason::WinCard)));
    }
}

#[test]
fn spare_the_only_piece_but_allow_a_forced_cost() {
    for spare in [false, true] {
        let mut s = four();
        s.deck(0, "X3");
        let spell = s.hand(0, "PT30");
        let free = spare.then(|| s.hand(0, "TG-09"));
        let mut d = s.duel();
        d.use_(spell);
        assert_eq!(d.q().ask, Ask::Cost);
        for level in [1, 2, 3] {
            let op = chosen(&d, level);
            assert_eq!(op.act, Act::Card);
            if spare {
                assert_eq!(op.card, free);
            }
            let mut copy = d.clone();
            copy.take(op.card.unwrap());
        }
    }
}

#[test]
fn a_lone_piece_is_a_playable_monster() {
    let mut s = stage(3);
    let piece = s.hand(0, "X1");
    let d = s.duel();
    for level in [1, 2, 3] {
        let op = chosen(&d, level);
        assert_eq!(op.card, Some(piece));
        assert!(matches!(op.act, Act::Summon | Act::Set));
    }
}

#[test]
fn hidden_cards_and_draw_order_cannot_change_a_seal_decision() {
    let mut s = four();
    s.deck(0, "X3");
    s.deck(0, "TG-09");
    let spell = s.hand(0, "TL-03");
    let wall = s.wall(1, "PK8", false);
    let hidden = s.hand(1, "TG-09");
    let d = s.duel();
    let mut other = d.clone();
    for b in [&mut other.live, &mut other.base] {
        b.m(wall).print = b.r.print("X1");
        b.m(hidden).print = b.r.print("X3");
        for side in &mut b.p {
            side.deck.reverse();
        }
        b.rng = Rng(!b.rng.0);
    }
    for in_hand in [true, false] {
        let mut a = d.clone();
        let mut b = other.clone();
        if !in_hand {
            a.use_(spell).calm();
            b.use_(spell).calm();
        }
        assert_eq!(a.view(0), b.view(0));
        for level in 0..=3 {
            assert_eq!(choose(&a, level), choose(&b, level));
        }
    }
}

#[test]
fn spend_a_piece_if_it_is_the_only_way_to_survive() {
    for low in [false, true] {
        let mut s = four();
        s.deck(0, "X3");
        s.unit(1, "TG-09");
        s.p[0].lp = if low { 1200 } else { 8000 };
        let d = s.duel();
        for level in [1, 2, 3] {
            let op = chosen(&d, level);
            assert_eq!(op.act == Act::Set, low, "mã {level} LP {}", d.live.p[0].lp);
        }
    }
}

#[test]
fn keep_four_when_another_monster_can_cover_the_field() {
    let mut s = four();
    s.deck(0, "X3");
    let cover = s.hand(0, "CP14");
    s.unit(1, "TG-09");
    s.p[0].lp = 1200;
    let d = s.duel();
    for level in [1, 2, 3] {
        let pick = chosen(&d, level);
        assert_eq!((pick.card, pick.act), (Some(cover), Act::Set), "mã {level}");
    }
}

#[test]
fn search_for_the_spell_that_reaches_the_missing_piece() {
    for grave in [false, true] {
        let mut s = four();
        let finder = s.hand(0, "TG-08");
        let fetch = s.deck(0, "TL-03");
        let recall = s.deck(0, "Q13");
        s.deck(0, "PN26");
        s.deck(0, "CP44");
        if grave {
            s.grave(0, "X3");
        } else {
            s.deck(0, "X3");
        }
        let mut d = s.duel();
        d.go(Act::Summon, finder);
        d.use_(finder).calm();
        assert_eq!(d.q().ask, Ask::Pick);
        for level in [1, 2] {
            let mut copy = d.clone();
            let target = if grave { recall } else { fetch };
            assert_eq!(
                chosen(&copy, level).card,
                Some(target),
                "mã {level} mộ {grave}"
            );
            copy.take(target);
            for _ in 0..12 {
                if copy.base.over.is_some() {
                    break;
                }
                copy.play(choose(&copy, level).unwrap()).unwrap();
            }
            assert_eq!(copy.base.over, Some((0, Reason::WinCard)));
        }
    }
}

#[test]
fn a_piece_can_deal_the_winning_blow() {
    let mut s = four();
    s.p[1].lp = 1300;
    s.deck(0, "X3");
    let d = s.duel();
    for level in [1, 2, 3] {
        let mut copy = d.clone();
        let op = chosen(&copy, level);
        assert_eq!(op.act, Act::Summon, "mã {level}");
        assert_eq!(copy.live.row(op.card.unwrap()).code, "X1");
        for _ in 0..16 {
            if copy.base.over.is_some() {
                break;
            }
            copy.play(choose(&copy, level).unwrap()).unwrap();
        }
        assert_eq!(copy.base.over, Some((0, Reason::Lp)));
    }
}

#[test]
fn an_incomplete_set_cannot_borrow_the_other_players_cards() {
    let deal = |other: [&str; 4]| {
        let mut s = stage(3);
        s.hand(0, "X1");
        for code in other {
            s.hand(1, code);
        }
        s.duel()
    };
    let a = deal(["X2", "X3", "X4", "X5"]);
    let b = deal(["CP14", "TG-09", "TG-08", "CP7"]);
    assert_eq!(a.view(0), b.view(0));
    assert_ne!(a.view(1), b.view(1));
    for level in 0..=3 {
        assert_eq!(choose(&a, level), choose(&b, level), "mã {level}");
    }
}

#[test]
fn keep_a_wall_and_return_the_monster_that_can_search_again() {
    let mut s = stage(3);
    for code in ["X1", "X2", "X3", "X4", "X5", "PN26"] {
        s.deck(0, code);
    }
    let wall = s.unit(0, "CP14");
    let finder = s.unit(0, "TG-08");
    let bounce = s.hand(0, "CP44");
    let mut d = s.duel();
    d.use_(bounce);
    assert_eq!(d.q().ask, Ask::Target);
    for level in [1, 2] {
        assert_eq!(chosen(&d, level).card, Some(finder));
    }
    d.take(finder).calm();
    assert_eq!(d.live.c(wall).zone, Zone::Monster);
    assert_eq!(d.live.c(finder).zone, Zone::Hand);
}

#[test]
fn seek_recurring_protection_before_the_hand_is_ready() {
    let mut s = stage(3);
    for code in ["X1", "X2", "X3", "X4", "X5", "CP44", "Q13"] {
        s.deck(0, code);
    }
    let shield = s.deck(0, "PN26");
    let finder = s.hand(0, "TG-08");
    let mut d = s.duel();
    d.go(Act::Summon, finder).use_(finder).calm();
    assert_eq!(d.q().ask, Ask::Pick);
    for level in [1, 2] {
        assert_eq!(chosen(&d, level).card, Some(shield));
    }
}
