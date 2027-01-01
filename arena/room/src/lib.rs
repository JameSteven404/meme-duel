//! Synchronous adapter for a trusted room worker. Keep the replay on the server.
//! Send each participant only packets[seat], using the server's seat assignment.
//! The caller owns persistence and serializes updates for each room.

use meme_duel_core::duel::{self, choose, pool, Match, Tape, TAPE};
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

/// `rev` là số câu chính ghế này đã trả lời: con số đó không nói gì về ghế kia.
#[derive(Serialize)]
struct Seen {
    rules: u32,
    rev: u32,
    hint: i32,
    state: duel::View,
}

#[derive(Serialize)]
struct Reply<'a> {
    tape: &'a str,
    packets: [Seen; 2],
    over: bool,
}

fn start(home: &str, away: &str, seed: u64, first: u8) -> Result<Match, &'static str> {
    let find = |id: &str| pool().decks.iter().find(|d| d.id == id).cloned();
    let decks = [find(home).ok_or("deck")?, find(away).ok_or("deck")?];
    Match::start(decks, seed, first, true).map_err(|_| "request")
}
fn open(tape: &str) -> Result<Match, &'static str> {
    let saved: Tape = serde_json::from_str(tape).map_err(|_| "tape")?;
    if saved.version != TAPE {
        return Err("tape");
    }
    // Never accept a custom deck disguised as a preset.
    if !saved.decks.iter().all(|d| pool().decks.contains(d)) {
        return Err("deck");
    }
    // Our private format is the exact JSON string we emitted.
    if !saved.decoy || serde_json::to_string(&saved).map_err(|_| "tape")? != tape {
        return Err("tape");
    }
    Match::open(saved).map_err(|_| "tape")
}
fn play(game: &mut Match, seat: u64, rev: u64, index: u64) -> Result<(), &'static str> {
    let due = game.duel.ask.as_ref().ok_or("over")?.seat;
    if seat != u64::from(due) {
        return Err("turn");
    }
    if rev != u64::from(game.duel.rev(due)) {
        return Err("rev");
    }
    // A u64 that does not fit wasm32 must never wrap to a valid index.
    let index = usize::try_from(index).map_err(|_| "index")?;
    game.duel.play(index).map_err(|_| "index")
}
fn packets(game: &Match) -> [Seen; 2] {
    let duel = &game.duel;
    let due = duel.ask.as_ref().map(|p| p.seat);
    [0, 1].map(|seat| Seen {
        rules: TAPE,
        rev: duel.rev(seat),
        hint: match due {
            Some(s) if s == seat => choose(duel, 1).map_or(-1, |i| i as i32),
            _ => -1,
        },
        state: duel.view(seat),
    })
}

// Multiple Durable Objects can share one Wasm module. Avoid replaying a whole
// match every time a different room acts. Limit both warm matches and tape bytes.
const MAX_WARM: usize = 12;
const CACHE_LIMIT: usize = 2 * 1024 * 1024;

/// A cold isolate derives the identical state from the opaque string supplied by
/// the worker. The bounded cache is optional and never decides the current revision.
#[derive(Default)]
pub struct Room {
    cached: VecDeque<(String, Match)>,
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
                if rules != TAPE
                    || first > 1
                    || seed.len() != 16
                    || !seed.bytes().all(|c| c.is_ascii_hexdigit())
                {
                    return Err("request");
                }
                let seed = u64::from_str_radix(&seed, 16).map_err(|_| "request")?;
                start(&home, &away, seed, first as u8)?
            }
            Request::Sync { tape } => self.restore(&tape)?,
            Request::Play {
                tape,
                seat,
                rev,
                index,
            } => {
                let mut game = self.restore(&tape)?;
                play(&mut game, seat, rev, index)?;
                game
            }
        };
        let tape = serde_json::to_string(&game.tape()).map_err(|_| "tape")?;
        let over = game.duel.ask.is_none();
        if tape.len() > MAX_TAPE {
            return Err("tape");
        }
        let reply = Reply {
            tape: &tape,
            packets: packets(&game),
            over,
        };
        let output = serde_json::to_string(&reply).map_err(|_| "request")?;
        if !over {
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

    fn restore(&mut self, tape: &str) -> Result<Match, &'static str> {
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
        open(tape)
    }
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
            let message = json!({"op":"start","rules":TAPE,"home":"meo","away":"ai-hoi","first":i%2,"seed": format!("{i:016x}")});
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
