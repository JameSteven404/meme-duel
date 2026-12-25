//! Development tools. Run from the repository root. The game itself loads the Rust DLL.
use meme_duel_core::*;
use std::collections::BTreeMap;
use std::fs::{self, File};
use std::io::{BufWriter, Write};
use std::path::Path;
type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;

fn main() -> Result<()> {
    let args: Vec<_> = std::env::args().collect();
    let dir = args.get(2).map_or("arena/out/lab", String::as_str);
    let path = Path::new(dir);
    match args.get(1).map(String::as_str) {
        Some("balance") => balance(
            path,
            args.get(3).map(|s| s.parse()).transpose()?.unwrap_or(2),
            args.get(4)
                .map(|s| s.parse())
                .transpose()?
                .unwrap_or(20261225),
            args.get(5).map(|s| s.parse()).transpose()?.unwrap_or(1),
        ),
        Some("art") => art::export(path),
        Some("framing-input") => art::framing_input(dir),
        Some("catalog") => {
            fs::create_dir_all(path)?;
            fs::write(path.join("library.json"), serde_json::to_vec(&library()?)?)?;
            Ok(())
        }
        _ => {
            println!(
                "meme-lab balance <folder> [seeds] [base-seed] [bot 0..2] | art <folder> | framing-input <code> | catalog <folder>"
            );
            Ok(())
        }
    }
}
mod art;

/// Danh mục cho bộ in lá và các trang tra cứu: chữ, loại và chỉ số theo luật mới.
fn library() -> Result<serde_json::Value> {
    let mut book = serde_json::to_value(catalog())?;
    let rows = &duel::pool().rules.rows;
    // Lá chưa có luật mới thì cất lại, giữ tên và tranh.
    for (at, card) in catalog().cards.iter().enumerate() {
        if !card.held && !catalog().prints.contains(&at) {
            book["cards"][at]["original"]["held"] = true.into();
        }
    }
    for (row, &at) in rows.iter().zip(&catalog().prints) {
        let serde_json::Value::Object(face) = serde_json::to_value(duel::printed(row, rows))?
        else {
            return Err("Mặt lá không phải đối tượng.".into());
        };
        let card = &mut book["cards"][at];
        for (key, value) in face {
            let home = match key.as_str() {
                "code" => continue,
                "name" | "arrows" => &mut card["original"][key],
                _ => &mut card[key],
            };
            *home = value;
        }
        card["recipe"] = "".into();
        card["title"] = card["theme"].clone();
    }
    Ok(book)
}

/// Một bộ mẫu đã đánh ra sao, đếm trên mọi ván của nó.
#[derive(Default)]
struct Stats {
    games: usize,
    wins: usize,
    draws: usize,
    firsts: usize,
    first_wins: usize,
    turns: usize,
    summons: usize,
    effects: usize,
}
/// Mỗi cặp bộ mẫu đánh nhau, đổi người đi trước trên cùng hạt giống. Máy chỉ thấy phần bài được thấy.
fn balance(path: &Path, seeds: u64, base_seed: u64, level: u8) -> Result<()> {
    if !(1..=1000).contains(&seeds) || level > 2 || base_seed > u64::MAX / 2 {
        return Err(
            "lab balance <thư mục> [1..1000 hạt giống mỗi cặp] [hạt giống đầu] [máy 0..2]".into(),
        );
    }
    let pool = duel::pool();
    let rows = &pool.rules.rows;
    let mut stats: Vec<Stats> = pool.decks.iter().map(|_| Stats::default()).collect();
    let mut used = vec![0usize; rows.len()];
    let mut ends = BTreeMap::<String, usize>::new();
    let mut lengths = vec![];
    let (mut starts, mut draws) = (0, 0);
    fs::create_dir_all(path)?;
    let mut games = BufWriter::new(File::create(path.join("games.csv"))?);
    writeln!(
        games,
        "home,away,seed,first,winner,turns,answers,reason,home_lp,away_lp"
    )?;
    for (i, d) in pool.decks.iter().enumerate() {
        for (j, e) in pool.decks.iter().enumerate().skip(i + 1) {
            for game in 0..seeds * 2 {
                let seed = base_seed + game / 2 * 104_729 + i as u64 * 1009 + j as u64 * 41;
                let first = (game % 2) as duel::Seat;
                let lost = |why: &str| format!("{} gặp {}, hạt giống {seed}: {why}", d.id, e.id);
                let mut m = duel::Match::start([d.clone(), e.clone()], seed, first, false)?;
                while let Some(ask) = &m.duel.ask {
                    let pick =
                        duel::choose(&m.duel, level).ok_or_else(|| lost("máy không chọn"))?;
                    let (seat, opt) = (ask.seat as usize, ask.opts[pick]);
                    let s = &mut stats[[i, j][seat]];
                    use duel::Act::*;
                    match opt.act {
                        Summon | Flip | OwnWay | Synchro | Xyz | Link => s.summons += 1,
                        Activate => s.effects += 1,
                        _ => {}
                    }
                    if let (
                        Summon | Set | Flip | OwnWay | Synchro | Xyz | Link | Activate,
                        Some(u),
                    ) = (opt.act, opt.card)
                    {
                        used[m.duel.live.c(u).print as usize] += 1;
                    }
                    m.duel.play(pick).map_err(|_| lost("nước đi bị từ chối"))?;
                }
                let end = &m.duel.base;
                let (winner, why) = end.over.ok_or_else(|| lost("ván dừng giữa chừng"))?;
                let why = serde_json::to_value(why)?
                    .as_str()
                    .unwrap_or_default()
                    .to_owned();
                writeln!(
                    games,
                    "{},{},{seed},{first},{winner},{},{},{why},{},{}",
                    d.id,
                    e.id,
                    end.turn,
                    m.duel.moves.len(),
                    end.p[0].lp,
                    end.p[1].lp
                )?;
                *ends.entry(why).or_default() += 1;
                lengths.push(end.turn);
                starts += usize::from(winner == first as i8);
                draws += usize::from(winner < 0);
                for (seat, k) in [(0, i), (1, j)] {
                    let (s, won) = (&mut stats[k], winner == seat);
                    s.games += 1;
                    s.wins += usize::from(won);
                    s.draws += usize::from(winner < 0);
                    s.firsts += usize::from(first as i8 == seat);
                    s.first_wins += usize::from(won && first as i8 == seat);
                    s.turns += usize::from(end.turn);
                }
            }
        }
    }
    let pct = |n: usize, of: usize| 100. * n as f64 / of.max(1) as f64;
    let mut file = BufWriter::new(File::create(path.join("decks.csv"))?);
    writeln!(file, "deck,games,wins,draws,win_pct,win_first_pct,win_second_pct,avg_turns,summons_per_duel,effects_per_duel")?;
    for (d, s) in pool.decks.iter().zip(&stats) {
        let per = |n: usize| n as f64 / s.games as f64;
        writeln!(
            file,
            "{},{},{},{},{:.2},{:.2},{:.2},{:.2},{:.2},{:.2}",
            d.id,
            s.games,
            s.wins,
            s.draws,
            pct(s.wins, s.games),
            pct(s.first_wins, s.firsts),
            pct(s.wins - s.first_wins, s.games - s.firsts),
            per(s.turns),
            per(s.summons),
            per(s.effects)
        )?;
    }
    let mut file = BufWriter::new(File::create(path.join("cards.csv"))?);
    writeln!(file, "code,decks,played")?;
    for (r, n) in rows.iter().zip(&used) {
        let has = |d: &&Deck| d.main.contains(&r.code) || d.extra.contains(&r.code);
        writeln!(
            file,
            "{},{},{n}",
            r.code,
            pool.decks.iter().filter(has).count()
        )?;
    }
    lengths.sort_unstable();
    let n = lengths.len();
    let summary = serde_json::json!({
        "effects": pool.effects, "bot": level, "seeds_per_pair": seeds, "base_seed": base_seed,
        "games": n, "first_wins": starts, "first_pct": pct(starts, n), "draws": draws, "ends": ends,
        "turns_p50": lengths[n / 2], "turns_p95": lengths[n * 95 / 100],
        "cards_played": used.iter().filter(|n| **n > 0).count(),
    });
    fs::write(
        path.join("summary.json"),
        serde_json::to_vec_pretty(&summary)?,
    )?;
    println!("{summary}");
    Ok(())
}
