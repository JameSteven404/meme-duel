//! Lõi luật mới, theo `docs/rust/LUAT-LOI-MOI.md`. Mã luật như TRG-6 nằm ở `docs/rust/LUAT-DAC-TA.md`.
//! Chưa nối vào game: lõi cũ còn chạy cho tới bước 30 của bản thiết kế.
mod check;
mod data;
#[cfg(test)]
mod tests;
mod text;
pub use check::*;
pub use data::*;
pub use text::card_text;
