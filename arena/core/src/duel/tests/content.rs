//! Bước 18 và 19: các lá đang có, viết bằng dòng dữ liệu của lõi mới.
use crate::duel::*;
use crate::Deck;
use std::collections::BTreeSet;
use std::sync::atomic::{AtomicU64, Ordering::Relaxed};
use std::sync::Mutex;

const CARDS: &str = include_str!("../../../../data/effects.jsonl");
/// Số lá còn trùng hiệu ứng với lá khác. Chỉ được giảm: chặng 2 viết hiệu ứng riêng cho từng lá.
const SAME: usize = 130;

pub fn all() -> &'static Rules {
    &pool().rules
}
fn rows() -> Vec<Row> {
    CARDS
        .lines()
        .map(|l| serde_json::from_str(l).unwrap_or_else(|e| panic!("{e}: {l}")))
        .collect()
}
#[test]
fn every_card_in_the_game_loads() {
    let bad = check(&rows());
    let (same, bad): (Vec<_>, Vec<_>) = bad
        .into_iter()
        .partition(|b| b.contains("trùng hiệu ứng với"));
    assert!(bad.is_empty(), "{} lỗi:\n{}", bad.len(), bad.join("\n"));
    assert_eq!(same.len(), SAME, "số lá trùng hiệu ứng, giảm thì hạ SAME");
}
#[test]
fn every_ready_deck_is_legal() {
    let rules = all();
    for d in &pool().decks {
        let of = |ids: &[String]| {
            ids.iter()
                .map(|c| rules.rows.iter().find(|r| r.code == *c).unwrap())
                .collect::<Vec<_>>()
        };
        legal_deck(&of(&d.main), &of(&d.extra)).unwrap_or_else(|e| panic!("{}: {e}", d.name));
    }
}

/// Lá tìm bài phải còn ít nhất một lá để tìm trong cả kho.
#[test]
fn every_search_can_find_something() {
    let rows = &all().rows;
    let mut s = State::empty(all(), 1, 0);
    let mut here: Vec<Uid> = vec![];
    for r in rows.iter().filter(|r| !r.ty.extra()) {
        here.push(s.add(0, &r.code, Zone::Deck));
    }
    let mut dead = vec![];
    for r in rows {
        for op in r.fx.iter().flat_map(|e| ops(&e.run)).flat_map(Op::deep) {
            for sel in op.sels() {
                let Sel::Pick(p) = sel else { continue };
                if p.of.at == [Zone::Deck] && !here.iter().any(|u| s.suits(&p.of, *u, 0)) {
                    dead.push(&r.name);
                }
            }
        }
    }
    assert!(dead.is_empty(), "không có gì để tìm: {dead:?}");
}
/// Quái Dung hợp cần phép Dung hợp, quái Nghi lễ cần phép Nghi lễ.
#[test]
fn ready_decks_can_summon_their_bosses() {
    for d in &pool().decks {
        let has = |ids: &[String], test: &dyn Fn(&Row) -> bool| {
            ids.iter()
                .any(|c| test(&all().rows[all().print(c) as usize]))
        };
        let brews = |r: &Row| {
            let mut all = r.fx.iter().flat_map(|e| ops(&e.run));
            all.any(|o| matches!(o, Op::Fuse { .. }))
        };
        let fusion = has(&d.extra, &|r| r.ty == Type::Fusion);
        let ritual = has(&d.main, &|r| r.ty == Type::Ritual);
        assert!(!fusion || has(&d.main, &brews), "{}: Dung hợp", d.name);
        let rite = has(&d.main, &|r| r.ty == Type::Rite);
        assert!(!ritual || rite, "{}: Nghi lễ", d.name);
    }
}
/// Hai bộ ngẫu nhiên, mỗi bộ xoay quanh một hệ để lá cùng hệ gặp nhau.
pub fn family(r: &mut Rng) -> Deck {
    let rows = &all().rows;
    let theme = &rows[r.below(rows.len())].theme;
    let mut pick = |extra: bool, n: usize| {
        let mut own: Vec<&Row> = rows.iter().filter(|x| x.ty.extra() == extra).collect();
        r.shuffle(&mut own);
        own.sort_by_key(|x| x.theme != *theme);
        own.truncate(n);
        own.iter().map(|x| x.code.clone()).collect()
    };
    let mut main: Vec<String> = pick(false, 47);
    main.retain(|c| c != "CP27");
    // Phép Dung hợp chung, để quái Dung hợp của hệ nào cũng ra sân được.
    main.extend(vec!["CP27".to_string(); 3]);
    Deck {
        id: theme.clone(),
        name: theme.clone(),
        main,
        extra: pick(true, 15),
    }
}
/// Chạy `run` cho mọi hạt giống dưới `MEME_DUELS`, mặc định `few`, trên bốn luồng. Trả về số ván.
pub fn seeds(few: u64, run: impl Fn(u64) + Sync) -> u64 {
    let many = std::env::var("MEME_DUELS").map_or(few, |n| n.parse().unwrap());
    let next = AtomicU64::new(0);
    std::thread::scope(|s| {
        for _ in 0..4 {
            s.spawn(|| loop {
                let seed = next.fetch_add(1, Relaxed);
                if seed >= many {
                    return;
                }
                run(seed);
            });
        }
    });
    many
}
/// Mọi hiệu ứng lên chuỗi phải dùng được ít nhất một lần. `MEME_DUELS=6000` để soi hết kho.
#[test]
fn real_decks_play_to_the_end() {
    let seen = Mutex::new(BTreeSet::<(Print, u8)>::new());
    let many = seeds(40, |seed| {
        let mut r = Rng(seed);
        let two = [family(&mut r), family(&mut r)];
        let mut mine = BTreeSet::new();
        let (_, why) = super::fuzz::play(all(), &two, seed, |d| {
            let links = d.live.chain.iter();
            mine.extend(links.map(|l| (l.print, l.effect)));
        });
        assert_ne!(why, Reason::Aborted, "hạt giống {seed}");
        seen.lock().unwrap().extend(mine);
    });
    let seen = seen.into_inner().unwrap();
    let mut never = vec![];
    for (p, r) in all().rows.iter().enumerate() {
        for (k, e) in r.fx.iter().enumerate() {
            if e.kind != Kind::Static && !seen.contains(&(p as Print, k as u8)) {
                never.push(format!("{} {} ({k})", r.code, r.name));
            }
        }
    }
    println!(
        "chưa lên chuỗi: {} hiệu ứng: {}",
        never.len(),
        never.join(", ")
    );
    if many >= 6000 {
        // Riêng hiệu ứng thứ hai của lá này có phép thử ngay dưới.
        never.retain(|n| !(n.starts_with("AE-E5 ") && n.ends_with(" (1)")));
        assert!(never.is_empty(), "{never:?}");
    }
}
/// Hiệu ứng duy nhất mà 6.000 ván không gặp: ba quái cấp 3, thắng một trận đánh, rồi phải có phép cùng bộ trong mộ.
#[test]
fn gatsby_takes_a_spell_back_after_winning_a_battle() {
    let mut s = State::empty(all(), 3, 0);
    for seat in 0..2 {
        for _ in 0..5 {
            s.add(seat, "PT1", Zone::Deck);
        }
    }
    let mine = s.unit(0, "AE-E5");
    let foe = s.unit(1, "PT1");
    let spell = s.grave(0, "AE-11");
    let mut d = s.duel();
    d.hit(mine, Some(foe));
    while !d.may_use(mine) {
        d.pass();
    }
    d.use_(mine);
    if d.q().ask == Ask::Target {
        d.take(spell);
    }
    d.calm();
    assert_eq!(d.zone(foe), Zone::Grave);
    assert_eq!(d.zone(spell), Zone::Hand);
}
/// Ghi lời in của cả kho ra `arena/out/loi-in.txt` để người đọc soát câu chữ.
#[test]
#[ignore = "chỉ chạy khi cần đọc"]
fn write_every_text() {
    let rows = &all().rows;
    let lines = rows.iter().map(|r| {
        let text = card_text(r, rows).replace('\n', " / ");
        format!("{} {} [{:?}] {text}\n", r.code, r.name, r.ty)
    });
    let out = concat!(env!("CARGO_MANIFEST_DIR"), "/../out");
    std::fs::create_dir_all(out).unwrap();
    std::fs::write(format!("{out}/loi-in.txt"), lines.collect::<String>()).unwrap();
}

/// Lá đang cất (chưa có ảnh xác nhận) thì bộ tự xếp không dùng được, và lời báo chỉ đúng lá đó.
#[test]
fn a_shelved_card_is_refused_by_code() {
    for held in ["N4", "N22", "BR-12", "BR-13"] {
        let mut d = pool().decks[0].clone();
        assert!(pool().deck(&d).is_ok());
        d.main[0] = held.into();
        assert!(pool().deck(&d).unwrap_err().starts_with(held));
    }
}
