use crate::duel::*;

fn print(data: &str) -> Vec<String> {
    let rows = read(data).unwrap();
    rows.iter()
        .map(|r| format!("{}\t{}", r.code, card_text(r, &rows)))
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
