# Kiểm chất lượng giao diện Meme Duel

Ngày 03/12/2026, Edge **158.0.4370.45** mở **29 trang × 10 cấu hình**. Đã kiểm kích thước pixel và xem ảnh của cả **290 cấu hình**. Lượt đầu kiểm 26 trang. Lượt sau bổ sung ba trang v3 và đo lại sáu trang có thay đổi. Một ảnh sân v3 ở 3840 × 2160 px hết hạn chụp ở 22 giây. Đã chụp lại thành công trên cùng bản Pages sau khi tăng thời hạn lên 45 giây.

## Kết quả theo trang

Mỗi số là lượt phát hiện trên một phần tử tại một cấu hình. Một mẫu lặp qua nhiều lá hoặc nhiều kích thước được đếm ở mỗi lần xuất hiện. Cột Rà tay nằm trong cột Thấp và gồm các mục axe yêu cầu xem thêm. **13.602 cao, 1.129 vừa, 215.871 thấp**. Trong số mức thấp có **190.872** lượt axe yêu cầu xem thêm, chủ yếu vì gradient hoặc ảnh nền. Bảng lấy lượt đo hoàn tất gần nhất của mỗi trang và cấu hình.

| Trang | Cao | Vừa | Thấp | Rà tay | Load min–max (ms) |
|---|---:|---:|---:|---:|---:|
| `card-qa.html` | 0 | 20 | 520 | 450 | 1177–2220.9 |
| `catalog.html` | 12890 | 38 | 156380 | 152668 | 1290.9–2322.4 |
| `creator.html` | 0 | 68 | 1324 | 680 | 700–1353.9 |
| `deck.html` | 20 | 60 | 1116 | 410 | 582.4–2515.3 |
| `duel.html` | 0 | 396 | 498 | 132 | 640.5–1651.9 |
| `economy/index.html` | 60 | 24 | 2250 | 700 | 725.3–1673 |
| `frames.html` | 0 | 24 | 11440 | 11052 | 946.6–5042.2 |
| `fx/index.html` | 0 | 80 | 940 | 400 | 634.8–1118.9 |
| `gacha/index.html` | 0 | 170 | 10030 | 2470 | 884.2–1368.1 |
| `home.html` | 0 | 38 | 1350 | 960 | 603.3–1020.6 |
| `images-review.html` | 140 | 26 | 1232 | 160 | 79.6–286.8 |
| `index.html` | 0 | 20 | 10180 | 8910 | 872.8–2007.8 |
| `play.html` | 10 | 6 | 4438 | 1130 | 807.5–1564.5 |
| `qa.html` | 0 | 20 | 5103 | 4154 | 526.2–1360.3 |
| `text-audit.html` | 10 | 20 | 200 | 180 | 755.8–2308.8 |
| `tokens/index.html` | 0 | 0 | 40 | 10 | 200.6–836.9 |
| `v2/card.html` | 0 | 0 | 84 | 50 | 42.7–284.5 |
| `v2/deck.html` | 0 | 1 | 442 | 388 | 122.9–594.8 |
| `v2/duel.html` | 0 | 0 | 66 | 20 | 90.5–515.7 |
| `v2/index.html` | 0 | 0 | 204 | 200 | 44.6–157.3 |
| `v2/moodboards/archive.html` | 0 | 0 | 24 | 0 | 27.2–117.8 |
| `v2/moodboards/broadcast.html` | 0 | 0 | 24 | 0 | 25.9–809.6 |
| `v2/moodboards/print.html` | 0 | 0 | 24 | 0 | 21.8–104.9 |
| `v2/pack.html` | 0 | 0 | 32 | 20 | 51.6–300.2 |
| `v3/deck.html` | 280 | 50 | 4782 | 3084 | 601.8–1719.3 |
| `v3/duel.html` | 150 | 22 | 2132 | 1878 | 550.9–1694.5 |
| `v3/index.html` | 0 | 0 | 468 | 370 | 275.4–1189.5 |
| `v3/moodboard.html` | 42 | 46 | 376 | 286 | 218.1–2482 |
| `v3/pack.html` | 0 | 0 | 172 | 110 | 153.7–640.1 |

Lượt đầu ở 390 px đo `card-qa.html` rộng **478 px** và `frames.html` rộng **414 px**. Bản build sau khi luồng khung lá cập nhật đo cả hai trang rộng **390 px** ở cả hai DPR. Bộ kết quả cuối ghi **0 lượt tràn ngang ở cấp tài liệu**. [Ảnh đối chiếu hai trang khung lá](../../tests/visual/evidence/card-qa-frames-mobile-before-after.jpg)

Bản sao kiểm tra từ `607b4bb` có mã task 18 chạy **819 bài đạt, 2 bỏ qua** với hai Vitest worker. `npm run typecheck` và `npx vite build --config vite.pages.config.ts` trả mã 0 trong bản sao đó. Lượt kiểm giao diện bổ sung cũng dựng được bản Pages chứa đủ 29 trang trên máy làm việc.

## Chạy trên máy

Cần Node 24+ và Microsoft Edge kênh Stable đã cài. Lệnh dựng bản Vite Pages trong thư mục của lượt chạy, phục vụ trên loopback và mở bằng Playwright với kênh `msedge`. Playwright dùng hồ sơ tạm và mỗi cấu hình có một ngữ cảnh trình duyệt riêng. [Microsoft Edge trong Playwright](https://playwright.dev/docs/browsers#google-chrome--microsoft-edge)

```sh
npm ci
npm run design-qa
npm run design-qa -- --page v2/duel.html
npm run design-qa -- --fail-on high
npm run design-qa -- --update-snapshots
```

Lượt mặc định duyệt đệ quy mọi tệp HTML trong `design/`. Dùng `--page` nhiều lần để kiểm một nhóm trang. `--update-snapshots` cập nhật ảnh cho các trang đang kiểm. Mở ảnh hiện tại và ảnh sai khác trước khi đưa ảnh chuẩn mới vào Git. Mặc định lệnh trả mã lỗi khi thiếu ảnh chuẩn, khi ảnh khác vượt ngưỡng hoặc khi một bước kiểm không chạy được. `--fail-on high|medium|low` áp thêm ngưỡng cho phát hiện đã ghi nhận. [Cách Playwright so ảnh](https://playwright.dev/docs/test-snapshots)

| Viewport CSS | Ảnh DPR 1 | Ảnh DPR 2 |
|---|---:|---:|
| 1920 × 1080 | 1920 × 1080 | 3840 × 2160 |
| 1440 × 900 | 1440 × 900 | 2880 × 1800 |
| 1280 × 800 | 1280 × 800 | 2560 × 1600 |
| 768 × 1024 | 768 × 1024 | 1536 × 2048 |
| 390 × 844, cảm ứng | 390 × 844 | 780 × 1688 |

Ảnh chuẩn WebP lossless nằm trong [tests/visual/baselines](../../tests/visual/baselines/). Ảnh từng cấu hình chụp viewport đầu ở trạng thái mở trang. Lượt chạy chờ sự kiện tải, phông, ảnh trong viewport và dấu hiệu trang kiểm nội bộ đã tính xong. Ảnh tắt hoạt ảnh CSS và ẩn con trỏ nhập. Riêng `duel.html` giữ vòng đếm ở đầu lượt và ẩn chữ số thay đổi mỗi giây khi chụp. Mẫu ví dùng ngày 03/12/2026 để ảnh có cùng nội dung qua các ngày. Tạo ảnh chuẩn với cùng hệ điều hành, phiên bản Edge và phông để kết quả có thể so trực tiếp.

Ngưỡng màu là **0,1** với dung sai **0,05% tổng số pixel vật lý**. Khi chụp lại cùng bản Pages, sân v2 có 474, 140 và 144 pixel khác ở 1280, 768 và 390 px, DPR 1. Ảnh sai khác và vùng cắt cho thấy chúng nằm trong ảnh nghệ thuật thu nhỏ. Dung sai tương ứng ở ba cấu hình là 512, 393 và 164 pixel. Mẫu đối chứng giữ dung sai 0 pixel để kiểm riêng phép so. [Vùng cắt hai lần render](../../tests/visual/evidence/v2-art-sampling-detail.png)

Mỗi lượt ghi `report.md`, `report.json`, ảnh hiện tại và các ảnh chênh lệch vào `scripts/design-qa/.runs/edge-*/`. JSON có kích thước viewport thực, DPR, số ảnh đã đo, selector và phép đo của từng phát hiện. Bảng Markdown dẫn tới ảnh chuẩn và ảnh chụp thực tế của từng cấu hình.

## Cách đọc phép đo

| Kiểm tra | Số đo và cách xếp mức |
|---|---|
| Tràn ngang | Cao khi `scrollWidth` của tài liệu vượt `clientWidth` hơn 1 CSS px hoặc chiều rộng viewport bố cục lệch cấu hình hơn 1 px. Phép đo ở phạm vi cuộn của tài liệu. |
| Trợ năng | Chạy nhóm quy tắc A và AA của axe-core đến WCAG 2.2. Tương phản chữ cần 4,5:1 với chữ thường và 3:1 với chữ lớn. Vi phạm serious/critical xếp cao. Trường hợp nền gradient, ảnh hoặc pseudo-element axe trả về cần đọc thủ công được ghi ở mức thấp. |
| Lưới 4 px | So padding và gap của nhóm flex/grid và khe giữa các hộp trên cùng trục. Ghi giá trị lệch mốc 4 px gần nhất hơn 0,75 CSS px. Khung in lá theo tỉ lệ mm có chuẩn riêng trong task 17. |
| Khe không đều | Đo min và max giữa ít nhất ba phần tử cùng loại, cùng hàng hoặc cột của một nhóm flex/grid. Ghi khi chênh hơn 1 CSS px. Lưới và khe là gợi ý để rà bằng mắt. |
| Chữ bị cắt | Đo hộp các dòng chữ với mép vùng cắt, tính cả `overflow-clip-margin`. Vượt hơn 1 CSS px xếp vừa. Dấu ba chấm hoặc giới hạn dòng do CSS khai báo xếp thấp. Kết quả đo hộp chữ cần đối chiếu chữ thực tế, nhất là font có `text-box-trim`. |
| Ảnh raster | So pixel gốc với kích thước render × DPR, tính `object-fit` và kích thước từng lớp nền raster. Nếu nhu cầu vượt số pixel gốc quá 1 pixel theo một chiều, xếp vừa. Ảnh lazy được đo khi đã giải mã. Lớp pha trộn, kích thước nền phức tạp và nguồn mật độ cần xác minh được ghi để rà thêm. |
| Vùng chạm | Ở 390 CSS px, đo hộp điều khiển khả dụng so với mục tiêu 44 × 44 CSS px của dự án. axe còn chạy tiêu chí 2.5.8 với ngưỡng cơ sở 24 CSS px và ngoại lệ của chuẩn. |
| Console và tải | Ghi ngoại lệ JavaScript, console error/warning, lỗi mạng và HTTP ≥400. Đo DCL, FCP nếu Edge cung cấp, `loadEventEnd` và lúc trang sẵn sàng đo. Cảnh báo khi tải quá 3.000 ms. Nếu tài nguyên treo sau khi DOM đã mở, ghi mốc tải còn thiếu và tiếp tục đo phần giao diện đã hiện. Lượt đo dùng hai worker và máy chủ local, với cache mới cho từng cấu hình. |

Kiểm tự động bao phủ DOM và tài nguyên của trạng thái mở trang. Kiểm tương tác sau khi vào trận, chuỗi focus bằng bàn phím và tương phản trên phần nền động cần lượt kiểm theo trạng thái tương ứng. [Tương phản WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [Kích thước đích 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [Quy tắc axe-core](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md)

Hai devDependency mới là `@playwright/test` (Apache-2.0) và `axe-core` (MPL-2.0). Chúng chạy ở bước kiểm cục bộ. [Playwright](https://github.com/microsoft/playwright/blob/main/packages/playwright-test/package.json), [axe-core](https://github.com/dequelabs/axe-core/blob/develop/LICENSE)

## Đối chứng trên Edge

Mẫu tự tạo chạy ở 390 × 844 CSS px, DPR 2. Đã mở xem hai ảnh gốc 780 × 1688 px. [Mẫu có lỗi](../../tests/visual/evidence/probe-layout-faults.webp), [mẫu đạt](../../tests/visual/baselines/win32/probe/clean.webp)

| Phép đo | Mẫu có lỗi | Mẫu đạt |
|---|---:|---:|
| Rộng tài liệu | 430 px, tràn 40 px | 390 px, tràn 0 px |
| Tương phản chữ 16 px | 2,32:1, yêu cầu 4,5:1 | Axe qua kiểm tương phản |
| Padding nhóm nút | 6 px, lệch 2 px | 8 px |
| Hai khe giữa ba nút | 12 và 20 px | 12 và 12 px |
| Nút A | 32 × 32 CSS px | 64 × 44 CSS px |
| Chữ trong ô | Tràn 79,94 px ngang | Tràn 0 px |
| Ảnh thẻ và ảnh nền | Tệp 64 × 64 px, cần 128 × 128 px | Tệp 64 × 64 px, cần 64 × 64 px |
| Console error | 1, thông báo mẫu `QA probe` | 0 |

Thử riêng phép so ảnh bằng cách đổi dải ngang 358 × 16 CSS px từ xanh sang hồng trong bản sao của mẫu đạt. Playwright báo đúng **22.912 pixel vật lý khác màu** và trả mã 1. Sau khi trả lại màu xanh, cùng phép so trả mã 0. Đã mở xem cả ảnh sai khác và ảnh sau khi khôi phục. [Ảnh dải hồng](../../tests/visual/evidence/probe-pixel-change.webp), [ảnh sai khác](../../tests/visual/evidence/probe-pixel-diff.webp)

Đã kiểm cổng `--fail-on high` với Kho bài ở 390 × 844 px, DPR 2. Phép so ảnh đạt. Báo cáo ghi **1.289** phát hiện mức cao và lệnh trả mã 1 theo ngưỡng đã chọn.

Đã chạy lại sân v2 và moodboard Kho Lưu Truyền trên cùng bản Pages, ở chế độ so ảnh không cập nhật chuẩn. Cả **20 cấu hình và mẫu đối chứng** đều đạt sau khi áp dụng dung sai đo được.

## Phát hiện đã đối chiếu

1. **Kho bài có 1.289 cảnh báo tên truy cập trên mỗi cấu hình.** Với nút lá Ai hỏi?, tên truy cập gồm tên lá, loại, độ hiếm và thao tác mở chi tiết. Chữ trong nút còn có tộc, hiệu ứng và ATK/DEF; axe ghi `label-content-name-mismatch`. Đếm 12.890 lần xuất hiện của quy tắc trên 10 cấu hình. Cùng ảnh ở 390 px cho thấy huy hiệu SR chồng lên hộp chữ tên lá **14,42 × 6,17 CSS px**. [Lá bài trong kho ở 390 px, DPR 2](../../tests/visual/evidence/catalog-card-mobile.webp)
2. **Điều khiển chưa có tên trợ năng.** Axe ghi một lỗi ở `#hand-opp` trên mỗi cấu hình `play.html` và sáu thanh tiến độ thiếu tên trên mỗi cấu hình trang Ví. Các lỗi này thuộc phần markup của những trang tương ứng. [Trang Chơi thử](../../tests/visual/baselines/win32/390x844-dpr2/play.html.webp), [trang Ví](../../tests/visual/baselines/win32/390x844-dpr2/economy/index.html.webp)
3. **Cỡ chạm và tương phản.** Ở 390 px, liên kết đầu của thanh điều hướng Kho bài có hộp **125,81 × 18,84 CSS px**, thiếu **25,16 px** theo chiều dọc. Nút đang chọn ở trang Xây bộ cũ có chữ 12 px với tương phản **3,30:1**, dưới mốc **4,50:1** theo axe. [Kho bài](../../tests/visual/baselines/win32/390x844-dpr2/catalog.html.webp), [Xây bộ](../../tests/visual/baselines/win32/390x844-dpr2/deck.html.webp)
4. **Khe và lưới.** Thanh điều hướng Kho bài dùng `row-gap` **6 px**, cách mốc 4 px gần nhất **2 px**. Nhóm năm hàng của sân v2 tại 390 px có khe dọc **4–8 px**. Đối chiếu mẫu thiết kế của từng nhóm trước khi quyết định chỉnh. [Sân v2](../../tests/visual/baselines/win32/390x844-dpr2/v2/duel.html.webp)
5. **Sân v3 qua hai lần build.** Edge lúc đầu nhận **HTTP 404** cho `v3/duel.css`. Sau khi stylesheet xuất hiện, lần chụp 1440 × 900 px, DPR 2 hiện đầy đủ sân, chi tiết lá và vòng pha. Đã mở xem hai ảnh đặt cạnh nhau. Mỗi ảnh gốc có kích thước vật lý **2880 × 1800 px**. [Ảnh đối chiếu](../../tests/visual/evidence/v3-duel-1440-before-after.jpg)
6. **Ảnh nền cần pixel bổ sung.** Ở Xây bộ v3 rộng 390 px, DPR 2, ảnh nền của `#main` có tệp **3840 × 2160 px**. Hộp nền `cover` cần **6851,56 × 3853,72 px**, hệ số phóng tối đa **1,78×**. [Xây bộ v3](../../tests/visual/baselines/win32/390x844-dpr2/v3/deck.html.webp)

Các phát hiện thuộc trang sản phẩm và nguyên mẫu được giao cho luồng sở hữu trang. Bộ kiểm ghi ảnh và số đo để các luồng đó có thể xác nhận lại đúng cấu hình.
