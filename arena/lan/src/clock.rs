//! Đồng hồ của ván (WIN-13). Chỉ máy chủ phòng giữ, không nhận số giây từ máy khách.
use std::time::{Duration, Instant};

/// Giờ lúc bắt đầu, cũng là trần.
pub(crate) const BANK: Duration = Duration::from_secs(300);
const OWN: Duration = Duration::from_secs(60);
const OTHER: Duration = Duration::from_secs(30);
/// Phim không ăn vào giờ: chờ ngần này cho mỗi sự kiện, không quá `FILM`.
const SCENE: Duration = Duration::from_secs(2);
pub(crate) const FILM: Duration = Duration::from_secs(30);

pub(crate) struct Clock {
    left: [Duration; 2],
    turn: u32,
    /// Ghế đang phải trả lời, và lúc giờ của ghế đó bắt đầu trừ.
    run: Option<(usize, Instant)>,
}
impl Clock {
    pub(crate) fn new() -> Self {
        Self {
            left: [BANK; 2],
            turn: 1,
            run: None,
        }
    }
    pub(crate) fn left(&self, now: Instant) -> [Duration; 2] {
        let mut left = self.left;
        if let Some((seat, from)) = self.run {
            left[seat] = left[seat].saturating_sub(now.saturating_duration_since(from));
        }
        left
    }
    /// Còn chờ phim bao lâu nữa.
    pub(crate) fn grace(&self, now: Instant) -> Duration {
        self.run
            .map_or(Duration::ZERO, |(_, from)| from.duration_since(now))
    }
    pub(crate) fn stop(&mut self, now: Instant) {
        self.left = self.left(now);
        self.run = None;
    }
    /// Hỏi ghế này. Gói mới có `scenes` sự kiện cần chiếu.
    pub(crate) fn ask(&mut self, seat: usize, scenes: usize, now: Instant) {
        self.run = Some((seat, now + (SCENE * scenes.min(99) as u32).min(FILM)));
    }
    /// Ghế này đã chiếu xong.
    pub(crate) fn seen(&mut self, seat: usize, now: Instant) {
        if let Some((s, from)) = &mut self.run {
            if *s == seat {
                *from = now.min(*from);
            }
        }
    }
    /// Đã sang lượt `turn` của ghế `active`. Có thể qua vài lượt một lúc.
    pub(crate) fn turn(&mut self, turn: u32, active: usize) {
        for t in self.turn + 1..=turn {
            let mine = active ^ ((turn - t) % 2) as usize;
            for (seat, left) in self.left.iter_mut().enumerate() {
                *left = BANK.min(*left + if seat == mine { OWN } else { OTHER });
            }
        }
        self.turn = self.turn.max(turn);
    }
    /// Ghế đang phải trả lời, và lúc ghế đó hết giờ.
    pub(crate) fn due(&self) -> Option<(usize, Instant)> {
        self.run.map(|(seat, from)| (seat, from + self.left[seat]))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    const fn s(n: u64) -> Duration {
        Duration::from_secs(n)
    }

    #[test]
    fn only_the_asked_seat_spends_time_and_films_are_free() {
        let (t, mut c) = (Instant::now(), Clock::new());
        c.ask(0, 3, t);
        assert_eq!((c.left(t + s(6)), c.grace(t + s(2))), ([BANK; 2], s(4)));
        assert_eq!(c.left(t + s(10)), [s(296), BANK]);
        // Chiếu xong sớm thì giờ chạy ngay. Báo muộn hay báo hộ ghế kia đều không đổi gì.
        c.seen(1, t);
        c.seen(0, t + s(1));
        c.seen(0, t + s(50));
        assert_eq!(c.left(t + s(11)), [s(290), BANK]);
        c.stop(t + s(11));
        assert_eq!(c.left(t + s(99)), [s(290), BANK]);
        assert_eq!(c.due(), None);
        // Không gửi "đã chiếu xong" cũng chỉ được chờ tới trần.
        c.ask(1, 500, t);
        assert_eq!(c.grace(t), FILM);
        assert_eq!(c.due(), Some((1, t + FILM + BANK)));
        assert_eq!(c.left(t + s(9999)), [s(290), s(0)]);
    }
    #[test]
    fn each_turn_gives_time_back_up_to_the_cap() {
        let mut c = Clock::new();
        c.left = [s(100), s(100)];
        c.turn(2, 1);
        assert_eq!(c.left, [s(130), s(160)]);
        c.turn(2, 1);
        assert_eq!(c.left, [s(130), s(160)], "mỗi lượt chỉ hồi một lần");
        c.turn(4, 1);
        assert_eq!(c.left, [s(220), s(250)]);
        c.turn(5, 0);
        assert_eq!(c.left, [s(280), s(280)]);
        c.turn(6, 1);
        assert_eq!(c.left, [BANK; 2]);
    }
}
