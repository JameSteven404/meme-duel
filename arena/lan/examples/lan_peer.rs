//! A single headless participant. Run once per machine. Only public digests and
//! local timing go to stdout. Never put an invitation in a command line.
use meme_duel_lan::{running, Session};
use serde_json::{json, Value};
use sha2::Digest;
use std::fs::{self, OpenOptions};
use std::io::{self, BufRead, Read, Write};
use std::path::PathBuf;
use std::time::{Duration, Instant};
use zeroize::Zeroizing;

type Result<T> = std::result::Result<T, &'static str>;
const USAGE: &str = "host IP PORT DECK NEW_INVITE_FILE [DROP_REV] | join DECK [DROP_REV] < invite";

struct Invitation {
    path: PathBuf,
    contents: Zeroizing<String>,
}
impl Invitation {
    fn create(path: PathBuf, invite: &str) -> Result<Self> {
        let mut opts = OpenOptions::new();
        opts.write(true).create_new(true);
        #[cfg(unix)]
        {
            use std::os::unix::fs::OpenOptionsExt;
            opts.mode(0o600);
        }
        let mut file = opts
            .open(&path)
            .map_err(|_| "choose an unused path in a private directory")?;
        let note = Self {
            path,
            contents: Zeroizing::new(format!("{invite}\n")),
        };
        file.write_all(note.contents.as_bytes())
            .map_err(|_| "could not write invitation")?;
        Ok(note)
    }
}
impl Drop for Invitation {
    fn drop(&mut self) {
        // Do not delete an unrelated file if a test runner already consumed the note.
        if fs::metadata(&self.path).is_ok_and(|m| m.len() == self.contents.len() as u64)
            && fs::read(&self.path).is_ok_and(|b| b == self.contents.as_bytes())
        {
            let _ = fs::remove_file(&self.path);
        }
    }
}

struct Peer {
    session: Session,
    file: Option<PathBuf>,
    drop_rev: Option<u64>,
    seat: usize,
}

fn open() -> Result<Peer> {
    let args = std::env::args().skip(1).collect::<Vec<_>>();
    let (request, file, seat, drop) = match args.first().map(String::as_str) {
        Some("host") if (5..=6).contains(&args.len()) => {
            let port = args[2].parse::<u16>().map_err(|_| USAGE)?;
            (
                json!({"op":"host","ip":args[1],"port":port,"deck":args[3],
                "skin":1,"familiar":2,"stand":4,"ring":0}),
                Some(PathBuf::from(&args[4])),
                0,
                args.get(5),
            )
        }
        Some("join") if (2..=3).contains(&args.len()) => {
            let mut text = Zeroizing::new(String::new());
            io::stdin()
                .lock()
                .take(256)
                .read_line(&mut text)
                .map_err(|_| "missing invite on stdin")?;
            (
                json!({"op":"join","invite":text.trim(),"deck":args[1],"skin":0,"familiar":3,"stand":0,"ring":3}),
                None,
                1,
                args.get(2),
            )
        }
        _ => return Err(USAGE),
    };
    let drop_rev = drop
        .map(|v| v.parse::<u64>())
        .transpose()
        .map_err(|_| USAGE)?;
    let session =
        Session::open(&Zeroizing::new(request.to_string())).ok_or("could not open session")?;
    Ok(Peer {
        session,
        file,
        seat,
        drop_rev,
    })
}

/// The asked seat sees a cost or a pick before the other one does. At these questions nothing is
/// halfway, so both players see the same table. The same holds when a round ends by itself.
fn at_rest(e: &Value) -> bool {
    let state = &e["packet"]["state"];
    match state["ask"]["kind"].as_str() {
        Some("act" | "respond" | "trigger" | "victim") => true,
        Some("") => state["reason"] != "surrender" && state["reason"] != "time",
        _ => false,
    }
}

// Cross-check Unity's player trace, independently serialized here in seat order.
// Never include hidden card identities, extra-deck contents, prompts or hints.
fn unity_hash(e: &Value) -> String {
    // Mirror BinaryWriter in Network/PublicPosition.cs with no locale-sensitive
    // formatting or reliance on JSON object order.
    fn int(buf: &mut Vec<u8>, n: i32) {
        buf.extend(n.to_le_bytes());
    }
    fn integers(buf: &mut Vec<u8>, obj: &Value, keys: &[&str]) {
        for key in keys {
            int(buf, obj[key].as_i64().unwrap().try_into().unwrap());
        }
    }
    fn flag(buf: &mut Vec<u8>, value: &Value) {
        buf.push(u8::from(value.as_bool().unwrap()));
    }
    fn text(buf: &mut Vec<u8>, value: &Value) {
        let bytes = value.as_str().unwrap().as_bytes();
        int(buf, bytes.len() as i32);
        buf.extend(bytes);
    }
    fn count<'a>(buf: &mut Vec<u8>, array: &'a Value) -> &'a [Value] {
        let values = array.as_array().unwrap();
        int(buf, values.len() as i32);
        values
    }
    fn pile(buf: &mut Vec<u8>, array: &Value) {
        for card in count(buf, array) {
            int(buf, card.as_i64().unwrap().try_into().unwrap());
        }
    }
    fn counters(buf: &mut Vec<u8>, array: &Value) {
        for c in count(buf, array) {
            text(buf, &c["name"]);
            integers(buf, c, &["n"]);
        }
    }
    fn marks(buf: &mut Vec<u8>, array: &Value) {
        for m in count(buf, array) {
            integers(buf, m, &["id"]);
            text(buf, &m["text"]);
        }
    }
    let mut data = Vec::with_capacity(1024);
    let bytes = &mut data;
    let b = &e["packet"]["state"];
    integers(
        bytes,
        e,
        &[
            "round",
            "first",
            "homeSkin",
            "awaySkin",
            "homeFamiliar",
            "awayFamiliar",
            "homeStand",
            "awayStand",
            "homeRing",
            "awayRing",
        ],
    );
    integers(bytes, b, &["turn", "active", "actor", "winner"]);
    text(bytes, &b["stage"]);
    text(bytes, &b["reason"]);
    for link in count(bytes, &b["chain"]) {
        integers(bytes, link, &["seat", "id", "effect"]);
        text(bytes, &link["state"]);
        for t in count(bytes, &link["targets"]) {
            integers(bytes, t, &["side"]);
            text(bytes, &t["zone"]);
            // Only a place on the table is public. The target may be face-down.
            if t["zone"] == "monster" || t["zone"] == "support" {
                integers(bytes, t, &["slot"]);
            }
        }
    }
    integers(bytes, &b["summon"], &["id"]);
    text(bytes, &b["summon"]["how"]);
    for fighter in ["from", "to"] {
        integers(bytes, &b["fight"][fighter], &["side", "slot"]);
    }
    for side in b["sides"].as_array().unwrap() {
        integers(bytes, side, &["lp", "deck", "normal"]);
        count(bytes, &side["hand"]);
        count(bytes, &side["extra"]);
        pile(bytes, &side["grave"]);
        pile(bytes, &side["out"]);
        marks(bytes, &side["bans"]);
        for u in count(bytes, &side["units"]) {
            flag(bytes, &u["hidden"]);
            if u["hidden"] == true {
                continue;
            }
            integers(bytes, u, &["id", "atk", "def", "level", "attacks"]);
            flag(bytes, &u["guard"]);
            flag(bytes, &u["negated"]);
            pile(bytes, &u["overlay"]);
            counters(bytes, &u["counters"]);
            marks(bytes, &u["marks"]);
        }
        let supports = count(bytes, &side["supports"]);
        for s in supports.iter().chain([&side["ground"]]) {
            flag(bytes, &s["hidden"]);
            if s["hidden"] != true {
                integers(bytes, s, &["id", "host_side", "host_slot"]);
                flag(bytes, &s["negated"]);
                counters(bytes, &s["counters"]);
            }
        }
    }
    sha2::Sha256::digest(data)
        .iter()
        .map(|b| format!("{b:02X}"))
        .collect()
}

fn run(mut peer: Peer) -> Result<()> {
    let mut invite = None;
    let mut deadline = Instant::now() + Duration::from_secs(610);
    let mut sent: Option<Instant> = None;
    let mut last: Option<(u64, String)> = None;
    let mut timings = Vec::new();
    let mut resume_count = 0;
    let mut dropped = false;
    let mut event_bytes = 0;
    let mut pending_result: Option<(u64, u64, i64)> = None;
    let (moves, winner) = loop {
        if Instant::now() >= deadline {
            return Err("deadline");
        }
        let Some(raw) = peer.session.poll() else {
            std::thread::sleep(Duration::from_millis(1));
            continue;
        };
        let received = Instant::now();
        let e: Value = serde_json::from_slice(raw.as_bytes()).map_err(|_| "bad event")?;
        match e["kind"].as_str() {
            Some("hosting") => {
                invite = Some(Invitation::create(
                    peer.file.take().ok_or("no invite path")?,
                    e["invite"].as_str().ok_or("missing invite")?,
                )?);
                println!("{}", json!({"kind":"hosting","port":e["port"]}));
                continue;
            }
            Some("ping") => {
                println!("{}", json!({"kind":"ping","ms":e["ms"]}));
                continue;
            }
            Some("reconnecting") => {
                println!("{}", json!({"kind":"reconnecting"}));
                deadline = Instant::now() + Duration::from_secs(60);
                sent = None;
                continue;
            }
            Some("resultAck") if peer.seat == 0 => {
                let (round, rev, winner) = pending_result.ok_or("unexpected result receipt")?;
                if e["round"] != round || e["rev"] != rev || e["winner"] != winner {
                    return Err("result receipt differs");
                }
                break (rev, winner);
            }
            Some("error") => {
                eprintln!("peer error {}", e["error"]);
                if e["fatal"] == true {
                    return Err("session ended");
                }
                continue;
            }
            Some("toss") if e["seat"] == peer.seat => {
                drop(invite.take());
                deadline = Instant::now() + Duration::from_secs(60);
                // Ghế 0 lấy mặt 0, người thắng luôn nhường chủ phòng đi trước để các lần thử giống nhau.
                let command = if e["stage"] == "face" && peer.seat == 0 {
                    json!({"op":"face","round":e["round"],"face":0})
                } else if e["chooser"] == peer.seat {
                    json!({"op":"order","round":e["round"],"first":peer.seat == 0})
                } else {
                    continue;
                };
                if !peer.session.send(&command.to_string()) {
                    return Err("toss queue unavailable");
                }
                continue;
            }
            Some("state") if e["seat"] == peer.seat => (),
            _ => return Err("unexpected event or seat"),
        }
        drop(invite.take());
        deadline = Instant::now() + Duration::from_secs(60);
        let b = &e["packet"]["state"];
        let rev = e["packet"]["rev"].as_u64().ok_or("missing revision")?;
        let serial = e["serial"].as_u64().ok_or("missing serial")?;
        let hash = unity_hash(&e);
        let resumed = e["resumed"] == true;
        let repeated = last
            .as_ref()
            .is_some_and(|(old, h)| resumed && *old == serial && *h == hash);
        if !repeated && serial != last.as_ref().map_or(0, |(old, _)| old + 1) {
            return Err("out-of-order state");
        }
        if resumed {
            resume_count += 1;
        }
        event_bytes += raw.as_bytes().len();
        last = Some((serial, hash.clone()));
        let ms = sent
            .take()
            .map(|start| received.duration_since(start).as_secs_f64() * 1000.0);
        if let Some(n) = ms {
            timings.push(n);
        }
        println!(
            "{}",
            json!({"kind":"step","seat":peer.seat,"serial":serial,"position":hash,"asked":at_rest(&e),
            "resumed":resumed,"ackMs":ms,"chain":b["chain"].as_array().map(Vec::len)})
        );
        if b["winner"] != -2 {
            let winner = b["winner"].as_i64().ok_or("missing winner")?;
            if peer.seat == 1 {
                break (rev, winner);
            }
            // Keep the authoritative table alive for a possible final reconnect.
            let round = e["round"].as_u64().ok_or("missing round")?;
            pending_result = Some((round, rev, winner));
            continue;
        }
        if b["actor"] != peer.seat {
            continue;
        }
        if !dropped && peer.drop_rev.is_some_and(|r| rev >= r) {
            dropped = true;
            if !peer.session.send(r#"{"op":"drop"}"#) {
                return Err("could not simulate interruption");
            }
            continue;
        }
        let command = json!({"op":"play","round":e["round"],"rev":rev,"index":e["packet"]["hint"]});
        sent = Some(Instant::now());
        if !peer.session.send(&command.to_string()) {
            return Err("move queue unavailable");
        }
    };
    timings.sort_by(f64::total_cmp);
    let p = |n: usize| timings.get(timings.len().saturating_sub(1) * n / 100);
    println!(
        "{}",
        json!({"kind":"complete","seat":peer.seat,"moves":moves,
        "winner":winner,"stateBytes":event_bytes,"reconnects":resume_count,
        "actions":timings.len(),"p50Ms":p(50),"p95Ms":p(95),"maxMs":timings.last()})
    );
    Ok(())
}

fn main() {
    let result = open().and_then(run);
    let end = Instant::now() + Duration::from_secs(2);
    while running() != 0 && Instant::now() < end {
        std::thread::sleep(Duration::from_millis(5));
    }
    if let Err(e) = result {
        eprintln!("{e}");
        std::process::exit(1);
    }
}

#[cfg(test)]
mod comparison {
    use super::*;

    fn fixture() -> Value {
        let side = json!({
            "lp":6100, "deck":22, "normal":0, "hand":[712], "extra":[143],
            "ground":{"id":-2,"hidden":false,"negated":false,"host_side":-1,"host_slot":-1,"counters":[]},
            "grave":[17,11], "out":[], "bans":[{"id":4,"text":"Không được đánh"}],
            "units":[
                {"id":4, "atk":2300, "def":900, "level":7, "attacks":0, "hidden":false, "guard":true,
                 "negated":false, "overlay":[54], "counters":[{"name":"a","n":1}],
                 "marks":[{"id":-1,"text":"+500 ATK"}]},
                {"id":533, "hidden":true, "def":2800, "level":4}
            ],
            "supports":[{"id":12, "hidden":true},
                        {"id":15, "hidden":false,"negated":false,"host_side":0,"host_slot":1,"counters":[]}]
        });
        json!({
            "round":1, "first":0, "homeSkin":1, "awaySkin":0, "homeFamiliar":0, "awayFamiliar":2,
            "homeStand":4, "awayStand":0, "homeRing":0, "awayRing":3,
            "packet":{"rev":17,"hint":4,"state":{
                "sides":[&side,&side],"actor":1,"active":0,"turn":4,"stage":"main1",
                "winner":-2,"reason":"","ask":{"kind":"respond"},
                "summon":{"id":-2,"how":""},
                "fight":{"from":{"id":4,"side":0,"slot":0},"to":{"id":533,"side":1,"slot":1}},
                "chain":[{"seat":0,"id":5,"effect":0,"state":"waiting",
                    "targets":[{"id":533,"side":1,"zone":"monster","slot":1},
                               {"id":9,"side":1,"zone":"extra","slot":3}]}]
            }}
        })
    }

    #[test]
    fn comparison_includes_both_independent_stands_and_graveyards() {
        let frame = fixture();
        let before = unity_hash(&frame);
        for key in ["homeStand", "awayStand", "homeRing", "awayRing"] {
            let mut changed = frame.clone();
            changed[key] = json!(2);
            assert_ne!(before, unity_hash(&changed), "{key}");
        }
    }

    #[test]
    fn no_hidden_id_can_change_the_displayed_code() {
        let mut frame = fixture();
        let before = unity_hash(&frame);
        frame["packet"]["hint"] = json!(-1);
        frame["packet"]["rev"] = json!(3);
        let state = &mut frame["packet"]["state"];
        state["ask"]["kind"] = json!("wait");
        state["fight"]["to"]["id"] = json!(-1);
        state["chain"][0]["targets"][0]["id"] = json!(-1);
        state["chain"][0]["targets"][1]["slot"] = json!(-1);
        for side in state["sides"].as_array_mut().unwrap() {
            side["hand"][0] = json!(-1);
            side["extra"][0] = json!(-1);
            side["units"][1] = json!({"id":-1,"hidden":true,"def":0,"level":0});
            side["supports"][0]["id"] = json!(-1);
        }
        assert_eq!(before, unity_hash(&frame));
    }

    #[test]
    fn comparison_detects_changes_even_if_lp_turn_and_card_count_stay_equal() {
        let frame = fixture();
        let before = unity_hash(&frame);
        for (path, value) in [
            ("/sides/0/units/0/guard", json!(false)),
            ("/sides/0/units/0/attacks", json!(1)),
            ("/sides/0/units/0/negated", json!(true)),
            ("/sides/0/units/0/level", json!(8)),
            ("/sides/0/units/0/overlay/0", json!(4)),
            ("/sides/0/units/0/counters/0/n", json!(2)),
            ("/sides/0/units/0/marks/0/text", json!("+400 ATK")),
            ("/sides/1/bans/0/id", json!(5)),
            ("/sides/1/supports/1/host_slot", json!(0)),
            ("/sides/1/ground/id", json!(6)),
            ("/chain/0/targets/0/slot", json!(0)),
            ("/chain/0/state", json!("done")),
            ("/chain/0/effect", json!(1)),
            ("/fight/to/slot", json!(-1)),
            ("/summon/id", json!(5)),
        ] {
            let mut change = frame.clone();
            *change["packet"]["state"].pointer_mut(path).unwrap() = value;
            assert_ne!(before, unity_hash(&change), "{path}");
        }
    }
}
