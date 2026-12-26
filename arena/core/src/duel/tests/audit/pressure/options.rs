//! Đo tách biệt bằng `scripts/arena/draw_options.py`. Mỗi kho chạy trong một tiến trình riêng.
use super::*;
use serde::Serialize;

fn number(name: &str) -> u64 {
    std::env::var(name).unwrap().parse().unwrap()
}

fn presets() -> Vec<Deck> {
    let decks: Vec<_> = pool()
        .decks
        .iter()
        .map(|d| pool().deck(d).unwrap())
        .collect();
    let ids: Vec<_> = decks.iter().map(|d| &d.id).collect();
    println!("\nPOOL {}", serde_json::json!([pool().effects, ids]));
    decks
}

/// Chỉ xem các lựa chọn được hỏi. Dùng phép rút và trộn tay trước, để dành
/// phép tìm mảnh tới khi không còn phép nào bắt trả tay về bộ.
pub(super) fn keep_search(s: &State, p: &Prompt) -> Option<usize> {
    let want = if p.ask == Ask::Act {
        Act::Activate
    } else {
        Act::Card
    };
    p.opts
        .iter()
        .enumerate()
        .filter(|(_, o)| o.act == want)
        .min_by_key(|(_, o)| {
            let code = o.card.map_or("", |u| &s.row(u).code);
            match code {
                "TL-03" | "CP38" | "RL26" if p.ask == Ask::Pick => 0,
                "TL-03" | "CP38" | "RL26" => 3,
                "AH-16" | "PN3" => 4,
                "F1-8" | "MN9" | "NG10" | "CE1-SV1" => 2,
                _ => 1,
            }
        })
        .map(|(i, _)| i)
}

#[test]
#[ignore]
fn draw_burn_options() {
    openings("BURN", [Plan::Burn, Plan::BurnSummon]);
}

#[test]
#[ignore]
fn draw_search_options() {
    openings("SEEK", [Plan::Search, Plan::SearchLast]);
}

fn openings(label: &str, plans: [Plan; 2]) {
    let rivals = presets();
    let attack = rush(plans[0]);
    let start = number("MEME_DRAW_START");
    let n = number("MEME_AUDIT_OPENINGS");
    assert!(n > 0);
    for seed in start..start.checked_add(n).unwrap() {
        let mut runs = Vec::new();
        for plan in plans {
            for reply in [false, true] {
                let mut c = Count::default();
                c.run(seed, &attack, &rivals, plan, reply);
                runs.push(c);
            }
        }
        println!("{label} {}", serde_json::json!([seed, runs]));
    }
}

#[derive(Serialize)]
struct Game {
    swap: bool,
    first: Seat,
    winner: i8,
    reason: Reason,
    turn: u16,
    moves: Vec<u16>,
    activated: [Vec<String>; 2],
}

fn play(
    mut decks: [Deck; 2],
    seed: u64,
    swap: bool,
    first: Seat,
    level: u8,
    codes: &[&str],
) -> Game {
    if swap {
        decks.swap(0, 1);
    }
    let mut d = Duel::start(&pool().rules, &decks, seed, first, false);
    while let Some(p) = &d.ask {
        let at = choose(&d, level).expect("máy bỏ câu hỏi");
        assert_ne!(p.opts[at].act, Act::Back, "hạt {seed}");
        d.play(at).unwrap();
    }
    let (winner, reason) = d.base.over.unwrap();
    assert_ne!(reason, Reason::Aborted, "hạt {seed}");
    verify(&d, &decks, seed, first);
    let mut activated = [Vec::new(), Vec::new()];
    for n in &d.past {
        if let (Some(by), Some(card), Fact::Activated { .. }) = (n.by, n.card, &n.fact) {
            let code = &d.base.row(card.uid).code;
            if codes.contains(&code.as_str()) {
                activated[by as usize].push(code.clone());
            }
        }
    }
    Game {
        swap,
        first,
        winner,
        reason,
        turn: d.live.turn,
        moves: d.moves,
        activated,
    }
}

/// Mỗi hạt có bốn ván trên cùng cặp bộ, đổi riêng ghế và người đi trước.
#[test]
#[ignore]
fn draw_league_options() {
    let decks = presets();
    let text = std::env::var("MEME_DRAW_CODES").unwrap();
    let codes: Vec<_> = text.split_whitespace().collect();
    let mut seed = number("MEME_DRAW_START");
    let rounds = number("MEME_DRAW_ROUNDS");
    let level = number("MEME_DRAW_LEVEL").try_into().unwrap();
    assert!(rounds > 0 && (1..=3).contains(&level));
    for _ in 0..rounds {
        for (i, a) in decks.iter().enumerate() {
            for (j, b) in decks.iter().enumerate().skip(i + 1) {
                let mut games = Vec::new();
                for swap in [false, true] {
                    for first in [0, 1] {
                        games.push(play(
                            [a.clone(), b.clone()],
                            seed,
                            swap,
                            first,
                            level,
                            &codes,
                        ));
                    }
                }
                println!("PAIR {}", serde_json::json!([seed, i, j, games]));
                seed = seed.checked_add(1).unwrap();
            }
        }
    }
}
