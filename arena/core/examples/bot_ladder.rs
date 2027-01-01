//! Đo bot trong lõi, không cần Unity. Xem docs/rust/BOT-C3.md.
//! cargo run --release --locked -p meme-duel-core --example bot_ladder -- [số cụm] [seed] [luồng] [31|12|32]
use meme_duel_core::duel::{choose, pool, Act, Ask, Duel, Reason, Rng};
use serde::Serialize;
use serde_json::{json, Value};
use std::time::Instant;

const PAIRS: [[u8; 2]; 3] = [[3, 1], [1, 2], [3, 2]];

#[derive(Clone, Copy, Debug, Serialize)]
struct Block {
    seed: u64,
    decks: [usize; 2],
}

// Xoay vòng sau khi trộn danh sách bộ. Chạy đủ mỗi vòng thì mỗi bộ ở A và B đúng một lần.
fn schedule(n: usize, count: usize, seed: u64) -> Vec<Block> {
    assert!(n > 1 && count > 0 && count <= n * (n - 1) / 2);
    let mut r = Rng(seed);
    let mut ids: Vec<_> = (0..n).collect();
    r.shuffle(&mut ids);
    (0..count)
        .map(|i| Block {
            seed: r.below(u32::MAX as usize) as u64,
            decks: [ids[i % n], ids[(i + 1 + i / n) % n]],
        })
        .collect()
}

#[derive(Debug, Serialize)]
struct Game {
    swap: bool,
    first: u8,
    higher: u8,
    winner: i8,
    reason: Reason,
    moves: usize,
    turn: u16,
}

#[derive(Default)]
struct Times {
    all: Vec<u64>,
    actions: Vec<u64>,
    replies: Vec<u64>,
}
fn play(
    block: Block,
    pair: [u8; 2],
    swap: bool,
    first: u8,
    higher: u8,
    times: &mut [Times; 2],
) -> Game {
    let mut decks = block.decks.map(|i| pool().decks[i].clone());
    if swap {
        decks.swap(0, 1);
    }
    let mut d = Duel::start(&pool().rules, &decks, block.seed, first, false);
    while let Some(p) = &d.ask {
        let side = usize::from(p.seat == higher);
        let start = Instant::now();
        let at = choose(&d, pair[side]).expect("máy bỏ câu");
        let ns = start.elapsed().as_nanos() as u64;
        times[side].all.push(ns);
        match p.ask {
            Ask::Act => times[side].actions.push(ns),
            Ask::Respond | Ask::Trigger | Ask::Order => times[side].replies.push(ns),
            _ => {}
        }
        assert_ne!(p.opts[at].act, Act::Back, "{block:?}");
        d.play(at).unwrap();
    }
    let (winner, reason) = d.base.over.unwrap();
    assert_ne!(reason, Reason::Aborted, "{block:?}");
    let copy = Duel::replay(&pool().rules, &d.tape(&decks, block.seed, first)).unwrap();
    for seat in [0, 1] {
        assert_eq!(d.view(seat), copy.view(seat), "{block:?}");
    }
    Game {
        swap,
        first,
        higher,
        winner,
        reason,
        moves: d.moves.len(),
        turn: d.live.turn,
    }
}

#[derive(Serialize)]
struct Trial {
    block: Block,
    games: Vec<Game>,
}

fn timing(ns: &mut [u64]) -> Value {
    if ns.is_empty() {
        return Value::Null;
    }
    ns.sort_unstable();
    let ms = |p: usize| ns[(p * ns.len()).div_ceil(100) - 1] as f64 / 1e6;
    json!({"calls": ns.len(), "p50_ms": ms(50), "p95_ms": ms(95), "p99_ms": ms(99), "max_ms": ms(100),
         "over_16_67_ms": ns.iter().filter(|x| **x > 16_666_667).count()})
}

// Cùng một seed trong tám ván. Lấy mẫu lại cả cụm, không coi tám ván này là độc lập.
fn ci95(means: &[f64], seed: u64) -> [f64; 2] {
    let mut rng = Rng(seed);
    let n = means.len();
    let mut draw: Vec<f64> = (0..10_000)
        .map(|_| (0..n).map(|_| means[rng.below(n)]).sum::<f64>() / n as f64)
        .collect();
    draw.sort_unstable_by(f64::total_cmp);
    [draw[249], draw[9749]]
}
fn stats(trials: &[Trial], keep: impl Fn(&Game) -> bool, seed: u64) -> Value {
    let mut wins = 0;
    let mut ties = 0;
    let mut total = 0;
    let mut win_rate = vec![];
    let mut score = vec![];
    for t in trials {
        let (mut w, mut d, mut n) = (0, 0, 0);
        for game in t.games.iter().filter(|g| keep(g)) {
            n += 1;
            w += i32::from(game.winner == game.higher as i8);
            d += i32::from(game.winner == -1);
        }
        wins += w;
        ties += d;
        total += n;
        win_rate.push(f64::from(w) / f64::from(n));
        score.push((f64::from(w) + 0.5 * f64::from(d)) / f64::from(n));
    }
    json!({"won": wins, "drawn": ties, "lost": total-wins-ties, "games": total,
    "win": f64::from(wins)/f64::from(total), "win_ci95": ci95(&win_rate, seed),
    "points": (f64::from(wins)+0.5*f64::from(ties))/f64::from(total), "points_ci95": ci95(&score, seed)})
}

fn compare(blocks: &[Block], pair: [u8; 2], threads: usize, seed: u64) -> Value {
    let start = Instant::now();
    let (mut results, mut totals) = (vec![], <[Times; 2]>::default());
    std::thread::scope(|s| {
        let run = |chunk: &[Block]| {
            let mut times = <[Times; 2]>::default();
            let trials = chunk
                .iter()
                .map(|&block| {
                    let mut games = Vec::new();
                    for swap in [false, true] {
                        for first in [0, 1] {
                            for higher in [0, 1] {
                                games.push(play(block, pair, swap, first, higher, &mut times));
                            }
                        }
                    }
                    Trial { block, games }
                })
                .collect::<Vec<_>>();
            (trials, times)
        };
        let tasks: Vec<_> = blocks
            .chunks(blocks.len().div_ceil(threads))
            .map(|chunk| s.spawn(move || run(chunk)))
            .collect();
        for task in tasks {
            let (trials, times) = task.join().unwrap();
            results.extend(trials);
            for (all, part) in totals.iter_mut().zip(times) {
                all.all.extend(part.all);
                all.actions.extend(part.actions);
                all.replies.extend(part.replies);
            }
        }
    });
    let all = stats(&results, |_| true, seed);
    let seconds = start.elapsed().as_secs_f64();
    eprintln!(
        "Máy {} gặp {} · {} ván · {:.1}s · thắng {:.1}%",
        pair[1],
        pair[0],
        results.len() * 8,
        seconds,
        all["win"].as_f64().unwrap() * 100.0
    );
    let latency = totals.map(|mut v| json!({
        "all":timing(&mut v.all), "actions":timing(&mut v.actions), "replies":timing(&mut v.replies)
    }));
    json!({"lower":pair[0], "higher":pair[1], "higher_result":all, "seconds":seconds,
        "first":stats(&results, |g|g.first==g.higher, seed), "second":stats(&results, |g|g.first!=g.higher, seed),
        "seat0":stats(&results, |g|g.higher==0, seed),"seat1":stats(&results, |g|g.higher==1, seed),
        "deck_a":stats(&results, |g|g.higher==u8::from(g.swap),seed),
        "deck_b":stats(&results, |g|g.higher!=u8::from(g.swap),seed),
        "latency_lower":latency[0],"latency_higher":latency[1],"trials":results})
}
fn main() {
    let mut args = std::env::args().skip(1);
    let n = pool().decks.len();
    let blocks = args.next().map_or(4 * n, |v| v.parse().unwrap());
    let seed = args.next().map_or(20261227u64, |v| v.parse().unwrap());
    let threads = args.next().map_or(1usize, |v| v.parse().unwrap());
    assert!((1..=4).contains(&threads));
    let filter = args.next();
    assert!(args.next().is_none());
    let pairs = PAIRS
        .into_iter()
        .filter(|[lo, hi]| filter.as_ref().is_none_or(|s| s == &format!("{lo}{hi}")))
        .collect::<Vec<_>>();
    assert!(!pairs.is_empty(), "Chọn 31, 12 hoặc 32");
    let schedule = schedule(n, blocks, seed);
    let results = pairs
        .iter()
        .map(|pair| compare(&schedule, *pair, threads, seed))
        .collect::<Vec<_>>();
    let ids = pool().decks.iter().map(|d| &d.id).collect::<Vec<_>>();
    let output = json!({"seed":seed, "threads":threads, "blocks":blocks, "effects":pool().effects,"ids":ids,"results":results});
    println!("{output}");
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::BTreeSet;

    #[test]
    fn unique_pairs_and_equal_use() {
        let n = pool().decks.len();
        let mut hits = vec![[0; 2]; n];
        let mut pairs = BTreeSet::new();
        let mut seeds = BTreeSet::new();
        for block in schedule(n, 4 * n, 20261227) {
            assert!(seeds.insert(block.seed));
            let [a, b] = block.decks;
            assert_ne!(a, b);
            assert!(pairs.insert((a.min(b), a.max(b))));
            hits[a][0] += 1;
            hits[b][1] += 1;
        }
        assert!(hits.iter().all(|v| v == &[4, 4]));
    }
    #[test]
    fn confidence_keeps_swapped_games_together() {
        assert_eq!(ci95(&[0.5; 16], 7), [0.5, 0.5]);
        assert_eq!(ci95(&[0.0, 1.0], 7), [0.0, 1.0]);
    }
}
