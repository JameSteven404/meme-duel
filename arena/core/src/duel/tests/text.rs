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
        let one = words::effect_text(rows, at as Print, k);
        assert!(one.contains("1 lần mỗi lượt"), "{one}");
        assert!(!one.contains("hiệu ứng trên"), "{one}");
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
