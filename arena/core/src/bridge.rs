//! Single-session UTF-8 ABI. Unity owns neither the cards nor the rules.
//! Every successful input returns the new observation for seat zero.
use super::duel::{
    choose, pool, printed, slots, Act, Lesson, Match, Opt, Tape, BOOK, PHRASES, TAPE,
};
use super::*;
use serde::Deserialize;
use serde_json::{json, Value};
use std::ffi::{c_char, CStr, CString};
use std::sync::Mutex;

static MATCH: Mutex<Option<Table>> = Mutex::new(None);
/// Ván xem lại ở nước vừa đưa ra. Đi tới thì chơi tiếp từ đây, dựng lại cả ván ở mỗi bước làm hình khựng.
static REEL: Mutex<Option<Match>> = Mutex::new(None);
const BROKEN: &str = "Lỗi lõi trận đấu. Có thể tải lại bản lưu.";

/// Chỉ giữ một đáp án của máy trong đúng phiên, đúng lượt, đúng độ khó.
/// Không vào băng và không gửi chỉ mục hay bài trên tay qua C ABI.
struct Thought {
    rev: usize,
    level: u8,
    index: usize,
}

/// Ván đang mở.
#[allow(clippy::large_enum_variant)] // Chỉ có một ván.
enum Table {
    New(Match, Option<Thought>),
    /// Bài của Học viện, chỉ nhận đúng nước của bài.
    Study(Lesson),
}
impl Match {
    /// Ghế `seat` đang được hỏi, và máy khách đang nhìn đúng gói mới nhất.
    fn due(&self, seat: u8, rev: usize) -> Result<(), String> {
        let asked = self.duel.ask.as_ref().map(|p| p.seat);
        if asked != Some(seat) {
            return Err("Chưa tới lượt trả lời.".into());
        }
        if self.duel.moves.len() != rev {
            return Err("Ván đấu đã thay đổi.".into());
        }
        Ok(())
    }
    /// Ván của băng ở nước `step`: lấy ván vừa đưa ra nếu còn đúng băng đúng nước, không thì dựng từ đầu.
    fn at(tape: &Tape, step: usize) -> Result<Self, String> {
        let moves = tape.moves.get(..step);
        let part = Tape {
            moves: moves.ok_or("Bản ghi không có nước đó.")?.to_vec(),
            late: tape.late && step == tape.moves.len(),
            quit: tape.quit && step == tape.moves.len(),
            ..tape.clone()
        };
        let kept = REEL.lock().unwrap_or_else(|e| e.into_inner()).take();
        match kept.filter(|f| f.tape() == part) {
            Some(f) => Ok(f),
            None => Self::open(part),
        }
    }
    fn packet(&self) -> Value {
        // `rev` tăng theo mọi câu trả lời, nên một lệnh gửi lặp không chạy hai lần.
        json!({"rules": TAPE, "rev": self.duel.moves.len(), "state": self.duel.view(0)})
    }
    /// Từ nước `step`, chỗ kế tiếp (hoặc trước đó, khi `by` âm) mà trên bàn có chuyện mới, và số sự kiện
    /// đã kể trước đó. Phần lớn câu trả lời chỉ là bỏ qua hay chọn ô, dừng ở từng câu thì không thấy gì.
    /// Hai dấu cuối giữ nhật ký như lúc chơi: ghế 0 đã Chọn lại bước đang dở lúc xuất phát,
    /// và ghế 0 đã trả lời một câu mở bước mới.
    fn walk(tape: &Tape, step: usize, by: i8) -> Result<(Self, usize, bool, bool), String> {
        let seen = |f: &Self| f.duel.view(0).events.len();
        let start = if by > 0 { step } else { 0 };
        let mut f = Self::at(tape, start)?;
        // Băng chưa đi nước nào thì mở được dù thuộc bộ lá cũ, nhưng đi tiếp là ra ván khác.
        if by > 0 && start < tape.moves.len() && f.tape().data != tape.data {
            return Err("Bản ghi thuộc bộ lá khác.".into());
        }
        let (mut told, mut last) = (seen(&f), (0, 0));
        let (mut undone, mut fresh) = (false, false);
        for (i, &m) in tape.moves.iter().enumerate().skip(start) {
            if by < 0 && i + 1 >= step {
                break;
            }
            // Ghế 0 trả lời xong thì sự kiện của ghế đó đếm lại từ đầu.
            if let Some(ask) = f.duel.ask.as_ref().filter(|p| p.seat == 0) {
                told = 0;
                if i >= step {
                    let back = |o: &Opt| o.act == Act::Back;
                    undone |= !fresh && ask.opts.get(m as usize).is_some_and(back);
                    fresh |= !ask.opts.iter().any(back);
                }
            }
            f.answer(m.into())?;
            let now = seen(&f);
            if now > told {
                last = (i + 1, told);
            }
            let end = i + 1 == tape.moves.len();
            if by > 0 && (now > told || end) {
                if end && (tape.late || tape.quit) {
                    f = Self::open(tape.clone())?;
                }
                return Ok((f, told, undone, fresh));
            }
            told = now;
        }
        if by < 0 {
            (f, told) = (Self::at(tape, last.0)?, last.1);
        }
        Ok((f, told, undone, fresh))
    }
    fn answer(&mut self, index: usize) -> Result<(), String> {
        let before = self.duel.moves.len();
        let play = std::panic::AssertUnwindSafe(|| self.duel.play(index));
        if let Ok(done) = std::panic::catch_unwind(play) {
            return done.map_err(|_| "Lựa chọn không hợp lệ.".into());
        }
        // Lõi hỏng giữa chừng: dựng lại ván ngay trước nước đó, để chơi tiếp và lưu được.
        let mut tape = self.tape();
        tape.moves.truncate(before);
        *self = Self::open(tape)?;
        Err(BROKEN.into())
    }
}
/// Phần chọn nước không đổi ván, nên hỏng ở đó thì chỉ là chưa chọn được nước nào.
fn choice(duel: &super::duel::Duel, level: u8) -> Option<usize> {
    let think = std::panic::AssertUnwindSafe(|| choose(duel, level));
    std::panic::catch_unwind(think).ok().flatten()
}
/// Đọc băng của lõi mới. Băng nằm trên máy người chơi, sửa được, nên bộ bài phải đúng luật.
/// Album bên Unity ghi bộ bài bằng mã bền của thư viện, ở đây đổi sang mã lá.
/// Băng của luật cũ bị từ chối, tệp của người chơi còn nguyên.
fn film(tape: Value) -> Result<Tape, String> {
    if tape["version"].is_u64() && tape["version"] != TAPE {
        return Err("Bản ghi thuộc phiên bản khác.".into());
    }
    let mut tape: Tape =
        serde_json::from_value(tape).map_err(|_| "Bản ghi bị hỏng.".to_string())?;
    for d in &mut tape.decks {
        *d = pool().deck(d)?;
    }
    Ok(tape)
}
impl Table {
    fn packet(&self) -> Result<String, String> {
        match self {
            Self::New(f, _) => Ok(f.packet().to_string()),
            Self::Study(l) => Ok({
                let (hint, auto) = l.next().map_or((-1, false), |(n, auto)| (n as i32, auto));
                let rev = l.game.duel.moves.len();
                let state = l.game.duel.view(0);
                json!({"rules": TAPE, "rev": rev, "hint": hint, "auto": auto, "step": l.step(), "state": state})
            }
            .to_string()),
        }
    }
}

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "lowercase")]
enum Request {
    Library,
    /// Mọi cụm từ của lời in, để bảng dịch kiểm đủ khoá và đủ chỗ trống.
    Phrases,
    /// Kho lá của luật mới, đúng thứ tự mà số lá trong gói trỏ tới.
    Pool,
    Validate {
        deck: Deck,
    },
    Start {
        home: String,
        away: String,
        seed: u64,
        first: u8,
        custom: Option<Deck>,
    },
    /// Các bài của Học viện, nguyên văn `academy.json`.
    Book,
    /// Mở bài `index` ở đầu bước `step`.
    Lesson {
        index: usize,
        step: usize,
    },
    Observe,
    /// Nước bot sẽ đi nếu ngồi ghế của bạn.
    Hint,
    Play {
        rev: usize,
        index: usize,
    },
    /// Phân bố phần chọn nước sang một khung đang chờ. Chưa đánh lá nào.
    Think {
        rev: usize,
        level: u8,
    },
    Bot {
        rev: usize,
        level: u8,
    },
    /// Ghế `seat` đang phải trả lời mà hết giờ. Unity giữ đồng hồ.
    Expire {
        rev: usize,
        seat: u8,
    },
    /// Người chơi xin thua, cả khi máy đang phải trả lời.
    Resign {
        rev: usize,
    },
    Save,
    Resume {
        tape: Value,
    },
    Review {
        tape: Value,
        step: usize,
        /// Đi tiếp (1) hay lùi (-1) từ `step` tới chỗ gần nhất có chuyện mới trên bàn.
        #[serde(default)]
        by: i8,
    },
}

fn run(input: &str) -> Result<String, String> {
    if input.len() > 4 * 1024 * 1024 {
        return Err("Bản ghi quá lớn.".into());
    }
    let req: Request = serde_json::from_str(input).map_err(|e| e.to_string())?;
    if let Request::Library = req {
        return serde_json::to_string(catalog()).map_err(|e| e.to_string());
    }
    if let Request::Phrases = req {
        let one = |(k, vi): &(&str, &str)| json!({"k": k, "vi": vi, "slots": slots(vi)});
        return Ok(Value::from_iter(PHRASES.iter().map(one)).to_string());
    }
    if let Request::Pool = req {
        let rows = &pool().rules.rows;
        let cards: Vec<_> = rows.iter().map(|r| printed(r, rows)).collect();
        return Ok(json!({"effects": pool().effects, "cards": cards}).to_string());
    }
    if let Request::Book = req {
        return Ok(BOOK.into());
    }
    if let Request::Validate { deck } = req {
        pool().deck(&deck)?;
        return Ok("{}".into());
    }
    let mut lock = MATCH.lock().unwrap_or_else(|e| e.into_inner());
    let empty = "Chưa có ván đấu.";
    match req {
        Request::Start {
            home,
            away,
            seed,
            first,
            custom,
        } => {
            let ready = |id: &str| pool().decks.iter().find(|d| d.id == id).cloned();
            let own = match custom {
                Some(d) => pool().deck(&d)?,
                None => ready(&home).ok_or("Bộ của bạn không hợp lệ.")?,
            };
            let bot = ready(&away).ok_or("Thiếu bộ của máy.")?;
            *lock = Some(Table::New(
                Match::start([own, bot], seed, first, false)?,
                None,
            ));
        }
        Request::Play { rev, index } => match lock.as_mut().ok_or(empty)? {
            Table::New(f, _) => {
                f.due(0, rev)?;
                f.answer(index)?
            }
            Table::Study(l) => {
                l.game.due(0, rev)?;
                l.play(index)?
            }
        },
        Request::Think { rev, level } => {
            let Table::New(f, pending) = lock.as_mut().ok_or(empty)? else {
                return Err("Bài học có nước đi sẵn.".into());
            };
            f.due(1, rev)?;
            if !pending
                .as_ref()
                .is_some_and(|p| (p.rev, p.level) == (rev, level))
            {
                *pending = choice(&f.duel, level).map(|index| Thought { rev, level, index });
            }
            return Ok("{}".into());
        }
        Request::Bot { rev, level } => match lock.as_mut().ok_or(empty)? {
            Table::New(f, pending) => {
                f.due(1, rev)?;
                let pick = pending
                    .take()
                    .filter(|p| (p.rev, p.level) == (rev, level))
                    .map(|p| p.index)
                    .or_else(|| choice(&f.duel, level));
                // Nước đã chọn làm hỏng lõi thì ván đứng ngay trước nước đó. Máy đi nước khác thay vì đứng lại.
                let opts = f.duel.ask.as_ref().map_or(vec![], |p| p.opts.clone());
                let rest =
                    (0..opts.len()).filter(|i| Some(*i) != pick && opts[*i].act != Act::Back);
                if !pick.into_iter().chain(rest).any(|i| f.answer(i).is_ok()) {
                    return Err(BROKEN.into());
                }
            }
            Table::Study(l) => {
                l.game.due(1, rev)?;
                let (pick, _) = l.next().ok_or("Bài học đã xong.")?;
                l.play(pick)?
            }
        },
        Request::Expire { rev, seat } => match lock.as_mut().ok_or(empty)? {
            Table::New(f, pending) => {
                f.due(seat, rev)?;
                *pending = None;
                f.duel.expire().map_err(|_| "Ván đã kết thúc.")?
            }
            Table::Study(_) => return Err("Bài học không tính giờ.".into()),
        },
        Request::Resign { rev } => match lock.as_mut().ok_or(empty)? {
            Table::New(f, pending) => {
                if f.duel.moves.len() != rev {
                    return Err("Ván đấu đã thay đổi.".into());
                }
                *pending = None;
                f.duel.resign().map_err(|_| "Ván đã kết thúc.")?
            }
            Table::Study(_) => return Err("Bài học không có thắng thua.".into()),
        },
        Request::Observe => {}
        Request::Save => {
            return match lock.as_ref().ok_or(empty)? {
                Table::New(f, _) => serde_json::to_string(&f.tape()),
                Table::Study(_) => return Err("Bài học không ghi lại được.".into()),
            }
            .map_err(|e| e.to_string())
        }
        Request::Hint => {
            let hint = match lock.as_ref().ok_or(empty)? {
                Table::New(f, _) if f.duel.ask.as_ref().is_some_and(|p| p.seat == 0) => {
                    choice(&f.duel, 1)
                }
                Table::New(_, _) => None,
                Table::Study(l) => l.next().map(|(n, _)| n),
            };
            return Ok(json!({"hint": hint.map_or(-1, |i| i as i32)}).to_string());
        }
        Request::Lesson { index, step } => *lock = Some(Table::Study(Lesson::open(index, step)?)),
        Request::Resume { tape } => *lock = Some(Table::New(Match::open(film(tape)?)?, None)),
        Request::Review { tape, step, by } => {
            let tape = film(tape)?;
            let (f, packet) = if by == 0 {
                let f = Match::at(&tape, step)?;
                let packet = f.packet();
                (f, packet)
            } else {
                let (f, told, undone, fresh) = Match::walk(&tape, step, by)?;
                let mut packet = f.packet();
                packet["told"] = told.into();
                packet["undone"] = undone.into();
                packet["fresh"] = fresh.into();
                (f, packet)
            };
            *REEL.lock().unwrap_or_else(|e| e.into_inner()) = Some(f);
            return Ok(packet.to_string());
        }
        _ => unreachable!(),
    }
    lock.as_ref().ok_or(empty)?.packet()
}

/// # Safety
/// Pass a valid NUL-terminated UTF-8 string for the duration of the call. Release the returned
/// buffer exactly once with md_release on this same DLL. No input pointers are retained.
#[no_mangle]
pub unsafe extern "C" fn md_request(ptr: *const c_char) -> *mut c_char {
    let result = std::panic::catch_unwind(|| {
        if ptr.is_null() {
            return Err("Yêu cầu rỗng.".into());
        }
        let input = unsafe { CStr::from_ptr(ptr) }
            .to_str()
            .map_err(|e| e.to_string())?;
        run(input)
    })
    .unwrap_or_else(|_| Err(BROKEN.into()));
    let body = result.unwrap_or_else(|e| serde_json::json!({"error":e}).to_string());
    CString::new(body).map_or(std::ptr::null_mut(), CString::into_raw)
}
/// # Safety
/// The pointer must be null or a live output of md_request. Never pass managed memory.
#[no_mangle]
pub unsafe extern "C" fn md_release(p: *mut c_char) {
    if !p.is_null() {
        drop(unsafe { CString::from_raw(p) })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    // The native ABI intentionally owns one live match. Serialize these fixtures only.
    static SESSION: Mutex<()> = Mutex::new(());

    #[test]
    fn custom_decks_follow_set_1_even_with_no_monsters() {
        let book = catalog();
        let spells: Vec<_> = book
            .cards
            .iter()
            .filter(|c| {
                !c.held && c.limit > 0 && c.kind == "spell" && pool().rules.find(&c.code).is_some()
            })
            .take(61)
            .map(|c| c.id.clone())
            .collect();
        for size in [39, 40, 41, 60, 61] {
            let deck = Deck {
                main: spells[..size].to_vec(),
                ..Deck::default()
            };
            // Tiêu chí biên tập bộ mẫu không áp dụng cho bộ của người chơi.
            assert!(book.validate(&deck).is_err());
            let input = json!({"op":"validate", "deck": deck});
            assert_eq!(
                run(&input.to_string()).is_ok(),
                (40..=60).contains(&size),
                "{size}"
            );
        }
    }

    #[test]
    fn a_lesson_runs_to_its_end_through_the_bridge() {
        let _session = SESSION.lock().unwrap();
        let ask =
            |v: Value| -> Value { serde_json::from_str(&run(&v.to_string()).unwrap()).unwrap() };
        let book = ask(json!({"op":"book"}));
        let steps = book["lessons"][4]["turns"].as_array().unwrap().len();
        let mut p = ask(json!({"op":"lesson","index":4,"step":0}));
        assert_eq!(
            (&p["rules"], &p["rev"], &p["step"]),
            (&json!(TAPE), &json!(0), &json!(0))
        );
        assert!(run(r#"{"op":"save"}"#).is_err());
        assert!(run(r#"{"op":"expire","rev":0,"seat":0}"#).is_err());
        assert!(run(r#"{"op":"play","rev":0,"index":99}"#).is_err());
        let mut rivals = 0;
        while p["step"] != steps {
            let op = if p["state"]["actor"] == 1 {
                "bot"
            } else {
                "play"
            };
            rivals += u32::from(op == "bot");
            p = ask(json!({"op":op,"rev":p["rev"],"index":p["hint"],"level":0}));
        }
        assert!(rivals > 2);
        assert_eq!(ask(json!({"op":"lesson","index":4,"step":2}))["step"], 2);
        assert!(run(r#"{"op":"lesson","index":99,"step":0}"#).is_err());
    }
    #[test]
    fn the_c_interface_returns_the_library() {
        let request = CString::new(r#"{"op":"library"}"#).unwrap();
        unsafe {
            let p = md_request(request.as_ptr());
            assert!(CStr::from_ptr(p).to_str().unwrap().contains("Mèo"));
            md_release(p);
        }
    }

    #[test]
    fn the_pool_names_every_card() {
        let p: Value = serde_json::from_str(&run(r#"{"op":"pool"}"#).unwrap()).unwrap();
        let cards = p["cards"].as_array().unwrap();
        assert_eq!(cards.len(), pool().rules.rows.len());
        assert_eq!(p["effects"], pool().effects);
        // Unity tra số lá trong gói bằng vị trí ở đây, rồi tìm mã trong thư viện của nó.
        for (c, row) in cards.iter().zip(&pool().rules.rows) {
            assert_eq!(c["code"], row.code);
            let known = catalog().cards.iter().any(|k| k.code == row.code);
            assert!(known, "{}", row.code);
            let told = !c["text"].as_str().unwrap().is_empty();
            assert!(told || row.fx.is_empty(), "{}", row.code);
        }
    }
    #[test]
    fn the_phrase_table_is_served_whole() {
        let p: Value = serde_json::from_str(&run(r#"{"op":"phrases"}"#).unwrap()).unwrap();
        assert_eq!(p.as_array().unwrap().len(), PHRASES.len());
        let one = json!({"k": "draw_you", "vi": "rút {0}", "slots": 1});
        assert!(p.as_array().unwrap().contains(&one));
    }
    /// Kho cũ ghi 156 lá khác loại và 182 lá khác công. Unity phải hiện đúng lá mà lõi đang chơi.
    #[test]
    fn the_pool_prints_what_the_core_plays() {
        let p: Value = serde_json::from_str(&run(r#"{"op":"pool"}"#).unwrap()).unwrap();
        let find = |code: &str| {
            let mut all = p["cards"].as_array().unwrap().iter();
            all.find(|c| c["code"] == code).unwrap().clone()
        };
        let face = |code: &str| {
            let c = find(code);
            json!([c["kind"], c["style"], c["level"], c["atk"], c["def"], c["speed"]])
        };
        assert_eq!(face("CE1-SV4"), json!(["spell", "quickplay", 0, 0, 0, 2]));
        assert_eq!(face("5B23"), json!(["spell", "normal", 0, 0, 0, 1]));
        assert_eq!(find("5B7")["atk"], 1650);
        assert_eq!(find("CK-E5")["def"], 2550);
        assert_eq!(
            find("AH-E2")["arrows"],
            json!(["bottomLeft", "bottomRight"])
        );
        for (c, row) in p["cards"]
            .as_array()
            .unwrap()
            .iter()
            .zip(&pool().rules.rows)
        {
            // Chữ mà `TypeLabel` của Unity hiểu.
            let known = [
                "normal",
                "effect",
                "ritual",
                "fusion",
                "synchro",
                "xyz",
                "link",
                "quickplay",
                "continuous",
                "equip",
                "field",
                "counter",
            ];
            assert!(
                known.contains(&c["style"].as_str().unwrap()),
                "{}",
                row.code
            );
            let (atk, def) = (c["atk"].as_i64(), c["def"].as_i64());
            assert_eq!(
                (atk, def),
                (Some(row.atk.into()), Some(row.def.into())),
                "{}",
                row.code
            );
        }
    }
    #[test]
    fn a_crash_in_the_core_undoes_only_that_answer() {
        let deck = pool().decks[0].clone();
        let mut f = Match::start([deck.clone(), deck], 7, 0, false).unwrap();
        for _ in 0..12 {
            let pick = choose(&f.duel, 0).unwrap();
            f.answer(pick).unwrap();
        }
        let (tape, view) = (json!(f.tape()), json!(f.duel.view(0)));
        // Một lựa chọn mà lõi không hề đưa ra: tới lúc đọc thì hỏng.
        let ask = f.duel.ask.as_mut().unwrap();
        ask.opts.push(ask.opts[0]);
        let ghost = ask.opts.len() - 1;
        assert_eq!(f.answer(ghost), Err(BROKEN.to_string()));
        assert_eq!((json!(f.tape()), json!(f.duel.view(0))), (tape, view));
        let pick = choose(&f.duel, 0).unwrap();
        f.answer(pick).unwrap();
    }
    /// Nước máy chọn làm hỏng lõi thì máy đi nước khác, ván không dừng.
    #[test]
    fn a_crash_on_the_bots_answer_does_not_stop_the_match() {
        let _session = SESSION.lock().unwrap();
        let begin = json!({"op":"start","home":"ca-khia","away":"mixi","first":1,"seed":161017});
        run(&begin.to_string()).unwrap();
        if let Some(Table::New(f, pending)) = MATCH.lock().unwrap().as_mut() {
            let ask = f.duel.ask.as_mut().unwrap();
            ask.opts.push(ask.opts[0]);
            let index = ask.opts.len() - 1;
            *pending = Some(Thought {
                rev: 0,
                level: 2,
                index,
            });
        }
        let next = run(r#"{"op":"bot","rev":0,"level":2}"#).unwrap();
        assert_eq!(serde_json::from_str::<Value>(&next).unwrap()["rev"], 1);
    }
    #[test]
    fn thinking_is_private_and_never_commits_a_move() {
        let _session = SESSION.lock().unwrap();
        let ask = |v: Value| run(&v.to_string()).unwrap();
        let begin = json!({"op":"start","home":"ca-khia","away":"mixi","first":1,"seed":161017});
        let plan = json!({"op":"think","rev":0,"level":2});
        let play = json!({"op":"bot","rev":0,"level":2});
        let save = json!({"op":"save"});
        let initial = ask(begin.clone());
        let tape = ask(save.clone());
        let normal = ask(play.clone());
        let played = ask(save.clone());

        assert_eq!(initial, ask(begin.clone()));
        let pending = || {
            let lock = MATCH.lock().unwrap();
            matches!(lock.as_ref(), Some(Table::New(_, Some(_))))
        };
        assert!(!pending());
        for _ in 0..2 {
            assert_eq!(ask(plan.clone()), "{}");
            assert!(pending());
            assert_eq!(ask(json!({"op":"observe"})), initial);
            assert_eq!(ask(save.clone()), tape);
        }
        assert!(run(&json!({"op":"think","rev":1,"level":2}).to_string()).is_err());
        assert_eq!(ask(play.clone()), normal);
        assert_eq!(ask(save.clone()), played);
        assert!(!pending());
        assert!(run(&plan.to_string()).is_err());

        // Một lựa chọn cũ không được đi theo khi đổi cấp, mở lại hoặc
        // bắt đầu một ván khác trùng số nước.
        let easy = json!({"op":"bot","rev":0,"level":3});
        ask(begin.clone());
        let beginner = ask(easy.clone());
        ask(begin.clone());
        ask(plan.clone());
        assert_eq!(ask(easy), beginner);
        assert!(!pending());
        ask(begin.clone());
        ask(plan.clone());
        let resume = json!({"op":"resume","tape":serde_json::from_str::<Value>(&tape).unwrap()});
        assert_eq!(ask(resume), initial);
        assert!(!pending());
        ask(plan.clone());
        ask(begin.clone());
        assert!(!pending());
        ask(plan.clone());
        ask(json!({"op":"expire","rev":0,"seat":1}));
        assert!(!pending());
        assert!(run(&play.to_string()).is_err());
        let mut human = begin;
        human["first"] = 0.into();
        ask(human);
        assert!(run(&plan.to_string()).is_err());
        ask(json!({"op":"lesson","index":4,"step":0}));
        assert!(run(&plan.to_string()).is_err());
    }

    /// Xem lại một ván có Chọn lại thì nhật ký phải giống hệt ván không có nước nào bị rút lại.
    #[test]
    fn a_replay_forgets_the_step_that_was_taken_back() {
        let _session = SESSION.lock().unwrap();
        let is_back = |o: &Opt| o.act == Act::Back;
        let mut undone = 0;
        for seed in 0..5 {
            let deck = |id: &str| pool().deck(catalog().preset(id).unwrap()).unwrap();
            let start = Tape {
                version: TAPE,
                data: String::new(),
                seed,
                first: 0,
                decks: [deck("bong-da"), deck("meo")],
                decoy: false,
                moves: vec![],
                late: false,
                quit: false,
            };
            let mut f = Match::open(start).unwrap();
            // Các nước còn lại sau khi bỏ những bước đã rút, và chỗ bước đang dở bắt đầu.
            let (mut clean, mut open, mut taken) = (vec![], 0, 0);
            while clean.len() < 90 {
                let Some(ask) = f.duel.ask.clone() else { break };
                let back = ask.opts.iter().position(is_back).filter(|_| ask.seat == 0);
                let undo = back.filter(|_| taken < 4 && !f.duel.view(0).events.is_empty());
                if let Some(i) = undo {
                    taken += 1;
                    f.answer(i).unwrap();
                    clean.truncate(open);
                    continue;
                }
                if ask.seat == 0 && back.is_none() {
                    open = clean.len();
                }
                let i = choose(&f.duel, 1).unwrap();
                clean.push(i as u16);
                f.answer(i).unwrap();
            }
            let log = |tape: &Tape| {
                let (mut at, mut kept) = (0, 0);
                let mut log: Vec<String> = vec![];
                let mut cuts = 0;
                while at < tape.moves.len() {
                    let (stop, told, undone, fresh) = Match::walk(tape, at, 1).unwrap();
                    let to = stop.duel.moves.len();
                    if undone {
                        cuts += usize::from(kept < log.len());
                        log.truncate(kept);
                    }
                    if fresh {
                        kept = log.len();
                    }
                    let mut cut = tape.clone();
                    cut.moves.truncate(to);
                    let seen = Match::open(cut).unwrap().duel.view(0);
                    log.extend(seen.events[told..].iter().map(|e| format!("{e:?}")));
                    at = to;
                }
                (log, cuts)
            };
            let played = f.tape();
            let mut straight = played.clone();
            straight.moves = clean;
            let (seen, cuts) = log(&played);
            undone += cuts;
            assert_eq!(seen, log(&straight).0, "hạt {seed}");
        }
        assert!(undone > 0, "không có bước nào rút lại sau khi đã trả giá");
    }
    #[test]
    fn a_whole_match_by_the_new_rules() {
        let _session = SESSION.lock().unwrap();
        let ask = |v: Value| {
            let s = run(&v.to_string()).unwrap_or_else(|e| panic!("{e}: {v}"));
            serde_json::from_str::<Value>(&s).unwrap()
        };
        let begin = json!({"op":"start","home":"meo","away":"ai-hoi","first":0,"seed":81});
        let mut p = ask(begin.clone());
        assert_eq!(p["rules"], TAPE);
        let first = p.clone();
        let mut moves = 0;
        while p["state"]["winner"] == -2 {
            let s = &p["state"];
            let rev = &p["rev"];
            let old = json!({"op":"play","rev":rev.as_u64().unwrap() + 1,"index":0});
            assert!(run(&old.to_string()).is_err());
            let next = if s["actor"] == 0 {
                assert!(run(&json!({"op":"bot","rev":rev,"level":1}).to_string()).is_err());
                let hint = &ask(json!({"op":"hint"}))["hint"];
                json!({"op":"play","rev":rev,"index":hint})
            } else {
                assert_eq!(ask(json!({"op":"hint"}))["hint"], -1);
                json!({"op":"bot","rev":rev,"level":1})
            };
            p = ask(next);
            moves += 1;
            if moves % 20 == 0 {
                let tape = ask(json!({"op":"save"}));
                assert_eq!(ask(json!({"op":"resume","tape":tape})), p);
                assert_eq!(ask(json!({"op":"review","tape":tape,"step":0})), first);
                let far = json!({"op":"review","tape":tape,"step":moves + 1});
                assert!(run(&far.to_string()).is_err());
            }
        }
        assert!(moves > 20);
        assert_eq!(ask(json!({"op":"observe"})), p);
        // Album bên Unity ghi bộ bài bằng mã bền của thư viện, không phải mã lá.
        let mut album = ask(json!({"op":"save"}));
        for d in album["decks"].as_array_mut().unwrap() {
            let ready = catalog().ready.iter().find(|r| d["id"] == *r.id);
            *d = json!(ready.unwrap());
        }
        let last = json!({"op":"review","tape":album,"step":moves});
        assert_eq!(ask(last)["state"]["events"], p["state"]["events"]);
        ask(json!({"op":"review","tape":album,"step":0,"by":1}));
        // Xem lại: tới thì dừng ở mỗi chỗ có chuyện mới, lùi thì về đúng những chỗ đó.
        let tape = ask(json!({"op":"save"}));
        let walk =
            |step: &Value, by: i8| ask(json!({"op":"review","tape":tape,"step":step,"by":by}));
        let count = |p: &Value| p["state"]["events"].as_array().unwrap().len();
        let (mut at, mut stops) = (first.clone(), vec![json!(0)]);
        while at["rev"] != p["rev"] {
            let next = walk(&at["rev"], 1);
            assert!(next["rev"].as_u64() > at["rev"].as_u64());
            // Bước sau đi tiếp từ ván đang giữ, và phải giống hệt khi dựng lại từ đầu.
            let kept = REEL.lock().unwrap().take().unwrap();
            assert_eq!(next["rev"], kept.duel.moves.len());
            assert_eq!(walk(&at["rev"], 1), next);
            assert!(
                count(&next) as u64 > next["told"].as_u64().unwrap() || next["rev"] == p["rev"]
            );
            stops.push(next["rev"].clone());
            at = next;
        }
        assert_eq!(at["state"], p["state"]);
        assert!(
            stops.len() > 20 && stops.len() < moves,
            "{} {moves}",
            stops.len()
        );
        for pair in stops.windows(2).rev() {
            assert_eq!(walk(&pair[1], -1)["rev"], pair[0]);
        }
        assert_eq!(walk(&json!(0), -1)["rev"], 0);
        // Băng bị sửa: bộ thiếu lá, sai phiên bản hay hỏng khuôn đều bị từ chối bằng tiếng Việt.
        let tape = ask(json!({"op":"save"}));
        let spoil = |edit: &dyn Fn(&mut Value)| {
            let mut t = tape.clone();
            edit(&mut t);
            run(&json!({"op":"resume","tape":t}).to_string()).unwrap_err()
        };
        let short = spoil(&|t| drop(t["decks"][0]["main"].as_array_mut().unwrap().split_off(3)));
        assert!(short.contains("Main Deck"), "{short}");
        for old in [1, 2, 3, 5] {
            let why = spoil(&|t| t["version"] = json!(old));
            assert_eq!(why, "Bản ghi thuộc phiên bản khác.");
        }
        assert_eq!(spoil(&|t| t["moves"] = json!("x")), "Bản ghi bị hỏng.");
        // Bộ tự xếp ghi bằng mã bền; lá chưa có ở luật mới thì từ chối bằng tên lá.
        let mut deck = catalog().preset("meo").unwrap().clone();
        let gone = catalog().cards.iter().find(|c| c.text.is_empty()).unwrap();
        let known = |id: &String| {
            pool()
                .rules
                .find(&card(catalog().id(id).unwrap()).code)
                .is_some()
        };
        deck.main.retain(known);
        deck.extra.retain(known);
        let short = run(&json!({"op":"validate","deck":deck}).to_string());
        assert_eq!(short.is_ok(), deck.main.len() >= 40);
        deck.main[0] = gone.id.clone();
        let bad = run(&json!({"op":"validate","deck":deck}).to_string());
        assert!(bad.unwrap_err().contains(&gone.name));
    }

    #[test]
    fn giving_up_loses_on_either_turn_and_replays_the_same() {
        let _session = SESSION.lock().unwrap();
        let ask =
            |v: Value| -> Value { serde_json::from_str(&run(&v.to_string()).unwrap()).unwrap() };
        let mut waited = [0; 2];
        for seed in 0..12 {
            let mut p = ask(
                json!({"op":"start","home":"meo","away":"ai-hoi","first":seed % 2,"seed":seed}),
            );
            // Có cả ván chưa đi nước nào.
            for _ in 0..seed * 7 {
                let n = ask(json!({"op":"hint"}))["hint"].clone();
                let op = if p["state"]["actor"] == 0 {
                    "play"
                } else {
                    "bot"
                };
                p = ask(json!({"op":op,"rev":p["rev"],"index":n,"level":1}));
            }
            let rev = &p["rev"];
            assert!(run(r#"{"op":"resign","rev":9999}"#).is_err());
            assert!(ask(json!({"op":"save"})).get("quit").is_none());
            let end = ask(json!({"op":"resign","rev":rev}));
            let s = &end["state"];
            assert_eq!(
                (&s["winner"], &s["reason"]),
                (&json!(1), &json!("surrender"))
            );
            assert_eq!((&s["actor"], &s["actions"]), (&json!(-1), &json!([])));
            for same in ["sides", "events", "turn", "stage"] {
                assert_eq!(s[same], p["state"][same], "{same}");
            }
            assert!(run(&json!({"op":"resign","rev":rev}).to_string()).is_err());
            let tape = ask(json!({"op":"save"}));
            assert_eq!(tape["quit"], true);
            assert!(tape.get("late").is_none());
            assert_eq!(ask(json!({"op":"resume","tape":tape})), end);
            assert_eq!(ask(json!({"op":"review","tape":tape,"step":rev})), end);
            let mut at = json!(0);
            while at != *rev {
                let next = ask(json!({"op":"review","tape":tape,"step":at,"by":1}));
                assert_eq!(next["state"]["winner"] == 1, next["rev"] == *rev);
                at = next["rev"].clone();
            }
            waited[p["state"]["actor"].as_i64().unwrap() as usize] += 1;
        }
        assert!(waited[0] > 0 && waited[1] > 0, "{waited:?}");
        ask(json!({"op":"lesson","index":4,"step":0}));
        assert!(run(r#"{"op":"resign","rev":0}"#).is_err());
    }

    #[test]
    fn running_out_of_time_loses_and_replays_the_same() {
        let _session = SESSION.lock().unwrap();
        let ask =
            |v: Value| -> Value { serde_json::from_str(&run(&v.to_string()).unwrap()).unwrap() };
        let mut ended = [0; 2];
        for seed in 0..12 {
            let mut p = ask(
                json!({"op":"start","home":"meo","away":"ai-hoi","first":seed % 2,"seed":seed}),
            );
            // Dừng ở những chỗ khác nhau, có cả giữa chuỗi và giữa lúc chọn dở.
            for _ in 0..seed * 7 + 3 {
                let n = ask(json!({"op":"hint"}))["hint"].clone();
                let op = if p["state"]["actor"] == 0 {
                    "play"
                } else {
                    "bot"
                };
                p = ask(json!({"op":op,"rev":p["rev"],"index":n,"level":1}));
            }
            let (rev, seat) = (&p["rev"], p["state"]["actor"].as_i64().unwrap());
            for (r, s) in [(json!(9999), seat), (rev.clone(), 1 - seat)] {
                assert!(run(&json!({"op":"expire","rev":r,"seat":s}).to_string()).is_err());
            }
            let running = ask(json!({"op":"save"}));
            assert!(running.get("late").is_none());
            let end = ask(json!({"op":"expire","rev":rev,"seat":seat}));
            let s = &end["state"];
            assert_eq!(
                (&s["winner"], &s["reason"]),
                (&json!(1 - seat), &json!("time"))
            );
            assert_eq!((&s["actor"], &s["actions"]), (&json!(-1), &json!([])));
            assert_eq!(s["ask"]["kind"], "");
            for same in ["sides", "events", "turn", "stage"] {
                assert_eq!(s[same], p["state"][same], "{same}");
            }
            assert!(run(&json!({"op":"expire","rev":rev,"seat":seat}).to_string()).is_err());
            assert!(run(&json!({"op":"play","rev":rev,"index":0}).to_string()).is_err());
            let tape = ask(json!({"op":"save"}));
            assert_eq!(ask(json!({"op":"resume","tape":tape})), end);
            assert_eq!(ask(json!({"op":"review","tape":tape,"step":rev})), end);
            let before = ask(json!({"op":"review","tape":tape,"step":1}));
            assert_eq!(before["state"]["winner"], -2);
            ask(json!({"op":"review","tape":tape,"step":0,"by":1}));
            ended[seat as usize] += 1;
        }
        assert!(ended.iter().all(|n| *n > 1), "{ended:?}");
    }

    #[test]
    fn malformed_inputs_leave_the_current_match_untouched() {
        let _session = SESSION.lock().unwrap();
        let mut deck = catalog()
            .ready
            .iter()
            .find(|d| d.id == "meo")
            .unwrap()
            .clone();
        deck.name = "Bộ Mèo 😸 / \"Thử nghiệm\"".into();
        deck.id = "custom-01".into();
        deck.main.reverse();
        let begin = json!({"op":"start","home":"meo","away":"ai-hoi","first":0,"seed":u64::MAX,"custom":deck});
        let mut p: Value = serde_json::from_str(&run(&begin.to_string()).unwrap()).unwrap();
        while p["rev"] != 6 {
            let op = if p["state"]["actor"] == 0 {
                "play"
            } else {
                "bot"
            };
            let next = json!({"op":op,"rev":p["rev"],"index":0,"level":0});
            p = serde_json::from_str(&run(&next.to_string()).unwrap()).unwrap();
        }
        let live = run(r#"{"op":"observe"}"#).unwrap();
        let saved: Value = serde_json::from_str(&run(r#"{"op":"save"}"#).unwrap()).unwrap();
        assert_eq!(
            (&saved["decks"][0]["name"], &saved["seed"]),
            (&json!(deck.name), &json!(u64::MAX))
        );
        let edit = |key: &str, value: Value| {
            let mut t = saved.clone();
            t[key] = value;
            t
        };
        let mut bad = begin.clone();
        bad["custom"]["main"][0] = json!("");
        for input in [
            bad,
            json!({"op":"start","home":"meo","away":"ai-hoi","first":2,"seed":1}),
            json!({"op":"play","rev":5,"index":0}),
            json!({"op":"play","rev":6,"index":usize::MAX}),
            json!({"op":"bot","rev":6,"level":256}),
            json!({"op":"resume","tape":edit("first", json!(2))}),
            json!({"op":"resume","tape":edit("moves", json!([60000]))}),
            json!({"op":"resume","tape":edit("moves", json!(vec![0; 70_000]))}),
            json!({"op":"review","tape":saved,"step":7}),
            json!({"op":"review","tape":edit("data", json!("cu")),"step":0,"by":1}),
        ] {
            assert!(run(&input.to_string()).is_err(), "{input}");
            assert_eq!(run(r#"{"op":"observe"}"#).unwrap(), live);
        }
        let again = json!({"op":"resume","tape":saved});
        assert_eq!(run(&again.to_string()).unwrap(), live);
        assert!(run(&" ".repeat(4 * 1024 * 1024 + 1)).is_err());
        let invalid = [0xffu8, 0u8];
        unsafe {
            for ptr in [std::ptr::null(), invalid.as_ptr().cast::<c_char>()] {
                let p = md_request(ptr);
                let reply: serde_json::Value =
                    serde_json::from_slice(CStr::from_ptr(p).to_bytes()).unwrap();
                md_release(p);
                assert!(reply["error"].is_string());
            }
            md_release(std::ptr::null_mut());
        }
        assert_eq!(run(r#"{"op":"observe"}"#).unwrap(), live);
    }
}
