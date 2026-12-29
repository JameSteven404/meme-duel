//! Học viện: mọi bài mở được, đi hết theo đúng gợi ý, và chỉ nhận đúng nước của bài.
use super::super::*;

/// Đi hết một bài theo gợi ý, trả về số lần từng bước được hỏi ở ghế của người chơi.
fn walk(n: usize) -> Result<(Lesson, Vec<usize>), String> {
    let mut l = Lesson::open(n, 0)?;
    let steps = lessons()[n].turns.len();
    let mut asked = vec![0; steps];
    for _ in 0..400 {
        if l.step() == steps {
            return Ok((l, asked));
        }
        let stuck = || format!("bài {} kẹt: {}", n + 1, l.stuck());
        let (pick, auto) = l.next().ok_or_else(stuck)?;
        if !auto && l.game.duel.ask.as_ref().unwrap().seat == 0 {
            asked[l.step()] += 1;
        }
        l.play(pick).unwrap();
    }
    Err(format!("bài {} không có hồi kết", n + 1))
}
#[test]
fn every_lesson_opens_and_reaches_its_end() {
    assert_eq!(lessons().len(), 15);
    let bad: Vec<_> = (0..15).filter_map(|n| walk(n).err()).collect();
    assert!(bad.is_empty(), "{}", bad.join("\n"));
    for n in 0..lessons().len() {
        let (_, asked) = walk(n).unwrap();
        for (k, times) in asked.iter().enumerate() {
            assert!(
                *times > 0,
                "bài {} bước {}: người chơi không được làm gì",
                n + 1,
                k + 1
            );
        }
    }
}
#[test]
fn a_lesson_opens_at_any_step_on_the_same_table() {
    for n in 0..lessons().len() {
        for k in 1..lessons()[n].turns.len() {
            let mut l = Lesson::open(n, 0).unwrap();
            while l.step() < k {
                l.play(l.next().unwrap().0).unwrap();
            }
            let later = Lesson::open(n, k).unwrap();
            assert_eq!(later.step(), k);
            assert_eq!(later.game.duel.moves, l.game.duel.moves);
        }
    }
    assert!(Lesson::open(lessons().len(), 0).is_err());
    assert!(Lesson::open(0, 99).is_err());
}
#[test]
fn another_move_is_refused_and_changes_nothing() {
    let mut l = Lesson::open(0, 0).unwrap();
    let right = l.next().unwrap().0;
    let total = l.game.duel.ask.as_ref().unwrap().opts.len();
    assert!(total > 1);
    for n in (0..total + 1).filter(|n| *n != right) {
        assert!(l.play(n).is_err());
        assert!(l.game.duel.moves.is_empty());
    }
    l.play(right).unwrap();
    assert_eq!(l.game.duel.moves.len(), 1);
}
/// Ô và nguyên liệu thì người học được tự chọn.
#[test]
fn places_and_materials_are_free() {
    let mut chosen = 0;
    for n in 0..lessons().len() {
        let mut l = Lesson::open(n, 0).unwrap();
        while l.step() < lessons()[n].turns.len() {
            let ask = l.game.duel.ask.as_ref().unwrap();
            let named = lessons()[n].key == "link";
            let free =
                matches!(ask.ask, Ask::Material | Ask::Tribute) || ask.ask == Ask::Slot && !named;
            let last = |o: &Opt| matches!(o.act, Act::Card | Act::Slot);
            let other = ask.opts.iter().rposition(last).filter(|_| free);
            chosen += usize::from(other.is_some());
            l.play(other.unwrap_or(l.next().unwrap().0)).unwrap();
        }
    }
    assert!(chosen > 20, "{chosen}");
}
fn at(key: &str) -> usize {
    lessons().iter().position(|l| l.key == key).expect(key)
}
/// LP của đối thủ sau một bước, và những con số lời giải của bước đó phải nói ra.
type Mark = (i32, &'static [&'static str]);
#[test]
fn every_hit_leaves_the_lp_its_words_promise() {
    let marks: [(&str, &[Mark]); 2] = [
        (
            "strike",
            &[
                (3250, &[]),
                (1550, &["2.000", "300", "1.700"]),
                (0, &["1.550"]),
            ],
        ),
        (
            "lethal",
            &[
                (3400, &["1.700", "1.000", "3.700"]),
                (1700, &["1.700"]),
                (700, &["1.000", "700"]),
                (0, &[]),
            ],
        ),
    ];
    let book: serde_json::Value = serde_json::from_str(BOOK).unwrap();
    for (key, steps) in marks {
        let n = at(key);
        assert_eq!(lessons()[n].turns.len(), steps.len(), "{key}");
        let mut l = Lesson::open(n, 0).unwrap();
        for (k, (lp, said)) in steps.iter().enumerate() {
            for _ in 0..400 {
                if l.step() > k {
                    break;
                }
                l.play(l.next().unwrap().0).unwrap();
            }
            assert_eq!(l.step(), k + 1, "{key} chưa qua bước {}", k + 1);
            let now = [l.game.duel.lp(0), l.game.duel.lp(1)];
            assert_eq!(now, [8000, *lp], "{key} bước {}", k + 1);
            let why = book["lessons"][n]["turns"][k]["why"].as_str().unwrap();
            // So cả số, để "1.700" không bị nhận nhầm là "700".
            let told = |x: &str| {
                why.split(' ')
                    .any(|w| w.trim_matches(|c: char| !c.is_ascii_digit()) == x)
            };
            for x in *said {
                assert!(told(x), "{key} bước {} thiếu {x}: {why}", k + 1);
            }
        }
    }
}
/// Lời của một bước chỉ hiện khi tới lượt người học, sau khi đối thủ đã đi xong phần của mình.
#[test]
fn a_step_never_speaks_before_the_opponent_has_moved() {
    for (key, step, lp) in [("guard", 2, 7400), ("handtrap", 1, 8000)] {
        let mut l = Lesson::open(at(key), 0).unwrap();
        while l.step() < step {
            l.play(l.next().unwrap().0).unwrap();
        }
        let d = &l.game.duel;
        assert_eq!((l.step(), d.lp(1)), (step, lp), "{key}");
        assert_eq!(
            (d.live.active, d.ask.as_ref().unwrap().seat),
            (0, 0),
            "{key}"
        );
    }
}
/// Những con số mà lời dạy nói tới.
#[test]
fn lessons_end_where_their_words_say() {
    let end = |key: &str| walk(at(key)).unwrap().0.game.duel;
    let lp = |key: &str| {
        let d = end(key);
        [d.base.p[0].lp, d.base.p[1].lp]
    };
    assert_eq!(lp("first"), [8000, 8000]);
    assert_eq!(lp("strike"), [8000, 0]);
    assert_eq!(lp("guard"), [8000, 6600]);
    assert_eq!(lp("tribute"), [8000, 7400]);
    assert_eq!(lp("support"), [8500, 7550]);
    assert_eq!(lp("xyz"), [8000, 7500]);
    assert_eq!(lp("fusion"), [8000, 6800]);
    assert_eq!(lp("ritual"), [8000, 5200]);
    assert_eq!(lp("special"), [8000, 4250]);
    assert_eq!(lp("handtrap"), [8000, 6450]);
    assert_eq!(lp("chain"), [8000, 8000]);
    let won = |key: &str| end(key).base.over;
    assert_eq!(won("strike"), Some((0, Reason::Lp)));
    assert_eq!(won("lethal"), Some((0, Reason::Lp)));
    assert_eq!(won("five"), Some((0, Reason::WinCard)));
}
