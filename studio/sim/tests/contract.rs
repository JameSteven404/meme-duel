use meme_duel_core::duel::{pool, Row, Type};
use meme_duel_studio::{request, MAX_INPUT, MAX_OUTPUT, RULES};
use serde_json::{json, Value};

fn run(q: Value) -> Value {
    let out = request(&serde_json::to_vec(&q).unwrap());
    assert!(out.len() <= MAX_OUTPUT);
    serde_json::from_str(&out).unwrap()
}
fn rejected(q: Value, field: &str) {
    let v = run(q);
    assert_eq!(v["ok"], false);
    let issues = v["issues"].as_array().unwrap();
    assert!(
        issues.iter().any(|i| i["field"] == field),
        "{field}: {issues:?}"
    );
    assert!(v.get("before").is_none());
}
fn rows() -> &'static [Row] {
    &pool().rules.rows
}
fn sim(code: &str, draft: Value, home: &str) -> Value {
    json!({"op":"simulate","code":code,"draft":draft,"home":home,"away":"meo",
        "seed":"0123456789abcdef","pairs":2,"bot":1})
}

#[test]
fn every_card_round_trips_unchanged() {
    for (i, r) in rows().iter().enumerate() {
        let v = run(json!({"op":"preview","code":r.code}));
        assert_eq!(v["ok"], true, "{} {}", r.code, v["issues"]);
        assert_eq!(v["ruleset"], RULES);
        assert_eq!(v["base"], v["card"], "{}", r.code);
        assert_eq!(v["original"], v["suggested"], "{}", r.code);
        assert_eq!(v["card"]["name"], r.name);
        assert_eq!(v["warnings"], json!([]), "{}", r.code);
        if i % 9 != 0 {
            continue;
        }
        // Gửi lại đúng nội dung gốc thì không có gì đổi.
        let again = run(json!({"op":"preview","code":r.code,"draft":v["original"]}));
        assert_eq!(again["card"], v["card"]);
        assert_eq!(again["ok"], true);
    }
}
#[test]
fn an_unchanged_card_plays_the_same_games() {
    for (code, home) in [("MM-01", "ai-hoi"), ("MM-E1", "ai-hoi")] {
        let home = match run(json!({"op":"preview","code":code}))["decks"][0]["id"].as_str() {
            Some(id) => id.to_owned(),
            None => home.to_owned(),
        };
        let v = run(sim(code, json!({}), &home));
        assert_eq!(v["ok"], true, "{}", v["issues"]);
        assert_eq!(v["before"], v["after"], "{code}");
        assert_eq!(v["before"]["games"], 4);
        assert_eq!(v["changed"], 0);
    }
}
#[test]
fn a_huge_attack_wins_more_and_leaves_the_catalogue_alone() {
    let before = pool().effects.clone();
    let home = run(json!({"op":"preview","code":"MM-01"}))["decks"][0]["id"].clone();
    let q = |atk: i32| {
        let mut q = sim(
            "MM-01",
            json!({"atk":atk,"level":4}),
            home.as_str().unwrap(),
        );
        q["pairs"] = json!(4);
        run(q)
    };
    let (weak, strong) = (q(0), q(5000));
    assert_eq!(strong["ok"], true, "{}", strong["issues"]);
    assert!(strong["after"]["wins"].as_u64() > weak["after"]["wins"].as_u64());
    assert_eq!(strong["before"]["wins"], weak["before"]["wins"]);
    assert_eq!(q(5000), strong, "chạy lại phải ra y hệt");
    assert_eq!(pool().effects, before);
}
#[test]
fn a_card_borrows_the_whole_effect_of_another() {
    let spell = rows().iter().find(|r| r.ty == Type::Spell).unwrap();
    let v = run(json!({"op":"preview","code":"MM-01","draft":{"effect":spell.code}}));
    // Phép không có cấp, công, thủ: báo lỗi và đưa sẵn bản sửa.
    assert_eq!(v["ok"], false);
    assert_eq!(v["suggested"]["atk"], 0);
    let fixed = run(json!({"op":"preview","code":"MM-01","draft":v["suggested"]}));
    assert_eq!(fixed["ok"], true, "{}", fixed["issues"]);
    assert_eq!(fixed["card"]["kind"], "spell");
    assert_eq!(fixed["warnings"].as_array().unwrap().len(), 1);
    let lent = run(json!({"op":"preview","code":spell.code}));
    assert_eq!(fixed["card"]["text"], lent["card"]["text"]);
}
/// "Trừ lá này" trong hiệu ứng mượn phải chỉ về lá mượn.
#[test]
fn a_borrowed_effect_speaks_about_its_new_card() {
    let own = |r: &&Row| {
        serde_json::to_string(&r.fx)
            .unwrap()
            .contains(&format!("\"except\":\"{}\"", r.code))
    };
    let lender = rows()
        .iter()
        .filter(|r| r.ty == Type::Effect)
        .find(own)
        .unwrap();
    let v = run(json!({"op":"preview","code":"MM-01","draft":{"effect":lender.code}}));
    assert_eq!(v["ok"], true, "{}", v["issues"]);
    let text = v["card"]["text"].as_str().unwrap();
    assert!(!text.contains(&lender.name), "{text}");
}
#[test]
fn bad_input_names_the_field() {
    let edit = |draft: Value| json!({"op":"preview","code":"MM-01","draft":draft});
    for (draft, field) in [
        (json!({"level":0}), "level"),
        (json!({"level":13}), "level"),
        (json!({"atk":-1}), "atk"),
        (json!({"atk":800.5}), "atk"),
        (json!({"def":5001}), "def"),
        (json!({"tuner":"yes"}), "tuner"),
        (json!({"theme":"Không có"}), "theme"),
        (json!({"name":""}), "name"),
        (json!({"name":"<b>"}), "name"),
        (json!({"name":rows()[1].name.to_uppercase()}), "name"),
        // Lá đang cất, không có dòng luật mới.
        (json!({"name":"Aura Farming"}), "name"),
        (json!({"effect":"ZZZ"}), "effect"),
        (json!({"effect":"X1"}), "effect"),
        (json!({"fx":[]}), "request"),
    ] {
        rejected(edit(draft), field);
    }
    rejected(json!({"op":"preview","code":"ZZZ"}), "code");
    rejected(json!({"op":"write","code":"MM-01"}), "request");
    let big = request(&vec![b' '; MAX_INPUT + 1]);
    assert!(big.contains("\"ok\":false"));
    for (key, value) in [
        ("home", json!("khong-co")),
        ("away", json!("khong-co")),
        ("pairs", json!(0)),
        ("pairs", json!(17)),
        ("bot", json!(2)),
        ("seed", json!("123")),
    ] {
        let mut q = sim("MM-01", json!({}), "ai-hoi");
        q[key] = value;
        rejected(q, key);
    }
}
#[test]
fn extra_deck_cards_keep_their_recipe() {
    let base = rows().iter().find(|r| r.ty == Type::Synchro).unwrap();
    rejected(
        json!({"op":"preview","code":base.code,"draft":{"level":base.level + 1}}),
        "level",
    );
    rejected(
        json!({"op":"preview","code":base.code,"draft":{"effect":"MM-01"}}),
        "effect",
    );
}
#[test]
fn the_winning_set_is_locked() {
    for code in ["X1", "X2", "X3", "X4", "X5"] {
        let v = run(json!({"op":"preview","code":code}));
        assert_ne!(v["locked"], "", "{code}");
        rejected(
            json!({"op":"preview","code":code,"draft":{"atk":100}}),
            "code",
        );
        rejected(sim(code, json!({}), "phong-an"), "code");
    }
}
