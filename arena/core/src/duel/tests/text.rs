use crate::duel::{text as words, *};

fn print(data: &str) -> Vec<String> {
    let rows = read(data).unwrap();
    rows.iter()
        .map(|r| format!("{}\t{}", r.code, card_text(r, &rows).replace('\n', " / ")))
        .collect()
}

#[test]
fn examples_read_as_agreed() {
    let want = include_str!("examples.vi.txt");
    for (got, want) in print(include_str!("examples.jsonl"))
        .iter()
        .zip(want.lines())
    {
        assert_eq!(got, want);
    }
}

/// Đổi cách viết thì chạy lại với `MEME_BLESS=1`, rồi đọc phần khác nhau trong git.
#[test]
fn printed_text_is_reviewed() {
    let mut got = print(include_str!("fixtures.jsonl"));
    got.extend(print(include_str!("skills.jsonl")));
    let path = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/src/duel/tests/fixtures.vi.txt"
    );
    if std::env::var_os("MEME_BLESS").is_some() {
        std::fs::write(path, got.join("\n") + "\n").unwrap()
    }
    let want = std::fs::read_to_string(path).unwrap_or_default();
    let want: Vec<&str> = want.lines().collect();
    assert_eq!(got, want);
}

/// Hiệu ứng dùng chung lượt: câu nói gom ở hiệu ứng cuối nhóm, không gọi số vì trên lá không đánh số.
#[test]
fn a_shared_limit_is_told_once_for_the_group() {
    let rows = &pool().rules.rows;
    let text = |code: &str| card_text(rows.iter().find(|r| r.code == code).unwrap(), rows);
    let three = "Mỗi lượt chỉ dùng 1 trong 3 hiệu ứng trên.";
    assert_eq!(text("AE-20").matches(three).count(), 1);
    let named = "Mỗi lượt chỉ dùng 1 trong 2 hiệu ứng trên của \"Job Application Jumpscare\".";
    assert!(text("RL29").contains(named), "{}", text("RL29"));
    assert!(!text("RL29").contains("Chỉ dùng hiệu ứng này"));
    // Nút kích hoạt chỉ hiện một hiệu ứng: mỗi nút tự nói giới hạn của mình.
    let at = rows.iter().position(|r| r.code == "RL29").unwrap();
    for k in 0..2 {
        let one = words::effect_text(rows, at as Print, k).text();
        assert!(one.contains("1 lần mỗi lượt"), "{one}");
        assert!(!one.contains("hiệu ứng trên"), "{one}");
    }
}
/// Khách của phòng mạng dựng lại được mọi câu của kho, và không nhận câu người gửi tự viết.
#[test]
fn words_from_another_machine_say_only_what_this_core_says() {
    let rows = &pool().rules.rows;
    for (at, r) in rows.iter().enumerate() {
        let at = at as Print;
        let mut all = vec![words::card_say(r, rows)];
        for (k, e) in r.fx.iter().enumerate() {
            all.push(words::effect_text(rows, at, k));
            for o in ops(&e.run) {
                match o {
                    Op::Choose(v) => {
                        all.extend((0..v.len()).map(|n| words::choice_text(rows, at, k, n)))
                    }
                    Op::Lock { no, .. } => all.push(words::ban_text(rows, at, no)),
                    Op::Give { give, .. } => {
                        for still in [false, true] {
                            all.extend(give.iter().map(|g| words::give_text(rows, at, g, still)))
                        }
                    }
                    _ => {}
                }
            }
        }
        for say in all {
            assert_eq!(told(&say.words()), Some(say.text()), "{}", r.code);
        }
    }
    let deep = "^ 1\n".repeat(100_000) + "=1";
    for bad in [
        "=Hãy nạp thẻ để chơi tiếp",
        "nap_the",
        "=1\n=2",
        "+ 2\n=1",
        "^ 2\n=1\n=2",
        "name\n=1",
        "+ -1",
        &deep,
    ] {
        assert_eq!(told(bad), None);
    }
}
/// Lời in nói đúng việc lõi làm: lá chắn dùng một lần, và phí của trang bị.
#[test]
fn a_one_use_shield_and_an_equip_price_are_told() {
    let rows = &pool().rules.rows;
    let text = |code: &str| card_text(rows.iter().find(|r| r.code == code).unwrap(), rows);
    assert!(
        text("CW2").contains("thoát lần bị phá kế tiếp"),
        "{}",
        text("CW2")
    );
    assert!(
        text("MX5").contains("Trả 600 LP để kích hoạt lá này."),
        "{}",
        text("MX5")
    );
}
#[test]
fn print_the_sum_only_for_identical_unconditional_attack_bonuses() {
    let rows = &pool().rules.rows;
    let row = |code: &str| rows.iter().find(|r| r.code == code).unwrap();
    let base = row("TL-E3");
    assert_eq!(base.fx.len(), 2);
    assert_eq!(base.fx[0], base.fx[1]);
    let text = card_text(base, rows);
    assert_eq!(text.matches("+600").count(), 1, "{text}");
    assert!(!text.contains("+300"), "{text}");
    for code in ["MM-E1", "CE1-SV-E2", "TB-E2"] {
        let text = card_text(row(code), rows);
        assert_eq!(text.matches("+300").count(), 2, "{code}: {text}");
    }
    // Cùng chữ nhưng đặt lại công hai lần không thành gấp đôi.
    let mut fixed = base.clone();
    for effect in &mut fixed.fx {
        let Item::Op(Op::Give { give, .. }) = &mut effect.run[0] else {
            unreachable!()
        };
        give[0] = Give::AtkIs(Num::N(300));
    }
    let text = card_text(&fixed, rows);
    assert_eq!(text.matches("300").count(), 2, "{text}");
}

/// Nguyên liệu đứng riêng một dòng, như trên lá thật.
#[test]
fn materials_take_their_own_line() {
    let rows = &pool().rules.rows;
    for r in rows.iter().filter(|r| !r.needs.is_empty()) {
        let text = card_text(r, rows);
        let first = text.lines().next().unwrap();
        assert!(first.contains("quái") && !first.contains('.'), "{text}");
    }
}
/// Mặt lá: vai trò suy từ hiệu ứng, chủ đề là tên hệ mà chữ trên các lá khác gọi tới.
#[test]
fn faces_tell_theme_and_role() {
    let rows = &pool().rules.rows;
    let face = |code: &str| printed(rows.iter().find(|r| r.code == code).unwrap(), rows);
    assert_eq!(face("AH-05").theme, "Ai Hỏi");
    assert_eq!(face("PT1").text, "Quái không có hiệu ứng.");
    for (code, role) in [
        ("X1", "Thắng đặc biệt"),
        ("DD-E5", "Chủ lực"),
        ("5B9", "Mở đường"),
        ("5B5", "Nối chuỗi"),
        ("AH-02", "Can thiệp"),
        ("AH-13", "Can thiệp"),
        ("5B23", "Hỗ trợ"),
        ("X2", "Thắng đặc biệt"),
        ("PK4", "Hỗ trợ"),
    ] {
        assert_eq!(face(code).role, role, "{code}");
    }
}
/// Dựng câu chỉ từ `words` và bảng mẫu, như giao diện làm với bản dịch.
fn rebuild<'a>(lines: &mut impl Iterator<Item = &'a str>) -> String {
    let head = lines.next().expect("thiếu mảnh");
    if head.is_empty() {
        return String::new();
    }
    if let Some(v) = head.strip_prefix('=') {
        return v.into();
    }
    let (k, n) = head.split_once(' ').unwrap_or((head, "0"));
    let kids: Vec<String> = (0..n.parse().unwrap()).map(|_| rebuild(lines)).collect();
    match k {
        "+" => kids.concat(),
        "^" => {
            let up = |s: &str| {
                let mut c = s.chars();
                c.next().map_or(String::new(), |f| {
                    f.to_uppercase().collect::<String>() + c.as_str()
                })
            };
            match kids[0].strip_prefix('(').and_then(|s| s.split_once(") ")) {
                Some((mark, rest)) => format!("({}) {}", up(mark), up(rest)),
                None => up(&kids[0]),
            }
        }
        k => {
            let (_, vi) = PHRASES.iter().find(|p| p.0 == k).expect(k);
            assert_eq!(slots(vi), kids.len(), "{k}");
            // Thay từng chỗ từ trái sang, để tên lá có dấu ngoặc nhọn không bị thay lần nữa.
            let mut out = String::new();
            for (i, part) in vi.split('{').enumerate() {
                match part.split_once('}') {
                    Some((n, rest)) if i > 0 => {
                        out += &kids[n.parse::<usize>().unwrap()];
                        out += rest
                    }
                    _ => out += part,
                }
            }
            out
        }
    }
}
#[test]
fn words_rebuild_the_printed_text() {
    let rows = &pool().rules.rows;
    for r in rows {
        let face = printed(r, rows);
        let mut lines = face.words.split('\n');
        assert_eq!(rebuild(&mut lines), face.text, "{}", r.code);
        assert_eq!(lines.next(), None, "{}: thừa mảnh", r.code);
    }
    let mut keys: Vec<_> = PHRASES.iter().map(|p| p.0).collect();
    keys.sort_unstable();
    keys.dedup();
    assert_eq!(keys.len(), PHRASES.len());
    // Số chỗ đếm được phải là mọi chỗ có trong mẫu, không nhảy số.
    for (k, vi) in PHRASES {
        assert_eq!(vi.matches('{').count(), slots(vi), "{k}");
    }
}
