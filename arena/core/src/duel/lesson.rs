//! Học viện: bàn dựng sẵn và những nước phải đi, đọc từ `arena/data/academy.json`.
//! Mỗi nước ghi bằng chữ, ví dụ `summon MM-01`, nên đổi thứ tự lựa chọn trong lõi không làm hỏng bài.
use super::data::Zone;
use super::pool::{pool, Match};
use super::run::Duel;
use super::state::{Act, Ask, Opt, Seat, Stage, State};
use serde::Deserialize;
use std::sync::OnceLock;

pub const BOOK: &str = include_str!("../../../data/academy.json");

#[derive(Deserialize)]
pub struct Page {
    pub key: String,
    pub turns: Vec<Task>,
    board: Table,
}
#[derive(Deserialize)]
pub struct Task {
    /// Mọi câu trả lời của cả hai ghế trong bước này, trừ những câu chỉ để bỏ qua.
    pub picks: Vec<String>,
}
#[derive(Deserialize)]
struct Table {
    turn: u16,
    #[serde(default)]
    active: Seat,
    seats: [Half; 2],
}
#[derive(Deserialize, Default)]
#[serde(default, deny_unknown_fields)]
struct Half {
    lp: Option<i32>,
    hand: Vec<String>,
    /// Lá nằm trên cùng bộ bài đứng đầu.
    deck: Vec<String>,
    extra: Vec<String>,
    grave: Vec<String>,
    /// `mã@ô`, thêm `guard` nếu ở thế thủ, `down` nếu úp.
    field: Vec<String>,
    back: Vec<String>,
}
pub fn lessons() -> &'static [Page] {
    #[derive(Deserialize)]
    struct Book {
        lessons: Vec<Page>,
    }
    static PAGES: OnceLock<Book> = OnceLock::new();
    let read = || serde_json::from_str(BOOK).expect("academy.json");
    &PAGES.get_or_init(read).lessons
}
/// Bộ bài của bàn dựng sẵn được độn cho đủ dày bằng một quái thường không hiệu ứng.
const FILLER: &str = "TL-02";
const DECK: usize = 20;

fn table(t: &Table) -> State {
    let mut s = State::empty(&pool().rules, t.turn, t.active);
    for (seat, half) in t.seats.iter().enumerate() {
        let me = seat as Seat;
        s.p[seat].lp = half.lp.unwrap_or(8000);
        for _ in half.deck.len()..DECK {
            s.add(me, FILLER, Zone::Deck);
        }
        for c in half.deck.iter().rev() {
            s.add(me, c, Zone::Deck);
        }
        for (list, zone) in [
            (&half.hand, Zone::Hand),
            (&half.extra, Zone::Extra),
            (&half.grave, Zone::Grave),
        ] {
            for c in list {
                s.add(me, c, zone);
            }
        }
        for (list, zone) in [(&half.field, Zone::Monster), (&half.back, Zone::Support)] {
            for line in list {
                let mut words = line.split(' ');
                let (code, slot) = words.next().and_then(|w| w.split_once('@')).expect(line);
                let u = s.add(me, code, zone);
                let card = s.m(u);
                card.slot = slot.parse().expect(line);
                card.up = true;
                for w in words {
                    match w {
                        "guard" => card.guard = true,
                        "down" => (card.up, card.guard) = (false, zone == Zone::Monster),
                        _ => panic!("{line}"),
                    }
                }
            }
        }
    }
    s
}
/// Một bài đang mở.
pub struct Lesson {
    pub game: Match,
    page: &'static Page,
    /// Những nước còn lại, kèm bước chứa nó.
    left: Vec<(usize, &'static str)>,
    /// Bước của nước vừa đi.
    doing: usize,
}
impl Lesson {
    /// Mở bài `n` ở đầu bước `from`, sau khi tự đi hết các bước trước.
    pub fn open(n: usize, from: usize) -> Result<Self, String> {
        let page = lessons().get(n).ok_or("Không có bài học này.")?;
        if from >= page.turns.len() {
            return Err("Bài học không có bước này.".into());
        }
        let left = page.turns.iter().enumerate();
        let mut l = Self {
            game: Match::set(Duel::at(table(&page.board))),
            page,
            left: left
                .flat_map(|(k, t)| t.picks.iter().map(move |p| (k, p.as_str())))
                .collect(),
            doing: 0,
        };
        while l.step() < from {
            let (pick, _) = l.next().ok_or("Bài học bị hỏng.")?;
            l.play(pick)?;
        }
        Ok(l)
    }
    /// Bước đang làm. Bằng số bước khi mọi nước đã đi và không còn gì chờ giải quyết.
    /// Câu hỏi đi kèm, như chọn ô, vẫn thuộc bước vừa làm.
    pub fn step(&self) -> usize {
        let d = &self.game.duel;
        let open = matches!(
            d.live.stage,
            Stage::Main1 | Stage::BattleStep | Stage::Main2
        ) && d.live.fight.is_none();
        let quiet = d.ask.as_ref().is_none_or(|p| p.ask == Ask::Act && open);
        match self.left.first() {
            None if quiet => self.page.turns.len(),
            Some((k, _)) if quiet || self.due_any().is_some() => *k,
            _ => self.doing,
        }
    }
    fn due_any(&self) -> Option<usize> {
        let ask = self.game.duel.ask.as_ref()?;
        (0..ask.opts.len()).find(|&i| self.due(i))
    }
    /// Lựa chọn nên trả lời, và nó có phải câu mà bài tự bỏ qua hộ người chơi không.
    pub fn next(&self) -> Option<(usize, bool)> {
        let opts = &self.game.duel.ask.as_ref()?.opts;
        if let Some(n) = self.due_any() {
            return Some((n, false));
        }
        // Bài không nói ô thì gợi ý ô giữa.
        if let Some(n) = (0..opts.len())
            .filter(|&i| self.free(i))
            .min_by_key(|&i| opts[i].n.abs_diff(2))
        {
            return Some((n, false));
        }
        // Đáp trả mà bài không nhắc tới thì bỏ qua, pha không có gì để làm thì đi tiếp.
        let skip = |o: &Opt| match o.act {
            Act::Go(to) => !matches!(to, Stage::BattleStart | Stage::End),
            act => matches!(act, Act::Pass | Act::Done),
        };
        Some((opts.iter().position(skip)?, true))
    }
    /// Ô đặt, nguyên liệu và vật hiến tế thì chọn cái nào cũng được, trừ khi bài nói rõ ô.
    fn free(&self, index: usize) -> bool {
        let Some(p) = self.game.duel.ask.as_ref() else {
            return false;
        };
        let named = self
            .left
            .first()
            .is_some_and(|(_, p)| p.starts_with("slot "));
        p.opts.get(index).is_some_and(|o| match p.ask {
            Ask::Slot => o.act == Act::Slot && !named,
            Ask::Material | Ask::Tribute => o.act == Act::Card,
            _ => false,
        })
    }
    /// Lựa chọn này đúng là nước kế tiếp của bài.
    fn due(&self, index: usize) -> bool {
        let d = &self.game.duel;
        let Some(p) = d.ask.as_ref() else {
            return false;
        };
        // Không nối tiếp lá của chính mình: phép tăng công sẽ có tác dụng trước lá đang chờ giải quyết.
        let own = d.live.chain.last().is_some_and(|l| l.seat == p.seat);
        if p.ask == Ask::Respond && own {
            return false;
        }
        p.opts
            .get(index)
            .is_some_and(|o| self.left.first().is_some_and(|(_, p)| self.says(p, o)))
    }
    fn says(&self, pick: &str, o: &Opt) -> bool {
        let (act, what) = pick.split_once(' ').unwrap_or((pick, ""));
        let word = |v: &str| v == act;
        let code = o.card.map(|u| {
            let s = &self.game.duel.live;
            s.r.rows[s.c(u).print as usize].code.as_str()
        });
        match o.act {
            Act::Go(to) => word("go") && serde_json::to_value(to).is_ok_and(|v| v == what),
            Act::Slot => word("slot") && what == o.n.to_string(),
            Act::Number => word("number") && what == o.n.to_string(),
            // Lá có nhiều hiệu ứng thì bài ghi thêm số thứ tự của hiệu ứng.
            Act::Activate => {
                let (card, n) = what.split_once(' ').unwrap_or((what, ""));
                word("activate") && code == Some(card) && (n.is_empty() || n == o.n.to_string())
            }
            _ => serde_json::to_value(o.act).is_ok_and(|v| v == act) && code.unwrap_or("") == what,
        }
    }
    pub fn play(&mut self, index: usize) -> Result<(), String> {
        let next = self.next().ok_or("Bài học đã xong.")?;
        let due = self.due(index);
        if !due && !self.free(index) && next != (index, true) {
            return Err("Bài này cần một nước khác. Hãy làm theo gợi ý màu vàng.".into());
        }
        let done = self.game.duel.play(index);
        done.map_err(|_| "Lựa chọn không hợp lệ.")?;
        if due {
            self.doing = self.left.remove(0).0;
        }
        Ok(())
    }
    #[cfg(test)]
    pub fn stuck(&self) -> String {
        let d = &self.game.duel;
        let opts = d.ask.iter().flat_map(|p| &p.opts).map(|o| {
            let s = &d.live;
            let code = o.card.map(|u| &s.r.rows[s.c(u).print as usize].code);
            format!("{:?} {} {}", o.act, code.map_or("", |c| c), o.n)
        });
        let opts: Vec<_> = opts.collect();
        let ask = d.ask.as_ref().map(|p| (p.seat, p.ask));
        format!("còn {:?}; hỏi {ask:?}: {opts:?}", self.left)
    }
}
