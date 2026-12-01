# Đóng góp cho Meme Duel

🇻🇳 Tiếng Việt · 🇬🇧 [English](CONTRIBUTING.en.md)

> **Kho bài đang tạm đóng băng** (khoảng 1.340 lá) để cân bằng và đánh bóng. Ý tưởng lá hay hệ mới vẫn có thể mở issue để xét khi mở lại.

Cảm ơn bạn ghé qua! Mọi kiểu đóng góp đều quý: meme mới, lá bài, hệ mới, chỉnh cân bằng, sửa luật, giao diện, hoạt ảnh, dịch, báo lỗi.

## Bắt đầu nhanh

1. Fork repo, tạo nhánh mới: `git checkout -b ten-viec-cua-ban`.
2. `npm install`, sau đó `npm test` để chắc mọi thứ đang xanh.
3. Sửa, commit, push lên fork của bạn, rồi mở Pull Request vào `main`.

Việc lớn như hệ mới, đổi luật hay đổi giao diện lớn thì nên mở issue bàn trước, để khỏi làm trùng hoặc phải làm lại.

## Thêm lá bài / hệ mới

1. **Kiểm tra trùng trước:** tra [`docs/cards/meme-registry.md`](docs/cards/meme-registry.md). Meme đã có rồi thì đừng làm lá mới cho meme đó, hãy đề xuất sửa lá cũ.
2. **Viết lá theo đúng bảng** như trong [`docs/card-list-v1.md`](docs/card-list-v1.md): Tên | Loại | Chỉ số | Hiệu ứng | Meme gốc. Lá mới đặt trong một file `docs/cards/expansion-XX.md` mới, hoặc thêm vào file mở rộng hiện có.
3. **Hiệu ứng phải viết được bằng định dạng dữ liệu**, xem mục 7 của [spec](docs/superpowers/specs/2026-12-01-meme-duel-design.md): trigger / action / condition / static. Nếu cần action mới thì ghi rõ trong PR.
4. **Chỉ số theo ngân sách:** quái không hiệu ứng có ATK+DEF ≈ 450 × sao. Lá có hiệu ứng thì giảm chỉ số tương ứng, xem [`docs/balance/`](docs/balance/).
5. **Cập nhật `meme-registry.md`** cho meme bạn vừa dùng.
6. **Kèm ảnh luôn:** mỗi lá mới cần 1–3 ảnh ứng viên của đúng meme đó, đặt ở `public/cards/_candidates/<id-lá>-<n>.webp` (WebP, rộng 840px, ≤250KB), kèm link nguồn trong `manifest-<tên-file>.json` cùng thư mục. Ảnh được duyệt trên trang `images-review.html` rồi mới gắn chính thức.

Hệ mới nên có khoảng 20 lá Main Deck và 5 lá Extra Deck, có lối chơi riêng, gắn với một kiểu triệu hồi chính, và có ít nhất 2 lá nối với hệ khác.

## Quy tắc nội dung

Vui là chính, nhưng:

- **Không** làm lá mà câu đùa dựa trên chủng tộc, sắc tộc hoặc chế độ nô lệ.
- **Không** nhắm vào cá nhân bình thường (người không nổi tiếng). Meme về người nổi tiếng thì đùa vào câu nói hay khoảnh khắc đã thành meme, không bịa chuyện xấu về họ.
- Meme về người có án tích: được dùng câu nói hoặc hình ảnh đã thành meme, nhưng **không** lấy tội danh hay nạn nhân làm trò cười, và **không** cổ vũ hành vi phạm tội.
- Ảnh meme đặt ở `public/cards/<id-lá>.webp` (WebP, rộng 840px, ≤250KB), và **phải ghi nguồn** trong `public/cards/CREDITS.md`. Dự án phi lợi nhuận, dùng ảnh ở mức meme chế; nếu chủ sở hữu yêu cầu gỡ ảnh nào thì sẽ gỡ ngay. Không đưa ảnh khiêu dâm, ảnh máu me thật, hay ảnh của người bình thường không nổi tiếng.

PR vi phạm các quy tắc trên sẽ được nhờ sửa, hoặc bị đóng.

## Code

- TypeScript strict, không dùng framework UI.
- `src/engine/` là luật thuần: không DOM, không mạng, tất định theo seed (không gọi `Math.random`).
- Sửa luật thì kèm test trong `tests/engine/` mô tả đúng tình huống theo luật Yu-Gi-Oh gốc.
- Trước khi mở PR, chạy `npm test && npm run typecheck`.

## Báo lỗi

Mở issue bằng mẫu **"Báo lỗi"**, ghi: bạn làm gì, kết quả mong đợi, kết quả thực tế. Kèm ảnh chụp hoặc chuỗi thao tác nếu có.
