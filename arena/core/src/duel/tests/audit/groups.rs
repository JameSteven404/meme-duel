//! So đúng các bản lá từng nhóm được chọn, kể cả khi cùng nguồn còn hiệu ứng khác.
use crate::duel::*;

fn only_pair(d: &Duel, me: Seat, ask: Ask, source: Uid, pair: [Uid; 2]) {
    super::choices::check(d);
    let p = d.q();
    assert_eq!((p.seat, p.ask, p.source), (me, ask, Some(source)));
    assert_eq!((p.picked, p.min, p.max), (0, 1, 1));
    let cards: Vec<_> = p
        .opts
        .iter()
        .filter(|o| o.act != Act::Back)
        .copied()
        .collect();
    assert_eq!(cards.len(), 2, "{p:?}");
    for u in pair {
        assert!(
            cards.contains(&Opt::card(Act::Card, u)),
            "thiếu {u:?} trong {p:?}"
        );
    }
}

#[test]
fn n19_targets_own_monster_then_the_opponents() {
    for me in [0, 1] {
        let mut s = State::empty(&pool().rules, 3, me);
        let spell = s.hand(me, "N19");
        // Bốn bản cùng tên, chỉ phân biệt được bằng vị trí và bên điều khiển.
        let mine = [s.unit(me, "PT1"), s.unit(me, "PT1")];
        let theirs = [s.unit(1 - me, "PT1"), s.unit(1 - me, "PT1")];
        let mut first = s.duel();
        first.use_(spell);
        only_pair(&first, me, Ask::Target, spell, mine);
        for a in mine {
            let mut second = first.clone();
            second.take(a);
            only_pair(&second, me, Ask::Target, spell, theirs);
            for b in theirs {
                let mut d = second.clone();
                d.take(b).calm();
                for u in mine.into_iter().chain(theirs) {
                    assert_eq!(
                        d.zone(u),
                        if u == a || u == b {
                            Zone::Grave
                        } else {
                            Zone::Monster
                        }
                    );
                }
            }
        }
    }
}

#[test]
fn two_triggers_on_5b9_pick_from_different_zones() {
    for me in [0, 1] {
        let mut s = State::empty(&pool().rules, 3, me);
        let source = s.hand(me, "5B9");
        let deck = ["5B5", "5B7"].map(|code| s.deck(me, code));
        let hand = ["5B5", "5B7"].map(|code| s.hand(me, code));
        // Mỗi vùng còn có một bản cùng tên bị loại và một quái khác hệ.
        for code in ["5B9", "PT1"] {
            s.deck(me, code);
            s.hand(me, code);
        }
        let mut start = s.duel();
        start.go(Act::Summon, source);
        assert_eq!((start.who(), start.q().ask), (me, Ask::Trigger));
        for (effect, pair, to) in [(0, deck, Zone::Hand), (1, hand, Zone::Monster)] {
            let mut d = start.clone();
            let index = d
                .q()
                .opts
                .iter()
                .position(|o| o.act == Act::Activate && o.card == Some(source) && o.n == effect)
                .unwrap();
            d.play(index).unwrap();
            d.calm();
            only_pair(&d, me, Ask::Pick, source, pair);
            for selected in pair {
                let mut result = d.clone();
                result.take(selected).calm();
                for u in deck.into_iter().chain(hand) {
                    assert_eq!(result.zone(u), if u == selected { to } else { d.zone(u) });
                }
            }
        }
    }
}
