//! Một ô là loại sự kiện × chặng khi ghi × vùng ngay sau sự kiện × bên so với người đang lượt.
//! Không suy chặng từ nhật ký: một hiệu ứng có thể kết thúc Battle Phase giữa mắt xích.
mod contract;

use crate::duel::*;
use std::collections::BTreeMap;
use std::fmt::Write;

const TIMES: [Stage; 15] = {
    use Stage::*;
    [
        Draw,
        Standby,
        Main1,
        BattleStart,
        BattleStep,
        DmgStart,
        DmgBefore,
        DmgCalc,
        DmgAfter,
        DmgEnd,
        BattleEnd,
        Main2,
        End,
        HandLimit,
        TurnEnd,
    ]
};
const PLACES: [Zone; 10] = {
    use Zone::*;
    [
        Deck, Hand, Monster, Support, Ground, Grave, Out, Extra, Under, Void,
    ]
};

#[derive(Clone, Copy, Debug, PartialEq)]
enum Tag {
    Moved,
    Used,
    Summoned,
    Set,
    Flipped,
    Turned,
    Attack,
    Aimed,
    Targeted,
    Beat,
    Fight,
    Lp,
    Activated,
    Resolved,
    Enter,
    Shuffled,
    Shown,
    Tossed,
    Spared,
    Stopped,
    Changed,
}
use Tag::*;
const TAGS: [Tag; 21] = [
    Moved, Used, Summoned, Set, Flipped, Turned, Attack, Aimed, Targeted, Beat, Fight, Lp,
    Activated, Resolved, Enter, Shuffled, Shown, Tossed, Spared, Stopped, Changed,
];

impl Tag {
    fn of(fact: &Fact) -> Self {
        match fact {
            Fact::Moved { .. } => Moved,
            Fact::Used(_) => Used,
            Fact::Summoned(_) => Summoned,
            Fact::SetDown => Set,
            Fact::Flipped => Flipped,
            Fact::Turned => Turned,
            Fact::Attack(_) => Attack,
            Fact::Aimed => Aimed,
            Fact::Targeted => Targeted,
            Fact::Beat => Beat,
            Fact::Fight(_) => Fight,
            Fact::Lp { .. } => Lp,
            Fact::Activated { .. } => Activated,
            Fact::Resolved { .. } => Resolved,
            Fact::Enter(_) => Enter,
            Fact::Shuffled(_) => Shuffled,
            Fact::Shown => Shown,
            Fact::Tossed(_) => Tossed,
            Fact::Spared(_) => Spared,
            Fact::Stopped => Stopped,
            Fact::Changed => Changed,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
struct Cell(Tag, Stage, Option<Zone>, bool);

impl Cell {
    fn from_note(n: &Note) -> Self {
        let (stage, active) = n.timing;
        let seat = match n.fact {
            Fact::Lp { seat, .. } | Fact::Shuffled(seat) => seat,
            Fact::Enter(at) => {
                assert_eq!(at, stage);
                active
            }
            _ => n.at.expect("sự kiện của lá").seat,
        };
        assert!(seat < 2 && active < 2);
        assert_eq!(n.card.is_some(), n.at.is_some());
        if let Fact::Moved { from, to, .. } = n.fact {
            assert_eq!(n.from.unwrap().zone, from);
            assert_eq!(n.at.unwrap().zone, to);
        }
        Self(
            Tag::of(&n.fact),
            stage,
            n.at.map(|s| s.zone),
            seat != active,
        )
    }

    /// Loại bằng nơi phát trong lõi. Không bao giờ loại chỉ vì chưa gặp trong mẫu.
    fn excluded(self) -> Option<char> {
        use Stage::*;
        let Self(tag, when, at, other) = self;
        let reason = match tag {
            Enter | Shuffled if at.is_some() => 'C',
            Enter if other => 'L',
            Enter | Moved | Turned => return self.place(),
            _ if when == TurnEnd => 'T',
            Set if !matches!(when, Main1 | Main2) => 'P',
            Set | Attack | Stopped if other => 'L',
            Aimed if !other => 'L',
            Attack | Aimed if when != BattleStep => 'A',
            Fight if !when.damage() => 'D',
            Beat if !matches!(when, DmgAfter | DmgEnd) => 'B',
            _ => return self.place(),
        };
        Some(reason)
    }

    fn place(self) -> Option<char> {
        match (self.0, self.2) {
            (Shuffled | Enter, _) => None,
            (_, None) => Some('N'),
            (Set, Some(z)) if !on_field(z) => Some('S'),
            (
                Summoned | Flipped | Turned | Attack | Aimed | Beat | Fight | Stopped | Changed,
                Some(z),
            ) if z != Zone::Monster => Some('M'),
            _ => None,
        }
    }

    fn key(self) -> (usize, usize, Option<Zone>, bool) {
        (self.0 as usize, self.1 as usize, self.2, self.3)
    }
}

#[derive(Default)]
pub(super) struct Coverage(BTreeMap<(usize, usize, Option<Zone>, bool), u64>);

impl Coverage {
    pub(super) fn observe(&mut self, d: &Duel, seed: u64) {
        let mut sample = vec![];
        for n in &d.past {
            let c = Cell::from_note(n);
            assert_eq!(
                c.excluded(),
                None,
                "đã gặp ô bị loại {c:?}, hạt giống {seed}, {n:?}"
            );
            if self.0.get(&c.key()).is_none_or(|v| *v > seed) {
                self.0.insert(c.key(), seed);
                sample.push(n.clone());
            }
        }
        if !sample.is_empty() {
            // Đọc lại hai phía đúng các mốc ghi trong bảng. Đừng để ghế đã xem qua che mất lỗi.
            let mut copy = d.clone();
            copy.seen = [0, 0];
            copy.past = sample;
            for me in [0, 1] {
                let events = copy.view(me).events;
                assert_eq!(events.len(), copy.past.len());
                for (n, shown) in copy.past.iter().zip(events) {
                    assert_eq!(shown.kind, format!("{:?}", Tag::of(&n.fact)).to_lowercase());
                    if let Some(card) = n.card {
                        let mine = |at: Option<Spot>| {
                            at.is_some_and(|p| {
                                p.seat == me && !matches!(p.zone, Zone::Deck | Zone::Void)
                            })
                        };
                        let known = n.open || mine(n.at) || mine(n.from);
                        let id = if known {
                            i32::from(copy.base.c(card.uid).print)
                        } else {
                            HIDDEN
                        };
                        assert_eq!(shown.card.id, id);
                        match n.fact {
                            Fact::SetDown
                            | Fact::Moved {
                                from: Zone::Deck,
                                to: Zone::Hand,
                                ..
                            } => {
                                assert_eq!(known, mine(n.at));
                            }
                            Fact::Shown | Fact::Activated { .. } => assert!(known),
                            _ => {}
                        }
                    } else {
                        assert_eq!(shown.card.id, EMPTY);
                    }
                    for at in [shown.card, shown.from, shown.to] {
                        if matches!(at.zone.as_str(), "deck" | "extra") {
                            assert_eq!(at.slot, -1);
                        }
                    }
                }
            }
        }
    }

    pub(super) fn report(&self, games: u64) {
        println!("{} ô có ván thật.", self.0.len());
        let Ok(path) = std::env::var("MEME_AUDIT_MATRIX") else {
            return;
        };
        let (tested, accepts) = contract::all_cells();
        let total = TIMES.len() * TAGS.len() * (PLACES.len() + 1) * 2;
        let seen = self.0.len();
        let mut doc = format!(
            "# C2 · Ma trận sự kiện\n\n\
            {games} ván, hạt từ 0. Trong {total} ô có {seen} ô gặp trong ván, {} ô chỉ thử riêng, {} ô bị loại.\n\n\
            Mỗi cặp là bên đang lượt / bên kia. Số là hạt nhỏ nhất tái hiện trong kho thật, kể cả số 0. \
            K là phép thử riêng về cách nhận và truyền sự kiện, chưa chứng minh có thể đi tới đó trong ván. \
            Mọi ô có số cũng chạy phép thử riêng. [Cách đọc và tái hiện](C2-SOAT-CHEO.md).\n\n\
            Trong {tested} ô thử riêng ở cả hai ghế, {accepts} ô có ít nhất một điều kiện được `hears` nhận. \
            {} ô còn lại chỉ kiểm từ chối ở hàm này. Mọi ô đã thử đều kiểm thông tin hiển thị của hai bên.\n\n\
            Chặng lấy khi ghi sự kiện. Vùng và bên lấy theo vị trí lá ngay sau sự kiện. \
            Với Lp, bên là người đổi điểm, vùng là chỗ lá gây ra. Shuffled dùng chủ bộ bài. \
            Enter dùng người đang lượt. Dấu ∅ là sự kiện không kèm lá, khác với Void.\n\n\
            | Mã | Vì sao không xảy ra trong lõi này |\n| --- | --- |\n\
            | C | Enter và Shuffled không mang lá. |\n\
            | N | Nơi phát cần có lá. Mọi lần đổi LP đang dùng đều có nguồn. |\n\
            | M | Với kho hiện tại, chỉ xảy ra với quái ở vùng quái. |\n\
            | S | Úp bài xuống sân cần vùng quái, phép bẫy hoặc sân. |\n\
            | L | Người đang lượt đổi chặng, úp bài và tấn công. Chỉ quái bên kia là đích của đòn. |\n\
            | P | Lệnh úp bài chỉ có ở Main1 và Main2. |\n\
            | A | Tuyên bố đòn hoặc chọn lại đích ở BattleStep. |\n\
            | D | Fight chỉ ghi trong năm nhịp sát thương. |\n\
            | B | Beat chỉ có lúc dọn quái đã thua, kể cả khi hiệu ứng dừng giao chiến sau tính sát thương. |\n\
            | T | TurnEnd chỉ sửa tay, hết hạn hiệu ứng, trả quái, dọn sân và chuyển lượt. Không mở chuỗi. |\n\n",
            tested - seen, total - tested, tested - accepts
        );
        for tag in TAGS {
            writeln!(doc, "## {tag:?}\n").unwrap();
            doc.push_str("| Chặng |");
            for z in PLACES {
                write!(doc, " {z:?} |").unwrap();
            }
            writeln!(doc, " ∅ |\n|{}", " --- |".repeat(PLACES.len() + 2)).unwrap();
            for stage in TIMES {
                write!(doc, "| {stage:?} |").unwrap();
                for place in PLACES.map(Some).into_iter().chain([None]) {
                    let [left, right] = [false, true].map(|other| {
                        let c = Cell(tag, stage, place, other);
                        match (self.0.get(&c.key()), c.excluded()) {
                            (Some(seed), None) => seed.to_string(),
                            (None, reason) => reason.unwrap_or('K').to_string(),
                            _ => unreachable!(),
                        }
                    });
                    write!(doc, " {left}/{right} |").unwrap();
                }
                doc.push('\n');
            }
            doc.push('\n');
        }
        std::fs::write(path, format!("{}\n", doc.trim_end())).unwrap();
    }
}
