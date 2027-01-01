//! Giá trị của bộ Phong Ấn khi chấm phương án. Lõi vẫn tự kiểm thắng sau từng mắt xích.
use super::*;

const COMPLETE: u8 = (1 << 5) - 1;
// Lớn hơn điểm gọi riêng X1 (1.500). Vẫn để Cao thủ so nhánh và nhận ra đường thắng khác.
const PRIORITY: i32 = 2300;

fn piece(code: &str) -> u8 {
    match code {
        "X1" => 1,
        "X2" => 2,
        "X3" => 4,
        "X4" => 8,
        "X5" => 16,
        _ => 0,
    }
}

impl Mind<'_> {
    /// Mỗi tên một bit. Some(0) là có đủ bộ nhưng chưa cầm mảnh nào.
    /// None bỏ qua chiến thuật này, kể cả bộ tự ghép chỉ dùng X1 làm quái đánh.
    fn seal_hand(&self) -> Option<u8> {
        *self.seal.get_or_init(|| {
            if !self.s.r.wins {
                return None;
            }
            let (mut hand, mut rest) = (0, 0);
            // Bàn đã lọc. Chỉ lấy thành phần bài mình, không phụ thuộc vị trí trong bộ.
            for u in self.s.everyone() {
                let c = self.s.c(u);
                if c.owner != self.me || c.ctrl != self.me {
                    continue;
                }
                match c.zone {
                    Zone::Hand => hand |= piece(&self.s.row(u).code),
                    Zone::Deck | Zone::Grave | Zone::Monster => rest |= piece(&self.s.row(u).code),
                    _ => {}
                }
            }
            (hand | rest == COMPLETE).then_some(hand)
        })
    }

    /// Thế cuối nhánh có giá trị cao hơn khi chỉ còn thiếu một mảnh.
    pub(super) fn seal_value(&self) -> i32 {
        match self.seal_hand().unwrap_or_default().count_ones() {
            1 => 300,
            2 => 900,
            3 => 2600,
            4 => 5800,
            _ => 0,
        }
    }

    /// Đích của lệnh đưa về tay. Lấy mảnh thứ năm luôn được ưu tiên.
    pub(super) fn recover(&self, u: Uid) -> Option<i32> {
        let c = self.s.c(u);
        if c.ctrl != self.me || c.owner != self.me || c.zone == Zone::Hand {
            return None;
        }
        let hand = self.seal_hand()?;
        let bit = piece(&self.s.row(u).code);
        if bit != 0 {
            if hand & bit != 0 {
                return None;
            }
            if hand | bit == COMPLETE {
                return Some(WIN);
            }
            return (hand.count_ones() >= 2).then_some(2100);
        }
        // Tìm hoặc gọi lại quái có thể kiếm thêm bài khi lên sân.
        if matches!(c.zone, Zone::Deck | Zone::Grave | Zone::Monster) && self.searcher(u) {
            return Some(1350);
        }
        if !matches!(c.zone, Zone::Deck | Zone::Grave) {
            return None;
        }
        let row = self.s.row(u);
        if row.ty.class() == Class::Spell
            && hand.count_ones() >= 2
            && row.fx.iter().any(|e| self.reaches_piece(u, e, hand))
        {
            return Some(3400);
        }
        // Khi còn thiếu nhiều mảnh, ưu tiên bẫy chặn đòn được qua nhiều lượt.
        if row.ty == Type::Lasting
            && row.fx.iter().any(|e| {
                matches!(e.on, Some(On::AttackDeclared(_)))
                    && ops(&e.run).any(|o| matches!(o, Op::Negate(What::Attack)))
            })
        {
            // Một bẫy kết thúc cả chặng chiến đấu đã đủ chặn đòn kế.
            let ends = row
                .fx
                .iter()
                .any(|e| ops(&e.run).any(|o| matches!(o, Op::EndBattle)));
            if ends
                && self.s.everyone().any(|v| {
                    let c = self.s.c(v);
                    c.ctrl == self.me
                        && matches!(c.zone, Zone::Hand | Zone::Support)
                        && self.s.row(v).code == row.code
                })
            {
                return None;
            }
            return Some(1700);
        }
        None
    }

    fn searcher(&self, u: Uid) -> bool {
        self.s.row(u).fx.iter().any(|e| {
            matches!(&e.on, Some(On::Summoned(w)) if w.this)
                && ops(&e.run).any(|o| {
                    let Op::ToHand(Sel::Pick(p)) = o else {
                        return false;
                    };
                    p.of.side == Side::Mine && p.of.at.contains(&Zone::Deck)
                })
        })
    }

    // Nhìn thêm đúng một phép khi được tìm bài. Kích hoạt và chọn đích vẫn
    // là hai quyết định sau, chỉ được chọn từ các nước hợp lệ lúc đó.
    fn reaches_piece(&self, u: Uid, e: &Effect, hand: u8) -> bool {
        if e.kind != Kind::Activate || e.on.is_some() || !e.cost.is_empty() || !e.cond.is_empty() {
            return false;
        }
        ops(&e.run).any(|op| {
            let Op::ToHand(sel) = op else { return false };
            let cx = self.s.quiet_cx(u);
            self.reach(sel, e, &cx).0.into_iter().any(|v| {
                let c = self.s.c(v);
                c.ctrl == self.me && c.owner == self.me && piece(&self.s.row(v).code) & !hand != 0
            })
        })
    }

    fn held_if_piece(&self, u: Uid) -> u32 {
        let c = self.s.c(u);
        if c.ctrl != self.me || c.zone != Zone::Hand || piece(&self.s.row(u).code) == 0 {
            return 0;
        }
        self.seal_hand().unwrap_or_default().count_ones()
    }

    /// Chỉ tăng giá mất lá trên tay. Khi bắt buộc trả phí, vẫn phải chọn được.
    pub(super) fn piece_loss(&self, u: Uid) -> i32 {
        match self.held_if_piece(u) {
            1 => 1000,
            2 => 1700,
            3 => 2600,
            4 => 3700,
            _ => 0,
        }
    }

    /// Điều chỉnh điểm gọi quái và úp thủ. Số dương khuyến khích, âm để dành.
    pub(super) fn summon_bias(&self, p: &Prompt, o: &Opt) -> i32 {
        if !matches!(o.act, Act::Summon | Act::Set) {
            return 0;
        }
        let Some(u) = o.card else { return 0 };
        let row = self.s.row(u);
        if row.ty.class() != Class::Monster || self.seal_hand().is_none() {
            return 0;
        }
        let foe = 1 - self.me;
        let their_lp = self.s.p[foe as usize].lp;
        let our_lp = self.s.p[self.me as usize].lp;
        if o.act == Act::Summon && p.opts.iter().any(|x| x.act == Act::Set && x.card == o.card) {
            // Quái rút bù khi bị phá vẫn có thể thủ úp để tránh mất điểm gốc.
            let draws = row.def >= row.atk
                && row.atk < their_lp
                && row.fx.iter().any(|e| {
                    matches!(&e.on, Some(On::Destroyed(w)) if w.this)
                        && ops(&e.run).any(|op| matches!(op, Op::Draw(_)))
                });
            let exposed = self.threat() >= our_lp.saturating_add(row.atk)
                && !row.fx.iter().any(|e| matches!(e.on, Some(On::Summoned(_))));
            if draws || exposed {
                return -PRIORITY;
            }
        }
        let count = self.held_if_piece(u);
        if count == 0 {
            return 0;
        }
        // Đừng giữ mảnh khi nó có thể đánh thẳng kết thúc ván ngay lượt này.
        if o.act == Act::Summon
            && row.atk >= their_lp
            && p.opts.iter().any(|x| x.act == Act::Go(Stage::BattleStart))
            && self.s.units(foe).next().is_none()
            && self.s.field(foe).all(|v| self.s.c(v).up)
        {
            return PRIORITY;
        }
        let other = p.opts.iter().any(|x| {
            matches!(x.act, Act::Summon | Act::Set | Act::OwnWay)
                && x.card.is_some_and(|v| {
                    self.s.row(v).ty.class() == Class::Monster && piece(&self.s.row(v).code) == 0
                })
        });
        if other {
            return -PRIORITY;
        }
        // Chỉ còn mảnh có thể đỡ đòn. Cho phép dùng ngay nếu có nguy cơ thua.
        let damage: i32 = self
            .s
            .units(foe)
            .filter(|v| self.s.c(*v).up && !self.s.c(*v).guard)
            .map(|v| self.s.stats(v).atk.max(0))
            .sum();
        if damage >= our_lp || count == 1 && damage > 0 && self.s.units(self.me).next().is_none() {
            return 0;
        }
        -PRIORITY
    }
}
