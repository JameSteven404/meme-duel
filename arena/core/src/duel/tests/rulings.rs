//! Lỗi luật tìm ra trong đợt soi đêm 28/12/2026, dựng lại bằng lá thật.
use super::defects::{bench, made};
use super::sweep::{flow, real};
use crate::duel::*;

/// ATK-4: phần tăng bật lên lúc phép vừa vào chuỗi là có trước phép đổi ở mắt sau, nên không cộng lần nữa.
#[test]
fn a_gain_that_starts_in_the_chain_is_not_added_twice() {
    let mut s = real();
    let (m, spell, swap) = (s.unit(0, "CP13"), s.hand(0, "CP37"), s.hand(0, "CP4"));
    let mut d = s.duel();
    flow(&mut d, &[(spell, 0), (swap, 0)], &[m]);
    let now = d.live.stats(m);
    assert_eq!((now.atk, now.def), (1600, 1600));

    let mut s = real();
    let (m, boost, swap) = (s.unit(0, "PJ5"), s.hand(0, "N9"), s.hand(0, "TB20"));
    let mut d = s.duel();
    flow(&mut d, &[(boost, 0), (swap, 0)], &[m]);
    d.turn();
    let now = d.live.stats(m);
    assert_eq!((now.atk, now.def), (1000, 2200));
}
/// Như trên nhưng phần tăng đến từ lá khác, nên chỉ `settle` lúc kích hoạt mới cho nó mốc đúng.
#[test]
fn a_gain_from_another_card_that_starts_in_the_chain_is_not_added_twice() {
    let r = made(
        &[
            r#"{"code":"GIVER","name":"GIVER","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"static","if":[{"have":{"of":{"side":"mine","at":["support","ground"]}}}],"do":[{"give":{"to":{"all":{"side":"mine","face":"up","other":true}},"give":[{"def":500}]}}]}]}"#,
            r#"{"code":"OPEN","name":"OPEN","type":"continuous","theme":"T","fx":[{"kind":"activate","do":[]}]}"#,
            r#"{"code":"SWAP","name":"SWAP","type":"quick","theme":"T","fx":[{"kind":"activate","target":[{"of":{"face":"up"}}],"do":[{"give":{"to":"target","give":["swapped"],"until":"forever"}}]}]}"#,
        ]
        .join("\n"),
    );
    let mut s = bench(r, "V6", 3, 0);
    let m = s.unit(0, "V4");
    s.unit(0, "GIVER");
    let (open, swap) = (s.hand(0, "OPEN"), s.hand(0, "SWAP"));
    let mut d = s.duel();
    let was = d.live.stats(m);
    flow(&mut d, &[(open, 0), (swap, 0)], &[m]);
    let now = d.live.stats(m);
    assert_eq!((now.atk, now.def), (was.def + 500, was.atk));
}
/// Trang bị vừa bật chưa có quái mang vì chưa giải, không phải vì mất quái (ST-11).
#[test]
fn an_equip_still_in_the_chain_is_not_destroyed() {
    let mut s = real();
    let (m, e) = (s.unit(0, "X2"), s.hand(0, "PN14"));
    let mut d = s.duel();
    flow(&mut d, &[(e, 0)], &[m]);
    assert_eq!((d.zone(e), d.atk(m)), (Zone::Support, 1000));
}
/// DB 11911, 13052: công đã "trở thành" thì hiệu ứng duy trì của chính con quái không đổi nó nữa.
#[test]
fn own_statics_stay_out_after_becomes() {
    let mut s = real();
    let (copy, ally, v) = (s.hand(0, "RL12"), s.hand(0, "RL4"), s.unit(1, "DO4"));
    let mut d = s.duel();
    d.go(Act::Summon, copy);
    flow(&mut d, &[(copy, 0)], &[v]);
    assert_eq!(d.atk(copy), 2200);
    d.turn().turn();
    d.calm();
    d.go(Act::Summon, ally).calm();
    assert_eq!(d.atk(copy), 2200, "bạn tới sau");

    let mut s = real();
    (s.turn, s.active) = (4, 1);
    let m = s.unit(0, "PK17");
    s.unit(0, "PT1");
    let (swap, mute) = (s.hand(1, "VC26"), s.hand(1, "PT28"));
    s.settle();
    let mut d = s.duel();
    // Hai lần riêng, để PT28 không nối chuỗi vào VC26.
    flow(&mut d, &[(swap, 0)], &[m]);
    flow(&mut d, &[(mute, 0)], &[m]);
    assert_eq!(d.atk(m), 500);
    d.turn();
    d.calm();
    assert_eq!(d.atk(m), 1000, "hết vô hiệu");
}
/// ST-11: quái bị hiến tế hay làm nguyên liệu thì trang bị xuống Mộ trước khi hỏi vô hiệu lượt gọi.
#[test]
fn an_equip_leaves_before_the_summon_can_be_negated() {
    let mut s = real();
    let m = s.unit(0, "PK4");
    let (e, boss, trap) = (s.gear(0, "PN14", m), s.hand(0, "CP29"), s.set(1, "AH-13"));
    let mut d = s.duel();
    d.go(Act::Summon, boss);
    assert!(d.may_use(trap));
    assert_eq!((d.zone(m), d.zone(e)), (Zone::Grave, Zone::Grave));

    let mut s = real();
    let m = s.unit(0, "X2");
    s.unit(0, "X3");
    let (e, boss, trap) = (s.gear(0, "PN14", m), s.extra(0, "AH-E2"), s.set(1, "AH-13"));
    let mut d = s.duel();
    d.go(Act::Link, boss);
    while !d.may_use(trap) {
        d.play(0).unwrap();
    }
    assert_eq!((d.zone(m), d.zone(e)), (Zone::Grave, Zone::Grave));
}
/// NEG-6, DB 12314: bị vô hiệu rồi bị úp thì hết vô hiệu, mắt xích đang chờ vẫn chạy. Về tay thì vẫn hỏng.
#[test]
fn turning_face_down_frees_a_link_from_negation() {
    for (last, drawn) in [("PN4", 1), ("DD14", 0)] {
        for negated_first in [true, false] {
            let mut s = real();
            let (m, mute, away) = (s.hand(0, "AH-05"), s.set(1, "PT28"), s.set(1, last));
            let mut d = s.duel();
            d.go(Act::Summon, m);
            let deck = d.live.p[0].deck.len();
            // Mắt sau giải trước.
            let uses = if negated_first {
                [(m, 0), (away, 0), (mute, 0)]
            } else {
                [(m, 0), (mute, 0), (away, 0)]
            };
            flow(&mut d, &uses, &[m]);
            // Đi trước thì phép vô hiệu mất mục tiêu, nên hiệu ứng vẫn chạy.
            let want = if negated_first { drawn } else { 1 };
            assert_eq!(deck - d.live.p[0].deck.len(), want, "{last}");
        }
    }
    let mut s = real();
    let (m, spell) = (s.unit(0, "PT8"), s.hand(0, "CP37"));
    s.hand(0, "X2");
    let (mute, down) = (s.set(1, "PT28"), s.set(1, "PN4"));
    let mut d = s.duel();
    flow(&mut d, &[(spell, 0), (mute, 0)], &[m]);
    flow(&mut d, &[(m, 0), (down, 0)], &[m]);
    assert_eq!(d.held(0), 2, "vô hiệu từ trước lúc kích hoạt");
}
/// WIN-6: mặt nào của đồng xu cũng rút quá số bài còn lại thì không bật được, dù còn việc khác để làm.
#[test]
fn a_coin_needs_one_side_the_deck_can_pay() {
    for deck in 0..3 {
        for ally in [false, true] {
            let mut s = real();
            s.p[0].deck.truncate(deck);
            let (c, open) = (s.hand(0, "RL18"), s.open(0, "BD12"));
            if ally {
                s.unit(0, "RL4");
            }
            let d = s.duel();
            assert_eq!(d.may_use(c), deck > 0, "bộ còn {deck}, bạn: {ally}");
            assert_eq!(d.may_use(open), deck > 0, "bộ còn {deck}");
        }
    }
    let mut s = real();
    s.p[0].deck.clear();
    let m = s.hand(0, "BD13");
    let mut d = s.duel();
    d.go(Act::Summon, m);
    assert!(d.may_use(m), "mặt sấp không rút");
}
/// Quái đang lật để gọi mà bị đổi thế thì giữ thế mới; bị úp thì lượt gọi đó hết (DB 24013).
#[test]
fn a_monster_turned_while_being_flip_summoned_stays_turned() {
    let flips = |d: &Duel| {
        let hit = |n: &&Note| n.fact == Fact::Summoned(How::Flip);
        d.past.iter().filter(hit).count()
    };
    // Lượt lật không bị vô hiệu: AH-02 chặn AH-13.
    for (code, up) in [("PN4", false), ("CN8", true)] {
        let mut s = real();
        let (m, save) = (s.wall(0, "X5", false), s.hand(0, "AH-02"));
        let (trap, turn) = (s.set(1, "AH-13"), s.set(1, code));
        let mut d = s.duel();
        d.go(Act::Flip, m);
        flow(&mut d, &[(trap, 0), (save, 0), (turn, 0)], &[m]);
        let c = d.live.c(m);
        assert_eq!((c.zone, c.up, c.guard), (Zone::Monster, up, true), "{code}");
        assert_eq!(flips(&d), usize::from(up), "{code}");
    }
    // Úp xuống trước khi AH-13 giải: không còn lượt lật nào để vô hiệu.
    let mut s = real();
    let m = s.wall(0, "TG-09", false);
    let (trap, down) = (s.set(1, "AH-13"), s.set(1, "RP8"));
    let mut d = s.duel();
    d.go(Act::Flip, m);
    flow(&mut d, &[(trap, 0), (down, 0)], &[m]);
    let c = d.live.c(m);
    assert_eq!(
        (c.zone, c.up, c.guard, flips(&d)),
        (Zone::Monster, false, true, 0)
    );
}
/// DB 24013, 8166: quái đang lật để gọi đã là quái ngửa, nên BR-17 đếm nó.
#[test]
fn a_monster_being_flip_summoned_counts_as_face_up() {
    let mut s = real();
    let (m, answer) = (s.wall(0, "BR-05", false), s.set(0, "BR-17"));
    let trap = s.set(1, "AH-13");
    let mut d = s.duel();
    d.go(Act::Flip, m);
    flow(&mut d, &[(trap, 0), (answer, 0)], &[]);
    assert_eq!((d.lp(1), d.live.c(m).up), (7100, true));
}
/// DB 17684, 19606: mỗi trang bị che chắn có lượt cứu riêng, cái gắn sau vẫn cứu được trong cùng lượt.
#[test]
fn a_new_shield_saves_again_in_the_same_turn() {
    for turned in [false, true] {
        let mut s = real();
        let m = s.unit(0, "X2");
        let old = s.gear(0, "PN15", m);
        let new = s.hand(0, "US18");
        // Mỗi lá chỉ để mở một chuỗi cho đối thủ đáp.
        let open = [(); 3].map(|_| s.hand(0, "CP37"));
        let hits = [(); 3].map(|_| s.set(1, "CN3"));
        let down = s.set(1, "PN4");
        let mut d = s.duel();
        flow(&mut d, &[(open[0], 0), (hits[0], 0)], &[m]);
        assert_eq!((d.zone(m), d.zone(old)), (Zone::Monster, Zone::Support));
        if turned {
            flow(&mut d, &[(open[1], 0), (down, 0)], &[m]);
            assert_eq!(d.zone(old), Zone::Grave);
            d.go(Act::Flip, m).calm();
        }
        flow(&mut d, &[(new, 0)], &[m]);
        flow(&mut d, &[(open[2], 0), (hits[1], 0)], &[m]);
        assert_eq!(d.zone(m), Zone::Monster, "bị úp: {turned}");
        if !turned {
            flow(&mut d, &[(open[1], 0), (hits[2], 0)], &[m]);
            assert_eq!(d.zone(m), Zone::Grave, "hết cả hai lá chắn");
        }
    }
}
/// TRG-14, DB 24340: hiệu ứng tự gọi mình dùng được trên tay thì tính chung một lần mỗi chuỗi, dù đang kích từ Mộ.
#[test]
fn a_self_summon_usable_in_the_hand_counts_from_the_grave_too() {
    let row = |code: &str, from: &str| {
        format!(
            r#"{{"code":"{code}","name":"{code}","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{{"kind":"trigger","from":[{from}],"on":{{"summoned":{{"of":{{}},"how":["normal"]}}}},"do":[{{"summon":{{"what":"this"}}}}]}}]}}"#
        )
    };
    let r = made(
        &[
            row("BOTH", r#""hand","grave""#),
            row("ONLYGY", r#""grave""#),
        ]
        .join("\n"),
    );
    for (code, again) in [("BOTH", false), ("ONLYGY", true)] {
        let mut s = bench(r, "V6", 3, 0);
        let (m, a, b) = (s.hand(0, "V4"), s.grave(0, code), s.grave(0, code));
        let mut d = s.duel();
        d.go(Act::Summon, m);
        assert!(d.may_use(a) && d.may_use(b));
        d.use_(a);
        assert_eq!(d.may_use(b), again, "{code}");
    }
}
