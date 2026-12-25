//! Chạy thử bản nháp mà không thêm lá vào kho: ván ngẫu nhiên giữa hai bộ có lá nháp. Chạy qua `python scripts/memes/draft.py play`.
//! Dùng: live <effects.jsonl> <bản nháp.jsonl> [số ván, mặc định 400]
//! Ván chẵn chọn bừa, ván lẻ là bot Thường đấu bot Thường. Tỉ lệ thắng chỉ tính ván bot, và chỉ là tín hiệu thô.
use meme_duel_core::duel::*;
use meme_duel_core::Deck;
use std::panic::{catch_unwind, set_hook, AssertUnwindSafe};
use std::sync::atomic::{AtomicU64, Ordering::Relaxed};
use std::sync::Mutex;
use std::{env, fs, process};

fn deck(rules: &Rules, old: usize, r: &mut Rng) -> Deck {
    let rows = &rules.rows;
    let theme = rows[old + r.below(rows.len() - old)].theme.clone();
    let mut pick = |extra: bool, new: usize, n: usize| {
        let mut own: Vec<usize> = (0..rows.len())
            .filter(|i| rows[*i].ty.extra() == extra && rows[*i].ty != Type::Token)
            .collect();
        r.shuffle(&mut own);
        // Lá nháp cùng hệ trước, rồi lá nháp khác, rồi lá cùng hệ trong kho: lá nháp có bạn để phối.
        let (mut fresh, mut rest): (Vec<usize>, Vec<usize>) = own.into_iter().partition(|i| *i >= old);
        fresh.sort_by_key(|i| rows[*i].theme != theme);
        fresh.truncate(new);
        rest.sort_by_key(|i| rows[*i].theme != theme);
        fresh.extend(rest);
        fresh.truncate(n);
        fresh.iter().map(|i| rows[*i].code.clone()).collect::<Vec<_>>()
    };
    let mut main = pick(false, 12, 44);
    main.retain(|c| c != "CP27");
    // Phép Dung hợp chung của kho, để quái Dung hợp nào cũng có đường ra sân.
    main.extend(vec!["CP27".to_string(); 3]);
    let extra = pick(true, 5, 15);
    Deck {
        id: theme.clone(),
        name: theme,
        main,
        extra,
    }
}

fn main() {
    let a: Vec<String> = env::args().collect();
    let games: u64 = a.get(3).map_or(400, |n| n.parse().expect("số ván"));
    let mut rows: Vec<Row> = fs::read_to_string(&a[1])
        .expect("không đọc được kho")
        .lines()
        .filter(|l| !l.trim().is_empty())
        .map(|l| serde_json::from_str(l).expect("kho hỏng"))
        .collect();
    let old = rows.len();
    for l in fs::read_to_string(&a[2]).expect("không đọc được bản nháp").lines() {
        let Ok(v) = serde_json::from_str::<serde_json::Value>(l) else { continue };
        if !v["row"].is_null() {
            rows.push(serde_json::from_value(v["row"].clone()).expect("chạy `check` trước"));
        }
    }
    let mine: Vec<String> = rows[old..].iter().map(|r| format!("{}: ", r.code)).collect();
    if rows.len() == old || check(&rows).iter().any(|e| mine.iter().any(|c| e.starts_with(c.as_str()))) {
        eprintln!("HỎNG: bản nháp không có lá mới hoặc còn lỗi, chạy `check` trước");
        process::exit(1)
    }
    let rules: &'static Rules = Box::leak(Box::new(Rules::new(rows)));
    let n = rules.rows.len();
    // Mỗi lá: số bộ có nó trong ván bot, số bộ thắng, số ván từng hiệu ứng lên chuỗi; rồi lý do kết thúc và ván sập.
    let tally = Mutex::new((vec![0u32; n], vec![0u32; n], vec![[0u32; 8]; n], [0u32; 5], vec![]));
    let next = AtomicU64::new(0);
    set_hook(Box::new(|_| ()));
    std::thread::scope(|s| {
        for _ in 0..4 {
            s.spawn(|| loop {
                let seed = next.fetch_add(1, Relaxed);
                if seed >= games {
                    return;
                }
                let mut r = Rng(seed);
                let two = [deck(rules, old, &mut r), deck(rules, old, &mut r)];
                let bot = seed % 2 == 1;
                let ran = catch_unwind(AssertUnwindSafe(|| {
                    let mut d = Duel::start(rules, &two, seed, (seed % 2) as Seat, false);
                    let mut seen = vec![];
                    while let Some(p) = &d.ask {
                        let i = match bot {
                            true => choose(&d, 1).unwrap(),
                            false => r.below(p.opts.len()),
                        };
                        d.play(i).unwrap();
                        for l in &d.live.chain {
                            if !seen.contains(&(l.print, l.effect)) {
                                seen.push((l.print, l.effect))
                            }
                        }
                    }
                    (seen, d.base.over.unwrap())
                }));
                let mut t = tally.lock().unwrap();
                let Ok((seen, (won, why))) = ran else {
                    let new = |c: &&String| rules.print(c) as usize >= old;
                    let cards: Vec<&String> = two.iter().flat_map(|d| d.main.iter().chain(&d.extra)).filter(new).collect();
                    t.4.push(format!("hạt giống {seed}, lá nháp trong hai bộ: {cards:?}"));
                    continue;
                };
                t.3[why as usize] += 1;
                for (p, e) in seen {
                    t.2[p as usize][e as usize] += 1;
                }
                for (seat, dk) in two.iter().enumerate().filter(|_| bot) {
                    let mut codes: Vec<&String> = dk.main.iter().chain(&dk.extra).collect();
                    codes.sort();
                    codes.dedup();
                    for c in codes {
                        let p = rules.print(c) as usize;
                        t.0[p] += 1;
                        t.1[p] += u32::from(won == seat as i8);
                    }
                }
            });
        }
    });
    let t = tally.into_inner().unwrap();
    let mut never = vec![];
    for (p, r) in rules.rows.iter().enumerate().skip(old) {
        let live = |k: &usize| r.fx[*k].kind != Kind::Static;
        let fx: Vec<String> = (0..r.fx.len()).filter(live).map(|k| format!("{}:{}", k + 1, t.2[p][k])).collect();
        never.extend((0..r.fx.len()).filter(live).filter(|k| t.2[p][*k] == 0).map(|k| format!("{} {} (hiệu ứng {})", r.code, r.name, k + 1)));
        let rate = 100 * t.1[p] / t.0[p].max(1);
        println!("{}\t{}\t{} bộ\tthắng {rate}%\t{}", r.code, r.name, t.0[p], fx.join(" "));
    }
    eprintln!("{games} ván, kết thúc [lp, deck, win_card, surrender, aborted] = {:?}", t.3);
    eprintln!("chưa lên chuỗi: {} hiệu ứng: {}", never.len(), never.join(", "));
    if !t.4.is_empty() {
        eprintln!("HỎNG: {} ván sập:\n{}", t.4.len(), t.4.join("\n"));
        process::exit(1)
    }
}
