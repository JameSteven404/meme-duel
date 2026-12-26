//! Ranh giới danh mục. Các chi tiết này không tham gia chạy hoặc phân xử một nước bài.
use super::{Row, Rules};
use crate::Catalog;

/// Mã bền dành cho hồ sơ và mã ngắn của lõi cùng trỏ đến một lá. Chặn cả hai nếu đang chờ duyệt.
pub(super) fn rows<'r>(
    book: &Catalog,
    rules: &'r Rules,
    ids: &[String],
) -> Result<Vec<&'r Row>, String> {
    ids.iter()
        .map(|id| {
            let stable = book.id(id);
            let card = stable.or_else(|| book.code(id)).map(|i| &book.cards[i]);
            if let Some(c) = card.filter(|c| c.held) {
                return Err(format!(
                    "{} đang chờ xác nhận meme. Hãy đổi lá này.",
                    c.code
                ));
            }
            let code = card.map_or(id, |c| &c.code);
            match rules.find(code) {
                Some(p) => Ok(&rules.rows[p as usize]),
                None => Err(match stable {
                    Some(i) => format!("\"{}\" chưa dùng được ở luật mới.", book.cards[i].name),
                    None => "Bộ bài có lá không tồn tại.".into(),
                }),
            }
        })
        .collect()
}

/// SET-3. Danh mục chỉ hạ được trần đã kiểm theo tên ở SET-2.
pub(super) fn limits(book: &Catalog, main: &[&Row], extra: &[&Row]) -> Result<(), String> {
    let all = || main.iter().chain(extra);
    for r in all() {
        let limit = book.code(&r.code).map_or(3, |i| book.cards[i].limit);
        if limit < 3 && all().filter(|x| x.name == r.name).nth(limit).is_some() {
            return Err(format!("\"{}\" chỉ dùng tối đa {limit} bản.", r.name));
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use crate::duel::pool;
    use crate::{catalog, Deck};

    #[test]
    fn stable_ids_and_codes_open_the_same_presets() {
        let game = pool();
        let book = catalog();
        assert_eq!(book.ready.len(), game.decks.len());
        for (ready, stable) in game.decks.iter().zip(&book.ready) {
            let from_id = game.deck(stable).unwrap();
            assert_eq!(from_id, game.deck(ready).unwrap(), "{}", ready.id);
        }
    }

    #[test]
    fn a_code_does_not_bypass_the_catalogue() {
        let game = pool();
        let book = catalog();
        let mut d: Deck = game.decks[0].clone();
        for held in book.cards.iter().filter(|c| c.held && !c.extra) {
            for id in [&held.id, &held.code] {
                d.main[0].clone_from(id);
                assert!(game.deck(&d).unwrap_err().contains("chờ xác nhận"));
            }
        }
        let piece = &book.cards[book.code("X1").unwrap()];
        d.main[0].clone_from(&piece.id);
        d.main[1].clone_from(&piece.code);
        assert!(game.deck(&d).unwrap_err().contains("tối đa 1 bản"));
    }
}
