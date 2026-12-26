//! Chỉ chọn từ phương án của đúng ghế đang được hỏi. Các bộ ghép dưới đây chỉ nằm trong phép thử.
mod options;

use super::{choices, verify};
use crate::duel::*;
use crate::Deck;
use std::collections::BTreeMap;

fn preset() -> [Deck; 2] {
    let p = pool();
    let d = p
        .decks
        .iter()
        .find(|d| d.id == "verified-phong-an")
        .unwrap();
    [0, 1].map(|_| p.deck(d).unwrap())
}

/// WIN-8. Lấy đúng năm lá được chia hoặc tìm lá còn thiếu bằng phép. Đổi cả ghế lẫn người đi trước.
#[test]
fn sealed_hand_can_win_before_the_first_move_or_after_a_search() {
    let decks = preset();
    for (seat, seed) in [(0, 670_426), (1, 191_696)] {
        for first in [0, 1] {
            let d = Duel::start(&pool().rules, &decks, seed, first, true);
            assert_eq!(d.base.over, Some((seat, Reason::WinCard)));
            assert_eq!((d.base.turn, d.moves.len()), (1, 0));
            verify(&d, &decks, seed, first);
        }
    }
    for (seat, seed) in [(0, 33_707), (1, 271_208)] {
        let mut d = Duel::start(&pool().rules, &decks, seed, seat, false);
        let pick = |d: &Duel, code: &str| {
            d.q()
                .opts
                .iter()
                .position(|o| o.card.is_some_and(|u| d.live.row(u).code == code))
                .unwrap()
        };
        d.play(pick(&d, "TL-03")).unwrap();
        d.play(0).unwrap(); // ô đặt phép
        d.calm();
        assert_eq!(d.q().ask, Ask::Pick);
        d.play(pick(&d, "X1")).unwrap();
        assert_eq!(d.base.over, Some((seat as i8, Reason::WinCard)));
        assert_eq!(d.base.turn, 1);
        verify(&d, &decks, seed, seat);
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
enum Plan {
    Pieces,
    Burn,
    BurnSummon,
    Search,
    SearchLast,
    Crafted,
    Prizes,
}

impl Plan {
    fn curated(self) -> bool {
        matches!(self, Self::Crafted | Self::Prizes)
    }
}

/// Thử các bộ tự do, kể cả điều kiện của danh mục bộ mẫu. Phép tung xu vẫn do lõi quyết định.
fn rush(plan: Plan) -> Deck {
    let search;
    let (singles, doubles, triples) = match plan {
        Plan::Pieces => (
            "X1 X2 X3 X4 X5",
            "RL16",
            "BD10 BR-16 CW25 AE-18 N21 PT2 NG21 RL19 TN10 DD28 CS20",
        ),
        Plan::Burn | Plan::BurnSummon => (
            "X1",
            "",
            "CK-11 PN29 CKG6 MC3 CS15 GI19 MC10 N8 MX17 RL18 CP45 CP33 TL-09",
        ),
        Plan::Search | Plan::SearchLast => {
            search = std::env::var("MEME_DRAW_SEARCH").unwrap();
            (search.as_str(), "", "")
        }
        Plan::Crafted => (
            "X1 X2 X3 X4 X5 TL-03 Q13",
            "",
            "AH-16 AH-20 TG-16 CP25 PT30 CP44 TG-08 PT23 AH-05 TL-01 CP18",
        ),
        Plan::Prizes => (
            "X1 X2 X3 X4 X5 TL-03 AH-20 CP25 DD25 CP15",
            "AH-16 PT30 TG-08 AH-05 TL-01 CP18 PN20 MM-05 PN21",
            "Q13 TG-16 CP44 PT23",
        ),
    };
    let codes = [(singles, 1), (triples, 3), (doubles, 2)]
        .into_iter()
        .flat_map(|(list, n)| {
            list.split_whitespace()
                .flat_map(move |c| std::iter::repeat_n(c, n))
        });
    let book = crate::catalog();
    let ids = codes
        .map(|c| crate::card(book.code(c).unwrap()).id.clone())
        .collect();
    let d = Deck {
        main: ids,
        ..Deck::default()
    };
    book.validate(&d).unwrap();
    pool().deck(&d).unwrap()
}

/// Chỉ đọc bài trên tay mình, giới hạn đã dùng và các phương án được phép thấy.
/// Giữ năm mảnh, ưu tiên tìm phép và thêm lần gọi quái. Đây là một đường thử cố định.
fn starter(s: &State, p: &Prompt) -> Option<usize> {
    let code = |u| s.row(u).code.as_str();
    let piece = |c: &str| matches!(c, "X1" | "X2" | "X3" | "X4" | "X5");
    let hand = || s.p[p.seat as usize].hand.iter().map(|&u| code(u));
    let almost = hand().filter(|c| piece(c)).count() == 4;
    let spare = |c: &str| !piece(c) && c != "TL-03";
    let score = |o: &Opt| {
        let u = o.card?;
        let c = code(u);
        let used = s
            .spent
            .iter()
            .any(|x| x.seat == p.seat && x.print == s.c(u).print);
        let searching = p.ask == Ask::Pick;
        let priority = match (p.ask, o.act) {
            (Ask::Trigger, Act::Activate) if o.n == 0 => 0,
            (Ask::Act, Act::Summon) if !piece(c) => {
                if matches!(c, "AH-05" | "PN21" | "MM-05") {
                    5
                } else {
                    1
                }
            }
            (Ask::Cost, Act::Card) if spare(c) => match c {
                _ if used || hand().filter(|x| *x == c).count() > 1 => 0,
                "Q13" | "AH-20" => 1,
                "TG-16" | "CP25" | "PT30" => 3,
                _ => 2,
            },
            (Ask::Target, Act::Card) => match c {
                "PT30" | "AH-16" => 0,
                "AH-05" | "PN21" => 2,
                _ if used => 3,
                _ => 1,
            },
            (Ask::Act, Act::Activate) | (Ask::Pick, Act::Card) => match c {
                _ if piece(c) || (almost && c == "TL-03") => 0,
                _ if searching && (used || hand().any(|x| x == c)) => 10,
                "TG-16" | "CP25" => 2,
                "AH-16" => 3,
                "AH-20" | "DD25" => 4,
                "PT30" if searching || hand().filter(|x| spare(x)).count() > 1 => 6,
                "CP44" | "CP15" | "PN20" => 7,
                "Q13" => 8,
                _ if searching => 9,
                _ => return None,
            },
            _ => return None,
        };
        Some(priority)
    };
    p.opts
        .iter()
        .enumerate()
        .filter_map(|(i, o)| score(o).map(|rank| (rank, i)))
        .min()
        .map(|(_, i)| i)
}

#[derive(Default, serde::Serialize)]
struct Count {
    cases: usize,
    open: usize,
    answer: usize,
    blocked: usize,
    activations: usize,
    ends: BTreeMap<String, usize>,
    replies: BTreeMap<String, usize>,
    example: Option<(u64, usize)>,
}

impl Count {
    fn run(&mut self, seed: u64, attack: &Deck, rivals: &[Deck], plan: Plan, reply: bool) -> bool {
        let mut decks = [attack.clone(), rivals[seed as usize % rivals.len()].clone()];
        // 39 bộ lẻ tự đảo ghế sau một vòng. Với 4 bộ thì đảo ghế theo số vòng.
        let stride = if rivals.len().is_multiple_of(2) {
            rivals.len() as u64
        } else {
            1
        };
        let first = (seed / stride % 2) as Seat;
        if first == 1 {
            decks.swap(0, 1);
        }
        let mut d = Duel::start(&pool().rules, &decks, seed, first, false);
        let mut can_reply = false;
        let mut activations = 0;
        while let Some(p) = &d.ask {
            if d.live.turn != 1 {
                break;
            }
            choices::check(&d);
            assert!(d.moves.len() < 500, "lặp ở hạt giống {seed}");
            let find = |act| p.opts.iter().position(|o| o.act == act);
            let pass = find(Act::Pass);
            let use_it = find(Act::Activate);
            let chosen = if p.seat != first {
                can_reply |= use_it.is_some();
                if reply {
                    use_it.or(pass)
                } else {
                    pass
                }
            } else if p.ask == Ask::Act && d.live.stage == Stage::Main1 {
                let action = if plan == Plan::BurnSummon {
                    find(Act::Summon).or(use_it)
                } else if plan == Plan::SearchLast {
                    options::keep_search(&d.live, p)
                } else if plan.curated() {
                    starter(&d.live, p)
                } else {
                    use_it
                };
                let Some(i) = action else { break };
                activations += usize::from(p.opts[i].act == Act::Activate);
                Some(i)
            } else if plan == Plan::SearchLast && p.ask == Ask::Pick {
                options::keep_search(&d.live, p)
            } else if plan.curated()
                && matches!(p.ask, Ask::Trigger | Ask::Pick | Ask::Cost | Ask::Target)
            {
                starter(&d.live, p).or(pass)
            } else {
                pass.or_else(|| p.opts.iter().position(|o| matches!(o.act, Act::Go(_))))
            };
            d.play(chosen.unwrap_or(0)).unwrap();
        }
        verify(&d, &decks, seed, first);
        let result = d.base.over;
        assert!(result.is_none_or(|(_, r)| r != Reason::Aborted));
        let won = d.base.turn == 1 && result.is_some_and(|(winner, _)| winner == first as i8);
        let reason = match result {
            Some((_, r)) if won => format!("thắng {r:?}"),
            Some((_, r)) => format!("khác {r:?}"),
            None => "dừng".to_string(),
        };
        *self.ends.entry(reason).or_default() += 1;
        self.cases += 1;
        self.open += usize::from(d.moves.is_empty() && won);
        self.answer += usize::from(can_reply);
        self.blocked += usize::from(can_reply && !won);
        self.activations += activations;
        if won && self.example.is_none() && activations > 0 {
            self.example = Some((seed, activations));
            if plan.curated() && reply {
                let acts: Vec<_> = d
                    .past
                    .iter()
                    .filter_map(|n| {
                        if n.by != Some(first) || !matches!(n.fact, Fact::Activated { .. }) {
                            return None;
                        }
                        Some(d.base.row(n.card?.uid).code.as_str())
                    })
                    .collect();
                println!(
                    "{plan:?} hạt {seed}, bộ đối diện {}, các lần kích hoạt {acts:?}",
                    decks[1 - first as usize].id
                );
            }
        }
        let response = d
            .past
            .iter()
            .find(|n| n.by == Some(1 - first) && matches!(n.fact, Fact::Activated { .. }));
        if let Some(n) = response {
            let code = &d.base.row(n.card.unwrap().uid).code;
            *self.replies.entry(code.clone()).or_default() += 1;
        }
        won
    }
}

/// Phép dò cân bằng, không ghim tỉ lệ thắng của kho hiện tại làm luật.
#[test]
#[ignore]
fn opening_pressure() {
    for plan in [Plan::Pieces, Plan::Burn, Plan::Crafted, Plan::Prizes] {
        let attack = rush(plan);
        let rivals: Vec<_> = pool()
            .decks
            .iter()
            .filter(|d| {
                !plan.curated()
                    || matches!(
                        d.id.as_str(),
                        "verified-meo"
                            | "verified-ai-hoi"
                            | "verified-dau-do"
                            | "verified-phong-an"
                    )
            })
            .map(|d| pool().deck(d).unwrap())
            .collect();
        if plan.curated() {
            assert_eq!(rivals.len(), 4);
            for c in &attack.main {
                let gift = rivals
                    .iter()
                    .flat_map(|d| d.main.iter().chain(&d.extra))
                    .filter(|x| *x == c)
                    .count();
                assert!(gift > 0, "không có trong bốn bộ: {c}");
                if plan == Plan::Prizes {
                    let need = attack.main.iter().filter(|x| *x == c).count();
                    assert!(gift >= need, "sau bốn chương còn thiếu {c}");
                }
            }
        }
        let default = if plan.curated() { 2_000 } else { 1_950 };
        let count =
            std::env::var("MEME_AUDIT_OPENINGS").map_or(default, |s| s.parse::<u64>().unwrap());
        assert!(count > 0);
        let mut baseline = vec![];
        for reply in [false, true] {
            let mut stats = Count::default();
            let (mut prevented, mut helped) = (0, 0);
            for seed in 0..count {
                let won = stats.run(seed, &attack, &rivals, plan, reply);
                if reply {
                    let before = baseline[seed as usize];
                    prevented += usize::from(before && !won);
                    helped += usize::from(!before && won);
                } else {
                    baseline.push(won);
                }
            }
            if reply {
                println!(
                    "Trên cùng hạt: chặn được {prevented}, giúp thắng {helped}, phản hồi đầu {:?}.",
                    stats.replies
                );
            }
            println!(
                "{plan:?} đáp={reply}: {} ván, {:?}, {} chia đủ, {} có thể đáp \
                ({} không thắng), {} lượt kích hoạt ở Main 1, ví dụ (hạt, số lần kích hoạt từ lệnh chính) {:?}",
                stats.cases,
                stats.ends,
                stats.open,
                stats.answer,
                stats.blocked,
                stats.activations,
                stats.example
            );
        }
    }
}

#[test]
#[ignore]
fn draw_loop_options() {
    let count: u64 = std::env::var("MEME_AUDIT_OPENINGS").map_or(1_950, |s| s.parse().unwrap());
    let book = crate::catalog();
    let rivals: Vec<_> = pool()
        .decks
        .iter()
        .map(|d| pool().deck(d).unwrap())
        .collect();
    let piece = |c: &str| matches!(c, "X1" | "X2" | "X3" | "X4" | "X5");
    for line in std::env::var("MEME_RUSH").unwrap().lines() {
        let (name, list) = line.split_once('=').unwrap();
        let main = list
            .split_whitespace()
            .flat_map(|w| {
                let (c, n) = w.split_once('*').unwrap_or((w, "1"));
                let card = crate::card(book.code(c).unwrap());
                std::iter::repeat_n(
                    card.id.clone(),
                    if pool()
                        .deck(&Deck {
                            main: vec![card.id.clone()],
                            ..Deck::default()
                        })
                        .unwrap_err()
                        .contains("chờ xác nhận")
                    {
                        0
                    } else {
                        n.parse::<usize>().unwrap().min(card.limit)
                    },
                )
            })
            .take(40)
            .collect();
        let attack = pool()
            .deck(&Deck {
                main,
                ..Deck::default()
            })
            .unwrap();
        let (mut wins, mut acts) = (0, 0);
        for seed in 0..count {
            let first = (seed % 2) as Seat;
            let mut decks = [attack.clone(), rivals[seed as usize % rivals.len()].clone()];
            if first == 1 {
                decks.swap(0, 1);
            }
            let mut d = Duel::start(&pool().rules, &decks, seed, first, false);
            while let Some(p) = &d.ask {
                if d.live.turn != 1 {
                    break;
                }
                assert!(d.moves.len() < 900);
                let find = |a| p.opts.iter().position(|o| o.act == a);
                let code = |o: &Opt| {
                    o.card
                        .map(|u| d.live.row(u).code.clone())
                        .unwrap_or_default()
                };
                let i = if p.seat != first {
                    find(Act::Activate).or(find(Act::Pass))
                } else if p.ask == Ask::Act && d.live.stage == Stage::Main1 {
                    // Gọi quái trước để thoả điều kiện, rồi rút hết mức. Mảnh thì luôn giữ trên tay.
                    let s = p
                        .opts
                        .iter()
                        .position(|o| o.act == Act::Summon && !piece(&code(o)));
                    let Some(i) = s.or(find(Act::Activate)) else {
                        break;
                    };
                    acts += usize::from(p.opts[i].act == Act::Activate);
                    Some(i)
                } else {
                    p.opts
                        .iter()
                        .position(|o| o.act == Act::Card && !piece(&code(o)))
                        .or(find(Act::Pass))
                };
                d.play(i.unwrap_or(0)).unwrap();
            }
            wins +=
                usize::from(d.base.turn == 1 && d.base.over.is_some_and(|(w, _)| w == first as i8));
        }
        println!(
            "KQ {name}: {wins}/{count} = {:.1}% · {:.1} phép/ván",
            100.0 * wins as f64 / count as f64,
            acts as f64 / count as f64
        );
    }
}
