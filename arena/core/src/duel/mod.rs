//! Lõi luật mới, theo `docs/rust/LUAT-LOI-MOI.md`. Mã luật như TRG-6 nằm ở `docs/rust/LUAT-DAC-TA.md`.
//! Chưa nối vào game: lõi cũ còn chạy cho tới bước 30 của bản thiết kế.
mod battle;
mod bot;
mod chain;
mod check;
mod data;
mod face;
mod lesson;
mod ops;
mod pool;
mod run;
mod state;
mod stats;
mod summon;
#[cfg(test)]
mod tests;
mod text;
mod turn;
mod view;
pub use bot::choose;
pub use check::*;
pub use data::*;
pub use face::{printed, Printed};
pub use lesson::*;
pub use pool::*;
pub use run::*;
pub use state::*;
pub use stats::Stats;
pub use text::card_text;
pub use view::*;
