//! Mười bản dịch dịch từng cụm từ. Cụm nào đang in trên lá cũng phải có trong bảng dịch, đúng câu tiếng Việt hiện tại.
use meme_duel_core::duel::{pool, printed, PHRASES};
use std::collections::HashMap;

#[derive(serde::Deserialize)]
struct Book {
    phrases: HashMap<String, Vec<String>>,
}
#[test]
fn every_phrase_on_a_card_is_translated() {
    let book: Book = serde_json::from_str(include_str!("../../data/card-words.json")).unwrap();
    let core: HashMap<_, _> = PHRASES.iter().copied().collect();
    for (key, row) in &book.phrases {
        assert_eq!(core.get(key.as_str()), Some(&row[0].as_str()), "{key}");
    }
    let rows = &pool().rules.rows;
    for r in rows {
        for line in printed(r, rows).words.lines() {
            let key = line.split(' ').next().unwrap();
            let plain = line.starts_with('=') || matches!(key, "" | "+" | "^");
            assert!(plain || book.phrases.contains_key(key), "{}: {key}", r.code);
        }
    }
}
