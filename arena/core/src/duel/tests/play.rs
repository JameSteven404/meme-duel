//! Đồ dùng chung để viết tình huống như một nhật ký ván đấu.
use crate::duel::*;
use std::sync::OnceLock;

pub fn book() -> &'static Rules {
    static BOOK: OnceLock<Rules> = OnceLock::new();
    BOOK.get_or_init(|| {
        let text = [include_str!("fixtures.jsonl"), include_str!("extra.jsonl")].join("\n");
        Rules::new(read(&text).unwrap_or_else(|e| panic!("{e:#?}")))
    })
}
/// Bàn chuẩn ở mục 21.2: lượt 3 của ghế 0, Main 1, mỗi bộ 20 lá.
pub fn table() -> State {
    let mut s = State::empty(book(), 3, 0);
    for seat in 0..2 {
        for _ in 0..20 {
            s.add(seat, "V6", Zone::Deck);
        }
    }
    s
}
/// Bàn chuẩn nhưng là lượt 4, của ghế 1.
pub fn theirs() -> State {
    let mut s = table();
    (s.turn, s.active) = (4, 1);
    s
}
impl State {
    /// Trang bị đang gắn sẵn.
    pub fn gear(&mut self, seat: Seat, code: &str, on: Uid) -> Uid {
        let u = self.add(seat, code, Zone::Support);
        (self.m(u).up, self.m(u).host) = (true, Some(self.obj(on)));
        self.settle();
        u
    }
    pub fn hand(&mut self, seat: Seat, code: &str) -> Uid {
        self.add(seat, code, Zone::Hand)
    }
    pub fn unit(&mut self, seat: Seat, code: &str) -> Uid {
        self.add(seat, code, Zone::Monster)
    }
    /// Quái thủ, ngửa hoặc úp.
    pub fn wall(&mut self, seat: Seat, code: &str, up: bool) -> Uid {
        let u = self.unit(seat, code);
        (self.m(u).guard, self.m(u).up) = (true, up);
        u
    }
    /// Phép, bẫy đã úp từ lượt trước.
    pub fn set(&mut self, seat: Seat, code: &str) -> Uid {
        self.add(seat, code, Zone::Support)
    }
    /// Phép, bẫy đang ngửa.
    pub fn open(&mut self, seat: Seat, code: &str) -> Uid {
        let z = if self.r.rows[self.r.print(code) as usize].ty == Type::Field {
            Zone::Ground
        } else {
            Zone::Support
        };
        let u = self.add(seat, code, z);
        self.m(u).up = true;
        self.settle();
        u
    }
    pub fn grave(&mut self, seat: Seat, code: &str) -> Uid {
        self.add(seat, code, Zone::Grave)
    }
    pub fn deck(&mut self, seat: Seat, code: &str) -> Uid {
        self.add(seat, code, Zone::Deck)
    }
    pub fn extra(&mut self, seat: Seat, code: &str) -> Uid {
        self.add(seat, code, Zone::Extra)
    }
    pub fn at(mut self, stage: Stage) -> Self {
        (self.stage, self.win) = (stage, Win::Enter);
        self
    }
    pub fn duel(self) -> Duel {
        Duel::at(self)
    }
}
impl Duel {
    /// Đang chờ người đang lượt làm việc của mình, không có gì treo.
    pub fn idle(&self) -> bool {
        self.q().ask == Ask::Act && self.live.chain.is_empty()
    }
    pub fn q(&self) -> &Prompt {
        self.ask
            .as_ref()
            .unwrap_or_else(|| panic!("ván đã xong: {:?}", self.live.over))
    }
    pub fn who(&self) -> Seat {
        self.q().seat
    }
    pub fn find(&self, act: Act, card: Option<Uid>) -> Option<usize> {
        self.ask
            .as_ref()?
            .opts
            .iter()
            .position(|o| o.act == act && (card.is_none() || o.card == card))
    }
    pub fn can(&self, act: Act, card: Uid) -> bool {
        self.find(act, Some(card)).is_some()
    }
    pub fn may_use(&self, card: Uid) -> bool {
        self.can(Act::Activate, card)
    }
    pub fn may_go(&self, to: Stage) -> bool {
        self.find(Act::Go(to), None).is_some()
    }
    /// Chọn, rồi tự trả lời ô đứng và tư thế bằng lựa chọn đầu.
    pub fn go(&mut self, act: Act, card: impl Into<Option<Uid>>) -> &mut Self {
        let card = card.into();
        let i = self.find(act, card).unwrap_or_else(|| {
            panic!(
                "không có {act:?} {card:?} trong {:?}\n{:?} {:?}",
                self.ask, self.live.stage, self.live.win
            )
        });
        self.play(i).unwrap();
        while self
            .ask
            .as_ref()
            .is_some_and(|a| matches!(a.ask, Ask::Slot | Ask::Stance))
        {
            self.play(0).unwrap()
        }
        self
    }
    pub fn use_(&mut self, u: Uid) -> &mut Self {
        self.go(Act::Activate, u)
    }
    pub fn take(&mut self, u: Uid) -> &mut Self {
        self.go(Act::Card, u)
    }
    pub fn pass(&mut self) -> &mut Self {
        self.go(Act::Pass, None)
    }
    pub fn end(&mut self, to: Stage) -> &mut Self {
        self.go(Act::Go(to), None)
    }
    /// Mọi người bỏ qua cho tới khi người đang lượt được làm mọi việc.
    pub fn calm(&mut self) -> &mut Self {
        while self
            .ask
            .as_ref()
            .is_some_and(|a| matches!(a.ask, Ask::Respond | Ask::Trigger))
        {
            self.pass();
        }
        self
    }
    /// Kết thúc lượt, tự bỏ lá đầu khi thừa tay.
    pub fn turn(&mut self) -> &mut Self {
        let now = self.live.turn;
        while self.ask.is_some() && self.live.turn == now {
            let i = match self.q().ask {
                Ask::Act => [Stage::End, Stage::Main2, Stage::BattleEnd, Stage::HandLimit]
                    .iter()
                    .find_map(|s| self.find(Act::Go(*s), None))
                    .unwrap_or_else(|| {
                        self.q()
                            .opts
                            .iter()
                            .position(|o| matches!(o.act, Act::Go(_)))
                            .unwrap()
                    }),
                Ask::Respond | Ask::Trigger => self.find(Act::Pass, None).unwrap(),
                _ => 0,
            };
            self.play(i).unwrap();
        }
        self
    }
    pub fn zone(&self, u: Uid) -> Zone {
        self.live.c(u).zone
    }
    pub fn lp(&self, s: usize) -> i32 {
        self.live.p[s].lp
    }
    pub fn held(&self, s: usize) -> usize {
        self.live.p[s].hand.len()
    }
    pub fn atk(&self, u: Uid) -> i32 {
        self.live.stats(u).atk
    }
    pub fn links(&self) -> Vec<Uid> {
        self.live.chain.iter().map(|l| l.src.uid).collect()
    }
    pub fn winner(&self) -> Option<(i8, Reason)> {
        self.live.over
    }
    pub fn slots(&self) -> Vec<u8> {
        assert_eq!(self.q().ask, Ask::Slot);
        self.q()
            .opts
            .iter()
            .filter(|o| o.act == Act::Slot)
            .map(|o| o.n)
            .collect()
    }
    /// Đánh một quái, hoặc đánh thẳng.
    pub fn hit(&mut self, from: Uid, to: Option<Uid>) -> &mut Self {
        if self.live.stage == Stage::Main1 {
            self.end(Stage::BattleStart).calm();
        }
        if self.live.stage == Stage::BattleStart {
            self.end(Stage::BattleStep).calm();
        }
        self.go(Act::Attack, from);
        if self.ask.as_ref().is_some_and(|a| a.ask == Ask::Victim) {
            match to {
                Some(t) => self.take(t),
                None => self.go(Act::Attack, None),
            };
        }
        self
    }
}
