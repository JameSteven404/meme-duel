//! Kiểm bản nháp lá của một đợt meme mà không thêm lá vào kho. Chạy qua `python scripts/memes/draft.py`.
//! Dùng: draft <effects.jsonl> <memes.json> <bản nháp.jsonl> [--full]
//! Mỗi dòng nháp: {"meme": id, "same_as": mã lá cũ, "others": [mã], "note": ..} hoặc {"meme": id, "joke": .., "row": {Row}}.
//! stdout: mỗi meme một dòng, các cột cách nhau bằng tab. stderr: lỗi của lá nháp. Mã thoát 1 khi có lỗi.
use meme_duel_core::catalog;
use meme_duel_core::duel::{card_text, check, Row, Type};
use serde_json::Value;
use std::{env, fs, process};

/// Bậc suy từ loại và cấp, không phải trường dữ liệu: đổi bảng này là đổi cách phân bậc.
fn tier(r: &Row) -> &'static str {
    use Type::*;
    match (r.ty, r.level) {
        (Normal | Effect | Ritual, ..=4) => "con",
        (Normal | Effect | Ritual, 5..=6) | (Fusion | Synchro, ..=5) | (Xyz, ..=3) | (Link, ..=2) => "lớn",
        (Normal | Effect | Ritual, 7..=8) | (Fusion | Synchro, 6..=8) | (Xyz, 4..=6) | (Link, 3) => "boss",
        (Normal | Effect | Ritual | Fusion | Synchro | Xyz | Link, _) => "siêu boss",
        _ => "-",
    }
}

fn main() {
    let a: Vec<String> = env::args().collect();
    let read = |p: &String| fs::read_to_string(p).unwrap_or_else(|e| panic!("{p}: {e}"));
    let mut rows: Vec<Row> = read(&a[1])
        .lines()
        .filter(|l| !l.trim().is_empty())
        .map(|l| serde_json::from_str(l).expect("kho hỏng"))
        .collect();
    let old = rows.len();
    let memes: Value = serde_json::from_str(&read(&a[2])).expect("memes.json hỏng");
    let (mut bad, mut seen, mut out) = (vec![], vec![], vec![]);
    for (i, l) in read(&a[3]).lines().enumerate().filter(|(_, l)| !l.trim().is_empty()) {
        let n = i + 1;
        let v: Value = match serde_json::from_str(l) {
            Ok(v) => v,
            Err(e) => {
                bad.push(format!("dòng {n}: {e}"));
                continue;
            }
        };
        let id = v["meme"].as_str().unwrap_or_default().to_string();
        let m = &memes[&id];
        if m.is_null() {
            bad.push(format!("dòng {n}: meme lạ \"{id}\""));
            continue;
        }
        if seen.contains(&id) {
            bad.push(format!("dòng {n}: meme {id} có hai dòng"))
        }
        seen.push(id.clone());
        let why = |k: &str| v[k].as_str().unwrap_or_default().replace(['\t', '\n'], " ");
        if let Some(code) = v["same_as"].as_str() {
            let others: Vec<&str> = v["others"].as_array().into_iter().flatten().filter_map(Value::as_str).collect();
            for c in others.iter().chain([&code]) {
                if !rows[..old].iter().any(|r| r.code == *c) {
                    bad.push(format!("dòng {n} ({id}): mã lạ {c}"))
                }
            }
            out.push((id, rows[..old].iter().position(|r| r.code == code), others.join(", "), why("note")));
            continue;
        }
        match serde_json::from_value::<Row>(v["row"].clone()) {
            Ok(r) => {
                if Some(r.name.as_str()) != m["name"].as_str() {
                    bad.push(format!("{}: tên lá phải là {} như memes.json", r.code, m["name"]))
                }
                if m["moving"] == true && !tier(&r).contains("boss") {
                    bad.push(format!("{}: ảnh là GIF nên lá phải là boss, đang là bậc {}", r.code, tier(&r)))
                }
                // Lá đang cất không có trong effects.jsonl nhưng vẫn giữ tên của nó.
                let kept = catalog().cards.iter().map(|c| &c.original);
                for c in kept.filter(|c| c.name.to_lowercase() == r.name.to_lowercase()) {
                    if !rows[..old].iter().any(|r| r.code == c.code) {
                        bad.push(format!("{}: trùng tên \"{}\" với lá đang cất {}", r.code, r.name, c.code))
                    }
                }
                out.push((id, Some(rows.len()), String::new(), why("joke")));
                rows.push(r)
            }
            Err(e) => bad.push(format!("dòng {n} ({id}): {e}")),
        }
    }
    if a.iter().any(|x| x == "--full") {
        let all = memes.as_object().expect("memes.json là một bảng");
        bad.extend(all.keys().filter(|k| !seen.contains(k)).map(|k| format!("thiếu meme {k}")))
    }
    let mine: Vec<String> = rows[old..].iter().map(|r| format!("{}: ", r.code)).collect();
    // Chỉ giữ lỗi của lá nháp: kho đã có phép thử riêng.
    bad.extend(check(&rows).into_iter().filter(|e| mine.iter().any(|c| e.starts_with(c.as_str()))));
    for (id, at, others, why) in &out {
        let Some(at) = at else { continue };
        let (r, m) = (&rows[*at], &memes[id]);
        let ty = serde_json::to_value(r.ty).unwrap();
        println!(
            "{id}\t{}\t{}\t{}\t{}\t{}\t{}\t{}\t{}\t{}\t{}\t{}\t{others}\t{why}\t{}",
            if *at < old { "có sẵn" } else { "mới" },
            r.code,
            r.name,
            tier(r),
            ty.as_str().unwrap(),
            r.level,
            r.atk,
            r.def,
            r.theme,
            if m["moving"] == true { "GIF" } else { "tĩnh" },
            if m["person"] == true { "người thật" } else { "" },
            card_text(r, &rows).replace('\n', " / ")
        );
    }
    if !bad.is_empty() {
        eprintln!("HỎNG {}:\n{}", bad.len(), bad.join("\n"));
        process::exit(1)
    }
    eprintln!("đạt: {} lá mới, {} meme đã có lá trong kho", rows.len() - old, out.len() + old - rows.len());
}
