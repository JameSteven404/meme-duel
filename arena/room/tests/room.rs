use meme_duel_core::duel::{pool, Match, Tape, TAPE};
use meme_duel_room::{Room, MAX_INPUT};
use serde_json::{json, Value};

fn send(room: &mut Room, req: Value) -> Value {
    serde_json::from_str(&room.request(&serde_json::to_vec(&req).unwrap())).unwrap()
}
fn start(seed: &str, first: usize) -> Value {
    json!({"op":"start","rules":TAPE,"home":"meo","away":"ai-hoi","seed":seed,"first":first})
}
fn sync(tape: &str) -> Value {
    json!({"op":"sync","tape":tape})
}
fn play(tape: &str, seat: u64, rev: u64, index: u64) -> Value {
    json!({"op":"play","seat":seat,"rev":rev,"index":index,"tape":tape})
}
fn text(reply: &Value) -> &str {
    reply["tape"].as_str().unwrap()
}
/// Ghế đang được hỏi.
fn due(reply: &Value) -> Option<usize> {
    (0..2).find(|&s| reply["packets"][s]["hint"] != -1)
}
/// Gói trả lời khớp ván dựng lại từ băng, và mỗi ghế chỉ thấy phần của mình.
fn verify(reply: &Value) {
    let game = Match::open(serde_json::from_str(text(reply)).unwrap()).unwrap();
    assert_eq!(reply["over"], game.duel.ask.is_none());
    for seat in 0..2u8 {
        let packet = &reply["packets"][seat as usize];
        assert_eq!(packet["state"], json!(game.duel.view(seat)));
        assert_eq!(
            (&packet["rules"], &packet["rev"]),
            (&json!(TAPE), &json!(game.duel.rev(seat)))
        );
        let other = &packet["state"]["sides"][1 - seat as usize];
        for zone in ["hand", "extra"] {
            let cards = other[zone].as_array().unwrap();
            assert!(cards.iter().all(|id| *id == -1), "{zone}");
        }
        if game.duel.ask.as_ref().map(|p| p.seat) != Some(seat) {
            assert_eq!(packet["state"]["actions"], json!([]));
            assert_eq!(packet["hint"], -1);
        }
    }
}

#[test]
fn every_deck_opens_from_either_seat_and_restores_cold() {
    let mut room = Room::default();
    let decks = &pool().decks;
    for (i, deck) in decks.iter().enumerate() {
        let away = &decks[(i + 1) % decks.len()];
        for (first, seed) in [(0, 0), (1, u64::MAX)] {
            let response = send(
                &mut room,
                json!({
                    "op":"start","rules":TAPE,"home":deck.id,"away":away.id,"first":first,
                    "seed":format!("{seed:016X}")
                }),
            );
            verify(&response);
            let tape: Tape = serde_json::from_str(text(&response)).unwrap();
            assert_eq!((tape.seed, tape.first), (seed, first));
            let cold = send(&mut Room::default(), sync(text(&response)));
            assert_eq!(cold, response);
        }
    }
}

#[test]
fn malformed_json_bad_seed_and_spurious_fields_are_rejected() {
    let mut room = Room::default();
    let bad = json!({"error":"request"});
    for bytes in [
        &[][..],
        &[0xff],
        br#"{"op":"sync","tape":"a","tape":"b"}"#,
        br#"{"op":"sync","op":"sync","tape":"a"}"#,
        &vec![b' '; MAX_INPUT + 1],
    ] {
        assert_eq!(room.request(bytes), bad.to_string());
    }
    let with = |key: &str, value: Value| {
        let mut req = start("0000000000000001", 0);
        req[key] = value;
        req
    };
    let mut unruled = with("first", json!(1));
    unruled.as_object_mut().unwrap().remove("rules");
    for input in [
        start("", 0),
        start("+000000000000001", 0),
        start("0x00000000000001", 0),
        start("000000000000001", 0),
        start("00000000000000001", 0),
        start("0000000000000001", 2),
        // Luật cũ đã gỡ.
        unruled,
        with("rules", json!(0)),
        with("rules", json!(2)),
        with("seed", json!(1)),
        with("custom", json!(null)),
        json!(null),
        json!({"op":"sync","tape":{} }),
        json!({"op":"sync","tape":"{}","side":1}),
        json!({"op":"play","tape":"","seat":0,"rev":0,"index":0,"id":"free"}),
        json!({"op":"play","tape":"","seat":0,"rev":-1,"index":0}),
        json!({"op":"play","tape":"","seat":0,"rev":1,"index":0.1}),
        json!({"op":"save"}),
    ] {
        assert_eq!(send(&mut room, input.clone()), bad, "{input}");
    }
    for side in ["home", "away"] {
        assert_eq!(
            send(&mut room, with(side, json!("unlisted"))),
            json!({"error":"deck"})
        );
    }
}

#[test]
fn bad_turn_wrong_revision_and_large_indices_never_advance_the_game() {
    let mut room = Room::default();
    let original = send(&mut room, start("fedcba9876543210", 1));
    let tape = text(&original);
    let me = due(&original).unwrap();
    let rev = original["packets"][me]["rev"].as_u64().unwrap();
    let count = original["packets"][me]["state"]["actions"]
        .as_array()
        .unwrap()
        .len() as u64;
    let (seat, foe) = (me as u64, 1 - me as u64);
    for (seat, rev, index, code) in [
        (foe, rev, 0, "turn"),
        (2, rev, 0, "turn"),
        (0x1_0000_0000 + seat, rev, 0, "turn"),
        (seat, rev + 1, 0, "rev"),
        (seat, 0x1_0000_0000 + rev, 0, "rev"),
        (seat, u64::MAX, 0, "rev"),
        (seat, rev, 0x1_0000_0000, "index"),
        (seat, rev, u64::MAX, "index"),
        (seat, rev, count, "index"),
    ] {
        assert_eq!(
            send(&mut room, play(tape, seat, rev, index)),
            json!({"error":code})
        );
        assert_eq!(send(&mut room, sync(tape)), original);
    }
    let moved = send(&mut room, play(tape, seat, rev, 0));
    verify(&moved);
    // A worker can interleave independent rooms sharing the same isolate.
    let other = send(&mut room, start("fedcba9876543211", 1));
    assert_ne!(moved["tape"], other["tape"]);
    assert_eq!(send(&mut room, sync(text(&moved))), moved);
    assert_eq!(send(&mut room, sync(text(&other))), other);
}

#[test]
fn malformed_replay_cannot_substitute_a_custom_deck_or_an_illegal_move() {
    let mut room = Room::default();
    let first = send(&mut room, start("000000000000002a", 0));
    let me = due(&first).unwrap();
    let rev = first["packets"][me]["rev"].as_u64().unwrap();
    let valid = send(&mut room, play(text(&first), me as u64, rev, 0));
    let tape = text(&valid);
    let edit = |change: &dyn Fn(&mut Tape)| {
        let mut t: Tape = serde_json::from_str(tape).unwrap();
        change(&mut t);
        serde_json::to_string(&t).unwrap()
    };
    for changed in [
        edit(&|t| t.decks[0].name.push('!')),
        edit(&|t| t.decks[1].main.reverse()),
    ] {
        assert_eq!(send(&mut room, sync(&changed)), json!({"error":"deck"}));
    }
    for bad in [
        edit(&|t| t.version += 1),
        edit(&|t| t.version = 2),
        edit(&|t| t.first = 2),
        edit(&|t| t.moves[0] = u16::MAX),
        edit(&|t| t.decoy = false),
        String::new(),
        "null".into(),
        "x".repeat(768 * 1024 + 1),
        tape.replacen('{', r#"{"custom":false,"#, 1),
    ] {
        assert_eq!(send(&mut room, sync(&bad)), json!({"error":"tape"}));
        assert_eq!(
            send(&mut room, play(&bad, 0, 0, 0)),
            json!({"error":"tape"})
        );
    }
    assert_eq!(send(&mut room, sync(tape)), valid);
}

#[test]
fn whole_matches_stay_private_and_an_end_is_final() {
    for (seed, home, away) in [(1u64, "meo", "ai-hoi"), (2, "murica", "f1")] {
        let mut room = Room::default();
        let mut begin = start(&format!("{seed:016x}"), seed as usize % 2);
        (begin["home"], begin["away"]) = (json!(home), json!(away));
        let mut reply = send(&mut room, begin);
        let mut moves = 0;
        while let Some(me) = due(&reply) {
            let packet = &reply["packets"][me];
            let (rev, hint) = (packet["rev"].as_u64(), packet["hint"].as_u64());
            let next = play(text(&reply), me as u64, rev.unwrap(), hint.unwrap());
            reply = send(&mut room, next);
            if moves % 25 == 0 {
                verify(&reply);
                assert_eq!(send(&mut Room::default(), sync(text(&reply))), reply);
            }
            moves += 1;
            assert!(moves < 3000);
        }
        verify(&reply);
        assert_eq!(reply["over"], true);
        for seat in 0..2 {
            assert_eq!(
                send(&mut room, play(text(&reply), seat, 0, 0)),
                json!({"error":"over"})
            );
        }
    }
}
