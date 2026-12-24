use super::play::*;
use crate::duel::*;

fn deck(code: &str) -> Vec<String> {
    vec![code.to_string(); 40]
}

#[test]
fn t003_opening_hand_is_the_top_five() {
    let mut main = deck("DRAW2");
    main[0] = "V4".into();
    let s = State::deal(book(), [&main, &main], [&[], &[]], 7, 0);
    let mut plain = State::empty(book(), 1, 0);
    plain.rng = Rng(7);
    for seat in 0..2u8 {
        let mut list: Vec<Uid> = main
            .iter()
            .map(|c| plain.add(seat, c, Zone::Deck))
            .collect();
        plain.rng.shuffle(&mut list);
        assert_eq!(
            s.p[seat as usize].hand,
            list.iter().rev().take(5).copied().collect::<Vec<_>>()
        );
        assert_eq!(s.p[seat as usize].deck, list[..35]);
    }
}
#[test]
fn t004_first_turn_has_no_draw_and_no_battle() {
    let mut s = State::deal(book(), [&deck("V4"), &deck("V4")], [&[], &[]], 1, 0);
    let (a, b) = (s.set(0, "TD1"), s.set(1, "TD1"));
    let mut d = s.duel();
    assert_eq!((d.live.stage, d.who(), d.held(0)), (Stage::Draw, 0, 5));
    assert!(d.may_use(a));
    d.end(Stage::Standby);
    assert_eq!((d.live.stage, d.who()), (Stage::Draw, 1));
    assert!(d.may_use(b));
    d.pass().end(Stage::Main1).pass();
    assert_eq!((d.live.stage, d.who()), (Stage::Main1, 0));
    assert!(!d.may_go(Stage::BattleStart) && d.may_go(Stage::End));
}
#[test]
fn t005_second_player_draws_and_may_battle() {
    let mut d = State::deal(book(), [&deck("V4"), &deck("V4")], [&[], &[]], 1, 0).duel();
    d.turn();
    assert_eq!(
        (d.live.turn, d.who(), d.held(1), d.live.stage),
        (2, 1, 6, Stage::Main1)
    );
    assert!(d.may_go(Stage::BattleStart));
}
#[test]
fn t007_no_battle_no_main_two() {
    let mut s = table();
    s.set(0, "TD1");
    let mut d = s.duel();
    d.end(Stage::End);
    assert_eq!(d.live.stage, Stage::End);
}
#[test]
fn t008_only_the_turn_player_trims_the_hand() {
    let mut s = table();
    let mine: Vec<Uid> = (0..8).map(|_| s.hand(0, "V8")).collect();
    for _ in 0..9 {
        s.hand(1, "V8");
    }
    let mut d = s.duel();
    d.end(Stage::End);
    assert_eq!((d.q().ask, d.who(), d.q().opts.len()), (Ask::Discard, 0, 8));
    d.take(mine[2]).take(mine[5]);
    assert_eq!((d.held(0), d.held(1), d.live.turn), (6, 10, 4));
    assert_eq!(
        (d.zone(mine[2]), d.zone(mine[5])),
        (Zone::Grave, Zone::Grave)
    );
}
#[test]
fn t011_no_turn_limit() {
    let mut s = State::empty(book(), 61, 0);
    for seat in 0..2 {
        for _ in 0..5 {
            s.add(seat, "V8", Zone::Deck);
        }
    }
    s.hand(0, "V4");
    let mut d = s.duel();
    d.turn();
    assert_eq!((d.live.turn, d.winner()), (62, None));
}
#[test]
fn t014_t015_empty_deck_loses_at_the_draw_not_before() {
    let mut s = table();
    s.p[0].deck.clear();
    s.hand(0, "V4");
    s.hand(1, "V4");
    let mut d = s.duel();
    assert_eq!(d.winner(), None);
    d.turn();
    assert_eq!((d.live.turn, d.winner()), (4, None));
    d.turn();
    assert_eq!((d.live.turn, d.winner()), (5, Some((1, Reason::Deck))));
    assert!(d.play(0).is_err());
}
#[test]
fn t030_next_phase_starts_open_with_the_turn_player() {
    let mut s = table();
    s.set(0, "TD1");
    s.set(1, "TD1");
    let mut d = s.duel();
    d.end(Stage::BattleStart);
    assert_eq!((d.who(), d.q().ask), (1, Ask::Respond));
    d.pass();
    assert_eq!(
        (d.live.stage, d.who(), d.q().ask),
        (Stage::BattleStart, 0, Ask::Act)
    );
}
#[test]
fn a_thousand_passing_duels_end_by_deck_out() {
    for seed in 0..1000 {
        let mut d = State::deal(
            book(),
            [&deck("V4"), &deck("V4")],
            [&[], &[]],
            seed,
            (seed % 2) as Seat,
        )
        .duel();
        while d.ask.is_some() {
            d.turn();
        }
        // Người đi sau rút trước nên cũng hết bài trước.
        assert_eq!(
            (d.live.turn, d.winner()),
            (72, Some(((seed % 2) as i8, Reason::Deck))),
            "hạt giống {seed}"
        );
    }
}
#[test]
fn both_fail_the_same_draw_is_a_tie() {
    let mut s = table();
    for p in &mut s.p {
        p.deck.truncate(1);
    }
    let (a, t) = (s.hand(0, "SHARE"), s.set(1, "SPILL"));
    let mut d = s.duel();
    d.use_(a).use_(t);
    assert_eq!(d.winner(), Some((-1, Reason::Deck)));
}
