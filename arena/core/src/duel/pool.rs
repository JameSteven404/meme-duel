//! Kho lá và bộ dựng sẵn của luật mới, đọc một lần từ `arena/data`.
use super::check::legal_deck;
use super::data::Row;
use super::run::digest;
use super::state::Rules;
use crate::Deck;
use std::sync::OnceLock;

pub struct Pool {
    pub rules: Rules,
    pub decks: Vec<Deck>,
    /// Mã băm mọi dòng hiệu ứng: hai máy khác mã này thì không vào chung phòng được.
    pub effects: String,
}
/// `check` không chạy ở đây: phép thử `content` đã chặn dữ liệu sai trước khi đóng gói.
pub fn pool() -> &'static Pool {
    static POOL: OnceLock<Pool> = OnceLock::new();
    POOL.get_or_init(|| {
        let rows = include_str!("../../../data/effects.jsonl").lines();
        let rules = Rules::new(
            rows.map(|l| serde_json::from_str::<Row>(l).expect("effects.jsonl"))
                .collect(),
        );
        let codes = rules.rows.iter().map(|r| r.code.clone()).collect();
        Pool {
            effects: digest(&rules, codes),
            decks: serde_json::from_str(include_str!("../../../data/decks.json"))
                .expect("decks.json"),
            rules,
        }
    })
}
impl Pool {
    /// Bộ do người chơi xếp: ghi bằng mã bền hoặc mã lá đều được, trả về bộ ghi bằng mã lá.
    pub fn deck(&self, d: &Deck) -> Result<Deck, String> {
        let book = crate::catalog();
        let code = |id: &String| {
            let old = book.id(id).map(|i| &crate::card(i).code);
            let code = old.unwrap_or(id);
            match self.rules.find(code) {
                Some(p) => Ok(&self.rules.rows[p as usize]),
                None => Err(match book.id(id) {
                    Some(i) => format!("\"{}\" chưa dùng được ở luật mới.", crate::card(i).name),
                    None => "Bộ bài có lá không tồn tại.".into(),
                }),
            }
        };
        let rows = |ids: &[String]| ids.iter().map(code).collect::<Result<Vec<_>, String>>();
        let (main, extra) = (rows(&d.main)?, rows(&d.extra)?);
        legal_deck(&main, &extra)?;
        let codes = |v: Vec<&Row>| v.into_iter().map(|r| r.code.clone()).collect();
        Ok(Deck {
            id: d.id.clone(),
            name: d.name.clone(),
            main: codes(main),
            extra: codes(extra),
        })
    }
}
