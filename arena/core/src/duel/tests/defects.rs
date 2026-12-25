//! Lỗi đã gặp ở lá thật hoặc dòng dữ liệu hợp lệ. Mỗi phép thử giữ một lỗi không quay lại.
use super::content::all;
use crate::duel::*;

fn made(extra: &str) -> &'static Rules {
    let text = [include_str!("fixtures.jsonl"), extra].join("\n");
    Box::leak(Box::new(Rules::new(read(&text).unwrap())))
}
fn bench(r: &'static Rules, filler: &str, turn: u16, active: Seat) -> State {
    let mut s = State::empty(r, turn, active);
    for seat in 0..2 {
        for _ in 0..20 {
            s.add(seat, filler, Zone::Deck);
        }
    }
    s
}
/// Hai lá này được mời lúc nào thì dùng lúc đó, còn lại bỏ qua.
fn use_both(d: &mut Duel, a: Uid, b: Uid, aim: Uid) {
    while let Some(ask) = d.ask.as_ref().map(|a| a.ask) {
        match ask {
            Ask::Trigger | Ask::Respond if d.may_use(a) => d.use_(a),
            Ask::Trigger | Ask::Respond if d.may_use(b) => d.use_(b),
            Ask::Trigger | Ask::Respond => d.pass(),
            Ask::Target => d.take(aim),
            _ => return,
        };
    }
}

/// "Tới hết đòn đánh này": đòn bị chặn thì cũng là hết.
#[test]
fn a_boost_for_one_attack_ends_when_the_attack_is_negated() {
    let r = all();
    let base = r.rows[r.print("BR-03") as usize].atk;
    let mut boosted = 0;
    for seed in 1..20 {
        let mut s = bench(r, "PT1", 3, 0);
        s.rng = Rng(seed);
        let (m, foe) = (s.unit(0, "BR-03"), s.unit(1, "PT1"));
        let trap = s.set(1, "PK7");
        let mut d = s.duel();
        d.hit(m, Some(foe));
        use_both(&mut d, m, trap, m);
        assert_eq!((d.zone(trap), d.zone(foe)), (Zone::Grave, Zone::Monster));
        boosted += usize::from(d.past.iter().any(|n| n.fact == Fact::Tossed(true)));
        assert_eq!(d.atk(m), base, "hạt giống {seed}");
    }
    assert!(boosted > 0, "không lần nào đồng xu ngửa");
}
/// TRG-22: "A và B" là làm cả hai hoặc không làm gì.
#[test]
fn and_does_nothing_when_the_card_itself_is_gone() {
    let mut s = bench(all(), "PT1", 3, 0);
    let (m, kill) = (s.hand(0, "BR-12"), s.set(1, "CN3"));
    let mut d = s.duel();
    d.go(Act::Summon, m);
    use_both(&mut d, m, kill, m);
    assert_eq!((d.zone(m), d.zone(kill)), (Zone::Grave, Zone::Grave));
    assert_eq!(d.lp(0), 8000);
}
#[test]
fn a_normal_summon_is_done_by_its_player() {
    let r = made(
        r#"{"code":"Z25","name":"Z25","type":"effect","theme":"T","level":4,"atk":1000,"def":1000,"fx":[{"kind":"trigger","on":{"summoned":{"of":{"side":"theirs"},"by":"theirs"}},"do":[{"damage":100}]}]}"#,
    );
    let mut s = bench(r, "V6", 3, 0);
    let (v, z) = (s.hand(0, "V3"), s.unit(1, "Z25"));
    let mut d = s.duel();
    d.go(Act::Summon, v);
    assert!(d.who() == 1 && d.may_use(z), "{:?}", d.ask);
}
