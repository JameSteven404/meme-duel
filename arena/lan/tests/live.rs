//! Real loopback clients through the exported C ABI. No seeds, tickets or code
//! contents in the test output, including assertion failures.
use meme_duel_lan::{lan_close, lan_open, lan_poll, lan_release, lan_running, lan_send};
use serde_json::{json, Value};
use std::ffi::{CStr, CString};
use std::ptr;
use std::thread;
use std::time::{Duration, Instant};

struct Client(u32);
fn c(s: &str) -> CString {
    CString::new(s).unwrap()
}

impl Client {
    fn open(data: Value) -> Self {
        let id = unsafe { lan_open(c(&data.to_string()).as_ptr()) };
        assert_ne!(id, 0, "expected accepted JSON");
        Self(id)
    }
    fn accepts(&self, data: Value) -> bool {
        unsafe { lan_send(self.0, c(&data.to_string()).as_ptr()) == 1 }
    }
    fn send(&self, data: Value) {
        assert!(self.accepts(data), "could not enqueue command");
    }
    fn event(&self, kind: &str) -> Value {
        loop {
            let msg = self.any();
            if msg["kind"] == "ping" && kind != "ping" {
                continue;
            }
            assert_eq!(
                msg["kind"], kind,
                "unexpected event, error {}",
                msg["error"]
            );
            return msg;
        }
    }
    fn any(&self) -> Value {
        let deadline = Instant::now() + Duration::from_secs(8);
        while Instant::now() < deadline {
            let p = lan_poll(self.0);
            if p.is_null() {
                thread::sleep(Duration::from_millis(1));
                continue;
            }
            return unsafe {
                let v = serde_json::from_slice::<Value>(CStr::from_ptr(p).to_bytes());
                lan_release(p);
                let mut msg = v.expect("valid event");
                // Thời gian gói nằm chờ mỗi lần mỗi khác.
                msg.as_object_mut().unwrap().remove("age");
                msg
            };
        }
        panic!("no event within deadline")
    }
    /// Everything sent before the refusal has arrived, so this is the newest state.
    fn latest(&self) -> Value {
        self.send(json!({"op":"sync"}));
        self.send(json!({"op":"surrender","round":99,"rev":0}));
        self.until_error("round").expect("a state after sync")
    }
    fn until_error(&self, code: &str) -> Option<Value> {
        let mut last = None;
        loop {
            let msg = self.any();
            match msg["kind"].as_str() {
                Some("state") => last = Some(msg),
                Some("ping") => (),
                _ => {
                    assert_eq!(msg["error"], code);
                    assert_eq!(msg["fatal"], false);
                    return last;
                }
            }
        }
    }
    fn err(&self, code: &str, fatal: bool) {
        let msg = self.event("error");
        assert_eq!(msg["error"], code);
        assert_eq!(msg["fatal"], fatal);
    }
}
impl Drop for Client {
    fn drop(&mut self) {
        lan_close(self.0);
    }
}

/// Seat order on the wire is independent of who plays first or which screen is below.
fn check_decor(event: &Value, swapped: bool) {
    let mut expected = [[3, 6, 0, 4], [2, 7, 1, 0]];
    if swapped {
        expected.swap(0, 1);
    }
    for (side, style) in ["home", "away"].into_iter().zip(expected) {
        for (field, id) in ["Skin", "Familiar", "Stand", "Ring"].into_iter().zip(style) {
            assert_eq!(event[format!("{side}{field}")], id, "{side}{field}");
        }
    }
}

/// What a seat must see of its own packet, whichever moment of a match it is.
fn check(event: &Value, seat: usize, round: u32, resumed: bool) {
    for k in [
        "invite", "code", "tape", "seed", "ticket", "decks", "packets", "key",
    ] {
        assert!(event.get(k).is_none());
    }
    assert_eq!(event["seat"], seat);
    assert_eq!(event["round"], round);
    assert_eq!(event["first"], (round - 1) % 2);
    assert_eq!(event["resumed"], resumed);
    check_decor(event, false);
    let packet = &event["packet"];
    let b = &packet["state"];
    assert_eq!(packet["rules"], 3);
    let n = b["actions"].as_array().unwrap().len();
    let actor = b["actor"] == seat && b["winner"] == -2;
    assert_eq!(n > 0, actor);
    if actor {
        assert!(packet["hint"].as_u64().is_some_and(|i| i < n as u64));
    } else {
        assert_eq!(packet["hint"], -1);
    }
    let rival = &b["sides"][1 - seat];
    for pile in ["hand", "extra"] {
        assert!(rival[pile].as_array().unwrap().iter().all(|id| *id == -1));
        for id in b["sides"][seat][pile].as_array().unwrap() {
            assert!(id.as_u64().is_some());
        }
    }
    for zone in ["units", "supports"] {
        for card in rival[zone].as_array().unwrap() {
            if card["hidden"] == true {
                assert_eq!(card["id"], -1);
                assert!(card["atk"] == 0 || zone == "supports");
            }
        }
    }
}

fn paired(home: &Client, away: &Client, round: u32, revs: [u32; 2], resumed: bool) -> [Value; 2] {
    let events = [home.event("state"), away.event("state")];
    for (seat, event) in events.iter().enumerate() {
        check(event, seat, round, resumed);
        assert_eq!(event["packet"]["rev"], revs[seat]);
    }
    same_table(&events);
    events
}
/// Tung xu như người chơi thật, có đứt mạng giữa chừng. Ghế đi trước là (round - 1) % 2.
fn toss(home: &Client, away: &Client, round: u32) {
    let clients = [home, away];
    let both = |resumed: bool| {
        let e = clients.map(|c| c.event("toss"));
        for (seat, e) in e.iter().enumerate() {
            assert_eq!((&e["seat"], &e["round"]), (&json!(seat), &json!(round)));
            assert_eq!(e["resumed"], resumed);
            check_decor(e, false);
            assert!(e.get("home").is_none() && e.get("away").is_none());
        }
        assert_eq!(e[0]["faces"], e[1]["faces"]);
        assert_eq!(e[0]["chooser"], e[1]["chooser"]);
        e
    };
    assert_eq!(both(false)[0]["stage"], "face");
    // Cả hai bấm cùng một mặt gần như cùng lúc.
    for client in clients {
        client.send(json!({"op":"face","round":round,"face":0}));
    }
    let [e, _] = both(false);
    away.send(json!({"op":"drop"}));
    for client in clients {
        client.event("reconnecting");
    }
    let [again, _] = both(true);
    for key in ["faces", "side", "chooser", "stage"] {
        assert_eq!(again[key], e[key], "nối lại không được tung lại");
    }
    let winner = e["chooser"].as_u64().unwrap() as usize;
    let first = (round as usize - 1) % 2;
    clients[1 - winner].send(json!({"op":"order","round":round,"first":true}));
    clients[1 - winner].err("turn", false);
    clients[winner].send(json!({"op":"order","round":round,"first":winner == first}));
}
fn same_table(events: &[Value; 2]) {
    let [a, b] = events.each_ref().map(|e| &e["packet"]["state"]);
    for key in ["turn", "actor", "active", "stage", "winner", "reason"] {
        assert!(a[key] == b[key], "public {key} differs");
    }
    for side in 0..2 {
        for field in ["lp", "normal", "grave", "out", "deck", "bans"] {
            assert!(
                a["sides"][side][field] == b["sides"][side][field],
                "public {field} differs"
            );
        }
    }
}

fn wait_idle() {
    let deadline = Instant::now() + Duration::from_secs(2);
    while lan_running() != 0 && Instant::now() < deadline {
        thread::sleep(Duration::from_millis(2));
    }
    assert_eq!(lan_running(), 0);
}

/// Gói gửi lại phải y như cũ, trừ đồng hồ vì nó vẫn chạy.
fn untimed(mut states: [Value; 2]) -> [Value; 2] {
    for s in &mut states {
        for key in ["clock", "grace"] {
            assert!(s.as_object_mut().unwrap().remove(key).is_some());
        }
    }
    states
}

fn reconnect(clients: [&Client; 2], who: usize, round: u32, revs: [u32; 2], previous: &[Value; 2]) {
    clients[who].send(json!({"op":"drop"}));
    for client in clients {
        let ev = client.event("reconnecting");
        assert_eq!(ev["seconds"], 45);
    }
    let after = paired(clients[0], clients[1], round, revs, true);
    for seat in 0..2 {
        assert!(after[seat]["packet"] == previous[seat]["packet"]);
        for field in ["homeReady", "awayReady", "home", "away", "serial"] {
            assert!(after[seat][field] == previous[seat][field]);
        }
    }
}

#[test]
fn lifecycle_and_real_duel() {
    unsafe {
        assert_eq!(lan_open(ptr::null()), 0);
        assert_eq!(lan_open(c(&"a".repeat(4097)).as_ptr()), 0);
        assert_eq!(lan_open([0xffu8, 0].as_ptr().cast()), 0);
        assert_eq!(
            lan_open(c(r#"{"op":"host","ip":"127.0.0.1","deck":"meo","extra":1}"#).as_ptr()),
            0
        );
        assert_eq!(lan_send(0, ptr::null()), 0);
        lan_release(ptr::null_mut());
    }
    for (request, code) in [
        (json!({"op":"host","ip":"0.0.0.0","deck":"meo"}), "ip"),
        (
            json!({"op":"host","ip":"127.0.0.1","port":11,"deck":"meo"}),
            "port",
        ),
        (
            json!({"op":"host","ip":"127.0.0.1","skin":5,"deck":"meo"}),
            "request",
        ),
        (
            json!({"op":"host","ip":"127.0.0.1","familiar":8,"deck":"meo"}),
            "request",
        ),
        (
            json!({"op":"host","ip":"127.0.0.1","stand":5,"deck":"meo"}),
            "request",
        ),
        (
            json!({"op":"host","ip":"127.0.0.1","ring":5,"deck":"meo"}),
            "request",
        ),
        (
            json!({"op":"host","ip":"127.0.0.1","deck":"missing"}),
            "deck",
        ),
        (
            json!({"op":"join","invite":"127.0.0.1:4040/short","deck":"meo"}),
            "code",
        ),
    ] {
        let client = Client::open(request);
        client.err(code, true);
        assert!(lan_poll(client.0).is_null());
    }
    wait_idle();
    let home_args =
        json!({"op":"host","ip":"127.0.0.1","deck":"meo","skin":3,"familiar":6,"stand":0,"ring":4});
    let home = Client::open(home_args.clone());
    let lobby = home.event("hosting");
    assert_eq!(lobby["code"].as_str().unwrap().len(), 64);
    assert_eq!(lobby["ip"], "127.0.0.1");
    let remaining = lobby["remainingMs"].as_u64().unwrap();
    assert!((1..=600000).contains(&remaining));
    assert_eq!(lobby["seconds"], remaining.div_ceil(1000));
    assert!(!home.accepts(json!({"op":"sync"})));
    let args = json!({"op":"join","invite":lobby["invite"],"deck":"ai-hoi","skin":2,"familiar":7,"stand":1,"ring":0});
    for (field, limit) in [("skin", 5), ("familiar", 8), ("stand", 5), ("ring", 5)] {
        let mut invalid = args.clone();
        invalid[field] = json!(limit);
        Client::open(invalid).err("request", true);
    }
    {
        let duplicate =
            Client::open(json!({"op":"host","ip":"127.0.0.1","port":lobby["port"],"deck":"meo"}));
        duplicate.err("bind", true);
        let bad = Client::open(
            json!({"op":"join","ip":"127.0.0.1","port":lobby["port"],"code":"A".repeat(52),"deck":"meo"}),
        );
        bad.err("code", true);
    }
    let away = Client::open(args.clone());
    let clients = [&home, &away];
    toss(&home, &away, 1);
    let intro = paired(&home, &away, 1, [0, 0], false);
    assert!(!home.accepts(json!({"op":"play","round":1,"rev":0,"index":0,"seat":1})));
    assert!(!away.accepts(json!({"op":"surrender","rev":0})));
    {
        let occupied = Client::open(args.clone());
        occupied.err("full", true);
    }
    away.send(json!({"op":"play","round":1,"rev":0,"index":0}));
    away.err("turn", false);
    home.send(json!({"op":"play","round":1,"rev":0,"index":u32::MAX}));
    home.err("index", false);
    home.send(json!({"op":"rematch","round":1,"deck":"meo"}));
    home.err("playing", false);
    for state in &intro {
        assert_eq!(
            (&state["ticking"], &state["clock"]),
            (&json!(0), &json!([300000, 300000]))
        );
        assert!(state["grace"].as_u64().unwrap() > 20_000);
    }
    home.send(json!({"op":"seen","round":1,"serial":0}));
    for client in clients {
        client.send(json!({"op":"sync"}));
    }
    let same = paired(&home, &away, 1, [0, 0], false);
    assert_eq!(same[0]["grace"], 0);
    assert!(untimed(same) == untimed(intro.clone()));
    let play = json!({"op":"play","round":1,"rev":0,"index":intro[0]["packet"]["hint"]});
    home.send(play.clone());
    home.send(play.clone());
    assert_eq!(home.until_error("rev").unwrap()["packet"]["rev"], 1);
    // The host answered one question. The guest's own number does not move, and whether the guest
    // hears anything depends on whether that answer changed the table.
    let after = [home.latest(), away.latest()];
    let revs = [1, 0];
    for seat in 0..2 {
        check(&after[seat], seat, 1, false);
        assert_eq!(after[seat]["packet"]["rev"], revs[seat]);
    }
    assert_eq!(after[0]["serial"], 1);
    assert!(after[1]["serial"].as_u64().unwrap() <= 1);
    reconnect(clients, 1, 1, revs, &after);
    // Retrying an already accepted action after a lost connection must not
    // spend it twice, even if the original player still has priority.
    home.send(play);
    home.err("rev", false);
    for client in clients {
        client.send(json!({"op":"sync"}));
    }
    let recovered = paired(&home, &away, 1, revs, false);
    assert!(untimed(recovered) == untimed(after.clone()));
    away.send(json!({"op":"surrender","round":1,"rev":1}));
    away.err("rev", false);
    away.send(json!({"op":"surrender","round":1,"rev":0}));
    let final_state = paired(&home, &away, 1, revs, false);
    for seat in 0..2 {
        let b = &final_state[seat]["packet"]["state"];
        assert_eq!(
            (&b["winner"], &b["reason"]),
            (&json!(0), &json!("surrender"))
        );
        assert!(b["events"] == after[seat]["packet"]["state"]["events"]);
    }
    assert_eq!(
        home.event("resultAck"),
        json!({"kind":"resultAck","round":1,"rev":1,"winner":0})
    );
    away.send(json!({"op":"surrender","round":1,"rev":0}));
    away.err("over", false);
    home.send(json!({"op":"rematch","round":1,"deck":"invalid"}));
    home.err("deck", false);
    home.send(json!({"op":"rematch","round":1,"deck":"ai-hoi"}));
    let voted = paired(&home, &away, 1, revs, false);
    assert_eq!(voted[1]["homeReady"], true);
    assert_eq!(voted[1]["home"], "meo");
    home.send(json!({"op":"rematch","round":1,"deck":"ai-hoi"}));
    home.err("ready", false);
    reconnect(clients, 0, 1, revs, &voted);
    away.send(json!({"op":"rematch","round":1,"deck":"meo"}));
    toss(&home, &away, 2);
    let mut states = paired(&home, &away, 2, [0, 0], false);
    assert_eq!(states[0]["home"], "ai-hoi");
    assert_eq!(states[1]["away"], "meo");
    assert_eq!(states[1]["packet"]["state"]["actor"], 1);
    home.send(json!({"op":"surrender","round":1,"rev":0}));
    home.err("round", false);
    for client in clients {
        assert!(client.event("ping")["ms"].as_u64().is_some());
    }

    let mut lost_in_chain = false;
    // Read a seat's packets, none missing, up to the one that is awaited.
    let follow = |states: &mut [Value; 2], seat: usize, done: &dyn Fn(&Value) -> bool| loop {
        let next = clients[seat].event("state");
        check(&next, seat, 2, false);
        assert_eq!(next["serial"], states[seat]["serial"].as_u64().unwrap() + 1);
        states[seat] = next;
        if done(&states[seat]["packet"]) {
            break;
        }
    };
    let mut seat = 1;
    while states[seat]["packet"]["state"]["winner"] == -2 {
        let mut packet = states[seat]["packet"].clone();
        if !lost_in_chain && packet["state"]["chain"] != json!([]) {
            states = [home.latest(), away.latest()];
            let revs = [0, 1].map(|s| states[s]["packet"]["rev"].as_u64().unwrap() as u32);
            reconnect(clients, 1, 2, revs, &states);
            lost_in_chain = true;
            packet = states[seat]["packet"].clone();
        }
        let rev = packet["rev"].as_u64().unwrap();
        clients[seat].send(json!({"op":"play","round":2,"rev":rev,"index":packet["hint"]}));
        follow(&mut states, seat, &|p| p["rev"] == rev + 1);
        let other = 1 - seat;
        let b = &states[seat]["packet"]["state"];
        if b["winner"] != -2 {
            follow(&mut states, other, &|p| p["state"]["winner"] != -2);
            same_table(&states);
        } else if b["actor"] == other {
            follow(&mut states, other, &|p| p["hint"] != -1);
            // Halfway through a choice the asked seat is ahead of the other one.
            let kind = states[other]["packet"]["state"]["ask"]["kind"].as_str();
            if matches!(kind, Some("act" | "respond" | "trigger" | "victim")) {
                same_table(&states);
            }
            seat = other;
        }
    }
    let end = &states[0]["packet"];
    println!(
        "Loopback complete: {} and {} answers, reconnect in chain: {lost_in_chain}",
        end["rev"], states[1]["packet"]["rev"]
    );
    drop(away);
    assert_eq!(
        home.event("resultAck"),
        json!({"kind":"resultAck","round":2,"rev":end["rev"],"winner":end["state"]["winner"]})
    );
    home.err("closed", true);
    lan_close(home.0);
    lan_close(home.0);
    assert!(lan_poll(home.0).is_null());
    wait_idle();

    // A fresh invitation, issued by the former guest. No host migration.
    let mut hosting = args;
    hosting.as_object_mut().unwrap().remove("invite");
    hosting["op"] = json!("host");
    hosting["ip"] = json!("127.0.0.1");
    let host = Client::open(hosting);
    let room = host.event("hosting");
    assert!(room["code"] != lobby["code"]);
    let mut joining = home_args;
    joining["op"] = json!("join");
    joining["ip"] = room["ip"].clone();
    joining["port"] = room["port"].clone();
    joining["code"] = room["code"].clone();
    let guest = Client::open(joining);
    let clients = [&host, &guest];
    let read = |kind: &str| {
        let frames = clients.map(|c| c.event(kind));
        for (seat, frame) in frames.iter().enumerate() {
            assert_eq!(frame["seat"], seat);
            check_decor(frame, true);
        }
        frames
    };
    read("toss");
    guest.send(json!({"op":"face","round":1,"face":0}));
    let chooser = read("toss")[0]["chooser"].as_u64().unwrap() as usize;
    clients[chooser].send(json!({"op":"order","round":1,"first":chooser==1}));
    let swapped = read("state");
    for frame in swapped {
        assert_eq!(frame["home"], "ai-hoi");
        assert_eq!(frame["away"], "meo");
        assert_eq!(frame["first"], 1);
    }
    drop((host, guest));
    wait_idle();
}
