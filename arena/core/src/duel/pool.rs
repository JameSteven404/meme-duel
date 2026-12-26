//! Kho lá và bộ dựng sẵn của luật mới, đọc một lần từ `arena/data`.
mod meme;

use super::check::legal_deck;
use super::data::Row;
use super::run::{digest, stamp, Duel, Tape};
use super::state::{Rules, Seat};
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
        let text = include_str!("../../../data/effects.jsonl");
        // Chỉ bản thử mới đọc kho khác, để đo cân bằng mà không đổi dữ liệu thật.
        #[cfg(test)]
        let text =
            std::env::var("MEME_POOL").map_or(text, |p| std::fs::read_to_string(p).unwrap().leak());
        let rows = text.lines();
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
    /// Bộ người chơi tự xếp. Không dùng tiêu chí biên tập bộ mẫu của [`crate::Catalog::validate`].
    /// Chuyển mã, kiểm luật chung, rồi đối chiếu danh sách giới hạn của danh mục.
    pub fn deck(&self, d: &Deck) -> Result<Deck, String> {
        let book = crate::catalog();
        let main = meme::rows(book, &self.rules, &d.main)?;
        let extra = meme::rows(book, &self.rules, &d.extra)?;
        legal_deck(&main, &extra)?;
        meme::limits(book, &main, &extra)?;
        let codes = |v: Vec<&Row>| v.into_iter().map(|r| r.code.clone()).collect();
        Ok(Deck {
            id: d.id.clone(),
            name: d.name.clone(),
            main: codes(main),
            extra: codes(extra),
        })
    }
}

/// Một ván đang mở, kèm những gì cần để ghi băng. Game và phòng đấu dùng chung.
pub struct Match {
    pub duel: Duel,
    decks: [Deck; 2],
    seed: u64,
    first: Seat,
    // Hai bộ bài riêng của Match không đổi. Chỉ tính mã hiệu ứng ở lần
    // ghi đầu, kể cả khi mở từ băng cũ chưa đi nước nào.
    effects: OnceLock<(&'static Rules, String)>,
}
impl Match {
    /// Hai bộ bài phải đúng luật từ trước. `decoy` hỏi cả khi không đáp được, để khoảng dừng không khai lá trên tay.
    pub fn start(decks: [Deck; 2], seed: u64, first: Seat, decoy: bool) -> Result<Self, String> {
        if first > 1 {
            return Err("Người đi trước không hợp lệ.".into());
        }
        Ok(Self {
            duel: Duel::start(&pool().rules, &decks, seed, first, decoy),
            decks,
            seed,
            first,
            effects: OnceLock::new(),
        })
    }
    pub fn open(tape: Tape) -> Result<Self, String> {
        Ok(Self {
            duel: Duel::replay(&pool().rules, &tape)?,
            decks: tape.decks,
            seed: tape.seed,
            first: tape.first,
            effects: OnceLock::new(),
        })
    }
    /// Ván trên bàn dựng sẵn. Nó không có bộ bài để chia lại, nên không ghi băng.
    pub(super) fn set(duel: Duel) -> Self {
        Self {
            duel,
            decks: Default::default(),
            seed: 0,
            first: 0,
            effects: OnceLock::new(),
        }
    }
    pub fn tape(&self) -> Tape {
        let rules = self.duel.base.r;
        let (source, data) = self
            .effects
            .get_or_init(|| (rules, stamp(rules, &self.decks)));
        // Mã thử có thể thay toàn bộ Duel bằng một bàn thuộc bộ luật khác.
        if !std::ptr::eq(*source, rules) {
            return self.duel.tape(&self.decks, self.seed, self.first);
        }
        self.duel
            .recording(&self.decks, self.seed, self.first, data.clone())
    }
}
