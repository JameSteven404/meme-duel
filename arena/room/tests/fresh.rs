//! Phòng đấu chạy luật mới: mỗi ghế chỉ nhận góc nhìn và số thứ tự của chính mình.
use meme_duel_room::Room;
use serde_json::{json, Value};

fn ask(room: &mut Room, request: Value) -> Value {
    serde_json::from_str(&room.request(request.to_string().as_bytes())).unwrap()
}
fn start(room: &mut Room, home: &str, away: &str, n: u64) -> Value {
    ask(
        room,
        json!({"op":"start","rules":3,"home":home,"away":away,"first":n%2,"seed":format!("{n:016x}")}),
    )
}
/// Ghế đang được hỏi.
fn due(doc: &Value) -> Option<usize> {
    (0..2).find(|s| {
        let actions = &doc["packets"][s]["state"]["actions"];
        !actions.as_array().unwrap().is_empty()
    })
}
fn play(room: &mut Room, doc: &Value, seat: usize, index: u64) -> Value {
    let rev = &doc["packets"][seat]["rev"];
    ask(
        room,
        json!({"op":"play","tape":doc["tape"],"seat":seat,"rev":rev,"index":index}),
    )
}

#[test]
fn whole_matches_survive_a_cold_restart_and_hide_the_other_hand() {
    let decks: Value = serde_json::from_str(include_str!("../../data/decks.json")).unwrap();
    let ids: Vec<&str> = decks
        .as_array()
        .unwrap()
        .iter()
        .map(|d| d["id"].as_str().unwrap())
        .collect();
    let mut longest = 0;
    for n in 0..6 {
        let mut room = Room::default();
        let mut doc = start(
            &mut room,
            ids[n * 5 % ids.len()],
            ids[(n * 7 + 3) % ids.len()],
            n as u64,
        );
        let mut answers = 0;
        while let Some(seat) = due(&doc) {
            answers += 1;
            let other = &doc["packets"][1 - seat];
            assert_eq!(other["state"]["ask"]["kind"], "wait");
            assert_eq!(other["hint"], -1);
            for s in 0..2 {
                let hand = doc["packets"][s]["state"]["sides"][1 - s]["hand"]
                    .as_array()
                    .unwrap();
                assert!(hand.iter().all(|c| c == -1));
                longest = longest.max(doc["packets"][s].to_string().len());
            }
            let pick = doc["packets"][seat]["hint"].as_u64().unwrap();
            // Câu trả lời của mình không làm số thứ tự của người kia nhúc nhích.
            let rev = other["rev"].clone();
            let next = play(&mut room, &doc, seat, pick);
            assert_eq!(next["packets"][1 - seat]["rev"], rev, "{next}");
            if answers % 25 == 0 {
                let again = ask(
                    &mut Room::default(),
                    json!({"op":"sync","tape":next["tape"]}),
                );
                assert_eq!(again, next);
            }
            doc = next;
        }
        assert_eq!(doc["over"], true);
        assert_ne!(doc["packets"][0]["state"]["reason"], "");
        assert!(answers > 20);
    }
    println!("gói dài nhất {longest} byte");
}

#[test]
fn only_the_asked_seat_with_its_own_number_may_answer() {
    let mut room = Room::default();
    let doc = start(&mut room, "meo", "ai-hoi", 4);
    let seat = due(&doc).unwrap();
    let tape = &doc["tape"];
    for (who, rev, index, error) in [
        (1 - seat, 0, 0, "turn"),
        (2, 0, 0, "turn"),
        (seat, 1, 0, "rev"),
        (seat, 0, 999, "index"),
    ] {
        let reply = ask(
            &mut room,
            json!({"op":"play","tape":tape,"seat":who,"rev":rev,"index":index}),
        );
        assert_eq!(reply["error"], error);
    }
    assert_eq!(ask(&mut room, json!({"op":"sync","tape":tape})), doc);
    let bent = tape.as_str().unwrap().replace("\"first\":0", "\"first\":1");
    assert_ne!(ask(&mut room, json!({"op":"sync","tape":bent})), doc);
    let odd = json!({"op":"start","rules":2,"home":"meo","away":"ai-hoi","first":0,"seed":"0000000000000000"});
    assert_eq!(ask(&mut room, odd)["error"], "request");
}
