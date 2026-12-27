//! Bước 12 đến 14: Fusion, Ritual, ô Extra và mũi tên Link, Synchro, Xyz, hồi sinh.
use super::play::*;
use crate::duel::*;
use Act::*;

fn at(s: &mut State, seat: Seat, code: &str, slot: u8) -> Uid {
    let u = s.unit(seat, code);
    s.m(u).slot = slot;
    u
}
/// Chọn nguyên liệu theo thứ tự rồi dừng ở câu hỏi ô đứng.
fn place(d: &mut Duel, act: Act, boss: Uid, mats: &[Uid]) -> Vec<u8> {
    d.play(d.find(act, Some(boss)).expect("gọi được")).unwrap();
    for m in mats {
        if d.q().ask == Ask::Material {
            d.play(d.find(Card, Some(*m)).expect("hợp lệ")).unwrap();
        }
    }
    if d.q().ask == Ask::Material {
        d.play(d.find(Done, None).expect("đủ rồi")).unwrap();
    }
    // Chỉ có một ô thì lõi không hỏi mà đặt luôn.
    if d.q().ask == Ask::Slot {
        d.slots()
    } else {
        vec![d.live.c(boss).slot]
    }
}
#[test]
fn t103_t104_t105_fusion() {
    let mut s = table();
    let (a, v, f) = (s.hand(0, "V3"), s.wall(0, "V4", false), s.extra(0, "FUS6"));
    assert!(s.clone().duel().q().opts.iter().all(|o| o.card != Some(f)));
    let c = s.hand(0, "FUSE");
    let mut d = s.duel();
    d.use_(c);
    assert_eq!(
        (d.q().ask, d.zone(c), d.live.chain[0].done),
        (Ask::Material, Zone::Support, true)
    );
    d.take(a);
    assert_eq!(
        (d.zone(f), d.zone(a), d.zone(v), d.zone(c)),
        (Zone::Monster, Zone::Grave, Zone::Grave, Zone::Grave)
    );

    let mut s = table();
    let (a, v, f, c) = (
        s.unit(0, "V3"),
        s.unit(0, "V4"),
        s.extra(0, "FUS6"),
        s.hand(0, "FUSE"),
    );
    let h = s.set(1, "HIT");
    let mut d = s.duel();
    d.use_(c).use_(h).take(v);
    assert_eq!(
        (d.zone(f), d.zone(a), d.zone(c)),
        (Zone::Extra, Zone::Monster, Zone::Grave)
    );
}
#[test]
fn t106_ritual() {
    let mut s = table();
    let (c, r) = (s.hand(0, "RITE"), s.hand(0, "RIT6"));
    let (a, b, t) = (s.hand(0, "V3"), s.hand(0, "V4"), s.hand(0, "T2"));
    let mut d = s.duel();
    assert!(!d.can(Summon, r));
    d.use_(c);
    assert_eq!(d.q().ask, Ask::Tribute);
    d.play(d.find(Card, Some(a)).unwrap()).unwrap();
    // Cấp 3 + 2 chưa đủ 6, còn 3 + 4 + 2 thì thừa một lá: chỉ còn đúng một bộ.
    assert_eq!((d.q().ask, d.slots()), (Ask::Slot, vec![0, 1, 2, 3, 4]));
    d.play(0).unwrap();
    d.play(0).unwrap();
    assert_eq!(
        (d.zone(r), d.zone(b), d.zone(t), d.zone(c)),
        (Zone::Monster, Zone::Grave, Zone::Hand, Zone::Grave)
    );
}
#[test]
fn t099_t038_t115_synchro() {
    let mut s = table();
    let (t, v, x) = (s.unit(0, "T2"), s.wall(0, "V4", false), s.extra(0, "SYN6"));
    assert!(!s.clone().duel().can(Synchro, x));
    (s.m(v).up, s.m(v).guard) = (true, false);
    let r = s.hand(0, "REVIVE");
    let n = s.set(1, "SOLEMN");
    let mut d = s.duel();
    d.go(Synchro, x);
    if d.q().ask == Ask::Material {
        d.take(t);
    }
    assert!(d.who() == 1 && d.may_use(n));
    let mut e = Duel::at(d.live.clone());
    d.use_(n);
    assert_eq!(
        (d.zone(t), d.zone(v), d.zone(x)),
        (Zone::Grave, Zone::Grave, Zone::Grave)
    );
    d.use_(r);
    assert!(
        d.q().ask == Ask::Target && d.can(Card, v) && !d.can(Card, x),
        "bị huỷ lượt gọi thì chưa từng được gọi đúng cách"
    );
    e.pass();
    assert_eq!(e.zone(x), Zone::Monster);
    let mut s = e.live.clone();
    let w = s.hand(0, "WIPE");
    let mut e = s.duel();
    e.use_(w).use_(r);
    e.play(e.find(Card, Some(x)).unwrap()).unwrap();
    assert_eq!(e.slots(), [0, 1, 2, 3, 4]);
}
#[test]
fn t065_only_once_per_turn_by_name() {
    let mut s = table();
    let all = [
        s.unit(0, "T2"),
        s.unit(0, "V4"),
        s.unit(0, "T2"),
        s.unit(0, "V4"),
    ];
    let (x, y) = (s.extra(0, "XLOADED"), s.extra(0, "XLOADED"));
    let mut d = s.duel();
    place(&mut d, Synchro, x, &all[..2]);
    d.play(0).unwrap();
    d.play(0).unwrap();
    assert!(d.idle() && d.zone(x) == Zone::Monster && !d.can(Synchro, y));
}
#[test]
fn t100_t101_xyz() {
    let mut s = table();
    let (a, b, x) = (s.unit(0, "GYIF"), s.unit(0, "GYIF"), s.extra(0, "XYZ4"));
    let w = s.hand(0, "WIPE");
    let mut d = s.duel();
    d.go(Xyz, x).take(a);
    assert!(d.idle(), "làm nguyên liệu thì không rời sân");
    assert_eq!(
        (d.atk(x), d.zone(a), d.zone(b)),
        (2000, Zone::Under, Zone::Under)
    );
    d.use_(x).take(a);
    assert!(d.q().ask == Ask::Trigger && d.may_use(a) && d.held(0) == 2);
    d.pass().use_(w);
    assert_eq!(
        (d.zone(x), d.zone(a), d.zone(b)),
        (Zone::Grave, Zone::Grave, Zone::Grave)
    );
}
#[test]
fn t102_tokens_as_material() {
    let mut s = table();
    let c = s.hand(0, "TOKENS");
    let (x, l) = (s.extra(0, "XYZ1"), s.extra(0, "LINK2"));
    let mut d = s.duel();
    d.use_(c);
    assert_eq!(d.live.units(0).count(), 2);
    assert!(!d.can(Xyz, x) && d.can(Link, l));
}
#[test]
fn t108_t109_t113_where_a_link_monster_goes() {
    let mut s = table();
    let (a, b, l) = (s.unit(0, "V4"), s.unit(0, "V4"), s.extra(0, "LINK2"));
    assert_eq!(place(&mut s.duel(), Link, l, &[a, b]), [5, 6]);

    let mut s = table();
    let e = at(&mut s, 0, "LINK2", 5);
    let v: Vec<Uid> = [1, 3, 4]
        .into_iter()
        .map(|k| at(&mut s, 0, "V4", k))
        .collect();
    let l = s.extra(0, "LINK3");
    assert_eq!(place(&mut s.clone().duel(), Link, l, &v), [0, 2]);
    assert_eq!(place(&mut s.duel(), Link, l, &[e, v[0]]), [5, 6]);
}
#[test]
fn t110_t111_t112_zones() {
    let mut s = table();
    let e = at(&mut s, 0, "LINK2", 5);
    let (t, v) = (at(&mut s, 0, "T2", 0), at(&mut s, 0, "V4", 1));
    let x = s.extra(0, "SYN6");
    let h = s.hand(0, "HIT");
    s.m(h).zone = Zone::Support;
    s.p[0].hand.clear();
    let mut d = s.duel();
    assert_eq!(place(&mut d, Synchro, x, &[t, v]), [0, 1, 2, 3, 4]);
    d.play(0).unwrap();
    d.play(0).unwrap();
    d.use_(h).take(e);
    assert_eq!((d.zone(e), d.zone(x)), (Zone::Grave, Zone::Monster));

    let mut s = table();
    at(&mut s, 1, "LINK3", 5);
    at(&mut s, 0, "LINK1", 6);
    let (a, b) = (at(&mut s, 0, "V4", 0), at(&mut s, 0, "V4", 2));
    let l = s.extra(0, "LINK2");
    assert_eq!(place(&mut s.duel(), Link, l, &[a, b]), [1, 3]);
}
#[test]
fn zone_7_both_extra_zones_need_an_extra_link() {
    let mut s = table();
    at(&mut s, 0, "LINK1", 5);
    let v = at(&mut s, 0, "V4", 0);
    let l = s.extra(0, "LINK1");
    assert_eq!(place(&mut s.clone().duel(), Link, l, &[v]), [1]);
    at(&mut s, 0, "LNKB", 1);
    at(&mut s, 0, "LINK2E", 2);
    assert_eq!(place(&mut s.clone().duel(), Link, l, &[v]), [3]);
    at(&mut s, 0, "LNKD", 3);
    assert_eq!(place(&mut s.duel(), Link, l, &[v]), [6]);
}
#[test]
fn t096_a_link_monster_cannot_be_turned_down() {
    let mut s = table();
    let l = at(&mut s, 0, "LINK2", 5);
    let b = s.hand(0, "BOOK");
    assert!(!s.clone().duel().may_use(b));
    let d = s.duel();
    assert!(!d.can(Turn, l));
}
#[test]
fn t149_no_level_no_sum() {
    let mut s = table();
    s.unit(0, "XYZ4");
    s.unit(0, "V4");
    let x = s.extra(0, "XYZ4");
    assert!(!s.duel().can(Xyz, x));
    let mut s = table();
    s.unit(0, "LINK2");
    s.unit(0, "T2");
    let x = s.extra(0, "SYN4");
    assert!(!s.duel().can(Synchro, x));
}
#[test]
fn t114_t116_never_properly_summoned() {
    let mut s = table();
    let (x, t, r) = (s.extra(0, "SYN6"), s.hand(0, "TOSS"), s.hand(0, "REVIVE"));
    let mut d = s.duel();
    d.use_(t);
    assert!(d.zone(x) == Zone::Grave && !d.may_use(r));

    let mut s = table();
    let (a, b, x) = (s.unit(0, "T2"), s.unit(0, "V4"), s.extra(0, "SYN6"));
    let (k, t, r) = (s.hand(0, "STRIP"), s.hand(0, "TOSS"), s.hand(0, "REVIVE"));
    let mut d = s.duel();
    d.go(Synchro, x);
    if d.q().ask == Ask::Material {
        d.take(a);
    }
    d.calm().use_(k).calm().use_(t).calm();
    assert_eq!((d.zone(x), d.zone(b)), (Zone::Grave, Zone::Grave));
    d.use_(r);
    assert!(d.q().ask == Ask::Target && d.can(Card, b) && !d.can(Card, x));
}
#[test]
fn materials_speak_to_what_they_made() {
    let mut s = table();
    let (m, t, x) = (s.unit(0, "MATE"), s.unit(0, "T2"), s.extra(0, "SYN6"));
    let mut d = s.duel();
    d.go(Synchro, x);
    if d.q().ask == Ask::Material {
        d.take(t);
    }
    assert!(d.may_use(m));
    d.use_(m);
    assert_eq!(d.atk(x), 2600);

    let mut s = table();
    let (x, v) = (s.unit(0, "FEED"), s.unit(1, "V4"));
    let mut d = s.duel();
    d.use_(x);
    assert_eq!(
        (d.zone(v), d.live.under(d.live.obj(x)).collect::<Vec<_>>()),
        (Zone::Under, vec![v])
    );
}
/// "Từ sân" là nơi nguyên liệu vừa rời, "để gọi Link" là cách con quái kia được gọi.
#[test]
fn materials_know_where_they_stood_and_what_for() {
    // (nguyên liệu, trên sân hay trên tay, dùng để Dung hợp hay Synchro) → có lên tiếng không
    for (code, field, fusion, speaks) in [
        ("MATEF", true, false, true),
        ("MATEF", true, true, true),
        ("MATEF", false, true, false),
        ("MATEH", false, true, true),
        ("MATEH", true, true, false),
        ("MATEL", true, false, false),
    ] {
        let mut s = table();
        let m = if field {
            s.unit(0, code)
        } else {
            s.hand(0, code)
        };
        let mut d = if fusion {
            s.hand(0, "V3");
            s.extra(0, "FUSV");
            let c = s.hand(0, "FUSE");
            let mut d = s.duel();
            d.use_(c);
            d
        } else {
            s.unit(0, "T2");
            let x = s.extra(0, "SYN6");
            let mut d = s.duel();
            d.go(Synchro, x);
            d
        };
        while d.q().ask == Ask::Material {
            let u = d.q().opts[0].card.unwrap();
            d.take(u);
        }
        assert_eq!(d.zone(m), Zone::Grave, "{code}");
        assert_eq!(d.may_use(m), speaks, "{code} sân {field} dung hợp {fusion}");
    }
}
#[test]
fn t065_a_negated_summon_does_not_use_up_the_name() {
    let mut s = table();
    let all = [
        s.unit(0, "T2"),
        s.unit(0, "V4"),
        s.unit(0, "T2"),
        s.unit(0, "V4"),
    ];
    let (x, y, n) = (
        s.extra(0, "XLOADED"),
        s.extra(0, "XLOADED"),
        s.set(1, "SOLEMN"),
    );
    let mut d = s.duel();
    place(&mut d, Synchro, x, &all[..2]);
    while matches!(d.q().ask, Ask::Slot | Ask::Stance) {
        d.play(0).unwrap();
    }
    d.use_(n);
    assert!(d.idle() && d.zone(x) == Zone::Grave && d.can(Synchro, y));
}
#[test]
fn t118_reviving_the_other_players_boss() {
    let mut s = table();
    let (x, r, h) = (s.grave(1, "SYN6"), s.hand(0, "REVIVE"), s.set(1, "HIT"));
    s.m(x).proper = true;
    let mut d = s.duel();
    d.use_(r).calm();
    assert_eq!((d.zone(x), d.live.c(x).ctrl), (Zone::Monster, 0));
    d.end(Stage::End).use_(h).calm();
    assert!(d.live.p[1].grave.contains(&x));
}
/// "Tới hết lượt kế tiếp của đối thủ" phải phủ trọn lượt sau của họ, dù dùng trong lượt nào.
#[test]
fn a_freeze_covers_their_next_turn() {
    for (mut s, thaws) in [(table(), 6), (theirs(), 8)] {
        let (t, foe) = (s.set(0, "FREEZE"), s.unit(1, "V4"));
        let mut d = s.duel();
        while d.who() != 0 {
            d.end(Stage::End);
        }
        d.use_(t).calm();
        while d.live.turn < thaws + 1 {
            let main = d.idle() && d.live.stage == Stage::Main1;
            if main && d.live.turn % 2 == 0 {
                let free = d.live.turn >= thaws;
                assert_eq!(d.live.may_attack(foe), free, "lượt {}", d.live.turn);
            }
            let last = d.q().opts.len() - 1;
            match d.find(Act::Go(Stage::End), None) {
                Some(i) => d.play(i).unwrap(),
                None => d.play(last).unwrap(),
            }
        }
    }
}
