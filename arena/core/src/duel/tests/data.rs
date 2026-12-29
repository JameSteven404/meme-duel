use crate::duel::*;

const FIXTURES: &str = include_str!("fixtures.jsonl");
const SKILLS: &str = include_str!("skills.jsonl");
const EXAMPLES: &str = include_str!("examples.jsonl");

/// Đọc rồi ghi lại phải giữ đủ từng trường, nếu không một trường gõ sai sẽ mất lặng lẽ.
#[test]
fn every_row_loads_and_writes_back() {
    for (what, text, count) in [
        ("lá thử", FIXTURES, 95),
        ("skill và route cũ", SKILLS, 113),
        ("mẫu", EXAMPLES, 13),
    ] {
        let rows = read(text).unwrap_or_else(|bad| panic!("{what}:\n{}", bad.join("\n")));
        assert_eq!(rows.len(), count, "{what}");
        for (row, line) in rows.iter().zip(text.lines()) {
            let old: serde_json::Value = serde_json::from_str(line).unwrap();
            let new = serde_json::to_value(row).unwrap();
            for (key, value) in old.as_object().unwrap() {
                assert_eq!(new.get(key), Some(value), "{}: {key}", row.code);
            }
        }
    }
}

fn row(code: &str, rest: &str) -> String {
    format!(r#"{{"code":"{code}","name":"{code}","theme":"T",{rest}}}"#)
}
fn monster(fx: &str) -> String {
    row(
        "A",
        &format!(r#""type":"effect","level":4,"atk":1000,"def":1000,"fx":[{fx}]"#),
    )
}
fn spell(ty: &str, fx: &str) -> String {
    row("A", &format!(r#""type":"{ty}","fx":[{fx}]"#))
}

#[test]
fn every_rule_refuses_its_bad_row() {
    let plain = |code: &str| row(code, r#""type":"normal","level":4,"atk":1000,"def":1000"#);
    let act = |rest: &str| spell("spell", &format!(r#"{{"kind":"activate",{rest}}}"#));
    let cases = [
        // Hình dạng
        (
            act(r#""do":[{"drwa":1}]"#),
            "dòng 1: unknown variant `drwa`",
        ),
        (
            act(r#""do":[{"draw":1}],"limits":1"#),
            "dòng 1: unknown field `limits`",
        ),
        // Tên, mã, hệ
        ([plain("A"), plain("A")].join("\n"), "A: trùng mã"),
        (
            [
                plain("A"),
                plain("B").replace(r#""name":"B""#, r#""name":"a""#),
            ]
            .join("\n"),
            "B: trùng tên",
        ),
        (
            act(r#""do":[{"destroy":{"all":{"card":"KHONG"}}}]"#),
            "A: mã lạ KHONG",
        ),
        (
            act(r#""do":[{"destroy":{"all":{"theme":"Lạ"}}}]"#),
            "A: hệ lạ Lạ",
        ),
        (
            [act(r#""do":[{"token":{"n":1,"card":"B"}}]"#), plain("B")].join("\n"),
            "A: B không phải token",
        ),
        // Loại lá
        (
            row("A", r#""type":"normal","atk":1000"#),
            "A: quái phải có cấp",
        ),
        (
            act(r#""do":[{"draw":1}]"#).replace(r#""type""#, r#""atk":100,"type""#),
            "A: phép và bẫy không có cấp, công, thủ",
        ),
        (
            row("A", r#""type":"fusion","level":6"#),
            "A: quái Extra Deck phải có `needs`",
        ),
        (
            row(
                "A",
                r#""type":"normal","level":4,"needs":[{"n":[1,1],"of":{}}]"#,
            ),
            "A: quái Extra Deck phải có `needs`",
        ),
        (
            row(
                "A",
                r#""type":"xyz","level":4,"needs":[{"n":[3,2],"of":{}}]"#,
            ),
            "A: số nguyên liệu sai",
        ),
        (
            row("A", r#""type":"xyz","level":4,"needs":[{"n":[2,2],"of":{}}]"#),
            "A: nguyên liệu Xyz phải ghi `level`",
        ),
        (
            row(
                "A",
                r#""type":"link","level":2,"arrows":["top"],"needs":[{"n":[2,2],"of":{}}]"#,
            ),
            "A: số mũi tên phải bằng Link Rating",
        ),
        (
            row(
                "A",
                r#""type":"link","level":1,"arrows":["up"],"needs":[{"n":[1,1],"of":{}}]"#,
            ),
            "A: mũi tên lạ up",
        ),
        (
            row(
                "A",
                r#""type":"normal","level":4,"fx":[{"kind":"static","do":[{"give":{"to":"this","give":["pierce"]}}]}]"#,
            ),
            "A: quái thường và token không có hiệu ứng",
        ),
        (
            spell(
                "continuous",
                r#"{"kind":"static","do":[{"give":{"to":{"all":{}},"give":[{"atk":100}]}}]}"#,
            ),
            "A: phép và bẫy cần một khối `activate`",
        ),
        (
            monster(
                &[r#"{"kind":"static","do":[{"give":{"to":"this","give":["pierce"]}}]}"#; 9]
                    .join(","),
            ),
            "A: quá 8 hiệu ứng",
        ),
        // Loại hiệu ứng
        (
            monster(r#"{"kind":"activate","do":[{"draw":1}]}"#),
            "hiệu ứng 1: quái không dùng `activate`",
        ),
        (
            spell(
                "spell",
                r#"{"kind":"activate","do":[]},{"kind":"flip","do":[{"draw":1}]}"#,
            ),
            "hiệu ứng 2: chỉ quái có `flip`",
        ),
        (
            monster(r#"{"kind":"trigger","do":[{"draw":1}]}"#),
            "hiệu ứng 1: `trigger` cần `on`",
        ),
        (
            monster(
                r#"{"kind":"ignition","on":{"flipped":{"this":true}},"do":[{"draw":1}],"limit":{"copy":1}}"#,
            ),
            "hiệu ứng 1: loại này không có `on`",
        ),
        (
            monster(r#"{"kind":"trigger","on":{"activated":{}},"do":[{"draw":1}]}"#),
            "hiệu ứng 1: chỉ hiệu ứng nhanh và bẫy đáp được việc còn treo",
        ),
        (
            act(r#""on":{"summoned":{"of":{}}},"do":[{"draw":1}]"#),
            "hiệu ứng 1: lá này quá chậm để đáp trả",
        ),
        (
            monster(
                r#"{"kind":"quick","on":{"phase":["end","mine"]},"do":[{"draw":1}],"limit":{"copy":1}}"#,
            ),
            "hiệu ứng 1: `phase` chỉ đi với `trigger`",
        ),
        (
            monster(
                r#"{"kind":"trigger","on":{"flipped":{"this":true}},"must":true,"when":true,"do":[{"draw":1}]}"#,
            ),
            "hiệu ứng 1: hiệu ứng bắt buộc không lỡ thời điểm",
        ),
        (
            monster(r#"{"kind":"ignition","must":true,"do":[{"draw":1}],"limit":{"copy":1}}"#),
            "hiệu ứng 1: `must` chỉ đi với `trigger` và `flip`",
        ),
        (
            monster(
                r#"{"kind":"static","limit":{"copy":1},"do":[{"give":{"to":"this","give":["pierce"]}}]}"#,
            ),
            "hiệu ứng 1: hiệu ứng duy trì không có phí, mục tiêu hay giới hạn",
        ),
        (
            monster(r#"{"kind":"static","do":[{"draw":1}]}"#),
            "hiệu ứng 1: hiệu ứng duy trì chỉ gồm `give`, `lock` hoặc `win`",
        ),
        (
            monster(
                r#"{"kind":"static","from":["hand"],"do":[{"give":{"to":"this","give":["pierce"]}}]}"#,
            ),
            "hiệu ứng 1: hiệu ứng duy trì ở tay chỉ được chứa `win`",
        ),
        (
            spell("equip", r#"{"kind":"activate","do":[]}"#),
            "hiệu ứng 1: trang bị phải chọn mục tiêu",
        ),
        // Các bước
        (
            act(r#""do":[{"draw":1},{"gain":100}]"#),
            "hiệu ứng 1: giữa hai bước cần đúng một từ nối",
        ),
        (
            act(r#""do":[{"if":{"test":["lp_behind"],"run":[{"draw":1},"then"]}}]"#),
            "hiệu ứng 1: từ nối đứng lẻ",
        ),
        (
            act(r#""do":[{"destroy":"target"}]"#),
            "hiệu ứng 1: `target` khai và `target` dùng phải đi cùng nhau",
        ),
        (
            act(r#""target":[{"of":{}}],"do":[{"draw":1}]"#),
            "hiệu ứng 1: `target` khai và `target` dùng phải đi cùng nhau",
        ),
        (
            act(r#""target":[{"of":{}},{"of":{}}],"do":[{"destroy":"target"}]"#),
            "hiệu ứng 1: `second` khai và `second` dùng phải đi cùng nhau",
        ),
        (
            act(
                r#""target":[{"of":{}},{"of":{}},{"of":{}}],"do":[{"destroy":"target"},"also",{"destroy":"second"}]"#,
            ),
            "hiệu ứng 1: tối đa hai nhóm mục tiêu",
        ),
        (
            act(r#""target":[{"of":{}}],"do":[{"give":{"to":"target","give":[{"atk":100}]}}]"#),
            "hiệu ứng 1: thiếu `until`",
        ),
        (
            monster(
                r#"{"kind":"static","do":[{"give":{"to":"this","give":["pierce"],"until":"forever"}}]}"#,
            ),
            "hiệu ứng 1: hiệu ứng duy trì không ghi `until`",
        ),
        (
            act(r#""cost":[{"draw":1}],"do":[{"draw":1}]"#),
            "hiệu ứng 1: bước này không dùng làm phí được",
        ),
        (
            act(r#""cost":[{"send":"target"}],"target":[{"of":{}}],"do":[{"destroy":"target"}]"#),
            "hiệu ứng 1: phí được trả trước khi có mục tiêu",
        ),
        (
            act(r#""do":[{"negate":"activation"}]"#),
            "hiệu ứng 1: không có gì để vô hiệu",
        ),
        (
            act(r#""do":[{"destroy":"answered"}]"#),
            "hiệu ứng 1: không có gì để đáp",
        ),
        (
            act(r#""do":[{"destroy":"host"}]"#),
            "hiệu ứng 1: chỉ trang bị có `host`",
        ),
        (
            act(r#""do":[{"discard":{"pick":{"of":{"side":"theirs","at":["hand"]}}}}]"#),
            "hiệu ứng 1: không được chọn lá kín của đối thủ",
        ),
        // Giới hạn
        (
            monster(r#"{"kind":"ignition","do":[{"draw":1}],"limit":{"copy":2}}"#),
            "hiệu ứng 1: giới hạn này chỉ nhận 1",
        ),
        (
            monster(r#"{"kind":"ignition","do":[{"draw":1}],"limit":{"use":0}}"#),
            "hiệu ứng 1: giới hạn này chỉ nhận 1",
        ),
        (
            monster(r#"{"kind":"ignition","do":[{"draw":1}],"limit":{"use":1},"share":0}"#),
            "hiệu ứng 1: `share` phải trỏ về hiệu ứng trước",
        ),
        (
            monster(r#"{"kind":"ignition","do":[{"gain":100}]}"#),
            "hiệu ứng 1: dùng được vô tận",
        ),
        (
            monster(
                r#"{"kind":"quick","cost":[{"reveal":"this"}],"from":["hand"],"do":[{"gain":100}]}"#,
            ),
            "hiệu ứng 1: dùng được vô tận",
        ),
        // Trùng hiệu ứng
        (
            [
                act(r#""do":[{"draw":1}]"#),
                act(r#""do":[{"draw":1}]"#).replace(r#""A""#, r#""B""#),
            ]
            .join("\n"),
            "B: trùng hiệu ứng với A",
        ),
            // Lời in
        (
            monster(&(0..5).map(|i| format!(r#"{{"kind":"ignition","from":["grave"],"cost":[{{"banish":{{"pick":{{"n":{},"of":{{"side":"mine","at":["grave"],"class":"monster","other":true}}}}}}}}],"target":[{{"of":{{"side":"theirs","face":"up"}}}}],"do":[{{"destroy":"target"}}]}}"#, i + 1)).collect::<Vec<_>>().join(",")),
            "A: lời in dài",
        ),
    ];
    let mut wrong = vec![];
    for (text, want) in &cases {
        match read(text) {
            Ok(_) => wrong.push(format!("lọt: {want}\n    {text}")),
            Err(bad) if !bad.iter().any(|b| b.contains(want)) => {
                wrong.push(format!("cần \"{want}\", được {bad:?}"))
            }
            Err(_) => {}
        }
    }
    assert!(
        wrong.is_empty(),
        "{} trên {}:\n{}",
        wrong.len(),
        cases.len(),
        wrong.join("\n")
    );
}

/// Dòng đọc được mà lõi chưa chơi đúng, hoặc lời in chưa nói đúng, thì không được vào kho.
#[test]
fn unbuilt_rules_are_refused() {
    let act = |rest: &str| spell("spell", &format!(r#"{{"kind":"activate",{rest}}}"#));
    let ignite = |rest: &str| {
        monster(&format!(
            r#"{{"kind":"ignition","limit":{{"copy":1}},{rest}}}"#
        ))
    };
    let on = |on: &str, rest: &str| monster(&format!(r#"{{"kind":"trigger","on":{on},{rest}}}"#));
    let own = |rest: &str| {
        row(
            "A",
            &format!(r#""type":"effect","level":4,"own_way":{rest}"#),
        )
    };
    let hurt = r#""do":[{"damage":100}]"#;
    let cases = [
        (
            act(
                r#""do":[{"reveal":{"all":{"side":"mine","at":["hand"]}}},"then",{"discard":{"pick":{"of":{"side":"theirs","at":["hand"]}}}}]"#,
            ),
            "không được chọn lá kín",
        ),
        (
            act(r#""do":[{"damage":{"atk_of":{"pick":{"of":{}}}}}]"#),
            "con số tính từ một lá phải chọn",
        ),
        (
            ignite(
                r#""cost":[{"counter":{"on":{"pick":{"of":{}}},"name":"x","n":-1}}],"do":[{"draw":1}]"#,
            ),
            "gỡ dấu trên một lá phải chọn",
        ),
        (
            ignite(r#""cost":[{"pay":-1000}],"do":[{"draw":1}]"#),
            "`pay` quá nhỏ",
        ),
        (
            act(r#""do":[{"destroy":{"pick":{"n":0,"of":{}}}}]"#),
            "`n` quá nhỏ",
        ),
        (act(r#""do":[{"more_summon":0}]"#), "`more_summon` quá nhỏ"),
        (
            monster(r#"{"kind":"static","do":[{"give":{"to":"this","give":[{"attacks":1}]}}]}"#),
            "`attacks` quá nhỏ",
        ),
        (
            act(r#""target":[{"of":{"atk":[2000,0]}}],"do":[{"destroy":"target"}]"#),
            "khoảng `atk` ngược",
        ),
        (
            act(r#""target":[{"of":{},"random":true}],"do":[{"destroy":"target"}]"#),
            "mục tiêu ngẫu nhiên",
        ),
        (
            on(
                r#"{"attack_declared":{"of":{"side":"theirs"}}}"#,
                r#""do":[{"destroy":{"pick":{"of":{"cause":true}}}}]"#,
            ),
            "chỉ dùng được ở mục tiêu",
        ),
        (ignite(r#""do":[{"destroy":"cause"}]"#), "`cause` cần `on`"),
        (
            on(
                r#"{"summoned":{"this":true}}"#,
                r#""do":[{"destroy":"partner"}]"#,
            ),
            "`partner` cần `on`",
        ),
        (act(r#""do":[{"destroy":"it"}]"#), "`it` cần một bước trước"),
        (
            act(r#""do":[{"mill":1},"then",{"draw":1},"then",{"discard":"it"}]"#),
            "`it` cần một bước trước",
        ),
        (
            act(
                r#""do":[{"coin":{"heads":[{"mill":1}],"tails":[{"draw":1}]}},"then",{"banish":"it"}]"#,
            ),
            "`it` cần một bước trước",
        ),
        (
            act(
                r#""do":[{"summon":{"what":{"pick":{"of":{"side":"mine","at":["hand"]}}},"pose":"down"}}]"#,
            ),
            "gọi đặc biệt ở thế úp",
        ),
        (
            act(r#""do":[{"fuse":{"of":{},"with":{"at":["hand","monster"]}}}]"#),
            "nguyên liệu phải ghi `side`",
        ),
        (
            act(
                r#""do":[{"lock":{"who":"theirs","no":{"activate":{"class":"monster"}},"until":"turn_end"}}]"#,
            ),
            "cấm kích hoạt phải ghi `at`",
        ),
        (
            monster(
                r#"{"kind":"static","do":[{"give":{"to":{"pick":{"of":{}}},"give":["pierce"]}}]}"#,
            ),
            "duy trì chỉ ban cho",
        ),
        (
            act(
                r#""do":[{"choose":[[{"draw":1}],[{"gain":100}]]},"then",{"choose":[[{"damage":100}],[{"mill":1}]]}]"#,
            ),
            "hai lần chọn một",
        ),
        (
            ignite(r#""do":[{"give":{"to":"this","give":[{"atk":1000}],"until":"damage_end"}}]"#),
            "`damage_end` chỉ dùng",
        ),
        (
            monster(r#"{"kind":"ignition","from":["deck"],"limit":{"use":1},"do":[{"draw":1}]}"#),
            "dùng từ bộ bài",
        ),
        (
            monster(
                r#"{"kind":"static","from":["grave"],"do":[{"give":{"to":{"all":{"side":"mine"}},"give":[{"atk":500}]}}]}"#,
            ),
            "duy trì ngoài sân",
        ),
        (
            monster(
                r#"{"kind":"trigger","from":["hand"],"must":true,"on":{"summoned":{}},"do":[{"damage":100}]}"#,
            ),
            "bắt buộc trên tay",
        ),
        (
            monster(
                r#"{"kind":"trigger","must":true,"on":{"left":{"this":true}},"do":[{"damage":100}]}"#,
            ),
            "bắt buộc nghe chính nó rời sân",
        ),
        (
            monster(r#"{"kind":"flip","from":["hand"],"do":[{"draw":1}]}"#),
            "`flip` không có `from`",
        ),
        (
            on(r#"{"left":{"this":true,"from":["monster"]}}"#, hurt),
            "chưa xây: `from`",
        ),
        (
            on(r#"{"attack_declared":{"by":"theirs"}}"#, hurt),
            "chưa xây: `by`",
        ),
        (
            on(r#"{"summoned":{"why":["effect"]}}"#, hurt),
            "chưa xây: `why`",
        ),
        (
            on(r#"{"flipped":{"how":["flip"]}}"#, hurt),
            "chưa xây: `how`",
        ),
        (
            spell(
                "continuous",
                r#"{"kind":"activate","do":[],"limit":{"activate":1}}"#,
            ),
            "chưa in được giới hạn",
        ),
        (
            own(r#"{"cost":[{"tribute":{"pick":{"of":{"side":"mine"}}}}]}"#),
            "bằng quái trên sân",
        ),
        (
            spell(
                "spell",
                r#"{"kind":"activate","target":[{"of":{}}],"do":[{"give":{"to":"target","give":[{"attacks":2}],"until":"turn_end"}}]}"#,
            ),
            "đánh nhiều lần",
        ),
        (
            monster(
                r#"{"kind":"ignition","do":[{"attach":{"pick":{"of":{"side":"mine","at":["deck"]}}}}],"limit":{"copy":1}}"#,
            ),
            "từ bộ bài",
        ),
        (
            spell(
                "spell",
                r#"{"kind":"activate","do":[{"damage":500},"also",{"damage":{"n":500,"who":"mine"}}]}"#,
            ),
            "cùng lúc",
        ),
        (
            spell(
                "spell",
                r#"{"kind":"activate","do":[{"draw":2},"and",{"gain":100}]}"#,
            ),
            "nối bằng `and`",
        ),
        (
            spell("spell", r#"{"kind":"activate","do":[{"gain":123}]}"#)
                .replace(r#""type""#, r#""own_way":{},"type""#),
            "chỉ dành cho quái Main Deck",
        ),
        (
            monster(
                r#"{"kind":"ignition","do":[{"draw":1}],"limit":{"use":1}},{"kind":"ignition","do":[{"gain":100}],"limit":{"copy":1},"share":0}"#,
            ),
            "nhóm `share`",
        ),
        (
            monster(
                r#"{"kind":"ignition","do":[{"draw":1}],"limit":{"use":2}},{"kind":"ignition","do":[{"gain":100}],"limit":{"use":2},"share":0}"#,
            ),
            "nhóm `share`",
        ),
        (
            spell(
                "spell",
                r#"{"kind":"activate","do":[{"draw":1}],"limit":{"activate":1}},{"kind":"activate","do":[{"gain":500}],"limit":{"activate":1}}"#,
            ),
            "hai khối kích hoạt",
        ),
        // Dạng dữ liệu chưa lá nào dùng, lõi sẽ chơi sai nếu nhận (28/12/2026)
        (own(r#"{"cost":[{"pay":-1000}]}"#), "`pay` quá nhỏ"),
        (
            own(r#"{"cost":[{"discard":{"pick":{"of":{"side":"mine","at":["hand"]}}}}]}"#),
            "phải ghi `other`",
        ),
        (
            own(
                r#"{"cost":[{"banish":{"pick":{"of":{"side":"mine","at":["grave"]}}}},{"banish":{"pick":{"of":{"side":"mine","at":["grave"],"class":"monster"}}}}]}"#,
            ),
            "hai khoản phí cùng phải chọn lá",
        ),
        (
            ignite(
                r#""cost":[{"discard":{"pick":{"of":{"side":"mine","at":["hand"],"class":"monster"}}}},{"discard":{"pick":{"of":{"side":"mine","at":["hand"]}}}}],"do":[{"gain":500}]"#,
            ),
            "hai khoản phí cùng phải chọn lá",
        ),
        (
            act(
                r#""cost":[{"banish":{"pick":{"n":2,"of":{"side":"mine","at":["grave"]}}}}],"target":[{"of":{"side":"mine","at":["grave"]}}],"do":[{"to_hand":"target"}]"#,
            ),
            "từ hai lá trở lên đi cùng mục tiêu",
        ),
        (
            ignite(
                r#""cost":[{"counter":{"on":"this","name":"x","n":-1}},{"counter":{"on":"this","name":"x","n":-1}}],"do":[{"gain":500}]"#,
            ),
            "hai lần gỡ dấu",
        ),
        (
            spell(
                "trap",
                r#"{"kind":"activate","on":{"summoning":{"by":"theirs"}},"do":[{"draw":1}]}"#,
            ),
            "phải vô hiệu lượt gọi",
        ),
        (
            act(r#""do":[{"damage":{"n":1000,"who":"mine"}},"if_so",{"damage":1000}]"#),
            "cùng lúc",
        ),
        (
            act(
                r#""do":[{"if":{"test":["lp_behind"],"run":[{"damage":{"n":1000,"who":"mine"}},"also",{"damage":1000}]}}]"#,
            ),
            "cùng lúc",
        ),
        (
            act(r#""target":[{"of":{}}],"do":[{"destroy":"target"},"and",{"gain":1000}]"#),
            "phá nối với việc khác",
        ),
        (
            row(
                "A",
                r#""type":"xyz","level":4,"needs":[{"n":[1,1],"of":{"level":[4,4]}}]"#,
            ),
            "từ hai nguyên liệu",
        ),
        (
            act(
                r#""do":[{"reveal":{"all":{"side":"theirs","at":["hand"]}}},"then",{"banish":{"pick":{"of":{"side":"theirs","at":["deck"]}}}}]"#,
            ),
            "không được chọn lá kín",
        ),
        (
            spell(
                "rite",
                r#"{"kind":"activate","do":[{"rite_summon":{"of":{"at":["hand"]},"with":{"side":"mine","at":["hand","monster"]}}}]}"#,
            ),
            "quái Nghi lễ phải ghi `side`",
        ),
        (
            monster(
                r#"{"kind":"static","do":[{"lock":{"who":"mine","no":{"special_summon":{"pose":"defense"}}}}]}"#,
            ),
            "cấm gọi đặc biệt theo thế",
        ),
        (
            monster(
                r#"{"kind":"static","do":[{"give":{"to":{"all":{"side":"mine","atk":[1500,99999]}},"give":["pierce"]}}]}"#,
            ),
            "lọc theo công hay cấp",
        ),
    ];
    for (text, want) in &cases {
        let bad = read(text).expect_err(&format!("lọt: {want}\n    {text}"));
        assert!(
            bad.iter().any(|b| b.contains(want)),
            "cần \"{want}\", được {bad:?}"
        );
    }
}

/// Những dòng nhìn giống dòng sai nhưng hợp lệ: bộ kiểm không được quá tay.
#[test]
fn near_misses_are_accepted() {
    for text in [
        monster(r#"{"kind":"ignition","free":true,"do":[{"gain":100}]}"#),
        monster(r#"{"kind":"ignition","cost":[{"pay":100}],"do":[{"draw":1}]}"#),
        monster(r#"{"kind":"ignition","do":[{"draw":1}],"limit":{"use":2}}"#),
        spell(
            "spell",
            r#"{"kind":"activate","do":[{"discard":{"pick":{"random":true,"of":{"side":"theirs","at":["hand"]}}}}]}"#,
        ),
        spell(
            "spell",
            r#"{"kind":"activate","do":[{"discard":{"pick":{"by":"theirs","of":{"side":"theirs","at":["hand"]}}}}]}"#,
        ),
        spell(
            "spell",
            r#"{"kind":"activate","do":[{"reveal":{"all":{"side":"theirs","at":["hand"]}}},"then",{"discard":{"pick":{"of":{"side":"theirs","at":["hand"]}}}}]}"#,
        ),
        spell(
            "spell",
            r#"{"kind":"activate","target":[{"of":{}}],"do":[{"if":{"test":["lp_behind"],"run":[{"destroy":"target"}]}}]}"#,
        ),
    ] {
        assert_eq!(read(&text).err(), None, "{text}");
    }
}

#[test]
fn t001_deck_sizes() {
    let rows = (0..90).map(|i| row(&format!("M{i}"), r#""type":"normal","level":4"#));
    let extra = (0..16).map(|i| {
        row(
            &format!("X{i}"),
            r#""type":"xyz","level":4,"needs":[{"n":[2,2],"of":{"level":[4,4]}}]"#,
        )
    });
    let rows = read(&rows.chain(extra).collect::<Vec<_>>().join("\n")).unwrap();
    let (main, side): (Vec<_>, Vec<_>) = rows.iter().partition(|r| !r.ty.extra());
    for (n, x, ok) in [
        (39, 0, false),
        (40, 0, true),
        (60, 0, true),
        (61, 0, false),
        (40, 15, true),
        (40, 16, false),
    ] {
        assert_eq!(legal_deck(&main[..n], &side[..x]).is_ok(), ok, "{n} + {x}");
    }
    assert!(
        legal_deck(&[&main[..39], &side[..1]].concat(), &[]).is_err(),
        "quái Extra Deck nằm trong Main Deck"
    );
    assert!(
        legal_deck(&main[..40], &main[40..41]).is_err(),
        "lá Main Deck nằm trong Extra Deck"
    );
}

#[test]
fn t002_three_copies_by_name_across_both_decks() {
    let rows = read(FIXTURES).unwrap();
    let get = |code: &str| rows.iter().find(|r| r.code == code).unwrap();
    let other: Vec<Row> = (0..40)
        .map(|i| Row {
            name: format!("Lá {i}"),
            code: format!("L{i}"),
            ..get("V3").clone()
        })
        .collect();
    let mut main: Vec<&Row> = other[..37].iter().collect();
    main.extend([get("V4"); 3]);
    assert_eq!(legal_deck(&main, &[]), Ok(()));
    let twin = Row {
        code: "V4X".into(),
        ..get("V4").clone()
    };
    let four = [&main[..], &[&twin]].concat();
    assert_eq!(
        legal_deck(&four, &[]),
        Err("Bộ bài có 4 lá \"V4\", tối đa 3.".into())
    );
    let above = Row {
        name: "V4".into(),
        ..get("XYZ4").clone()
    };
    assert!(
        legal_deck(&main, &[&above]).is_err(),
        "đếm chung Main Deck và Extra Deck"
    );
    assert!(
        legal_deck(&[&main[..], &[get("TOKEN")]].concat(), &[]).is_err(),
        "token không nằm trong bộ bài"
    );
}
