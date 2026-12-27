//! Loạt ván ghép cặp: cùng bộ, cùng mã xáo, cùng người đi trước, chỉ khác lá thử.
use crate::{draft::recoded, Issue};
use meme_duel_core::duel::{choose, pool, Act, Duel, Reason, Row, Rules, Seat};
use meme_duel_core::Deck;
use serde::Serialize;

pub const MAX_PAIRS: i64 = 16;
/// Trần số câu trả lời của cả loạt, để một loạt dài không treo trang.
const BUDGET: usize = 60_000;
/// Mã của lá thử. Lá gốc còn nguyên trong kho, nên bộ đối thủ không đổi.
const DRAFT: &str = "STUDIO";

#[derive(Serialize)]
pub struct Report {
    before: Summary,
    after: Summary,
    changed: u32,
}
#[derive(Serialize, Default)]
#[serde(rename_all = "camelCase")]
struct Summary {
    games: u32,
    wins: u32,
    losses: u32,
    draws: u32,
    errors: u32,
    #[serde(skip)]
    turns: u32,
    mean_turns: f64,
    turn1_wins: u32,
    first_wins: u32,
    second_wins: u32,
    played_games: u32,
    plays: u32,
    sets: u32,
    examples: Vec<Game>,
}
#[derive(Serialize)]
struct Game {
    seed: String,
    first: Seat,
    winner: i8,
    turns: u32,
    moves: usize,
    plays: u32,
    sets: u32,
    log: Vec<String>,
    #[serde(skip)]
    failed: bool,
}
impl Summary {
    fn add(&mut self, g: &Game) {
        self.games += 1;
        if g.failed {
            self.errors += 1;
            return;
        }
        match g.winner {
            0 => {
                self.wins += 1;
                self.turn1_wins += u32::from(g.turns == 1);
                self.first_wins += u32::from(g.first == 0);
                self.second_wins += u32::from(g.first == 1);
            }
            1 => self.losses += 1,
            _ => self.draws += 1,
        }
        self.played_games += u32::from(g.plays > 0);
        self.plays += g.plays;
        self.sets += g.sets;
        self.turns += g.turns;
        let mean = f64::from(self.turns) / f64::from(self.games - self.errors);
        self.mean_turns = (mean * 100.0).round() / 100.0;
    }
}
impl Report {
    pub fn failed(&self) -> bool {
        self.before.errors + self.after.errors > 0
    }
    pub fn exposure(&self) -> Option<String> {
        let (n, games) = (self.after.played_games, self.after.games);
        if n == 0 {
            Some("Máy chưa trực tiếp dùng lá thử. Hãy đổi bộ đối thủ hoặc mã xáo để quan sát hiệu ứng.".into())
        } else if n * 4 < games {
            Some(format!("Máy chỉ trực tiếp dùng lá thử trong {n}/{games} ván. Cần thêm mẫu trước khi đánh giá."))
        } else {
            None
        }
    }
}

fn game(
    r: &'static Rules,
    decks: &[Deck; 2],
    watch: &str,
    (seed, first): (u64, Seat),
    bot: u8,
    budget: &mut usize,
) -> Result<Game, Issue> {
    let mut d = Duel::start(r, decks, seed, first, false);
    let (mut plays, mut sets, mut log) = (0, 0, vec![]);
    while let Some(ask) = &d.ask {
        *budget = budget
            .checked_sub(1)
            .ok_or_else(|| Issue::new("pairs", "Loạt thử quá dài. Hãy giảm số cặp rồi thử lại."))?;
        let Some(pick) = choose(&d, bot) else { break };
        let opt = ask.opts[pick];
        let mine = opt
            .card
            .filter(|u| ask.seat == 0 && d.live.row(*u).code == watch);
        let verb = match opt.act {
            Act::Set => "úp",
            Act::Summon => "gọi thường",
            Act::OwnWay => "tự gọi",
            Act::Synchro | Act::Xyz | Act::Link => "gọi từ Extra Deck",
            Act::Flip => "lật",
            Act::Activate => "kích hoạt",
            _ => "",
        };
        if let Some(u) = mine.filter(|_| !verb.is_empty()) {
            if opt.act == Act::Set {
                sets += 1;
            } else {
                plays += 1;
            }
            if log.len() < 2 {
                log.push(format!(
                    "Lượt {} • Bộ thử {verb} {}.",
                    d.live.turn,
                    d.live.row(u).name
                ));
            }
        }
        if d.play(pick).is_err() {
            break;
        }
    }
    let end = &d.base;
    let verdict = match end.over {
        Some((0, _)) => "Bộ thử thắng",
        Some((1, _)) => "Đối thủ thắng",
        Some(_) => "Hai bộ hòa",
        None => "Ván thử bị gián đoạn",
    };
    let why = match end.over {
        Some((_, Reason::Lp)) => "hết LP",
        Some((_, Reason::Deck)) => "hết bài để rút",
        Some((_, Reason::WinCard)) => "thắng đặc biệt",
        _ => "không có kết quả",
    };
    log.push(format!("Lượt {} • {verdict} ({why}).", end.turn));
    Ok(Game {
        seed: format!("{seed:016x}"),
        first,
        winner: end.over.map_or(-1, |(w, _)| w),
        turns: end.turn.into(),
        moves: d.moves.len(),
        plays,
        sets,
        log,
        failed: !matches!(
            end.over,
            Some((_, Reason::Lp | Reason::Deck | Reason::WinCard))
        ),
    })
}

pub fn compare(
    draft: &Row,
    [home, away]: [&Deck; 2],
    seed: u64,
    pairs: i64,
    bot: u8,
) -> Result<Report, Issue> {
    let rules = &pool().rules;
    let mut rows = rules.rows.clone();
    // Bài tìm trong bộ được đưa ra theo thứ tự kho, nên lá thử đứng ngay sau lá gốc.
    let after = rows.iter().position(|r| r.code == draft.code);
    rows.insert(after.map_or(rows.len(), |i| i + 1), recoded(draft, DRAFT));
    // Mỗi lần thử là một bản wasm riêng, bỏ đi sau khi đọc kết quả, nên kho này không cần dọn.
    let trial: &'static Rules = Box::leak(Box::new(Rules::new(rows)));
    let mut changed_home = home.clone();
    for code in changed_home.main.iter_mut().chain(&mut changed_home.extra) {
        if *code == draft.code {
            *code = DRAFT.into();
        }
    }
    let old = [home.clone(), away.clone()];
    let new = [changed_home, away.clone()];
    let (mut before, mut after) = (Summary::default(), Summary::default());
    let (mut changed, mut budget) = (0, BUDGET);
    for first in 0..2 {
        let mut sample: Option<(i32, Game, Game)> = None;
        for pair in 0..pairs {
            let at = (seed.wrapping_add(pair as u64), first);
            let a = game(rules, &old, &draft.code, at, bot, &mut budget)?;
            let b = game(trial, &new, DRAFT, at, bot, &mut budget)?;
            before.add(&a);
            after.add(&b);
            let differs = a.winner != b.winner;
            changed += u32::from(differs);
            // Ván làm ví dụ: ưu tiên ván lá thử có ra bàn, rồi ván đổi kết quả.
            let rank = 4 * i32::from(b.plays > 0) + 2 * i32::from(a.plays > 0) + i32::from(differs);
            if sample.as_ref().is_none_or(|(best, ..)| rank > *best) {
                sample = Some((rank, a, b));
            }
        }
        if let Some((_, a, b)) = sample {
            before.examples.push(a);
            after.examples.push(b);
        }
    }
    Ok(Report {
        before,
        after,
        changed,
    })
}
