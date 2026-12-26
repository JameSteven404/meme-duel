//! Nhận diện ứng viên lặp và lượt không làm được gì. Tín hiệu để tra lại, không sửa ván.
use crate::duel::*;

#[derive(Default)]
struct Turn {
    choice: bool,
    barred: bool,
    checked: bool,
    restored: bool,
}

#[derive(PartialEq)]
struct Position {
    stage: Stage,
    places: Vec<(Seat, Zone, u8, bool, bool)>,
    options: Vec<Opt>,
}

#[derive(Default)]
pub(super) struct Trace {
    turns: Vec<Turn>,
    /// Không đếm quay lại câu trước trong cùng một bước.
    recent: Vec<(Position, u32, [i32; 7])>,
    repeats: usize,
    growing: usize,
}

impl Trace {
    pub(super) fn watch(&mut self, d: &Duel, seed: u64) {
        let s = &d.live;
        let q = d.q();
        let turn = s.turn as usize;
        if self.turns.len() < turn {
            self.turns.resize_with(turn, Turn::default);
            self.recent.clear();
        }
        let seen = &mut self.turns[turn - 1];
        let barred = s.bars.iter().any(|b| b.seat == s.active);
        seen.barred |= barred;
        if s.active != q.seat {
            return;
        }
        seen.choice |= q.opts.iter().any(|o| {
            !matches!(
                o.act,
                Act::Back
                    | Act::Go(_)
                    | Act::Pass
                    | Act::Card
                    | Act::Slot
                    | Act::Done
                    | Act::Number
            )
        });
        if barred && !seen.choice && matches!(q.ask, Ask::Act | Ask::Respond) {
            // Chỉ hỏi lại về việc được phép kích hoạt trên bản sao. Không đổi ván đang đo.
            let mut without = s.clone();
            without.bars.retain(|b| b.seat != s.active);
            seen.checked = true;
            seen.restored |= !without.activations(s.active).is_empty();
        }
        if q.ask != Ask::Act || s.fight.is_some() {
            return;
        }
        let pos = Position {
            stage: s.stage,
            places: s
                .cards
                .iter()
                .map(|c| (c.ctrl, c.zone, c.slot, c.up, c.guard))
                .collect(),
            options: q.opts.clone(),
        };
        let [a, b] = &s.p;
        let counters = |seat| {
            s.counters
                .iter()
                .filter(|(o, _, _)| s.c(o.uid).ctrl == seat)
                .map(|(_, _, n)| i32::from(*n))
                .sum()
        };
        let stock = [
            a.lp,
            b.lp,
            i32::from(a.normal),
            i32::from(b.normal),
            counters(0),
            counters(1),
            // Phần tử cuối để đối chiếu lượt đánh đã tiêu, không phải tài nguyên tăng.
            s.cards.iter().map(|c| i32::from(c.attacks)).sum(),
        ];
        if let Some((_, step, last)) = self.recent.iter_mut().find(|(old, _, _)| old == &pos) {
            if *step != d.steps {
                self.repeats += 1;
                if stock[..6].iter().zip(last.iter()).any(|(a, b)| a > b) {
                    self.growing += 1;
                    println!(
                        "Tài nguyên, hạt {seed}, lượt {turn}, bước {} tới {}, {last:?} → {stock:?}",
                        *step, d.steps
                    );
                }
                (*step, *last) = (d.steps, stock);
            }
        } else {
            self.recent.push((pos, d.steps, stock));
        }
    }
}

#[derive(Default)]
pub(super) struct Summary {
    turns: usize,
    quiet: usize,
    with_bar: usize,
    checked: usize,
    restored: usize,
    longest: (usize, u64),
    repeated: usize,
    growing: usize,
    first_repeat: Option<u64>,
}

impl Summary {
    pub(super) fn add(&mut self, mut scan: Trace, last_turn: u16, seed: u64) {
        // Ván có thể kết thúc ngay trước khi được hỏi. Chỉ tính những lượt đã qua trọn vẹn.
        scan.turns
            .resize_with(last_turn as usize - 1, Turn::default);
        let mut run = [0; 2];
        for (i, turn) in scan.turns.into_iter().enumerate() {
            self.turns += 1;
            if turn.choice {
                run[i % 2] = 0;
            } else {
                self.quiet += 1;
                if turn.barred {
                    self.with_bar += 1;
                    self.checked += usize::from(turn.checked);
                    self.restored += usize::from(turn.restored);
                    println!("Thiếu hành động và có lệnh cấm, hạt {seed}, lượt {}, đối chứng {}, mở được {}", i + 1, turn.checked, turn.restored);
                }
                run[i % 2] += 1;
                self.longest = self.longest.max((run[i % 2], seed));
            }
        }
        self.repeated += scan.repeats;
        self.growing += scan.growing;
        if scan.repeats > 0 {
            self.first_repeat = Some(self.first_repeat.map_or(seed, |x| x.min(seed)));
        }
    }

    pub(super) fn report(&self) {
        println!(
            "Tạm bỏ lệnh cấm ở các cửa được hỏi trong {} lượt, {} lượt có thêm hành động.",
            self.checked, self.restored
        );
        println!("{} lượt trọn, {} không có hành động, {} trong đó thấy lệnh cấm. \
            Dài nhất (số lượt cùng ghế, hạt) {:?}. {} thế lặp, {} tăng tài nguyên, hạt lặp đầu {:?}.",
            self.turns, self.quiet, self.with_bar, self.longest, self.repeated, self.growing, self.first_repeat);
    }
}

/// Một phép hồi sinh được chính quái vừa gọi lấy lại từ Mộ. Lặp đến khi hết ô quái.
/// Chừa mục tiêu hợp lệ thứ sáu để tách điều kiện về ô với điều kiện về Mộ.
#[test]
fn recycling_a_single_spell_stops_at_the_last_main_zone() {
    for me in [0, 1] {
        let mut s = State::empty(&pool().rules, 3, me);
        let spell = s.hand(me, "PN20");
        let targets = ["GI23", "GI23", "GI23", "OP7", "OP7", "OP7"].map(|code| s.grave(me, code));
        let mut d = s.duel();
        for (i, u) in targets.into_iter().take(5).enumerate() {
            d.use_(spell).take(u);
            assert_eq!(d.q().ask, Ask::Trigger);
            assert_eq!(d.zone(spell), Zone::Grave);
            d.use_(u).calm();
            assert_eq!((d.zone(spell), d.zone(u)), (Zone::Hand, Zone::Monster));
            assert_eq!(d.live.units(me).count(), i + 1);
        }
        assert!(d.idle());
        assert_eq!(d.zone(targets[5]), Zone::Grave);
        assert!(d.live.gaps(me, Zone::Monster).is_empty());
        assert!(!d.may_use(spell));
    }
}

/// Quét cả nhánh chọn, đồng xu, điều kiện và hẹn giờ. Phải soát lại nếu kho lá có dạng khoá mới.
#[test]
fn catalogue_locks_expire_and_only_cover_traps_on_the_field() {
    let mut count = 0;
    for r in &pool().rules.rows {
        for e in &r.fx {
            for op in ops(&e.run).chain(&e.cost).flat_map(Op::deep) {
                let Op::Lock { who, no, until } = op else {
                    continue;
                };
                count += 1;
                assert_ne!(e.kind, Kind::Static, "{}", r.code);
                assert_eq!(
                    (*who, *until),
                    (Side::Theirs, Some(Until::TurnEnd)),
                    "{}",
                    r.code
                );
                assert!(
                    matches!(no, No::Activate(f) if f.class == Some(Class::Trap)
                    && f.at == [Zone::Support]),
                    "{}",
                    r.code
                );
            }
        }
    }
    println!("{count} lệnh cấm trong {} lá.", pool().rules.rows.len());
}

/// Có thể đáp trước khi lệnh cấm giải. Sau đó vẫn dùng được phép và triệu hồi, qua lượt lại dùng bẫy.
#[test]
fn an_activation_lock_has_counterplay_and_never_carries_over() {
    for me in [0, 1] {
        let mut s = State::empty(&pool().rules, 3, me);
        for seat in [0, 1] {
            for _ in 0..5 {
                s.deck(seat, "TG-08");
            }
        }
        let lock = s.hand(me, "DD28");
        let spell = s.hand(me, "BD10");
        let trap = s.set(1 - me, "PN6");
        let monster = s.hand(1 - me, "TG-08");
        let mut d = s.duel();
        d.use_(lock);
        assert!(d.may_use(trap));
        d.calm();
        assert!(d.live.barred(1 - me, |_| true));
        d.use_(spell);
        assert!(!d.may_use(trap));
        d.turn();
        assert_eq!(d.live.active, 1 - me);
        assert!(!d.live.barred(1 - me, |_| true));
        assert!(d.may_use(trap));
        while d.live.stage != Stage::Main1 {
            let i = d
                .q()
                .opts
                .iter()
                .position(|o| matches!(o.act, Act::Go(_) | Act::Pass))
                .unwrap();
            d.play(i).unwrap();
        }
        assert!(d.can(Act::Summon, monster));
    }
}
