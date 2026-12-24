//! Synchronous adapter for a trusted room worker. Keep the replay on the server.
//! Send each participant only packets[seat], using the server's seat assignment.
//! The caller owns persistence and serializes updates for each room.

use meme_duel_core::duel::{self, choose, pool, Match, Tape, TAPE};
use meme_duel_core::{catalog, decide, Game, Replay, View};
use serde::{Deserialize, Serialize};
use std::collections::VecDeque;

#[cfg(target_arch = "wasm32")]
mod wasm;

pub const MAX_INPUT: usize = 1024 * 1024;
const MAX_TAPE: usize = 768 * 1024;

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "lowercase", deny_unknown_fields)]
enum Request {
    Start {
        home: String,
        away: String,
        seed: String,
        first: u64,
        /// Để trống là luật cũ, chỉ còn bản web dùng (xoá ở bước 30).
        #[serde(default)]
        rules: u32,
    },
    Sync {
        tape: String,
    },
    Play {
        tape: String,
        seat: u64,
        rev: u64,
        index: u64,
    },
}

#[derive(Serialize)]
struct Packet {
    state: View,
    hint: i32,
    source: Vec<i32>,
    via: Vec<i32>,
}

impl Packet {
    fn for_seat(game: &Game, seat: usize) -> Self {
        let state = game.view(seat);
        // Derive hints and card references only from this seat's visible actions.
        let hint = decide(&state).map_or(-1, |i| i as i32);
        let source = state.actions.iter().map(|&a| state.source(a)).collect();
        let via = state.actions.iter().map(|&a| state.via_id(a)).collect();
        Self {
            state,
            hint,
            source,
            via,
        }
    }
}

/// Gói của luật mới. `rev` là số câu chính ghế này đã trả lời: con số đó không nói gì về ghế kia.
#[derive(Serialize)]
struct Seen {
    rules: u32,
    rev: u32,
    hint: i32,
    state: duel::View,
}

#[derive(Serialize)]
#[serde(untagged)]
enum Pair {
    Old(Box<[Packet; 2]>),
    New(Box<[Seen; 2]>),
}

#[derive(Serialize)]
struct Reply<'a> {
    tape: &'a str,
    packets: Pair,
    over: bool,
}

/// Hai lõi sống chung tới bước 30.
#[allow(clippy::large_enum_variant)] // At most MAX_WARM of them.
enum Table {
    Old(Game),
    New(Match),
}

impl Table {
    fn start(req: [String; 2], seed: u64, first: usize, rules: u32) -> Result<Self, &'static str> {
        let [home, away] = req;
        if rules == 0 {
            let game = Game::preset(&home, &away, seed, first).map_err(|_| "deck")?;
            return Ok(Self::Old(game));
        }
        let find = |id: &str| pool().decks.iter().find(|d| d.id == id).cloned();
        let decks = [find(&home).ok_or("deck")?, find(&away).ok_or("deck")?];
        let game = Match::start(decks, seed, first as u8, true).map_err(|_| "request")?;
        Ok(Self::New(game))
    }
    fn open(tape: &str) -> Result<Self, &'static str> {
        #[derive(Deserialize)]
        struct Label {
            version: u32,
        }
        let label: Label = serde_json::from_str(tape).map_err(|_| "tape")?;
        if label.version != TAPE {
            return old(tape).map(Self::Old);
        }
        let saved: Tape = serde_json::from_str(tape).map_err(|_| "tape")?;
        if !saved.decks.iter().all(|d| pool().decks.contains(d)) {
            return Err("deck");
        }
        if !saved.decoy || serde_json::to_string(&saved).map_err(|_| "tape")? != tape {
            return Err("tape");
        }
        Match::open(saved).map(Self::New).map_err(|_| "tape")
    }
    fn play(&mut self, seat: u64, rev: u64, index: u64) -> Result<(), &'static str> {
        // A u64 that does not fit wasm32 must never wrap to a valid index.
        let index = usize::try_from(index).map_err(|_| "index");
        match self {
            Self::Old(game) => {
                if game.over() {
                    return Err("over");
                }
                if seat != game.actor() as u64 {
                    return Err("turn");
                }
                if rev != game.revision() as u64 {
                    return Err("rev");
                }
                if game.revision() >= Replay::MAX_MOVES {
                    return Err("tape");
                }
                game.select(game.revision(), index?).map_err(|_| "index")
            }
            Self::New(game) => {
                let due = game.duel.ask.as_ref().ok_or("over")?.seat;
                if seat != u64::from(due) {
                    return Err("turn");
                }
                if rev != u64::from(game.duel.rev(due)) {
                    return Err("rev");
                }
                game.duel.play(index?).map_err(|_| "index")
            }
        }
    }
    fn over(&self) -> bool {
        match self {
            Self::Old(game) => game.over(),
            Self::New(game) => game.duel.ask.is_none(),
        }
    }
    fn tape(&self) -> Result<String, &'static str> {
        match self {
            Self::Old(game) => serde_json::to_string(game.tape()),
            Self::New(game) => serde_json::to_string(&game.tape()),
        }
        .map_err(|_| "tape")
    }
    fn packets(&self) -> Pair {
        match self {
            Self::Old(game) => Pair::Old(Box::new([
                Packet::for_seat(game, 0),
                Packet::for_seat(game, 1),
            ])),
            Self::New(game) => {
                let duel = &game.duel;
                let due = duel.ask.as_ref().map(|p| p.seat);
                Pair::New(Box::new([0, 1].map(|seat| Seen {
                    rules: TAPE,
                    rev: duel.rev(seat),
                    hint: match due {
                        Some(s) if s == seat => choose(duel, 1).map_or(-1, |i| i as i32),
                        _ => -1,
                    },
                    state: duel.view(seat),
                })))
            }
        }
    }
}

// Multiple Durable Objects can share one Wasm module. Avoid replaying a whole
// match every time a different room acts. Limit both warm matches and tape bytes.
const MAX_WARM: usize = 12;
const CACHE_LIMIT: usize = 2 * 1024 * 1024;

/// A cold isolate derives the identical state from the opaque string supplied by
/// the worker. The bounded cache is optional and never decides the current revision.
#[derive(Default)]
pub struct Room {
    cached: VecDeque<(String, Table)>,
}

impl Room {
    /// Exactly one UTF-8 JSON request in, one UTF-8 JSON response out.
    pub fn request(&mut self, bytes: &[u8]) -> String {
        self.run(bytes)
            .unwrap_or_else(|code| format!(r#"{{"error":"{code}"}}"#))
    }

    fn run(&mut self, bytes: &[u8]) -> Result<String, &'static str> {
        if bytes.len() > MAX_INPUT {
            return Err("request");
        }
        let req = serde_json::from_slice(bytes).map_err(|_| "request")?;
        let game = match req {
            Request::Start {
                home,
                away,
                seed,
                first,
                rules,
            } => {
                if ![0, TAPE].contains(&rules)
                    || first > 1
                    || seed.len() != 16
                    || !seed.bytes().all(|c| c.is_ascii_hexdigit())
                {
                    return Err("request");
                }
                let seed = u64::from_str_radix(&seed, 16).map_err(|_| "request")?;
                Table::start([home, away], seed, first as usize, rules)?
            }
            Request::Sync { tape } => self.restore(&tape)?,
            Request::Play {
                tape,
                seat,
                rev,
                index,
            } => {
                let mut game = self.restore(&tape)?;
                game.play(seat, rev, index)?;
                game
            }
        };
        let tape = game.tape()?;
        if tape.len() > MAX_TAPE {
            return Err("tape");
        }
        let reply = Reply {
            tape: &tape,
            packets: game.packets(),
            over: game.over(),
        };
        let output = serde_json::to_string(&reply).map_err(|_| "request")?;
        if !game.over() {
            let mut size = self.cached.iter().map(|(s, _)| s.len()).sum::<usize>();
            while self.cached.len() >= MAX_WARM || size + tape.len() > CACHE_LIMIT {
                let Some((old, _)) = self.cached.pop_back() else {
                    break;
                };
                size -= old.len();
            }
            self.cached.push_front((tape, game));
        }
        Ok(output)
    }

    fn restore(&mut self, tape: &str) -> Result<Table, &'static str> {
        if tape.len() > MAX_TAPE {
            return Err("tape");
        }
        if let Some(i) = self.cached.iter().position(|(s, _)| s.as_str() == tape) {
            // Take ownership instead of copying the deck and all prior moves. A
            // rejected input can only cause a cache miss on the next valid command.
            if let Some((_, game)) = self.cached.remove(i) {
                return Ok(game);
            }
        }
        Table::open(tape)
    }
}

fn old(tape: &str) -> Result<Game, &'static str> {
    let replay: Replay = serde_json::from_str(tape).map_err(|_| "tape")?;
    if replay.moves.len() > Replay::MAX_MOVES {
        return Err("tape");
    }
    // Never accept custom decks disguised as presets, including legacy ID aliases.
    for deck in &replay.decks {
        if catalog().preset(&deck.id) != Some(deck) {
            return Err("deck");
        }
    }
    // Our private format is the exact JSON string we emitted. This also rejects
    // unknown fields inside the nested tape without changing offline replay import.
    if serde_json::to_string(&replay).map_err(|_| "tape")? != tape {
        return Err("tape");
    }
    Game::replay(&replay).map_err(|_| "tape")
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{json, Value};

    #[test]
    fn interleaved_evicted_or_invalidated_games_restore_identically() {
        let mut shared = Room::default();
        let mut records = Vec::new();
        for i in 0..MAX_WARM + 4 {
            let message = json!({"op":"start","home":"meo","away":"ai-hoi","first":i%2,"seed": format!("{i:016x}")});
            let response = shared.request(message.to_string().as_bytes());
            let doc: Value = serde_json::from_str(&response).unwrap();
            assert!(doc["tape"].is_string());
            records.push((doc["tape"].clone(), response));
            assert!(shared.cached.len() <= MAX_WARM);
        }
        for (tape, reference) in records.iter().rev().chain(records.iter()) {
            let lookup = json!({"op":"sync","tape":tape}).to_string();
            assert_eq!(&shared.request(lookup.as_bytes()), reference);
            let invalid = json!({"op":"play","seat":3,"index":0,"rev":0,"tape":tape}).to_string();
            assert_eq!(shared.request(invalid.as_bytes()), r#"{"error":"turn"}"#);
            assert_eq!(&shared.request(lookup.as_bytes()), reference);
            assert!(shared.cached.len() <= MAX_WARM);
            assert!(shared.cached.iter().map(|(s, _)| s.len()).sum::<usize>() <= CACHE_LIMIT);
        }
    }
}
