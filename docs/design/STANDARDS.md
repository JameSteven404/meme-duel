# Quy chuẩn giao diện Meme Duel

Áp dụng cho trận đấu, kho bài, mở pack, xây bộ, tạo bài, duyệt ảnh, các nguyên mẫu v2/v3 và mọi màn hình mới. Tài liệu này quy định cách chọn vai trò. [tokens.css](../../design/tokens/tokens.css) là nguồn duy nhất của giá trị triển khai. Tên trong các bảng lược tiền tố `--md-`. Trang token hiển thị giá trị đang có hiệu lực, các hình đúng/sai và một mẫu điều khiển dùng được bằng bàn phím. [Mã trang](../../design/tokens/index.html) · [Bản GitHub Pages](https://jamesteven404.github.io/meme-duel/tokens/)

## Nguồn thiết kế

| Phạm vi | Nguyên tắc tiếp thu | Nguồn chính thức |
| --- | --- | --- |
| Lưới và lề | Apple bố trí theo diện tích khả dụng và vùng an toàn. Fluent gom các thành phần liên quan trên nhịp 4. Áp dụng đồng thời để cùng một màn đọc được khi thu hẹp hoặc đổi chiều. | [Apple Layout](https://developer.apple.com/design/human-interface-guidelines/layout), [Fluent Layout](https://fluent2.microsoft.design/layout) |
| Chữ | Dynamic Type giữ vai trò chữ khi người dùng tăng cỡ. Material 3 đặt tên theo chức năng như tiêu đề, thân bài, nhãn và tính đến chiều cao của hệ chữ. Fluent công khai cặp cỡ chữ và chiều cao dòng trên web. | [Apple Typography](https://developer.apple.com/design/human-interface-guidelines/typography), [Material Typography](https://m3.material.io/styles/typography/overview/), [Fluent Typography](https://fluent2.microsoft.design/typography) |
| Bo góc và nét | Apple có đường bo liên tục. Fluent chọn bán kính theo hình và cỡ, chọn nét theo vai trò. Meme Duel dùng bo đồng tâm, một nét cho viền tĩnh và nét riêng cho focus. | [Apple Continuous corner](https://developer.apple.com/documentation/quartzcore/calayercornercurve/continuous), [Fluent Shapes](https://fluent2.microsoft.design/shapes), [CSS Borders 4](https://drafts.csswg.org/css-borders-4/#corner-shaping) |
| Vật liệu và độ sâu | Apple dùng vật liệu để phân tầng và ưu tiên bề mặt đục khi nội dung cần dễ đọc. Fluent dùng bóng nhỏ cho lớp gần và bóng rộng cho lớp cao. | [Apple Materials](https://developer.apple.com/design/human-interface-guidelines/materials), [Fluent Elevation](https://fluent2.microsoft.design/elevation/) |
| Màu | Apple gắn màu với chức năng, Material 3 ghép màu nền với màu nội dung chuyên dụng, WCAG đo mỗi cặp ở vị trí sử dụng. | [Apple Color](https://developer.apple.com/design/human-interface-guidelines/color), [Material Color roles](https://m3.material.io/styles/color/roles), [WCAG 2.2](https://www.w3.org/TR/WCAG22/#distinguishable) |
| Icon và vùng chạm | Apple yêu cầu kích thước, nét và sức nặng thị giác nhất quán, cho phép cân quang học của icon bất đối xứng. HIG đặt vùng chạm nút thông thường từ 44 pt. Fluent ghi mức 44 × 44 trên web và 48 × 48 trên Android. | [Apple Icons](https://developer.apple.com/design/human-interface-guidelines/icons), [Apple Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons), [Fluent Layout](https://fluent2.microsoft.design/layout) |
| Chuyển động | Apple dùng chuyển động cho phản hồi có thể bỏ qua. Fluent phân biệt chuyển động vào, ra và thay đổi tầng. Các mốc của game giữ nhịp nhanh cho thao tác nhiều lần. | [Apple Motion](https://developer.apple.com/design/human-interface-guidelines/motion), [Fluent Motion](https://fluent2.microsoft.design/motion/), [Material Motion](https://m3.material.io/styles/motion/overview) |
| Ngôn từ | Apple dùng động từ mô tả thao tác, giữ từ vựng nhất quán. Fluent ưu tiên câu ngắn và hướng người dùng đến việc tiếp theo. | [Apple Writing](https://developer.apple.com/design/human-interface-guidelines/writing), [Fluent Content design](https://fluent2.microsoft.design/content-design/) |

Các giá trị dưới đây là chuẩn web của Meme Duel. Mọi số đo px trong tài liệu là CSS px tại cỡ gốc 16 px. Mật độ thiết bị dùng DPR khi chọn ảnh raster. Bảng màu lấy bốn mặt nền và bạc hà của [Kho Lưu Truyền v2](SYSTEM.md) làm gốc rồi gắn vai trò cho các cặp màu.

## 1. Lưới và lề

| Khung nhìn | Cột | Rãnh giữa cột | Lề tối thiểu mỗi bên |
| --- | ---: | ---: | ---: |
| Dưới 768 | 4 | 12 px | 16 px |
| 768–1279 | 8 | 16 px | 24 px |
| 1280–1439 | 12 | 24 px | 32 px |
| Từ 1440 | 12 | 24 px | 48 px |

- Thân trang căn giữa, giới hạn 1440 px (`grid-max`). Với chiều rộng khả dụng `W` sau khi chừa thanh cuộn và vùng an toàn, chiều rộng nội dung là `min(1440, W − 2 × lề tối thiểu)`. Khi `W` bằng khung nhìn 1920 / 1440 / 1280 / 768 / 390 px, thân trang lần lượt rộng 1440 / 1344 / 1216 / 720 / 358 px. Chiều rộng cột là `(thân trang − (số cột − 1) × rãnh) / số cột`. Trình duyệt phân phối phần lẻ cột `fr`.
- Căn mép tiêu đề, bảng và điều hướng nội dung dùng `grid-columns`, `grid-gap`, `grid-margin`. Thêm `env(safe-area-inset-*)` phía sát tai thỏ hoặc rìa hệ thống. Nền sân hoặc ảnh phủ sát mép vẫn đặt điều khiển trên lưới. Thay cách xếp theo chiều rộng còn trống để các thao tác giữ nguyên ở dọc và ngang.
- Gộp bảng phụ hoặc chuyển xuống dưới khi cột thu hẹp. Phối cảnh sân, hàng tay bài và tranh lá sử dụng hệ tọa độ bên trong vùng chơi. Cạnh khung, HUD và hộp chọn vẫn bám cột. Chỉ vùng cuộn có chủ đích như tay bài hoặc nhật ký được vượt kích thước vùng chứa. Giữ tài liệu ở một trục cuộn tại 320 CSS px.

[Hình đúng/sai · Lưới và lề](../../design/tokens/index.html#vi-du-luoi)

## 2. Khoảng cách và nhịp

| Token | Px | Dùng khi |
| --- | ---: | --- |
| `space-0` | 0 | Hai lớp chạm mép hoặc bỏ khoảng mặc định. |
| `space-4` | 4 | Nhãn sát giá trị, nét focus cách viền. |
| `space-8` | 8 | Icon và nhãn, hai nút ngang vai, nhãn và mô tả ngắn. |
| `space-12` | 12 | Rãnh nhỏ, đệm ngang của điều khiển hoặc giữa hai trường ngắn. |
| `space-16` | 16 | Đệm panel thường, nhóm trường hoặc thành phần cùng hàng. |
| `space-24` | 24 | Đệm panel lớn, rãnh desktop hoặc hai nhóm nội dung liền kề. |
| `space-32` | 32 | Các phần lớn trong cùng một khối có phân cấp. |
| `space-48` | 48 | Khoảng giữa các khu vực chính hoặc lề ngoài màn rộng. |
| `space-64` | 64 | Khoảng chuyển giữa các phần chính có nền hoặc ngữ cảnh khác nhau. |

Đo khoảng từ cạnh khung phần tử. Hai cặp nút cùng nhóm dùng một `gap`. Tăng lên bậc kế tiếp khi đổi mức nhóm. Dùng `padding` để tạo khoảng bên trong và dùng `gap` để xếp các phần tử cùng cấp. Dùng phần lẻ dành cho phân phối cột, căn quang học và tỷ lệ lá.

[Hình đúng/sai · Khoảng cách](../../design/tokens/index.html#vi-du-khoang)

## 3. Chữ và khả năng phóng to

Inter variable OFL, có bộ chữ Việt lưu trong repo và rơi về Segoe UI rồi font hệ thống. Dùng mono cho mã kỹ thuật. Các vai trò lấy cỡ và chiều cao dòng theo `rem`. Dùng cùng bộ từ tiêu đề màn đến nhãn sân. [Giấy phép Inter](../../design/v2/fonts/inter-OFL.txt)

| Vai trò | Token font | Cỡ / dòng (CSS px) | Đậm | Giãn chữ |
| --- | --- | ---: | ---: | ---: |
| Mã phụ, chú thích, nguồn | `font-caption` | 12 / 16 | 500 | `track-caption` `.02em` |
| Nhãn trường, nút, tab | `font-label` | 14 / 20 | 600 | `track-default` `0` |
| Thân bài, giá trị nhập/chọn | `font-body` | 16 / 24 | 400 | `0` |
| Hiệu ứng lá đang đọc | `font-effect` | 16 / 24 | 400 | `0` |
| Dẫn nhập ngắn | `font-lead` | 18 / 28 | 400 | `0` |
| Tên lá và tiêu đề nhóm con | `font-title` | 20 / 28 | 600 | `track-title` `−.01em` |
| Tiêu đề phần | `font-heading` | 28 / 36 | 650 | `track-heading` `−.02em` |
| Tiêu đề trang dưới 1280 | `font-page` | 36 / 44 | 700 | `track-page` `−.035em` |
| Tiêu đề trang từ 1280 | `font-page` | 48 / 56 | 700 | `−.035em` |
| LP và điểm cần căn hàng | `font-score` | 24 / 32 | 700 | `0`, `tabular-nums` |

- Dùng một `h1`, các cấp `h2` và `h3` theo nội dung. Dòng diễn giải dài tối đa `64ch` (`grid-copy-max`). Nội dung hiệu ứng lá giữ đường đọc 16/24 ở panel chi tiết, kể cả khi lá vật lý trên sân nhỏ. Dấu tổ hợp và chữ hoa tiếng Việt phải thấy toàn bộ.
- Kiểm khi tăng chữ tới 200%. Giữ nhãn, trạng thái, dữ liệu và tác vụ thấy được, cho các nút tự tăng chiều cao theo số dòng. Giữ văn bản đầy đủ cho trường hợp tên lá vắt dòng. Với mã kỹ thuật dài, cho xuống dòng ở nơi có thể đọc. Điều khiển chọn gốc có thể dùng chiều cao dòng nội bộ của trình duyệt. Ô nhập và ô chọn dùng cùng font thân bài, cỡ và chiều cao tối thiểu.

[Hình đúng/sai · Thang chữ](../../design/tokens/index.html#vi-du-chu) · [Chữ lớn và xuống dòng](../../design/tokens/index.html#vi-du-co-chu)

## 4. Bo, đường viền và focus

| Vai trò | Token | Giá trị |
| --- | --- | ---: |
| Cạnh khít rìa màn hình | `radius-none` | 0 |
| Vật thể nhỏ hoặc nhãn gọn | `radius-small` | 4 px |
| Nút, ô nhập, ô chọn, ô tiêu điểm | `radius-control` | 8 px |
| Panel thường | `radius-panel` | 16 px |
| Hộp thoại và panel lớn nổi | `radius-overlay` | 24 px |
| Chấm và nhãn dạng viên | `radius-pill` | 999 px, trình duyệt thu về hình viên |
| Viền phân cách hoặc viền điều khiển | `stroke-divider` | 1 CSS px |
| Vòng focus và dấu chọn nổi | `stroke-focus` | 2 CSS px |
| Khoảng hở vòng focus | `focus-offset` | 4 CSS px |

- Bo lồng nhau dùng `R trong = max(0, R ngoài − khoảng cách giữa hai mép)` với cùng bán kính bốn góc. Đệm hiệu dụng 8 px từ mép panel bo 16 px cho bo trong 8 px. Đo từ mép nhìn thấy, kể cả độ dày viền nếu nó chiếm chỗ. Dùng `corner-shape: var(--md-corner-smooth)` cho họ bề mặt cần bo liên tục, giữ `border-radius` cho trình duyệt dùng bo tròn.
- Màu `divider` dùng cho trang trí. `outline` phân định điều khiển có thể thao tác. Khi chọn dùng dấu hoặc nhãn bổ sung, và giữ vòng `focus` riêng khi dùng bàn phím. Vòng focus cần thấy trọn vẹn trong hàng cuộn và ở mép hộp thoại.

[Hình đúng/sai · Bo góc và viền](../../design/tokens/index.html#vi-du-bo) · [Vòng focus](../../design/tokens/index.html#vi-du-icon)

## 5. Vật liệu và độ sâu

| Tầng | `z-index` | Mặt nền | Bóng và độ cao nhìn thấy |
| --- | ---: | --- | --- |
| Trang, danh sách | `layer-base` 0 | `color-page` / `color-surface` | `shadow-none` |
| Sân và lá | `layer-board` 10 | `color-field` | Lá nhấc dùng `shadow-raised` `0 4px 12px`, đen 28% |
| Thanh LP, pha, điều hướng cố định | `layer-hud` 20 | `color-surface` | `shadow-none` hoặc `shadow-raised` khi nổi hẳn |
| Menu hành động, popover | `layer-menu` 30 | `color-raised` | `shadow-menu` `0 12px 32px`, đen 40% |
| Hộp thoại | `layer-modal` 40 | `color-raised` + `color-scrim` phía sau | `shadow-modal` `0 24px 56px`, đen 48% |
| Thông báo nổi | `layer-toast` 50 | `color-raised` | `shadow-menu` |

Chữ, LP và điều khiển đặt trên mặt đục. Lớp scrim 76% của nền trang làm tối phần ngoài hộp thoại. Ảnh, chất liệu và ánh sáng của sân đi sau HUD. Độ cao tăng theo thứ tự bảng. Tạo ngữ cảnh xếp chồng cục bộ cho trận đấu bằng `isolation`. Hộp thoại gốc mở bằng `showModal()` nằm ở top layer của trình duyệt. Đặt phản hồi liên quan đến hộp thoại đang mở trong chính hộp thoại để người dùng có thể đọc khi nền bị vô hiệu.

[Hình đúng/sai · Độ sâu và vật liệu](../../design/tokens/index.html#vi-du-do-sau)

## 6. Màu và tương phản

Cặp chữ và nền đạt ít nhất **4,5:1** ở mọi cỡ trong bảng. Nét mang nghĩa, icon, chỉ báo focus và ranh giới điều khiển đạt ít nhất **3:1** so với mặt kề. Đo lại khi đổi nền, thay cách ghép lớp bán trong suốt hoặc đặt điều khiển trên ảnh. Cặp màu nhấn đi kèm hình, chữ hoặc vị trí để trạng thái đọc được cả khi mất màu. [WCAG 2.2 · Contrast Minimum và Non-text Contrast](https://www.w3.org/TR/WCAG22/#distinguishable)

| Token | Giá trị sRGB | Dùng với | Tương phản |
| --- | --- | --- | ---: |
| `color-page` | `#090E15` | Nền thân trang | `text` 17,78:1 |
| `color-surface` | `#101822` | Panel | `text` 16,41:1 |
| `color-raised` | `#16232F` | Nền nổi, nền thấp nhất cho các màu chữ dưới đây | `text` 14,67:1 |
| `color-field` | `#102027` | Sân, khu vực bao lưới | `text` 15,34:1 |
| `color-text` | `#EFF7F5` | Thông tin chính trên `raised` | 14,67:1 |
| `color-muted` | `#B2C5C9` | Chú giải trên `raised` | 8,91:1 |
| `color-subtle` | `#91A8B2` | Nhãn phụ và chữ placeholder trên `raised` | 6,42:1 |
| `color-divider` | `#334655` | Đường phân cách trang trí trên `raised` | 1,63:1 |
| `color-outline` | `#77928F` | Viền điều khiển trên `raised` | 4,78:1 |
| `color-accent` | `#70F0CA` | Hành động chính trên `raised`, nền nút chính | 11,41:1 trên `raised` |
| `color-focus` | `color-accent` | Vòng focus trên `raised` hoặc `field` | 11,41:1 / 11,93:1 |
| `color-on-accent` | `#061E18` | Chữ trên `accent` / `accent-hover` / `accent-pressed` | 12,44:1 / 13,98:1 / 9,60:1 |
| `color-accent-hover` | `#9CF8DB` | Nền nút chính khi trỏ, với `on-accent` | 13,98:1 |
| `color-accent-pressed` | `#50D6AF` | Nền nút chính khi nhấn, với `on-accent` | 9,60:1 |
| `color-success` | `#A8E89C` | Hoàn tất trên `raised` | 11,16:1 |
| `color-warning` | `#FFCD8F` | Cần xem lại trên `raised` | 10,93:1 |
| `color-danger` | `#FFA9A2` | Lỗi, thao tác phá hủy trên `raised` | 8,70:1 |
| `color-info` | `#A8CDFF` | Trợ giúp và thông báo trung tính trên `raised` | 9,76:1 |
| `color-opponent` | `#CBB9FF` | Vai đối thủ có nhãn trên `raised` | 9,06:1 |
| `color-scrim` | `rgb(9 14 21 / .76)` | Lớp che ngoài hộp thoại | Cặp chữ đo trên mặt hộp thoại đục |

[Hình đúng/sai · Màu ngữ nghĩa](../../design/tokens/index.html#vi-du-mau)

## 7. Icon, vùng chạm và trạng thái

| Vai trò icon | Ô hiển thị | Nét mục tiêu |
| --- | ---: | ---: |
| Đi kèm chú thích hoặc nhãn hẹp | `icon-small` 16 × 16 px | `stroke-icon-small` 1,5 px |
| Điều khiển thông thường | `icon-control` 20 × 20 px | `stroke-icon` 2 px |
| Điều hướng hoặc HUD | `icon-large` 24 × 24 px | `stroke-icon` 2 px |

- Dùng một họ nét bo đầu, `viewBox` 24 × 24, giữ nét thực tại kích thước vẽ bằng `vector-effect: non-scaling-stroke`. Bắt đầu với hình nằm trong vùng 18 × 18 đơn vị ở trung tâm. Cân quang học tối đa 1 đơn vị `viewBox` mỗi trục và ghi rõ khi sửa hình lệch trọng tâm. Đo ô icon tách với vùng nhấn.
- Vùng của nút, liên kết điều hướng, tab, ô nhập và điều khiển lá tối thiểu `hit-min` **44 × 44 CSS px**. Dùng `hit-comfort` 48 × 48 px cho hành động thường dùng bằng ngón cái. Cả hai mốc giữ sàn pixel khi người dùng giảm cỡ chữ và nới theo chữ lớn. Giữa hai vùng chạm độc lập chừa 8 px. Hàng tay bài chồng hình cần vùng chọn không chồng nhau hoặc danh sách chọn 44 px tương đương.
- Đặt tên cho icon mang nghĩa bằng chữ cạnh nó hoặc tên trợ năng. Icon trang trí có `aria-hidden`. Mọi điều khiển chính có trạng thái thường, trỏ, nhấn, focus và vô hiệu. Mẫu nút vô hiệu dùng mặt `raised` và `subtle`, nút đang xử lý báo trạng thái bằng chữ. Dùng vùng thông báo có thể đọc cho trạng thái trống, lỗi hoặc thành công. `Tab` đi theo thứ tự trực quan, `Enter`/`Space` kích đúng chức năng, `Esc` đóng lớp tạm và đưa focus về điểm mở khi vẫn thao tác được.

[Hình đúng/sai · Icon, vùng chạm và focus](../../design/tokens/index.html#vi-du-icon)

## 8. Kích thước lá và ảnh

Khung ngoài giữ `card-ratio` **59:86**. Bảng dùng kích thước chuẩn trước khi nghiêng hoặc xòe. Chiều cao tính bằng `rộng × 86 ÷ 59`. Lá đang chọn có thể nổi lên theo hiệu ứng, còn vùng chạm và bố cục bên cạnh giữ kích thước ổn định. [Thông số khung hiện có](../../design/CARD-SPEC.md)

| Ngữ cảnh | Token | Rộng × cao (CSS px, làm tròn hai chữ số) |
| --- | --- | ---: |
| Thumbnail khi xây bộ / lịch sử | `card-thumbnail` | 48 × 69,97 |
| Tay bài dưới 768 | `card-hand-compact` | 48 × 69,97 |
| Tay bài từ 768 | `card-hand` | 80 × 116,61 |
| Trên sân dưới 768 | `card-field-compact` | 44 × 64,14 |
| Trên sân từ 768 | `card-field` | 64 × 93,29 |
| Lưới kho dưới 768 | `card-catalog-compact` | 96 × 139,93 |
| Lưới kho từ 768 | `card-catalog` | 128 × 186,58 |
| Panel chi tiết | `card-detail` | 240 × 349,83 |
| Xem toàn màn và lộ lá mở pack | `card-full` | 336 × 489,76 |

- `max-inline-size: 100%` khi vùng chứa hẹp. Mở panel chữ ở cỡ `font-effect` để đọc thay vì dùng hình lá như đoạn văn. Ảnh minh họa giữ tỷ lệ nguồn rồi dùng khung cắt của renderer. Với thế thủ, quay cả lá quanh tâm.
- Dùng khung và icon tự vẽ dạng vector hoặc CSS. Đo kích thước ảnh sau crop và hiệu ứng phóng lớn nhất. Yêu cầu mỗi trục raster còn lại sau crop có ít nhất `ceil(kích thước CSS × DPR)` điểm ảnh nguồn. Ô art 320 × 320 CSS px cần ít nhất 640 × 640 ở DPR 2. Tải ảnh đúng độ phân giải hoặc đặt trần hiển thị theo nguồn. Soi chữ và cạnh lá tại DPR 1/1,5/2/3.

[Hình đúng/sai · Kích thước lá](../../design/tokens/index.html#vi-du-la) · [Độ nét ảnh](../../design/tokens/index.html#vi-du-net)

## 9. Chuyển động

| Mục đích | Token thời gian | Token easing |
| --- | --- | --- |
| Tắt chuyển động hoặc nhảy tới trạng thái cuối | `time-instant` 0 ms | `ease-linear` `linear` |
| Nút nhấn, phản hồi chạm | `time-press` 80 ms | `ease-enter` `cubic-bezier(.2, .75, .3, 1)` |
| Hover, focus hoặc đổi màu trạng thái | `time-feedback` 120 ms | `ease-enter` |
| Đóng lớp tạm | `time-exit` 160 ms | `ease-exit` `cubic-bezier(.4, 0, 1, 1)` |
| Mở menu hoặc hộp thoại | `time-enter` 200 ms | `ease-enter` |
| Lộ lá hoặc phản hồi nhóm nhỏ | `time-reveal` 320 ms | `ease-enter` |
| Một nhịp sự kiện đấu hoặc mở pack | `time-event` 480 ms | `ease-enter` vào, `ease-exit` ra |

Chuyển động thường dùng `opacity` và `transform`, hướng xuất phát từ đối tượng gây ra hành động. Nút bỏ qua chuyển ngay đến trạng thái đúng và mở lại quyền điều khiển. Khi `prefers-reduced-motion: reduce`, thời lượng trên giao diện về 0 ms, còn thông tin trạng thái và kết quả vẫn xuất hiện. `time-*-reference` dành cho bản minh họa tĩnh. Với Web Animations API, đọc token thời lượng MS đã áp dụng bằng `parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--md-time-enter'))` và đọc easing từ cùng nguồn.

[Hình đúng/sai · Chuyển động](../../design/tokens/index.html#vi-du-chuyen-dong)

## 10. Tiếng Việt trong giao diện

| Ngữ cảnh | Mẫu dùng |
| --- | --- |
| Tiêu đề, tab, nhãn | Viết hoa đầu câu và tên riêng. `Xây bộ bài`, `Chọn mục tiêu`, `Pha chính 1`. |
| Thao tác | Động từ + đối tượng, thường 2–5 từ. `Duyệt ảnh`, `Xuất kết quả`, `Kết thúc lượt`. |
| Hộp thoại | Nêu hành động hoặc hậu quả. `Bỏ bộ bài đang sửa?` với `Tiếp tục sửa` và `Bỏ bộ bài`. |
| Tin báo và lỗi | Nêu kết quả hoặc việc có thể làm tiếp. `Đã lưu bộ bài.` và `Mã phòng hết hạn. Xin mã mới rồi thử lại.` |
| Dấu và số | Nhãn và tiêu đề dùng cụm từ gọn. Câu hoàn chỉnh kết thúc bằng dấu chấm, câu hỏi có `?`. Dùng `…` cho trạng thái đang chạy và `1–9` cho khoảng. Dùng dạng `8.000 LP`, `2,5%`. |
| Thuật ngữ và tên riêng | Giữ `LP`, `ATK`, `DEF`, `Main Deck`, `Extra Deck`, `Pendulum`, `Link` và tên meme gốc. Dùng `mộ`, `tay bài`, `triệu hồi` nhất quán. |

Giữ dấu tiếng Việt nhất quán. Dùng một tên cho cùng một hành động ở tooltip, phím tắt và tên trợ năng. Tooltip bổ sung giải thích cho người đã đọc được nhãn. Mọi chữ khác cần thiết cho điều hướng, tác vụ hoặc trạng thái.

[Hình đúng/sai · Ngôn từ](../../design/tokens/index.html#vi-du-ngon-tu)

## 11. Áp dụng và kiểm mã nguồn

1. Nạp [tokens.css](../../design/tokens/tokens.css) trước CSS của trang. Dùng vai trò trực tiếp như `padding: var(--md-space-16)`, `border-radius: var(--md-radius-panel)`, `font: var(--md-font-body)` và `z-index: var(--md-layer-menu)`. Dùng các biến lưới đang có hiệu lực cho bố cục đáp ứng. Tệp chuẩn giữ biểu thức `@media` song song với ba token breakpoint vì media query chưa nhận `var()`.
2. Dùng các giá trị CSS mang tính cấu trúc như `0` để loại khoảng, `auto`, `none`, `inherit`, `currentColor`, `transparent`, phông và màu hệ thống ở chế độ tương phản cao, `fr`/`%` cho lưới linh hoạt. Viết vai trò token cho mọi quyết định kích thước cố định, màu, bo, nét, bóng và thời gian. Với tọa độ từ DOM, cắt ảnh hoặc nhập liệu, giữ phép tính bằng tỷ lệ hoặc đi qua một token đo có vai trò rõ. Đo kết quả trong trình duyệt.
3. Chạy `npm run design-lint`. Mỗi dòng có `tệp:dòng:cột`, nhóm quy tắc và giá trị nghi vấn. Mã ra `0` là sạch, `1` có vi phạm, `2` có lệnh sai hoặc lỗi phân tích nguồn. `npm run design-lint -- --report --summary` in bảng kiểm kê khi còn nợ đồng bộ. `--json` trả chi tiết dạng máy đọc, `--scope design/tokens` kiểm phạm vi riêng và các nguồn nó nạp.
4. Lệnh đọc nguồn CSS, HTML, TS/JS của `design/` và `src/ui/`, cùng CSS/HTML dưới `src/` và ở gốc. Nó kiểm khai báo, media/container query, `<style>`, `style=`, thuộc tính màu SVG nội tuyến, mẫu HTML/CSS trong TS/JS, cách gán `style` phổ biến và tham số Web Animations API nhìn thấy ở điểm gọi. Vi phạm trong fallback `var()` vẫn được đếm. Thư viện, ảnh, dữ liệu hiệu ứng và luật engine nằm ngoài nguồn giao diện này.
5. Tổng repo đếm mỗi cặp vị trí và quy tắc một lần. Mỗi trang cộng các tệp nó nạp qua CSS import, module và script nội tuyến. Hai trang dùng chung CSS sẽ cùng nhận ảnh hưởng của CSS đó. Mã sinh động khó quy về trang được kiểm khi có mẫu nhìn thấy trong nguồn. Chạy kiểm trình duyệt với đường dẫn và kích thước ở bảng dưới cho hình học thực, chữ tràn, tương phản thực tế và các giá trị do JS tính qua nhiều bước.

## 12. Đo và xem ảnh trong Edge

Microsoft Edge 158.0.4370.45 trên Windows. Ảnh trước là vùng tiêu đề và bộ lọc của `images-review.html`. Ảnh sau là màn hình mẫu `/tokens/` dùng cùng nhãn tìm, lọc và duyệt. Các số đo lấy từ hộp CSS trước khi chụp. Thanh cuộn dọc chiếm 15 px ở các khung desktop của máy kiểm.

| Khung nhìn (CSS px) | Lưới sau (cột / rãnh) | Lề trái trước → sau | Rộng thân trước → sau | Ảnh |
| --- | --- | ---: | ---: | --- |
| 1920 × 1080 | 12 / 24 px | 232,5 → 232,5 px | 1440 → 1440 px | [Trước](../../design/tokens/evidence/before-1920.webp) · [Sau](../../design/tokens/evidence/after-1920.webp) |
| 1440 × 900 | 12 / 24 px | 24 → 48 px | 1377 → 1329 px | [Trước](../../design/tokens/evidence/before-1440.webp) · [Sau](../../design/tokens/evidence/after-1440.webp) |
| 1280 × 800 | 12 / 24 px | 24 → 32 px | 1217 → 1201 px | [Trước](../../design/tokens/evidence/before-1280.webp) · [Sau](../../design/tokens/evidence/after-1280.webp) |
| 768 × 1024 | 8 / 16 px | 24 → 24 px | 705 → 705 px | [Trước](../../design/tokens/evidence/before-768.webp) · [Sau](../../design/tokens/evidence/after-768.webp) |
| 390 × 844 | 4 / 12 px | 12 → 16 px | 366 → 358 px | [Trước](../../design/tokens/evidence/before-390.webp) · [Sau](../../design/tokens/evidence/after-390.webp) |

- Ở cả năm khung, chiều cao nút, ô tìm và ô chọn từ **43 / 38 / 38 px** lên **44 / 44 / 44 px**. Ô tìm và ô chọn từ 13 px lên 16 px. Hai trường nằm chung hàng ở 768–1920 px, xuống hai hàng ở 390 px. Nút chính đổi bo 10 → 8 px để đồng bộ với hai trường. Vòng focus dày 2 px, cách mép 4 px. Lá mẫu đo 48 × 69,953 CSS px trong Edge, lệch 0,013 px so với tính toán 59:86 do đơn vị lẻ bố cục.
- Đã mở và xem ảnh của năm chiều rộng. Mẫu vừa khung cả ở [320 × 800](../../design/tokens/evidence/after-320.webp) và [844 × 390 nằm ngang](../../design/tokens/evidence/after-844.webp). Ở năm chiều rộng chính mẫu có 0 px tràn ngang ở DPR 1 và 2. Ảnh 390 × 844 CSS px ở DPR 2 có 780 × 1688 điểm ảnh. [Ảnh DPR 2](../../design/tokens/evidence/after-390-dpr2.webp) · [Ảnh khi font gốc 32 px](../../design/tokens/evidence/after-390-text200.webp)
- Đã đi qua liên kết bỏ qua điều hướng, mở và xác nhận hộp thoại bằng bàn phím. Esc trả focus về nút mở. Hộp thoại dùng 200 ms và về 0 ms với chế độ giảm chuyển động. Đã kiểm tên trường trong cây trợ năng và vòng focus lúc hộp thoại mở. [12 hình đối chiếu](../../design/tokens/evidence/rules-1440.webp) · [Hộp thoại 390 px](../../design/tokens/evidence/dialog-390.webp)
- Axe báo 0 vi phạm và 0 mục cần xem lại trên bảy khung nhìn của mẫu và hộp thoại ở 390 px. Khi giảm font gốc xuống 12 px, cả ba điều khiển mẫu vẫn cao 44 px. [Số đo Edge](../../design/tokens/evidence/measurements.json)

## Kiểm kê vi phạm hiện hữu

Lượt ngày 03/12/2026 trên cây làm việc tại `beb1c68`, gồm các sửa đổi giao diện đang chạy song song. `npm run design-lint -- --report --summary` đọc **110 tệp**, quy nguồn về **30 trang HTML**, ghi **5.413 chẩn đoán nguồn duy nhất**, trong đó **104** chưa quy về trang và **0** lỗi phân tích. Chế độ nghiêm trả mã 1 cho tập vi phạm này. Trang token đạt **0**. Các trang hiện hữu được đồng bộ ở Task 22.

| Trang | Tệp nguồn quy được | Vi phạm theo trang |
| --- | ---: | ---: |
| `design/card-qa.html` | 16 | 498 |
| `design/catalog.html` | 17 | 582 |
| `design/creator.html` | 13 | 678 |
| `design/deck.html` | 17 | 687 |
| `design/duel.html` | 19 | 1496 |
| `design/economy/index.html` | 18 | 1000 |
| `design/frames.html` | 16 | 525 |
| `design/fx/index.html` | 16 | 1203 |
| `design/gacha/index.html` | 20 | 996 |
| `design/home.html` | 15 | 683 |
| `design/images-review.html` | 8 | 421 |
| `design/index.html` | 14 | 481 |
| `design/play.html` | 21 | 2014 |
| `design/qa.html` | 13 | 482 |
| `design/text-audit.html` | 16 | 470 |
| `design/tokens/index.html` | 4 | 0 |
| `design/v2/card.html` | 4 | 362 |
| `design/v2/deck.html` | 4 | 362 |
| `design/v2/duel.html` | 5 | 501 |
| `design/v2/index.html` | 4 | 365 |
| `design/v2/moodboards/archive.html` | 4 | 223 |
| `design/v2/moodboards/broadcast.html` | 4 | 230 |
| `design/v2/moodboards/print.html` | 4 | 232 |
| `design/v2/pack.html` | 4 | 362 |
| `design/v3/deck.html` | 15 | 881 |
| `design/v3/duel.html` | 18 | 1140 |
| `design/v3/index.html` | 15 | 881 |
| `design/v3/moodboard.html` | 15 | 611 |
| `design/v3/pack.html` | 15 | 885 |
| `index.html` | 1 | 0 |
