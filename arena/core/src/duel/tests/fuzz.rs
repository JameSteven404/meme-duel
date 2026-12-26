//! Bước 17: ván ngẫu nhiên. `MEME_DUELS=10000` để chạy đợt lớn.
use super::play::book;
use crate::duel::*;
use crate::Deck;

/// Hai bộ ngẫu nhiên đúng cỡ, tối đa ba bản mỗi lá.
pub fn decks(r: &mut Rng) -> [Deck; 2] {
    let mut pick = |extra: bool, n: usize| {
        let mut all: Vec<String> = book()
            .rows
            .iter()
            // XLOOP lặp mãi có chủ ý, đã có T141 trông.
            .filter(|x| x.ty.extra() == extra && x.ty != Type::Token && x.code != "XLOOP")
            .flat_map(|x| std::iter::repeat_n(x.code.clone(), 3))
            .collect();
        r.shuffle(&mut all);
        all.truncate(n);
        all
    };
    [0, 1].map(|i| Deck {
        id: i.to_string(),
        name: String::new(),
        main: pick(false, 40),
        extra: pick(true, 15),
    })
}
/// Chọn bừa, nhưng ít khi kết thúc chặng khi còn việc để làm.
pub fn luck(r: &mut Rng, p: &Prompt) -> usize {
    let i = r.below(p.opts.len());
    if matches!(p.opts[i].act, Act::Go(_) | Act::Back) {
        r.below(p.opts.len())
    } else {
        i
    }
}
/// Mỗi lá ở đúng một chỗ, mỗi ô đúng một lá (bất biến 3).
pub(super) fn sound(s: &State, real: usize) {
    let mut seen = vec![0; s.cards.len()];
    for (seat, p) in s.p.iter().enumerate() {
        for (z, l) in [
            (Zone::Deck, &p.deck),
            (Zone::Hand, &p.hand),
            (Zone::Grave, &p.grave),
            (Zone::Out, &p.out),
            (Zone::Extra, &p.extra),
        ] {
            for u in l {
                let c = s.c(*u);
                assert!(
                    c.zone == z && c.owner as usize == seat && c.ctrl == c.owner,
                    "{u:?} {c:?}"
                );
                seen[u.0 as usize] += 1;
            }
        }
        assert!((0..=1_000_000).contains(&p.lp));
    }
    let mut slots = std::collections::BTreeSet::new();
    let mut lost = 0;
    for u in s.everyone() {
        let (c, ty) = (s.c(u), s.row(u).ty);
        match c.zone {
            Zone::Monster | Zone::Support | Zone::Ground => {
                assert!(
                    ty.class() == Class::Monster || c.zone != Zone::Monster,
                    "{ty:?}"
                );
                // Hai Extra Monster Zone dùng chung nên không phân ghế.
                let side = if c.zone == Zone::Monster && c.slot > 4 {
                    9
                } else {
                    c.ctrl
                };
                assert!(
                    slots.insert((format!("{:?}", c.zone), side, c.slot)),
                    "hai lá một ô: {u:?}"
                );
                assert!(ty != Type::Link || c.up && !c.guard);
                seen[u.0 as usize] += 1;
            }
            Zone::Under => {
                // Quái Xyz còn trong cửa sổ vô hiệu thì chưa lên sân.
                assert!(
                    c.host.is_some_and(
                        |h| s.here(h) && matches!(s.c(h.uid).zone, Zone::Monster | Zone::Void)
                    ),
                    "nguyên liệu mồ côi"
                );
                seen[u.0 as usize] += 1;
            }
            Zone::Void => {
                assert!(
                    ty == Type::Token || s.summon.as_ref().is_some_and(|t| t.card.uid == u),
                    "lá biến mất: {}",
                    s.row(u).code
                );
                lost += usize::from((u.0 as usize) < real);
                seen[u.0 as usize] += 1;
            }
            _ => {}
        }
    }
    assert!(lost <= 1 && seen.iter().all(|n| *n == 1), "{seen:?}");
}
fn one(seed: u64) -> (usize, Reason) {
    let two = decks(&mut Rng(seed));
    play(book(), &two, seed, |_| ())
}
/// Một ván bừa giữa hai bộ, soi trạng thái và phát lại dọc đường. `each` xem ván sau mỗi câu trả lời.
pub fn play(
    rules: &'static Rules,
    two: &[Deck; 2],
    seed: u64,
    mut each: impl FnMut(&Duel),
) -> (usize, Reason) {
    let mut r = Rng(!seed);
    let first = (seed % 2) as Seat;
    let mut d = Duel::start(rules, two, seed, first, seed.is_multiple_of(3));
    let real = d.live.cards.len();
    while let Some(p) = &d.ask {
        assert!(p.opts.len() > 1 || d.live.decoy, "{p:?}");
        for (i, o) in p.opts.iter().enumerate() {
            assert!(!p.opts[..i].contains(o), "hai lựa chọn giống nhau: {p:?}");
        }
        let i = luck(&mut r, p);
        d.play(i).unwrap();
        sound(&d.base, real);
        each(&d);
        if r.below(150) == 0 {
            let e = Duel::replay(rules, &d.tape(two, seed, first)).unwrap();
            assert!(
                e.live == d.live
                    && e.ask == d.ask
                    && e.view(0) == d.view(0)
                    && e.view(1) == d.view(1)
            );
        }
    }
    (d.moves.len(), d.base.over.unwrap().1)
}
/// Soi một ván: `MEME_SEED=7`, in chỗ đang đứng để tìm ván treo hoặc quá dài.
#[test]
#[ignore]
fn watch_one_duel() {
    let seed: u64 = std::env::var("MEME_SEED").unwrap().parse().unwrap();
    let (mut r, t) = (Rng(seed), std::time::Instant::now());
    let two = decks(&mut r);
    let mut d = Duel::start(
        book(),
        &two,
        seed,
        (seed % 2) as Seat,
        seed.is_multiple_of(3),
    );
    while let Some(p) = d.ask.clone() {
        let i = luck(&mut r, &p);
        let was = t.elapsed();
        eprintln!(
            "{} {:?} lượt {} {:?} {:?} {}/{} {:?}",
            d.moves.len(),
            was,
            d.live.turn,
            d.live.stage,
            p.ask,
            i,
            p.opts.len(),
            p.opts[i]
        );
        d.play(i).unwrap();
    }
    eprintln!("{:?} {:?}", d.base.over, t.elapsed());
}
#[test]
fn random_duels_end_and_replay_the_same() {
    let many: u64 = std::env::var("MEME_DUELS").map_or(60, |n| n.parse().unwrap());
    let next = std::sync::atomic::AtomicU64::new(0);
    let all = std::sync::Mutex::new(std::collections::BTreeMap::<String, (usize, usize)>::new());
    let work = || loop {
        let seed = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
        if seed >= many {
            return;
        }
        let (n, why) =
            std::panic::catch_unwind(|| one(seed)).unwrap_or_else(|_| panic!("hạt giống {seed}"));
        let mut all = all.lock().unwrap();
        let e = all.entry(format!("{why:?}")).or_default();
        *e = (e.0 + 1, e.1 + n);
    };
    std::thread::scope(|s| {
        for _ in 0..4 {
            s.spawn(work);
        }
    });
    let all = all.into_inner().unwrap();
    println!("ván, tổng số câu: {all:?}");
    assert!(
        all.get("Aborted")
            .is_none_or(|a| a.0 as u64 * 20 < many + 40),
        "{all:?}"
    );
}
