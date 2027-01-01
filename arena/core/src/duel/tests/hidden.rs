//! Bước 16: ai thấy gì, câu mồi, bỏ câu vừa trả lời, băng ghi ván.
use super::defects::{bench, made};
use super::fuzz::{decks, luck};
use super::play::*;
use crate::duel::*;
use Act::*;

fn json(d: &Duel, seat: Seat) -> String {
    serde_json::to_string(&d.view(seat)).unwrap()
}
#[test]
fn t031_waiting_says_nothing_about_the_answer() {
    let see = |hand: &str| {
        let mut s = table();
        s.decoy = true;
        let c = s.hand(0, "DRAW2");
        s.hand(0, "V3");
        s.hand(1, hand);
        let mut d = s.duel();
        d.use_(c);
        if d.who() == 0 {
            d.pass();
        }
        assert_eq!(d.who(), 1);
        let v = d.view(0);
        assert_eq!(
            (v.ask.kind.as_str(), v.actions.len(), v.actor),
            ("wait", 0, 1)
        );
        assert_eq!(v.sides[1].hand, [HIDDEN]);
        json(&d, 0)
    };
    assert_eq!(see("ASH"), see("V8"));
}
#[test]
fn t138_the_other_seat_gets_counts_and_zones() {
    let mut s = table();
    for c in ["V3", "V4", "UP", "TD1"] {
        s.hand(0, c);
    }
    s.set(0, "TORRENT");
    s.set(0, "NOPE");
    s.wall(0, "FLIPKILL", false);
    s.extra(0, "SYN6");
    let d = s.duel();
    let v = d.view(1).sides[0].clone();
    assert_eq!(
        (v.hand, v.extra, v.deck),
        (vec![HIDDEN; 4], vec![HIDDEN], 20)
    );
    assert_eq!(
        v.supports
            .iter()
            .filter(|x| x.id == HIDDEN && x.hidden)
            .count(),
        2
    );
    let u = &v.units[0];
    assert_eq!(
        (u.id, u.atk, u.def, u.level, u.hidden, u.guard),
        (HIDDEN, 0, 0, 0, true, true)
    );
    assert!(!json(&d, 1).contains("seed") && !json(&d, 1).contains("uid"));
    let own = d.view(0).sides[0].clone();
    assert!(own.hand.iter().all(|i| *i >= 0) && own.units[0].id >= 0 && own.extra[0] >= 0);
}
#[test]
fn t139_a_searched_card_is_shown_and_a_drawn_one_is_not() {
    let mut s = table();
    let c = s.hand(0, "SEARCHDRAW");
    s.deck(0, "V4");
    let mut d = s.duel();
    d.use_(c);
    let v = d.view(1);
    let (v4, v6) = (i32::from(book().print("V4")), i32::from(book().print("V6")));
    let shown: Vec<i32> = v
        .events
        .iter()
        .filter(|e| e.kind == "shown")
        .map(|e| e.card.id)
        .collect();
    assert_eq!(shown, [v4]);
    assert!(v.events.iter().all(|e| e.card.id != v6));
    assert_eq!(v.sides[0].hand, [HIDDEN; 2]);
    let drawn = |e: &&EventView| e.kind == "moved" && e.card.zone == "hand" && e.card.id == v6;
    assert_eq!(d.view(0).events.iter().filter(drawn).count(), 1);
}
#[test]
fn t140_the_tape_rebuilds_the_duel() {
    let mut r = Rng(5);
    let two = decks(&mut r);
    let mut d = Duel::start(book(), &two, 77, 0, false);
    let mut inside = false;
    for _ in 0..200 {
        let Some(p) = &d.ask else { break };
        let i = luck(&mut r, p);
        d.play(i).unwrap();
        inside |= !d.live.chain.is_empty();
        let tape = d.tape(&two, 77, 0);
        let back: Tape = serde_json::from_str(&serde_json::to_string(&tape).unwrap()).unwrap();
        if d.moves.len().is_multiple_of(20) || !d.live.chain.is_empty() && d.moves.len() < 60 {
            let e = Duel::replay(book(), &back).unwrap();
            assert!(
                e.live == d.live
                    && e.ask == d.ask
                    && json(&e, 0) == json(&d, 0)
                    && json(&e, 1) == json(&d, 1)
            );
        }
    }
    assert!(inside);
    let good = d.tape(&two, 77, 0);
    for bad in [
        Tape {
            version: 2,
            ..good.clone()
        },
        Tape {
            data: "0".into(),
            ..good.clone()
        },
        Tape {
            first: 9,
            ..good.clone()
        },
        Tape {
            moves: vec![999],
            ..good.clone()
        },
    ] {
        assert!(Duel::replay(book(), &bad).is_err());
    }
}
#[test]
fn saving_moves_reuses_only_the_immutable_match_data() {
    let pair = [pool().decks[0].clone(), pool().decks[1].clone()];
    let mut game = Match::start(pair.clone(), 161_017, 1, true).unwrap();
    let start = game.tape();
    assert_eq!(start, game.duel.tape(&pair, 161_017, 1));

    // Băng để chia lại có thể mang mã cũ, phải lấy mã từ dữ liệu hiện hành.
    let mut old = start.clone();
    old.data = "cũ".into();
    let mut replay = Match::open(old).unwrap();
    assert_eq!(replay.tape(), start);
    for _ in 0..6 {
        game.duel.play(0).unwrap();
        replay.duel.play(0).unwrap();
        let current = game.tape();
        assert_eq!(current, game.duel.tape(&pair, 161_017, 1));
        assert_eq!(replay.tape(), current);
    }
    let mut saved = game.tape();
    assert_eq!(Match::open(saved.clone()).unwrap().tape(), saved);
    saved.data.clear();
    assert!(Match::open(saved).is_err());

    game.duel.expire().unwrap();
    assert!(game.tape().late);
    assert_eq!(game.tape(), game.duel.tape(&pair, 161_017, 1));
    game.duel.base.r = book();
    assert_eq!(game.tape().data, stamp(book(), &pair));
}

#[test]
fn the_stamp_ignores_names_and_other_cards() {
    let mut r = Rng(1);
    let mut two = decks(&mut r);
    two[0].main = vec!["TOKENS".into(); 3];
    two[0].extra.clear();
    two[1] = two[0].clone();
    let with = |code: &str, f: &dyn Fn(&mut Row)| {
        let mut rows = book().rows.clone();
        f(rows.iter_mut().find(|r| r.code == code).unwrap());
        stamp(&Rules::new(rows), &two)
    };
    let now = stamp(book(), &two);
    assert_eq!(now, with("TOKENS", &|r| r.name = "Khác".into()));
    assert_eq!(now, with("V4", &|r| r.atk = 1));
    assert_ne!(
        now,
        with("TOKEN", &|r| r.atk = 1),
        "token mà lá tạo ra cũng tính"
    );
}
#[test]
fn t160_the_first_chooser_keeps_what_they_saw() {
    let mut s = table();
    let c = s.hand(0, "XEACH");
    let a = s.hand(0, "V4");
    s.hand(0, "V3");
    s.hand(1, "V4");
    s.hand(1, "V3");
    let mut d = s.duel();
    d.use_(c);
    let before = d.view(0);
    d.take(a);
    let after = d.view(0);
    assert_eq!(
        (d.who(), &after.sides, &after.chain),
        (1, &before.sides, &before.chain)
    );
    assert!(d.view(1).sides[0].hand.iter().all(|i| *i == HIDDEN));
    assert!(after.sides[1].hand.iter().all(|i| *i == HIDDEN));
}
#[test]
fn t161_the_same_packets_whatever_is_in_the_hand() {
    let film = |other: &str| {
        let mut s = table();
        s.decoy = true;
        let v = s.hand(0, "V4");
        s.hand(0, other);
        s.hand(1, "V3");
        let mut d = s.duel();
        let mut out = vec![json(&d, 1)];
        d.go(Summon, v);
        while d.q().ask == Ask::Respond {
            out.push(json(&d, 1));
            d.pass();
        }
        out.push(json(&d, 1));
        out.dedup();
        assert!(d.idle());
        out
    };
    assert_eq!(film("UP"), film("V3"));
}
#[test]
fn t162_taking_a_choice_back_sends_nothing() {
    let mut s = table();
    s.decoy = true;
    let (v, h) = (s.hand(0, "V4"), s.set(1, "UP"));
    s.unit(1, "V4");
    let mut d = s.duel();
    d.go(Summon, v);
    while !d.may_use(h) {
        d.pass();
    }
    let (wait, rev) = (json(&d, 0), d.rev(0));
    assert!(d.who() == 1 && d.find(Back, None).is_none());
    d.use_(h);
    assert_eq!((d.q().ask, json(&d, 0) == wait), (Ask::Target, true));
    d.go(Back, None);
    assert!(d.q().ask == Ask::Respond && json(&d, 0) == wait && d.rev(0) == rev && d.may_use(h));
    for _ in 0..2 {
        d.use_(h).go(Back, None);
    }
    d.use_(h);
    assert!(d.find(Back, None).is_none(), "mỗi bước chỉ được bỏ ba lần");
}
#[test]
fn nothing_can_be_taken_back_after_a_coin_or_a_draw() {
    // SUMMDRAW giải: chọn lá để gọi, chọn ô, chọn thế, rồi mới rút. Đang chọn thì bỏ được.
    let mut s = table();
    let c = s.hand(0, "SUMMDRAW");
    s.hand(0, "V4");
    s.hand(0, "V4B");
    let mut d = s.duel();
    d.play(d.find(Activate, Some(c)).unwrap()).unwrap();
    d.play(0).unwrap();
    assert_eq!(d.q().ask, Ask::Pick);
    assert!(d.find(Back, None).is_none());
    d.play(0).unwrap();
    assert!(d.find(Back, None).is_some());
    d.go(Back, None);
    assert_eq!(d.q().ask, Ask::Pick);
}
#[test]
fn searching_does_not_show_the_order_of_the_deck() {
    let seen = |flip: bool| {
        let mut s = table();
        let c = s.hand(0, "SEARCHDRAW");
        for x in if flip {
            ["V4B", "V4", "V4B"]
        } else {
            ["V4", "V4B", "V4B"]
        } {
            s.deck(0, x);
        }
        let mut d = s.duel();
        d.use_(c);
        assert_eq!((d.q().ask, d.q().opts.len()), (Ask::Pick, 2));
        serde_json::to_string(&d.view(0).actions).unwrap()
    };
    assert_eq!(seen(true), seen(false));
}
/// Hai ván chỉ khác một lá kín trên tay. Ghế kia phải nhận đúng cùng một dãy gói.
fn leak(seed: u64) -> usize {
    let mut r = Rng(seed);
    let two = decks(&mut r);
    let mut a = Duel::start(book(), &two, seed, 0, true);
    // Chơi một đoạn cho có thế cờ, rồi tách làm hai.
    for _ in 0..r.below(60) {
        let Some(p) = &a.ask else { return 0 };
        let i = luck(&mut r, p);
        a.play(i).unwrap();
    }
    if a.ask.is_none() || !a.answers.is_empty() {
        return 0;
    }
    let h = r.below(2) as Seat;
    let hand = a.base.p[h as usize].hand.clone();
    if hand.is_empty() {
        return 0;
    }
    let x = hand[r.below(hand.len())];
    if a.base
        .pending
        .iter()
        .chain(&a.base.held)
        .any(|p| p.src.uid == x)
    {
        return 0;
    }
    let mut other = a.base.clone();
    let pool: Vec<Print> = (0..book().rows.len() as Print)
        .filter(|p| {
            !book().rows[*p as usize].ty.extra() && book().rows[*p as usize].ty != Type::Token
        })
        .collect();
    other.cards[x.0 as usize].print = pool[r.below(pool.len())];
    let (mut a, mut b) = (Duel::at(a.base), Duel::at(other));
    let (foe, mut fa, mut fb, mut n) = (1 - h, vec![json(&a, 1 - h)], vec![json(&b, 1 - h)], 0);
    let key = |o: &Opt| (o.act, o.card, o.n);
    let quiet = |d: &Duel| -> Option<usize> {
        let p = d.ask.as_ref()?;
        let rest: Vec<usize> = (0..p.opts.len())
            .filter(|i| p.opts[*i].card != Some(x) && p.opts[*i].act != Back)
            .collect();
        let stop = |i: &&usize| matches!(p.opts[**i].act, Pass | Done);
        rest.iter()
            .find(stop)
            .or(rest.first().filter(|_| rest.len() == 1))
            .copied()
    };
    for _ in 0..80 {
        let public =
            |d: &Duel| {
                let z = d.live.c(x).zone;
                z != Zone::Hand
                    || d.live.log.iter().chain(d.news()).any(|e| {
                        matches!(e.fact, Fact::Shown) && e.card.is_some_and(|o| o.uid == x)
                    })
            };
        if public(&a) || public(&b) {
            break;
        }
        let same = matches!((&a.ask, &b.ask), (Some(p), Some(q)) if (p.seat, p.ask, p.source, p.picked) == (q.seat, q.ask, q.source, q.picked));
        if same {
            assert_eq!(fa, fb, "hạt giống {seed}, sau {n} câu");
            let (p, q) = (a.ask.clone().unwrap(), b.ask.clone().unwrap());
            if p.seat == foe {
                assert_eq!(
                    p.opts.iter().map(key).collect::<Vec<_>>(),
                    q.opts.iter().map(key).collect::<Vec<_>>(),
                    "{seed}"
                );
            }
            let both: Vec<(usize, usize)> = (0..p.opts.len())
                .filter(|i| p.opts[*i].card != Some(x) && p.opts[*i].act != Back)
                .filter_map(|i| Some((i, q.opts.iter().position(|o| key(o) == key(&p.opts[i]))?)))
                .collect();
            if both.is_empty() {
                break;
            }
            let (i, j) = both[r.below(both.len())];
            a.play(i).unwrap();
            b.play(j).unwrap();
            n += 1;
        } else {
            // Một bên có thêm câu hỏi kín cho chủ lá: trả lời lặng lẽ rồi đợi bên kia.
            let lone = |d: &Duel, e: &Duel| {
                d.ask.as_ref().is_some_and(|p| p.seat == h)
                    && (d.answers.len() > e.answers.len()
                        || e.ask.as_ref().is_none_or(|q| {
                            q.seat != h || !matches!(q.ask, Ask::Trigger | Ask::Cost | Ask::Pick)
                        }))
            };
            let d = if lone(&a, &b) {
                &mut a
            } else if lone(&b, &a) {
                &mut b
            } else {
                break;
            };
            let Some(i) = quiet(d) else { break };
            d.play(i).unwrap();
        }
        for (d, f) in [(&a, &mut fa), (&b, &mut fb)] {
            let now = json(d, foe);
            if f.last() != Some(&now) {
                f.push(now);
            }
        }
    }
    n
}
#[test]
fn a_hidden_card_changes_nothing_for_the_other_seat() {
    let many: u64 = std::env::var("MEME_DUELS").map_or(300, |n| n.parse().unwrap());
    let asked: usize = (0..many).map(leak).sum();
    assert!(asked as u64 > many * 5, "so được quá ít: {asked}");
}
/// Bảng trạng thái sân nói đúng lá nào đang làm gì với quái nào, và ai đang bị cấm gì.
#[test]
fn the_field_says_what_acts_on_each_monster() {
    let told =
        |m: &[Mark]| -> Vec<(i32, String)> { m.iter().map(|m| (m.id, m.text.clone())).collect() };
    let print = |d: &Duel, u| i32::from(d.live.c(u).print);
    let mut s = table();
    let (v, f, b) = (s.unit(0, "V4"), s.open(1, "DRAIN"), s.unit(0, "BANNER"));
    let up = s.hand(0, "UP");
    let mut d = s.duel();
    d.use_(up).take(v).calm();
    let seen = d.view(1).sides[0]
        .units
        .iter()
        .find(|u| u.id == print(&d, v))
        .unwrap()
        .marks
        .clone();
    assert_eq!(
        told(&seen),
        [
            (-1, "Được +1000 công".into()),
            (print(&d, f), "Bị vô hiệu hiệu ứng".into())
        ]
    );
    // Lá cấm bị vô hiệu thì không cấm được ai.
    assert!(d.view(0).sides[0].bans.is_empty());
    assert!(d.live.negated(b));

    let mut s = table();
    let (v, b, _) = (s.unit(0, "V4"), s.unit(0, "BANNER"), s.wall(1, "V4", false));
    let d = s.duel();
    let view = d.view(1);
    let seen = view.sides[0]
        .units
        .iter()
        .find(|u| u.id == print(&d, v))
        .unwrap();
    assert_eq!(told(&seen.marks), [(print(&d, b), "Được +300 công".into())]);
    let ban = (
        print(&d, b),
        "Không được gọi đặc biệt quái từ mộ".to_string(),
    );
    for side in &view.sides {
        assert_eq!(told(&side.bans), std::slice::from_ref(&ban));
    }
    assert!(view.sides[1].units.iter().all(|u| u.marks.is_empty()));
}
/// Gói nói hiệu ứng nào đã hết lượt, và không để lộ lá kín cùng tên.
#[test]
fn the_packet_lists_effects_with_no_uses_left() {
    let told = |d: &Duel, me: Seat, seat: usize| -> Vec<(String, i8, i32, u8)> {
        let all = d.view(me).sides[seat].spent.clone();
        assert!(all.iter().all(|x| x.card.side == seat as i8));
        all.into_iter()
            .map(|x| (x.card.zone, x.card.slot, x.card.id, x.effect))
            .collect()
    };
    let mut s = table();
    let (ign, _, hard) = (s.unit(0, "IGN"), s.unit(0, "IGN"), s.unit(0, "HARD"));
    s.hand(0, "V3");
    s.hand(0, "HARD");
    s.unit(1, "HARD");
    let mut d = s.duel();
    assert!(told(&d, 0, 0).is_empty() && told(&d, 1, 0).is_empty());
    let said = |d: &Duel, u: Uid| {
        let all = d.view(0).actions;
        let slot = d.live.c(u).slot as i8;
        let x = all
            .into_iter()
            .find(|a| a.act == "activate" && a.card.zone == "monster" && a.card.slot == slot);
        x.map(|a| (a.text, a.words)).unwrap()
    };
    let want = [said(&d, ign), said(&d, hard)];
    d.use_(ign).calm();
    d.use_(hard).calm();
    let at = |u: Uid| (d.live.c(u).slot as i8, i32::from(d.live.c(u).print));
    let ((i, ign), (h, hard)) = (at(ign), at(hard));
    // Giới hạn theo lá chỉ chặn đúng lá đó. Giới hạn theo tên chặn cả lá cùng tên trên tay.
    let field = [
        ("monster".to_string(), i, ign, 0),
        ("monster".to_string(), h, hard, 0),
    ];
    let hand = ("hand".to_string(), 1, hard, 0);
    assert_eq!(told(&d, 0, 0), [&field[..], &[hand]].concat());
    // Đối thủ thấy lá ngửa, không thấy lá trên tay. Lá cùng tên của đối thủ có lượt riêng.
    assert_eq!(told(&d, 1, 0), field);
    assert!(told(&d, 0, 1).is_empty());
    // Đúng nguyên câu nút kích hoạt đã nói.
    let seen = d.view(0).sides[0].spent.clone();
    for (x, y) in seen.iter().zip(want) {
        assert_eq!((x.text.clone(), x.words.clone()), y);
    }
}
/// Mắt xích đang chờ và sự kiện kích hoạt đều mang đúng câu của nút đã bấm, cho cả hai ghế.
#[test]
fn an_activation_tells_both_seats_which_effect_it_was() {
    let r = made(
        r#"{"code":"TWO","name":"TWO","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"ignition","do":[{"gain":500}],"limit":{"copy":1}},{"kind":"ignition","do":[{"damage":300}],"limit":{"copy":1}}]}"#,
    );
    for k in 0..2 {
        // Đối thủ có lá đáp được thì chuỗi còn chờ, không có thì gói tới tay đã giải xong.
        for waits in [true, false] {
            let mut s = bench(r, "V6", 3, 0);
            s.unit(0, "TWO");
            if waits {
                s.set(1, "TD1");
            }
            let mut d = s.duel();
            let all = d.view(0).actions;
            let i = all
                .iter()
                .position(|a| a.act == "activate" && a.effect == k)
                .unwrap();
            let want = (all[i].text.clone(), all[i].words.clone());
            d.play(i).unwrap();
            for me in 0..2 {
                let v = d.view(me);
                assert_eq!(v.chain.len(), usize::from(waits));
                for l in v.chain {
                    assert_eq!((l.text, l.words), want);
                }
                let (used, rest): (Vec<_>, Vec<_>) =
                    v.events.into_iter().partition(|e| e.kind == "activated");
                let told: Vec<_> = used.into_iter().map(|e| (e.text, e.words)).collect();
                assert_eq!(told, std::slice::from_ref(&want));
                assert!(rest.iter().all(|e| e.text.is_empty() && e.words.is_empty()));
            }
        }
    }
}
/// Chế độ Auto bỏ qua câu hỏi lúc hết chặng, nên giao diện phải biết câu nào là câu đó.
#[test]
fn a_question_at_the_end_of_a_phase_says_so() {
    let mut s = table();
    s.set(1, "UP");
    s.unit(0, "V4");
    let draw = s.hand(0, "DRAW2");
    let mut d = s.duel();
    d.use_(draw);
    let ask = d.view(1).ask;
    assert_eq!((ask.kind.as_str(), ask.closing), ("respond", false));
    d.calm();
    d.end(Stage::BattleStart);
    let ask = d.view(1).ask;
    assert_eq!((ask.kind.as_str(), ask.closing), ("respond", true));
}
/// Bỏ qua ở những lúc này không mất gì: bàn mở lại ngay sau đó và lá vẫn dùng được.
#[test]
fn a_question_after_your_own_move_that_costs_nothing_to_skip_says_so() {
    let asked = |d: &Duel| {
        let ask = d.view(d.who()).ask;
        (d.who(), ask.kind, ask.spare)
    };
    // Bẫy nào cũng dùng được: hỏi mình trước, rồi hỏi đối thủ, rồi bàn mở lại.
    let mut s = table();
    let (unit, trap) = (s.hand(0, "V4"), s.set(0, "TD1"));
    let answer = s.set(1, "TD1");
    let mut d = s.duel();
    d.go(Summon, unit);
    assert_eq!(asked(&d), (0, "respond".into(), true));
    d.pass();
    assert_eq!(asked(&d), (1, "respond".into(), false));
    // Đối thủ mở chuỗi thì câu hỏi sau đó là câu thật.
    let mut chain = d.clone();
    chain.use_(answer);
    assert_eq!(asked(&chain), (0, "respond".into(), false));
    d.pass();
    assert!(d.idle() && d.who() == 0 && d.may_use(trap));
}
/// Lá chờ đúng việc vừa xảy ra thì bỏ qua là mất, kể cả ở lượt mình.
#[test]
fn a_question_that_loses_a_card_when_skipped_is_never_spare() {
    // Trigger đang chờ trên tay, rồi bẫy "khi có quái được gọi".
    for (zone, code) in [(Zone::Hand, "HANDWATCH"), (Zone::Support, "TORRENT")] {
        let mut s = table();
        let unit = s.hand(0, "V4");
        let waits = s.add(0, code, zone);
        s.set(0, "TD1");
        let mut d = s.duel();
        d.go(Summon, unit);
        assert_eq!(d.who(), 0, "{code}");
        assert!(d.may_use(waits), "{code}");
        assert!(!d.view(0).ask.spare, "{code}");
        d.pass();
        assert!(d.idle() && !d.may_use(waits), "{code}");
    }
    // Trong Damage Step, cả hai bỏ qua là sang nhịp sau chứ không mở lại.
    let mut s = table();
    let mine = s.unit(0, "V4");
    let foe = s.unit(1, "V3");
    let up = s.set(0, "UP");
    let mut d = s.duel();
    d.hit(mine, Some(foe));
    // Lúc vừa tuyên bố đánh thì bỏ qua không mất gì.
    assert_eq!((d.who(), d.view(0).ask.spare), (0, true));
    d.pass();
    assert!(d.idle() && d.may_use(up));
    d.end(Stage::DmgStart);
    assert_eq!((d.who(), d.q().ask), (0, Ask::Respond));
    assert!(d.may_use(up) && !d.view(0).ask.spare);
}
/// Quái thủ vừa đổi giữa đòn thì bỏ qua là phải chọn lại mục tiêu ngay, không được mở lại bàn (BAT-7).
#[test]
fn a_question_before_a_new_choice_of_target_is_never_spare() {
    let mut s = table();
    let mine = s.unit(0, "V4");
    let (up, call) = (s.set(0, "UP"), s.set(1, "CALL"));
    let back = s.grave(1, "V3");
    let mut d = s.duel();
    d.hit(mine, None);
    assert_eq!((d.who(), d.view(0).ask.spare), (0, true));
    d.pass().use_(call);
    if d.q().ask == Ask::Target {
        d.take(back);
    }
    while d.q().ask == Ask::Respond && !d.live.chain.is_empty() {
        d.pass();
    }
    assert_eq!((d.who(), d.q().ask), (0, Ask::Respond));
    assert!(d.may_use(up));
    assert!(!d.view(0).ask.spare);
    d.calm();
    assert_eq!(d.q().ask, Ask::Replay);
}
/// Mất quyền đánh thẳng mà không thay quái nào cũng buộc chọn lại (BAT-7).
#[test]
fn losing_direct_attack_without_moving_a_monster_still_requires_a_reply() {
    let mut s = table();
    let attacker = s.unit(0, "XDIRECT");
    let foe = s.unit(1, "V3");
    let negate = s.set(1, "CHALICE");
    let mine = s.set(0, "TD1");
    let mut d = s.at(Stage::BattleStep).duel();
    d.hit(attacker, None);
    assert!(d.may_use(mine) && d.view(0).ask.spare);
    d.pass().use_(negate).take(attacker);
    while !d.live.chain.is_empty() {
        d.pass();
    }
    assert_eq!((d.who(), d.q().ask), (0, Ask::Respond));
    assert!(d.may_use(mine) && !d.view(0).ask.spare);
    d.calm();
    assert_eq!(d.q().ask, Ask::Replay);
    assert!(d.can(Card, foe) && !d.may_use(mine));
}
/// Trong ván bừa, câu nào ghi là bỏ qua được thì bỏ qua xong mọi lá vẫn còn dùng được.
#[test]
fn skipping_a_spare_question_keeps_every_choice() {
    let mut seen = 0;
    for seed in 0..40 {
        super::fuzz::play(book(), &decks(&mut Rng(seed)), seed, |d| {
            let Some(p) = d.ask.as_ref().filter(|p| d.view(p.seat).ask.spare) else {
                return;
            };
            let uses = |p: &Prompt| -> Vec<Opt> {
                let all = p.opts.iter().filter(|o| o.act == Activate);
                all.copied().collect()
            };
            let (me, had) = (p.seat, uses(p));
            assert_eq!((p.ask, me), (Ask::Respond, d.live.active));
            let mut d = d.clone();
            d.calm();
            if had.is_empty() {
                return;
            }
            let next = d.q();
            assert_eq!((next.seat, next.ask), (me, Ask::Act));
            let now = uses(next);
            assert!(had.iter().all(|o| now.contains(o)), "{had:?} {now:?}");
            seen += 1;
        });
    }
    assert!(seen > 20, "{seen}");
}
