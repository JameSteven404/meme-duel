//! Bộ thử một lá, chạy riêng khỏi game: không đọc đĩa, không ghi, không đụng kho lá chính thức.
mod draft;
mod trial;
#[cfg(target_arch = "wasm32")]
mod wasm;

use meme_duel_core::duel::pool;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use trial::{compare, Report, MAX_PAIRS};

/// Bộ luật mà tệp đề xuất ghi kèm.
pub const RULES: u32 = 3;
pub const MAX_INPUT: usize = 4096;
pub const MAX_OUTPUT: usize = 65536;
const INTERNAL: &str =
    r#"{"ok":false,"issues":[{"field":"request","message":"Không thể xuất kết quả thử."}]}"#;

#[derive(Serialize, Debug)]
pub struct Issue {
    field: String,
    message: String,
}
impl Issue {
    fn new(field: &str, message: impl Into<String>) -> Self {
        Self {
            field: field.into(),
            message: message.into(),
        }
    }
}

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "lowercase", deny_unknown_fields)]
enum Request {
    Preview {
        code: String,
        #[serde(default)]
        draft: Map<String, Value>,
    },
    Simulate {
        code: String,
        #[serde(default)]
        draft: Map<String, Value>,
        home: String,
        away: String,
        seed: String,
        pairs: i64,
        bot: i64,
    },
}
#[derive(Serialize)]
struct Answer {
    ok: bool,
    ruleset: u32,
    #[serde(flatten)]
    preview: draft::Preview,
    #[serde(flatten)]
    report: Option<Report>,
}

fn run(bytes: &[u8]) -> Result<Answer, Issue> {
    if bytes.is_empty() || bytes.len() > MAX_INPUT {
        return Err(Issue::new(
            "request",
            "Yêu cầu cần từ 1 đến 4.096 byte UTF-8.",
        ));
    }
    let asked = serde_json::from_slice(bytes)
        .map_err(|_| Issue::new("request", "Kiểm tra lệnh, tên trường và kiểu dữ liệu JSON."))?;
    let (mut preview, report) = match asked {
        Request::Preview { code, draft } => (draft::preview(&code, draft)?, None),
        Request::Simulate {
            code,
            draft,
            home,
            away,
            seed,
            pairs,
            bot,
        } => {
            let mut p = draft::preview(&code, draft)?;
            let deck = |id: &str| pool().decks.iter().find(|d| d.id == id);
            let (one, two) = (deck(&home).filter(|_| p.plays_in(&home)), deck(&away));
            let hex = seed.len() == 16 && seed.bytes().all(|b| b.is_ascii_hexdigit());
            let locked = !p.locked.is_empty();
            let wrong = [
                (locked, "code", p.locked),
                (
                    one.is_none(),
                    "home",
                    "Bộ thử không chứa mã mẫu. Chọn một bộ trong danh sách.",
                ),
                (two.is_none(), "away", "Hãy chọn một bộ mẫu cho đối thủ."),
                (
                    !(1..=MAX_PAIRS).contains(&pairs),
                    "pairs",
                    "Chỉ thử từ 1 đến 16 cặp.",
                ),
                (!(0..=1).contains(&bot), "bot", "Mức máy phải là 0 hoặc 1."),
                (
                    !hex,
                    "seed",
                    "Mã xáo cần đúng 16 chữ số hệ 16, gồm 0–9 và a–f.",
                ),
            ];
            let wrong = wrong.into_iter().filter(|(bad, ..)| *bad);
            p.issues
                .extend(wrong.map(|(_, field, why)| Issue::new(field, why)));
            let mut report = None;
            if let (true, Some(one), Some(two)) = (p.issues.is_empty(), one, two) {
                let seed = u64::from_str_radix(&seed, 16).expect("đã kiểm");
                let r = compare(&p.row, [one, two], seed, pairs, bot as u8)?;
                if r.failed() {
                    let why = "Có ván không hoàn thành. Không dùng loạt này để so sức mạnh.";
                    p.issues.push(Issue::new("simulation", why));
                }
                p.warnings.extend(r.exposure());
                report = Some(r);
            }
            (p, report)
        }
    };
    preview.issues.sort_by_key(|i| i.field == "effect");
    Ok(Answer {
        ok: preview.issues.is_empty(),
        ruleset: RULES,
        preview,
        report,
    })
}

pub fn request(bytes: &[u8]) -> String {
    let out = match run(bytes) {
        Ok(answer) => serde_json::to_string(&answer),
        Err(issue) => serde_json::to_string(&serde_json::json!({"ok":false,"issues":[issue]})),
    };
    out.ok()
        .filter(|out| out.len() <= MAX_OUTPUT)
        .unwrap_or_else(|| INTERNAL.into())
}
