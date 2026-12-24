//! Bước 7: thứ tự kích hoạt, lỡ thời điểm, việc trong chặng.
use super::play::*;
use crate::duel::*;
use Act::*;

fn counts(d: &Duel) -> Vec<(Uid, u8)> {
    d.live.counters.iter().map(|c| (c.0.uid, c.2)).collect()
}
#[test]
fn t009_the_hand_limit_gives_exactly_one_chain() {
    let mut s = table();
    for _ in 0..5 {
        s.hand(0, "V6");
    }
    let (a, b) = (s.hand(0, "GYIF"), s.hand(0, "GYIF"));
    let mut d = s.duel();
    d.end(Stage::End);
    assert_eq!((d.q().ask, d.live.stage), (Ask::Discard, Stage::HandLimit));
    d.take(a);
    assert_eq!(d.q().ask, Ask::Trigger);
    d.use_(a);
    assert_eq!(
        (d.q().ask, d.live.stage, d.held(0)),
        (Ask::Discard, Stage::TurnEnd, 7)
    );
    d.take(b);
    assert_eq!((d.live.turn, d.held(0), d.zone(b)), (4, 6, Zone::Grave));
}
#[test]
fn t039_the_draw_came_last_so_the_summon_is_missed() {
    let mut s = table();
    let a = s.hand(0, "SUMMDRAW");
    let w = s.hand(0, "WHEN4");
    s.set(1, "TORRENT");
    let mut d = s.duel();
    d.use_(a);
    assert!(d.idle() && d.held(0) == 1 && d.zone(w) == Zone::Monster);
}
#[test]
fn t042_one_new_chain_turn_player_first() {
    let mut s = table();
    let (a, b, w) = (s.unit(0, "GYIF"), s.unit(1, "GYIF"), s.hand(0, "WIPE"));
    let mut d = s.duel();
    d.use_(w);
    assert_eq!((d.who(), d.q().ask), (0, Ask::Trigger));
    d.use_(a);
    assert_eq!((d.who(), d.links()), (1, vec![a]));
    d.use_(b);
    let order: Vec<u8> = d
        .news()
        .iter()
        .filter_map(|e| {
            if let Fact::Resolved { link, .. } = e.fact {
                Some(link)
            } else {
                None
            }
        })
        .collect();
    assert_eq!((order, d.held(0), d.held(1)), (vec![2, 1], 1, 1));
}
#[test]
fn t043_mandatory_before_optional() {
    let mut s = table();
    let w = s.hand(0, "WIPE");
    let (ma, oa) = (s.unit(0, "GYMUST"), s.unit(0, "GYIF"));
    let (mb, ob) = (s.unit(1, "GYMUST"), s.unit(1, "GYIF"));
    let mut d = s.duel();
    d.use_(w);
    assert_eq!((d.who(), d.links()), (0, vec![ma, mb]));
    d.use_(oa);
    assert_eq!((d.who(), d.links()), (1, vec![ma, mb, oa]));
    d.use_(ob);
    assert_eq!((d.lp(0), d.lp(1), d.held(0), d.held(1)), (8200, 8200, 1, 1));
}
#[test]
fn t044_hidden_triggers_come_after_public_ones() {
    let mut s = table();
    let (h, i, t) = (s.hand(0, "HANDWATCH"), s.hand(0, "IF4"), s.set(1, "TD1"));
    let mut d = s.duel();
    d.go(Summon, i);
    assert!(d.q().ask == Ask::Trigger && d.may_use(i) && !d.may_use(h));
    d.use_(i);
    assert!(d.who() == 1 && d.may_use(t));
    d.pass();
    assert!(d.who() == 0 && d.may_use(h));
    d.use_(h).calm();
    assert_eq!((d.zone(h), d.held(0)), (Zone::Monster, 1));
}
#[test]
fn t045_a_hand_trigger_can_start_the_chain() {
    let mut s = table();
    let (v, h, t) = (s.hand(0, "V4"), s.hand(0, "HANDWATCH"), s.set(1, "TORRENT"));
    let mut d = s.duel();
    d.go(Summon, v).use_(h).use_(t);
    assert_eq!((d.zone(v), d.zone(h)), (Zone::Grave, Zone::Monster));
}
#[test]
fn t046_t047_tributed_for_a_summon() {
    for (code, asked) in [("GYWHEN", false), ("GYIF", true)] {
        let mut s = table();
        let (g, v) = (s.unit(0, code), s.hand(0, "V6"));
        let mut d = s.duel();
        d.go(Summon, v);
        assert_eq!((d.zone(v), d.may_use(g)), (Zone::Monster, asked), "{code}");
    }
}
#[test]
fn t048_destroyed_in_the_middle_of_a_chain() {
    for (code, asked) in [("GYWHEN", false), ("GYIF", true)] {
        // Mắt xích 1 rút một lá, hoặc mất mục tiêu nên không làm gì: cả hai đều làm lỡ thời điểm.
        for first in ["TD1", "UP"] {
            let mut s = table();
            let (g, t, h) = (s.unit(0, code), s.set(1, first), s.set(0, "HIT"));
            let mut d = s.duel();
            d.end(Stage::End).use_(t).use_(h);
            assert_eq!(
                (d.zone(g), d.may_use(g)),
                (Zone::Grave, asked),
                "{code} {first}"
            );
        }
    }
}
#[test]
fn t049_it_moved_again_before_it_could_answer() {
    let mut s = table();
    let (g, b, h) = (s.unit(0, "GYIF"), s.hand(0, "XBATH"), s.set(1, "HIT"));
    s.grave(1, "V4");
    let mut d = s.duel();
    d.use_(b).use_(h);
    assert!(d.idle() && d.zone(g) == Zone::Out && d.held(0) == 0);
}
#[test]
fn t050_one_wipe_is_one_event_and_a_set_card_hears_nothing() {
    for up in [true, false] {
        let mut s = table();
        let w = s.hand(0, "WIPE");
        let x = if up {
            s.open(1, "XCOUNT")
        } else {
            s.set(1, "XCOUNT")
        };
        for _ in 0..3 {
            s.unit(1, "V4");
        }
        let mut d = s.duel();
        d.use_(w);
        assert_eq!(counts(&d), if up { vec![(x, 1)] } else { vec![] });
    }
}
#[test]
fn t092_destroyed_face_down_is_not_flipped() {
    let mut s = table();
    let (w, f) = (s.hand(0, "WIPE"), s.wall(1, "FLIPKILL", false));
    let v = s.unit(0, "V4");
    let mut d = s.duel();
    d.use_(w);
    assert!(d.idle() && d.zone(f) == Zone::Grave && d.zone(v) == Zone::Grave);
}
#[test]
fn t141_an_endless_loop_is_called_off() {
    let mut s = table();
    for _ in 0..4 {
        s.unit(0, "V4");
    }
    let x = s.hand(0, "XLOOP");
    let first = s.clone();
    let mut d = s.duel();
    d.go(Summon, x);
    assert_eq!(d.winner(), Some((-1, Reason::Aborted)));
    let mut again = Duel::at(first);
    for i in &d.moves {
        again.play(*i as usize).unwrap();
    }
    assert!((again.steps, &again.live) == (d.steps, &d.live));
}
#[test]
fn t142_phase_effects_are_choices_not_triggers() {
    let mut s = table();
    let (a, b) = (s.unit(0, "XENDMAY"), s.unit(1, "XENDMUST"));
    let mut d = s.at(Stage::End).duel();
    assert!(d.idle() && d.may_use(a));
    d.end(Stage::HandLimit);
    assert!(d.who() == 1 && d.may_use(b));
    d.pass();
    assert_eq!((d.lp(1), d.live.stage, d.who()), (8300, Stage::End, 0));
    assert!(d.may_use(a));
    d.use_(a);
    assert_eq!((d.held(0), d.lp(1), d.live.turn), (1, 8300, 4));
}
#[test]
fn t143_a_cost_does_not_join_the_chain_it_pays_for() {
    let mut s = table();
    let (x, g) = (s.hand(0, "XPAY"), s.hand(0, "GYIF"));
    s.hand(0, "V8");
    let mut d = s.duel();
    d.go(Summon, x).use_(x).take(g);
    assert!(d.q().ask == Ask::Trigger && d.links().is_empty() && d.may_use(g));
    assert_eq!(d.lp(0), 8500);
}
#[test]
fn t144_one_self_summoner_from_the_hand_per_chain() {
    let mut s = table();
    let (v, a, b) = (
        s.hand(0, "V4"),
        s.hand(0, "HANDWATCH"),
        s.hand(0, "HANDWATCH"),
    );
    let mut d = s.duel();
    d.go(Summon, v).use_(a);
    assert!(d.idle());
    assert_eq!((d.zone(a), d.zone(b)), (Zone::Monster, Zone::Hand));
}
#[test]
fn t163_whoever_controls_it_then_may_use_it() {
    let mut s = table();
    s.unit(0, "V4");
    let (i, c, x) = (s.grave(0, "IF4"), s.set(0, "CALL"), s.set(1, "XGRAB"));
    let mut d = s.duel();
    d.end(Stage::End).use_(x).use_(c).take(i);
    while matches!(d.q().ask, Ask::Slot | Ask::Stance) {
        d.play(0).unwrap();
    }
    assert_eq!((d.live.c(i).ctrl, d.who(), d.q().ask), (1, 1, Ask::Trigger));
    d.use_(i);
    assert_eq!((d.held(0), d.held(1)), (0, 1));
}
#[test]
fn t006_a_hand_trap_works_on_the_first_turn() {
    let mut s = table();
    s.turn = 1;
    let (i, h) = (s.hand(0, "IF4"), s.hand(1, "VEIL"));
    let mut d = s.duel();
    d.go(Summon, i).use_(i);
    assert!(d.who() == 1 && d.may_use(h));
    d.use_(h);
    assert_eq!((d.held(0), d.zone(h)), (0, Zone::Grave));
}
