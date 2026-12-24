//! Hỏi rồi chạy lại từ đầu bước. `base` là trạng thái đầu bước, `live` là chỗ đang chạy dở.
use super::state::*;

/// Số bước liền nhau không có câu trả lời, và số câu trả lời cả ván (SET-7).
const IDLE: u32 = 10_000;
const MOVES: usize = 20_000;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Refused {
    /// Ván đã xong.
    Over,
    /// Không có lựa chọn số này.
    Index,
}
pub struct Duel {
    pub base: State,
    pub live: State,
    pub answers: Vec<u16>,
    pub steps: u32,
    pub idle: u32,
    pub moves: Vec<u16>,
    pub ask: Option<Prompt>,
    /// Sự kiện của các bước đã xong kể từ câu trả lời gần nhất.
    pub news: Vec<Event>,
}
impl Duel {
    /// Bắt đầu từ một trạng thái bất kỳ.
    pub fn at(s: State) -> Self {
        let mut d = Self {
            base: s.clone(),
            live: s,
            answers: vec![],
            steps: 0,
            idle: 0,
            moves: vec![],
            ask: None,
            news: vec![],
        };
        d.run();
        d
    }
    pub fn play(&mut self, index: usize) -> Result<(), Refused> {
        let ask = self.ask.as_ref().ok_or(Refused::Over)?;
        if index >= ask.opts.len() {
            return Err(Refused::Index);
        }
        self.moves.push(index as u16);
        self.answers.push(index as u16);
        self.idle = 0;
        self.news.clear();
        self.run();
        Ok(())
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
                Err(Halt::Ask(p)) => {
                    self.ask = Some(p);
                    return;
                }
                Ok(()) | Err(Halt::Over) => {
                    self.answers.clear();
                    self.live.answers.clear();
                    self.live.at = 0;
                    self.news.append(&mut self.live.log);
                    self.base.clone_from(&self.live);
                    self.steps += 1;
                    self.idle += 1;
                }
            }
        }
    }
}
