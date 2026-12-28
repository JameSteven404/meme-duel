use crate::duel::{text as words, *};

fn print(data: &str) -> Vec<String> {
    let rows = read(data).unwrap();
    rows.iter()
        .map(|r| format!("{}\t{}", r.code, card_text(r, &rows).replace('\n', " / ")))
        .collect()
}

#[test]
fn examples_read_as_agreed() {
    let want: Vec<&str> = include_str!("examples.vi.txt").lines().collect();
    assert_eq!(print(include_str!("examples.jsonl")), want);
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
/// Tên lá có sẵn nháy kép thì không bọc thêm lớp nữa. Mảnh gửi đi vẫn là tên thô, vì giao diện tra bản dịch theo tên.
#[test]
fn a_name_with_quotes_is_not_quoted_twice() {
    let rows = &pool().rules.rows;
    let say = |code: &str| words::card_say(rows.iter().find(|r| r.code == code).unwrap(), rows);
    for (code, raw, shown) in [
        ("DO1", r#"="Doraemon Ơi!""#, r#"trừ "Doraemon Ơi!"."#),
        ("CW8", r#"=Kurimanju "Puhaa!""#, r#""Kurimanju 'Puhaa!'""#),
    ] {
        let say = say(code);
        assert!(say.text().contains(shown), "{}", say.text());
        assert!(say.words().lines().any(|l| l == raw), "{}", say.words());
    }
    for r in rows {
        let text = card_text(r, rows);
        assert!(!text.contains("\"\""), "{}: {text}", r.code);
    }
    // Chỉ xét nháy của chính mẫu câu: mảnh đứng sát một tên lá giữ nguyên nháy của nó.
    let name = |n: &str| phrase::say(phrase::K::name, [phrase::raw(n)]);
    let two = phrase::say(phrase::K::on_field, [name("A"), name("B")]);
    assert_eq!(two.text(), r#""A""B""#);
}
/// Quái Nghi lễ không có nút gọi thường, nên lời phải nói vậy và nói phép nào đưa nó ra sân.
#[test]
fn a_ritual_monster_names_its_spell() {
    let rows = &pool().rules.rows;
    for r in rows.iter().filter(|r| r.ty == Type::Ritual) {
        let spell = match r.theme.as_str() {
            "Pokémon" => "Tiến Hoá",
            "Toang" => "Lễ cúng deadline",
            theme => panic!("{}: hệ {theme} chưa có phép Nghi lễ", r.code),
        };
        let way =
            format!("Không gọi thường hay úp được. Lần đầu phải gọi Nghi lễ bằng \"{spell}\".");
        let text = card_text(r, rows);
        assert!(text.starts_with(&way), "{}: {text}", r.code);
    }
}
/// Hai dòng duy trì tăng cùng một mức cho cùng một nhóm thì cộng dồn, nên dòng sau nói "được thêm".
#[test]
fn a_repeated_gain_reads_as_more() {
    let rows = &pool().rules.rows;
    let text = |code: &str| card_text(rows.iter().find(|r| r.code == code).unwrap(), rows);
    assert_eq!(
        text("BR-24"),
        "Nếu bạn có quái Brainrot ngửa khác, lá này được +500 công và được +500 thủ. \
         Nếu bạn có quái Brainrot ngửa khác, trừ \"Glorbo Fruttodrillo\", \
         lá này được thêm +500 công và được thêm +500 thủ."
    );
    // Hai dòng cho hai nhóm khác nhau thì giữ nguyên.
    assert!(!text("MM-E1").contains("được thêm"), "{}", text("MM-E1"));
}
/// Bẫy và phép nhanh dùng được từ tay: một câu cho cả lá, không chép lại hiệu ứng.
#[test]
fn a_hand_trap_says_so_once() {
    let rows = &pool().rules.rows;
    let text = |code: &str| card_text(rows.iter().find(|r| r.code == code).unwrap(), rows);
    let hand = "ếu bạn không có quái trên sân, bạn có thể kích hoạt lá này từ tay.";
    for (code, deed, times) in [
        ("N14", "Gây 600 sát thương", 2),
        ("Q6", "chặn đòn đánh đó", 1),
    ] {
        let text = text(code);
        assert_eq!(
            text.to_lowercase().matches(&deed.to_lowercase()).count(),
            times,
            "{text}"
        );
        assert!(text.contains(&format!("N{hand}")), "{text}");
    }
    // Phép nhanh vốn đã dùng được từ tay trong lượt của mình.
    let quick = text("PT19");
    assert!(
        quick.contains(&format!("Trong lượt của đối thủ, n{hand}")),
        "{quick}"
    );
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

/// Chưa lá nào cấm cả hai bên một cách tuỳ chọn, nhưng câu vẫn phải đọc được.
#[test]
fn an_optional_ban_reads_for_either_side() {
    let mute = include_str!("skills.jsonl")
        .lines()
        .find(|l| l.contains(r#""code":"Mute""#))
        .unwrap();
    let both = mute.replace(r#""who":"theirs""#, r#""who":"both""#);
    assert!(print(mute)[0].contains("bạn có thể cấm đối thủ kích hoạt lá bẫy"));
    assert!(print(&both)[0].contains("bạn có thể khiến cả hai không được kích hoạt lá bẫy"));
}

/// Từ nối trong một dãy việc, kể cả các dãy nằm bên trong.
fn joins(run: &[Item], want: Join) -> usize {
    let here = run.iter().filter(|i| **i == Item::Join(want)).count();
    let deep = ops(run).flat_map(Op::inner).map(|r| joins(r, want));
    here + deep.sum::<usize>()
}
/// Câu chữ phải nói đúng điều trường dữ liệu bắt lõi làm. Soát theo khoá mẫu câu nên đúng cho cả 11 ngôn ngữ.
#[test]
fn words_agree_with_the_fields() {
    let rows = &pool().rules.rows;
    let mut wrong = vec![];
    let colons = |s: &str| s.lines().filter(|l| *l == "colon 1").count();
    for (at, r) in rows.iter().enumerate() {
        let card = words::card_say(r, rows).words();
        let mut leads = 0;
        for (k, e) in r.fx.iter().enumerate() {
            if e.kind == Kind::Static || e.run.is_empty() {
                continue;
            }
            let said = words::effect_text(rows, at as Print, k).words();
            let n = |key: &str| {
                said.lines()
                    .filter(|l| l.split(' ').next() == Some(key))
                    .count()
            };
            let mut check = |ok: bool, why: &str| {
                if !ok {
                    wrong.push(format!("{why}: {} #{k}", r.code))
                }
            };
            // Dòng "được kích hoạt từ tay" in thành một câu riêng, không chép lại khối.
            let hand = e.kind == Kind::Activate && e.from == [Zone::Hand];
            if !(hand && card.contains("act_hand 1")) {
                leads += colons(&said)
            }
            if r.ty == Type::Equip && e.kind == Kind::Activate {
                continue;
            }
            // Lõi luôn cho bỏ qua, trừ hiệu ứng `must`. Lá phép, bẫy tự kích hoạt thì không cần nói.
            let may = usize::from(e.kind != Kind::Activate && !e.must);
            check(n("may") == may, "có thể hay bắt buộc");
            let every_phase = matches!(e.on, Some(On::Phase(..)));
            for (key, on) in [
                (
                    "per_turn",
                    matches!(e.limit, Some(Limit::Copy(_))) || e.limit.is_none() && every_phase,
                ),
                ("per_face", matches!(e.limit, Some(Limit::FaceUp(_)))),
                ("use_turn", matches!(e.limit, Some(Limit::Use(_)))),
                ("activate_turn", matches!(e.limit, Some(Limit::Activate(_)))),
                ("use_duel", matches!(e.limit, Some(Limit::Duel(_)))),
                ("no_reply", e.no_reply),
                ("in_damage", e.damage_step == Some(true)),
                ("not_in_damage", e.damage_step == Some(false)),
                ("choose", !e.target.is_empty()),
                // Giá và mục tiêu đứng trước dấu chấm phẩy duy nhất, việc làm đứng sau.
                ("step", !e.cost.is_empty() || !e.target.is_empty()),
            ] {
                check(n(key) == usize::from(on), key);
            }
            let aimed = usize::from(!e.cost.is_empty() && !e.target.is_empty());
            for (key, count) in [
                ("then", joins(&e.run, Join::Then) + aimed),
                ("if_so", joins(&e.run, Join::IfSo)),
                ("also", joins(&e.run, Join::Also)),
            ] {
                check(n(key) == count, key);
            }
            // Hai nhóm mục tiêu thì "mục tiêu đó" không biết là nhóm nào.
            check(e.target.len() < 2 || n("target_it") == 0, "hai mục tiêu");
            // Lá của bộ phụ không lên tay được, nó về bộ phụ.
            let home = ops(&e.run).any(|o| *o == Op::ToHand(Sel::This)) && r.ty.extra();
            check(n("to_extra") == usize::from(home), "về bộ phụ");
        }
        // Dấu hai chấm chỉ dành cho hiệu ứng phải kích hoạt, không cho hiệu ứng ban sẵn hay cách tự gọi mình.
        if colons(&card) != leads {
            wrong.push(format!("không kích hoạt mà có dấu hai chấm: {}", r.code))
        }
    }
    assert!(
        wrong.is_empty(),
        "{} chỗ\n{}",
        wrong.len(),
        wrong.join("\n")
    );
    // Nguyên liệu đã xếp dưới quái Xyz thì không phát hiệu ứng (SUM-52).
    let material = PHRASES.iter().find(|p| p.0 == "as_material").unwrap().1;
    assert!(material.contains("trừ gọi Xyz"), "{material}");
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
            if k == "name" {
                return format!("\"{}\"", phrase::bare(&kids[0]));
            }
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
