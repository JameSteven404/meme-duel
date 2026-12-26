//! Kho lá và bộ dựng sẵn của luật mới, đọc một lần từ `arena/data`.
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
            let old = book.id(id).or_else(|| book.code(id)).map(crate::card);
            if let Some(c) = old.filter(|c| c.held) {
                let wait = "đang chờ xác nhận meme. Hãy đổi lá này.";
                return Err(format!("{} {wait}", c.code));
            }
            let code = old.map_or(id, |c| &c.code);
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
        // Số bản riêng của từng lá (SET-3).
        for r in main.iter().chain(&extra) {
            let n = main.iter().chain(&extra).filter(|x| x.name == r.name);
            let limit = book.code(&r.code).map_or(3, |i| crate::card(i).limit);
            if n.count() > limit {
                return Err(format!("\"{}\" chỉ dùng tối đa {limit} bản.", r.name));
            }
        }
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
