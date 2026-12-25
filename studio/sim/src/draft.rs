//! Bản nháp của một lá: tên, hệ, chỉ số, và hiệu ứng mượn nguyên của một lá đã có luật.
use crate::Issue;
use meme_duel_core::catalog;
use meme_duel_core::duel::{check, pool, printed, Class, Effect, Item, Op, Printed, Row, Type};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};

const HIGH: i32 = 5000;

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Fields {
    pub name: String,
    pub theme: String,
    pub level: i32,
    pub atk: i32,
    pub def: i32,
    pub tuner: bool,
    /// Mã của lá cho mượn hiệu ứng. Mặc định là chính lá đó.
    pub effect: String,
}
impl Fields {
    fn of(r: &Row) -> Self {
        Self {
            name: r.name.clone(),
            theme: r.theme.clone(),
            level: r.level,
            atk: r.atk,
            def: r.def,
            tuner: r.tuner,
            effect: r.code.clone(),
        }
    }
}
/// Khoảng cho phép của mỗi ô. Hai đầu bằng nhau thì ô đó không sửa được.
#[derive(Serialize)]
pub struct Options {
    level: [i32; 2],
    atk: [i32; 2],
    def: [i32; 2],
    tuner: bool,
    themes: Vec<&'static str>,
}
#[derive(Serialize)]
struct Usage {
    id: &'static str,
    copies: usize,
}
#[derive(Serialize)]
pub struct Preview {
    code: String,
    base: Printed,
    card: Printed,
    original: Fields,
    suggested: Fields,
    pub locked: &'static str,
    options: Options,
    decks: Vec<Usage>,
    pub issues: Vec<Issue>,
    pub warnings: Vec<String>,
    #[serde(skip)]
    pub row: Row,
}
impl Preview {
    pub fn plays_in(&self, deck: &str) -> bool {
        self.decks.iter().any(|d| d.id == deck)
    }
}

/// Lá thắng thẳng và các mảnh của nó gọi nhau bằng mã, nên không thử rời được.
fn lock(r: &Row) -> &'static str {
    let wins = |e: &&Effect| e.run == [Item::Op(Op::Win)];
    let word = serde_json::Value::String(r.code.clone());
    let mut all = pool().rules.rows.iter().flat_map(|r| &r.fx).filter(wins);
    if all.any(|e| names(&serde_json::to_value(e).expect("dữ liệu thuần"), &word)) {
        return "Lá này là một mảnh của bộ thắng đặc biệt, gắn với mã riêng. Studio chỉ nhận ghi chú.";
    }
    ""
}
fn names(v: &Value, word: &Value) -> bool {
    match v {
        Value::Object(m) => m.values().any(|v| names(v, word)),
        Value::Array(a) => a.iter().any(|v| names(v, word)),
        v => v == word,
    }
}
/// Hiệu ứng mượn có thể gọi tên chính lá cho mượn ("trừ lá này"): đổi sang mã của lá mượn.
fn rename(v: &mut Value, from: &str, to: &str) {
    match v {
        Value::Object(m) => m.values_mut().for_each(|v| rename(v, from, to)),
        Value::Array(a) => a.iter_mut().for_each(|v| rename(v, from, to)),
        Value::String(s) if s == from => *s = to.into(),
        _ => {}
    }
}
/// Cùng một dòng nhưng mang mã khác.
pub fn recoded(r: &Row, code: &str) -> Row {
    let mut v = serde_json::to_value(r).expect("dữ liệu thuần");
    rename(&mut v, &r.code, code);
    serde_json::from_value(v).expect("dữ liệu thuần")
}
/// Lá ở Extra Deck giữ cách gọi của mình, nên chỉ mượn được của lá cùng loại.
fn lends(base: &Row, other: &Row) -> bool {
    lock(other).is_empty()
        && if base.ty.extra() {
            base.ty == other.ty
        } else {
            !other.ty.extra() && other.ty != Type::Token
        }
}
fn clean(name: &str) -> bool {
    let odd = |c: char| {
        c.is_control()
            || matches!(c, '<' | '>' | '\u{200b}' | '\u{2028}'..='\u{202e}' | '\u{2066}'..='\u{2069}' | '\u{feff}')
    };
    name.trim() == name && (1..=80).contains(&name.chars().count()) && !name.contains(odd)
}

pub fn preview(code: &str, draft: Map<String, Value>) -> Result<Preview, Issue> {
    let pool = pool();
    let rows = &pool.rules.rows;
    let at = pool.rules.find(code).map(usize::from);
    let at = at.ok_or_else(|| Issue::new("code", "Mã mẫu không có trong kho bài."))?;
    let base = &rows[at];
    let original = Fields::of(base);
    let mut issues = vec![];
    // Ô vắng mặt thì giữ của mẫu. Ô sai kiểu báo lỗi đúng ô đó, không làm mất phần còn lại.
    let mut asked = serde_json::to_value(&original).expect("dữ liệu thuần");
    for (key, value) in draft {
        let old = asked.get(&key).cloned();
        let old = old.ok_or_else(|| Issue::new("request", format!("Không có ô {key}.")))?;
        asked[&key] = value;
        if serde_json::from_value::<Fields>(asked.clone()).is_err() {
            issues.push(Issue::new(
                &key,
                "Sai kiểu hoặc giá trị nằm ngoài giới hạn.",
            ));
            asked[&key] = old;
        }
    }
    let mut f: Fields = serde_json::from_value(asked).expect("đã kiểm từng ô");
    let locked = lock(base);
    if !locked.is_empty() && f != original {
        issues.push(Issue::new("code", locked));
        f = original.clone();
    }

    let lender = rows.iter().find(|r| r.code == f.effect && lends(base, r));
    let lender = lender.unwrap_or_else(|| {
        if f.effect != base.code {
            issues.push(Issue::new(
                "effect",
                "Lá này không cho mượn hiệu ứng được. Hãy chọn từ danh sách.",
            ));
            f.effect = base.code.clone();
        }
        base
    });
    let mut row = recoded(lender, &base.code);
    let monster = row.ty.class() == Class::Monster;
    let stat = |lo, hi| if monster { [lo, hi] } else { [0, 0] };
    let mut themes: Vec<&str> = rows.iter().map(|r| r.theme.as_str()).collect();
    themes.sort_unstable();
    themes.dedup();
    let options = Options {
        // Nguyên liệu và mũi tên của lá Extra Deck viết theo đúng cấp của nó.
        level: if base.ty.extra() {
            [base.level; 2]
        } else {
            stat(1, 12)
        },
        atk: stat(0, HIGH),
        def: if row.ty == Type::Link {
            [0, 0]
        } else {
            stat(0, HIGH)
        },
        tuner: matches!(row.ty, Type::Normal | Type::Effect),
        themes,
    };
    if f.name != base.name {
        let key = |s: &str| {
            s.split_whitespace()
                .collect::<Vec<_>>()
                .join(" ")
                .to_lowercase()
        };
        // Lá đang cất không có luật mới nhưng vẫn giữ tên của nó.
        let kept = catalog().cards.iter().map(|c| &c.original);
        let kept = kept.filter(|c| pool.rules.find(&c.code).is_none());
        let taken = rows
            .iter()
            .map(|r| (&r.code, &r.name))
            .chain(kept.map(|c| (&c.code, &c.name)))
            .find(|(code, name)| **code != base.code && key(name) == key(&f.name));
        let wrong = if !clean(&f.name) {
            Some(
                "Tên cần 1–80 ký tự trên một dòng, không dùng thẻ hoặc khoảng trắng ở hai đầu."
                    .into(),
            )
        } else {
            taken.map(|(code, _)| format!("Tên này đã dùng cho mã {code}. Hãy chọn tên khác."))
        };
        if let Some(why) = wrong {
            issues.push(Issue::new("name", why));
            f.name = base.name.clone();
        }
    }
    for (key, value, [lo, hi], old) in [
        ("level", &mut f.level, options.level, lender.level),
        ("atk", &mut f.atk, options.atk, lender.atk),
        ("def", &mut f.def, options.def, lender.def),
    ] {
        if !(lo..=hi).contains(value) {
            let why = match lo == hi {
                true => format!("Ô này phải là {lo} với loại lá đang chọn."),
                false => format!("Cần số nguyên từ {lo} đến {hi}."),
            };
            issues.push(Issue::new(key, why));
            *value = old.clamp(lo, hi);
        }
    }
    if f.tuner && !options.tuner {
        issues.push(Issue::new(
            "tuner",
            "Chỉ quái trong Main Deck, không phải Ritual, mới làm Tuner được.",
        ));
        f.tuner = false;
    }
    if !options.themes.contains(&f.theme.as_str()) {
        issues.push(Issue::new("theme", "Hãy chọn hệ trong danh sách."));
        f.theme = base.theme.clone();
    }
    row.name = f.name.clone();
    row.theme = f.theme.clone();
    (row.level, row.atk, row.def, row.tuner) = (f.level, f.atk, f.def, f.tuner);
    row.needs = base.needs.clone();
    row.arrows = base.arrows.clone();

    let mut trial = rows.clone();
    trial[at] = row.clone();
    let mut warnings = vec![];
    let own = format!("{}: ", base.code);
    for line in check(&trial) {
        match line.strip_prefix(&own) {
            Some(why) if !why.starts_with("trùng hiệu ứng") => {
                issues.push(Issue::new("effect", why))
            }
            _ => {}
        }
    }
    if f.effect != base.code {
        warnings.push(format!(
            "Hiệu ứng mượn nguyên của {} · {}. Kho chính không nhận hai lá trùng hiệu ứng.",
            lender.code, lender.name
        ));
    }
    if monster && !row.ty.extra() && row.level <= 4 && row.atk > 2200 {
        warnings.push("Công trên 2.200 ở cấp 1–4. Nên thử thêm khi bộ này đi sau.".into());
    }
    let copies = |d: &meme_duel_core::Deck| {
        d.main
            .iter()
            .chain(&d.extra)
            .filter(|c| **c == base.code)
            .count()
    };
    let decks = pool.decks.iter().map(|d| Usage {
        id: &d.id,
        copies: copies(d),
    });
    Ok(Preview {
        code: base.code.clone(),
        base: printed(base, rows),
        card: printed(&row, &trial),
        original,
        suggested: f,
        locked,
        options,
        decks: decks.filter(|d| d.copies > 0).collect(),
        issues,
        warnings,
        row,
    })
}
