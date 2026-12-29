//! Soát bằng kho thật. Chạy lại đúng một ván bằng MEME_AUDIT_SEED, không cần ghi băng cá nhân.
mod choices;
mod draw;
mod groups;
mod material;
mod matrix;
mod pressure;
mod progress;

use super::fuzz;
use crate::duel::*;
use crate::Deck;
use std::collections::BTreeMap;
use std::sync::atomic::{AtomicU64, Ordering::Relaxed};
use std::sync::Mutex;

/// Hai ván bộ dựng sẵn đảo người đi trước, rồi một ván xếp lại từ kho được phép chơi.
fn pair(i: u64) -> [Deck; 2] {
    let known = &pool().decks;
    let n = known.len();
    let j = (i / 3) as usize;
    let mut r = Rng(!i);
    [0, 1].map(|seat| {
        let draft = if i % 3 == 2 {
            let mut pick = |extra: bool, count| {
                let mut rows: Vec<_> = pool()
                    .rules
                    .rows
                    .iter()
                    .filter(|row| row.ty.extra() == extra && row.ty != Type::Token)
                    .filter(|row| {
                        crate::catalog()
                            .code(&row.code)
                            .is_some_and(|k| !crate::card(k).held && crate::card(k).limit > 0)
                    })
                    .collect();
                r.shuffle(&mut rows);
                rows.into_iter()
                    .take(count)
                    .map(|row| row.code.clone())
                    .collect()
            };
            Deck {
                main: pick(false, 40 + (j + seat * 10) % 21),
                extra: pick(true, (j + seat * 7) % 16),
                ..Deck::default()
            }
        } else {
            known[if seat == 0 {
                j % n
            } else {
                (j % n + j / n) % n
            }]
            .clone()
        };
        pool()
            .deck(&draft)
            .unwrap_or_else(|e| panic!("{} {e}", draft.id))
    })
}

fn same(d: &Duel, e: &Duel) {
    assert!(
        d.base == e.base && d.live == e.live && d.mid == e.mid,
        "khác bàn"
    );
    assert!(
        d.past == e.past && d.seen == e.seen && d.news() == e.news(),
        "khác lịch sử"
    );
    assert!(d.ask == e.ask && d.answers == e.answers && d.moves == e.moves && d.own == e.own);
    assert_eq!(
        (d.steps, d.idle, d.backs, d.halted),
        (e.steps, e.idle, e.backs, e.halted)
    );
    for me in [0, 1] {
        assert!(
            d.view(me) == e.view(me),
            "ghế {me} nhận hai kết quả khác nhau"
        );
    }
}

fn verify(d: &Duel, decks: &[Deck; 2], seed: u64, first: Seat) {
    let bytes = serde_json::to_vec(&d.tape(decks, seed, first)).unwrap();
    let tape = serde_json::from_slice(&bytes).unwrap();
    same(d, &Duel::replay(&pool().rules, &tape).unwrap());
}

fn intact(s: &State, ids: &[(Print, Seat)]) {
    fuzz::sound(s, ids.len());
    assert!(s.cards.len() >= ids.len());
    for (i, c) in s.cards.iter().enumerate() {
        if let Some(id) = ids.get(i) {
            assert_eq!((c.print, c.owner), *id, "lá số {i} đổi danh tính");
        } else {
            assert_eq!(s.r.rows[c.print as usize].ty, Type::Token);
        }
    }
}

#[derive(Default)]
struct Results {
    progress: progress::Summary,
    coverage: matrix::Coverage,
    ends: BTreeMap<String, u64>,
    turns: (u16, u64),
    moves: (usize, u64),
    total: usize,
    opts: usize,
    events: usize,
    chain: usize,
    early: Vec<u64>,
}

fn one(i: u64, results: &Mutex<Results>) {
    let decks = pair(i);
    let mut r = Rng(i ^ 0x6175_6469_7400);
    let first = if i % 3 == 2 {
        r.below(2) as u8
    } else {
        (i % 3) as u8
    };
    let mut d = Duel::start(&pool().rules, &decks, i, first, i.is_multiple_of(5));
    let ids: Vec<_> = decks
        .iter()
        .enumerate()
        .flat_map(|(seat, deck)| {
            deck.main
                .iter()
                .chain(&deck.extra)
                .map(move |c| (pool().rules.print(c), seat as Seat))
        })
        .collect();
    let (mut opts, mut chain) = (0, 0);
    let mut scan = progress::Trace::default();
    let trace = std::env::var_os("MEME_AUDIT_TRACE").is_some()
        && std::env::var_os("MEME_AUDIT_SEED").is_some();
    intact(&d.base, &ids);
    while let Some(p) = &d.ask {
        choices::check(&d);
        scan.watch(&d, i);
        opts += p.opts.len();
        chain = chain.max(d.live.chain.len());
        let n = p.opts.len();
        let k = fuzz::luck(&mut r, p);
        if trace {
            let s = &d.live;
            let o = p.opts[k];
            let show = |u: Uid| &s.row(u).code;
            let hand: Vec<_> = s.p[s.active as usize]
                .hand
                .iter()
                .copied()
                .map(show)
                .collect();
            let field: Vec<_> = s.field(s.active).map(show).collect();
            println!(
                "L{} B{} G{}/{} {:?} {:?} {:?} {:?} #{} {hand:?} {field:?} cấm={}",
                s.turn,
                d.steps,
                s.active,
                p.seat,
                s.stage,
                p.ask,
                o.act,
                o.card.map(show),
                p.opts.len(),
                s.bars.len()
            );
        }
        if d.moves.len() == 3 {
            assert_eq!(d.play(n), Err(Refused::Index));
            assert_eq!(d.play(usize::MAX), Err(Refused::Index));
            verify(&d, &decks, i, first);
        }
        d.play(k).unwrap();
        intact(&d.base, &ids);
    }
    assert_eq!(d.play(0), Err(Refused::Over));
    verify(&d, &decks, i, first);
    let (winner, why) = d.base.over.unwrap();
    assert!(
        (-1..=1).contains(&winner) && matches!(why, Reason::Lp | Reason::Deck | Reason::WinCard),
        "không kết thúc bình thường: {:?}, {} câu, {} lượt",
        d.base.over,
        d.moves.len(),
        d.base.turn
    );
    let mut out = results.lock().unwrap();
    out.coverage.observe(&d, i);
    out.progress.add(scan, d.base.turn, i);
    *out.ends.entry(format!("{why:?}")).or_default() += 1;
    out.total += d.moves.len();
    out.opts += opts;
    out.events += d.past.len();
    out.moves = out.moves.max((d.moves.len(), i));
    out.turns = out.turns.max((d.base.turn, i));
    out.chain = out.chain.max(chain);
    if d.base.turn == 1 {
        out.early.push(i);
    }
}

#[test]
fn audit_duels() {
    let n = std::env::var("MEME_AUDIT_DUELS").map_or(6, |n| n.parse::<u64>().unwrap());
    assert!(n > 0);
    let start = std::env::var("MEME_AUDIT_SEED")
        .ok()
        .map(|n| n.parse::<u64>().unwrap());
    let next = AtomicU64::new(start.unwrap_or_default());
    let end = start.map_or(n, |i| i + 1);
    let out = Mutex::new(Results::default());
    std::thread::scope(|scope| {
        let workers = if start.is_some() || n <= 6 { 1 } else { 3 };
        for _ in 0..workers {
            scope.spawn(|| loop {
                let i = next.fetch_add(1, Relaxed);
                if i >= end {
                    break;
                }
                std::panic::catch_unwind(|| one(i, &out))
                    .unwrap_or_else(|_| panic!("MEME_AUDIT_SEED={i}"));
            });
        }
    });
    let mut out = out.into_inner().unwrap();
    out.early.sort_unstable();
    out.progress.report();
    if start.is_none() {
        out.coverage.report(n);
    }
    println!(
        "Kết quả {:?}, {} câu, {} lựa chọn, {} sự kiện, chuỗi dài nhất {}. \
        Dài nhất (số, hạt giống) {:?} câu, {:?} lượt. Kết thúc lượt đầu {:?}.",
        out.ends, out.total, out.opts, out.events, out.chain, out.moves, out.turns, out.early
    );
}
