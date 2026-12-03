# Task 22 · Đồng bộ giao diện Meme Duel

Quy chuẩn nguồn và giá trị dùng chung nằm trong [STANDARDS.md](../../../docs/design/STANDARDS.md) và [tokens.css](../../tokens/tokens.css). [components.css](../../tokens/components.css) dùng chung cho nút, trường nhập, điều hướng, vùng nội dung, panel, hộp thoại và focus. [runtime.ts](../../tokens/runtime.ts) đọc token cho Web Animations và quy đổi tọa độ lấy từ DOM.

## Bảng kiểm kê thành phần theo trang

Dấu **·** chỉ trang không cung cấp thành phần đó. Cột điều hướng ghi tab hoặc nhóm chuyển mục tại chỗ. Các trang nguyên mẫu vẫn giữ hình minh họa của từng hướng thiết kế.

| Trang | Nút | Trường | Panel | Điều hướng | Hộp thoại | Lá | LP |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `index.html` | Đường dẫn mẫu | · | Ô mục lục | Thanh chính | · | Mẫu cỡ và trạng thái | · |
| `home.html` | Tạo phòng, vào phòng, chơi với bot | Mã phòng | Luật tóm tắt | Thanh chính | Luật chơi | Xòe lá minh họa | · |
| `catalog.html` | Bỏ lọc, mở lá | Tìm, hệ, loại, độ hiếm | Danh sách hệ | Thanh chính | Chi tiết lá | Lưới và chi tiết | · |
| `deck.html` | Thêm, bớt, lưu, nhập và xuất | Tìm lá, kiểu triệu hồi, chọn bộ | Bộ lọc, bộ bài | Thanh chính, chip lọc | · | Lưới và bản xem | · |
| `creator.html` | Thêm hiệu ứng, làm lại, lưu | Thông tin và hiệu ứng | Biểu mẫu, độ mạnh | Thanh chính, hệ | · | Xem lá đang tạo | · |
| `play.html` | Vào trận, pha, nhật ký, thao tác lá | Độ khó, theo chế độ phòng | Thiết lập, chi tiết, nhật ký | Thanh chính, pha | Mục tiêu, mộ và chồng lá | Bộ mẫu, tay, sân, chi tiết | Bạn, đối thủ |
| `duel.html` | Điều khiển trận mẫu, thao tác lá | · | Chi tiết, nhật ký | Thanh chính, pha | Mục tiêu, phản hồi, chồng lá | Tay, sân, chi tiết | Bạn, đối thủ |
| `images-review.html` | Duyệt, loại, chuyển lá, xuất | Hệ, trạng thái, tìm, crop | Tiến độ, bộ lọc, ô ảnh | Thanh chính | Duyệt từng lá | Ảnh minh họa cạnh chữ hiệu ứng | · |
| `economy/index.html` | Điểm danh, nhận, đổi, mở pack | Trường trên trang ví | Nhiệm vụ, ví, cửa hàng | Các mục trong ví | Mở pack | Lá nhận từ pack | · |
| `gacha/index.html` | Nhận bộ, mua, lật lá, chế | Tìm và lọc | Cửa hàng, bộ sưu tập | Các mục mở pack | Chi tiết và mở pack | Lưới, pack, lá lộ | · |
| `fx/index.html` | Chạy, bật tắt, cấu hình hiệu ứng | Tốc độ, chế độ | Tùy chọn, sân mẫu | Nhóm hiệu ứng | · | Tay và sân mẫu | Hai bên |
| `frames.html` | Chọn chế độ xem | · | Nhóm mẫu | Thanh chính, chế độ | · | Khung, cỡ và trạng thái | · |
| `card-qa.html` | Đo lại | Lá mẫu, hiện lưới | Mẫu ở từng cỡ | Thanh chính | · | Khung đo | · |
| `qa.html` | Chỉ hiện lá có vấn đề | Ô kiểm | Kết quả và nhóm lá | Thanh chính | · | Lá đo ở nhiều cỡ | · |
| `text-audit.html` | Mở bảng đo | · | Bảng kết quả | Thanh chính | · | Lá dùng trong phép đo | · |
| `tokens/index.html` | Nút chuẩn và hình ví dụ | Tìm, trạng thái | Ví dụ, các phép đo | Điều hướng quy chuẩn | Hộp thoại chuẩn | Mẫu tỷ lệ | Ví dụ vai trò |
| `v2/index.html` | Vào sân, mở mẫu | · | Giới thiệu, liên kết mục | Thanh v2 | · | Minh họa | · |
| `v2/card.html` | Xem bộ mẫu | · | Lá, số liệu | Thanh v2 | · | Chi tiết mẫu | · |
| `v2/deck.html` | Xem lá mẫu | · | Main Deck, Extra Deck, thành phần | Thanh v2, lọc mẫu | · | Lưới bộ mẫu | · |
| `v2/duel.html` | Pha, chọn mục tiêu mẫu | · | Chi tiết, nhật ký | Thanh v2, pha | Hình mô tả chọn mục tiêu | Sân và tay mẫu | Hai bên |
| `v2/pack.html` | Mở pack mẫu | · | Pack, tỉ lệ | Thanh v2 | · | Pack mẫu | · |
| `v2/moodboards/archive.html` | · | · | Màu, chữ, trạng thái | Các hướng hình ảnh | · | Minh họa | · |
| `v2/moodboards/broadcast.html` | · | · | Màu, chữ, trạng thái | Các hướng hình ảnh | · | · | · |
| `v2/moodboards/print.html` | · | · | Màu, chữ, trạng thái | Các hướng hình ảnh | · | Minh họa | · |
| `v3/index.html` | Thử sân đấu, mở cửa phòng | · | Liên kết các phòng | Thanh v3 | · | Lá trên lối vào | · |
| `v3/deck.html` | Thêm, bớt, về bộ mẫu | Tìm, loại lá | Kho mẫu, bộ của bạn | Thanh v3 | Đọc lá | Lưới, bộ và chi tiết | · |
| `v3/duel.html` | Pha, chọn lá, mở chuỗi | · | Chi tiết, bàn đấu | Thanh v3, pha | Lá, chuỗi, mục tiêu, biểu diễn | Tay, sân, chi tiết | Bạn, đối thủ |
| `v3/pack.html` | Mở pack, xem lá | · | Bàn mở pack, kết quả | Thanh v3 | Chi tiết lá | Pack và lá lộ | · |
| `v3/moodboard.html` | Liên kết nguồn hình | · | Vật liệu, ảnh tham chiếu | Thanh v3 | · | Minh họa khung | · |
| `/index.html` ở gốc repo | Mở bản thiết kế | · | · | · | · | · | · |

## Vai trò và số đo

- Lưới nội dung dùng chung mép an toàn, bề rộng tối đa 1440 CSS px, lề 16/24/32/48 px và rãnh 12/16/24 px. Các game HUD đặt trên nền đục. Các thao tác chữ dùng 14/20 px, trường nhập và hiệu ứng đọc ở 16/24 px, LP dùng chữ số đều ở 24/32 px.
- Nút, trường, tab và chip thao tác có sàn chạm 44 CSS px. Nút và trường có bán kính 8 px, panel 16 px, dialog thông thường 24 px. Focus chuẩn dày 2 px và cách mép 4 px. Các ô ảnh duyệt đặt vòng focus vào trong vùng cắt ảnh để giữ đủ bốn cạnh.
- Duyệt ảnh và mở pack dùng lớp toàn màn. Phép kiểm khung và phép kiểm chữ giữ cỡ vật lý cố định làm mẫu đo. Biên dạng lá trên sân cũ có phép chiếu và tay bài lật/xoè, vì vậy hình chữ nhật đo trên màn có thể nhỏ hơn bề rộng lá trước phép chiếu. Vị trí ảnh, hạt và lớp phủ lấy từ hộp DOM.
- Chữ và màu của khung in được bảo toàn qua các token theo bộ phận. Bóng đổ, màu nút và lớp báo kết quả dùng vai trò chung. Sinh cảnh Canvas của v3 dùng các kênh màu của tranh gốc.

## Ảnh và kết quả kiểm

Dữ liệu ảnh trước lấy từ bản Pages của giao diện tại `0a25aa5`. Bộ sau dựng từ `3d9b16e` và ảnh cập nhật của trận đấu, màn chọn bộ và Hoạt ảnh dựng từ `2a2fef5`, ghép riêng các tệp task 22. Các lượt chạy song song cập nhật dữ liệu bài, nên số lá có thể khác giữa hai ảnh. Ảnh đối chiếu trình bày DPR 1. Bộ so ảnh [win32](../../../tests/visual/baselines/win32/) lưu viewport gốc ở cả DPR 1 và 2.

| Khung nhìn CSS px | 8 trang chính | 8 trang con | 8 trang v2 | 5 trang v3 | Trang gốc repo |
| --- | --- | --- | --- | --- | --- |
| 1920 × 1080 | [Trước và sau](1920-trang-chinh.webp) | [Trước và sau](1920-trang-con.webp) | [Trước và sau](1920-v2.webp) | [Trước và sau](1920-v3.webp) | [Trước](detail/1920-root-before.webp) · [Sau](detail/1920-root-after.webp) |
| 1440 × 900 | [Trước và sau](1440-trang-chinh.webp) | [Trước và sau](1440-trang-con.webp) | [Trước và sau](1440-v2.webp) | [Trước và sau](1440-v3.webp) | [Trước](detail/1440-root-before.webp) · [Sau](detail/1440-root-after.webp) |
| 1280 × 800 | [Trước và sau](1280-trang-chinh.webp) | [Trước và sau](1280-trang-con.webp) | [Trước và sau](1280-v2.webp) | [Trước và sau](1280-v3.webp) | [Trước](detail/1280-root-before.webp) · [Sau](detail/1280-root-after.webp) |
| 768 × 1024 | [Trước và sau](768-trang-chinh.webp) | [Trước và sau](768-trang-con.webp) | [Trước và sau](768-v2.webp) | [Trước và sau](768-v3.webp) | [Trước](detail/768-root-before.webp) · [Sau](detail/768-root-after.webp) |
| 390 × 844 | [Trước và sau](390-trang-chinh.webp) | [Trước và sau](390-trang-con.webp) | [Trước và sau](390-v2.webp) | [Trước và sau](390-v3.webp) | [Trước](detail/390-root-before.webp) · [Sau](detail/390-root-after.webp) |

### Số đo từ Edge

Đơn vị là CSS px. Tọa độ nút đo từ mép trên viewport khi mới mở trang. Giá trị nằm ngoài chiều cao viewport cho biết phải cuộn trong màn chọn bộ.

| Khung nhìn | Lưới sau cột / rãnh | Lề Kho bài trước → sau | Rộng Kho bài trước → sau | Y nút Vào trận trước → sau |
| --- | ---: | ---: | ---: | ---: |
| 1920 × 1080 | 12 / 24 | 260 → 240 | 1400 → 1440 | 3429,66 → 748,47 |
| 1440 × 900 | 12 / 24 | 20 → 48 | 1400 → 1344 | 3429,66 → 658,47 |
| 1280 × 800 | 12 / 24 | 0 → 32 | 1280 → 1216 | 3429,66 → 608,47 |
| 768 × 1024 | 8 / 16 | 0 → 24 | 768 → 720 | 3079,66 → 740,47 |
| 390 × 844 | 4 / 12 | 0 → 16 | 390 → 358 | 3952,97 → 699,95 |

- Nút chính, ô tìm và ô chọn của Duyệt ảnh đo **43 / 38 / 38 → 44 / 44 / 44 px** ở năm chiều rộng. Cỡ chữ của hai trường là **13 → 16 px**. Nút chính bo **10 → 8 px**. Ở 390 px và chữ 200%, hai trường và nút chính cao **88 px**, thân rộng **326 px** và tài liệu rộng **390 px**.
- Lá trong Kho bài đo **128 × 186,5625 px** từ 768 px, **96 × 139,921875 px** ở 390 px. Tên và nhãn độ hiếm nằm dưới hình lá, cùng kích hoạt hộp đọc chi tiết khi nhấn vào vùng lá.
- Hộp chi tiết Kho bài ở 390 px rộng **358 px**, bo **24 px**. Chữ hiệu ứng đọc ở **16/24 px**. Đã Tab tới liên kết bỏ qua điều hướng, Enter để mở chi tiết và Esc để trả focus về lá. [Chi tiết lá](detail/390-chi-tiet-la.webp)
- Hộp Duyệt ảnh dùng toàn bộ **390 px** bề ngang. Đã mở bằng Enter và đóng bằng Esc để trở về ảnh trong danh sách. Chữ hiệu ứng ở **16/24 px**. [Duyệt ảnh](detail/390-duyet-anh.webp) · [Chữ 200%](detail/390-chu-200.webp)
- Đã chọn độ khó và vào trận bằng bàn phím ở 390 px. Số LP dùng **24/32 px** và nút kết thúc lượt cao tối thiểu **44 px**. [Trận đấu với bot](detail/390-tran-bot.webp)
- Ở 768 px, mép trên nút pha nằm tại **829,47 px**, cách mép dưới của hai chồng bài **235,92 px**. Edge nhận Enter để mở Mộ, Esc để đóng và trả focus. Đã kiểm đồng hồ tiếp tục đếm sau khi chụp bố cục.
- Đã mở một pack và mười pack ở 390 px. Nút mở pack cao tối thiểu **44 px**, kết quả mở mười pack hiển thị đủ **80 lá**. Đóng kết quả đưa focus trở về đúng nút mua. [Mở một pack](detail/390-mo-pack.webp) · [Mở mười pack](detail/390-mo-10-pack.webp)

[Dữ liệu số đo thành phần](measurements.json)

### Kết quả chạy

| Kiểm tra | Kết quả |
| --- | --- |
| `npm run design-lint` | 4.204 → **0 vi phạm** trên 117 tệp sau sửa |
| `npm run design-qa -- --update-snapshots --fail-on high` | Edge **158.0.4370.45**. 29 trang × 5 chiều rộng × 2 DPR, **290 ảnh** và **0 lỗi mức cao**. Tổng mức cao trước sửa là 13.116 lượt phát hiện theo cấu hình |
| Lượt chụp ảnh sau | **0 lượt lỗi ảnh hoặc lỗi chạy**. Sau lượt toàn bộ, chạy lại riêng `duel.html`, `play.html` và `fx/index.html` với đầy đủ 10 cấu hình và dùng các kết quả mới nhất |
| Tràn ngang toàn tài liệu | **0 px** trong 290 cấu hình sau sửa |
| `npm test` | **928 bài đạt, 2 bỏ qua**, chạy Vitest với `--pool=threads --maxWorkers=4` |
| `npm run typecheck` và `npx vite build --config vite.pages.config.ts` | Đạt. Vite còn cảnh báo một số gói JS vượt 500 kB sau thu gọn |

[Tổng hợp phát hiện theo trang và phép đo trước/sau](qa-summary.json)

### Sai khác còn lại

Edge ghi **562 lượt mức vừa** và **171.151 lượt mức thấp** trên toàn ma trận. Một phát hiện có thể lặp ở nhiều chiều rộng, DPR hoặc lá bài. [Nhóm phát hiện](qa-summary.json)

- Sân phối cảnh và tay bài xòe co theo khung nhìn. Vùng chiếu của một số nút lá và chồng bài còn nhỏ hơn 44 px. Hai chồng bài phía người chơi tại 768 px đo **42,61 × 55,55** và **42,97 × 55,55 px**. Một số checkbox gốc và liên kết bỏ qua của v2 cũng còn mục đo dưới 44 px.
- Cảnh báo tràn chữ tập trung trong khung lá trên sân nghiêng và các ví dụ tại Bảng khung lá. Sân khấu giữ phần tay bài ló ở mép như thiết kế. Các trang kiểm khung giữ mẫu đo cố định và các ví dụ cố ý có chữ dài. Hộp chi tiết Kho bài đọc chữ hiệu ứng ở 16/24 px.
- Một số ảnh minh họa nguồn có kích thước thấp hơn yêu cầu sau crop ở DPR 2. Ví dụ ở Bảng khung lá, một ảnh **348 × 348 px** được vẽ ở kích thước cần khoảng **459 × 459 điểm ảnh nguồn**. Git lưu ảnh đối chiếu với ảnh nguồn đang dùng.
- Máy chủ xem trước còn các yêu cầu `favicon.ico` trả 404. Axe vẫn ghi các trường hợp độ tương phản cần xem tay, phần lớn nằm trong khung chữ trên ảnh hoặc trên lớp có hiệu ứng. Bảng tổng hợp ghi riêng số lượt phát hiện mức vừa và thấp.
