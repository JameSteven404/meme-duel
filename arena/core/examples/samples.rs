//! Tự chơi rồi lọc ra ván mẫu cho game: ví dụ của từng lá, bài mở màn của từng bộ và tủ khoảnh khắc.
//! Hiệu ứng lá hay bộ dựng sẵn đổi thì chạy lại, đừng sửa tay ba tệp này.
//! cargo run --release --locked -p meme-duel-core --example samples -- [--check]
use meme_duel_core::duel::{choose, pool, Match, Tape, View, TAPE};
use meme_duel_core::Deck;
use serde::{Deserialize, Serialize};
use std::cmp::Reverse;
use std::collections::{BTreeMap, BTreeSet};
use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::thread;

/// Mỗi bộ chơi chừng này ván, mỗi ván dừng ở lượt này: ví dụ càng sớm thì băng càng ngắn.
const ROUNDS: usize = 200;
const LAST_TURN: u16 = 14;
/// Một cảnh dài hơn thế thì người xem mất dấu.
const LONGEST: usize = 40;
/// Số tay bài mở màn thử cho mỗi bộ.
const OPENINGS: u64 = 400;
/// Lượt tìm bổ sung: lá có trong bộ mà chưa có ví dụ được thử thêm từng đợt, có ví dụ rồi thì thôi.
const HUNTS: usize = 8;
const TRIES: usize = 32;
/// Ván tìm bổ sung dài hơn chừng này câu trả lời thì bỏ.
const HUNT_MOVES: usize = 240;
/// Cao hơn mọi hạt giống của lượt chính, để ván tìm bổ sung không lặp lại ván đã chơi.
const HUNT_SEED: u64 = 500_000;

/// Băng của lõi, với tên mà lớp `Tape` bên Unity dùng cho dãy câu trả lời.
#[derive(Serialize, Deserialize, Clone)]
struct Film {
    version: u32,
    data: String,
    seed: u64,
    first: u8,
    decks: [Deck; 2],
    picks: Vec<u16>,
}
impl Film {
    fn new(t: Tape) -> Self {
        Self {
            version: t.version,
            data: t.data,
            seed: t.seed,
            first: t.first,
            decks: t.decks,
            picks: t.moves,
        }
    }
    fn tape(&self) -> Tape {
        Tape {
            version: self.version,
            data: self.data.clone(),
            seed: self.seed,
            first: self.first,
            decks: self.decks.clone(),
            decoy: false,
            moves: self.picks.clone(),
            late: false,
            quit: false,
        }
    }
}
#[derive(Serialize, Deserialize)]
struct Album {
    version: u32,
    lines: Vec<Line>,
}
#[derive(Serialize, Deserialize, Clone)]
struct Line {
    code: String,
    /// Chỉ trong ví dụ này, thêm lá đang xem vào cuối bộ phụ của một bản sao.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    add_extra: bool,
    /// Phép Dung hợp thêm vào cuối bộ chính, nếu bộ mượn chưa có phép này.
    #[serde(default, skip_serializing_if = "String::is_empty")]
    support: String,
    home: String,
    away: String,
    data: String,
    seed: u64,
    first: u8,
    step: usize,
    /// Lá ra sân kiểu nào, hay `effect` khi hiệu ứng của nó là thứ đáng xem.
    how: String,
    picks: Vec<u16>,
}
#[derive(Serialize, Deserialize)]
struct Clips {
    clips: Vec<Clip>,
}
#[derive(Serialize, Deserialize, Clone)]
struct Clip {
    key: String,
    label: String,
    step: usize,
    tape: Film,
    /// Lá làm bìa của một cảnh, hay những lá chính của một bài mở màn.
    codes: Vec<String>,
    /// Chỉ bài mở màn: lá phải đưa ra sân, và mọi lá lộ mặt.
    #[serde(default, skip_serializing_if = "String::is_empty")]
    goal: String,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    shown: Vec<String>,
}

fn code(id: i32) -> &'static str {
    &pool().rules.rows[id as usize].code
}
fn name(code: &str) -> String {
    let book = meme_duel_core::catalog();
    let card = book.cards.iter().find(|c| c.code == code);
    card.expect("lá trong thư viện").name.clone()
}
/// Không chuỗi, không lượt gọi hay đòn đánh dang dở: chỗ cắt cảnh được.
fn quiet(v: &View) -> bool {
    v.winner != -2 || v.ask.kind == "act" && v.chain.is_empty()
}
/// Một quãng giữa hai chỗ yên, với những gì ghế 0 thấy trong đó.
struct Scene {
    from: usize,
    to: usize,
    turn: u16,
    /// Lá ghế 0 gọi ra, và gọi kiểu nào.
    came: Vec<(i32, String)>,
    /// Hiệu ứng của ghế 0 đã giải trọn.
    worked: Vec<i32>,
    links: usize,
    /// Sát thương đánh thẳng lớn nhất lên đối thủ.
    blow: i32,
    /// Quái ghế 0 vừa đánh, và LP hai bên lúc mở cảnh.
    fighter: Option<i32>,
    lp: [i32; 2],
    /// Quái đối thủ bị hạ trong giao tranh.
    beaten: bool,
    won: bool,
    /// Thắng vì đủ bộ mảnh trên tay.
    sealed: bool,
}
impl Scene {
    /// Cảnh này cho thấy lá `want` kiểu nào. Cảnh quá dài thì không tính.
    fn how(&self, want: &str) -> Option<&str> {
        let is = |id: i32| code(id) == want;
        if self.to - self.from > LONGEST {
            None
        } else if self.worked.iter().any(|id| is(*id)) {
            Some("effect")
        } else {
            let came = self.came.iter().find(|(id, _)| is(*id));
            came.map(|(_, how)| how.as_str())
        }
    }
}
/// Có `focus` thì ghế 0 ưu tiên nước hợp lệ dùng lá đó, và ván dừng ngay khi có cảnh cho thấy nó.
fn play(
    decks: [Deck; 2],
    seed: u64,
    first: u8,
    level: u8,
    last: u16,
    focus: Option<&str>,
) -> (Match, Vec<Scene>) {
    let mut f = Match::start(decks, seed, first, false).expect("ván mẫu");
    let mut scenes = vec![];
    let blank = |from, v: &View| Scene {
        from,
        to: from,
        turn: v.turn,
        came: vec![],
        worked: vec![],
        links: 0,
        blow: 0,
        fighter: None,
        lp: [v.sides[0].lp, v.sides[1].lp],
        beaten: false,
        won: false,
        sealed: false,
    };
    let mut v = f.duel.view(0);
    let mut now = blank(0, &v);
    let mut told = v.events.len();
    let mut chain: Vec<(i32, i8)> = vec![];
    let mut target = false;
    while v.winner == -2 && v.turn <= last && (focus.is_none() || f.duel.moves.len() < HUNT_MOVES) {
        if v.actor == 0 {
            told = 0;
        }
        // `pick` là lúc chọn quái Dung hợp sắp gọi, hay lá sắp lấy từ bộ bài.
        let mine =
            v.actor == 0 && matches!(v.ask.kind.as_str(), "act" | "respond" | "trigger" | "pick");
        let wanted = focus.filter(|_| mine).and_then(|want| {
            v.actions.iter().position(|a| {
                a.card.id >= 0
                    && code(a.card.id) == want
                    && !matches!(a.act.as_str(), "set" | "turn" | "attack")
            })
        });
        let pick = wanted
            .or_else(|| choose(&f.duel, level))
            .expect("còn câu hỏi");
        f.duel.play(pick).expect("nước của bot");
        v = f.duel.view(0);
        for e in &v.events[told.min(v.events.len())..] {
            match (e.kind.as_str(), e.why.as_str()) {
                ("summoned", how) if e.card.side == 0 && e.card.id >= 0 && how != "flip" => {
                    now.came.push((e.card.id, how.into()));
                }
                ("activated", _) => {
                    if e.n == 1 {
                        chain.clear();
                    }
                    chain.push((e.card.id, e.by));
                    now.links = now.links.max(chain.len());
                }
                ("resolved", "applied") => {
                    if let Some(&(id, 0)) = chain.get((e.n - 1).max(0) as usize) {
                        now.worked.push(id);
                    }
                }
                ("fight", "calc") => {
                    target = e.to.id != -2;
                    if e.card.side == 0 {
                        now.fighter = Some(e.card.id);
                    }
                }
                ("lp", "by_battle") if e.card.side == 1 && !target => {
                    now.blow = now.blow.max(-e.n);
                }
                ("moved", "by_battle") if e.from.side == 1 => now.beaten = true,
                _ => {}
            }
        }
        told = v.events.len();
        if quiet(&v) {
            now.to = f.duel.moves.len();
            now.won = v.winner == 0;
            now.sealed = now.won && v.reason == "win_card";
            let hit = focus.is_some_and(|want| now.how(want).is_some());
            scenes.push(std::mem::replace(&mut now, blank(f.duel.moves.len(), &v)));
            if hit {
                break;
            }
        }
    }
    (f, scenes)
}

/// Chọn phim hay nhất cho mỗi tên: điểm nhỏ hơn thì thắng, bằng điểm thì theo thứ tự chơi.
type Best<T> = BTreeMap<String, ((i64, usize), T)>;
fn offer<T>(best: &mut Best<T>, key: &str, rank: (i64, usize), make: impl FnOnce() -> T) {
    if best.get(key).is_none_or(|(old, _)| rank < *old) {
        best.insert(key.into(), (rank, make()));
    }
}
fn cut(f: &Match, to: usize) -> Tape {
    let mut t = f.tape();
    t.moves.truncate(to);
    t
}
/// Hiệu ứng chạy trọn thì đáng xem hơn chỉ ra sân. Sau đó tới cảnh ngắn, rồi băng ngắn.
fn cost(s: &Scene, how: &str) -> i64 {
    let late = if how == "effect" { 0 } else { 100_000 };
    late + (s.to - s.from) as i64 * 4 + s.to as i64
}
fn line(f: &Match, s: &Scene, want: &str, how: &str, seed: u64) -> Line {
    let t = cut(f, s.to);
    let [home, away] = t.decks;
    Line {
        code: want.into(),
        add_extra: false,
        support: String::new(),
        home: home.id,
        away: away.id,
        data: t.data,
        seed,
        first: t.first,
        step: s.from,
        how: how.into(),
        picks: t.moves,
    }
}
/// Tủ khoảnh khắc: mỗi mục là một điều kiện trên cảnh, theo thứ tự bày ra trong game.
const REEL: [&str; 14] = [
    "fusion", "synchro", "xyz", "ritual", "link", "boss", "duo", "chain", "trap", "duel", "direct",
    "final", "comeback", "seal",
];
/// Điểm (nhỏ là hay), tên hiện ra và lá làm bìa.
fn moments(s: &Scene) -> Vec<(&'static str, i64, String, i32)> {
    let row = |id: i32| &pool().rules.rows[id as usize];
    let atk = |id: i32| i64::from(row(id).atk);
    let title = |id: i32| name(code(id));
    let mut out = vec![];
    for (id, how) in &s.came {
        if let Some(key) = REEL[..5].iter().find(|k| *k == how) {
            out.push((*key, -atk(*id), title(*id), *id));
        } else if atk(*id) >= 2400 {
            out.push(("boss", -atk(*id), title(*id), *id));
        }
    }
    if let ([(a, _), (b, _)], 1..) = (&s.came[..], s.links) {
        out.push((
            "duo",
            -atk(*a) - atk(*b),
            format!("{} và {}", title(*a), title(*b)),
            *a,
        ));
    }
    if let (3.., Some(id)) = (s.links, s.worked.first()) {
        out.push((
            "chain",
            -(s.links as i64),
            format!("Chuỗi {} lá", s.links),
            *id,
        ));
    }
    let trap = |id: &&i32| row(**id).ty.class() == meme_duel_core::duel::Class::Trap;
    // Chuỗi dài đã có mục riêng, nên cảnh bẫy chỉ lấy chuỗi ngắn để hai mục không trùng nhau.
    if let (..=2, Some(id)) = (s.links, s.worked.iter().find(trap)) {
        out.push(("trap", -(s.links as i64), title(*id), *id));
    }
    if let Some(id) = s.fighter {
        let (home, away) = (i64::from(s.lp[0]), i64::from(s.lp[1]));
        if s.beaten && s.links == 0 {
            out.push((
                "duel",
                -atk(id),
                format!("{} thắng giao tranh", title(id)),
                id,
            ));
        }
        if s.blow > 0 && !s.won {
            out.push((
                "direct",
                -i64::from(s.blow),
                format!("Mất {} LP trong một đòn", s.blow),
                id,
            ));
        }
        if s.blow > 0 && s.won {
            out.push((
                "final",
                -i64::from(s.blow),
                // Khung tên lúc phát lại hẹp, và tên lá đứng riêng thì game dịch được.
                title(id).split(" — ").next().unwrap().into(),
                id,
            ));
        }
        if s.won && home <= 2000 {
            out.push((
                "comeback",
                home - away,
                format!("Còn {home} LP vẫn thắng"),
                id,
            ));
        }
    }
    if s.sealed {
        let head = pool()
            .rules
            .rows
            .iter()
            .position(|r| r.code == "X1")
            .expect("X1");
        out.push((
            "seal",
            s.to as i64,
            "Đủ năm mảnh Vũ Công".into(),
            head as i32,
        ));
    }
    out
}
fn run<T: Send>(jobs: usize, work: impl Fn(usize) -> T + Sync) -> Vec<T> {
    let next = AtomicUsize::new(0);
    let done = Mutex::new(vec![]);
    let threads = thread::available_parallelism().map_or(4, |n| n.get()) / 2;
    thread::scope(|s| {
        for _ in 0..threads.max(1) {
            s.spawn(|| loop {
                let i = next.fetch_add(1, Ordering::Relaxed);
                if i >= jobs {
                    break;
                }
                let out = work(i);
                done.lock().unwrap().push((i, out));
            });
        }
    });
    let mut done = done.into_inner().unwrap();
    // Máy có mấy nhân thì kết quả cũng phải như nhau.
    done.sort_by_key(|(i, _)| *i);
    done.into_iter().map(|(_, out)| out).collect()
}
/// Lá đã cất đi vẫn còn dòng luật nhưng không có trong kho của người chơi.
fn playable() -> impl Iterator<Item = &'static String> {
    pool().rules.rows.iter().map(|r| &r.code).filter(|c| {
        let id = meme_duel_core::catalog().code(c).expect("mã lá trong kho");
        !meme_duel_core::card(id).held
    })
}

/// Không sửa bộ mẫu. Giống như khi người chơi thêm một lá trong trình sửa bộ.
fn with_extra(deck: &Deck, code: &str, support: &str) -> Option<Deck> {
    if deck.extra.len() >= 15 || deck.extra.iter().any(|c| c == code) {
        return None;
    }
    let mut example = deck.clone();
    example.extra.push(code.into());
    if !support.is_empty() {
        example.main.push(support.into());
    }
    pool().deck(&example).ok()
}

/// Tìm thêm cho những lá có trong bộ mà lượt chính chưa gặp. Chỉ thêm tên còn thiếu, không đụng ví dụ đã có.
fn hunt(lines: &mut Best<Line>, add_extra: bool) {
    use meme_duel_core::duel::{Item, Op, Type};
    let spells: Vec<&str> = pool()
        .rules
        .rows
        .iter()
        .filter(|r| {
            r.ty == Type::Spell
                && r.fx.iter().any(|fx| {
                    fx.run
                        .iter()
                        .any(|item| matches!(item, Item::Op(Op::Fuse { .. })))
                })
        })
        .map(|r| r.code.as_str())
        .collect();
    let decks = &pool().decks;
    for pass in 0..HUNTS {
        // Thử các bộ thật trước. Chỉ khi không thấy ví dụ nào mới thử mượn
        // một bộ còn chỗ, thêm lá phụ, phép cần thiết và kiểm lại bằng luật xếp bài.
        let mut todo = BTreeSet::new();
        if add_extra {
            for row in &pool().rules.rows {
                if !row.ty.extra() || lines.contains_key(&row.code) {
                    continue;
                }
                for (i, d) in decks.iter().enumerate() {
                    let mut support = "";
                    if row.ty == Type::Fusion
                        && !d.main.iter().any(|c| spells.contains(&c.as_str()))
                    {
                        // Thử trước các bộ đã có nguyên liệu cùng chủ đề.
                        if !d.main.iter().any(|c| {
                            pool()
                                .rules
                                .find(c)
                                .is_some_and(|ix| pool().rules.rows[ix as usize].theme == row.theme)
                        }) {
                            continue;
                        }
                        let Some(spell) = spells.first() else {
                            continue;
                        };
                        support = *spell;
                    }
                    if with_extra(d, &row.code, support).is_some() {
                        todo.insert((row.code.as_str(), i, support));
                    }
                }
            }
        } else {
            for (i, d) in decks.iter().enumerate() {
                for code in d.main.iter().chain(&d.extra) {
                    if !lines.contains_key(code) {
                        todo.insert((code.as_str(), i, ""));
                    }
                }
            }
        }
        if todo.is_empty() {
            break;
        }
        let todo: Vec<_> = todo.into_iter().collect();
        let n = todo.len();
        let tries = if add_extra { 8 } else { TRIES };
        let found = run(n * tries, |job| {
            let (want, home, support) = todo[job % n];
            let round = pass * tries + job / n;
            let away = (job % n + round * 7) % decks.len();
            let seed = HUNT_SEED + (round * 97 + job % n) as u64;
            let mine = if add_extra {
                with_extra(&decks[home], want, support)?
            } else {
                decks[home].clone()
            };
            let pair = [mine, decks[away].clone()];
            // Một phần ba số ván để bot đi bừa đôi chút, vì có lá bot Thường không bao giờ chịu dựng.
            let level = u8::from(!round.is_multiple_of(3));
            let (f, scenes) = play(pair, seed, (round % 2) as u8, level, LAST_TURN, Some(want));
            let s = scenes.last()?;
            let how = s.how(want)?;
            let mut example = line(&f, s, want, how, seed);
            example.add_extra = add_extra;
            example.support = support.into();
            Some(((cost(s, how), job), example))
        });
        for (rank, line) in found.into_iter().flatten() {
            let key = line.code.clone();
            offer(lines, &key, rank, || line);
        }
    }
}
fn album_and_reel() -> (Album, Clips) {
    let decks = &pool().decks;
    let n = decks.len();
    let found = run(n * ROUNDS, |job| {
        let (home, round) = (job % n, job / n);
        let away = (home * 7 + round * 5 + 3) % n;
        let seed = 1 + job as u64 * 31;
        let pair = [decks[home].clone(), decks[away].clone()];
        let (f, scenes) = play(pair, seed, (round % 2) as u8, 1, LAST_TURN, None);
        let (mut lines, mut clips): (Best<Line>, Best<Clip>) = Default::default();
        for s in scenes {
            if s.to - s.from > LONGEST {
                continue;
            }
            let mut seen: Vec<(i32, &str)> = s.worked.iter().map(|id| (*id, "effect")).collect();
            seen.extend(s.came.iter().map(|(id, how)| (*id, how.as_str())));
            for (id, how) in seen {
                offer(&mut lines, code(id), (cost(&s, how), job), || {
                    line(&f, &s, code(id), how, seed)
                });
            }
            for (key, score, label, face) in moments(&s) {
                offer(&mut clips, key, (score, job), || Clip {
                    key: key.into(),
                    label,
                    step: s.from,
                    tape: Film::new(cut(&f, s.to)),
                    goal: String::new(),
                    codes: vec![code(face).into()],
                    shown: vec![],
                });
            }
        }
        (lines, clips)
    });
    let (mut lines, mut clips): (Best<Line>, Best<Clip>) = Default::default();
    for (a, b) in found {
        for (key, (rank, line)) in a {
            offer(&mut lines, &key, rank, || line);
        }
        for (key, (rank, clip)) in b {
            offer(&mut clips, &key, rank, || clip);
        }
    }
    hunt(&mut lines, false);
    hunt(&mut lines, true);
    let reel = REEL.iter().map(|k| {
        clips
            .remove(*k)
            .unwrap_or_else(|| panic!("thiếu cảnh {k}"))
            .1
    });
    let reel = Clips {
        clips: reel.collect(),
    };
    let lines = lines.into_values().map(|(_, l)| l).collect();
    (
        Album {
            version: TAPE,
            lines,
        },
        reel,
    )
}
/// Bài mở màn: tay bài mà bot dựng được con mạnh nhất ngay lượt đầu.
/// Mã những lá đã khớp ảnh với meme gốc, cùng điều kiện với `Evidence.Verified` bên Unity.
fn clear_faces() -> BTreeSet<String> {
    let rows: BTreeMap<String, serde_json::Value> =
        serde_json::from_str(include_str!("../../data/meme-review.json"))
            .expect("meme-review.json");
    rows.into_iter()
        .filter(|(_, r)| r["status"] == "confirmed" && r["art"] == "match")
        .map(|(code, _)| code)
        .collect()
}
fn practice() -> Clips {
    let clear = clear_faces();
    // Đúng thứ tự các bộ trong thư viện, vì màn tập tìm bài theo số thứ tự.
    let presets = &meme_duel_core::catalog().decks;
    let ready = |id: &str| {
        let deck = pool().decks.iter().find(|d| d.id == id);
        deck.unwrap_or_else(|| panic!("thiếu bộ {id}")).clone()
    };
    let clips = run(presets.len(), |i| {
        let mut best: Best<Clip> = Default::default();
        for n in 0..OPENINGS {
            let away = ready(&presets[(i + 1 + n as usize % 5) % presets.len()].id);
            let pair = [ready(&presets[i].id), away];
            let (f, scenes) = play(pair, 11 + n * 97, 0, 1, 1, None);
            let row = |id: i32| &pool().rules.rows[id as usize];
            let mine: Vec<_> = scenes.iter().filter(|s| s.turn == 1).collect();
            let Some(end) = mine.iter().map(|s| s.to).max() else {
                continue;
            };
            let v = f.duel.view(0);
            let stands = |id: &i32| v.sides[0].units.iter().any(|u| u.id == *id && !u.hidden);
            let came = mine.iter().flat_map(|s| s.came.iter().map(|(id, _)| *id));
            let Some(goal) = came.clone().filter(stands).max_by_key(|id| {
                let r = row(*id);
                (r.ty.extra(), r.atk, Reverse(*id))
            }) else {
                continue;
            };
            let mut codes: Vec<String> = vec![];
            for id in mine.iter().flat_map(|s| {
                s.worked
                    .iter()
                    .copied()
                    .chain(s.came.iter().map(|(id, _)| *id))
                    .collect::<Vec<_>>()
            }) {
                if id != goal && !codes.iter().any(|c| c == code(id)) {
                    codes.push(code(id).into());
                }
            }
            codes.truncate(5);
            codes.push(code(goal).into());
            let mut shown = codes.clone();
            let side = &v.sides[0];
            for id in side.hand.iter().chain(&side.grave).chain(&side.out) {
                if *id >= 0 && !shown.iter().any(|c| c == code(*id)) {
                    shown.push(code(*id).into());
                }
            }
            let r = row(goal);
            let score =
                i64::from(r.ty.extra()) * 3000 + i64::from(r.atk) + codes.len() as i64 * 250
                    - end as i64 * 12;
            // Bài mở màn chỉ nên bày những lá đã khớp ảnh meme.
            let blurry = shown.iter().filter(|c| !clear.contains(*c)).count() as i64;
            offer(
                &mut best,
                "",
                (blurry * 100_000 - score, n as usize),
                || Clip {
                    key: presets[i].id.clone(),
                    label: name(code(goal)),
                    step: 0,
                    tape: Film::new(cut(&f, end)),
                    goal: code(goal).into(),
                    codes,
                    shown,
                },
            );
        }
        best.remove("")
            .unwrap_or_else(|| panic!("bộ {} không có bài mở màn", presets[i].id))
            .1
    });
    Clips { clips }
}
fn file(name: &str) -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("../data")
        .join(name)
}
fn read<T: for<'a> Deserialize<'a>>(name: &str) -> T {
    let text = std::fs::read(file(name)).unwrap_or_else(|e| panic!("{name}: {e}"));
    serde_json::from_slice(&text).unwrap_or_else(|e| panic!("{name}: {e}"))
}
fn write(name: &str, rows: Vec<String>, head: &str, tail: &str) {
    let text = format!("{head}\n{}\n{tail}\n", rows.join(",\n"));
    std::fs::write(file(name), text).expect("ghi tệp");
}
/// Băng nào cũng phải mở được bằng dữ liệu hiện tại, và cho thấy đúng lá nó hứa.
fn check() {
    let album: Album = read("album-lines.json");
    let deck = |id: &str| {
        pool()
            .decks
            .iter()
            .find(|d| d.id == id)
            .expect("bộ của ví dụ")
            .clone()
    };
    let shows = |tape: Tape, step: usize, want: &str| {
        let whole =
            Match::open(tape.clone()).unwrap_or_else(|e| panic!("{want}: {e} Chạy lại `samples`."));
        assert!(step < tape.moves.len(), "{want}: cảnh rỗng");
        if want.is_empty() {
            return;
        }
        // Chơi lại quãng đó và tìm lá trong sự kiện của nó.
        let mut head = tape.clone();
        head.moves.truncate(step);
        let mut f = Match::open(head).expect("đầu băng");
        let mut seen = false;
        for &m in &tape.moves[step..] {
            f.duel.play(m.into()).expect("nước trong băng");
            let events = f.duel.view(0).events;
            seen |= events.iter().any(|e| {
                e.card.id >= 0
                    && code(e.card.id) == want
                    && matches!(e.kind.as_str(), "summoned" | "activated")
            });
        }
        assert!(seen, "{want}: ví dụ không có lá này");
        assert_eq!(f.duel.view(0), whole.duel.view(0));
    };
    // Album bên Unity lặng lẽ bỏ dòng thứ hai của cùng một lá, nên phải chặn ở đây.
    let mut codes = BTreeSet::new();
    for l in &album.lines {
        assert!(codes.insert(&l.code), "{}: có hai ví dụ", l.code);
        let tape = Tape {
            version: TAPE,
            data: l.data.clone(),
            seed: l.seed,
            first: l.first,
            decks: [
                if l.add_extra {
                    with_extra(&deck(&l.home), &l.code, &l.support).expect("bộ minh họa hợp lệ")
                } else {
                    deck(&l.home)
                },
                deck(&l.away),
            ],
            decoy: false,
            moves: l.picks.clone(),
            late: false,
            quit: false,
        };
        shows(tape, l.step, &l.code);
    }
    let available: BTreeSet<_> = playable().collect();
    assert_eq!(codes, available, "kho ví dụ và kho lá chơi được khác nhau");
    for name in ["showcase.json", "practice.json"] {
        for c in read::<Clips>(name).clips {
            shows(c.tape.tape(), c.step, &c.goal);
        }
    }
    println!(
        "{} ví dụ, tủ khoảnh khắc và bài mở màn đều chạy đúng.",
        album.lines.len()
    );
}
fn main() {
    if std::env::args().any(|a| a == "--check") {
        return check();
    }
    let practice = practice();
    let (album, reel) = album_and_reel();
    let row = |v: String| v;
    let rows = album
        .lines
        .iter()
        .map(|l| row(serde_json::to_string(l).unwrap()))
        .collect();
    write(
        "album-lines.json",
        rows,
        &format!("{{\"version\":{TAPE},\"lines\":["),
        "]}",
    );
    for (name, set) in [("showcase.json", &reel), ("practice.json", &practice)] {
        let rows = set
            .clips
            .iter()
            .map(|c| serde_json::to_string(c).unwrap())
            .collect();
        write(name, rows, "{\"clips\":[", "]}");
    }
    for c in reel.clips.iter().chain(&practice.clips) {
        println!(
            "{:14} {:>3}..{:<3} {} {}",
            c.key,
            c.step,
            c.tape.picks.len(),
            c.label,
            c.goal
        );
    }
    let missing: Vec<_> = playable()
        .filter(|c| !album.lines.iter().any(|l| l.code == **c))
        .collect();
    println!(
        "{} / {} lá có ví dụ. Thiếu: {missing:?}",
        album.lines.len(),
        playable().count()
    );
    check();
}
