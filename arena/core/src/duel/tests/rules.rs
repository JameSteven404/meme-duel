//! Những luật trong LUAT-DAC-TA.md chưa có phép thử nào khác nhắc tới. Tên phép thử mang mã luật.
use super::defects::{bench, made};
use crate::duel::Act::*;
use crate::duel::*;
use std::sync::OnceLock;

/// Lá dựng riêng cho tệp này, thêm vào bộ lá thử chung.
fn cards() -> &'static Rules {
    static ALL: OnceLock<&'static Rules> = OnceLock::new();
    ALL.get_or_init(|| {
        made(&[include_str!("extra.jsonl"), r#"
{"code":"RHUSH","name":"RHUSH","type":"continuous","theme":"T","fx":[{"kind":"activate","do":[]},{"kind":"static","do":[{"lock":{"who":"both","no":{"activate":{"class":"monster","at":["monster"]}}}}]}]}
{"code":"RSLAY","name":"RSLAY","type":"spell","theme":"T","fx":[{"kind":"activate","do":[{"destroy":{"all":{}}},"also",{"damage":1000}]}]}
{"code":"RMUST","name":"RMUST","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"trigger","must":true,"on":{"summoned":{"this":true}},"target":[{"of":{"side":"theirs"}}],"do":[{"destroy":"target"}]}]}
{"code":"RMAY","name":"RMAY","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"trigger","on":{"summoned":{"this":true}},"target":[{"of":{"side":"theirs"}}],"do":[{"destroy":"target"}]}]}
{"code":"RBACK","name":"RBACK","type":"quick","theme":"T","fx":[{"kind":"activate","target":[{"of":{"at":["support"],"other":true}}],"do":[{"to_hand":"target"}]}]}
{"code":"RBASE","name":"RBASE","type":"quick","theme":"T","fx":[{"kind":"activate","target":[{"of":{"face":"up"}}],"do":[{"give":{"to":"target","give":[{"original_atk":1000}],"until":"turn_end"}}]}]}
{"code":"RSET","name":"RSET","type":"quick","theme":"T","fx":[{"kind":"activate","target":[{"of":{"face":"up"}}],"do":[{"give":{"to":"target","give":[{"atk_is":3000}],"until":"turn_end"}}]}]}
{"code":"RFLIP","name":"RFLIP","type":"quick","theme":"T","fx":[{"kind":"activate","target":[{"of":{"face":"up"}}],"do":[{"give":{"to":"target","give":["swapped"],"until":"turn_end"}}]}]}
{"code":"RBIG","name":"RBIG","type":"quick","theme":"T","fx":[{"kind":"activate","target":[{"of":{"face":"up","atk":[1500,99999]}}],"do":[{"destroy":"target"}]}]}
{"code":"RRETURN","name":"RRETURN","type":"spell","theme":"T","fx":[{"kind":"activate","do":[{"send":{"all":{"at":["out"]}}}]}]}
{"code":"RECHO","name":"RECHO","type":"continuous","theme":"T","fx":[{"kind":"activate","do":[]},{"kind":"ignition","cost":[{"pay":100}],"do":[{"draw":1}]}]}
{"code":"RSWAP","name":"RSWAP","type":"spell","theme":"T","fx":[{"kind":"activate","cost":[{"discard":{"pick":{"of":{"at":["hand"],"side":"mine","class":"monster"}}}}],"target":[{"of":{"at":["grave"],"side":"mine","class":"monster"}}],"do":[{"to_hand":"target"}]}]}
{"code":"RGRAVE","name":"RGRAVE","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"trigger","on":{"to_grave":{"this":true}},"do":[{"gain":500}]}]}
{"code":"RQUICK","name":"RQUICK","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"quick","do":[{"gain":500}],"limit":{"copy":1}}]}
{"code":"RPULSE","name":"RPULSE","type":"lasting","theme":"T","fx":[{"kind":"activate","do":[]},{"kind":"quick","cost":[{"pay":100}],"do":[{"damage":100}]}]}
{"code":"RALARM","name":"RALARM","type":"lasting","theme":"T","fx":[{"kind":"activate","do":[]},{"kind":"trigger","on":{"summoned":{"of":{"side":"theirs"}}},"when":true,"do":[{"damage":600}],"limit":{"copy":1}}]}
{"code":"RHURT","name":"RHURT","type":"continuous","theme":"T","fx":[{"kind":"activate","do":[]},{"kind":"trigger","must":true,"on":{"destroyed":{"why":["effect"]}},"do":[{"gain":100}]}]}
{"code":"RFELL","name":"RFELL","type":"continuous","theme":"T","fx":[{"kind":"activate","do":[]},{"kind":"trigger","must":true,"on":{"destroyed":{}},"do":[{"gain":100}]}]}
{"code":"RSENT","name":"RSENT","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"trigger","on":{"to_grave":{"this":true,"why":["effect"]}},"do":[{"gain":500}]}]}
{"code":"RFUEL","name":"RFUEL","type":"quick","theme":"T","fx":[{"kind":"activate","cost":[{"send":{"pick":{"of":{"side":"mine","at":["support"],"face":"up","other":true}}}}],"do":[{"gain":100}]}]}
{"code":"RGIFT","name":"RGIFT","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"ignition","target":[{"of":{"side":"mine","other":true}}],"do":[{"give":{"to":"target","give":[{"atk":500}],"until":"turn_end"}}],"limit":{"copy":1}}]}
{"code":"RSELF","name":"RSELF","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"ignition","do":[{"give":{"to":"this","give":[{"atk":500}],"until":"turn_end"}}],"limit":{"copy":1}}]}
{"code":"RVOID","name":"RVOID","type":"counter","theme":"T","fx":[{"kind":"activate","on":{"activated":{"class":["spell"]}},"do":[{"negate":"effect"}]}]}
"#].join("\n"))
    })
}
fn table() -> State {
    bench(cards(), "V6", 3, 0)
}
/// Dùng `u` lên `to`. Chỉ có một mục tiêu thì lõi tự chọn, không hỏi.
fn aim(d: &mut Duel, u: Uid, to: Uid) {
    d.use_(u);
    if d.ask.as_ref().is_some_and(|a| a.ask == Ask::Target) {
        d.take(to);
    }
    d.calm();
}

#[test]
fn turn_8_the_battle_phase_needs_no_monster() {
    let mut d = table().duel();
    assert!(d.may_go(Stage::BattleStart));
    d.end(Stage::BattleStart).calm();
    // Vào rồi thì ra được ngay, không ai bắt đánh.
    let mut s = table();
    s.unit(0, "V4");
    let mut d = s.duel();
    d.end(Stage::BattleStart).calm();
    assert!(d.may_go(Stage::BattleEnd) || d.may_go(Stage::Main2));
}
#[test]
fn trg_9_a_watcher_must_be_face_up_when_it_happens() {
    // XMINE nghe quái của mình bị phá. XRISE lật nó ngửa trước hoặc sau lúc V4 chết.
    for rise_first in [false, true] {
        let mut s = table();
        let (w, v) = (s.wall(0, "XMINE", false), s.unit(0, "V4"));
        let (rise, hit) = (s.set(0, "XRISE"), s.set(0, "HIT"));
        let mut d = s.duel();
        // Mắt xích sau giải trước.
        let order = if rise_first {
            [(hit, v), (rise, w)]
        } else {
            [(rise, w), (hit, v)]
        };
        for (c, aim) in order {
            while !d.may_use(c) {
                d.pass();
            }
            d.use_(c);
            if d.q().ask == Ask::Target {
                d.take(aim);
            }
        }
        while d.q().ask == Ask::Respond {
            d.pass();
        }
        assert_eq!(d.zone(v), Zone::Grave);
        assert!(d.live.c(w).up);
        assert_eq!(d.may_use(w), rise_first);
    }
}
#[test]
fn trg_12_a_locked_mandatory_trigger_is_lost() {
    let mut s = table();
    let (m, lock, shot) = (s.hand(0, "MUST4"), s.open(0, "RHUSH"), s.set(0, "SHOT"));
    let mut d = s.duel();
    d.go(Summon, m).calm();
    assert_eq!(d.lp(0), 8000);
    // Gỡ lệnh cấm rồi cũng không được bù.
    d.use_(shot);
    if d.q().ask == Ask::Target {
        d.take(lock);
    }
    d.calm();
    assert_eq!((d.zone(lock), d.lp(0)), (Zone::Grave, 8000));
}
#[test]
fn trg_13_waiting_triggers_are_dropped_when_the_duel_ends() {
    let mut s = table();
    let (c, g) = (s.hand(0, "RSLAY"), s.unit(1, "GYMUST"));
    s.p[1].lp = 1000;
    let mut d = s.duel();
    d.use_(c).calm();
    assert_eq!((d.zone(g), d.lp(1)), (Zone::Grave, 0));
    assert_eq!(d.winner(), Some((0, Reason::Lp)));
}
#[test]
fn tgt_1_only_a_target_word_targets() {
    // GLASS không bị chọn làm mục tiêu: TAKE nhắm nên không dùng được, XGRAB chọn lúc giải thì được.
    let mut s = table();
    let (g, take, grab) = (s.unit(1, "GLASS"), s.hand(0, "TAKE"), s.hand(0, "XGRAB"));
    let mut d = s.duel();
    assert!(!d.may_use(take));
    d.use_(grab).calm();
    assert_eq!(d.live.c(g).ctrl, 0);
}
#[test]
fn tgt_3_no_target_stops_an_optional_effect_but_not_a_mandatory_one() {
    let run = |code: &str| {
        let mut s = table();
        let (m, nope) = (s.hand(0, code), s.set(1, "NOPE"));
        let mut d = s.duel();
        d.go(Summon, m);
        d.may_use(nope)
    };
    // Lên chuỗi thật thì đối thủ đáp được.
    assert!(run("RMUST"));
    assert!(!run("RMAY"));
}
#[test]
fn tgt_7_a_spell_being_activated_can_be_destroyed_but_not_returned() {
    for (spell, back) in [("DRAW2", false), ("ENTRY", true)] {
        let mut s = table();
        let c = s.hand(0, spell);
        let (shot, ret) = (s.set(1, "SHOT"), s.set(1, "RBACK"));
        // Không còn lá nào khác để nhắm, nên dùng được nghĩa là nhắm được chính lá đang kích hoạt.
        let mut d = s.duel();
        d.use_(c);
        assert!(d.may_use(shot), "{spell}");
        // Chỉ một lá nhắm được thì lõi tự chọn: khi đó mục tiêu là SHOT, không phải lá đang kích hoạt.
        d.use_(ret);
        assert_eq!(d.q().ask == Ask::Target && d.can(Card, c), back, "{spell}");
    }
}
#[test]
fn res_3_a_change_of_zero_is_still_a_use() {
    let mut s = table();
    let (z, h) = (s.unit(0, "Z4"), s.hand(0, "XHALVE"));
    let mut d = s.duel();
    assert!(d.may_use(h));
    d.use_(h).calm();
    assert_eq!((d.atk(z), d.zone(h)), (0, Zone::Grave));
}
#[test]
fn move_2_discard_tribute_and_detach_all_send_to_the_gy() {
    let mut s = table();
    let (p, g) = (s.hand(0, "PITCH"), s.hand(0, "GYIF"));
    let mut d = s.duel();
    d.use_(p);
    while d.q().ask == Ask::Respond {
        d.pass();
    }
    assert!(d.may_use(g), "bỏ từ tay");

    let mut s = table();
    let (g, v) = (s.unit(0, "GYIF"), s.hand(0, "V6"));
    let mut d = s.duel();
    d.go(Summon, v);
    assert!(d.may_use(g), "hiến tế");

    let mut s = table();
    let (g, other) = (s.unit(0, "GYIF"), s.unit(0, "GYIF"));
    let x = s.extra(0, "XYZ4");
    let mut d = s.duel();
    d.go(Xyz, x);
    while d.q().ask == Ask::Material {
        let u = if d.can(Card, g) { g } else { other };
        d.take(u);
    }
    d.calm().use_(x);
    if d.q().ask == Ask::Cost {
        d.take(g);
    }
    while d.q().ask == Ask::Respond {
        d.pass();
    }
    assert!(d.may_use(g) || d.may_use(other), "tháo nguyên liệu");
}
#[test]
fn move_3_a_banished_card_put_in_the_gy_is_returned_not_sent() {
    let mut s = table();
    let (c, g) = (s.hand(0, "RRETURN"), s.add(0, "GYMUST", Zone::Out));
    let mut d = s.duel();
    d.use_(c).calm();
    assert_eq!((d.zone(g), d.lp(0)), (Zone::Grave, 8000));
}
#[test]
fn move_7_the_resolved_card_goes_last() {
    let mut s = table();
    let (w, _) = (s.hand(0, "WIPE"), s.unit(0, "V4"));
    let mut d = s.duel();
    d.use_(w).calm();
    assert_eq!(d.live.p[0].grave.len(), 2);
    assert_eq!(d.live.p[0].grave.last(), Some(&w));
}
#[test]
fn st_7_any_number_of_spells_and_traps_may_be_set() {
    let mut s = table();
    let all = ["DRAW2", "UP", "EQ", "HALF", "TD1"].map(|c| s.hand(0, c));
    let f = s.hand(0, "FIELD");
    let more = s.hand(0, "NOPE");
    let mut d = s.duel();
    for u in all {
        d.go(Set, u);
        assert_eq!(d.zone(u), Zone::Support);
    }
    // Hết năm ô thì thôi, nhưng Phép Sân có ô riêng.
    assert!(!d.can(Set, more));
    d.go(Set, f);
    assert_eq!(d.zone(f), Zone::Ground);
}
#[test]
fn st_15_a_field_or_continuous_spell_is_answered_as_a_card_activation() {
    for code in ["FIELD", "HALF"] {
        let mut s = table();
        let (c, nope) = (s.hand(0, code), s.set(1, "NOPE"));
        let mut d = s.duel();
        d.use_(c);
        assert!(d.may_use(nope), "{code}");
    }
}
#[test]
fn st_19_a_card_set_this_turn_cannot_save_itself() {
    // Bẫy úp ở lượt của mình; đối thủ phá nó ngay lượt đó, rồi thử với lá đã úp từ trước.
    for fresh in [true, false] {
        let mut s = table();
        let shot = s.set(1, "SHOT");
        let t = if fresh {
            s.hand(0, "TD1")
        } else {
            s.set(0, "TD1")
        };
        let mut d = s.duel();
        if fresh {
            d.go(Set, t);
        }
        if d.who() == 0 {
            d.end(Stage::BattleStart);
        }
        while !d.may_use(shot) {
            d.pass();
        }
        d.use_(shot);
        if d.q().ask == Ask::Target {
            d.take(t);
        }
        assert_eq!(d.may_use(t), !fresh);
    }
}
#[test]
fn st_20_a_counter_trap_answers_in_the_damage_step() {
    let mut s = table();
    let (a, b) = (s.unit(0, "V4"), s.unit(1, "V4B"));
    let (up, nope) = (s.set(0, "UP"), s.set(1, "NOPE"));
    let mut d = s.duel();
    d.end(Stage::BattleStart).calm();
    d.end(Stage::BattleStep).calm();
    d.go(Attack, a);
    if d.q().ask == Ask::Victim {
        d.take(b);
    }
    while !d.live.stage.damage() {
        if d.q().ask == Ask::Act {
            d.end(Stage::DmgStart);
        } else {
            d.pass();
        }
    }
    while !d.may_use(up) {
        d.pass();
    }
    d.use_(up);
    if d.q().ask == Ask::Target {
        d.take(a);
    }
    assert!(d.live.stage.damage() && d.may_use(nope));
}
#[test]
fn atk_1_a_continuous_change_stops_at_once() {
    let mut s = table();
    let (v, e, shot) = (s.unit(0, "V4"), s.open(0, "ENTRY"), s.hand(0, "SHOT"));
    let mut d = s.duel();
    assert_eq!(d.atk(v), 1700);
    d.use_(shot).calm();
    assert_eq!((d.zone(e), d.atk(v)), (Zone::Grave, 1500));
}
/// Dùng lần lượt từng lá lên V4B (1800/1000), trả về công và thủ sau cùng.
fn after(cards: &[&str]) -> (i32, i32) {
    let mut s = table();
    let v = s.unit(0, "V4B");
    let hand: Vec<Uid> = cards.iter().map(|c| s.hand(0, c)).collect();
    let mut d = s.duel();
    for c in hand {
        d.use_(c).calm();
    }
    let x = d.live.stats(v);
    (x.atk, x.def)
}
#[test]
fn atk_5_a_new_original_keeps_earlier_gains() {
    assert_eq!(after(&["UP", "RBASE"]).0, 2000);
    assert_eq!(after(&["DOWN", "RBASE"]).0, 200);
}
#[test]
fn atk_6_a_new_original_wipes_an_earlier_becomes() {
    assert_eq!(after(&["RSET"]).0, 3000);
    assert_eq!(after(&["RSET", "RBASE"]).0, 1000);
    assert_eq!(after(&["RBASE", "RSET"]).0, 3000);
}
#[test]
fn atk_16_a_swap_takes_the_current_values_once() {
    assert_eq!(after(&["RFLIP"]), (1000, 1800));
    assert_eq!(after(&["UP", "RFLIP"]), (1000, 2800));
    assert_eq!(after(&["RFLIP", "UP"]), (2000, 1800));
}
#[test]
fn atk_17_conditions_read_the_current_atk() {
    for (first, ok) in [("DOWN", false), ("UP", true)] {
        let mut s = table();
        s.unit(0, "V4");
        let (c, big) = (s.hand(0, first), s.hand(0, "RBIG"));
        let mut d = s.duel();
        assert!(d.may_use(big));
        d.use_(c).calm();
        assert_eq!(d.may_use(big), ok, "{first}");
    }
}

#[test]
fn neg_16_a_negator_answers_only_the_link_right_below() {
    let mut s = table();
    s.grave(1, "V4");
    let (d2, nope) = (s.hand(0, "DRAW2"), s.set(0, "NOPE"));
    let (bath, other) = (s.set(1, "XBATH"), s.set(1, "NOPE"));
    let mut d = s.duel();
    d.use_(d2);
    // DRAW2, XBATH của đối thủ, NOPE của mình: NOPE thứ hai chỉ vô hiệu NOPE thứ nhất.
    d.use_(bath).use_(nope).use_(other).calm();
    assert_eq!(d.live.p[0].hand.len(), 2, "DRAW2 vẫn rút");
    assert!(
        d.live.p[0].grave.contains(&d2),
        "XBATH giải trước khi DRAW2 xuống Mộ"
    );
}
#[test]
fn neg_3_negating_an_effect_leaves_a_face_up_continuous_card() {
    let mut s = table();
    let (e, mute) = (s.open(0, "RECHO"), s.set(1, "XMUTE2"));
    let mut d = s.duel();
    d.use_(e).use_(mute).calm();
    assert_eq!((d.zone(e), d.live.p[0].hand.len()), (Zone::Support, 0));
    assert!(d.may_use(e), "còn một lượt dùng");
}
#[test]
fn cost_1_the_target_is_chosen_after_the_cost() {
    // Chưa có mục tiêu trong Mộ thì chưa được trả phí; có rồi thì lá vừa bỏ cũng nhắm được.
    let mut s = table();
    let (c, _) = (s.hand(0, "RSWAP"), s.hand(0, "V4"));
    assert!(!s.duel().may_use(c));
    let mut s = table();
    let (c, v, _) = (s.hand(0, "RSWAP"), s.hand(0, "V4"), s.grave(0, "V6"));
    let mut d = s.duel();
    d.use_(c);
    if d.q().ask == Ask::Cost {
        d.take(v);
    }
    assert_eq!(d.q().ask, Ask::Target);
    d.take(v).calm();
    assert_eq!(d.zone(v), Zone::Hand);
}
#[test]
fn atk_17_a_face_down_monster_has_no_atk_to_read() {
    let mut s = table();
    let big = s.hand(0, "RBIG");
    s.wall(1, "V4", false);
    assert!(!s.duel().may_use(big));
}
#[test]
fn neg_6_a_negated_monster_still_works_from_the_gy() {
    let mut s = table();
    let (g, veil, shot) = (s.unit(0, "RGRAVE"), s.hand(1, "VEIL"), s.set(0, "WIPE"));
    let mut d = s.duel();
    while !d.may_use(veil) {
        if d.q().ask == Ask::Act {
            d.end(Stage::BattleStart);
        } else {
            d.pass();
        }
    }
    d.use_(veil).calm();
    d.use_(shot);
    while !d.may_use(g) {
        d.pass();
    }
    d.use_(g).calm();
    assert_eq!((d.zone(g), d.lp(0)), (Zone::Grave, 8500));
}
#[test]
fn neg_6_turning_face_down_ends_the_negation() {
    let mut s = table();
    let (q, veil, hide) = (s.unit(0, "RQUICK"), s.set(1, "CHALICE"), s.set(1, "BOOK"));
    let mut d = s.duel();
    d.use_(q).use_(veil);
    while !d.may_use(hide) {
        d.pass();
    }
    // Lá úp giải trước, nên lệnh vô hiệu không còn quái ngửa để bám.
    d.use_(hide).calm();
    assert_eq!(d.lp(0), 8500);
}
#[test]
fn turn_11_a_phase_effect_is_used_once_per_phase() {
    let mut s = table();
    let e = s.unit(0, "XENDMAY");
    let mut d = s.duel();
    d.end(Stage::End);
    // Hiệu ứng "trong End Phase" không ghi giới hạn vẫn chỉ dùng một lần mỗi lần tới End Phase (TURN-6).
    d.use_(e).calm();
    assert!(d.ask.is_none() || !d.can(Activate, e));
    assert_eq!(d.live.p[0].hand.len(), 1);
}
#[test]
fn sum_1_a_ritual_monster_cannot_be_normal_summoned_or_set() {
    let mut s = table();
    let r = s.hand(0, "RIT6");
    s.unit(0, "V4");
    let d = s.duel();
    assert!(!d.can(Summon, r) && !d.can(Set, r));
}

#[test]
fn st_16_a_set_continuous_trap_may_use_its_effect_as_it_is_flipped() {
    let start = || {
        let mut s = table();
        let (m, t) = (s.hand(0, "V4"), s.set(1, "RALARM"));
        let nope = s.set(0, "NOPE");
        let mut d = s.duel();
        d.go(Summon, m);
        (d, t, nope)
    };
    // Lật không hoặc lật kèm hiệu ứng: hai lựa chọn, mỗi lựa chọn một mắt xích.
    let (mut d, t, _) = start();
    let of = |d: &Duel| -> Vec<u8> {
        let opts = d.q().opts.iter();
        opts.filter(|o| o.card == Some(t)).map(|o| o.n).collect()
    };
    assert_eq!(of(&d), [0, 1]);
    let with = |d: &mut Duel| {
        let i = d
            .q()
            .opts
            .iter()
            .position(|o| o.card == Some(t) && o.n == 1);
        d.play(i.unwrap()).unwrap();
    };
    with(&mut d);
    assert_eq!(d.live.chain.len(), 1);
    d.calm();
    assert_eq!((d.live.c(t).up, d.lp(0)), (true, 7400));
    // Vô hiệu kích hoạt là vô hiệu chính lá bẫy: nó rời sân.
    let (mut d, t, nope) = start();
    let i = d
        .q()
        .opts
        .iter()
        .position(|o| o.card == Some(t) && o.n == 1);
    d.play(i.unwrap()).unwrap();
    d.use_(nope).calm();
    assert_eq!((d.zone(t), d.lp(0)), (Zone::Grave, 8000));
}
#[test]
fn ss_9_a_face_up_card_may_use_an_effect_again_in_the_chain() {
    let mut s = table();
    let (t, burn) = (s.open(1, "RPULSE"), s.hand(0, "DRAW2"));
    let mut d = s.duel();
    d.use_(burn).use_(t);
    while d.who() == 0 {
        d.pass();
    }
    d.use_(t).calm();
    assert_eq!(d.lp(0), 7800);
}

#[test]
fn turn_7_turn_10_main_phase_work_in_any_order_and_uses_stay_spent() {
    let mut s = table();
    let (a, b) = (s.hand(0, "V4"), s.hand(0, "V4B"));
    let (i, w) = (s.unit(0, "IGN"), s.unit(0, "W4"));
    let (one, two, burn) = (s.hand(0, "TD1"), s.hand(0, "HIT"), s.hand(0, "BURN"));
    let mut d = s.duel();
    d.go(Set, one).go(Turn, w).calm();
    d.use_(burn).calm();
    d.go(Summon, a).calm();
    d.use_(i).calm();
    d.go(Set, two);
    assert!(d.idle() && !d.can(Summon, b) && !d.may_use(i) && !d.can(Turn, w));
    d.end(Stage::BattleStart).calm();
    d.end(Stage::BattleEnd).calm();
    assert_eq!(d.live.stage, Stage::Main2);
    assert!(!d.can(Summon, b) && !d.can(Set, b) && !d.may_use(i) && !d.can(Turn, w));
}
#[test]
fn trg_21_if_so_needs_the_first_part_to_happen() {
    let run = |foe: &str| {
        let mut s = table();
        let (r, f) = (s.hand(0, "REAP"), s.unit(1, foe));
        let mut d = s.duel();
        aim(&mut d, r, f);
        (d.zone(f), d.lp(0))
    };
    assert_eq!(run("V4"), (Zone::Grave, 9500));
    assert_eq!(run("SAVED"), (Zone::Monster, 8000));
}
#[test]
fn trg_23_also_does_whatever_part_is_possible() {
    let mut s = table();
    let h = s.hand(0, "HALFWAY");
    let mut d = s.duel();
    assert!(d.may_use(h), "không có quái để phá thì vẫn rút được");
    d.use_(h).calm();
    assert_eq!(d.held(0), 1);
}
#[test]
fn trg_24_two_steps_without_a_link_word_are_refused() {
    let row = |mid: &str| {
        let text = format!(
            r#"{{"code":"X","name":"X","type":"spell","theme":"T","fx":[{{"kind":"activate","do":[{{"draw":1}},{mid}{{"gain":100}}]}}]}}"#
        );
        read(&text).is_ok()
    };
    assert!(row(r#""also","#) && !row(""));
}
#[test]
fn cost_3_a_cost_is_not_an_effect() {
    // Bị bỏ bởi hiệu ứng thì lên tiếng.
    let mut s = table();
    let (p, r) = (s.hand(0, "PITCH"), s.hand(0, "RSENT"));
    let mut d = s.duel();
    d.use_(p);
    if d.q().ask == Ask::Pick {
        d.take(r);
    }
    assert!(d.zone(r) == Zone::Grave && d.may_use(r));
    // Bị bỏ để trả phí thì không.
    let mut s = table();
    let (p, r) = (s.hand(0, "SHY"), s.hand(0, "RSENT"));
    let mut d = s.duel();
    d.use_(p);
    if d.q().ask == Ask::Cost {
        d.take(r);
    }
    assert!(d.zone(r) == Zone::Grave && !d.may_use(r));
}
#[test]
fn cost_4_a_normal_spell_spent_as_a_cost_still_resolves_and_a_lasting_one_does_not() {
    let run = |code: &str| {
        let mut s = table();
        let (a, f) = (s.hand(0, code), s.hand(0, "RFUEL"));
        let mut d = s.duel();
        d.use_(a).use_(f);
        if d.q().ask == Ask::Cost {
            d.take(a);
        }
        d.calm();
        assert_eq!(d.zone(a), Zone::Grave);
        (d.lp(0), d.held(0))
    };
    assert_eq!(run("DRAW2"), (8100, 2));
    assert_eq!(run("ENTRY"), (8100, 0), "ENTRY rời sân thì không hồi 1000");
}
#[test]
fn tgt_2_a_choice_without_target_is_made_at_resolution() {
    let mut s = table();
    let (g, x, t) = (s.hand(0, "XGRAB"), s.unit(1, "GLASS"), s.set(1, "TD1"));
    let mut d = s.duel();
    d.use_(g);
    assert!(
        d.who() == 1 && d.may_use(t),
        "đối thủ đáp trước khi biết chọn con nào"
    );
    d.pass();
    if d.q().ask == Ask::Pick {
        d.take(x);
    }
    assert_eq!(
        d.live.c(x).ctrl,
        0,
        "không chọn làm mục tiêu nên GLASS không cản"
    );
}
#[test]
fn move_1_only_destroying_is_destroying() {
    let run = |spell: &str, foe: bool| {
        let mut s = table();
        s.open(0, "RFELL");
        let v = s.unit(if foe { 1 } else { 0 }, "V4");
        let c = s.hand(0, spell);
        let mut d = s.duel();
        d.use_(c);
        if d.ask.as_ref().is_some_and(|a| a.ask == Ask::Target) {
            d.take(v);
        }
        d.calm();
        assert_ne!(d.zone(v), Zone::Monster);
        d.lp(0)
    };
    assert_eq!(run("WIPE", true), 8100);
    assert_eq!(run("STRIP", true), 8000);
    assert_eq!(run("XTUCK", true), 8000);
    // Hiến tế để gọi.
    let mut s = table();
    s.open(0, "RFELL");
    let (v, big) = (s.unit(0, "V4"), s.hand(0, "V6"));
    let mut d = s.duel();
    d.go(Summon, big);
    if d.q().ask == Ask::Tribute {
        d.take(v);
        d.go(Slot, None);
    }
    d.calm();
    assert_eq!(
        (d.zone(v), d.zone(big), d.lp(0)),
        (Zone::Grave, Zone::Monster, 8000)
    );
}
#[test]
fn move_10_a_replaced_destruction_starts_no_chain_and_happens_to_nobody() {
    let mut s = table();
    s.open(0, "RFELL");
    let (h, v) = (s.set(0, "HIT"), s.unit(1, "SAVED"));
    let mut d = s.duel();
    aim(&mut d, h, v);
    assert!(d.idle() && d.zone(v) == Zone::Monster && d.lp(0) == 8000);
}
#[test]
fn zone_1_five_places_each_and_two_shared() {
    let s = table();
    for seat in 0..2 {
        assert_eq!(s.gaps(seat, Zone::Monster).len(), 5);
        assert_eq!(s.gaps(seat, Zone::Support).len(), 5);
    }
    let mut s = table();
    let x = s.extra(0, "SYN6");
    assert_eq!(s.spots(0, x, &[]), [0, 1, 2, 3, 4, 5, 6]);
}
#[test]
fn zone_6_the_next_extra_monster_may_take_either_free_extra_zone() {
    let mut s = table();
    let (old, new) = (s.extra(0, "SYN4"), s.extra(0, "LINK1"));
    s.mv(old, Zone::Monster, 5, Why::Rule);
    assert_eq!(s.spots(0, new, &[]), [0u8; 0], "ô Extra kia chưa được dùng");
    assert_eq!(s.spots(0, new, &[old]), [5, 6]);
    assert_eq!(s.spots(1, new, &[]), [6], "đối thủ còn một ô");
}
#[test]
fn st_11_an_equip_card_without_its_monster_is_not_destroyed_by_an_effect() {
    for (watch, gain) in [("RHURT", 0), ("RFELL", 100)] {
        let mut s = table();
        s.open(0, watch);
        let v = s.unit(1, "V4");
        let (e, b) = (s.gear(1, "EQ", v), s.set(0, "BOOK"));
        let mut d = s.duel();
        aim(&mut d, b, v);
        assert_eq!((d.zone(e), d.lp(0)), (Zone::Grave, 8000 + gain), "{watch}");
    }
}
/// Đúng ca DB 20771: quái mượn từ ô Extra phải về ô chính, mà ô chính đã đầy.
#[test]
fn ctrl_2_a_borrowed_monster_with_no_way_back_is_not_destroyed_by_an_effect() {
    for (watch, gain) in [("RHURT", 0), ("RFELL", 100)] {
        let mut s = table();
        s.open(0, watch);
        let v = s.extra(1, "SYN4");
        s.mv(v, Zone::Monster, 5, Why::Rule);
        for _ in 0..5 {
            s.unit(1, "GLASS");
        }
        let t = s.hand(0, "TAKE");
        let mut d = s.duel();
        aim(&mut d, t, v);
        assert_eq!(d.live.c(v).ctrl, 0);
        d.turn();
        assert_eq!((d.zone(v), d.lp(0)), (Zone::Grave, 8000 + gain), "{watch}");
    }
}
#[test]
fn atk_13_a_given_boost_stays_when_the_giver_is_negated() {
    let mut s = table();
    let (g, v, c) = (s.unit(0, "RGIFT"), s.unit(0, "V4"), s.set(0, "CHALICE"));
    let mut d = s.duel();
    aim(&mut d, g, v);
    aim(&mut d, c, g);
    assert_eq!(d.atk(v), 2000);
}
#[test]
fn atk_14_a_boost_given_only_to_itself_stops_when_it_is_negated() {
    let mut s = table();
    let (g, c) = (s.unit(0, "RSELF"), s.set(0, "CHALICE"));
    let mut d = s.duel();
    d.use_(g).calm();
    assert_eq!(d.atk(g), 1500);
    aim(&mut d, c, g);
    assert_eq!(d.atk(g), 1400, "mất 500, còn 400 của CHALICE");
}
#[test]
fn info_1_info_4_graves_are_open_and_a_shown_hand_is_hidden_again() {
    let mut s = table();
    let p = s.hand(0, "PEEK");
    for c in ["V3", "V4"] {
        s.grave(1, c);
        s.hand(1, c);
    }
    let ids = ["V3", "V4"].map(|c| i32::from(cards().print(c)));
    let mut d = s.duel();
    assert_eq!(d.view(0).sides[1].hand, [HIDDEN; 2]);
    d.use_(p);
    let mut seen: Vec<i32> = d
        .view(0)
        .events
        .iter()
        .filter(|e| e.kind == "shown")
        .map(|e| e.card.id)
        .collect();
    seen.sort_unstable();
    assert_eq!(seen, ids);
    d.calm();
    let (mine, theirs) = (d.view(0), d.view(1));
    assert_eq!(mine.sides[1].hand, [HIDDEN; 2]);
    assert_eq!(mine.sides[1].grave, ids);
    assert_eq!(mine.sides[1].grave, theirs.sides[1].grave);
    assert_eq!(mine.sides[0].lp, theirs.sides[0].lp);
}
/// DB 209: lá Sân cũ xuống Mộ trước khi lá mới kích hoạt, và đó không phải là bị phá.
#[test]
fn st_8_a_new_field_spell_sends_the_old_one_away_without_destroying_it() {
    for set in [false, true] {
        let mut s = table();
        s.open(0, "RFELL");
        let (old, new) = (s.open(0, "FIELD"), s.hand(0, "FIELD"));
        let theirs = s.open(1, "FIELD");
        s.set(1, "TD1");
        let mut d = s.duel();
        d.go(if set { Set } else { Activate }, new);
        assert_eq!((d.zone(old), d.zone(new)), (Zone::Grave, Zone::Ground));
        d.calm();
        assert_eq!((d.zone(new), d.zone(theirs)), (Zone::Ground, Zone::Ground));
        assert_eq!(d.lp(0), 8000);
    }
}
/// DB 22612: "công gốc" là công gốc đang có, không phải số in trên lá.
#[test]
fn atk_9_doubling_the_original_reads_the_original_in_force() {
    assert_eq!(after(&["RBASE", "XTWICE"]).0, 2000);
    assert_eq!(after(&["RBASE", "DOUBLE"]).0, 2000);
}
/// Theo ocgcore: trang bị chưa gắn được vào quái nào thì xuống Mộ, phép duy trì thì ở lại sân.
#[test]
fn neg_3_an_equip_spell_whose_effect_is_negated_goes_to_the_grave() {
    let mut s = table();
    let (v, e, n) = (s.unit(0, "V4"), s.hand(0, "EQ"), s.set(1, "RVOID"));
    let mut d = s.duel();
    d.use_(e);
    if d.ask.as_ref().is_some_and(|a| a.ask == Ask::Target) {
        d.take(v);
    }
    d.use_(n).calm();
    assert_eq!((d.zone(e), d.zone(v)), (Zone::Grave, Zone::Monster));
    assert_eq!(d.atk(v), 1500);
}
