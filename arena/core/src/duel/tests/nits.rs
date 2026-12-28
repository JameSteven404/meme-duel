//! Lỗi luật nhẹ trong LOI-DA-DOI-CHIEU.md, sửa ngày 28/12/2026. Lá thật trước, lá thử sau vì kho chưa có lá nào đụng tới.
use super::content::all;
use super::defects::{bench, made};
use super::play::table;
use crate::duel::*;

/// Dùng lần lượt các hiệu ứng trong `uses`, chọn mục tiêu theo `aims`, còn lại bỏ qua. Dừng khi người đang lượt rảnh và hết việc.
fn flow(d: &mut Duel, uses: &[(Uid, u8)], aims: &[Uid]) {
    let mut left = uses.to_vec();
    for _ in 0..400 {
        let Some(q) = d.ask.clone() else { return };
        let hit = left.first().and_then(|(u, n)| {
            q.opts.iter().position(|o| {
                o.act == Act::Activate && o.card == Some(*u) && (*n == 9 || o.n == *n)
            })
        });
        let aim = || {
            aims.iter()
                .find_map(|a| {
                    q.opts
                        .iter()
                        .position(|o| o.act == Act::Card && o.card == Some(*a))
                })
                .unwrap_or(0)
        };
        let i = match (q.ask, hit) {
            (Ask::Act | Ask::Respond | Ask::Trigger | Ask::Order, Some(i)) => {
                left.remove(0);
                i
            }
            (Ask::Act, None) => break,
            (Ask::Respond | Ask::Trigger, None) => d.find(Act::Pass, None).unwrap(),
            (Ask::Replay, _) => break,
            _ => aim(),
        };
        d.play(i).unwrap();
    }
    assert!(left.is_empty(), "chưa dùng được {left:?}: {:?}", d.ask);
}
fn real() -> State {
    bench(all(), "PT1", 3, 0)
}
/// Bộ thử: fixtures + extra + dòng riêng.
fn mix(extra: &str) -> &'static Rules {
    made(&[include_str!("extra.jsonl"), extra].join("\n"))
}
fn card(code: &str, ty: &str, rest: &str) -> String {
    let mon = if ty == "effect" {
        r#""level":4,"atk":1500,"def":1111,"#
    } else {
        ""
    };
    format!(r#"{{"code":"{code}","name":"{code}","type":"{ty}","theme":"T",{mon}{rest}}}"#)
}

// ---- lá thật ----
/// Bẫy tay đã úp xuống sân, hoặc phép nhanh dùng ở lượt mình, chỉ được mời một lần cho mỗi việc nó đáp.
#[test]
fn a_hand_trap_offers_each_answer_once() {
    let offers = |d: &Duel, u: Uid| -> Vec<u8> {
        let o = d.q().opts.iter();
        o.filter(|o| o.act == Act::Activate && o.card == Some(u))
            .map(|o| o.n)
            .collect()
    };
    for code in ["N14", "F1-7", "PT19"] {
        for (set, want) in [(true, 0), (false, 1)] {
            let mut s = real();
            let u = if set { s.set(1, code) } else { s.hand(1, code) };
            // Phép thường của ghế 0 để có việc mà đáp.
            let c = s.hand(0, "CK-11");
            let mut d = s.duel();
            d.use_(c);
            while d.who() == 0 {
                d.pass();
            }
            let twins = if code == "N14" { 1 + 2 * want } else { want };
            assert_eq!(offers(&d, u), [twins], "{code} úp: {set}");
        }
    }
    for code in ["PN8", "Q6", "PK7", "Q12"] {
        for (set, want) in [(true, 0), (false, 1)] {
            let mut s = real();
            let a = s.unit(0, "AH-01");
            let u = if set { s.set(1, code) } else { s.hand(1, code) };
            let mut d = s.duel();
            d.hit(a, None);
            while d.who() == 0 {
                d.pass();
            }
            assert_eq!(offers(&d, u), [want], "{code} úp: {set}");
        }
    }
}
/// POS-7: quái Link không có thủ, nên hiệu ứng tăng thủ không để lại gì trên nó.
#[test]
fn a_link_monster_gains_no_def() {
    let mut s = real();
    s.open(0, "AH-14");
    let (l, m) = (s.unit(0, "AH-E2"), s.unit(0, "AH-01"));
    s.settle();
    let def = |u: Uid| s.stats(u).def;
    assert_eq!((def(l), def(m)), (0, s.row(m).def + 250));
    assert!(!s.has(l, |g| matches!(g, Give::Def(_))));
}
/// ATK-14, DB 18191: phần quái tự tăng cho mình mất hẳn khi nó bị vô hiệu, hết vô hiệu cũng không có lại.
#[test]
fn a_self_boost_lost_to_negation_stays_lost() {
    // Sang Main Phase 1 của lượt sau, để việc bắt buộc ở Standby Phase chạy xong.
    let next = |d: &mut Duel| {
        d.turn();
        while !(d.idle() && d.live.stage == Stage::Main1) {
            let on = |o: &Opt| matches!(o.act, Act::Go(_) | Act::Pass);
            let i = d.q().opts.iter().position(on).unwrap();
            d.play(i).unwrap();
        }
    };
    let mut s = bench(all(), "PT1", 2, 1);
    let (m, mute) = (s.unit(0, "AH-07"), s.hand(1, "PT28"));
    let mut d = s.duel();
    next(&mut d);
    assert_eq!(d.atk(m), 600);
    next(&mut d);
    flow(&mut d, &[(mute, 0)], &[m]);
    assert_eq!(d.atk(m), 0);
    next(&mut d);
    // Chỉ còn lần tăng của Standby Phase vừa rồi.
    assert_eq!(d.atk(m), 600);
}
/// DB 14027, 12317, 21076: quái Extra Deck "về tay" thì vào Extra Deck, nên phần "nếu làm được" không chạy.
#[test]
fn an_extra_deck_monster_never_counts_as_back_in_hand() {
    for code in ["CP44", "Q3"] {
        for (who, drawn) in [("PT1", 1), ("AH-E1", 0)] {
            let mut s = real();
            let (m, c) = (s.unit(0, who), s.hand(0, code));
            let mut d = s.duel();
            let n = d.live.p[0].deck.len();
            flow(&mut d, &[(c, 0)], &[m]);
            assert_eq!(n - d.live.p[0].deck.len(), drawn, "{code} với {who}");
            let home = if drawn == 1 { Zone::Hand } else { Zone::Extra };
            assert_eq!(d.zone(m), home);
        }
    }
}
/// FET-13: hết bài trên tay thì khoảng dừng ở Main Phase không được nói bộ phụ có gọi được gì không.
#[test]
fn an_empty_hand_does_not_reveal_the_extra_deck() {
    let seen = |code: &str| {
        let mut s = bench(all(), "PT1", 1, 0);
        (s.decoy, s.win, s.p[0].normal) = (true, Win::Fast(1), 0);
        for c in ["PT17", "MM-11"] {
            let u = s.unit(0, c);
            s.m(u).placed = 1;
        }
        s.extra(0, code);
        s.hand(1, "PT1");
        let mut d = s.duel();
        while d.who() == 1 && d.q().ask == Ask::Respond && d.live.win == Win::Fast(1) {
            d.pass();
        }
        serde_json::to_string(&d.view(1)).unwrap()
    };
    assert_eq!(seen("MM-E1"), seen("TL-E3"));
}
/// DMG-17: mọi đường đọc đều thấy chỉ số lúc tính sát thương.
#[test]
fn a_beaten_monster_reads_the_same_everywhere() {
    let mut s = real();
    let (a, v) = (s.unit(0, "CE1-BR1"), s.unit(1, "TN1"));
    s.settle();
    let mut d = s.duel();
    d.hit(a, Some(v));
    while d.live.c(v).marked.is_none() {
        d.pass();
    }
    assert_eq!(
        (d.live.stats(v).atk, d.live.look(v, true).atk),
        (1500, 1500)
    );
}
/// Hiệu ứng kết thúc Battle Phase cũng ghi mốc vào bước cuối, đúng một lần.
#[test]
fn an_effect_that_ends_the_battle_logs_the_battle_end() {
    let mut s = real();
    let (a, q) = (s.unit(0, "AH-01"), s.set(1, "Q4"));
    let mut d = s.duel();
    d.hit(a, None);
    flow(&mut d, &[(q, 0)], &[]);
    let n = |to: Stage| d.past.iter().filter(|n| n.fact == Fact::Enter(to)).count();
    assert_eq!((n(Stage::BattleEnd), n(Stage::Main2)), (1, 1));
}
/// TURN-2: lượt rút đầu lượt không phải hiệu ứng.
#[test]
fn the_normal_draw_is_not_an_effect() {
    let drawn = |d: &Duel| -> Vec<Why> {
        let all = d.past.iter().filter_map(|n| match n.fact {
            Fact::Moved {
                from: Zone::Deck,
                to: Zone::Hand,
                why,
            } => Some(why),
            _ => None,
        });
        all.collect()
    };
    let mut s = table();
    let c = s.hand(0, "DRAW2");
    let mut d = s.duel();
    d.use_(c).calm();
    assert_eq!(drawn(&d), [Why::Effect; 2]);
    d.turn();
    assert_eq!(drawn(&d)[2..], [Why::Rule]);
}

// ---- lá thử ----
/// TURN-6: lệnh cấm hết hạn ở End Phase thì hiệu ứng bắt buộc của chặng đó được xét lại.
#[test]
fn a_ban_that_ends_reopens_the_end_phase() {
    let mut s = table();
    s.unit(0, "XENDMUST");
    let no = No::Activate(Filter {
        at: vec![Zone::Monster],
        ..Filter::default()
    });
    s.bars.push(Bar {
        seat: 0,
        no,
        until: Until::EndPhase,
        turn: s.turn,
    });
    let mut d = s.duel();
    d.turn();
    assert_eq!(d.lp(0), 8300);
}
/// Úp quái bằng hiến tế vẫn là người đó hiến tế.
#[test]
fn a_tribute_set_names_who_tributed() {
    let mut s = table();
    let (_, boss) = (s.unit(0, "V4"), s.hand(0, "V6"));
    let mut d = s.duel();
    d.go(Act::Set, boss).calm();
    let by: Vec<_> = d
        .past
        .iter()
        .filter(|n| matches!(n.fact, Fact::Used(_)))
        .map(|n| n.by)
        .collect();
    assert_eq!(by, [Some(0)]);
}
/// MOVE-7: nguyên liệu rời sân cùng lúc, chọn lá nào trước cũng ghi cùng một số.
#[test]
fn materials_keep_the_stats_they_left_with() {
    let mut out = vec![];
    for swap in [false, true] {
        let mut s = real();
        let (a, b) = (s.unit(0, "LL22"), s.unit(0, "LL2"));
        let l = s.extra(0, "TL-E2");
        s.settle();
        let mut d = s.duel();
        d.play(d.find(Act::Link, Some(l)).unwrap()).unwrap();
        while d.q().ask == Ask::Material {
            let x = if swap { [b, a] } else { [a, b] };
            let u = *x.iter().find(|u| d.can(Act::Card, **u)).unwrap();
            d.take(u);
        }
        while matches!(d.q().ask, Ask::Slot) {
            d.play(0).unwrap();
        }
        d.calm();
        let left =
            |n: &&Note| matches!(n.fact, Fact::Moved { .. }) && n.card.is_some_and(|c| c.uid == b);
        out.extend(d.past.iter().filter(left).map(|n| n.was.unwrap().atk));
    }
    assert_eq!(out, [1300, 1300]);
}
/// MOVE-7.
#[test]
fn cards_destroyed_together_keep_their_stats() {
    let mut out = vec![];
    for swap in [false, true] {
        let mut s = table();
        let two = if swap {
            ["V4", "BANNER"]
        } else {
            ["BANNER", "V4"]
        };
        let u = two.map(|c| s.unit(1, c));
        let v = u[usize::from(!swap)];
        s.settle();
        let w = s.hand(0, "WIPE");
        let mut d = s.duel();
        flow(&mut d, &[(w, 0)], &[]);
        out.extend(
            d.past
                .iter()
                .filter(|n| {
                    matches!(n.fact, Fact::Moved { .. }) && n.card.is_some_and(|c| c.uid == v)
                })
                .map(|n| n.was.unwrap().atk),
        );
    }
    assert_eq!(out, [1800, 1800]);
}
/// BAT-7, DB 12911.
#[test]
fn a_monster_that_came_and_went_still_makes_a_replay() {
    let mut s = table();
    s.p[0].lp = 1000;
    let (a, v) = (s.unit(0, "V4"), s.unit(1, "V8"));
    let (g, c, w) = (s.hand(0, "XGRAB"), s.set(1, "CALL"), s.grave(1, "V3"));
    let mut d = s.duel();
    d.hit(a, Some(v));
    flow(&mut d, &[(g, 0), (c, 0)], &[w]);
    assert_eq!(
        d.ask.as_ref().map(|q| q.ask),
        Some(Ask::Replay),
        "{:?}",
        d.winner()
    );
}
/// BAT-20.
#[test]
fn an_equal_fight_is_judged_for_both_at_once() {
    let r = mix(&card("AMUTE", "effect", r#""fx":[{"kind":"static","do":[{"give":{"to":{"all":{"side":"theirs","face":"up"}},"give":["negated"]}}]}]"#).replace("1500", "1000"));
    let mut out = vec![];
    for flip in [false, true] {
        let mut s = bench(r, "V6", 3, 0);
        let two = if flip {
            ["STEEL", "AMUTE"]
        } else {
            ["AMUTE", "STEEL"]
        };
        let (a, v) = (s.unit(0, two[0]), s.unit(1, two[1]));
        let mut d = s.duel();
        d.hit(a, Some(v)).calm();
        out.push((d.zone(a), d.zone(v)));
    }
    assert_eq!(out, [(Zone::Grave, Zone::Grave); 2]);
}
/// ATK-6, DB 7944.
#[test]
fn a_new_original_atk_wipes_the_old_becomes() {
    let r = mix(&[card("ASWAP", "quick", r#""fx":[{"kind":"activate","target":[{"of":{"face":"up"}}],"do":[{"give":{"to":"target","give":["swapped"],"until":"forever"}}]}]"#),
        card("ABASE", "quick", r#""fx":[{"kind":"activate","target":[{"of":{"face":"up"}}],"do":[{"give":{"to":"target","give":[{"original_atk":1000}],"until":"turn_end"}}]}]"#)].join("\n"));
    let mut s = bench(r, "V6", 3, 0);
    let v = s.unit(0, "V4");
    let (a, b) = (s.hand(0, "ASWAP"), s.hand(0, "ABASE"));
    let mut d = s.duel();
    flow(&mut d, &[(a, 0)], &[v]);
    let x = d.atk(v);
    flow(&mut d, &[(b, 0)], &[v]);
    let y = d.atk(v);
    d.turn();
    assert_eq!((x, y, d.atk(v)), (1200, 1000, 1500));
}
/// ATK-4: "trở thành" đã chứa sẵn phần cộng có trước, nên bảng trạng thái không kể lại. Phần cộng vào sau vẫn kể.
#[test]
fn the_field_skips_gains_that_a_later_becomes_holds() {
    let r = mix(&[card("AFLAG", "effect", r#""fx":[{"kind":"static","do":[{"give":{"to":{"all":{"side":"mine","other":true}},"give":[{"atk":300},{"def":200}]}}]}]"#),
        card("AIS", "quick", r#""fx":[{"kind":"activate","target":[{"of":{"face":"up"}}],"do":[{"give":{"to":"target","give":[{"atk_is":1000}],"until":"turn_end"}}]}]"#),
        card("DIS", "quick", r#""fx":[{"kind":"activate","target":[{"of":{"face":"up"}}],"do":[{"give":{"to":"target","give":[{"def_is":700}],"until":"turn_end"}}]}]"#)].join("\n"));
    let mut s = bench(r, "V6", 3, 0);
    let v = s.unit(0, "V4");
    s.unit(0, "AFLAG");
    s.settle();
    let (is, late) = (s.hand(0, "AIS"), s.hand(0, "AFLAG"));
    let def_is = s.hand(0, "DIS");
    let mut d = s.duel();
    let told = |d: &Duel| -> Vec<String> {
        let all = d.live.marks(v);
        all.into_iter().map(|m| m.text).collect()
    };
    let (atk, def) = ("Được +300 công", "Được +200 thủ");
    assert_eq!((d.atk(v), told(&d)), (1800, vec![atk.into(), def.into()]));
    flow(&mut d, &[(is, 0)], &[v]);
    let fixed = "Có công thành 1000";
    assert_eq!((d.atk(v), told(&d)), (1000, vec![fixed.into(), def.into()]));
    flow(&mut d, &[(def_is, 0)], &[v]);
    let wall = "Có thủ thành 700";
    assert_eq!(told(&d), [fixed, wall]);
    d.go(Act::Summon, late).play(0).unwrap();
    d.calm();
    let want = [fixed, wall, atk, def].map(String::from);
    assert_eq!((d.atk(v), told(&d)), (1300, want.to_vec()));
}
/// ATK-7: "trở thành" của hiệu ứng duy trì không nuốt phần cộng có trước, nên bảng trạng thái vẫn kể.
#[test]
fn a_lasting_becomes_keeps_the_gains_before_it() {
    let still = |code, give| {
        card(
            code,
            "effect",
            &format!(
                r#""fx":[{{"kind":"static","do":[{{"give":{{"to":{{"all":{{"side":"mine","other":true}}}},"give":[{give}]}}}}]}}]"#
            ),
        )
    };
    let r = mix(&[
        still("AFLAG", r#"{"atk":300}"#),
        still("AIS", r#"{"atk_is":2000}"#),
    ]
    .join("\n"));
    let mut s = bench(r, "V6", 3, 0);
    let v = s.unit(0, "V4");
    for code in ["AFLAG", "AIS"] {
        s.unit(0, code);
        s.settle();
    }
    let told: Vec<String> = s.marks(v).into_iter().map(|m| m.text).collect();
    assert_eq!(s.stats(v).atk, 2300);
    assert_eq!(told, ["Được +300 công", "Có công thành 2000"]);
}
/// ZONE-6.
#[test]
fn a_waiting_summon_already_holds_its_extra_zone() {
    let r = mix(&card(
        "AFUSE",
        "quick",
        r#""fx":[{"kind":"activate","do":[{"fuse":{"of":{},"with":{"side":"mine","at":["hand","monster"]}}}]}]"#,
    ));
    let mut s = bench(r, "V6", 3, 0);
    s.unit(0, "W4");
    s.hand(0, "V3");
    s.hand(0, "V4");
    let f = s.hand(0, "AFUSE");
    let (l, fus) = (s.extra(0, "LINK1"), s.extra(0, "FUS6"));
    let w = s.unit(1, "XWARD");
    s.hand(0, "GUARD");
    let g = s.unit(0, "GUARD");
    let mut d = s.duel();
    d.play(d.find(Act::Link, Some(l)).unwrap()).unwrap();
    let mut left = vec![w, g, f];
    while !d.idle() {
        let q = d.q().clone();
        match q.ask {
            Ask::Respond | Ask::Trigger if left.first().is_some_and(|u| d.may_use(*u)) => {
                let u = left.remove(0);
                d.play(d.find(Act::Activate, Some(u)).unwrap()).unwrap();
            }
            Ask::Respond | Ask::Trigger => _ = d.pass(),
            Ask::Slot => {
                let i = q
                    .opts
                    .iter()
                    .position(|o| o.act == Act::Slot && o.n >= 5)
                    .unwrap_or(0);
                d.play(i).unwrap();
            }
            Ask::Material => {
                let i = q
                    .opts
                    .iter()
                    .position(|o| o.card.is_some_and(|u| u != g))
                    .unwrap_or(0);
                d.play(i).unwrap();
            }
            _ => _ = d.play(0),
        }
    }
    assert!(left.is_empty(), "{left:?}");
    let at = |u| (d.zone(u), d.live.c(u).slot);
    let two =
        at(l).0 == Zone::Monster && at(fus).0 == Zone::Monster && at(l).1 >= 5 && at(fus).1 >= 5;
    assert_eq!(at(fus).0, Zone::Monster);
    assert!(!two, "{:?} {:?}", at(l), at(fus));
}
/// SUM-12.
#[test]
fn a_tribute_paid_as_cost_frees_its_zone() {
    let r = mix(&card(
        "ARITE",
        "rite",
        r#""fx":[{"kind":"activate","cost":[{"tribute":{"pick":{"of":{"side":"mine","card":"V4"}}}}],"do":[{"rite_summon":{"of":{"side":"mine","at":["hand"],"card":"RIT6"},"with":{"side":"mine","at":["hand"]}}}]}]"#,
    ));
    let mut s = bench(r, "V6", 3, 0);
    for c in ["V4", "V3", "V3", "V3", "V3"] {
        s.unit(0, c);
    }
    s.hand(0, "RIT6");
    s.hand(0, "V6");
    let c = s.hand(0, "ARITE");
    assert!(s.duel().may_use(c));
}
/// TRG-9, DB 24157.
#[test]
fn a_face_down_monster_hears_nothing() {
    let r = mix(&card(
        "AMINE",
        "effect",
        r#""fx":[{"kind":"trigger","from":["monster"],"on":{"destroyed":{"of":{"side":"mine","class":"monster"}}},"do":[{"draw":1}]}]"#,
    ));
    let mut s = bench(r, "V6", 3, 0);
    let (m, v, h) = (s.wall(0, "AMINE", false), s.unit(0, "V4"), s.set(0, "HIT"));
    let mut d = s.duel();
    d.use_(h).take(v);
    while !d.idle() {
        assert!(!d.may_use(m));
        d.pass();
    }
}
/// NEG-12, DB 14668.
#[test]
fn adding_every_copy_is_a_search() {
    let r = mix(&card(
        "AALL",
        "spell",
        r#""fx":[{"kind":"activate","do":[{"to_hand":{"all":{"side":"mine","at":["deck"],"card":"V4"}}}]}]"#,
    ));
    let mut s = bench(r, "V6", 3, 0);
    s.deck(0, "V4");
    let (c, ash) = (s.hand(0, "AALL"), s.hand(1, "ASH"));
    let mut d = s.duel();
    d.use_(c);
    assert!(
        d.who() == 1 && d.may_use(ash),
        "ASH không được mời, phép đã giải xong"
    );
}
/// INFO-9.
#[test]
fn no_going_back_after_seeing_a_hidden_card() {
    let r = mix(&card(
        "APEEK",
        "spell",
        r#""fx":[{"kind":"activate","do":[{"destroy":{"pick":{"of":{"side":"theirs","face":"down"}}}},"then",{"destroy":{"pick":{"of":{"side":"theirs","face":"down"}}}}]}]"#,
    ));
    let mut s = bench(r, "V6", 3, 0);
    let v = s.wall(1, "V3", false);
    s.wall(1, "V4", false);
    s.wall(1, "V4B", false);
    let c = s.hand(0, "APEEK");
    let mut d = s.duel();
    d.use_(c);
    while d.q().ask == Ask::Respond {
        d.pass();
    }
    d.take(v);
    assert_eq!((d.q().ask, d.zone(v)), (Ask::Pick, Zone::Grave));
    assert!(d.find(Act::Back, None).is_none());
}
#[test]
fn a_card_both_players_pick_is_hit_once() {
    let r = mix(&card(
        "ABOTH",
        "spell",
        r#""fx":[{"kind":"activate","do":[{"destroy":{"pick":{"by":"both","of":{}}}}]}]"#,
    ));
    let mut s = bench(r, "V6", 3, 0);
    let v = s.unit(1, "SAVED");
    let c = s.hand(0, "ABOTH");
    let mut d = s.duel();
    flow(&mut d, &[(c, 0)], &[v]);
    assert_eq!(d.zone(v), Zone::Monster);
}
/// Gỡ dấu không có thì phần "nếu làm được" không chạy.
#[test]
fn removing_a_missing_counter_fails() {
    let r = mix(&card(
        "ACNT",
        "effect",
        r#""fx":[{"kind":"quick","limit":{"use":2},"do":[{"counter":{"on":"this","name":"Dấu","n":-1}},"if_so",{"damage":500}]}]"#,
    ));
    let mut s = bench(r, "V6", 3, 0);
    let a = s.unit(0, "ACNT");
    let o = s.obj(a);
    s.counters.push((o, "Dấu".into(), 1));
    let mut d = s.duel();
    flow(&mut d, &[(a, 0), (a, 0)], &[]);
    assert_eq!(d.lp(1), 7500);
}
/// DB 23950, 24283: một lần bị phá dùng hết mọi lá chắn đang có.
#[test]
fn one_destruction_spends_every_shield() {
    for gear in [false, true] {
        let mut s = bench(all(), "PT1", 2, 1);
        let (a, v) = (s.unit(0, "BR-01"), s.unit(1, "PT1"));
        let mut uses = vec![(s.hand(1, "LK-15"), 0)];
        if gear {
            s.gear(1, "PN15", v);
        } else {
            uses.push((s.hand(1, "MM-15"), 0));
        }
        let mut d = s.duel();
        flow(&mut d, &uses, &[v]);
        d.turn().calm();
        d.hit(a, Some(v)).calm();
        assert_eq!(d.zone(v), Zone::Monster, "đòn đầu, trang bị {gear}");
        d.hit(a, Some(v)).calm();
        assert_eq!(d.zone(v), Zone::Grave, "đòn hai, trang bị {gear}");
    }
}
/// POS-7: lệnh vừa hoán đổi vừa tăng công thì quái Link chỉ nhận phần tăng công.
#[test]
fn a_link_monster_is_never_swapped() {
    let r = mix(&card(
        "AMIX",
        "spell",
        r#""fx":[{"kind":"activate","target":[{"of":{"face":"up"}}],"do":[{"give":{"to":"target","give":["swapped",{"atk":500}],"until":"turn_end"}}]}]"#,
    ));
    let mut s = bench(r, "V6", 3, 0);
    let (l, c) = (s.unit(0, "LINK1"), s.hand(0, "AMIX"));
    let mut d = s.duel();
    let was = d.atk(l);
    flow(&mut d, &[(c, 0)], &[l]);
    assert_eq!(d.atk(l), was + 500);
}
