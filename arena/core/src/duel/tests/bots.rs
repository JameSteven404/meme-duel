//! Bước 21: bot tham lam.
use super::content::{all, family, seeds};
use crate::duel::*;
use std::sync::atomic::{AtomicU64, Ordering::Relaxed};

/// Hai bot đánh nhau; `None` là chọn bừa. Trả về ghế thắng.
fn game(seed: u64, brains: [Option<u8>; 2]) -> i8 {
    let mut r = Rng(seed);
    let two = [family(&mut r), family(&mut r)];
    let mut d = Duel::start(all(), &two, seed, (seed % 2) as Seat, false);
    while let Some(p) = &d.ask {
        let real: Vec<usize> = (0..p.opts.len())
            .filter(|i| p.opts[*i].act != Act::Back)
            .collect();
        let i = match brains[p.seat as usize] {
            Some(level) => choose(&d, level).unwrap(),
            None => real[r.below(real.len())],
        };
        assert!(real.contains(&i), "hạt giống {seed}");
        d.play(i).unwrap();
    }
    let (winner, why) = d.base.over.unwrap();
    assert_ne!(why, Reason::Aborted, "hạt giống {seed}");
    winner
}
#[test]
fn the_greedy_bot_beats_random_play() {
    let won = AtomicU64::new(0);
    let n = seeds(200, |s| {
        let me = (s / 2 % 2) as usize;
        let mut brains = [None, None];
        brains[me] = Some(1);
        won.fetch_add(u64::from(game(s, brains) == me as i8), Relaxed);
    });
    let won = won.into_inner();
    println!("bot thắng {won}/{n} ván gặp máy đánh bừa");
    assert!(won * 100 > n * 90, "thắng {won}/{n}");
}
/// Cả hai bên đều là bot: không ván nào được lặp vô tận.
#[test]
fn bots_finish_every_duel() {
    seeds(100, |s| {
        game(s, [Some(1), Some((s % 2) as u8)]);
    });
}
/// Cao thủ phải hơn hẳn Thường. Mỗi hạt giống đánh hai ván đổi ghế, nên bài tốt xấu tự bù.
#[test]
fn looking_ahead_beats_the_greedy_bot() {
    let won = AtomicU64::new(0);
    let n = 2 * seeds(12, |s| {
        for me in 0..2 {
            let mut brains = [Some(1), Some(1)];
            brains[me] = Some(2);
            won.fetch_add(u64::from(game(s, brains) == me as i8), Relaxed);
        }
    });
    let won = won.into_inner();
    println!("Cao thủ thắng {won}/{n} ván gặp Thường");
    assert!(won * 100 > n * 55, "thắng {won}/{n}");
}
/// Đổi lá kín của đối thủ thì nước đi của bot không được đổi.
#[test]
fn the_bot_does_not_peek() {
    for (seed, level) in (0..60).map(|s| (s, 1)).chain((60..62).map(|s| (s, 2))) {
        let mut r = Rng(seed);
        let two = [family(&mut r), family(&mut r)];
        let mut d = Duel::start(all(), &two, seed, (seed % 2) as Seat, true);
        while let Some(p) = &d.ask {
            let (me, pick) = (p.seat, choose(&d, level).unwrap());
            let mut other = d.clone();
            let s = &d.live;
            let dark: Vec<Uid> = s
                .everyone()
                .filter(|u| {
                    let c = s.c(*u);
                    let mine = c.ctrl == me && c.zone != Zone::Deck;
                    // Lá đang hỏi tới là lá chính bot vừa chọn.
                    let shown = p.source == Some(*u) || p.opts.iter().any(|o| o.card == Some(*u));
                    !mine && !s.public(*u) && !shown
                })
                .collect();
            // Trên tay và trong bộ thì loại lá cũng là điều kín. Trên sân thì ô đứng đã nói lên loại.
            for (zone, owner) in [
                (Zone::Hand, 1 - me),
                (Zone::Deck, 1 - me),
                (Zone::Deck, me),
                (Zone::Extra, 1 - me),
                (Zone::Monster, 1 - me),
                (Zone::Support, 1 - me),
            ] {
                let of = |u: &&Uid| (s.c(**u).zone, s.c(**u).owner) == (zone, owner);
                let same: Vec<Uid> = dark.iter().filter(of).copied().collect();
                let mut prints: Vec<Print> = same.iter().map(|u| s.c(*u).print).collect();
                r.shuffle(&mut prints);
                for (u, p) in same.iter().zip(prints) {
                    // Bot Cao thủ chơi thử từ `base`, nên cả hai bản phải đổi như nhau.
                    other.live.cards[u.0 as usize].print = p;
                    other.base.cards[u.0 as usize].print = p;
                }
            }
            assert_eq!(
                choose(&other, level),
                Some(pick),
                "hạt giống {seed}, câu {} {:?} {:?} chuỗi {:?}",
                d.moves.len(),
                p.ask,
                p.opts
                    .iter()
                    .map(|o| (o.act, o.card.map(|u| &d.live.row(u).code)))
                    .collect::<Vec<_>>(),
                d.live
                    .chain
                    .iter()
                    .map(|l| (&all().rows[l.print as usize].code, l.effect))
                    .collect::<Vec<_>>()
            );
            d.play(pick).unwrap();
        }
    }
}

/// Bàn dùng kho lá thật, lượt `turn`; lượt chẵn là của ghế 1.
fn stage(turn: u16) -> State {
    let mut s = State::empty(all(), turn, ((turn + 1) % 2) as Seat);
    for seat in 0..2 {
        for _ in 0..20 {
            s.add(seat, &plain([0, 0], [0, 9999]), Zone::Deck);
        }
    }
    s
}
/// Mã của một quái thường có công, thủ trong khoảng này.
fn plain(atk: [i32; 2], def: [i32; 2]) -> String {
    let fits = |r: &&Row| {
        let within = |n: i32, x: [i32; 2]| x[0] <= n && n <= x[1];
        r.ty == Type::Normal && within(r.atk, atk) && within(r.def, def)
    };
    all().rows.iter().find(fits).unwrap().code.clone()
}
/// Nước bot sẽ đi ở câu đang hỏi.
fn mind(d: &Duel) -> (Act, Option<Uid>) {
    let o = d.q().opts[choose(d, 1).unwrap()];
    (o.act, o.card)
}
#[test]
fn the_bot_stops_a_hard_attack() {
    let mut s = stage(4).at(Stage::BattleStep);
    let foe = s.unit(1, &plain([1700, 2100], [0, 9999]));
    let trap = s.set(0, "LK-14");
    let mut d = s.duel();
    d.go(Act::Attack, foe);
    while d.who() != 0 {
        d.pass();
    }
    assert_eq!(mind(&d), (Act::Activate, Some(trap)));
}
#[test]
fn the_bot_keeps_a_wall_face_down() {
    let mut s = stage(3);
    let wall = s.wall(0, "PK8", false);
    s.unit(1, "TG-09");
    let d = s.duel();
    assert!(d.can(Act::Flip, wall));
    assert_ne!(mind(&d), (Act::Flip, Some(wall)));
}
#[test]
fn the_bot_sees_who_must_be_attacked() {
    let mut s = stage(3).at(Stage::BattleStep);
    let mine = s.unit(0, &plain([1700, 2100], [0, 9999]));
    s.unit(1, &plain([0, 600], [0, 9999]));
    s.wall(1, "PK8", true);
    let d = s.duel();
    assert!(d.can(Act::Attack, mine));
    assert_ne!(mind(&d).0, Act::Attack);
}
#[test]
fn the_bot_holds_a_card_that_gains_nothing() {
    let mut s = stage(4);
    s.unit(0, &plain([1700, 2100], [0, 9999]));
    let boost = s.set(0, "CK-15");
    let foe = s.hand(1, &plain([1000, 1500], [0, 9999]));
    let mut d = s.duel();
    d.go(Act::Summon, foe);
    while d.who() != 0 {
        d.pass();
    }
    assert!(d.can(Act::Activate, boost));
    assert_eq!(mind(&d).0, Act::Pass);
}
#[test]
fn the_bot_does_not_remove_the_same_card_twice() {
    let mut s = stage(4);
    let foe = s.unit(1, "TG-09");
    let two = [s.set(0, "CS16"), s.set(0, "CS16")];
    let small = s.hand(1, &plain([1000, 1500], [0, 9999]));
    let mut d = s.duel();
    d.go(Act::Summon, small);
    while d.who() != 0 {
        d.pass();
    }
    let (act, first) = mind(&d);
    assert!(act == Act::Activate && two.contains(&first.unwrap()));
    d.use_(first.unwrap()).take(foe);
    while d.who() != 0 {
        d.pass();
    }
    // Lá thứ hai có thể dùng cho con còn lại, nhưng không nhắm vào con sắp mất.
    assert_eq!(d.live.chain.len(), 1);
    if let (Act::Activate, Some(next)) = mind(&d) {
        d.use_(next);
        assert_ne!(mind(&d).1, Some(foe));
    }
}
