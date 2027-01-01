//! Lỗi đã gặp ở lá thật hoặc dòng dữ liệu hợp lệ. Mỗi phép thử giữ một lỗi không quay lại.
use super::content::all;
use crate::duel::*;

pub fn made(extra: &str) -> &'static Rules {
    let text = [include_str!("fixtures.jsonl"), extra].join("\n");
    Box::leak(Box::new(Rules::new(read(&text).unwrap())))
}
pub fn bench(r: &'static Rules, filler: &str, turn: u16, active: Seat) -> State {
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
/// TRG-23, TGT-4/5. Đã có mục tiêu hợp lệ lúc bật lá. Sau khi đối
/// thủ phá nó, phần độc lập vẫn kiểm điều kiện ở đúng lúc giải chuỗi.
#[test]
fn lost_target_does_not_cancel_independent_damage() {
    for theme in [false, true] {
        let mut s = bench(all(), "AH-01", 3, 0);
        let x = s.unit(0, "AH-01");
        if theme {
            s.unit(0, "CK-02");
        }
        let (a, b) = (s.hand(0, "CK-18"), s.set(1, "CN3"));
        let mut d = s.duel();
        d.use_(a);
        use_both(&mut d, a, b, x);
        d.calm();
        assert_eq!(d.zone(x), Zone::Grave);
        assert_eq!(d.lp(1), if theme { 7700 } else { 8000 });
    }
}

#[test]
fn lost_target_still_draws_only_when_the_theme_is_present() {
    for theme in [false, true] {
        let mut s = bench(all(), "PT1", 3, 0);
        let x = s.unit(1, "PT1");
        if theme {
            s.unit(0, "AH-01");
        }
        let (a, b) = (s.hand(0, "AH-15"), s.set(1, "CP44"));
        let mut d = s.duel();
        let left = d.live.p[0].deck.len();
        d.use_(a);
        use_both(&mut d, a, b, x);
        d.calm();
        assert_eq!(d.zone(x), Zone::Hand);
        assert_eq!(d.live.p[0].deck.len(), left - usize::from(theme));
    }
}

/// TRG-21. Mất mục tiêu để gọi từ Mộ không làm đòn đánh đã chặn có hiệu lực lại.
#[test]
fn lost_target_cannot_reverse_the_independent_first_step() {
    let mut s = bench(all(), "PT1", 3, 0);
    let attacker = s.unit(0, "AH-01");
    let x = s.add(1, "CK-02", Zone::Grave);
    let (block, rescue) = (s.set(1, "TG-18"), s.set(1, "Q13"));
    let mut d = s.duel();
    d.hit(attacker, None);
    use_both(&mut d, block, rescue, x);
    d.calm();
    assert_eq!(d.zone(x), Zone::Hand);
    assert_eq!(d.lp(1), 8000);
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

// ---- Lỗi của lõi mà chưa lá thật nào chạm tới ----
const LATENT: &str = r#"{"code":"A12MUST","name":"A12MUST","type":"effect","theme":"T","level":2,"atk":300,"def":2000,"fx":[{"kind":"flip","must":true,"do":[{"gain":900}]}]}
{"code":"A3LATE","name":"A3LATE","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"trigger","from":["hand"],"on":{"destroyed":{"of":{"side":"mine","class":"monster"},"why":["battle"]}},"do":[{"summon":{"what":"this"}}]}]}
{"code":"A9HOLD","name":"A9HOLD","type":"quick","theme":"T","fx":[{"kind":"activate","do":[{"control":{"what":{"pick":{"of":{"side":"theirs","face":"up"}}},"until":"turn_end"}}]}]}
{"code":"A11FADE","name":"A11FADE","type":"effect","theme":"T","level":4,"atk":1900,"def":1000,"fx":[{"kind":"trigger","must":true,"on":{"fight":["after",{"this":true}]},"do":["end_battle"]}]}
{"code":"A12HALT","name":"A12HALT","type":"trap","theme":"T","fx":[{"kind":"activate","on":{"fight":["before",{"of":{"side":"theirs"}}]},"when":true,"do":["end_battle"]}]}"#;

#[test]
fn a_deck_keeps_each_cards_own_limit() {
    let pool = pool();
    let c = crate::catalog()
        .cards
        .iter()
        .find(|c| c.limit == 1 && !c.held && !c.extra && pool.rules.find(&c.code).is_some());
    let code = &c.expect("danh mục có lá chỉ được 1 bản").code;
    let with = |n| {
        let mut d = pool.decks[0].clone();
        d.main.retain(|x| x != code);
        d.main.extend(vec![code.clone(); n]);
        pool.deck(&d).is_ok()
    };
    assert_eq!((with(1), with(2)), (true, false), "{code}");
}
#[test]
fn a_token_banished_for_a_moment_is_gone() {
    let mut s = bench(made(""), "V6", 3, 0);
    let (_t, b) = (s.unit(0, "TOKEN"), s.hand(0, "BLINK"));
    let mut d = s.duel();
    d.use_(b).calm();
    assert_eq!(d.live.units(0).count(), 0);
}
#[test]
fn ending_the_battle_phase_still_buries_the_loser() {
    let mut s = bench(made(LATENT), "V6", 3, 0);
    let (a, v) = (s.unit(0, "A11FADE"), s.unit(1, "V4"));
    let mut d = s.duel();
    d.hit(a, Some(v)).calm();
    assert_eq!((d.lp(1), d.zone(v)), (7600, Zone::Grave));
}
#[test]
fn a_flip_effect_does_not_wait_for_another_battle() {
    let mut s = bench(made(LATENT), "V6", 3, 0);
    let (a, f) = (s.unit(0, "V4"), s.wall(1, "A12MUST", false));
    let h = s.set(1, "A12HALT");
    let mut d = s.duel();
    d.hit(a, Some(f));
    while !d.may_use(h) {
        d.pass();
    }
    d.use_(h).calm();
    assert!(d.live.held.is_empty());
}
#[test]
fn a_declined_hand_trigger_is_gone_with_its_step() {
    let mut s = bench(made(LATENT), "V6", 3, 0);
    let (a, v) = (s.unit(0, "V6"), s.unit(1, "V3"));
    s.unit(0, "V4");
    s.hand(1, "A3LATE");
    s.set(1, "TD1");
    let mut d = s.duel();
    d.hit(a, Some(v));
    while d.live.stage != Stage::DmgEnd {
        d.pass();
    }
    while d.live.stage.damage() {
        d.pass();
    }
    assert_eq!(
        (d.live.stage, d.who(), d.idle()),
        (Stage::BattleStep, 0, true)
    );
}
/// P0 mượn quái của P1, P1 lấy lại, rồi cả hai lần mượn đều hết: nó ở với chủ.
#[test]
fn a_monster_taken_back_stays_with_its_owner() {
    let mut s = bench(made(LATENT), "V6", 3, 0);
    let (v, t, h) = (s.unit(1, "V4"), s.hand(0, "TAKE"), s.set(1, "A9HOLD"));
    let mut d = s.duel();
    d.use_(t);
    if d.q().ask == Ask::Target {
        d.take(v);
    }
    while !(d.live.c(v).ctrl == 0 && d.may_use(h)) {
        d.pass();
    }
    d.use_(h).calm();
    d.turn();
    assert_eq!(
        (d.live.turn, d.zone(v), d.live.c(v).ctrl),
        (4, Zone::Monster, 1)
    );
}
#[test]
fn a_flip_summon_is_negated_face_up() {
    let mut s = bench(made(""), "V6", 3, 0);
    let (v, n) = (s.wall(0, "V4", false), s.set(1, "SOLEMN"));
    let mut d = s.duel();
    d.go(Act::Flip, v);
    assert!(d.may_use(n) && d.live.c(v).up);
    d.use_(n).calm();
    assert_eq!(d.zone(v), Zone::Grave);
}

// ---- Lõi từng chơi khác Master Duel ở lá có thật ----
const MASTER: &str = r#"{"code":"A01POP","name":"A01POP","type":"spell","theme":"T","fx":[{"kind":"activate","target":[{"of":{"side":"theirs"}}],"do":[{"destroy":"target"},"if_so",{"draw":1}]}]}
{"code":"A10PAY","name":"A10PAY","type":"trap","theme":"T","fx":[{"kind":"activate","when":true,"on":{"attack_declared":{"of":{"side":"theirs"}}},"do":[{"negate":"attack"},"if_so",{"gain":500}]}]}
{"code":"A11DDWL","name":"A11DDWL","type":"effect","theme":"T","level":4,"atk":1500,"def":1600,"fx":[{"kind":"trigger","on":{"fight":["after",{"this":true}]},"do":[{"banish":"partner"},"also",{"banish":"this"}]}]}
{"code":"A11WIN","name":"A11WIN","type":"effect","theme":"T","level":4,"atk":1600,"def":1000,"fx":[{"kind":"trigger","must":true,"on":{"beat_in_battle":{"this":true}},"do":[{"gain":500}]}]}
{"code":"A11DOJO","name":"A11DOJO","type":"lasting","theme":"T","fx":[{"kind":"activate","do":[]},{"kind":"static","do":[{"give":{"to":{"all":{"side":"mine","face":"up"}},"give":[{"def":250}]}}]}]}
{"code":"LURE","name":"LURE","type":"effect","theme":"T","level":4,"atk":1000,"def":2000,"fx":[{"kind":"static","do":[{"give":{"to":"this","give":["lure"]}}]}]}"#;

#[test]
fn material_of_a_negated_summon_draws_nothing() {
    for negated in [false, true] {
        let mut s = bench(&pool().rules, "AH-01", 3, 0);
        let (m, x, n) = (s.unit(0, "AH-01"), s.extra(0, "AH-E1"), s.set(1, "BR-20"));
        let mut d = s.duel();
        d.go(Act::Link, x);
        let mut drew = false;
        while !d.idle() {
            match d.q().ask {
                Ask::Material => d.play(0).unwrap(),
                Ask::Slot => d.play(0).unwrap(),
                _ if negated && d.may_use(n) => _ = d.use_(n),
                _ if d.may_use(m) => {
                    drew = true;
                    d.use_(m);
                }
                _ => _ = d.pass(),
            }
        }
        assert_eq!(drew, !negated);
    }
}
#[test]
fn a_draw_after_another_step_needs_its_card_first() {
    let can = |deck: usize| {
        let mut s = bench(made(MASTER), "V6", 3, 0);
        s.p[0].deck.truncate(deck);
        let a = s.hand(0, "A01POP");
        s.unit(1, "V3");
        s.duel().may_use(a)
    };
    assert_eq!((can(0), can(1)), (false, true));
}
#[test]
fn a_spell_is_not_in_the_hand_it_returns() {
    let can = |others: usize| {
        let mut s = bench(&pool().rules, "AH-01", 3, 0);
        let a = s.hand(0, "CP9");
        for _ in 0..others {
            s.hand(0, "AH-01");
        }
        s.duel().may_use(a)
    };
    assert_eq!((can(0), can(1)), (false, true));
}
#[test]
fn the_defender_picks_between_two_monsters_that_must_be_attacked() {
    let mut s = bench(made(MASTER), "V6", 3, 0);
    let (a, _x, y) = (s.unit(0, "V6"), s.unit(1, "LURE"), s.unit(1, "LURE"));
    let mut d = s.duel();
    d.end(Stage::BattleStart).calm();
    d.go(Act::Attack, a);
    assert_eq!((d.who(), d.q().ask), (1, Ask::Victim));
    d.take(y).calm();
    assert_eq!(d.zone(y), Zone::Grave);
}
#[test]
fn monsters_that_die_together_get_no_reward_of_their_own() {
    for first in 0..2 {
        let mut s = bench(made(MASTER), "V6", 3, 0);
        let mut u = [Uid(0); 2];
        for seat in [first, 1 - first] {
            u[seat as usize] = s.unit(seat, "A11WIN");
        }
        let mut d = s.duel();
        d.hit(u[0], Some(u[1])).calm();
        assert_eq!((d.zone(u[0]), d.zone(u[1])), (Zone::Grave, Zone::Grave));
        assert_eq!((d.lp(0), d.lp(1)), (8000, 8000));
    }
}
#[test]
fn an_attack_that_already_ended_is_not_negated() {
    for spin in [false, true] {
        let mut s = bench(made(MASTER), "V6", 3, 0);
        let (a, v) = (s.unit(0, "V4"), s.unit(1, "V3"));
        let (t, x) = (s.set(1, "A10PAY"), s.set(1, "XSPIN"));
        let mut d = s.duel();
        d.hit(a, Some(v));
        while !d.may_use(t) {
            d.pass();
        }
        d.use_(t);
        while spin && !d.may_use(x) {
            d.pass();
        }
        if spin {
            d.use_(x).take(a);
        }
        d.calm();
        assert_eq!(d.lp(1), if spin { 8000 } else { 8500 });
    }
}
#[test]
fn a_trap_that_keeps_raising_def_works_before_damage_calculation() {
    let mut s = bench(made(MASTER), "V6", 3, 0);
    let (a, w, t) = (
        s.unit(0, "V4B"),
        s.wall(1, "A11DDWL", true),
        s.set(1, "A11DOJO"),
    );
    let mut d = s.duel();
    d.hit(a, Some(w));
    while !(d.live.stage == Stage::DmgStart && d.may_use(t)) {
        d.pass();
    }
    d.use_(t).calm();
    assert_eq!((d.zone(w), d.lp(0)), (Zone::Monster, 7950));
}

/// Token gọi theo số cố định: đủ ô cho cả nhóm, không thì không gọi con nào (TOK-5).
#[test]
fn tokens_come_all_together_or_not_at_all() {
    let r = made(
        r#"{"code":"TWINS","name":"TWINS","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"trigger","must":true,"on":{"summoned":{"this":true}},"do":[{"token":{"n":2,"card":"TOKEN"}}]}]}
{"code":"SWAP","name":"SWAP","type":"spell","theme":"T","fx":[{"kind":"activate","cost":[{"tribute":{"pick":{"of":{"side":"mine"}}}}],"do":[{"token":{"n":2,"card":"TOKEN"}}]}]}"#,
    );
    let with = |others: usize, card: &str| {
        let mut s = bench(r, "V3", 3, 0);
        for _ in 0..others {
            s.unit(0, "V3");
        }
        let c = s.hand(0, card);
        (Duel::at(s), c)
    };
    for (others, ok) in [(3, true), (4, false)] {
        let (d, c) = with(others, "TOKENS");
        assert_eq!(d.may_use(c), ok, "{others}");
    }
    // Quái hiến tế làm phí nhường ô của nó.
    for (others, ok) in [(4, true), (5, false)] {
        let (d, c) = with(others, "SWAP");
        assert_eq!(d.may_use(c), ok, "{others}");
    }
    // Trigger bắt buộc vẫn lên chuỗi, lúc giải thiếu ô thì không gọi con nào.
    for (others, units) in [(2, 5), (3, 4)] {
        let (mut d, c) = with(others, "TWINS");
        d.go(Act::Summon, c).calm();
        assert_eq!(d.live.units(0).count(), units, "{others}");
    }
}

/// Đấu mạng: trigger ai cũng thấy mà trên tay không có gì để trả phí thì vẫn dừng lại hỏi (FET-13).
#[test]
fn a_public_trigger_stops_the_same_way_whatever_the_hand_holds() {
    let r = made(
        r#"{"code":"PICKY","name":"PICKY","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"trigger","on":{"summoned":{"this":true}},"cost":[{"discard":{"pick":{"of":{"side":"mine","at":["hand"],"class":"spell"}}}}],"do":[{"gain":500}]}]}"#,
    );
    let film = |other: &str, decoy: bool| {
        let mut s = bench(r, "V3", 3, 0);
        s.decoy = decoy;
        let c = s.hand(0, "PICKY");
        s.hand(0, other);
        let mut d = Duel::at(s);
        d.go(Act::Summon, c);
        let (mut out, mut asked) = (vec![], false);
        while !d.idle() {
            asked |= d.q().ask == Ask::Trigger;
            out.push(serde_json::to_string(&d.view(1)).unwrap());
            d.pass();
        }
        (out, asked)
    };
    assert_eq!(film("UP", true), film("V3", true));
    assert!(film("V3", true).1);
    // Đấu với máy thì không hỏi thừa.
    assert!(film("UP", false).1 && !film("V3", false).1);
}

/// Nguyên liệu đang nằm dưới quái Xyz không kích hoạt được gì, kể cả "nếu được dùng làm nguyên liệu" (SUM-52).
/// Cùng lá thật đó xuống Mộ làm nguyên liệu Link thì vẫn được rút.
#[test]
fn material_under_an_xyz_monster_has_no_effects() {
    for (boss, act, speaks) in [("AE-E1", Act::Xyz, false), ("AH-E2", Act::Link, true)] {
        let mut s = bench(&pool().rules, "AH-01", 3, 0);
        let (m, other) = (s.unit(0, "AE-04"), s.unit(0, "AH-01"));
        let x = s.extra(0, boss);
        let mut d = Duel::at(s);
        d.go(act, x);
        while d.q().ask == Ask::Material {
            let u = [m, other].into_iter().find(|u| d.can(Act::Card, *u));
            d.take(u.unwrap());
        }
        assert_eq!(d.zone(m) == Zone::Under, !speaks, "{boss}");
        assert_eq!(d.may_use(m), speaks, "{boss}");
    }
}

fn use_second_effect(d: &mut Duel, u: Uid) {
    let i = d
        .q()
        .opts
        .iter()
        .position(|o| o.act == Act::Activate && o.card == Some(u) && o.n == 1)
        .unwrap();
    d.play(i).unwrap();
}

/// ST-13, ST-16. Dù dùng khi lật hay từ sân đã ngửa, bẫy duy trì bị
/// phá trước khi giải không phá lại và không rút ở vế phụ thuộc.
#[test]
fn lasting_needs_its_source_even_when_already_face_up() {
    for me in [0, 1] {
        for first_up in [false, true] {
            for reply_up in [false, true] {
                let mut s = bench(all(), "TG-08", 3, me);
                let trap = |s: &mut State, who, up| {
                    if up {
                        s.open(who, "LL17")
                    } else {
                        s.set(who, "LL17")
                    }
                };
                let a = trap(&mut s, me, first_up);
                let b = trap(&mut s, 1 - me, reply_up);
                let mut d = s.clone().duel();
                for u in [a, b] {
                    use_second_effect(&mut d, u);
                }
                d.calm();
                assert_eq!(d.zone(a), Zone::Grave);
                assert_eq!(
                    d.zone(b),
                    Zone::Support,
                    "ngửa sẵn {first_up}, đáp ngửa sẵn {reply_up}"
                );
                assert!(d.live.c(b).up);
                assert!(d.live.p[me as usize].hand.is_empty());
                assert_eq!(d.live.p[(1 - me) as usize].hand.len(), 1);
                let resolved: Vec<_> = d
                    .past
                    .iter()
                    .filter_map(|n| match n.fact {
                        Fact::Resolved { link, end } => Some((link, end)),
                        _ => None,
                    })
                    .collect();
                assert_eq!(resolved, [(2, Fate::Applied), (1, Fate::Lost)]);
                let mut again = s.duel();
                for &i in &d.moves {
                    again.play(i as usize).unwrap();
                }
                for seat in [0, 1] {
                    assert_eq!(again.view(seat), d.view(seat));
                }
            }
        }
    }
}

/// ST-13. Thử cùng một thế bài hai lần, chỉ đổi việc đối thủ có phá nguồn hay không.
#[test]
fn face_up_spell_effects_also_need_the_source() {
    for me in [0, 1] {
        for code in ["AH-17", "AH-18"] {
            for remove in [false, true] {
                let mut s = bench(all(), "TG-08", 3, me);
                let source = s.open(me, code);
                let trap = s.set(1 - me, "LL17");
                let unit = s.unit(1 - me, "PT1");
                let mut d = s.duel();
                use_second_effect(&mut d, source);
                assert!(!d.live.chain[0].whole);
                if remove {
                    use_second_effect(&mut d, trap);
                }
                d.calm();
                assert_eq!(d.zone(source) == Zone::Grave, remove);
                assert_eq!(d.live.c(unit).guard, !remove && code == "AH-18");
                assert_eq!(
                    d.live.p[me as usize].hand.len(),
                    usize::from(!remove && code == "AH-17")
                );
                assert_eq!(d.live.p[(1 - me) as usize].hand.len(), usize::from(remove));
            }
        }
    }
}

/// Phá một phép thường không vô hiệu hiệu ứng rút của nó.
#[test]
fn ordinary_draw_still_resolves_after_destruction() {
    for me in [0, 1] {
        let mut s = bench(made(""), "V6", 3, me);
        let a = s.hand(me, "DRAW2");
        let b = s.set(1 - me, "SHOT");
        let mut d = s.duel();
        d.use_(a).use_(b).calm();
        assert_eq!(d.zone(a), Zone::Grave);
        assert_eq!(d.live.p[me as usize].hand.len(), 2);
    }
}
