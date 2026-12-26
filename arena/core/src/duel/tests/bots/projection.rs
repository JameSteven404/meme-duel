//! Bài kín và mã cấp phát nội bộ không được ảnh hưởng tới cách chọn.
use super::stage;
use crate::duel::*;

fn rename_hidden_pair(s: &mut State, who: Seat, h: usize, j: usize) {
    let p = &mut s.p[who as usize];
    let x = p.hand[h];
    let y = p.deck[j];
    s.cards.swap(x.0 as usize, y.0 as usize);
    p.hand[h] = y;
    p.deck[j] = x;
}

/// Hai bộ có thể chia cùng năm lá cho máy nhưng gán các Uid khác nhau
/// cho tay và chồng rút của đối thủ. Thông tin đó không thuộc góc nhìn của máy.
#[test]
fn hidden_deal_ids_cannot_steer_the_rollout() {
    let pair =
        ["phong-an", "ai-hoi"].map(|id| pool().decks.iter().find(|d| d.id == id).unwrap().clone());
    let begin = |seed| Duel::start(&pool().rules, &pair, seed, 0, false);
    let a = begin(93879);
    let b = begin(334262);
    assert_eq!(a.q().seat, 0);
    assert_eq!(a.q().ask, Ask::Act);
    assert_eq!(a.ask, b.ask);
    assert_eq!(a.view(0), b.view(0));
    assert_ne!(a.view(1), b.view(1));
    let check = |other: &Duel| {
        for level in 0..=3 {
            assert_eq!(choose(&a, level), choose(other, level), "mã {level}");
        }
        for seed in [0, 1, 17, 1 << 32] {
            let model = |d: &Duel| {
                let w = imagine(&d.base, 0, seed);
                let p = &w.p[1];
                let names = |v: &[Uid]| v.iter().map(|&u| w.c(u).print).collect::<Vec<_>>();
                (names(&p.hand), names(&p.deck), names(&p.extra))
            };
            assert_eq!(model(&a), model(other), "hạt giả {seed}");
        }
    };
    check(&b);

    // Giữ cả thứ tự tên trên tay, trong bộ và xúc xắc. Chỉ đổi mã nội bộ
    // giữa một lá trên tay và một lá trong bộ, cùng mọi tham chiếu của chúng.
    let mut renamed = a.clone();
    for s in [&mut renamed.base, &mut renamed.live] {
        rename_hidden_pair(s, 1, 0, 20);
    }
    assert_eq!(a.view(0), renamed.view(0));
    assert_eq!(a.view(1), renamed.view(1));
    assert_eq!(a.ask, renamed.ask);
    check(&renamed);
}

/// Khi X2 nằm ở hai nơi khác nhau bên đối thủ, người cầm bốn
/// mảnh còn lại ở ghế 1 vẫn nhận đúng cùng một câu hỏi.
#[test]
fn a_hidden_piece_in_the_rival_hand_or_deck_is_indistinguishable() {
    let decks = ["phong-an", "verified-phong-an"]
        .map(|id| pool().decks.iter().find(|d| d.id == id).unwrap().clone());
    let [a, b] =
        [97804439, 98694045].map(|seed| Duel::start(&pool().rules, &decks, seed, 1, false));
    let has_missing = |d: &Duel| d.live.p[0].hand.iter().any(|&u| d.live.row(u).code == "X2");
    assert_ne!(has_missing(&a), has_missing(&b));
    assert_eq!(a.q().seat, 1);
    assert_eq!(a.ask, b.ask);
    assert_eq!(a.view(1), b.view(1));
    for level in 0..=3 {
        assert_eq!(choose(&a, level), choose(&b, level), "mã {level}");
    }
}

#[test]
fn projected_set_cards_follow_public_slots() {
    for me in [0, 1] {
        let mut s = stage(if me == 0 { 3 } else { 4 });
        let a = s.set(1 - me, "LL17");
        let b = s.set(1 - me, "AH-19");
        let x = s.wall(1 - me, "PT1", false);
        let y = s.wall(1 - me, "TG-09", false);
        let mut other = s.clone();
        for (u, v) in [(a, b), (x, y)] {
            other.cards.swap(u.0 as usize, v.0 as usize);
        }
        for seed in 0..8 {
            let guess = imagine(&s, me, seed);
            let renamed = imagine(&other, me, seed);
            for (u, v) in [(a, b), (b, a), (x, y), (y, x)] {
                assert_eq!(guess.c(u).slot, renamed.c(v).slot);
                assert_eq!(guess.c(u).print, renamed.c(v).print);
            }
        }
    }
}

/// Sau khi lộ DD12, CN6 và CK-11, hai ghế đều thấy ba hệ ngang nhau.
/// Không được coi hệ của lá có mã cấp phát nhỏ nhất là hệ chính của bộ.
#[test]
fn imagined_theme_does_not_depend_on_the_first_uid() {
    let [a, b] =
        ["500bro", "verified-dau-do"].map(|id| pool().decks.iter().find(|d| d.id == id).unwrap());
    let mut s = State::deal(
        &pool().rules,
        [&a.main, &b.main],
        [&a.extra, &b.extra],
        403160348,
        1,
    );
    let pos = |v: &[Uid], code: &str| v.iter().position(|&u| s.row(u).code == code).unwrap();
    let h = pos(&s.p[1].hand, "DD12");
    let j = pos(&s.p[1].deck, "CK-10");
    let mut a = Duel::at(s.clone());
    rename_hidden_pair(&mut s, 1, h, j);
    let mut b = Duel::at(s);
    for _ in 0..11 {
        for seat in [0, 1] {
            assert_eq!(a.view(seat), b.view(seat));
        }
        a.play(0).unwrap();
        b.play(0).unwrap();
    }
    assert_eq!((a.q().seat, a.q().ask), (0, Ask::Act));
    assert_eq!(a.ask, b.ask);
    for seat in [0, 1] {
        assert_eq!(a.view(seat), b.view(seat));
    }
    let guessed = |d: &Duel| {
        let w = imagine(&d.base, 0, 0);
        w.p[1]
            .hand
            .iter()
            .chain(&w.p[1].deck)
            .map(|&u| w.c(u).print)
            .collect::<Vec<_>>()
    };
    assert_eq!(guessed(&a), guessed(&b));
    for level in 0..=3 {
        assert_eq!(choose(&a, level), choose(&b, level), "mã {level}");
    }
}

/// NR3 vẫn nằm trong bộ khi hỏi thế đứng. Gán lại mã các lá chưa rút
/// không được làm máy dùng Gắt/Lì của hai mặt thay thế khác nhau.
#[test]
fn projected_deck_source_cannot_steer_the_stance() {
    let [a, b] =
        ["verified-dau-do", "naruto"].map(|id| pool().decks.iter().find(|d| d.id == id).unwrap());
    let seed = 934117506;
    let mut s = State::deal(
        &pool().rules,
        [&a.main, &b.main],
        [&a.extra, &b.extra],
        seed,
        0,
    );
    let mut a = Duel::at(s.clone());
    let [a_id, b_id] = [Uid(51), Uid(54)];
    assert_eq!(s.row(a_id).code, "NR3");
    assert_eq!(s.row(b_id).code, "NR6");
    let [i, j] = [a_id, b_id].map(|x| s.p[1].deck.iter().position(|&u| u == x).unwrap());
    s.cards.swap(a_id.0 as usize, b_id.0 as usize);
    s.p[1].deck.swap(i, j);
    let mut b = Duel::at(s);
    for i in [
        3, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 6, 0, 0, 0, 0, 0,
    ] {
        for seat in [0, 1] {
            assert_eq!(a.view(seat), b.view(seat));
        }
        a.play(i).unwrap();
        b.play(i).unwrap();
    }
    for seat in [0, 1] {
        assert_eq!(a.view(seat), b.view(seat));
    }
    assert_ne!(a.q().source, b.q().source);
    for d in [&a, &b] {
        assert_eq!((d.q().seat, d.q().ask), (1, Ask::Stance));
        let u = d.q().source.unwrap();
        assert_eq!(d.live.row(u).code, "NR3");
        assert_eq!(d.live.c(u).zone, Zone::Deck);
        assert_eq!(d.view(1).ask.card.id, -1);
    }
    for level in 0..=3 {
        assert_eq!(choose(&a, level), choose(&b, level), "mã {level}");
    }
}

/// Sau cùng các lệnh, hai nhánh từng chọn đích bằng điểm theo Uid.
/// Một cặp đích ở Mộ (Q12, RP2), cặp còn lại trên sân (BD20, BD1).
#[test]
fn imagined_ties_follow_positions_even_after_several_turns() {
    type Case = ([&'static str; 2], u64, Seat, usize, usize, &'static [usize]);
    let cases: [Case; 2] = [
        (
            ["phong-an", "toang"],
            284664041,
            1,
            2,
            19,
            &[
                0, 0, 3, 0, 1, 0, 0, 0, 1, 4, 1, 0, 0, 0, 0, 0, 0, 6, 0, 7, 4, 0, 2, 0, 1, 0, 0, 0,
                0, 0, 0, 1,
            ],
        ),
        (
            ["chiikawa", "bong-da"],
            284664144,
            0,
            3,
            29,
            &[
                0, 0, 1, 0, 0, 0, 0, 0, 4, 0, 4, 0, 4, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0,
                2, 0, 0, 0, 0, 4, 4, 0, 0, 4, 1, 0, 0, 0, 3, 0, 0, 0, 0, 5, 0, 1, 0, 0, 0, 0, 0, 2,
                4,
            ],
        ),
    ];
    for (ids, seed, me, hand, deck, moves) in cases {
        let [a, b] = ids.map(|id| pool().decks.iter().find(|d| d.id == id).unwrap());
        let mut s = State::deal(
            &pool().rules,
            [&a.main, &b.main],
            [&a.extra, &b.extra],
            seed,
            me,
        );
        let mut original = Duel::at(s.clone());
        rename_hidden_pair(&mut s, 1 - me, hand, deck);
        let mut other = Duel::at(s);
        for &i in moves {
            for seat in [0, 1] {
                assert_eq!(original.view(seat), other.view(seat));
            }
            original.play(i).unwrap();
            other.play(i).unwrap();
        }
        assert_eq!(original.q().seat, me);
        assert_eq!(original.ask, other.ask);
        assert_eq!(original.live.rng, other.live.rng);
        assert_eq!(original.view(me), other.view(me));
        assert_eq!(original.view(1 - me), other.view(1 - me));
        for level in 0..=3 {
            assert_eq!(
                choose(&original, level),
                choose(&other, level),
                "hạt {seed}, mã {level}"
            );
        }
    }
}
