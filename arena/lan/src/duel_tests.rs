use super::*;
use crate::toss::Table;
use meme_duel_core::duel::pool;

fn open(home: &str, away: &str, first: u8) -> Duel {
    Duel::start([home.into(), away.into()], first, [Style::default(); 2]).unwrap()
}
/// Cùng một ván mỗi lần chạy. Phòng thật không bao giờ nhận hạt giống qua mạng.
fn seeded(home: &str, away: &str, seed: u64) -> Duel {
    let mut table = open(home, away, 0);
    let start = json!({"op":"start","rules":RULES,"home":home,"away":away,"first":0,
        "seed":format!("{seed:016x}")});
    table.current = ask(&mut table.room, start).unwrap();
    table
}
fn seen(table: &Duel, seat: usize) -> Value {
    serde_json::from_slice(&table.event(seat, false).unwrap()).unwrap()
}
fn due(table: &Duel) -> Option<usize> {
    (0..2).find(|s| seen(table, *s)["packet"]["hint"] != -1)
}
fn answer(table: &mut Duel, seat: usize) {
    let index = seen(table, seat)["packet"]["hint"].as_u64().unwrap() as u32;
    let (round, rev) = (table.round, table.revs[seat]);
    table
        .apply(seat, Command::Play { round, rev, index }, Instant::now())
        .unwrap();
}
fn verify(v: &Value) -> Result<Option<ResultAck>> {
    verify_guest(&mut serde_json::to_vec(v).unwrap())
}

/// Gói của khách đến dở thì lệnh của chủ phải nằm chờ. Quãng chờ đó không trừ vào giờ của chủ.
#[test]
fn an_answer_is_timed_when_it_was_given() {
    let mut table = seeded("meo", "ai-hoi", 7);
    let (now, second) = (Instant::now(), std::time::Duration::from_secs(1));
    table.clock.ask(0, 0, now - 10 * second);
    let index = seen(&table, 0)["packet"]["hint"].as_u64().unwrap() as u32;
    let play = Command::Play {
        round: 1,
        rev: 0,
        index,
    };
    table.apply(0, play, now - 7 * second).unwrap();
    let left = table.clock.left(now)[0];
    assert!(left == BANK - 3 * second, "{left:?}");
}

#[test]
fn a_stalled_host_receives_every_packet_in_order() {
    let mut table = seeded("genshin", "ai-hoi", 7);
    let mut burst = Vec::new();
    while burst.len() < 40 {
        let seat = due(&table).expect("ván còn dài");
        answer(&mut table, seat);
        if table.news(0) {
            burst.push(table.event(0, false).unwrap());
        }
    }
    let serials: Vec<_> = burst
        .iter()
        .map(|b| serde_json::from_slice::<Value>(b).unwrap()["serial"].clone())
        .collect();
    // Do not let a fast polling loop mask a full event queue. The producer
    // finishes the entire legal burst before the host UI polls anything.
    let (finished, barrier) = std::sync::mpsc::channel();
    let mut host = crate::Session::spawn(move |ui| {
        let result = burst.into_iter().try_for_each(|event| ui.emit(event));
        finished.send(result).unwrap();
        result
    })
    .unwrap();
    let wait = std::time::Duration::from_secs(5);
    assert_eq!(barrier.recv_timeout(wait).unwrap(), Ok(()));
    for (k, serial) in serials.iter().enumerate() {
        let state: Value = serde_json::from_slice(host.poll().unwrap().as_bytes()).unwrap();
        assert_eq!(state["seat"], 0);
        assert_eq!(state["serial"], *serial);
        assert_eq!(
            k + 1,
            serial.as_u64().unwrap() as usize,
            "không nhảy số nào"
        );
    }
}

#[test]
fn a_seat_only_hears_what_changed_for_it() {
    let mut quiet = 0;
    for seed in 0..4 {
        let mut table = seeded("meo", "genshin", seed);
        assert!(table.news(0) && table.news(1));
        assert!(!table.news(0) && !table.news(1), "gửi rồi thì thôi");
        for _ in 0..150 {
            let Some(seat) = due(&table) else { break };
            let before = [seen(&table, 0), seen(&table, 1)];
            answer(&mut table, seat);
            assert_eq!(
                table.revs[seat],
                before[seat]["packet"]["rev"].as_u64().unwrap() as u32 + 1
            );
            for (s, was) in before.iter().enumerate() {
                let now = seen(&table, s);
                let same = now["packet"] == was["packet"];
                let old = was["serial"].as_u64().unwrap();
                assert_eq!(now["serial"], old + u64::from(!same));
                assert_eq!(table.news(s), !same);
                assert!(
                    s != seat || !same,
                    "người trả lời luôn thấy câu của mình được nhận"
                );
                quiet += u32::from(same);
            }
        }
    }
    assert!(
        quiet > 20,
        "chọn dở dang thì ghế kia không nhận gói nào: {quiet}"
    );
}

#[test]
fn every_deck_passes_the_guests_own_check() {
    let ids: Vec<_> = pool().decks.iter().map(|d| d.id.as_str()).collect();
    let mut longest = 0;
    for (k, home) in ids.iter().enumerate() {
        let mut table = open(home, ids[(k + 7) % ids.len()], (k % 2) as u8);
        for _ in 0..60 {
            for seat in 0..2 {
                let mut bytes = table.event(seat, false).unwrap();
                longest = longest.max(bytes.len());
                assert_eq!(verify_guest(&mut bytes).is_ok(), seat == 1);
                // Gói thật ra khỏi bước kiểm vẫn y như cũ, kể cả lời.
                let kept: Value = serde_json::from_slice(&bytes).unwrap();
                assert_eq!(kept["packet"], seen(&table, seat)["packet"]);
            }
            let Some(seat) = due(&table) else { break };
            answer(&mut table, seat);
        }
    }
    println!("{} bộ, gói dài nhất {longest} byte", ids.len());
}

#[test]
fn surrender_in_the_middle_of_a_chain_ends_it_without_a_replay() {
    let mut table = seeded("meo", "ai-hoi", 3);
    while seen(&table, 0)["packet"]["state"]["chain"] == json!([]) {
        let seat = due(&table).expect("ván nào cũng có chuỗi");
        answer(&mut table, seat);
    }
    let (tape, before) = (
        table.current.tape.clone(),
        [seen(&table, 0), seen(&table, 1)],
    );
    let rev = table.revs[0];
    table
        .apply(0, Command::Surrender { round: 1, rev }, Instant::now())
        .unwrap();
    assert_eq!(table.current.tape, tape);
    for (seat, old) in before.iter().enumerate() {
        let now = seen(&table, seat);
        let state = &now["packet"]["state"];
        assert_eq!(
            (&state["winner"], &state["reason"]),
            (&json!(1), &json!("surrender"))
        );
        assert_eq!(state["events"], old["packet"]["state"]["events"]);
        assert_eq!(
            (&state["chain"], &state["actions"]),
            (&json!([]), &json!([]))
        );
        assert_eq!(state["ask"]["kind"], "");
        assert_eq!(now["packet"]["rev"], old["packet"]["rev"]);
        assert_eq!(now["serial"], old["serial"].as_u64().unwrap() + 1);
    }
    assert!(verify(&seen(&table, 1)).unwrap().is_some());
}

#[test]
fn all_1600_field_and_familiar_pairs_survive_a_resumed_snapshot() {
    let mut table = open("meo", "ai-hoi", 1);
    let styles = || {
        (0..5).flat_map(|skin| {
            (0..8).map(move |familiar| Style {
                skin,
                familiar,
                stand: (skin + familiar + 1) % 5,
                ring: (skin + 2 * familiar + 3) % 5,
            })
        })
    };
    for home in styles() {
        for away in styles() {
            table.styles = [home, away];
            let mut bytes = table.event(1, true).unwrap();
            let frame: State<'_> = serde_json::from_slice(&bytes).unwrap();
            assert_eq!(frame.home_skin, home.skin);
            assert_eq!(frame.away_skin, away.skin);
            assert_eq!(frame.home_familiar, home.familiar);
            assert_eq!(frame.away_familiar, away.familiar);
            assert_eq!(frame.home_stand, home.stand);
            assert_eq!(frame.away_stand, away.stand);
            assert_eq!(frame.home_ring, home.ring);
            assert_eq!(frame.away_ring, away.ring);
            assert_eq!(verify_guest(&mut bytes), Ok(None));
        }
    }
}

#[test]
fn default_styles_and_unknown_ids_are_checked_for_both_seats() {
    let event = seen(&open("meo", "ai-hoi", 1), 1);
    for (field, limit) in [
        ("homeSkin", 5),
        ("awaySkin", 5),
        ("homeFamiliar", 8),
        ("awayFamiliar", 8),
        ("homeStand", 5),
        ("awayStand", 5),
        ("homeRing", 5),
        ("awayRing", 5),
    ] {
        assert_eq!(event[field], 0);
        let mut invalid = event.clone();
        for id in [limit, u32::MAX] {
            invalid[field] = json!(id);
            assert_eq!(verify(&invalid), Err(Fault::Request));
        }
        invalid.as_object_mut().unwrap().remove(field);
        assert_eq!(verify(&invalid), Err(Fault::Protocol));
        invalid[field] = json!(-1);
        assert_eq!(verify(&invalid), Err(Fault::Protocol));
    }
}

#[test]
fn the_guest_refuses_another_seats_packet_and_every_leak() {
    let table = open("meo", "ai-hoi", 1);
    let mut crossed = seen(&table, 0);
    crossed["seat"] = json!(1);
    assert_eq!(verify(&crossed), Err(Fault::Protocol));
    let valid = seen(&table, 1);
    assert_eq!(verify(&valid), Ok(None));
    let hide = |v: &mut Value, seat: usize, place: &str, id: i32| {
        let slot = v
            .pointer_mut(&format!("/packet/state/sides/{seat}/{place}"))
            .unwrap();
        slot["hidden"] = json!(true);
        slot["id"] = json!(id);
    };
    for (path, value) in [
        ("/packet/rules", json!(2)),
        ("/packet/hint", json!(-1)),
        ("/packet/hint", json!(9999)),
        ("/packet/state/actions", json!([])),
        ("/packet/state/actor", json!(0)),
        ("/packet/state/ask/kind", json!("wait")),
        ("/packet/state/winner", json!(1)),
        ("/packet/state/sides/0/hand/0", json!(123)),
        ("/packet/state/sides/0/extra/0", json!(123)),
        ("/packet/state/sides/1/hand/0", json!(-1)),
    ] {
        let mut bad = valid.clone();
        *bad.pointer_mut(path).unwrap() = value;
        assert_eq!(verify(&bad), Err(Fault::Protocol), "{path}");
    }
    for place in ["units/0", "supports/0", "ground"] {
        for (seat, good, bad) in [(0, -1, 101), (1, 101, -1)] {
            let mut event = valid.clone();
            hide(&mut event, seat, place, good);
            assert_eq!(verify(&event), Ok(None), "{seat} {place}");
            hide(&mut event, seat, place, bad);
            assert_eq!(verify(&event), Err(Fault::Protocol), "{seat} {place}");
        }
    }
    for (seat, id) in [(0, -1), (1, 101)] {
        for (key, value) in [
            ("marks", json!([{"id":3,"text":"+500 ATK"}])),
            ("overlay", json!([-1])),
            ("counters", json!([{"name":"1","n":1}])),
            ("negated", json!(true)),
        ] {
            let mut event = valid.clone();
            hide(&mut event, seat, "units/0", id);
            event["packet"]["state"]["sides"][seat]["units"][0][key] = value;
            assert_eq!(verify(&event), Err(Fault::Protocol), "{seat} {key}");
            event["packet"]["state"]["sides"][seat]["units"][0]["hidden"] = json!(false);
            event["packet"]["state"]["sides"][seat]["units"][0]["id"] = json!(101);
            assert_eq!(verify(&event), Ok(None));
        }
    }
    // Quái Xyz lật úp vẫn giữ nguyên liệu, và nguyên liệu là tin công khai.
    for (seat, id) in [(0, -1), (1, 101)] {
        let mut event = valid.clone();
        hide(&mut event, seat, "units/0", id);
        event["packet"]["state"]["sides"][seat]["units"][0]["overlay"] = json!([5, 6]);
        assert_eq!(verify(&event), Ok(None), "{seat} materials");
    }
    let mut event = valid.clone();
    hide(&mut event, 0, "units/0", -1);
    event["packet"]["state"]["sides"][0]["units"][0]["atk"] = json!(1800);
    assert_eq!(verify(&event), Err(Fault::Protocol));
}

#[test]
fn the_guest_refuses_what_its_screen_cannot_draw() {
    let valid = seen(&open("meo", "ai-hoi", 1), 1);
    let link = |seat: i32, slot: i32, id: i32| {
        json!([{"seat":seat,"side":0,"zone":"support","slot":slot,"id":id,"effect":0,
            "text":"","words":"","targets":[],"state":"waiting"}])
    };
    for (path, value, fine) in [
        ("active", json!(7), false),
        ("chain", link(1, 4, 0), true),
        ("chain", link(5, 4, 0), false),
        ("chain", link(-1, 4, 0), false),
        ("chain", link(0, 5, 0), false),
        ("chain", link(0, 0, 1_000_000), false),
        ("fight/from/side", json!(9), false),
        ("sides/0/grave", json!([1_000_000]), false),
        (
            "sides/0/units/0/counters",
            json!([{"name":"Mua thẻ đi","n":1}]),
            false,
        ),
        ("events", json!(vec![json!({}); 100_000]), false),
    ] {
        let mut event = valid.clone();
        *event.pointer_mut(&format!("/packet/state/{path}")).unwrap() = value;
        assert_eq!(verify(&event).is_ok(), fine, "{path}");
    }
}
/// Chữ khách thấy do lõi của khách dựng từ `words`. Khoá lặp cũng chỉ còn đúng bản đã kiểm.
#[test]
fn the_host_cannot_put_its_own_words_on_the_guests_screen() {
    let valid = seen(&open("meo", "ai-hoi", 1), 1).to_string();
    let deep = "^ 1\n".repeat(100_000) + "=1";
    for (words, text) in [
        ("+ 2\n=1\n=2", "12"),
        ("", ""),
        ("=Mua thẻ đi", ""),
        (&deep, ""),
    ] {
        let mark = json!({"id":3,"text":"Mua thẻ đi","words":words});
        let twice = format!("\"bans\":[7],\"bans\":[{mark}]");
        let mut body = valid.replacen("\"bans\":[]", &twice, 1).into_bytes();
        assert_eq!(verify_guest(&mut body), Ok(None));
        let body = String::from_utf8(body).unwrap();
        assert!(!body.contains("Mua thẻ") && !body.contains("[7]"));
        let v: Value = serde_json::from_str(&body).unwrap();
        assert_eq!(v["packet"]["state"]["sides"][0]["bans"][0]["text"], text);
    }
}

#[test]
fn voluntary_end_never_appends_to_tape_or_reuses_last_round_clicks() {
    let mut table = open("meo", "ai-hoi", 1);
    let tape = table.current.tape.clone();
    table
        .apply(0, Command::Surrender { round: 1, rev: 0 }, Instant::now())
        .unwrap();
    assert!(table.current.tape == tape);
    for seat in [1, 0] {
        let event = seen(&table, seat);
        assert_eq!(event["packet"]["state"]["winner"], 1);
        assert_eq!(event["packet"]["rev"], 0);
        assert_eq!(event["packet"]["state"]["actions"], json!([]));
        table
            .apply(
                seat,
                Command::Rematch {
                    round: 1,
                    deck: if seat == 1 { "meo" } else { "ai-hoi" }.into(),
                },
                Instant::now(),
            )
            .unwrap();
    }
    // Đủ hai phiếu: tung xu lại, mỗi người giữ bộ vừa chọn.
    let mut next = Table::Toss(table.rematch().unwrap().unwrap());
    next.expire().unwrap();
    next.expire().unwrap();
    let Table::Duel(mut table) = next else {
        panic!("hết giờ hai bước là vào ván")
    };
    assert_eq!(table.round, 2);
    assert_eq!(table.decks, ["ai-hoi", "meo"]);
    let stale = Command::Play {
        round: 1,
        rev: 0,
        index: 0,
    };
    assert_eq!(table.apply(0, stale, Instant::now()), Err(Fault::Round));
    assert_eq!((table.revs, table.serials), ([0; 2], [0; 2]));
}

#[test]
fn a_match_that_ends_inside_a_chain_still_reaches_the_guest() {
    let decks = &pool().decks;
    let start = |seed: usize| {
        let away = &decks[seed * 7 % decks.len()].id;
        seeded(&decks[seed % decks.len()].id, away, seed as u64)
    };
    // Máy đấu đổi thì ván kết thúc giữa chuỗi cũng đổi, nên tìm lấy một ván thay vì ghim hạt giống.
    let seed = (0..400)
        .find(|&seed| {
            let mut table = start(seed);
            while let Some(seat) = due(&table) {
                answer(&mut table, seat);
            }
            seen(&table, 1)["packet"]["state"]["chain"] != json!([])
        })
        .expect("một ván kết thúc giữa chuỗi");
    let mut table = start(seed);
    while let Some(seat) = due(&table) {
        assert_eq!(verify(&seen(&table, 1)), Ok(None));
        answer(&mut table, seat);
    }
    assert!(verify(&seen(&table, 1)).unwrap().is_some());
}

#[test]
fn running_out_of_time_loses_the_round_and_a_rematch_starts_a_fresh_clock() {
    let ago = |n: u64| Instant::now() - std::time::Duration::from_secs(n);
    let mut table = seeded("meo", "ai-hoi", 3);
    let start = seen(&table, 1);
    assert_eq!(start["clock"], json!([300_000, 300_000]));
    assert!(start["ticking"] == 0 && start["grace"].as_u64().unwrap() > 25_000);
    // Báo chiếu xong bằng số cũ hay từ ghế không được hỏi thì đồng hồ vẫn chờ.
    let done = |serial| Command::Seen { round: 1, serial };
    table.apply(0, done(9), Instant::now()).unwrap();
    table.apply(1, done(0), Instant::now()).unwrap();
    assert!(seen(&table, 0)["grace"].as_u64().unwrap() > 25_000);
    table.apply(0, done(0), Instant::now()).unwrap();
    assert_eq!(seen(&table, 0)["grace"], 0);
    assert!(
        !table.news(0) || !table.news(0),
        "đồng hồ không sinh gói riêng"
    );
    // Chơi tới lượt sau: giờ đã tiêu được hồi lại một phần.
    while seen(&table, 0)["packet"]["state"]["turn"] == 1 {
        let seat = due(&table).unwrap();
        table.clock.ask(seat, 0, ago(20));
        answer(&mut table, seat);
    }
    assert!(verify(&seen(&table, 1)).is_ok());
    let seat = due(&table).unwrap();
    let old = seen(&table, seat);
    table.clock.ask(seat, 0, ago(400));
    assert!(table.due().unwrap() < Instant::now());
    table.expire().unwrap();
    let end = seen(&table, 1);
    let state = &end["packet"]["state"];
    assert_eq!(
        (&state["winner"], &state["reason"]),
        (&json!(1 - seat), &json!("time"))
    );
    assert_eq!(
        (&end["ticking"], &end["clock"][seat]),
        (&json!(-1), &json!(0))
    );
    assert_eq!(seen(&table, seat)["packet"]["rev"], old["packet"]["rev"]);
    assert!(verify(&end).unwrap().is_some());
    assert_eq!(table.expire(), Err(Fault::Over));
    for seat in 0..2 {
        let deck = "meo".into();
        table
            .apply(seat, Command::Rematch { round: 1, deck }, Instant::now())
            .unwrap();
    }
    let mut next = Table::Toss(table.rematch().unwrap().unwrap());
    next.expire().unwrap();
    next.expire().unwrap();
    let start: Value = serde_json::from_slice(&next.event(1, false).unwrap()).unwrap();
    assert_eq!(start["clock"], json!([300_000, 300_000]));
}

#[test]
fn a_lost_link_stops_the_clock() {
    let ago = |n: u64| Instant::now() - std::time::Duration::from_secs(n);
    let mut table = open("meo", "ai-hoi", 0);
    table.clock.ask(0, 0, ago(100));
    table.hold(ago(40));
    table.hold(Instant::now());
    assert_eq!(table.due(), None);
    let left = table.clock.left(Instant::now())[0].as_secs();
    assert!((239..=240).contains(&left), "{left}");
    table.wake().unwrap();
    let back = seen(&table, 0);
    assert!(back["ticking"] == 0 && back["grace"].as_u64().unwrap() > 25_000);
}
