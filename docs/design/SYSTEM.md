# Hệ thiết kế Meme Duel v2

Chọn **Kho Lưu Truyền**. Nền hợp kim tối giữ vùng bài ổn định. Tín hiệu bạc hà dùng cho lượt, chọn và thao tác chính. Sắc ấm báo phần sân đối thủ. Các mảng nền rộng ít chi tiết để ảnh meme và chỉ số nổi rõ. Hướng này nối trực tiếp với Hố Ghim trong [lore](LORE.md) và giải quyết ưu tiên đọc bàn, tay bài và pha trong [audit](AUDIT.md).

| Hướng | Moodboard | Điểm phù hợp |
| --- | --- | --- |
| Kho Lưu Truyền | [HTML](../../design/v2/moodboards/archive.html) | Bàn đấu rõ hình học, font dễ quét và có thể đưa chất liệu phim vào sân mà vẫn giữ các vùng ổn định. |
| Xóm In Lại | [HTML](../../design/v2/moodboards/print.html) | Giấy và lớp in hợp trang thẻ, tạo dấu ấn riêng cho pack. Mảng màu ấm dày làm yếu độ tách giữa lớp bàn và thẻ nếu mang vào toàn sân. |
| Trạm Phát Lại | [HTML](../../design/v2/moodboards/broadcast.html) | Có bản sắc cho nhật ký hoặc xem lại. Vệt quét và nhiều sợi tín hiệu tạo nhiễu trong vùng chỉ số cần đọc liên tục. |

## Lưới và khoảng cách

- Cột biên dùng căn ngang chung qua vỏ trang tối đa 1.456 px. Lề co từ 16 đến 48 px. Dùng lưới 12 phần để phác cấu trúc và các cột CSS theo nội dung để triển khai.
- Trục duel đặt khu đọc bên trái, sân giữa và nhật ký bên phải. Khi hẹp, sân và tay bài lên trước, sau đó đến chi tiết và nhật ký. Các hàng sân giữ 5 ô, với vị trí Extra riêng theo luật. Khu tương tác giữ tối thiểu 44 × 44 px.
- Nhịp dùng 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 px. Thực thi bằng rem với gốc mặc định 16 px. Dùng khoảng 4–8 trong cụm, 16–24 khi đổi nhóm, 32–64 giữa phần lớn.

## Kiểu chữ

| Vai trò | Font | Cỡ mặc định |
| --- | --- | --- |
| Hiển thị và tiêu đề | Space Grotesk 700 | Trang 32–56 px, hero 52–116 px, heading phụ 24–36 px |
| Mô tả và hiệu ứng | Inter 400–600 | 16 px nội dung, 15 px chữ hiệu ứng với line-height 1,55 |
| Nhãn và trạng thái | Inter 600–800 | 14 px điều hướng, 12 px dữ liệu ngắn |
| Chỉ số và thời gian | Space Grotesk hoặc Inter, tabular nums | Chữ số canh cột, phù hợp cỡ vùng chứa |

Hai bộ chữ có bản tiếng Việt và giấy phép SIL OFL 1.1. Các tệp WOFF2 Latin, Latin mở rộng và tiếng Việt để máy đọc dấu đầy đủ và tải theo unicode-range. Bản sao giấy phép đi cùng các tệp font. [Inter trên Google Fonts](https://github.com/google/fonts/tree/main/ofl/inter), [Space Grotesk trên Google Fonts](https://github.com/google/fonts/tree/main/ofl/spacegrotesk), [SIL OFL FAQ](https://openfontlicense.org/ofl-faq/)

## Màu theo vai trò

Đo sRGB từ [tokens.css](../../design/v2/tokens.css) theo công thức WCAG. Viền trang trí dùng nét mờ. Thành phần cần nhận dạng có nhãn hoặc hình, đi cùng viền điều khiển đạt ngưỡng.

| Cặp màu | Vai trò | Tỉ lệ |
| --- | --- | --- |
| #EFF7F5 / #090E15 | Chữ trên nền trang | 17,78:1 |
| #EFF7F5 / #101822 | Chữ trên panel | 16,41:1 |
| #B2C5C9 / #16232F | Mô tả trên panel nổi | 8,91:1 |
| #91A8B2 / #16232F | Nhãn phụ trên panel nổi | 6,42:1 |
| #70F0CA / #101822 | Nhãn hành động | 12,76:1 |
| #061E18 / #70F0CA | Chữ trên nút chính | 12,44:1 |
| #FFA9A2 / #102027 | Phe đối thủ trên bàn | 9,10:1 |
| #FFCD8F / #16232F | Hiệu ứng, cảnh báo và độ hiếm | 10,93:1 |
| #CBB9FF / #16232F | Extra Deck và nhóm phụ | 9,06:1 |
| #77928F / #16232F | Viền điều khiển | 4,78:1 |
| #70F0CA / #102027 | Nét focus hoặc ô chọn trên bàn | 11,93:1 |

## Hình khối, chuyển động và hình ảnh

- Bo 8 px cho điều khiển, 12 px cho panel, 20 px cho bề mặt lớn. Dùng đường 1 px, viền focus 2 px cách 3 px. Dùng bóng 8/20 px cho thẻ và 24/56 px cho lớp nổi, nhằm giữ cảm giác sát mặt bàn.
- Phản hồi hover/focus 120 ms, mở lớp 200 ms, lộ lá 320 ms. Easing chung cubic-bezier(.2, .75, .3, 1). Với chế độ giảm chuyển động, thời lượng bằng 0. Tín hiệu có dạng và chữ để trạng thái vẫn rõ khi chuyển cảnh tắt.
- Biểu tượng nét đơn trong viewBox 24 × 24, kích thước 20 và 24 px, hit area dùng token 44 px. Dấu hiệu nhận diện hai khung mở lồng quanh điểm ghim. Biểu tượng mang nghĩa có nhãn đi kèm.
- Ảnh bài giữ tỉ lệ nguồn, cắt vào khung vuông khi phù hợp. Chỉ mở lớn các nguồn đủ 2× so với ô ảnh. Sân, biểu trưng và hình vỏ pack dùng vector tự vẽ. Họa tiết dừng tại lớp nền để nền của chữ và điều khiển vẫn dễ đo.

## Kiểm nguyên mẫu trên Edge

Edge 158.0.4370.45 mở bản build Pages ở 1920 × 1080, 1440 × 900, 1280 × 800 và 390 × 844 CSS px, với DPR 2 ở màn hình cảm ứng 390. Đã xem lại ảnh chụp của 5 màn chính, 2 trạng thái mở và 3 moodboard. Cả 8 trang còn co được ở 320 CSS px.

| Màn hoặc trạng thái | Ảnh theo chiều rộng |
| --- | --- |
| Trang chủ | [1920](../../design/shots/v2/index-1920.webp) · [1440](../../design/shots/v2/index-1440.webp) · [1280](../../design/shots/v2/index-1280.webp) · [390](../../design/shots/v2/index-390.webp) |
| Sân Hố Ghim | [1920](../../design/shots/v2/duel-1920.webp) · [1440](../../design/shots/v2/duel-1440.webp) · [1280](../../design/shots/v2/duel-1280.webp) · [390](../../design/shots/v2/duel-390.webp) |
| Chọn mục tiêu | [1920](../../design/shots/v2/duel-target-1920.webp) · [1440](../../design/shots/v2/duel-target-1440.webp) · [1280](../../design/shots/v2/duel-target-1280.webp) · [390](../../design/shots/v2/duel-target-390.webp) |
| Chi tiết lá | [1920](../../design/shots/v2/card-1920.webp) · [1440](../../design/shots/v2/card-1440.webp) · [1280](../../design/shots/v2/card-1280.webp) · [390](../../design/shots/v2/card-390.webp) |
| Xây bộ | [1920](../../design/shots/v2/deck-1920.webp) · [1440](../../design/shots/v2/deck-1440.webp) · [1280](../../design/shots/v2/deck-1280.webp) · [390](../../design/shots/v2/deck-390.webp) |
| Mở pack | [1920](../../design/shots/v2/pack-1920.webp) · [1440](../../design/shots/v2/pack-1440.webp) · [1280](../../design/shots/v2/pack-1280.webp) · [390](../../design/shots/v2/pack-390.webp) |
| Kết quả pack | [1920](../../design/shots/v2/pack-opened-1920.webp) · [1440](../../design/shots/v2/pack-opened-1440.webp) · [1280](../../design/shots/v2/pack-opened-1280.webp) · [390](../../design/shots/v2/pack-opened-390.webp) |

- Ở 390, cả 5 lá trên tay nằm cùng hàng từ y=646,3 đến 694,3. Ảnh lá trong từng hàng xây bộ canh nhau đến pixel đo ở cả bốn viewport.
- Đã chọn ô Phép/Bẫy và đóng bằng Esc, lọc ra ba tên Phép rồi đặt lại 14 tên, mở pack tám lá, đọc tỉ lệ và đóng pack ở cả bốn viewport. Ở 390, nút Đóng vẫn thấy sau khi cuộn đến cuối pack. Đã kiểm Tab tới liên kết bỏ qua điều hướng và tiêu đề trong cây trợ năng.
- Trong 40 trạng thái chụp có 0 tràn ngang toàn trang, 0 lỗi tải và 0 ngoại lệ JavaScript được ghi nhận. Ảnh lá nhỏ nhất theo tỷ lệ nguồn / kích thước vẽ trong mẫu đo đạt 2,14×. Ảnh chi tiết lớn là 840 × 840 cho ô 348 × 348 CSS px ở 1920, DPR 2. Chế độ giảm chuyển động đưa thời lượng chuyển cảnh về 0.
- Năm màn dùng dữ liệu mẫu. Mốc 60 fps cho trận thật cần đo sau khi nối engine và bot.
