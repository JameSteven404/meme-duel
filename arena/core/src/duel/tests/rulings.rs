//! Lỗi luật tìm ra trong đợt soi đêm 28/12/2026, dựng lại bằng lá thật.

use super::sweep::{flow, real};
use crate::duel::*;

/// ATK-4: phần tăng bật lên lúc phép vừa vào chuỗi là có trước phép đổi ở mắt sau, nên không cộng lần nữa.
#[test]
fn a_gain_that_starts_in_the_chain_is_not_added_twice() {
    let mut s = real();
    let (m, spell, swap) = (s.unit(0, "CP13"), s.hand(0, "CP37"), s.hand(0, "CP4"));
    let mut d = s.duel();
    flow(&mut d, &[(spell, 0), (swap, 0)], &[m]);
    let now = d.live.stats(m);
    assert_eq!((now.atk, now.def), (1600, 1600));

    let mut s = real();
    let (m, boost, swap) = (s.unit(0, "PJ5"), s.hand(0, "N9"), s.hand(0, "TB20"));
    let mut d = s.duel();
    flow(&mut d, &[(boost, 0), (swap, 0)], &[m]);
    d.turn();
    let now = d.live.stats(m);
    assert_eq!((now.atk, now.def), (1000, 2200));
}
/// Trang bị vừa bật chưa có quái mang vì chưa giải, không phải vì mất quái (ST-11).
#[test]
fn an_equip_still_in_the_chain_is_not_destroyed() {
    let mut s = real();
    let (m, e) = (s.unit(0, "X2"), s.hand(0, "PN14"));
    let mut d = s.duel();
    flow(&mut d, &[(e, 0)], &[m]);
    assert_eq!((d.zone(e), d.atk(m)), (Zone::Support, 1000));
}
