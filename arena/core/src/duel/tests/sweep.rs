//! Lỗi luật và lỗi lộ lá úp tìm ra trong đợt soi ngày 27/12/2026, dựng lại bằng lá thật.
use super::content::all;
use super::defects::bench;
use crate::duel::view::*;
use crate::duel::*;

/// Dùng lần lượt các hiệu ứng trong `uses`, chọn mục tiêu theo `aims`, còn lại bỏ qua. Dừng khi người đang lượt rảnh và hết việc.
pub fn flow(d: &mut Duel, uses: &[(Uid, u8)], aims: &[Uid]) {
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
fn effects_of(d: &Duel, u: Uid) -> Vec<u8> {
    d.q()
        .opts
        .iter()
        .filter(|o| o.act == Act::Activate && o.card == Some(u))
        .map(|o| o.n)
        .collect()
}
pub fn real() -> State {
    bench(all(), "PT1", 3, 0)
}

// ---- lá thật: chuỗi ----
fn negated_trap(chained: bool) -> (usize, Zone) {
    let mut s = real();
    let (a, seen) = (s.open(0, "AH-14"), s.hand(0, "AH-02"));
    let q = s.set(1, "Q19");
    let mut d = s.duel();
    let n = d.live.p[0].deck.len();
    let uses = [(a, 1), (q, 0), (seen, 0)];
    flow(&mut d, if chained { &uses } else { &uses[..2] }, &[q]);
    (n - d.live.p[0].deck.len(), d.zone(q))
}
#[test]
fn chuoi1_doi_chung() {
    assert_eq!(negated_trap(false), (1, Zone::Grave));
}
#[test]
fn chuoi1_la_bi_vo_hieu_kich_hoat_con_bi_pha() {
    assert_eq!(negated_trap(true), (0, Zone::Grave));
}
fn revived(who: &str, foe: &str, back: Option<&str>) -> (bool, Zone) {
    let mut s = real();
    let (t, boss) = (s.unit(0, who), s.hand(0, "AH-09"));
    let r = back.map(|c| s.hand(0, c));
    let n = s.set(1, foe);
    let mut d = s.duel();
    d.go(Act::Summon, boss);
    while !matches!(d.q().ask, Ask::Respond | Ask::Act) {
        d.play(0).unwrap();
    }
    let mut left = vec![n];
    left.extend(r);
    let mut seen = false;
    while !d.idle() {
        seen |= effects_of(&d, t).contains(&1);
        match d.q().ask {
            Ask::Respond | Ask::Trigger => {
                if left.first().is_some_and(|u| d.may_use(*u)) {
                    let u = left.remove(0);
                    d.use_(u)
                } else {
                    d.pass()
                };
            }
            _ => _ = d.play(0),
        }
    }
    assert!(left.is_empty());
    (seen, d.zone(t))
}
#[test]
fn trieuhoi3_doi_chung() {
    assert_eq!(revived("CK-02", "AH-13", None), (true, Zone::Grave));
    assert_eq!(revived("AH-01", "US20", None), (true, Zone::Grave));
}
#[test]
fn trieuhoi3_quai_hoi_sinh_van_duoc_rut() {
    assert_eq!(
        revived("CK-02", "AH-13", Some("CP28")),
        (false, Zone::Monster)
    );
}
#[test]
fn chuoi2_ah01_hoi_sinh_van_duoc_rut() {
    assert_eq!(
        revived("AH-01", "US20", Some("CP24")),
        (false, Zone::Monster)
    );
}
#[test]
fn chuoi3_dung_hop_san_trong() {
    for c in ["CP27", "BR-15"] {
        let mut s = real();
        let u = s.hand(0, c);
        assert!(!s.duel().may_use(u), "{c}");
    }
}
#[test]
fn thaotac5_tang_atk_san_trong() {
    let mut bad = vec![];
    for c in [
        "5B23", "BD11", "CS13", "AE-14", "CQ1", "JJ17", "US17", "GS12",
    ] {
        let mut s = real();
        let u = s.hand(0, c);
        if s.duel().may_use(u) {
            bad.push(c);
        }
    }
    assert!(bad.is_empty(), "{bad:?}");
}
#[test]
fn chuoi3_bot_co_phi_la_khong() {
    let mut s = real();
    let u = s.hand(0, "CP27");
    let v = s.hand(0, "5B23");
    let d = s.duel();
    for l in [1, 2] {
        let o = d.q().opts[choose(&d, l).unwrap()];
        assert!(o.card != Some(u) && o.card != Some(v), "bot {l} {o:?}");
    }
}
#[test]
fn chuoi3_cs12_bo_bai_con_mot() {
    let mut s = State::empty(all(), 3, 0);
    s.deck(0, "PT1");
    s.deck(1, "PT1");
    let u = s.hand(0, "CS12");
    s.hand(0, "PT1");
    assert!(!s.duel().may_use(u));
}
#[test]
fn chuoi4_ah12_dap_hieu_ung_phep_da_ngua() {
    let mut s = real();
    let (a, n) = (s.open(0, "AH-17"), s.set(1, "AH-12"));
    let mut d = s.duel();
    d.use_(a);
    while d.q().ask == Ask::Respond {
        assert!(!d.may_use(n), "AH-12 được mời");
        d.pass();
    }
}

// ---- lá thật: triệu hồi ----
#[test]
fn trieuhoi1_hai_ah05_mot_luot() {
    let mut s = real();
    let (old, new) = (s.grave(0, "AH-05"), s.hand(0, "AH-05"));
    let (cp, op) = (s.hand(0, "CP28"), s.set(0, "OP20"));
    let no = s.set(1, "AH-13");
    s.unit(1, "PT1");
    let mut d = s.duel();
    d.go(Act::OwnWay, new);
    d.use_(no);
    d.use_(op);
    // Lượt gọi lá mới còn treo: CP28 không được gọi thêm lá cùng tên từ Mộ.
    while !d.idle() {
        assert!(!d.may_use(cp), "CP28 được mời khi lượt gọi còn treo");
        if matches!(d.q().ask, Ask::Respond | Ask::Trigger) {
            d.pass();
        } else {
            d.play(0).unwrap();
        }
    }
    assert!(d.zone(new) == Zone::Monster && d.zone(old) == Zone::Grave);
}
#[test]
fn trieuhoi2_link_hoi_sinh_the_thu() {
    let mut got = vec![];
    for c in ["CP28", "OP29", "CP24", "PN20"] {
        let mut s = real();
        let l = s.grave(0, "OP-E5");
        s.m(l).proper = true;
        let u = s.hand(0, c);
        let mut d = s.duel();
        if d.may_use(u) {
            flow(&mut d, &[(u, 0)], &[l]);
            got.push((c, d.zone(l), d.live.c(l).guard));
        }
    }
    assert!(got.is_empty(), "{got:?}");
}

// ---- lá thật: chỉ số ----
#[test]
fn thaotac1_mat_muc_tieu_sao_chep() {
    for (rescue, want) in [(false, 1000), (true, 1500)] {
        let mut s = real();
        let (m, t, b) = (s.hand(0, "CKG4"), s.unit(1, "LL2"), s.set(1, "CP44"));
        let mut d = s.duel();
        d.go(Act::Summon, m);
        let uses = [(m, 0), (b, 0)];
        flow(&mut d, &uses[..1 + usize::from(rescue)], &[t]);
        assert_eq!(d.atk(m), want, "mục tiêu rời sân: {rescue}");
    }
}
#[test]
fn thaotac3_do6_bi_up() {
    let mut s = real();
    let (m, b) = (s.hand(0, "DO6"), s.set(1, "PN4"));
    let mut d = s.duel();
    d.go(Act::Summon, m);
    flow(&mut d, &[(m, 0), (b, 0)], &[m]);
    assert!(!d.live.c(m).up);
    let lp = d.lp(0);
    d.turn().turn();
    d.calm();
    d.go(Act::Flip, m).calm();
    assert_eq!((lp, d.atk(m)), (8000, 1050));
}
#[test]
fn chiso3_ckg4_bi_up() {
    let mut s = real();
    let (m, b, t) = (s.hand(0, "CKG4"), s.set(1, "PN4"), s.unit(1, "DO2"));
    let mut d = s.duel();
    d.go(Act::Summon, m);
    let mut aimed = false;
    while !d.idle() {
        match d.q().ask {
            Ask::Trigger | Ask::Respond if d.may_use(m) => _ = d.use_(m),
            Ask::Trigger | Ask::Respond if d.may_use(b) => _ = d.use_(b),
            Ask::Target => {
                let x = if aimed { m } else { t };
                aimed = true;
                d.take(x);
            }
            _ => _ = d.pass(),
        }
    }
    assert!(!d.live.c(m).up);
    d.turn().turn();
    d.calm();
    d.go(Act::Flip, m).calm();
    assert_eq!(d.atk(m), 1500);
}
fn chiso2_damage_end(stop: &str) {
    let mut s = real();
    let (m, foe) = (s.unit(0, "BR-03"), s.unit(1, "PT1"));
    let (pk, sw) = (s.set(1, stop), s.hand(0, "F1-19"));
    let mut hit = false;
    for seed in 1..20 {
        let mut s = s.clone();
        s.rng = Rng(seed);
        let mut d = s.duel();
        d.hit(m, Some(foe));
        while !(d.live.fight.is_none() && d.live.chain.is_empty()) {
            match d.q().ask {
                Ask::Trigger | Ask::Respond if d.may_use(m) => _ = d.use_(m),
                Ask::Trigger | Ask::Respond if d.may_use(pk) => _ = d.use_(pk),
                _ => _ = d.pass(),
            }
        }
        if !d.past.iter().any(|n| n.fact == Fact::Tossed(true)) {
            continue;
        }
        hit = true;
        d.use_(sw).take(m).calm();
        let x = d.live.stats(m);
        assert_eq!((x.atk, x.def), (900, 1700), "{stop}");
    }
    assert!(hit);
}
#[test]
fn chiso2_damage_end_con_trong_cua_dap() {
    // Đòn bị chặn, rồi đòn dừng vì quái đánh bị đổi thế (BAT-12).
    chiso2_damage_end("PK7");
    chiso2_damage_end("OP17");
}
#[test]
fn chiendau1_thoi_danh_con_atk() {
    let mut hit = false;
    for seed in 1..20 {
        let mut s = real();
        s.rng = Rng(seed);
        let m = s.unit(0, "BR-03");
        let (pn, cp) = (s.set(1, "PN20"), s.set(1, "CP28"));
        let (w, copy) = (s.grave(1, "AH-07"), s.grave(1, "BR-23"));
        let mut d = s.duel();
        d.hit(m, None);
        flow(&mut d, &[(m, 0), (pn, 0)], &[w]);
        assert_eq!(d.q().ask, Ask::Replay);
        if !d.past.iter().any(|n| n.fact == Fact::Tossed(true)) {
            continue;
        }
        hit = true;
        d.pass();
        assert!(d.live.fight.is_none());
        flow(&mut d, &[(cp, 0), (copy, 0)], &[copy, m]);
        assert_eq!(d.atk(copy), 1700);
    }
    assert!(hit);
}
#[test]
fn chiso4_hai_hieu_ung_duy_tri() {
    let mut s = real();
    let (m, sw) = (s.unit(0, "BR-05"), s.hand(1, "VC26"));
    let g = s.hand(0, "BR-24");
    (s.turn, s.active) = (4, 1);
    s.settle();
    let mut d = s.duel();
    assert_eq!(d.atk(m), 1700);
    flow(&mut d, &[(sw, 0)], &[m]);
    assert_eq!(d.atk(m), 800);
    d.turn();
    d.calm();
    d.go(Act::Summon, g).calm();
    // DB 11911, 13052: phần tăng của chính con quái đúng điều kiện sau khi hoán đổi thì không cộng nữa.
    assert_eq!(d.atk(m), 800);
}
#[test]
fn khien_bi_vo_hieu_van_cuu() {
    for c in ["GI4", "TL-07", "CW2"] {
        let mut s = real();
        (s.turn, s.active) = (4, 1);
        let m = s.hand(1, c);
        let (mute, kill) = (s.hand(0, "PT28"), s.hand(0, "CN3"));
        let mut d = s.duel();
        d.go(Act::Summon, m);
        flow(&mut d, &[(m, 0)], &[]);
        d.turn();
        d.calm();
        flow(&mut d, &[(mute, 0)], &[m]);
        let shown = d.live.has(m, |g| matches!(g, Give::Shield(_)));
        flow(&mut d, &[(kill, 0)], &[m]);
        assert_eq!((shown, d.zone(m)), (false, Zone::Grave), "{c}");
    }
}
#[test]
fn khien_cho_tu_ngoai_van_con() {
    let mut s = real();
    let m = s.unit(1, "PT1");
    let give = s.set(1, "LK-15");
    let (mute, kill) = (s.hand(0, "PT28"), s.hand(0, "CN3"));
    let mut d = s.duel();
    flow(&mut d, &[(mute, 0), (give, 0)], &[m]);
    flow(&mut d, &[(kill, 0)], &[m]);
    assert_eq!(d.zone(m), Zone::Monster);
}

// ---- lá thật: chiến đấu ----

// ---- lộ tin ----
fn packets(set_new: bool) -> (Vec<EventView>, String) {
    let mut s = real();
    s.decoy = true;
    let a = s.hand(0, "AH-16");
    let old = s.hand(0, "AH-12");
    s.hand(0, "AH-01");
    let new = s.deck(0, "AH-11");
    let mut d = s.duel();
    d.go(Act::Activate, a);
    while !d.idle() {
        match d.q().ask {
            Ask::Pick => _ = d.take(new),
            _ => _ = d.pass(),
        }
    }
    d.go(Act::Set, if set_new { new } else { old });
    let v = d.view(1);
    let sides = serde_json::to_string(&v.sides).unwrap();
    (
        v.events
            .into_iter()
            .filter(|e| e.kind == "moved" && e.card.zone == "support" && e.from.zone == "hand")
            .collect(),
        sides,
    )
}
#[test]
fn lotin1_vi_tri_tay_khi_up() {
    let (a, b) = (packets(true), packets(false));
    assert_eq!(a.1, b.1, "bàn nhìn từ ghế 1");
    let f = |e: &Vec<EventView>| {
        e.iter()
            .map(|e| (e.card.id, e.from.slot, e.card.slot))
            .collect::<Vec<_>>()
    };
    assert_eq!(f(&a.0), f(&b.0));
}
fn victim(first: &str, second: &str) -> (Vec<(i8, i32)>, Option<u8>) {
    // Thứ tự cấp mã như bộ mẫu Toang: TG-01, SV-01, TG-07.
    let mut s = bench(all(), "PT1", 4, 1);
    s.decoy = true;
    let ids: Vec<(&str, Uid)> = ["TG-01", "SV-01", "TG-07"]
        .iter()
        .map(|c| (*c, s.hand(0, c)))
        .collect();
    for (slot, code) in [first, second].iter().enumerate() {
        let u = ids.iter().find(|x| x.0 == *code).unwrap().1;
        s.p[0].hand.retain(|x| *x != u);
        let up = *code == "SV-01";
        let c = s.m(u);
        (c.zone, c.slot, c.up, c.guard) = (Zone::Monster, slot as u8, up, !up);
    }
    let a = s.unit(1, "TG-09");
    let mut d = s.duel();
    d.end(Stage::BattleStart).calm();
    d.go(Act::Attack, a);
    let v = d.view(1);
    let cards = v
        .actions
        .iter()
        .filter(|x| x.act == "card")
        .map(|x| (x.card.slot, x.card.id))
        .collect();
    let o = d.q().opts[choose(&d, 1).unwrap()];
    (cards, o.card.map(|u| d.live.c(u).slot))
}
#[test]
fn lotin2_thu_tu_muc_tieu() {
    assert_eq!(victim("TG-01", "SV-01").0, victim("TG-07", "SV-01").0);
}
#[test]
fn lotin2_bot_chon_theo_la_kin() {
    assert_eq!(victim("TG-01", "TG-07").1, victim("TG-07", "TG-01").1);
}
#[test]
fn chiendau2_chon_lai_khi_co_hai_lure() {
    let mut s = real();
    s.p[0].lp = 1000;
    let a = s.unit(0, "AH-01");
    let v = s.unit(1, "BD5");
    let (pn, w) = (s.set(1, "PN20"), s.grave(1, "PK8"));
    let mut d = s.duel();
    d.hit(a, Some(v));
    flow(&mut d, &[(pn, 0)], &[w]);
    assert_eq!(d.q().ask, Ask::Replay);
    // Bên đánh chỉ nói đánh tiếp hay thôi, bên thủ mới chọn con chịu đòn (BAT-15).
    let acts: Vec<_> = d.q().opts.iter().map(|o| o.act).collect();
    assert_eq!(acts, [Act::Done, Act::Pass]);
    // Bên thủ sẽ chọn PK8 để bên đánh thua, nên bot phải thôi.
    for l in [1, 2] {
        assert_eq!(d.q().opts[choose(&d, l).unwrap()].act, Act::Pass, "bot {l}");
    }
    d.go(Act::Done, None);
    assert_eq!((d.q().ask, d.who()), (Ask::Victim, 1));
    assert!(d.can(Act::Card, v) && d.can(Act::Card, w));
}
#[test]
fn cam_kich_hoat_bay_chi_cam_bat_la() {
    let mut s = real();
    let ah17 = s.open(0, "AH-17");
    let (open, set) = (s.open(1, "PN6"), s.set(1, "PN6"));
    s.unit(0, "PT1");
    s.hand(0, "BD11");
    let mut d = s.duel();
    d.use_(ah17).calm();
    assert!(!d.live.bars.is_empty(), "lệnh cấm chưa có");
    let cp = d.live.p[0].hand[0];
    d.use_(cp);
    assert_eq!((d.q().ask, d.who()), (Ask::Respond, 1));
    assert!(d.may_use(open), "bẫy đã ngửa vẫn dùng được hiệu ứng");
    assert!(!d.may_use(set), "bẫy úp không được bật");
}

// ---- bot: ván dừng ở bước đầu tiên có người thua ----
#[test]
fn bot_khong_tra_het_lp_de_lat_bay() {
    let mut s = bench(all(), "PT1", 4, 1);
    (s.p[0].lp, s.p[1].lp) = (600, 300);
    s.unit(0, "GS1");
    let (trap, u) = (s.set(0, "PN16"), s.hand(1, "CKG10"));
    let mut d = s.duel();
    d.go(Act::Summon, u);
    assert!(d.may_use(trap));
    for level in 1..=3 {
        let o = d.q().opts[choose(&d, level).unwrap()];
        assert_eq!(o.act, Act::Pass, "mức {level}");
    }
}
#[test]
fn bot_dap_don_thang_du_phai_rut_la_cuoi() {
    // (LP đối thủ, bộ bài còn mấy lá, có nên đáp không)
    for (lp, left, fire) in [(600, 1, true), (4000, 1, false), (4000, 9, true)] {
        let mut s = State::empty(all(), 4, 1);
        (s.p[0].lp, s.p[1].lp) = (4000, lp);
        for _ in 0..left {
            s.deck(0, "AH-01");
        }
        for _ in 0..9 {
            s.deck(1, "CK-04");
        }
        let (react, spell) = (s.open(0, "AH-19"), s.hand(1, "CK-11"));
        let mut d = s.duel();
        d.use_(spell);
        assert!(d.may_use(react));
        for level in 1..=3 {
            let o = d.q().opts[choose(&d, level).unwrap()];
            assert_eq!(
                o.card == Some(react),
                fire,
                "LP {lp}, bộ {left}, mức {level}"
            );
        }
    }
}

// ---- điều giao diện cần nghe từ lõi ----
#[test]
fn dat_phep_duy_tri_thi_mat_xich_da_ap_dung() {
    let mut s = bench(all(), "PT1", 3, 0);
    let c = s.hand(0, "CK-14");
    let mut d = s.duel();
    d.use_(c);
    while !d.live.chain.is_empty() {
        d.pass();
    }
    assert!(on_field(d.live.c(c).zone));
    let ends: Vec<Fate> = d
        .past
        .iter()
        .chain(&d.live.log)
        .filter_map(|n| match n.fact {
            Fact::Resolved { end, .. } => Some(end),
            _ => None,
        })
        .collect();
    assert_eq!(ends, [Fate::Applied]);
}
#[test]
fn lenh_danh_chi_gui_o_duoc_phep_danh() {
    let mut s = bench(all(), "PT1", 3, 0).at(Stage::BattleStep);
    let u = s.unit(0, "MM-07");
    s.unit(1, "CKG10");
    let lure = s.unit(1, "GI24");
    let slot = s.c(lure).slot as i8;
    let d = s.duel();
    let v = d.view(0);
    let hit: Vec<_> = v.actions.iter().filter(|a| a.act == "attack").collect();
    assert_eq!(hit.len(), 1, "{u:?}");
    assert_eq!(hit[0].places, [slot]);
}
#[test]
fn lenh_link_gui_ca_o_chinh_duoc_mui_ten_tro() {
    let mut s = bench(all(), "PT1", 3, 0);
    let held = s.extra(0, "CW-E5");
    s.mv(held, Zone::Monster, 5, Why::Rule);
    for (code, slot) in [("AH-10", 3), ("AH-01", 4)] {
        let u = s.unit(0, code);
        s.m(u).slot = slot;
    }
    let boss = s.extra(0, "AH-E1");
    let want = s.spots(0, boss, &[]);
    assert!(want.iter().any(|k| *k < 5), "{want:?}");
    let d = s.duel();
    let v = d.view(0);
    let link = v
        .actions
        .iter()
        .find(|a| a.act == "link")
        .expect("có lệnh Link");
    for k in want {
        assert!(
            link.places.contains(&(k as i8)),
            "{:?} thiếu {k}",
            link.places
        );
    }
}
#[test]
fn muc_tieu_roi_san_khong_bien_thanh_danh_thang() {
    let mut s = bench(all(), "PT1", 3, 0).at(Stage::BattleStep);
    let u = s.unit(0, "MM-07");
    let foe = s.unit(1, "CKG10");
    let (from, to) = (s.obj(u), Some(s.obj(foe)));
    let mut d = s.duel();
    d.live.fight = Some(Fight {
        from,
        to,
        foes: vec![],
        moved: false,
        over: false,
        calculated: false,
    });
    assert!(d.view(0).fight.to.id >= 0 && !d.view(0).fight.direct);
    d.live.mv(foe, Zone::Grave, 0, Why::Rule);
    assert!(!d.view(0).fight.direct);
    d.live.fight.as_mut().unwrap().to = None;
    assert!(d.view(0).fight.direct);
}

// ---- lời lá nói gì thì lõi làm nấy ----
/// "Phép, bẫy trên sân" gồm cả phép sân, ngửa hay úp.
#[test]
fn phep_bay_tren_san_gom_ca_phep_san() {
    let mut s = real();
    let (keyboard, frog) = (s.unit(0, "LC4"), s.unit(0, "CP13"));
    let (atk, def) = (s.stats(keyboard).atk, s.stats(frog).def);
    s.open(0, "AH-18");
    assert_eq!(s.stats(keyboard).atk, atk + 250);
    assert_eq!(s.stats(frog).def, def + 500);
    let crab = s.hand(0, "AH-20");
    let hidden = s.add(1, "AH-18", Zone::Ground);
    assert!(!s.c(hidden).up);
    let mut d = s.duel();
    flow(&mut d, &[(crab, 0)], &[]);
    let shown = d.view(0);
    assert!(
        shown
            .events
            .iter()
            .any(|e| e.kind == "shown" && e.card.side == 1),
        "{:?}",
        shown.events
    );
}
/// RES-4: thêm lượt gọi thường mà lượt này không gọi được nữa thì đừng mời.
#[test]
fn them_luot_goi_thuong_chi_moi_khi_con_goi_duoc() {
    let offered = |turn: Seat, stage: Stage, barred: bool| {
        let mut s = bench(all(), "PT1", 3, turn).at(stage);
        let (revive, back) = (s.set(0, "CP28"), s.grave(0, "BR-06"));
        if barred {
            s.bars.push(Bar {
                seat: 0,
                no: No::NormalSummon,
                until: Until::TurnEnd,
                turn: 3,
            });
        }
        let mut d = s.duel();
        let mut seen = false;
        for _ in 0..60 {
            let Some(q) = d.ask.clone() else { break };
            if d.may_use(back) {
                seen = true;
                break;
            }
            let pick = |a: Act, u| q.opts.iter().position(|o| o.act == a && o.card == u);
            let i = pick(Act::Activate, Some(revive))
                .or_else(|| pick(Act::Card, Some(back)))
                .or_else(|| pick(Act::Pass, None))
                .or_else(|| (q.ask != Ask::Act).then_some(0))
                .or_else(|| q.opts.iter().position(|o| matches!(o.act, Act::Go(_))));
            let Some(i) = i else { break };
            d.play(i).unwrap();
            if d.live.turn > 3 {
                break;
            }
        }
        assert_eq!(d.live.c(back).zone, Zone::Monster, "chưa hồi sinh được");
        seen
    };
    assert!(offered(0, Stage::Main1, false));
    assert!(!offered(0, Stage::Main1, true));
    assert!(!offered(1, Stage::Main1, false));
}
/// DB 24148: lá có lượt kích hoạt bị vô hiệu không còn là lá trên sân, kể cả khi đếm.
#[test]
fn la_bi_vo_hieu_kich_hoat_khong_duoc_dem() {
    let copied = |stop: bool| {
        let mut s = real();
        let (m, seen) = (s.hand(0, "CKG4"), s.hand(0, "AH-02"));
        let (t, b) = (s.unit(1, "CP18"), s.set(1, "CN3"));
        let mut d = s.duel();
        assert_eq!(d.atk(t), 1900);
        d.go(Act::Summon, m);
        let uses = [(m, 0), (b, 0), (seen, 0)];
        flow(&mut d, if stop { &uses } else { &uses[..1] }, &[t, m]);
        d.atk(m)
    };
    assert_eq!(copied(false), 1900, "CN3 còn úp thì vẫn được đếm");
    assert_eq!(copied(true), 1650, "CN3 bị vô hiệu kích hoạt");
}
/// DB 24288: mỗi lượt chỉ được thêm một lượt gọi thường, dù dùng mấy lá.
#[test]
fn goi_thuong_them_khong_cong_don() {
    let mut s = real();
    let (a, b, c) = (s.hand(0, "CE1-BR4"), s.hand(0, "BR-06"), s.hand(0, "PT1"));
    let mut d = s.duel();
    for u in [a, b] {
        d.go(Act::Summon, u);
        while !d.idle() {
            if d.may_use(u) {
                d.use_(u);
            } else {
                d.pass();
            }
        }
    }
    assert!(!d.can(Act::Summon, c), "đã gọi thường hai lần, hết lượt");
    d.turn().turn();
    d.calm();
    assert!(d.can(Act::Summon, c), "lượt sau gọi lại được");
}

// ---- bàn vẽ được đúng nguyên nhân ----
/// Mọi sự kiện loại `kind` mà ghế `me` thấy từ đầu ván.
fn told(d: &Duel, me: Seat, kind: &str) -> Vec<EventView> {
    let mut d = d.clone();
    d.seen = [0, 0];
    let mut v = d.view(me).events;
    v.retain(|e| e.kind == kind);
    v
}
/// Lá, chỗ đứng và con số của từng sự kiện, đọc từ cả hai ghế.
fn marks_of(d: &Duel, kind: &str) -> Vec<(i32, i8, i8, i32)> {
    let one = |me| -> Vec<_> {
        let all = told(d, me, kind);
        all.iter()
            .map(|e| (e.card.id, e.card.side, e.card.slot, e.n))
            .collect()
    };
    assert_eq!(one(0), one(1));
    one(0)
}
/// Lá chắn dùng một lần thì vỡ (1), lá chắn mỗi lượt có lại thì chỉ lóe (0).
#[test]
fn la_chan_cuu_quai_trong_tran_thi_bao_dung_la() {
    for (code, broke) in [("LK-15", 1), ("US18", 0)] {
        let mut s = real();
        let (u, foe) = (s.unit(0, "AH-01"), s.unit(1, "CP11"));
        let print = i32::from(s.c(u).print);
        let quick = (broke == 1).then(|| s.hand(0, code));
        if quick.is_none() {
            s.gear(0, code, u);
        }
        let mut d = s.duel();
        if let Some(q) = quick {
            flow(&mut d, &[(q, 0)], &[u]);
        }
        assert!(marks_of(&d, "spared").is_empty());
        d.hit(u, Some(foe)).calm();
        assert_eq!(d.zone(u), Zone::Monster);
        assert_eq!(marks_of(&d, "spared"), [(print, 0, 0, broke)], "{code}");
    }
}
/// Hiệu ứng phá không được vì lá chắn: sự kiện đứng trước lúc mắt xích đó giải xong, và mắt xích đã làm việc của nó.
#[test]
fn la_chan_cuu_quai_khoi_hieu_ung_thi_ke_theo_mat_xich() {
    let mut s = bench(all(), "PT1", 3, 0).at(Stage::BattleStep);
    let (u, foe) = (s.unit(0, "AH-01"), s.unit(1, "CP11"));
    s.gear(0, "US18", u);
    let bomb = s.open(1, "5B11");
    let mut d = s.duel();
    d.hit(u, Some(foe));
    while !d.idle() {
        if d.may_use(bomb) {
            d.use_(bomb);
        } else {
            d.pass();
        }
    }
    assert_eq!(d.zone(u), Zone::Monster);
    let kinds: Vec<_> = told(&d, 0, "spared")
        .iter()
        .chain(&told(&d, 0, "stopped"))
        .map(|e| (e.card.slot, e.by))
        .collect();
    assert_eq!(kinds, [(0, 1), (0, 1)]);
    let mut all = d.clone();
    all.seen = [0, 0];
    let line: Vec<_> = all.view(0).events.into_iter().map(|e| e.kind).collect();
    let at = |k: &str| line.iter().position(|x| x == k).unwrap();
    assert!(at("activated") < at("spared") && at("stopped") < at("resolved"));
    assert_eq!(told(&d, 0, "resolved")[0].why, "applied");
}
/// Hiệu ứng phá bị lá chắn cản hết: giữa hai mốc của mắt xích chỉ có `spared` số 0, và nhật ký ghi "Đã bị chặn" nhờ đúng
/// điều đó. Làm được thêm việc khác, hoặc lá chắn vỡ (1), thì khác.
#[test]
fn hieu_ung_pha_bi_can_het_thi_mat_xich_chi_co_su_kien_la_chan() {
    for (shield, theme, want) in [
        ("US18", false, &[("spared", 0)][..]),
        ("US18", true, &[("spared", 0), ("lp", -300)]),
        ("LK-15", false, &[("spared", 1)]),
    ] {
        let mut s = real();
        let u = s.unit(1, "CK-02");
        if theme {
            s.unit(0, "PN12");
        }
        let gun = s.hand(0, "N13");
        let mut uses = vec![(gun, 0)];
        if shield == "US18" {
            s.gear(1, shield, u);
        } else {
            // Đáp trả bằng lá chắn rồi mới tới lượt phá.
            uses.push((s.set(1, shield), 0));
        }
        let mut d = s.duel();
        flow(&mut d, &uses, &[u]);
        d.calm();
        assert_eq!(d.zone(u), Zone::Monster, "{shield}");
        for me in [0, 1] {
            let mut all = d.clone();
            all.seen = [0, 0];
            let line = all.view(me).events;
            let end = line.iter().position(|e| e.kind == "resolved" && e.n == 1);
            let end = end.unwrap();
            assert_eq!(line[end].why, "applied");
            let from = line[..end]
                .iter()
                .rposition(|e| matches!(e.kind.as_str(), "activated" | "resolved"));
            let did: Vec<_> = line[from.unwrap() + 1..end]
                .iter()
                .map(|e| (e.kind.as_str(), e.n))
                .collect();
            assert_eq!(did, want, "{shield} {theme} ghế {me}");
        }
    }
}
/// Bàn vẽ tin rằng chỉ thấy `spared` là mắt xích không làm gì khác. Vì vậy hiệu ứng có phá không được làm thêm việc
/// mà nhật ký không kể, như khóa hoặc cho một khả năng. Lá mới vướng ở đây thì sửa cả ChainShield.cs.
#[test]
fn hieu_ung_co_pha_chi_lam_nhung_viec_nhat_ky_co_ke() {
    fn told(run: &[Item]) -> bool {
        run.iter().all(|i| match i {
            Item::Join(_) | Item::Op(Op::Coin { .. }) => true,
            Item::Op(Op::If { run, .. }) => told(run),
            Item::Op(Op::Give { give, .. }) => give
                .iter()
                .all(|g| matches!(g, Give::Atk(_) | Give::Def(_))),
            Item::Op(op) => matches!(
                op,
                Op::Destroy(_)
                    | Op::Negate(What::Attack)
                    | Op::Draw(_)
                    | Op::Damage(_)
                    | Op::Gain(_)
                    | Op::ToHand(_)
                    | Op::Reveal(_)
            ),
        })
    }
    let mut seen = false;
    for row in &all().rows {
        for e in &row.fx {
            if format!("{:?}", e.run).contains("Destroy(") {
                seen = true;
                assert!(told(&e.run), "{}: {:?}", row.code, e.run);
            }
        }
    }
    assert!(seen, "không thấy hiệu ứng nào có phá");
}
/// Đúng mắt xích đã chặn đòn, dù mắt xích khác giải sau nó cũng làm việc của mình.
#[test]
fn don_bi_chan_thi_biet_mat_xich_nao_chan() {
    let mut s = bench(all(), "PT1", 3, 0).at(Stage::BattleStep);
    let (u, foe) = (s.unit(0, "AH-01"), s.unit(1, "CP11"));
    let (first, last) = (s.set(1, "CKG17"), s.set(1, "PT13"));
    let mut d = s.duel();
    d.hit(u, Some(foe));
    for t in [first, last] {
        while !d.may_use(t) {
            d.pass();
        }
        d.use_(t);
    }
    d.calm();
    let mut all = d.clone();
    all.seen = [0, 0];
    let line: Vec<_> = all
        .view(0)
        .events
        .into_iter()
        .filter(|e| matches!(e.kind.as_str(), "stopped" | "resolved"))
        .map(|e| (e.kind, e.n, e.card.slot))
        .collect();
    let slot = |u| d.live.c(u).slot as i8;
    assert_eq!(line[0], ("stopped".into(), 0, slot(u)), "{line:?}");
    assert_eq!((line[1].0.as_str(), line[1].1), ("resolved", 2));
    assert_eq!(line.iter().filter(|e| e.0 == "stopped").count(), 1);
}
/// Số đổi vì hiệu ứng duy trì: sự kiện nằm trong mắt xích đặt lá đó xuống, hoặc mắt xích phá nó.
#[test]
fn so_doi_thi_biet_mat_xich_nao_doi() {
    for (seat, up) in [(0, false), (1, true)] {
        let mut s = bench(all(), "PT1", 3 + u16::from(seat), seat);
        // AH-01 không thuộc hệ được cộng nên không được nhắc tới.
        let u = s.unit(0, "5B5");
        s.unit(0, "AH-01");
        let base = s.stats(u).def;
        let lasting = if up {
            s.open(0, "5B11")
        } else {
            s.hand(0, "5B11")
        };
        let gun = s.open(1, "AH-14");
        let mut d = s.duel();
        let link = if up { (gun, 1) } else { (lasting, 0) };
        flow(&mut d, &[link], &[lasting]);
        assert_eq!(d.live.stats(u).def, base + if up { 0 } else { 250 });
        let mut all = d.clone();
        all.seen = [0, 0];
        for me in [0, 1] {
            let line: Vec<_> = all
                .view(me)
                .events
                .into_iter()
                .filter(|e| matches!(e.kind.as_str(), "activated" | "changed" | "resolved"))
                .map(|e| (e.kind, e.card.slot, e.by))
                .collect();
            let slot = |u| d.live.c(u).slot as i8;
            assert_eq!(line.len(), 3, "{line:?}");
            assert_eq!(line[1], ("changed".into(), slot(u), seat as i8));
        }
    }
}
/// Chọn thủ rồi thì bàn vẽ thế thủ ngay lúc còn hỏi có ai chặn không.
#[test]
fn quai_dang_cho_goi_cho_biet_the_dung() {
    for guard in [false, true] {
        let mut s = real();
        for code in ["AH-01", "CK-02"] {
            s.unit(0, code);
        }
        let boss = s.extra(0, "BD-E1");
        s.set(1, "AH-13");
        let mut d = s.duel();
        d.play(d.find(Act::Xyz, Some(boss)).unwrap()).unwrap();
        while d.live.summon.is_none() {
            let pick = usize::from(guard && d.q().ask == Ask::Stance);
            d.play(pick).unwrap();
        }
        assert_eq!((d.q().ask, d.who()), (Ask::Respond, 1));
        for me in [0, 1] {
            let v = serde_json::to_value(d.view(me)).unwrap();
            assert_eq!(v["summon"]["guard"], guard, "ghế {me}");
        }
        d.pass().calm();
        assert_eq!(d.live.c(boss).guard, guard);
    }
}
/// ZONE-6: quái giữ ô Extra không làm nguyên liệu được thì ô Extra kia không sáng.
#[test]
fn o_extra_thu_hai_chi_sang_khi_vao_duoc() {
    let mut s = real();
    let held = s.extra(0, "CW-E5");
    s.mv(held, Zone::Monster, 5, Why::Rule);
    let ah = s.unit(0, "AH-10");
    s.m(ah).slot = 3;
    let boss = s.extra(0, "AH-E1");
    let mut d = s.duel();
    let v = d.view(0);
    let link = v.actions.iter().find(|a| a.act == "link").unwrap();
    assert_eq!(link.places, [1], "chỉ ô chính dưới mũi tên của CW-E5");
    d.go(Act::Link, boss).calm();
    assert_eq!(d.live.c(boss).slot, 1);
}
/// Ô chính vừa trống vì lá đứng đó làm nguyên liệu cũng sáng, dù mũi tên trỏ vào nó là của quái còn ở lại.
#[test]
fn o_do_nguyen_lieu_de_lai_cung_sang() {
    let mut s = real();
    let held = s.extra(0, "CW-E5");
    s.mv(held, Zone::Monster, 5, Why::Rule);
    let ah = s.unit(0, "AH-10");
    s.m(ah).slot = 1;
    let boss = s.extra(0, "AH-E1");
    let mut d = s.duel();
    let v = d.view(0);
    let link = v.actions.iter().find(|a| a.act == "link").unwrap();
    assert_eq!(link.places, [1]);
    d.go(Act::Link, boss).calm();
    assert_eq!(d.live.c(boss).slot, 1);
}
