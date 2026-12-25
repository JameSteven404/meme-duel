//! Lỗi đã gặp ở lá thật hoặc dòng dữ liệu hợp lệ. Mỗi phép thử giữ một lỗi không quay lại.
use super::content::all;
use crate::duel::*;

fn made(extra: &str) -> &'static Rules {
    let text = [include_str!("fixtures.jsonl"), extra].join("\n");
    Box::leak(Box::new(Rules::new(read(&text).unwrap())))
}
fn bench(r: &'static Rules, filler: &str, turn: u16, active: Seat) -> State {
    let mut s = State::empty(r, turn, active);
    for seat in 0..2 {
        for _ in 0..20 {
            s.add(seat, filler, Zone::Deck);
        }
    }
    s
}
/// Hai lá này được mời lúc nào thì dùng lúc đó, còn lại bỏ qua.
fn use_both(d: &mut Duel, a: Uid, b: Uid, aim: Uid) {
    while let Some(ask) = d.ask.as_ref().map(|a| a.ask) {
        match ask {
            Ask::Trigger | Ask::Respond if d.may_use(a) => d.use_(a),
            Ask::Trigger | Ask::Respond if d.may_use(b) => d.use_(b),
            Ask::Trigger | Ask::Respond => d.pass(),
            Ask::Target => d.take(aim),
            _ => return,
        };
    }
}

/// "Tới hết đòn đánh này": đòn bị chặn thì cũng là hết.
#[test]
fn a_boost_for_one_attack_ends_when_the_attack_is_negated() {
    let r = all();
    let base = r.rows[r.print("BR-03") as usize].atk;
    let mut boosted = 0;
    for seed in 1..20 {
        let mut s = bench(r, "PT1", 3, 0);
        s.rng = Rng(seed);
        let (m, foe) = (s.unit(0, "BR-03"), s.unit(1, "PT1"));
        let trap = s.set(1, "PK7");
        let mut d = s.duel();
        d.hit(m, Some(foe));
        use_both(&mut d, m, trap, m);
        assert_eq!((d.zone(trap), d.zone(foe)), (Zone::Grave, Zone::Monster));
        boosted += usize::from(d.past.iter().any(|n| n.fact == Fact::Tossed(true)));
        assert_eq!(d.atk(m), base, "hạt giống {seed}");
    }
    assert!(boosted > 0, "không lần nào đồng xu ngửa");
}
/// TRG-22: "A và B" là làm cả hai hoặc không làm gì.
#[test]
fn and_does_nothing_when_the_card_itself_is_gone() {
    let mut s = bench(all(), "PT1", 3, 0);
    let (m, kill) = (s.hand(0, "BR-12"), s.set(1, "CN3"));
    let mut d = s.duel();
    d.go(Act::Summon, m);
    use_both(&mut d, m, kill, m);
    assert_eq!((d.zone(m), d.zone(kill)), (Zone::Grave, Zone::Grave));
    assert_eq!(d.lp(0), 8000);
}
#[test]
fn a_normal_summon_is_done_by_its_player() {
    let r = made(
        r#"{"code":"Z25","name":"Z25","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"trigger","on":{"summoned":{"of":{"side":"theirs"},"by":"theirs"}},"do":[{"damage":100}]}]}"#,
    );
    let mut s = bench(r, "V6", 3, 0);
    let (v, z) = (s.hand(0, "V3"), s.unit(1, "Z25"));
    let mut d = s.duel();
    d.go(Act::Summon, v);
    assert!(d.who() == 1 && d.may_use(z), "{:?}", d.ask);
}

// ---- Câu trả lời của Konami mà bản luật trước đây ghi khác ----
const KONAMI: &str = r#"{"code":"ZVEIL","name":"ZVEIL","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"static","do":[{"give":{"to":{"all":{"side":"mine","other":true}},"give":["hidden"]}}]}]}
{"code":"ZFLOAT","name":"ZFLOAT","type":"effect","theme":"T","level":4,"atk":1000,"def":1001,"fx":[{"kind":"trigger","must":true,"on":{"to_grave":{"this":true}},"do":[{"summon":{"what":{"pick":{"of":{"side":"mine","at":["deck"]}}},"pose":"attack"}}]}]}
{"code":"ZWATCH","name":"ZWATCH","type":"effect","theme":"T","level":4,"atk":1000,"def":1002,"fx":[{"kind":"trigger","on":{"summoned":{"how":["special"]}},"do":[{"gain":100}]}]}
{"code":"ZMUTE","name":"ZMUTE","type":"effect","theme":"T","level":4,"atk":1000,"def":1003,"fx":[{"kind":"static","do":[{"give":{"to":{"all":{"side":"theirs","face":"up"}},"give":["negated"]}}]}]}
{"code":"ZMUST","name":"ZMUST","type":"effect","theme":"T","level":4,"atk":1000,"def":1004,"fx":[{"kind":"trigger","must":true,"on":{"summoned":{"this":true}},"target":[{"of":{"side":"theirs"}}],"do":[{"destroy":"target"}]}]}
{"code":"ZCALC","name":"ZCALC","type":"effect","theme":"T","level":4,"atk":1500,"def":1005,"fx":[{"kind":"quick","on":{"fight":["calc",{}]},"limit":{"copy":1},"do":[{"gain":100}]}]}
{"code":"ZMAY","name":"ZMAY","type":"spell","theme":"T","fx":[{"kind":"activate","do":[{"gain":100},"then",{"if":{"test":[{"lp_at_most":["mine",1]}],"run":[{"draw":1}]}}]}]}"#;

#[test]
#[ignore = "đổi cách chơi của lá có thật, chờ chủ dự án duyệt"]
fn a_new_choice_of_targets_alone_is_no_replay() {
    let mut s = bench(made(KONAMI), "V6", 3, 0);
    let (a, v, _x) = (s.unit(0, "V4B"), s.unit(1, "ZVEIL"), s.unit(1, "V3"));
    let c = s.set(1, "CHALICE");
    let mut d = s.duel();
    d.hit(a, Some(v));
    while let Some(q) = d.ask.clone() {
        match q.ask {
            Ask::Respond if d.may_use(c) => _ = d.use_(c),
            Ask::Respond => _ = d.pass(),
            Ask::Target => _ = d.take(v),
            other => {
                assert_eq!(
                    (d.zone(v), d.zone(c)),
                    (Zone::Grave, Zone::Grave),
                    "{other:?}"
                );
                break;
            }
        }
    }
}
#[test]
#[ignore = "đổi cách chơi của lá có thật, chờ chủ dự án duyệt"]
fn a_watcher_of_other_summons_stays_quiet_in_the_damage_step() {
    let mut s = bench(made(KONAMI), "V6", 3, 0);
    let (a, f, w) = (s.unit(0, "V4B"), s.unit(1, "ZFLOAT"), s.unit(1, "ZWATCH"));
    let mut d = s.duel();
    d.hit(a, Some(f));
    while d.live.stage.damage() || d.zone(f) == Zone::Monster {
        assert!(!d.may_use(w), "{:?}", d.live.stage);
        d.play(0).unwrap();
    }
    assert_eq!(d.zone(f), Zone::Grave);
}
#[test]
#[ignore = "đổi cách chơi của lá có thật, chờ chủ dự án duyệt"]
fn a_monster_beaten_in_battle_stops_its_lasting_effects() {
    let mut s = bench(made(KONAMI), "V6", 3, 0);
    let (a, m) = (s.unit(0, "XAFTER"), s.unit(1, "ZMUTE"));
    let mut d = s.duel();
    d.hit(a, Some(m)).calm();
    assert_eq!((d.zone(m), d.held(0)), (Zone::Grave, 1));
}
#[test]
fn a_lasting_card_works_only_after_its_activation_resolves() {
    let mut s = bench(made(KONAMI), "V6", 3, 0);
    let (t, g) = (s.set(0, "DRAIN"), s.unit(1, "GUARD"));
    let mut d = s.duel();
    d.use_(t).use_(g).calm();
    assert_eq!(d.zone(t), Zone::Grave);
}
#[test]
fn a_forced_effect_activates_without_a_target() {
    let mut s = bench(made(KONAMI), "V6", 3, 0);
    let m = s.hand(0, "ZMUST");
    let mut d = s.duel();
    d.go(Act::Summon, m);
    let done = |n: &Note| {
        matches!(
            n.fact,
            Fact::Resolved {
                end: Fate::Lost,
                ..
            }
        )
    };
    assert!(d.past.iter().any(done));
    assert_eq!(d.zone(m), Zone::Monster);
}
#[test]
fn damage_calculation_has_one_chain() {
    let mut s = bench(made(KONAMI), "V6", 3, 0);
    let (a, x, y) = (s.unit(0, "ZCALC"), s.unit(1, "V3"), s.unit(1, "ZCALC"));
    let mut d = s.duel();
    d.hit(a, Some(x));
    while !d.may_use(a) {
        d.pass();
    }
    d.use_(a).pass();
    while d.live.stage.damage() {
        assert!(!d.may_use(y), "{:?}", d.live.stage);
        d.pass();
    }
    assert_eq!(d.lp(1), 7500);
}
#[test]
fn a_draw_that_may_happen_can_be_answered() {
    let mut s = bench(made(KONAMI), "V6", 3, 0);
    let (m, ash) = (s.hand(0, "ZMAY"), s.hand(1, "ASH"));
    let mut d = s.duel();
    d.use_(m);
    assert!(d.who() == 1 && d.may_use(ash), "{:?}", d.ask);
}
