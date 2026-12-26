//! Meme Duel • Rules and replay engine shared between the Rust client and Unity.
//! No system clock, network or renderer participates in deciding a duel.
mod catalog;
// Unity owns the native C-string ABI. The room worker exposes only bounded byte buffers.
#[cfg(not(target_arch = "wasm32"))]
mod bridge;
pub mod duel;
pub use catalog::*;
