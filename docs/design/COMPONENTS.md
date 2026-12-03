# Thành phần và kiểm tra chi tiết v3

Task 20 trên năm trang v3 của Meme Duel. Bản trước là `d8b8b8c`. Số đo lấy từ hộp hiển thị trong Edge 158.0.4370.45 trên bản Pages cục bộ. Các tọa độ tính bằng CSS px kể từ mép khung nhìn. Ảnh chụp ở DPR 1, có lượt bổ sung DPR 2 theo chiều ngang. [Số đo và kết quả từng lượt](../../design/shots/v3/detail/measurements.json)

## Bàn đấu và lượt đầu

- **Phe và vị trí.** Nửa trên của đối thủ có nền tím nhạt, nửa dưới của bạn có nền bạc hà. Vạch giữa dày 2 px, có chữ **Đối thủ** và **Bạn** kèm mũi tên. Đọc LP theo hai tên vai ở mọi cỡ màn. Hai ô Extra Monster vẫn ở giữa sân. [Bàn trước](../../design/shots/v3/detail/before-duel-390-board.webp) · [Bàn sau](../../design/shots/v3/detail/after-duel-390-board.webp)
- **Các chồng bài.** Bộ bài, Extra, Mộ và Loại bỏ dùng cùng hình chữ nhật, viền 1 px, góc 4 px, tên 12/16 px và số lượng 14/20 px. Tên và số đứng thành hai dòng. Số 0 hiện ngay trong ô trống. Ở khung hẹp, các chồng nằm trong một dải riêng để giữ đủ năm cột cho Quái và Phép/Bẫy. [Trước ở 1440](../../design/shots/v3/detail/before-duel-1440.webp) · [Sau ở 1440](../../design/shots/v3/detail/after-duel-1440.webp)
- **Đọc lá.** Dải chỉ số ATK, DEF hoặc Link áp dưới mặt lá và đi cùng lá khi đổi thế. Chữ 12/16 px và có tiền tố. `Enter`, `Space` và chạm mở hộp chi tiết ở mọi cỡ. Trên desktop, trỏ hoặc focus cũng cập nhật bảng đọc bên trái. Tên lá trong bảng đọc là 20/28 px và hiệu ứng là 16/24 px. [Hộp đọc trước](../../design/shots/v3/detail/before-duel-390-card.webp) · [Hộp đọc sau](../../design/shots/v3/detail/after-duel-390-card.webp)
- **Pha và thao tác tiếp theo.** Dải pha dùng **Rút**, **Chờ**, **Chính 1**, **Chiến đấu**, **Chính 2** và **Kết thúc**. Gạch chân và `aria-current="step"` xác định pha. Trận mở ở **Pha Chính 1**, với **Triệu hồi Cheems**. Đổi sang Chiến đấu để dùng **Chọn mục tiêu tấn công**. Tình huống kết thúc lượt đổi nhãn sang **Về lượt của bạn** khi đang ở lượt đối thủ. [Dọc trước](../../design/shots/v3/detail/before-duel-390.webp) · [Dọc sau](../../design/shots/v3/detail/after-duel-390.webp) · [Ngang trước](../../design/shots/v3/detail/before-duel-844.webp) · [Ngang sau](../../design/shots/v3/detail/after-duel-844.webp)
- **Tay bài và nhật ký.** Xoay mặt lá để tay bài xòe. Các nút giữ hộp chữ nhật và rãnh 8 px. Bảng LP và tay bài có rãnh 16 px khi cùng hàng. Nhật ký cho xem tám hành động gần nhất, mới nhất ở trên. [Trước với tay bài](../../design/shots/v3/detail/before-duel-1440.webp) · [Sau khi đi hết lượt bằng bàn phím](../../design/shots/v3/detail/after-keyboard-duel-log-390.webp)
- **Minh họa.** Bảng minh họa nằm dưới bàn và ghi mỗi cảnh bắt đầu lại từ bàn mẫu. Nút Thử hiệu ứng mở 27 cảnh đã có. Hành động của trận mẫu nằm cùng pha, ở trên hoặc cạnh sân. [Menu trước](../../design/shots/v3/detail/before-duel-390-demos.webp) · [Menu sau](../../design/shots/v3/detail/after-duel-390-demos.webp)

## Thư viện trạng thái

| Thành phần | Thường, trỏ, nhấn và focus | Trạng thái phát sinh |
| --- | --- | --- |
| Logo, tab và lối tắt | Điều hướng tối thiểu 44 px. Trang hiện tại gạch chân và có `aria-current="page"`. Màu trỏ, nhấn, vòng focus dùng token chung. | Nhãn **Thiết kế** dẫn tới **Thiết kế Hố Ghim**. Liên kết bỏ qua điều hướng đưa focus tới nội dung chính. |
| Nút chính và nút phụ | Tối thiểu 44 × 44 px, bo 8 px, chữ 14/20 px. Vòng focus 2 px cách mép 4 px. Hai nút trong cùng nhóm cách 8 px. | Nút vô hiệu dùng trạng thái và chữ phù hợp ngữ cảnh. Nút mở pack đang chạy hiện **Đang mở pack…**. Nút âm thanh hiện **Bật**, **Tắt** hoặc **Không khả dụng**. |
| Pha, lượt, nút hành động | Pha hiện tại gạch chân. Triệu hồi và chọn mục tiêu bám pha. Nhấn Space hoặc Enter thực hiện cùng thao tác với chuột. | Khi cảnh chạy, thao tác ván đang khóa và có thể bỏ qua bằng Esc. Khi hành động được dùng xong, nút chuyển vô hiệu. Trạng thái lỗi đưa sân về bàn mẫu và thông báo lý do. |
| HUD LP và phù hiệu | Hai bảng có tên vai, tên hội, LP dạng số đều hàng 24/32 px, thanh tỷ lệ và phù hiệu khác hình. Nửa sân có chữ và mũi tên riêng. | LP thay đổi theo cảnh. Thắng hoặc thua có chữ và LP còn lại. Bảng LP và chồng bài là thông tin tĩnh trong thứ tự Tab. |
| Ô Quái, Phép/Bẫy, ô Sân và Extra Monster | Nút mang tên lá, chỉ số và thế nếu có. Khung sáng khi trỏ hoặc focus. Dấu ✓ thể hiện lá được chọn. | Ô chờ có hình thoi. Ô triệu hồi mẫu có viền đứt. Lá úp có tên trợ năng **Lá úp**, thế thủ xoay ngang, và mắt chuỗi hiện số. |
| Chồng bài và tay bài | Chồng có tên và số. Tay bài trỏ hoặc focus thì nhấc mặt lá. Hộp nhấn vẫn cố định. | Số 0 có nghĩa chồng trống. Rút, triệu hồi và bỏ bài cập nhật số hoặc vị trí. Ảnh nguồn lỗi dùng chữ **Ảnh không tải được** trên bản khung. |
| Hộp chi tiết, chuỗi, chọn mục tiêu, thử hiệu ứng | Hộp thoại gốc có tên, nút Đóng/Hủy và vòng focus. Tab đi trong hộp đang mở. Esc trả focus về nút đã mở. | Chọn mục tiêu hiện đúng lá của tình huống. Giải chuỗi xong vô hiệu nút chuỗi. Menu 27 cảnh chia theo loại sự kiện. |
| Trạng thái trực tiếp và nhật ký | Một vùng `role="status"` đọc kết quả. Nhật ký mở và đóng bằng điều khiển gốc. | Trước hành động đầu, nhật ký hiện **Chưa có hành động**. Kết quả, lỗi, trạng thái chờ và lời nhắc pha đều có chữ. |
| Kho bài, thẻ, bộ lọc | Tên lá riêng, nút đọc có tên bằng chữ nhìn thấy, nút thêm và bớt cao 44 px. Ô nhập và ô chọn dùng chữ 16 px. | Tìm không dấu, lọc theo loại, có số kết quả. Khi rỗng, nút **Xóa bộ lọc** đưa focus về ô tìm. Khi đủ ba bản có nhãn **Đủ 3 bản**. Thẻ có số bản trong bộ ngay cạnh ảnh. |
| Bộ của bạn | Main Deck và Extra Deck hiển thị riêng tên, số lá và mức tối đa. Có nút đến phần này trên điện thoại. | Bộ trống có thông báo. Bớt lá giữ focus ở thao tác tương đương. Nút về bộ mẫu chuyển vô hiệu khi số lượng đã khớp mẫu. |
| Pack niêm phong và kết quả | Hành động chính có chữ rõ và cùng hệ nút. Kết quả gồm năm nút lá. Mở xong đưa focus đến tiêu đề kết quả. | Tải có chữ và chặn kích hoạt lại. Có thể mở pack khác sau khi xong. Khi lỗi, nút cho thử lại và giữ kết quả trước nếu đã có. |
| Trang Thiết kế | Các mẫu bazan, đồng/ngọc và khung lá dùng hình cũ của Hố Ghim. Nguồn tham chiếu và giấy phép Inter là liên kết rõ tên. | Bảng tĩnh. Chú giải, chữ và hình mẫu đi theo thứ tự đọc khi màn thu hẹp. |

V3 dùng bộ lọc và các hành động trên dữ liệu mẫu cục bộ. Bộ chọn bot, menu hành động theo luật, danh sách mọi mục tiêu hợp lệ và luồng xác nhận đấu thật thuộc quyết định tích hợp với engine. [Trạng thái trống kho](../../design/shots/v3/detail/after-deck-390-empty.webp) · [Đang mở pack](../../design/shots/v3/detail/after-pack-opening-390.webp) · [Ảnh lỗi trong lượt thử](../../design/shots/v3/detail/after-art-error-390.webp)

## Số đo trước và sau

| Chi tiết | Trước | Sau |
| --- | ---: | ---: |
| Mép dưới nút Kết thúc lượt ở 390 × 844 | y = 821,56 px | y = 232 px |
| Vùng Chính 1 ở 390 × 844 | 31 × 31 px | 48,66 × 50 px |
| Vùng Chính 1 ở 844 × 390 | 50,67 × 27 px | 82 × 44 px |
| Nút Kết thúc lượt ở 844 × 390 | Cao 30 px, mép dưới y = 183,13 px | Cao 44 px, mép dưới y = 188 px |
| Lá ở Quái 3 của bạn ở 390 × 844 | 31,46 × 41,64 px | 44 × 64,13 px |
| Vùng art của lá đó ở 390 × 844 | 23,87 × 21,78 px | 33,66 × 33,66 px |
| Lá ở Quái 3 của bạn ở 1440 × 900 | 69,90 × 87,84 px | 74,69 × 89,19 px |
| Nhãn chồng bài đầu ở 390 × 844 | 7,84 px | 12 px |
| Thêm/Bớt ở 390 × 844 | Cao 42 px, chữ 11,52 px | Cao 44 px, chữ 14 px |
| Hai ô lọc ở 390 × 844 | Rộng 221,11 và 106,14 px, chữ 14,08 px | Rộng đều 158 px, chữ 16 px |
| Mép trên Kho bài ở 390 × 844, theo ô tìm | y = 1160,94 px | y = 411 px |
| Khung nội dung Xây bộ ở 1440 × 900 | x = 60,47 px, rộng 1319,06 px | x = 48 px, rộng 1344 px |
| Bo của nút mở lại pack ở 390 × 844 | 2 px | 8 px |
| Mép dưới nút Mở pack mẫu ở 844 × 390 | y = 357,78 px | y = 378,61 px |
| Khung đầu trang Thiết kế ở 390 × 844 | Rộng 357,25 px, cao 439,92 px | Rộng 358 px, cao 379,39 px |

Tâm và điểm chạm trên sân được tính theo vùng thật. Trên màn rộng, mặt lá nghiêng 35° theo chiều sâu còn hộp nhấn giữ hình chữ nhật. Điện thoại hiển thị mặt lá theo tỷ lệ 59:86. Khi thấp hoặc hẹp, người chơi cuộn tới cuối bàn để xem toàn bộ tay bài. Sáu nút pha ở khung ngang 844 × 390 kết thúc tại y = 346 px. [Ngang DPR 2](../../design/shots/v3/detail/after-dpr2-duel-844.webp)

Hình minh họa Xây bộ dùng hai lá rộng danh nghĩa 32 px trong ô 64 px. Mép phải hình sau khi xoay còn cách chữ 8,91 px ở cả sáu chiều rộng. Hai tiêu đề lối tắt có cùng độ thụt 93 px so với cạnh khung. [Trang chủ sau ở 390](../../design/shots/v3/detail/after-index-390.webp) · [Trang chủ sau ở 1440](../../design/shots/v3/detail/after-index-1440.webp)

## Ảnh đã đối chiếu

| Khung CSS px | Trang chủ | Sân đấu | Xây bộ | Mở pack | Thiết kế |
| --- | --- | --- | --- | --- | --- |
| 1920 × 1080 | [Trước](../../design/shots/v3/detail/before-index-1920.webp) · [Sau](../../design/shots/v3/detail/after-index-1920.webp) | [Trước](../../design/shots/v3/detail/before-duel-1920.webp) · [Sau](../../design/shots/v3/detail/after-duel-1920.webp) | [Trước](../../design/shots/v3/detail/before-deck-1920.webp) · [Sau](../../design/shots/v3/detail/after-deck-1920.webp) | [Trước](../../design/shots/v3/detail/before-pack-1920.webp) · [Sau](../../design/shots/v3/detail/after-pack-1920.webp) | [Trước](../../design/shots/v3/detail/before-moodboard-1920.webp) · [Sau](../../design/shots/v3/detail/after-moodboard-1920.webp) |
| 1440 × 900 | [Trước](../../design/shots/v3/detail/before-index-1440.webp) · [Sau](../../design/shots/v3/detail/after-index-1440.webp) | [Trước](../../design/shots/v3/detail/before-duel-1440.webp) · [Sau](../../design/shots/v3/detail/after-duel-1440.webp) | [Trước](../../design/shots/v3/detail/before-deck-1440.webp) · [Sau](../../design/shots/v3/detail/after-deck-1440.webp) | [Trước](../../design/shots/v3/detail/before-pack-1440.webp) · [Sau](../../design/shots/v3/detail/after-pack-1440.webp) | [Trước](../../design/shots/v3/detail/before-moodboard-1440.webp) · [Sau](../../design/shots/v3/detail/after-moodboard-1440.webp) |
| 1280 × 800 | [Trước](../../design/shots/v3/detail/before-index-1280.webp) · [Sau](../../design/shots/v3/detail/after-index-1280.webp) | [Trước](../../design/shots/v3/detail/before-duel-1280.webp) · [Sau](../../design/shots/v3/detail/after-duel-1280.webp) | [Trước](../../design/shots/v3/detail/before-deck-1280.webp) · [Sau](../../design/shots/v3/detail/after-deck-1280.webp) | [Trước](../../design/shots/v3/detail/before-pack-1280.webp) · [Sau](../../design/shots/v3/detail/after-pack-1280.webp) | [Trước](../../design/shots/v3/detail/before-moodboard-1280.webp) · [Sau](../../design/shots/v3/detail/after-moodboard-1280.webp) |
| 768 × 1024 | [Trước](../../design/shots/v3/detail/before-index-768.webp) · [Sau](../../design/shots/v3/detail/after-index-768.webp) | [Trước](../../design/shots/v3/detail/before-duel-768.webp) · [Sau](../../design/shots/v3/detail/after-duel-768.webp) | [Trước](../../design/shots/v3/detail/before-deck-768.webp) · [Sau](../../design/shots/v3/detail/after-deck-768.webp) | [Trước](../../design/shots/v3/detail/before-pack-768.webp) · [Sau](../../design/shots/v3/detail/after-pack-768.webp) | [Trước](../../design/shots/v3/detail/before-moodboard-768.webp) · [Sau](../../design/shots/v3/detail/after-moodboard-768.webp) |
| 390 × 844 dọc | [Trước](../../design/shots/v3/detail/before-index-390.webp) · [Sau](../../design/shots/v3/detail/after-index-390.webp) | [Trước](../../design/shots/v3/detail/before-duel-390.webp) · [Sau](../../design/shots/v3/detail/after-duel-390.webp) | [Trước](../../design/shots/v3/detail/before-deck-390.webp) · [Sau](../../design/shots/v3/detail/after-deck-390.webp) | [Trước](../../design/shots/v3/detail/before-pack-390.webp) · [Sau](../../design/shots/v3/detail/after-pack-390.webp) | [Trước](../../design/shots/v3/detail/before-moodboard-390.webp) · [Sau](../../design/shots/v3/detail/after-moodboard-390.webp) |
| 844 × 390 ngang | [Trước](../../design/shots/v3/detail/before-index-844.webp) · [Sau](../../design/shots/v3/detail/after-index-844.webp) | [Trước](../../design/shots/v3/detail/before-duel-844.webp) · [Sau](../../design/shots/v3/detail/after-duel-844.webp) | [Trước](../../design/shots/v3/detail/before-deck-844.webp) · [Sau](../../design/shots/v3/detail/after-deck-844.webp) | [Trước](../../design/shots/v3/detail/before-pack-844.webp) · [Sau](../../design/shots/v3/detail/after-pack-844.webp) | [Trước](../../design/shots/v3/detail/before-moodboard-844.webp) · [Sau](../../design/shots/v3/detail/after-moodboard-844.webp) |

| Trạng thái | Trước | Sau |
| --- | --- | --- |
| Chuỗi hiệu ứng | [390](../../design/shots/v3/detail/before-duel-390-chain.webp) · [1440](../../design/shots/v3/detail/before-duel-1440-chain.webp) | [390](../../design/shots/v3/detail/after-duel-390-chain.webp) · [1440](../../design/shots/v3/detail/after-duel-1440-chain.webp) |
| Chi tiết lá trong kho | [390](../../design/shots/v3/detail/before-deck-390-card.webp) · [1440](../../design/shots/v3/detail/before-deck-1440-card.webp) | [390](../../design/shots/v3/detail/after-deck-390-card.webp) · [1440](../../design/shots/v3/detail/after-deck-1440-card.webp) |
| Kho rỗng sau khi lọc | [390](../../design/shots/v3/detail/before-deck-390-empty.webp) | [390](../../design/shots/v3/detail/after-deck-390-empty.webp) |
| Đã mở pack | [390](../../design/shots/v3/detail/before-pack-390-opened.webp) · [1440](../../design/shots/v3/detail/before-pack-1440-opened.webp) | [390](../../design/shots/v3/detail/after-pack-390-opened.webp) · [1440](../../design/shots/v3/detail/after-pack-1440-opened.webp) |
| Chọn mục tiêu | [Điều khiển cũ ở 390](../../design/shots/v3/detail/before-duel-390.webp) | [390](../../design/shots/v3/detail/after-duel-390-target.webp) · [1440](../../design/shots/v3/detail/after-duel-1440-target.webp) |

## Khả năng tiếp cận và kiểm thử

- Đã đi từ lối tắt đến trận mẫu chỉ bằng Tab, Enter, Space và Esc ở cả sáu kích thước, DPR 2. Chuỗi thao tác gồm triệu hồi Cheems một lần, chọn pha Chiến đấu, hủy rồi chọn lại mục tiêu, trừ đúng 500 LP, giải chuỗi 2 → 1 và chuyển lượt. Tất cả hộp thoại của chuỗi kiểm có tên đọc được và đã kiểm vị trí focus khi đóng. [Lượt bàn phím](../../design/shots/v3/detail/after-keyboard-duel-log-390.webp)
- Đã thử tìm `vo tri`, xóa kết quả trống, lọc Extra Deck, đọc lá, thêm tới ba bản và bớt một bản. Pack cập nhật đủ năm lá và đưa focus tới kết quả. Đã mở 27 cảnh với giảm chuyển động và dùng Esc để kết thúc một cảnh đang chạy. Đã chặn yêu cầu ảnh Cheems cục bộ để kiểm trạng thái ảnh lỗi. [Số đo tương tác](../../design/shots/v3/detail/measurements.json)
- Các cặp chữ chính dùng token của [quy chuẩn](STANDARDS.md). Chữ chính trên mặt nổi đạt 14,67:1, nhãn phụ trên mặt nổi đạt 8,91:1, chữ nút chính đạt 12,44:1. Chữ số nhỏ trên mẫu khung của trang Thiết kế dùng cặp chữ trên nền sân đạt 15,34:1. Dấu ✓, gạch chân, nhãn pha, nhãn thế, số chuỗi và tên hai phe cung cấp dấu hiệu ngoài màu.
- Cả năm trang vừa chiều rộng 320 px và ở cỡ chữ 200% trên khung 390 px. Đã dùng Page Down để đọc hết hiệu ứng dài trong hộp thoại khi chữ tăng 200%, với nút Đóng giữ ở đầu hộp. Đã kiểm bàn đấu với bảng màu tương phản của hệ thống. [320 px](../../design/shots/v3/detail/after-duel-320.webp) · [Đọc ở 200%](../../design/shots/v3/detail/after-duel-text200-read.webp) · [Tương phản hệ thống](../../design/shots/v3/detail/after-duel-forced-colors.webp)
- `npm run design-qa` kiểm năm trang × năm khung × DPR 1 và 2. Phát hiện mức cao giảm từ **472 xuống 0**. Kiểm mẫu đối chứng đạt. Ảnh chuẩn cho lượt chốt được cập nhật trong bản sao cô lập. Còn một phát hiện mức vừa ở Xây bộ 1440 px DPR 1 trong lượt có chạy Edge và Vitest cùng lúc. Thời gian tải là 3.453,8 ms so với ngưỡng 3.000 ms. Lượt trước của cùng cấu hình đạt dưới ngưỡng. [Kết quả QA](../../design/shots/v3/detail/measurements.json)
- `npm test` đạt **897**, bỏ qua **2**. `npm run typecheck`, kiểm TypeScript strict trực tiếp cho các module v3 và `npx vite build --config vite.pages.config.ts` đều đạt. Bản sao kiểm thử có kiểu Node cục bộ để biên dịch các bài kiểm thiết kế đã có trong repo.

## Cần chốt trước khi đưa vào chế độ chơi

1. Chốt dải pha tên đầy đủ và thứ tự ưu tiên trên điện thoại. Bản này đặt thao tác lượt trên màn đầu và cho cuộn tới tay bài khi khung thấp.
2. Chốt tên các vùng, hướng phân biệt hai phe và cách đưa lệnh từ bảng pha sang menu do engine cung cấp, gồm chọn bot và chọn mục tiêu bất kỳ hợp lệ.
3. Dùng thử trực tiếp với một người chưa biết game để kiểm họ có tìm được phe của mình, pha đang chạy và thao tác tiếp theo ngay ở lần đầu hay không. Lượt kiểm đường vào và thao tác bàn phím đã hoàn tất trong Edge. Phiên quan sát độc lập với người mới còn chờ người thử.
