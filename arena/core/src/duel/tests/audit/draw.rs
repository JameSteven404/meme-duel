//! WIN-6 · DB 12465. Kiểm số lá còn rút được sau khi trả phí, trên bản sao DRAW2 của kho thử.
use super::super::play::book;
use crate::duel::*;
use std::sync::OnceLock;

fn fixture() -> &'static Rules {
    static CARDS: OnceLock<Rules> = OnceLock::new();
    CARDS.get_or_init(|| {
        let mut rows = book().rows.clone();
        let pick = |n, zone| {
            Sel::Pick(Pick {
                n,
                up_to: false,
                random: false,
                by: Side::Mine,
                of: Filter {
                    side: Side::Mine,
                    at: vec![zone],
                    ..Filter::default()
                },
            })
        };
        for (code, fee) in [
            ("OUT10", Op::Banish(pick(10, Zone::Deck))),
            ("SEND1", Op::Send(pick(1, Zone::Deck))),
            ("TAKE1", Op::ToHand(pick(1, Zone::Deck))),
            ("SHOW1", Op::Reveal(pick(1, Zone::Deck))),
            ("HAND1", Op::Banish(pick(1, Zone::Hand))),
        ] {
            let mut row = rows[book().print("DRAW2") as usize].clone();
            row.code = code.into();
            row.name = code.into();
            row.fx[0].cost = vec![fee];
            if code == "TAKE1" {
                row.fx[0].run = vec![Item::Op(Op::Draw(Dose::To {
                    who: Side::Mine,
                    n: Num::N(2),
                }))];
            }
            rows.push(row);
        }
        let bad = check(&rows);
        assert!(bad.is_empty(), "{bad:?}");
        Rules::new(rows)
    })
}

#[test]
fn a_fixed_draw_must_still_fit_after_the_cost() {
    for seat in [0, 1] {
        for (code, needed) in [
            ("OUT10", 12),
            ("SEND1", 3),
            ("TAKE1", 3),
            ("SHOW1", 2),
            ("HAND1", 2),
        ] {
            for n in [needed - 1, needed] {
                let mut s = State::empty(fixture(), 3, seat);
                for _ in 0..n {
                    s.deck(seat, "V6");
                }
                s.hand(seat, "V6");
                let spell = s.hand(seat, code);
                let mut d = s.duel();
                assert_eq!(d.may_use(spell), n == needed, "{code}, còn {n} lá");
                if n == needed {
                    d.use_(spell);
                    while d.q().ask == Ask::Cost {
                        d.play(0).unwrap();
                    }
                    d.calm();
                    assert!(d.idle());
                    assert!(d.live.p[seat as usize].deck.is_empty());
                }
            }
        }
    }
}
