//! Hỏi rồi chạy lại từ đầu bước. `base` là trạng thái đầu bước, `live` là chỗ đang chạy dở.
use super::check::mentions;
use super::state::*;
use crate::Deck;
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

/// Số bước liền nhau không có câu trả lời, và số câu trả lời cả ván (SET-7).
const IDLE: u32 = 10_000;
const MOVES: usize = 20_000;
/// Số lần được bỏ câu trả lời trong một bước.
const BACKS: u8 = 3;
/// Đổi cách chạy của lõi thì tăng, vì băng cũ sẽ không còn ra cùng một ván.
pub const TAPE: u32 = 4;
/// Luật hay thứ tự lựa chọn đổi mà dạng băng vẫn vậy thì tăng số này: dấu dữ liệu đổi theo,
/// nên băng cũ bị từ chối và hai máy LAN khác luật không ghép được, thay vì chạy ra ván khác.
const RULING: u64 = 2;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Refused {
    /// Ván đã xong.
    Over,
    /// Không có lựa chọn số này.
    Index,
}
/// Thứ duy nhất ghi ra đĩa và đi giữa phòng đấu với lõi.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Tape {
    pub version: u32,
    /// Mã băm hiệu ứng của những lá có mặt trong ván.
    pub data: String,
    pub seed: u64,
    pub first: Seat,
    pub decks: [Deck; 2],
    #[serde(default)]
    pub decoy: bool,
    pub moves: Vec<u16>,
    /// Sau nước cuối, người đang phải trả lời hết giờ.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub late: bool,
    /// Sau nước cuối, người chơi ở ghế 0 xin thua.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub quit: bool,
}
#[derive(Clone)]
pub struct Duel {
    pub base: State,
    pub live: State,
    /// Trạng thái lúc ghế đó được hỏi gần nhất trong bước đang chạy.
    pub(super) mid: [Option<Box<State>>; 2],
    pub answers: Vec<u16>,
    pub(super) backs: u8,
    pub steps: u32,
    pub idle: u32,
    pub moves: Vec<u16>,
    /// Số câu mỗi ghế đã trả lời.
    pub(super) own: [u32; 2],
    pub ask: Option<Prompt>,
    /// Sự kiện của mọi bước đã xong, và mỗi ghế đã xem tới đâu lúc trả lời lần cuối.
    pub(super) past: Vec<Note>,
    pub(super) seen: [usize; 2],
    /// `past` dài bao nhiêu lúc có câu trả lời gần nhất.
    mark: usize,
    /// Ghế đang phải trả lời lúc ván dừng vì hết giờ hoặc xin thua.
    pub(super) halted: Option<Seat>,
}
impl Duel {
    /// Bắt đầu từ một trạng thái bất kỳ.
    pub fn at(s: State) -> Self {
        let mut d = Self {
            base: s.clone(),
            live: s,
            mid: [None, None],
            answers: vec![],
            backs: 0,
            steps: 0,
            idle: 0,
            moves: vec![],
            own: [0; 2],
            ask: None,
            past: vec![],
            seen: [0; 2],
            mark: 0,
            halted: None,
        };
        d.run();
        d
    }
    /// Chia bài và bắt đầu. Bộ bài phải hợp lệ từ trước.
    pub fn start(
        r: &'static Rules,
        decks: &[Deck; 2],
        seed: u64,
        first: Seat,
        decoy: bool,
    ) -> Self {
        let main = [&decks[0].main[..], &decks[1].main[..]];
        let extra = [&decks[0].extra[..], &decks[1].extra[..]];
        let mut s = State::deal(r, main, extra, seed, first);
        s.decoy = decoy;
        Self::at(s)
    }
    /// Dựng lại ván từ băng. Băng của bộ lá khác hoặc có nước không hợp lệ thì từ chối.
    pub fn replay(r: &'static Rules, t: &Tape) -> Result<Self, String> {
        if t.version != TAPE {
            return Err("Bản ghi thuộc phiên bản khác.".into());
        }
        if t.first > 1 {
            return Err("Bản ghi bị hỏng.".into());
        }
        let known = |c: &String| r.find(c).is_some();
        if !t
            .decks
            .iter()
            .all(|d| d.main.iter().chain(&d.extra).all(known))
            // Chưa đi nước nào thì hiệu ứng có đổi cũng không làm sai ván: đấu lại, rút thử.
            || !t.moves.is_empty() && t.data != stamp(r, &t.decks)
        {
            return Err("Bản ghi thuộc bộ lá khác.".into());
        }
        let mut d = Self::start(r, &t.decks, t.seed, t.first, t.decoy);
        for (i, m) in t.moves.iter().enumerate() {
            d.play(*m as usize)
                .map_err(|_| format!("Bản ghi hỏng ở nước {}.", i + 1))?;
        }
        if t.late {
            d.expire().map_err(|_| "Bản ghi bị hỏng.")?;
        }
        if t.quit {
            d.resign().map_err(|_| "Bản ghi bị hỏng.")?;
        }
        Ok(d)
    }
    pub fn tape(&self, decks: &[Deck; 2], seed: u64, first: Seat) -> Tape {
        self.recording(decks, seed, first, stamp(self.base.r, decks))
    }
    pub(super) fn recording(
        &self,
        decks: &[Deck; 2],
        seed: u64,
        first: Seat,
        data: String,
    ) -> Tape {
        let why = self.halted.and(self.base.over).map(|o| o.1);
        Tape {
            version: TAPE,
            data,
            seed,
            first,
            decks: decks.clone(),
            decoy: self.base.decoy,
            moves: self.moves.clone(),
            late: why == Some(Reason::Time),
            quit: why == Some(Reason::Surrender),
        }
    }
    /// Sự kiện của các bước đã xong kể từ câu trả lời gần nhất.
    pub fn news(&self) -> &[Note] {
        &self.past[self.mark..]
    }
    pub fn play(&mut self, index: usize) -> Result<(), Refused> {
        let ask = self.ask.as_ref().ok_or(Refused::Over)?;
        let opt = *ask.opts.get(index).ok_or(Refused::Index)?;
        let me = ask.seat as usize;
        self.moves.push(index as u16);
        self.own[me] += 1;
        if opt.act == Act::Back {
            self.answers.clear();
            self.backs += 1;
            self.mid = [None, None];
            self.seen[me] = self.past.len();
        } else {
            self.answers.push(index as u16);
            self.mid[me] = Some(Box::new(self.live.clone()));
            self.seen[me] = self.past.len() + self.live.log.len();
        }
        self.idle = 0;
        self.mark = self.past.len();
        self.run();
        Ok(())
    }
    /// Người đang phải trả lời hết giờ và thua ván. Lõi không đo giờ, bên gọi giữ đồng hồ.
    pub fn expire(&mut self) -> Result<(), Refused> {
        let seat = self.ask.take().ok_or(Refused::Over)?.seat;
        self.halted = Some(seat);
        self.base.over = Some((1 - seat as i8, Reason::Time));
        Ok(())
    }
    /// Người chơi ở ghế 0 xin thua, kể cả khi đang đợi ghế kia.
    pub fn resign(&mut self) -> Result<(), Refused> {
        self.halted = Some(self.ask.take().ok_or(Refused::Over)?.seat);
        self.base.over = Some((1, Reason::Surrender));
        Ok(())
    }
    /// Bỏ được khi trong bước này chưa có gì không thể rút lại: chưa tung xu, chưa lộ lá kín, ghế kia chưa trả lời.
    fn may_back(&self, seat: Seat) -> bool {
        use super::data::Zone;
        // Lá của ghế kia vốn kín, nay đã nằm ở chỗ ai cũng thấy.
        let bared = |n: &Note| {
            let kept =
                |w: Seen| on_field(w.zone) && !w.up || matches!(w.zone, Zone::Hand | Zone::Extra);
            n.was.is_some_and(|w| w.ctrl != seat && kept(w))
                && n.card.is_some_and(|o| self.live.public(o.uid))
        };
        let shown = |n: &Note| {
            matches!(n.fact, Fact::Shown)
                || matches!(n.fact, Fact::Flipped) && n.was.is_some_and(|w| w.ctrl != seat)
                || matches!(n.fact, Fact::Moved { from, .. } if from == Zone::Deck)
                || matches!(n.fact, Fact::Moved { .. }) && bared(n)
        };
        !self.answers.is_empty()
            && self.backs < BACKS
            && self.mid[1 - seat as usize].is_none()
            && self.live.rng == self.base.rng
            && !self.live.log.iter().any(shown)
    }
    fn run(&mut self) {
        self.ask = None;
        loop {
            if self.base.over.is_some() {
                return;
            }
            if self.idle > IDLE || self.moves.len() > MOVES {
                self.base.over = Some((-1, Reason::Aborted));
                self.live.clone_from(&self.base);
                return;
            }
            self.live.clone_from(&self.base);
            self.live.answers.clone_from(&self.answers);
            match self.live.step() {
                Err(Halt::Ask(mut p)) => {
                    if self.may_back(p.seat) {
                        p.opts.push(Opt::plain(Act::Back));
                    }
                    self.ask = Some(p);
                    return;
                }
                Ok(()) | Err(Halt::Over) => {
                    self.answers.clear();
                    self.live.answers.clear();
                    self.live.at = 0;
                    self.past.append(&mut self.live.log);
                    self.base.clone_from(&self.live);
                    self.mid = [None, None];
                    self.backs = 0;
                    self.steps += 1;
                    self.idle += 1;
                }
            }
        }
    }
}
/// FNV-1a trên dữ liệu đã đọc của các lá trong hai bộ và những lá chúng nhắc tới. Tên lá không tính.
pub fn stamp(r: &Rules, decks: &[Deck; 2]) -> String {
    let mut todo: Vec<String> = decks
        .iter()
        .flat_map(|d| d.main.iter().chain(&d.extra).cloned())
        .collect();
    let mut codes = BTreeSet::new();
    while let Some(c) = todo.pop() {
        let Some(p) = r.find(&c) else { continue };
        if codes.insert(c) {
            let row = serde_json::to_value(&r.rows[p as usize]).expect("dữ liệu lá");
            mentions(&row["fx"], &mut |_, code| todo.push(code.to_string()));
        }
    }
    digest(r, codes)
}
/// Mã băm của những lá đó, không phụ thuộc cách xuống dòng của tệp.
pub(super) fn digest(r: &Rules, codes: BTreeSet<String>) -> String {
    let mut h = 0xcbf2_9ce4_8422_2325_u64 ^ RULING;
    for c in codes {
        let mut row = serde_json::to_value(&r.rows[r.print(&c) as usize]).expect("dữ liệu lá");
        row.as_object_mut().expect("một dòng").remove("name");
        for b in row.to_string().bytes() {
            h = (h ^ u64::from(b)).wrapping_mul(0x100_0000_01b3);
        }
    }
    format!("{h:016x}")
}
