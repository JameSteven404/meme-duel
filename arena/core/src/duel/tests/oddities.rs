//! Bước 15: token, đổi chủ, hẹn giờ, lựa chọn, tung xu, lá thắng.
use super::play::*;
use crate::duel::*;

#[test]
fn t125_equips_follow_a_stolen_monster() {
    let mut s = theirs();
    let v = s.unit(0, "V4");
    let (e, t) = (s.gear(0, "EQ", v), s.hand(1, "TAKE"));
    let mut d = s.duel();
    d.use_(t);
    assert_eq!((d.live.c(v).ctrl, d.live.c(e).ctrl, d.atk(v)), (1, 0, 2200));
}
#[test]
fn t127_t128_tokens() {
    let mut s = table();
    let (c, x, k) = (s.hand(0, "TOKENS"), s.hand(0, "XDOWN"), s.hand(0, "STRIP"));
    let mut d = s.duel();
    d.use_(c).calm();
    let t: Vec<Uid> = d.live.units(0).collect();
    assert!(!d.may_use(x), "chỉ có token thì không úp được gì");
    d.use_(k).take(t[0]);
    assert_eq!(
        (d.zone(t[0]), d.held(0), d.live.p[0].grave.len()),
        (Zone::Void, 1, 2)
    );
    let mut s = d.live.clone();
    let v = s.unit(1, "V4");
    let mut d = s.duel();
    d.use_(x);
    assert!(!d.live.c(v).up && d.live.c(t[1]).up);
}
#[test]
fn t129_t130_borrowed_until_the_end_phase() {
    let mut s = table();
    let (l, t) = (s.unit(1, "LINK2"), s.hand(0, "TAKE"));
    s.m(l).slot = 5;
    let mut d = s.duel();
    d.use_(t);
    assert!(d.live.c(l).ctrl == 0 && d.live.c(l).slot < 5);
    let mut full = d.live.clone();
    d.turn();
    assert!(d.live.c(l).ctrl == 1 && d.live.c(l).slot < 5);
    for _ in 0..5 {
        full.unit(1, "V4");
    }
    let mut d = full.duel();
    d.turn();
    assert_eq!(
        (d.zone(l), d.live.p[1].grave.contains(&l)),
        (Zone::Grave, true)
    );
}
#[test]
fn t148_whose_monster_was_destroyed() {
    let mut s = table();
    let (x, m) = (s.unit(1, "XREV"), s.unit(0, "XMINE"));
    let (t, h) = (s.hand(0, "TAKE"), s.set(1, "HIT"));
    let mut d = s.duel();
    d.use_(t).calm();
    d.end(Stage::End).use_(h).take(x);
    assert!(d.who() == 0 && d.may_use(m));
    d.pass();
    assert!(!d.may_use(x) && d.zone(x) == Zone::Grave);

    let mut s = table();
    let (x, h) = (s.unit(0, "XREV"), s.set(1, "HIT"));
    let mut d = s.duel();
    d.end(Stage::End).use_(h);
    assert!(d.who() == 0 && d.may_use(x));
}
#[test]
fn t150_holding_the_set_wins_at_once() {
    let mut s = table();
    s.hand(0, "XWIN1");
    s.set(1, "TD1");
    s.deck(0, "XWIN2");
    assert_eq!(
        s.at(Stage::Draw).duel().winner(),
        Some((0, Reason::WinCard))
    );

    let mut deck = vec!["V6".to_string(); 3];
    deck.extend(["XWIN1", "XWIN2"].map(String::from));
    let other = vec!["V6".to_string(); 5];
    let s = State::deal(book(), [&deck, &other], [&[], &[]], 1, 1);
    assert_eq!(s.duel().winner(), Some((0, Reason::WinCard)));

    let mut s = table();
    for seat in 0..2 {
        s.hand(seat, "XWIN1");
        s.deck(seat, "XWIN2");
    }
    let c = s.hand(0, "SHARE");
    let mut d = s.duel();
    d.use_(c);
    assert_eq!(d.winner(), Some((-1, Reason::WinCard)));
}
#[test]
fn later_choices_and_coins() {
    let mut s = table();
    let (a, e, f) = (
        s.hand(0, "SOON"),
        s.hand(0, "EITHER"),
        s.hand(0, "FLIPCOIN"),
    );
    let mut d = s.duel();
    d.use_(e);
    assert_eq!((d.q().ask, d.q().opts.len()), (Ask::Option, 2));
    d.play(1).unwrap();
    assert_eq!((d.lp(0), d.lp(1)), (8000, 7900));
    d.use_(f);
    assert!((d.lp(0), d.lp(1)) == (8100, 7900) || (d.lp(0), d.lp(1)) == (8000, 7800));
    let now = d.lp(0);
    d.use_(a);
    assert_eq!(d.lp(0), now);
    d.turn();
    assert_eq!(d.lp(0), now + 700);
}
#[test]
fn t160_each_player_chooses_from_their_own_hand() {
    let mut s = table();
    let c = s.hand(0, "XEACH");
    let (a, _) = (s.hand(0, "V4"), s.hand(0, "V3"));
    let (b, _) = (s.hand(1, "V4"), s.hand(1, "V3"));
    let mut d = s.duel();
    d.use_(c);
    assert!(d.who() == 0 && d.can(Act::Card, a) && !d.can(Act::Card, b));
    d.take(a);
    assert!(d.who() == 1 && d.can(Act::Card, b));
    d.take(b);
    assert_eq!(
        (d.zone(a), d.zone(b), d.held(0), d.held(1)),
        (Zone::Grave, Zone::Grave, 1, 1)
    );
}
#[test]
fn small_words() {
    let mut s = table();
    let (m, p) = (s.hand(0, "MILL3"), s.hand(0, "PEEK"));
    let (g, u) = (s.unit(1, "GLASS"), s.hand(0, "UP"));
    let w = s.hand(1, "V4");
    let mut d = s.duel();
    assert!(!d.may_use(u), "GLASS không bị đối thủ chọn làm mục tiêu");
    d.use_(m).calm();
    assert_eq!((d.live.p[0].grave.len(), d.live.p[0].deck.len()), (4, 17));
    d.use_(p);
    assert!(d
        .news()
        .iter()
        .any(|e| e.fact == Fact::Shown && e.card == Some(d.live.obj(w))));
    assert_eq!(d.zone(g), Zone::Monster);
}
