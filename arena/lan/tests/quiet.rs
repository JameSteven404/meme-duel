//! Kết nối mở ra rồi im lặng không chặn được khách thật, lúc vào phòng lẫn lúc nối lại.
use meme_duel_lan::Session;
use serde_json::{json, Value};
use std::io::Write;
use std::net::TcpStream;
use std::thread;
use std::time::{Duration, Instant};

fn next(s: &mut Session, kind: &str) -> Value {
    let end = Instant::now() + Duration::from_secs(2);
    while Instant::now() < end {
        let Some(raw) = s.poll() else {
            thread::sleep(Duration::from_millis(1));
            continue;
        };
        let e: Value = serde_json::from_slice(raw.as_bytes()).unwrap();
        if e["kind"] == kind {
            return e;
        }
        assert_ne!(e["kind"], "error", "{}", e["error"]);
    }
    panic!("chờ {kind} quá 2 giây")
}
fn crowd(port: u16) -> Vec<TcpStream> {
    let mut all: Vec<_> = (0..12)
        .map(|_| TcpStream::connect(("127.0.0.1", port)).unwrap())
        .collect();
    // Vài kết nối nói dở rồi thôi. Độ dài 48 là của lời bắt tay thật.
    for s in &mut all[6..9] {
        s.write_all(&[0, 48, 7]).unwrap();
    }
    // Số còn lại gửi đủ byte nhưng khai dài hơn.
    let mut long = [7; 50];
    long[..2].copy_from_slice(&[0, 128]);
    for s in &mut all[9..] {
        s.write_all(&long).unwrap();
    }
    all
}

#[test]
fn quiet_connections_never_keep_the_guest_out() {
    let open = |v: Value| Session::open(&v.to_string()).unwrap();
    let mut host = open(json!({"op":"host","ip":"127.0.0.1","deck":"meo"}));
    let lobby = next(&mut host, "hosting");
    let port = lobby["port"].as_u64().unwrap() as u16;
    let _first = crowd(port);
    let mut guest = open(json!({"op":"join","invite":lobby["invite"],"deck":"ai-hoi"}));
    next(&mut guest, "toss");
    assert!(guest.send(r#"{"op":"drop"}"#));
    next(&mut host, "reconnecting");
    let _second = crowd(port);
    next(&mut guest, "reconnecting");
    assert_eq!(next(&mut guest, "toss")["resumed"], true);
}
