//! Bước 21: bot tham lam.
mod projection;
mod seal;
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
    seeds(150, |s| {
        game(s, [Some(1), Some([0, 1, 3][(s % 3) as usize])]);
    });
}
/// Cao thủ phải hơn hẳn Thường. Mỗi hạt giống đánh hai ván đổi ghế, nên bài tốt xấu tự bù.
/// 120 ván, vì 24 ván thì may rủi lấn át chênh lệch.
#[test]
fn looking_ahead_beats_the_greedy_bot() {
    let won = AtomicU64::new(0);
    let n = 2 * seeds(60, |s| {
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
/// Tập sự phải dễ thắng hơn Chiến thuật, nếu không thì tên mức nói sai.
/// Chênh lệch nhỏ (1.696 trên 3.000 ván), nên cần 800 ván mới vượt được may rủi.
#[test]
fn the_beginner_bot_is_the_weaker_one() {
    let won = AtomicU64::new(0);
    let n = 2 * seeds(400, |s| {
        for me in 0..2 {
            let mut brains = [Some(3), Some(3)];
            brains[me] = Some(1);
            won.fetch_add(u64::from(game(s, brains) == me as i8), Relaxed);
        }
    });
    let won = won.into_inner();
    println!("Chiến thuật thắng {won}/{n} ván gặp Tập sự");
    assert!(won * 2 > n, "thắng {won}/{n}");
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

/// Các số ghi nguyên trong hồ sơ người chơi và gói yêu cầu của Unity.
#[test]
fn apprentice_takes_the_first_good_summon_while_tactician_compares() {
    let mut s = stage(3);
    let small = s.hand(0, "CKG10");
    let strong = s.hand(0, "TG-09");
    let d = s.duel();
    let selected = |level| d.q().opts[choose(&d, level).unwrap()];
    assert_eq!(selected(3), Opt::card(Act::Summon, small));
    assert_eq!(selected(1), Opt::card(Act::Summon, strong));
    assert_eq!(selected(2), Opt::card(Act::Summon, strong));
    assert_eq!(selected(255), selected(2));
}

/// Nước mỗi mức chọn ở câu đang hỏi, theo mã 1, 2, 3.
fn minds(d: &Duel) -> [Opt; 3] {
    [1, 2, 3].map(|level| d.q().opts[choose(d, level).unwrap()])
}
/// CP8 phá quái ngửa cuối cùng của mình trước, nên phần gây 300 sát thương không còn đủ điều kiện.
#[test]
fn a_condition_is_read_after_the_cards_before_it_have_left() {
    // Đổi thứ tự trên tay để không đạt nhờ hai nước bằng điểm.
    for hand in [["US13", "CP8"], ["CP8", "US13"]] {
        let mut s = stage(3).at(Stage::Main2);
        s.p[0].lp = 700;
        s.p[1].lp = 300;
        s.unit(0, "US3");
        s.unit(1, "CK-02");
        let cards = hand.map(|k| s.hand(0, k));
        let win = cards[usize::from(hand[0] != "US13")];
        let mut d = s.duel();
        assert!(cards.iter().all(|u| d.can(Act::Activate, *u)));
        for (o, level) in minds(&d).into_iter().zip(1..) {
            assert_eq!((o.act, o.card), (Act::Activate, Some(win)), "mã {level}");
        }
        d.use_(win);
        while d.ask.is_some() {
            d.pass();
        }
        assert_eq!(d.base.over, Some((0, Reason::Lp)));
    }
}
/// Còn một quái ngửa khác thì CP8 vẫn gây sát thương và vẫn được tính là nước thắng.
#[test]
fn a_condition_that_still_holds_keeps_its_damage() {
    let mut s = stage(3).at(Stage::Main2);
    s.p[1].lp = 300;
    s.unit(0, "US3");
    s.unit(0, "PT1");
    s.unit(1, "TG-09");
    let snap = s.hand(0, "CP8");
    let d = s.duel();
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_eq!((o.act, o.card), (Act::Activate, Some(snap)), "mã {level}");
    }
}
/// PT29 gây 400 khi bị chọn làm mục tiêu, trước khi tính sát thương.
#[test]
fn no_bot_attacks_into_a_public_effect_that_ends_its_duel() {
    let table = |burn: bool| {
        let mut s = stage(3);
        s.p[0].lp = 400;
        s.p[1].lp = 450;
        s.unit(0, "CKG2");
        s.unit(1, "PT29");
        let win = burn.then(|| s.hand(0, "CKG1"));
        (s, win)
    };
    let (s, win) = table(true);
    let d = s.duel();
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_eq!((o.act, o.card), (Act::Activate, win), "mã {level}");
    }
    let (s, _) = table(false);
    let d = s.at(Stage::BattleStep).duel();
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_ne!(o.act, Act::Attack, "mã {level}");
    }
    // Còn đủ LP chịu 400 thì đòn này vẫn thắng.
    let (mut s, _) = table(false);
    s.p[0].lp = 401;
    let d = s.at(Stage::BattleStep).duel();
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_eq!(o.act, Act::Attack, "mã {level}");
    }
}
/// CK-02 gây 700 khi bị diệt: phá nó rồi mới đánh thẳng thì bot đã thua trước.
#[test]
fn a_lethal_line_counts_what_a_destroyed_monster_deals() {
    let table = |lp: i32| {
        let mut s = stage(3).at(Stage::BattleStep);
        s.p[0].lp = lp;
        s.p[1].lp = 1700;
        s.unit(0, "CKG2");
        s.unit(0, "CKG2");
        s.unit(1, "CK-02");
        s.duel()
    };
    for (o, level) in minds(&table(700)).into_iter().zip(1..) {
        assert_ne!(o.act, Act::Attack, "mã {level}");
    }
    for (o, level) in minds(&table(701)).into_iter().zip(1..) {
        assert_eq!(o.act, Act::Attack, "mã {level}");
    }
}
/// Đổi hai quái ngang công để con còn lại đánh thẳng kết thúc ván.
#[test]
fn every_bot_trades_equal_attackers_when_the_next_blow_wins() {
    for level in 1..=3 {
        let mut s = stage(3);
        for _ in 0..2 {
            let u = s.unit(0, "PT1");
            s.m(u).turned = true;
        }
        s.unit(1, "PT1");
        s.p[1].lp = 950;
        let mut d = s.duel();
        let o = d.q().opts[choose(&d, level).unwrap()];
        assert_eq!(o.act, Act::Go(Stage::BattleStart), "mã {level}");
        while d.ask.is_some() && d.live.turn == 3 {
            d.play(choose(&d, level).unwrap()).unwrap();
        }
        assert_eq!(d.base.over, Some((0, Reason::Lp)), "mã {level}");
    }
}
/// Lá khác cùng hệ đi thì con còn lại mất phần công được cộng. Đổi quái rồi mới biết thì đã muộn.
#[test]
fn a_trade_counts_what_the_survivor_loses() {
    let mut s = stage(3);
    s.unit(0, "BR-05");
    s.unit(0, "BR-05");
    s.unit(1, "TG-09");
    s.hand(0, "N13");
    s.p[1].lp = 2000;
    let mut d = s.duel();
    while d.ask.is_some() && d.live.turn == 3 {
        d.play(choose(&d, 2).unwrap()).unwrap();
    }
    assert_eq!(d.base.over, Some((0, Reason::Lp)));
}
/// TG-07 bị phá thì kéo theo một quái từ 1.800 công trở xuống: đổi ngang là mất cả hai con.
#[test]
fn no_bot_trades_into_a_monster_that_takes_another_with_it() {
    let mut s = stage(3).at(Stage::BattleStep);
    s.unit(0, "JJ31");
    s.unit(0, "JJ31");
    s.unit(1, "TG-07");
    s.p[1].lp = 1500;
    let d = s.duel();
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_ne!(o.act, Act::Attack, "mã {level}");
    }
}
/// Con ngang công phải để dành cho quái thủ, vì quái thủ nuốt trọn đòn của con đánh nó.
#[test]
fn an_equal_attacker_is_not_spent_before_a_stronger_one() {
    let mut s = stage(3).at(Stage::BattleStep);
    s.unit(0, "TG-09");
    s.unit(0, "TG-09");
    s.unit(0, "TB19");
    s.unit(0, "PT1");
    s.unit(1, "PT1");
    s.wall(1, "TG-09", true);
    s.p[1].lp = 4100;
    let mut d = s.duel();
    while d.ask.is_some() && d.live.turn == 3 {
        d.play(choose(&d, 2).unwrap()).unwrap();
    }
    assert_eq!(d.base.over, Some((0, Reason::Lp)));
}
/// Có con mạnh hơn diệt được thì không ai đổi quái.
#[test]
fn no_bot_trades_when_a_stronger_monster_does_the_job() {
    for level in 1..=3 {
        let mut s = stage(3).at(Stage::BattleStep);
        s.unit(0, "PT1");
        let big = s.unit(0, "TG-09");
        s.unit(1, "PT1");
        s.p[1].lp = 2000;
        let mut d = s.duel();
        let o = d.q().opts[choose(&d, level).unwrap()];
        assert_eq!((o.act, o.card), (Act::Attack, Some(big)), "mã {level}");
        while d.ask.is_some() && d.live.turn == 3 {
            d.play(choose(&d, level).unwrap()).unwrap();
        }
        assert_eq!(d.base.over, Some((0, Reason::Lp)), "mã {level}");
        assert_eq!(d.live.units(0).count(), 2, "mã {level}");
    }
}
/// PT10 chỉ chặn một đòn mỗi lượt: đòn đổi quái thì bỏ qua, để dành cho đòn đánh thẳng.
#[test]
fn the_bot_saves_its_only_negation_for_the_killing_blow() {
    for level in [1, 3] {
        let mut s = stage(4).at(Stage::BattleStep);
        s.p[0].lp = 1300;
        let mine = s.unit(0, "CS4");
        let shield = s.open(0, "PT10");
        let even = s.unit(1, "CS4");
        s.unit(1, "TG-09");
        let mut d = s.duel();
        d.hit(even, Some(mine));
        while d.who() != 0 {
            d.pass();
        }
        assert!(d.can(Act::Activate, shield));
        let o = d.q().opts[choose(&d, level).unwrap()];
        assert_eq!(o.act, Act::Pass, "mã {level}");
    }
}
/// Thua quái bên kia và không làm được gì ngay thì úp, không đứng công chịu đòn.
#[test]
fn a_weaker_monster_is_set_in_front_of_a_stronger_one() {
    let mut s = stage(3);
    let mine = s.hand(0, "5B5");
    s.unit(1, "BR-02");
    let d = s.duel();
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_eq!(o, Opt::card(Act::Set, mine), "mã {level}");
    }
}
/// Hai quái đang bị đè thì gộp lại thành con vượt được quái bên kia.
#[test]
fn stuck_monsters_become_one_that_wins() {
    let mut s = stage(3);
    for _ in 0..2 {
        s.unit(0, "BD1");
    }
    let boss = s.extra(0, "BD-E4");
    s.unit(1, "CP11");
    let d = s.duel();
    assert!(d.can(Act::Xyz, boss));
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_eq!(o, Opt::card(Act::Xyz, boss), "mã {level}");
    }
}
/// Lá tìm được có thể là lá nên gọi thường, nên tìm trước.
#[test]
fn the_bot_searches_before_its_normal_summon() {
    let mut s = stage(3);
    s.hand(0, "CE1-MM4");
    s.hand(0, "PT1");
    let find = s.hand(0, "MM-18");
    s.deck(0, "MM-01");
    let d = s.duel();
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_eq!(o, Opt::card(Act::Activate, find), "mã {level}");
    }
}
/// Một quái úp không được làm cả dàn quái 1.400 công đứng im.
#[test]
fn a_face_down_monster_does_not_freeze_a_fair_attacker() {
    let mut s = stage(3);
    let mine = s.unit(0, "TB18");
    s.wall(1, "GS15", false);
    for (o, level) in minds(&s.clone().duel()).into_iter().zip(1..) {
        assert_eq!(o.act, Act::Go(Stage::BattleStart), "mã {level}");
    }
    let d = s.at(Stage::BattleStep).duel();
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_eq!(o, Opt::card(Act::Attack, mine), "mã {level}");
    }
}
/// Lá tự gọi được thì để dành lượt gọi thường cho lá kia.
#[test]
fn a_card_that_calls_itself_leaves_the_normal_summon() {
    let mut s = stage(3);
    s.unit(0, "5B9");
    let free = s.hand(0, "5B5");
    let other = s.hand(0, "CS7");
    let d = s.duel();
    assert!(d.can(Act::OwnWay, free) && d.can(Act::Summon, other));
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_eq!(o, Opt::card(Act::OwnWay, free), "mã {level}");
    }
}
/// Con mạnh hơn chưa đánh thì giữ bẫy lại.
#[test]
fn a_trap_waits_for_the_stronger_attacker() {
    let mut s = stage(4).at(Stage::BattleStep);
    let small = s.unit(1, "CKG10");
    s.unit(1, "TG-09");
    let trap = s.set(0, "LK-14");
    let mut d = s.duel();
    d.go(Act::Attack, small);
    while d.who() != 0 {
        d.pass();
    }
    assert!(d.may_use(trap));
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_eq!(o.act, Act::Pass, "mã {level}");
    }
}
/// Không trả gần hết LP để chặn một quái thường 500 công.
#[test]
fn a_costly_negation_is_not_spent_on_a_tiny_summon() {
    let mut s = stage(4);
    s.p[0].lp = 900;
    let no = s.set(0, "US20");
    let foe = s.hand(1, "CKG10");
    let mut d = s.duel();
    d.go(Act::Summon, foe);
    while d.who() != 0 {
        d.pass();
    }
    assert!(d.may_use(no));
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_eq!(o.act, Act::Pass, "mã {level}");
    }
}
/// Gọi đặc biệt trước quái mạnh hơn thì đứng thủ.
#[test]
fn a_special_summon_that_would_lose_stands_in_defense() {
    let mut s = stage(3);
    s.p[0].normal = 0;
    let mine = s.hand(0, "AH-05");
    s.unit(1, "AH-03");
    let mut d = s.duel();
    let i = d.find(Act::OwnWay, Some(mine)).unwrap();
    d.play(i).unwrap();
    while d.q().ask == Ask::Slot {
        d.play(0).unwrap();
    }
    assert_eq!(d.q().ask, Ask::Stance);
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_eq!(o.n, 1, "mã {level}");
    }
}
/// Tăng công tạm chỉ có nghĩa khi còn đánh được.
#[test]
fn a_turn_long_boost_waits_for_a_battle() {
    for (turn, at) in [(1, Stage::Main1), (3, Stage::Main2)] {
        let mut s = stage(turn).at(at);
        s.unit(0, "5B5");
        let boost = s.hand(0, "5B23");
        let d = s.duel();
        assert!(d.may_use(boost));
        for (o, level) in minds(&d).into_iter().zip(1..) {
            assert_ne!(o, Opt::card(Act::Activate, boost), "lượt {turn} mã {level}");
        }
    }
}
/// Trang bị đặt lên con nhờ nó mà thắng được đòn, không theo ô đứng.
#[test]
fn an_equip_goes_where_it_wins_a_fight() {
    for two in [["CS1", "CS7"], ["CS7", "CS1"]] {
        let mut s = stage(3);
        let mine = two.map(|k| s.unit(0, k));
        s.unit(1, "TG-09");
        let gear = s.hand(0, "CS14");
        let mut d = s.duel();
        d.go(Act::Activate, gear);
        assert_eq!(d.q().ask, Ask::Target);
        let best = mine[usize::from(two[0] != "CS7")];
        // Tập sự cố ý lấy lựa chọn có lợi đầu tiên.
        for (o, level) in minds(&d).into_iter().zip(1..).take(2) {
            assert_eq!(o.card, Some(best), "mã {level}");
        }
    }
}
/// Bỏ lá chưa dùng được, giữ bẫy.
#[test]
fn a_discard_takes_the_card_that_cannot_be_played() {
    let mut s = stage(3);
    let draw = s.hand(0, "PK21");
    s.hand(0, "PK7");
    let heavy = s.hand(0, "CP11");
    let mut d = s.duel();
    d.go(Act::Activate, draw);
    assert!(matches!(d.q().ask, Ask::Cost | Ask::Discard));
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_eq!(o.card, Some(heavy), "mã {level}");
    }
}
/// Đánh là thắng thì đánh, không đem quái đi dung hợp.
#[test]
fn a_fusion_does_not_spend_a_winning_attack() {
    let mut s = stage(3);
    s.unit(0, "TB9");
    s.unit(0, "TB15");
    s.extra(0, "TB-E1");
    let fuse = s.hand(0, "CP27");
    s.p[1].lp = 3400;
    let d = s.duel();
    assert!(d.may_use(fuse));
    for level in [1, 2] {
        let o = d.q().opts[choose(&d, level).unwrap()];
        assert_eq!(o.act, Act::Go(Stage::BattleStart), "mã {level}");
    }
}
/// Bẫy tay ở trên tay mới có ích.
#[test]
fn a_hand_trap_stays_in_the_hand() {
    let mut s = stage(3);
    let trap = s.hand(0, "AH-02");
    s.unit(1, "AH-03");
    let d = s.duel();
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_ne!(o.card, Some(trap), "mã {level}");
    }
}
/// Lá Sân y hệt lá đang nằm thì giữ lại.
#[test]
fn a_second_copy_of_my_own_field_stays_in_hand() {
    let mut s = stage(1);
    s.open(0, "CP43");
    let spare = s.hand(0, "CP43");
    let d = s.duel();
    assert!(d.may_use(spare));
    for (o, level) in minds(&d).into_iter().zip(1..) {
        assert_ne!(o, Opt::card(Act::Activate, spare), "mã {level}");
    }
}
/// Hai quái cùng sức đứng ở hai thế: nước đi phải theo bàn nhìn thấy, không theo mã nội bộ của lá.
#[test]
fn attack_order_ignores_internal_card_numbers() {
    let mut s = stage(3).at(Stage::BattleStep);
    s.unit(0, "CKG10");
    s.unit(0, "CKG3");
    let x = s.wall(1, "HY14", true);
    let y = s.unit(1, "HY14");
    s.p[1].lp = 450;
    let mut t = s.clone();
    t.cards.swap(x.0 as usize, y.0 as usize);
    let (a, b) = (s.duel(), t.duel());
    assert_eq!(a.view(0), b.view(0));
    assert_eq!(a.ask, b.ask);
    for level in 0..=3 {
        assert_eq!(choose(&a, level), choose(&b, level), "mã {level}");
    }
}

#[test]
fn even_a_different_secret_deck_cannot_change_the_decision() {
    let mut s = stage(3);
    s.hand(0, "CKG10");
    s.hand(0, "TG-09");
    s.unit(0, "5B5");
    s.deck(0, "CKG10");
    s.deck(0, "TG-09");
    let wall = s.wall(1, "PK8", false);
    let back = s.set(1, "LK-14");
    let hidden = s.hand(1, "TG-09");
    let extra = s.extra(1, "BD-E4");
    let d = s.duel();
    assert!(d.idle() && d.who() == 0);
    let mut other = d.clone();
    let extra_two = all()
        .rows
        .iter()
        .find(|r| r.ty.extra() && r.code != "BD-E4")
        .unwrap();
    for board in [&mut other.live, &mut other.base] {
        board.m(wall).print = all().print("TG-09");
        board.m(back).print = all().print("CS16");
        board.m(hidden).print = all().print("CKG10");
        board.m(extra).print = all().print(&extra_two.code);
        for u in board.p[1].deck.clone() {
            board.m(u).print = all().print("5B5");
        }
        for side in &mut board.p {
            side.deck.reverse();
        }
        board.rng = Rng(u64::MAX);
    }
    other.moves.extend([0, 1, 1]);
    other.own[1] += 3;
    assert_eq!(d.view(0), other.view(0));
    assert_ne!(d.view(1), other.view(1));
    assert_eq!(observed(&d.live, d.q()), observed(&other.live, other.q()));
    for seed in 0..8 {
        assert_eq!(imagine(&d.base, 0, seed), imagine(&other.base, 0, seed));
    }
    for level in 0..=3 {
        assert_eq!(choose(&d, level), choose(&other, level), "mã {level}");
    }
}

#[test]
fn both_draw_piles_are_private_even_at_later_prompts() {
    let mut checked = [0; 2];
    for seed in 101..105 {
        let mut r = Rng(seed);
        let pair = [family(&mut r), family(&mut r)];
        let mut d = Duel::start(all(), &pair, seed, (seed % 2) as Seat, false);
        while let Some(p) = &d.ask {
            let me = p.seat;
            let mut other = d.clone();
            for board in [&mut other.base, &mut other.live] {
                for player in &mut board.p {
                    r.shuffle(&mut player.deck);
                }
                board.rng = Rng(!board.rng.0);
            }
            other.moves.push(0);
            other.own[1 - me as usize] += 1;
            assert_eq!(d.view(me), other.view(me));
            for level in 0..=3 {
                assert_eq!(
                    choose(&d, level),
                    choose(&other, level),
                    "seed {seed}, câu {}, mã {level}",
                    d.moves.len()
                );
            }
            checked[me as usize] += 1;
            d.play(choose(&d, 1).unwrap()).unwrap();
        }
        assert_ne!(d.base.over.unwrap().1, Reason::Aborted);
    }
    assert!(checked.iter().all(|n| *n > 0));
}

#[test]
fn a_visible_piercing_attack_ends_the_duel_first() {
    let mut s = stage(3).at(Stage::BattleStep);
    s.unit(0, "TG-09");
    let pierce = s.unit(0, "5B5");
    s.wall(1, "PT1", true);
    s.p[1].lp = 800;
    let mut d = s.duel();
    for level in 1..=3 {
        assert_eq!(
            d.q().opts[choose(&d, level).unwrap()],
            Opt::card(Act::Attack, pierce)
        );
    }
    d.go(Act::Attack, pierce);
    while d.ask.is_some() {
        d.pass();
    }
    assert_eq!(d.base.over, Some((0, Reason::Lp)));
}

/// Quái nhỏ nhất không lọt vào ba nước có điểm cao nhất. Dùng nó phá tường
/// giữ được 4.000 sát thương đánh thẳng, đủ kết thúc lượt này. Chiến thuật cũng phải thấy.
#[test]
fn the_heavy_hitters_are_saved_for_direct_damage() {
    let mut s = stage(3).at(Stage::BattleStep);
    s.unit(0, "TG-09");
    s.unit(0, "TB19");
    s.unit(0, "PT1");
    let small = s.unit(0, "CKG10");
    s.wall(1, "TL-02", true);
    s.p[1].lp = 3900;
    let start = s.duel();
    for level in [1, 2, 255] {
        let mut d = start.clone();
        assert_eq!(
            d.q().opts[choose(&d, level).unwrap()],
            Opt::card(Act::Attack, small),
            "mã {level}"
        );
        while d.ask.is_some() && d.live.turn == 3 {
            d.play(choose(&d, level).unwrap()).unwrap();
        }
        assert_eq!(d.base.over, Some((0, Reason::Lp)), "mã {level}");
    }
}

/// Cùng hai tên trong danh sách tìm bài nhưng Uid của chúng đổi chỗ. Người chơi
/// và máy được biết tên, không được suy ra lá rút ngay sau đó từ vị trí trong bộ.
#[test]
fn search_compares_visible_names_and_ignores_internal_positions() {
    let deal = |names: [&str; 3]| {
        let mut s = super::play::table();
        let source = s.hand(0, "SEARCHDRAW");
        for name in names {
            s.deck(0, name);
        }
        let mut d = s.duel();
        d.use_(source);
        assert_eq!(d.q().ask, Ask::Pick);
        d
    };
    let a = deal(["V4", "V4B", "V4B"]);
    let b = deal(["V4B", "V4", "V4B"]);
    assert_eq!(a.view(0), b.view(0));
    assert_ne!(a.q().opts, b.q().opts);
    for level in 0..=3 {
        assert_eq!(choose(&a, level), choose(&b, level));
    }
    for d in [a, b] {
        assert_eq!(d.live.row(mind(&d).1.unwrap()).code, "V4B");
    }
}
