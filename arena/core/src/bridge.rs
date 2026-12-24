//! Single-session UTF-8 ABI. Unity owns neither the cards nor the rules.
//! Every successful input returns the new observation for seat zero.
use super::duel::{card_text, choose, pool, Class, Lesson, Match, Row, Tape, Type, BOOK, TAPE};
use super::*;
use serde_json::{json, Value};
use std::ffi::{c_char, CStr, CString};
use std::sync::Mutex;

static MATCH: Mutex<Option<Table>> = Mutex::new(None);

/// Ván đang mở. Hai lõi sống chung tới khi mọi màn hình chuyển sang luật mới (bước 30).
#[allow(clippy::large_enum_variant)] // Chỉ có một ván.
enum Table {
    Old(Game),
    New(Match),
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
    /// Từ nước `step`, chỗ kế tiếp (hoặc trước đó, khi `by` âm) mà trên bàn có chuyện mới, và số sự kiện
    /// đã kể trước đó. Phần lớn câu trả lời chỉ là bỏ qua hay chọn ô, dừng ở từng câu thì không thấy gì.
    fn walk(tape: &Tape, step: usize, by: i8) -> Result<(usize, usize), String> {
        let seen = |f: &Self| f.duel.view(0).events.len();
        let mut f = Self::open(Tape {
            moves: vec![],
            ..tape.clone()
        })?;
        let (mut told, mut last) = (seen(&f), (0, 0));
        for (i, &m) in tape.moves.iter().enumerate() {
            if by < 0 && i + 1 >= step {
                break;
            }
            // Ghế 0 trả lời xong thì sự kiện của ghế đó đếm lại từ đầu.
            if f.duel.ask.as_ref().is_some_and(|p| p.seat == 0) {
                told = 0;
            }
            f.answer(m.into())?;
            let now = seen(&f);
            if now > told {
                last = (i + 1, told);
            }
            if by > 0 && i + 1 > step && (now > told || i + 1 == tape.moves.len()) {
                return Ok((i + 1, told));
            }
            told = now;
        }
        Ok(if by > 0 { (step, told) } else { last })
    }
    fn answer(&mut self, index: usize) -> Result<(), String> {
        let done = self.duel.play(index);
        done.map_err(|_| "Lựa chọn không hợp lệ.".into())
    }
}
impl Table {
    /// Băng của lõi nào thì mở bằng lõi đó, chỉ chơi `step` nước đầu nếu có.
    fn open(tape: Value, step: Option<usize>) -> Result<Self, String> {
        if tape["version"] == TAPE {
            let mut tape: Tape =
                serde_json::from_value(tape).map_err(|_| "Bản ghi bị hỏng.".to_string())?;
            if step.is_some_and(|n| n > tape.moves.len()) {
                return Err("Bản ghi không có nước đó.".into());
            }
            tape.moves.truncate(step.unwrap_or(usize::MAX));
            // Băng nằm trên máy người chơi, sửa được, nên bộ bài trong đó cũng phải đúng luật.
            for d in &tape.decks {
                pool().deck(d)?;
            }
            return Match::open(tape).map(Self::New);
        }
        if tape["version"]
            .as_u64()
            .is_some_and(|v| v >= u64::from(NEW))
        {
            return Err("Bản ghi thuộc phiên bản khác.".into());
        }
        let tape: Replay =
            serde_json::from_value(tape).map_err(|_| "Bản ghi bị hỏng.".to_string())?;
        match step {
            Some(n) => Game::replay_to(&tape, n),
            None => Game::replay(&tape),
        }
        .map(Self::Old)
    }
    fn packet(&self) -> Result<String, String> {
        match self {
            Self::Old(g) => packet(g),
            Self::New(f) => Ok({
                // `rev` tăng theo mọi câu trả lời, nên một lệnh gửi lặp không chạy hai lần.
                let rev = f.duel.moves.len();
                json!({"rules": NEW, "rev": rev, "state": f.duel.view(0)})
            }
            .to_string()),
            Self::Study(l) => Ok({
                let (hint, auto) = l.next().map_or((-1, false), |(n, auto)| (n as i32, auto));
                let rev = l.game.duel.moves.len();
                let state = l.game.duel.view(0);
                json!({"rules": NEW, "rev": rev, "hint": hint, "auto": auto, "step": l.step(), "state": state})
            }
            .to_string()),
        }
    }
}
/// Giá trị của `rules` để mở ván theo luật mới. Để trống là luật cũ.
const NEW: u8 = 3;

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "lowercase")]
enum Request {
    Library,
    /// Kho lá của luật mới, đúng thứ tự mà số lá trong gói trỏ tới.
    Pool,
    Validate {
        deck: Deck,
        #[serde(default)]
        rules: u8,
    },
    Start {
        home: String,
        away: String,
        seed: u64,
        first: Seat,
        custom: Option<Deck>,
        #[serde(default)]
        rules: u8,
    },
    /// Các bài của Học viện, nguyên văn `academy.json`.
    Book,
    /// Mở bài `index` ở đầu bước `step`.
    Lesson {
        index: usize,
        step: usize,
    },
    Observe,
    /// Nước bot sẽ đi nếu ngồi ghế của bạn. Ở luật cũ con số này nằm sẵn trong gói.
    Hint,
    Play {
        rev: usize,
        index: usize,
    },
    Bot {
        rev: usize,
        level: u8,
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

#[derive(Serialize)]
struct Packet {
    state: View,
    hint: i32,
    source: Vec<i32>,
    via: Vec<i32>,
}
fn packet(g: &Game) -> Result<String, String> {
    let state = g.view(0);
    let hint = decide(&state).map_or(-1, |i| i as i32);
    let source = state.actions.iter().map(|&a| state.source(a)).collect();
    let via = state.actions.iter().map(|&a| state.via_id(a)).collect();
    serde_json::to_string(&Packet {
        state,
        hint,
        source,
        via,
    })
    .map_err(|e| e.to_string())
}
/// Mặt lá theo luật mới, bằng những chữ mà thư viện cũ đang dùng.
fn printed(r: &Row, rows: &[Row]) -> Value {
    let kind = match r.ty.class() {
        Class::Monster => "monster",
        Class::Spell => "spell",
        Class::Trap => "trap",
    };
    let (style, speed) = match r.ty {
        Type::Normal | Type::Token | Type::Spell => ("normal", 1),
        Type::Trap => ("normal", 2),
        Type::Effect => ("effect", 1),
        Type::Ritual | Type::Rite => ("ritual", 1),
        Type::Fusion => ("fusion", 1),
        Type::Synchro => ("synchro", 1),
        Type::Xyz => ("xyz", 1),
        Type::Link => ("link", 1),
        Type::Quick => ("quickplay", 2),
        Type::Continuous => ("continuous", 1),
        Type::Lasting => ("continuous", 2),
        Type::Equip => ("equip", 1),
        Type::Field => ("field", 1),
        Type::Counter => ("counter", 3),
    };
    let arrows = r
        .arrows
        .iter()
        .map(|a| a.replace("_left", "Left").replace("_right", "Right"));
    json!({
        "code": r.code, "text": card_text(r, rows), "kind": kind, "style": style,
        "speed": speed, "level": r.level, "atk": r.atk, "def": r.def, "tuner": r.tuner,
        "extra": r.ty.extra(), "arrows": arrows.collect::<Vec<_>>(),
    })
}
fn run(input: &str) -> Result<String, String> {
    if input.len() > 4 * 1024 * 1024 {
        return Err("Bản ghi quá lớn.".into());
    }
    let req: Request = serde_json::from_str(input).map_err(|e| e.to_string())?;
    if let Request::Library = req {
        return serde_json::to_string(catalog()).map_err(|e| e.to_string());
    }
    if let Request::Pool = req {
        let rows = &pool().rules.rows;
        let cards: Vec<_> = rows.iter().map(|r| printed(r, rows)).collect();
        return Ok(json!({"effects": pool().effects, "cards": cards}).to_string());
    }
    if let Request::Book = req {
        return Ok(BOOK.into());
    }
    if let Request::Validate { deck, rules } = req {
        if rules == NEW {
            pool().deck(&deck)?;
            return Ok("{}".into());
        }
        catalog().validate(&deck)?;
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
            rules: NEW,
        } => {
            let ready = |id: &str| pool().decks.iter().find(|d| d.id == id).cloned();
            let own = match custom {
                Some(d) => pool().deck(&d)?,
                None => ready(&home).ok_or("Bộ của bạn không hợp lệ.")?,
            };
            let bot = ready(&away).ok_or("Thiếu bộ của máy.")?;
            *lock = Some(Table::New(Match::start(
                [own, bot],
                seed,
                u8::try_from(first).unwrap_or(u8::MAX),
                false,
            )?));
        }
        Request::Start {
            home,
            away,
            seed,
            first,
            custom,
            ..
        } => {
            let own = custom
                .or_else(|| catalog().preset(&home).cloned())
                .ok_or("Bộ của bạn không hợp lệ.")?;
            let bot = catalog()
                .preset(&away)
                .cloned()
                .ok_or("Thiếu bộ của máy.")?;
            *lock = Some(Table::Old(Game::start([own, bot], seed, first)?));
        }
        Request::Play { rev, index } => match lock.as_mut().ok_or(empty)? {
            Table::Old(g) if g.actor() != 0 => return Err("Đang chờ đối thủ.".into()),
            Table::Old(g) => g.select(rev, index)?,
            Table::New(f) => {
                f.due(0, rev)?;
                f.answer(index)?
            }
            Table::Study(l) => {
                l.game.due(0, rev)?;
                l.play(index)?
            }
        },
        Request::Bot { rev, level } => match lock.as_mut().ok_or(empty)? {
            Table::Old(g) if g.actor() != 1 || g.revision() != rev => {
                return Err("Lượt của máy đã thay đổi.".into());
            }
            Table::Old(g) => g.bot(level)?,
            Table::New(f) => {
                f.due(1, rev)?;
                let pick = choose(&f.duel, level).ok_or("Ván đã kết thúc.")?;
                f.answer(pick)?
            }
            Table::Study(l) => {
                l.game.due(1, rev)?;
                let (pick, _) = l.next().ok_or("Bài học đã xong.")?;
                l.play(pick)?
            }
        },
        Request::Observe => {}
        Request::Save => {
            return match lock.as_ref().ok_or(empty)? {
                Table::Old(g) => serde_json::to_string(g.tape()),
                Table::New(f) => serde_json::to_string(&f.tape()),
                Table::Study(_) => return Err("Bài học không ghi lại được.".into()),
            }
            .map_err(|e| e.to_string())
        }
        Request::Hint => {
            let hint = match lock.as_ref().ok_or(empty)? {
                Table::Old(g) => decide(&g.view(0)),
                Table::New(f) if f.duel.ask.as_ref().is_some_and(|p| p.seat == 0) => {
                    choose(&f.duel, 1)
                }
                Table::New(_) => None,
                Table::Study(l) => l.next().map(|(n, _)| n),
            };
            return Ok(json!({"hint": hint.map_or(-1, |i| i as i32)}).to_string());
        }
        Request::Lesson { index, step } => *lock = Some(Table::Study(Lesson::open(index, step)?)),
        Request::Resume { tape } => *lock = Some(Table::open(tape, None)?),
        Request::Review { tape, step, by } if by != 0 && tape["version"] == TAPE => {
            let whole: Tape =
                serde_json::from_value(tape.clone()).map_err(|_| "Bản ghi bị hỏng.".to_string())?;
            let (step, told) = Match::walk(&whole, step, by)?;
            let mut packet: Value =
                serde_json::from_str(&Table::open(tape, Some(step))?.packet()?).expect("gói");
            packet["told"] = told.into();
            return Ok(packet.to_string());
        }
        Request::Review { tape, step, .. } => return Table::open(tape, Some(step))?.packet(),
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
    .unwrap_or_else(|_| Err("Lỗi lõi trận đấu. Có thể tải lại bản lưu.".into()));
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
    fn a_lesson_runs_to_its_end_through_the_bridge() {
        let _session = SESSION.lock().unwrap();
        let ask =
            |v: Value| -> Value { serde_json::from_str(&run(&v.to_string()).unwrap()).unwrap() };
        let book = ask(json!({"op":"book"}));
        let steps = book["lessons"][4]["turns"].as_array().unwrap().len();
        let mut p = ask(json!({"op":"lesson","index":4,"step":0}));
        assert_eq!(
            (&p["rules"], &p["rev"], &p["step"]),
            (&json!(3), &json!(0), &json!(0))
        );
        assert!(run(r#"{"op":"save"}"#).is_err());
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
    fn client_cannot_skip_or_repeat_turns() {
        let _session = SESSION.lock().unwrap();
        assert!(run("{}").is_err());
        let input = r#"{"op":"start","home":"meo","away":"ai-hoi","first":0,"seed":81}"#;
        let result = run(input).unwrap();
        assert!(result.contains("Lượt mở màn"));
        assert!(run(r#"{"op":"bot","level":1,"rev":0}"#).is_err());
        let m = r#"{"op":"play","rev":0,"index":0}"#;
        run(m).unwrap();
        assert!(run(m).is_err());
        let saved = run(r#"{"op":"save"}"#).unwrap();
        let view = run(r#"{"op":"observe"}"#).unwrap();
        assert_eq!(
            run(&format!(r#"{{"op":"review","step":0,"tape":{saved}}}"#)).unwrap(),
            result
        );
        assert_eq!(run(r#"{"op":"observe"}"#).unwrap(), view);
        assert_eq!(
            run(&format!(r#"{{"op":"resume","tape":{saved}}}"#)).unwrap(),
            view
        );
        let request = CString::new(r#"{"op":"library"}"#).unwrap();
        unsafe {
            let p = md_request(request.as_ptr());
            let s = CStr::from_ptr(p).to_str().unwrap();
            assert!(s.contains("Mèo"));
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
    fn a_whole_match_by_the_new_rules() {
        let _session = SESSION.lock().unwrap();
        let ask = |v: Value| {
            let s = run(&v.to_string()).unwrap_or_else(|e| panic!("{e}: {v}"));
            serde_json::from_str::<Value>(&s).unwrap()
        };
        let begin =
            json!({"op":"start","rules":3,"home":"meo","away":"ai-hoi","first":0,"seed":81});
        let mut p = ask(begin.clone());
        assert_eq!(p["rules"], 3);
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
        // Xem lại: tới thì dừng ở mỗi chỗ có chuyện mới, lùi thì về đúng những chỗ đó.
        let tape = ask(json!({"op":"save"}));
        let walk =
            |step: &Value, by: i8| ask(json!({"op":"review","tape":tape,"step":step,"by":by}));
        let count = |p: &Value| p["state"]["events"].as_array().unwrap().len();
        let (mut at, mut stops) = (first.clone(), vec![json!(0)]);
        while at["rev"] != p["rev"] {
            let next = walk(&at["rev"], 1);
            assert!(next["rev"].as_u64() > at["rev"].as_u64());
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
        assert_eq!(
            spoil(&|t| t["version"] = json!(4)),
            "Bản ghi thuộc phiên bản khác."
        );
        assert_eq!(spoil(&|t| t["moves"] = json!("x")), "Bản ghi bị hỏng.");
        // Bộ tự xếp ghi bằng mã bền; lá chưa có ở luật mới thì từ chối bằng tên lá.
        let mut deck = catalog().preset("meo").unwrap().clone();
        let gone = catalog().cards.iter().find(|c| c.scale > 0).unwrap();
        let known = |id: &String| {
            pool()
                .rules
                .find(&card(catalog().id(id).unwrap()).code)
                .is_some()
        };
        deck.main.retain(known);
        deck.extra.retain(known);
        let short = run(&json!({"op":"validate","rules":3,"deck":deck}).to_string());
        assert_eq!(short.is_ok(), deck.main.len() >= 40);
        deck.main[0] = gone.id.clone();
        let bad = run(&json!({"op":"validate","rules":3,"deck":deck}).to_string());
        assert!(bad.unwrap_err().contains(&gone.name));
        // Ván cũ vẫn mở bằng luật cũ.
        assert!(
            ask(json!({"op":"start","home":"meo","away":"ai-hoi","first":0,"seed":81}))["state"]
                ["phase"]
                .is_string()
        );
    }

    /// Each guide must still win with the moves the current engine offers the
    /// human, and the moves the actual story bot chooses on its own.
    #[test]
    fn chapter_guides_win_through_the_live_client_protocol() {
        #[derive(Deserialize)]
        struct Guide {
            key: String,
            label: String,
            tip: String,
            level: u8,
            step: usize,
            tape: Replay,
        }
        #[derive(Deserialize)]
        struct Guides {
            clips: Vec<Guide>,
        }
        let _session = SESSION.lock().unwrap();
        let guides: Guides =
            serde_json::from_str(include_str!("../../data/tutorials.json")).unwrap();
        assert_eq!(guides.clips.len(), 8);
        for (n, guide) in guides.clips.into_iter().enumerate() {
            let tape = &guide.tape;
            let level = guide.level;
            assert_eq!(guide.key, format!("chapter{}", n + 1));
            assert!(!guide.label.is_empty() && (100..=130).contains(&guide.tip.chars().count()));
            assert_eq!((guide.step, tape.first, level), (0, 0, u8::from(n >= 2)));
            let away = &tape.decks[1].id;
            assert_eq!(catalog().preset("meo"), Some(&tape.decks[0]));
            assert_eq!(catalog().preset(away), Some(&tape.decks[1]));
            let mut live = run(
                &json!({"op":"start","home":"meo","away":away,"first":0,"seed":tape.seed})
                    .to_string(),
            )
            .unwrap();
            for (rev, m) in tape.moves.iter().enumerate() {
                let p: serde_json::Value = serde_json::from_str(&live).unwrap();
                let b = &p["state"];
                assert_eq!(b["rev"], rev);
                assert_eq!(b["winner"], -2);
                let actions = b["actions"].as_array().unwrap();
                assert_eq!(actions.len(), p["source"].as_array().unwrap().len());
                assert_eq!(actions.len(), p["via"].as_array().unwrap().len());
                if !b["chain"].as_array().unwrap().is_empty() {
                    let snap = run(r#"{"op":"save"}"#).unwrap();
                    assert_eq!(
                        run(&format!(r#"{{"op":"resume","tape":{snap}}}"#)).unwrap(),
                        live
                    );
                }
                let next = if b["actor"] == 0 {
                    let action = serde_json::to_value(m).unwrap();
                    let index = actions
                        .iter()
                        .position(|x| *x == action)
                        .unwrap_or_else(|| panic!("{} missing move {rev}", guide.key));
                    assert!(p["hint"].as_u64().unwrap() < actions.len() as u64);
                    json!({"op":"play","rev":rev,"index":index})
                } else {
                    assert!(actions.is_empty() && p["hint"] == -1);
                    json!({"op":"bot","rev":rev,"level":level})
                };
                live = run(&next.to_string()).unwrap();
            }
            let end: serde_json::Value = serde_json::from_str(&live).unwrap();
            assert_eq!(end["state"]["winner"], 0, "{}", guide.key);
            let saved = run(r#"{"op":"save"}"#).unwrap();
            assert_eq!(
                serde_json::from_str::<Replay>(&saved).unwrap(),
                *tape,
                "{} drift",
                guide.key
            );
            let review = json!({"op":"review","tape":tape,"step":tape.moves.len()});
            assert_eq!(run(&review.to_string()).unwrap(), live);
        }
    }

    #[test]
    fn malformed_inputs_leave_the_current_match_untouched() {
        let _session = SESSION.lock().unwrap();
        let mut deck = catalog().preset("meo").unwrap().clone();
        deck.name = "Bộ Mèo 😸 / \"Thử nghiệm\"".into();
        deck.id = "custom-01".into();
        deck.main.reverse();
        deck.extra.reverse();
        let begin = json!({"op":"start","home":"meo","away":"ai-hoi","first":1,"seed":u64::MAX,"custom":deck});
        run(&begin.to_string()).unwrap();
        let live = run(r#"{"op":"bot","rev":0,"level":0}"#).unwrap();
        let saved = run(r#"{"op":"save"}"#).unwrap();
        let replay: Replay = serde_json::from_str(&saved).unwrap();
        assert_eq!(replay.decks[0], deck);
        assert_eq!(replay.seed, u64::MAX);
        let mut bad = begin.clone();
        bad["custom"]["main"][0] = json!("");
        let mut forged = replay.clone();
        forged.moves[0].side = 2;
        let mut overlong = replay.clone();
        overlong
            .moves
            .resize(Replay::MAX_MOVES + 1, replay.moves[0]);
        for input in [
            bad,
            json!({"op":"play","rev":0,"index":0}),
            json!({"op":"play","rev":1,"index":usize::MAX}),
            json!({"op":"bot","rev":1,"level":256}),
            json!({"op":"resume","tape":forged}),
            json!({"op":"review","tape":replay,"step":2}),
            json!({"op":"review","tape":overlong,"step":0}),
            json!({"op":"resume","tape":overlong}),
        ] {
            assert!(run(&input.to_string()).is_err());
            assert_eq!(run(r#"{"op":"observe"}"#).unwrap(), live);
            assert_eq!(run(r#"{"op":"save"}"#).unwrap(), saved);
        }
        assert_eq!(
            run(&json!({"op":"resume","tape":replay}).to_string()).unwrap(),
            live
        );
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
