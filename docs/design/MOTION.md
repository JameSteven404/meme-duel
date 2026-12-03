# Chuyển động trên sân Hố Ghim

Mở [Sân đấu v3](../../design/v3/duel.html), chọn **Thử hiệu ứng**, rồi chọn một trong 27 cảnh. Mỗi nút nạp lại tình huống mẫu để có thể diễn lặp. **Xem chuỗi** mở hai lá đang chờ giải. Các nút pha và **Kết thúc lượt** đổi trạng thái trực tiếp trên sân. Âm thanh mặc định tắt và có thể bật trong cùng cụm thao tác.

## Nguyên tắc hình ảnh

1. **Xác định nguồn, hướng và đích.** Đo tâm và kích thước lá, ô, chồng bài và LP sau phép chiếu CSS. Chuyển các điểm về cùng hệ tọa độ của sân. Vệt sáng cùng trục với hành động. Lá ngừng bay tại tọa độ của mặt lá thực và trạng thái cuối xuất hiện tại đó.
2. **Một sự kiện có một điểm nhìn.** Rút bài, đặt quái, kích hoạt và phá hủy diễn gần ô liên quan. Sáu cơ chế triệu hồi mở ấn ở tâm sân, gom nguyên liệu, lộ lá và hạ lá. Lớp tối phủ vùng ảnh của sân. Bảng LP, tên sân, pha và nút bỏ qua vẫn đọc được.
3. **Hình học và màu báo cùng một sự kiện.** Xoáy Dung hợp, ấn hai tam giác Nghi lễ, vòng trục Synchro, quỹ đạo Xyz, cung Pendulum và mũi tên Link có hình riêng. Màu lấy từ token. Hiệu ứng vẽ bằng Canvas/CSS, lá dùng bộ dựng của Meme Duel và tiếng được tổng hợp bằng Web Audio.
4. **Giữ điều khiển và trạng thái nhất quán.** Nút **Bỏ qua** hoặc Esc kết thúc chuyển động và tiếng của cảnh. Mọi thay đổi ở đích vẫn thực hiện một lần, kể cả khi đang gom nguyên liệu, đang giảm LP hoặc mới giải một mắt xích. Chế độ giảm chuyển động áp dụng trạng thái cuối với 0 ms. Đổi kích thước cửa sổ hoặc chuyển sang thẻ khác trong lúc diễn cũng đưa cảnh tới đích.

Tham chiếu nội bộ gồm [nghiên cứu hoạt ảnh](../../design/fx/RESEARCH.md), [đối chiếu chất sân](MD-FEEL.md) và [quy chuẩn giao diện](STANDARDS.md#9-chuyển-động). Phần phát và kết thúc dùng [Web Animations](https://www.w3.org/TR/web-animations-1/#canceling-an-animation) và sở thích [giảm chuyển động](https://www.w3.org/TR/mediaqueries-5/#prefers-reduced-motion) của trình duyệt.

## Thời gian và quỹ đạo của từng cảnh

Bảng ghi thời gian danh định. Các đoạn ghi cùng một nhịp chạy song song. Cột **Nhanh** ghi trạng thái thấy được khi bỏ qua hoặc bật giảm chuyển động. Tất cả các cảnh đều về trạng thái đó trong 0 ms thời gian hoạt ảnh. [Token thời gian, easing và màu](../../design/tokens/tokens.css)

| Nhịp | Thời gian | Easing |
| --- | ---: | --- |
| Nhấn và lệch đáp Pendulum | 80 ms | Bắt đầu, cubic-bezier(.2,.75,.3,1) |
| Lộ mặt cuối khi rút | 120 ms | Bắt đầu |
| Nửa lật đầu | 160 ms | Rời, cubic-bezier(.4,0,1,1) |
| Tiếp đất, vào lớp tạm | 200 ms | Bắt đầu hoặc Tuyến tính, linear |
| Thay mặt, đánh, vỡ, đưa lá đi | 320 ms | Theo từng cảnh |
| Gom nguyên liệu, LP, lượt, kết quả | 480 ms | Bắt đầu hoặc Tuyến tính |

| Cảnh | Thời lượng và easing | Đường đi, ánh sáng và hạt | Tín hiệu âm thanh khi bật | Nhanh, trạng thái cuối |
| --- | --- | --- | --- | --- |
| [Rút bài](../../design/shots/v3/motion/draw-1440.webp) | 200 + 120 + 200 = **520 ms**, Bắt đầu, ấn Tuyến tính | Mặt lưng từ tâm Bộ tới tay bài, lật 90° ở đích rồi lộ mặt. Vệt lam, 6 hạt ở đích. | Tiếng giấy vút cao. | Tay có 6 lá, Bộ 30 → 29. |
| [Triệu hồi thường](../../design/shots/v3/motion/summon-1440.webp) | 320 + 200 = **520 ms**, Bắt đầu, ấn Tuyến tính | Cheems đi từ tay tới Quái 1, điểm giữa nâng 24 px, khép góc về thế công. Ấn ngọc với 12 hạt khi đáp. | Tiếng đặt trầm và hai nốt ngân lên. | Cheems ngửa ở Quái 1, tay bớt một lá. |
| [Đặt quái úp](../../design/shots/v3/motion/set-1440.webp) | 320 + 200 = **520 ms**, Bắt đầu, ấn Tuyến tính | Mặt lưng đi từ tay và hạ ngang 90°. Vệt vàng nhẹ, 4 hạt. | Một tiếng đặt ngắn, hạ tông. | Một lá úp ngang ở Quái 1. |
| [Triệu hồi lật](../../design/shots/v3/motion/flip-1440.webp) | 160 + 200 = **360 ms**, Rời → Bắt đầu, ấn Tuyến tính | Nâng 12 px, xoay Y tới 90°, đổi mặt, trở về từ −90°. Nhịp cuối có 8 hạt vàng. | Một tiếng lật và một nốt xác nhận. | Cheems ngửa ở thế tấn công. |
| [Triệu hồi đặc biệt](../../design/shots/v3/motion/special-1440.webp) | 320 + 200 = **520 ms**, Bắt đầu, cột và ấn Tuyến tính | Toang rồi trở lại từ Mộ, điểm giữa nâng 48 px. Cột lam cao 2,8 lần bề rộng lá và 12 hạt tại Quái 2. | Tiếng lên cao hai lớp. | Mộ của bạn 2 → 1, Toang rồi ở Quái 2. |
| [Dung hợp](../../design/shots/v3/motion/fusion-1440.webp) | 480 + 320 + 320 + 200 = **1320 ms**, vật liệu và ấn đáp Tuyến tính, các lớp Bắt đầu/Rời | Hai lá vòng vào xoáy tím–đồng. Thì? :) lộ ở tâm rồi đáp. 12 hạt. | Hai cao độ hội về cùng nốt. | Thì? :) trên sân, hai nguyên liệu xuống Mộ. |
| [Nghi lễ](../../design/shots/v3/motion/ritual-1440.webp) | **1320 ms**, cùng nhịp Dung hợp | Phép và hai lá chìm qua đáy ấn lam, hai tam giác và 12 dấu. Cột sống của team xuất hiện rồi hạ. 12 hạt. | Tiếng trầm kéo và chuông. | Cột sống của team trên sân, Mộ tăng 3. |
| [Synchro](../../design/shots/v3/motion/synchro-1440.webp) | **1320 ms**, cùng nhịp Dung hợp | Tuner và quái đi vào trục vòng từ phía trên. Mẫu Tuner cấp 1, tổng cấp 8. Vòng lục và 12 hạt khi đáp. | Ba nốt nối tiếp đi lên. | Toang Toàn Tập trên sân, hai nguyên liệu xuống Mộ. |
| [Xyz](../../design/shots/v3/motion/xyz-1440.webp) | **1320 ms**, cùng nhịp Dung hợp | Hai lá cấp 4 cắt qua hai phía của quỹ đạo vàng vào tâm tối. Đông như kiến đáp và phát 12 hạt. | Tiếng nền hạ tông và quét cao xuống. | Đông như kiến có 2 nguyên liệu Xyz. |
| [Pendulum](../../design/shots/v3/motion/pendulum-1440.webp) | 480 + 320 + 400 + 200 = **1400 ms**, như Dung hợp, con lắc Tuyến tính | Hai Scale 2/8 nối với tâm. Con lắc qua 37°, −32°, 17°, 0°. Hai lá lộ cạnh nhau rồi đáp hai ô, lệch 80 ms. Mỗi ô 12 hạt. | Hai nốt đối đáp lên–xuống. | Scale còn trên sân, Cheems và 6-7 ở hai ô quái. |
| [Link](../../design/shots/v3/motion/link-1440.webp) | **1320 ms**, cùng nhịp Dung hợp | Bốn nguyên liệu đổi trục về mạch bát giác. Thắp bốn mũi tên góc của lá Link rồi hạ xuống Extra phải. 12 hạt. | Ba xung điện tăng cao độ. | Hội Đồng Không Ai Hỏi ở Extra phải, Mộ tăng 4. |
| [Kích hoạt Phép](../../design/shots/v3/motion/spell-1440.webp) | **320 ms**, Tuyến tính | Lá nâng tới 1,38×, vệt chéo quét ngang, về ô. Màu ngọc, 8 hạt. | Tiếng ngân đi lên. | Phép ngửa tại ô đã kích hoạt. |
| [Kích hoạt Bẫy](../../design/shots/v3/motion/trap-1440.webp) | 360 + 320 = **680 ms**, như lật và kích hoạt | Lật lá úp, vệt tím quét tại ô. 8 hạt lúc lật và 8 hạt lúc kích hoạt. | Tiếng lật rồi hai xung trầm. | Bẫy phản công ngửa tại ô đã kích hoạt. |
| [Xếp chuỗi](../../design/shots/v3/motion/chain-add-1440.webp) | 2 × 320 = **640 ms**, Tuyến tính, vệt nối Bắt đầu | Đặt huy hiệu 1 rồi 2, nối hai nguồn bằng vạch mắt xích. 6 hạt mỗi dấu. | Hai nốt kim loại cho mỗi mắt. | Hai số còn trên lá. |
| [Giải chuỗi](../../design/shots/v3/motion/chain-resolve-1440.webp) | 2 × 320 = **640 ms**, Tuyến tính | Ấn 2 rồi 1 nở và tan tại ô. 12 mảnh sáng mỗi mắt. | Cặp nốt hạ nhanh theo mắt đang giải. | Phép bị vô hiệu và cả hai lá vào Mộ. |
| [Tấn công](../../design/shots/v3/motion/attack-1440.webp) | **320 ms** cho cú lao, Tuyến tính. Cảnh đầy đủ **1640 ms** | Lùi 14% trục, lao tới 74%, khựng khoảng 61 ms, rồi về ô. Vệt vàng chạy cùng hướng. Va chạm, LP và phá hủy tiếp nối. | Tiếng vút trước va chạm. | LP đối thủ 7400 → 6900, Vô tri vào Mộ. |
| [Trúng đòn](../../design/shots/v3/motion/impact-1440.webp) | 320 ms, Bắt đầu. LP song song 480 ms, Tuyến tính | Mục tiêu lệch ±4 px và xoay +7°/−4°. Số −500 tại đích, 14 mảnh đỏ tản tại chỗ va. | Hai lớp chạm trầm và tín hiệu mất LP. | LP đối thủ 6900, lá vẫn ở ô trong cảnh va chạm riêng. |
| [Phá hủy](../../design/shots/v3/motion/destroy-1440.webp) | 320 + 320 + 200 = **840 ms**, Bắt đầu → Rời → Tuyến tính | Tách lá thành 4 mảnh tại ô, tỏa 16 mảnh sáng vàng. Phần còn lại rút về Mộ và tan. | Tiếng rạn và tiếng rơi trầm. | Ô đích trống, Mộ đối thủ 3 → 4. |
| [Đưa xuống Mộ](../../design/shots/v3/motion/grave-1440.webp) | 320 + 200 = **520 ms**, Rời → Tuyến tính | Lá đi nguyên mặt từ ô vào Mộ, thu tới 35% bề rộng. Vệt lam, 12 hạt. | Tiếng rơi hạ tông. | Mộ của bạn 2 → 3. |
| [Loại bỏ](../../design/shots/v3/motion/banish-1440.webp) | 320 + 320 = **640 ms**, Rời → Tuyến tính | Lá nghiêng 25° giữa đường, thu về 35%. Tám mảnh tím và hình thoi 24 px ở vùng Loại bỏ. | Hai nốt hút xuống. | Vùng Loại bỏ của bạn 1 → 2. |
| [Đổi thế](../../design/shots/v3/motion/position-1440.webp) | **320 ms**, Bắt đầu | Xoay tại tâm theo tư thế ngửa dọc → ngửa ngang 90°. Mặt lá là tín hiệu chính, lượng hạt bằng 0. | Tiếng xoay thấp và ngắn. | Lá ở thế phòng thủ, số ATK/DEF vẫn đọc được. |
| [Mất LP](../../design/shots/v3/motion/lp-loss-1440.webp) | **480 ms**, Tuyến tính | Nhãn đỏ −500 LP cạnh đúng bảng, thanh thu xét theo 8000 LP. Số đi tối đa 12 bước. Lượng hạt bằng 0. | Một nốt đi xuống. | LP đối thủ 7400 → 6900. |
| [Hồi LP](../../design/shots/v3/motion/lp-gain-1440.webp) | **480 ms**, Tuyến tính | Nhãn xanh +800 LP, thanh mở rộng, số đi tối đa 12 bước. Lượng hạt bằng 0. | Hai nốt đi lên. | LP của bạn 6100 → 6900. |
| [Chuyển pha](../../design/shots/v3/motion/phase-1440.webp) | **320 ms**, Tuyến tính | Nhãn pha ngang tâm −12% → 0 → +9% bề rộng và mờ. Lượng hạt bằng 0. | Hai nốt ngắn từ thấp lên cao. | Pha Chiến hiện ở vòng pha, trên sân và vùng trạng thái. |
| [Đổi lượt](../../design/shots/v3/motion/turn-1440.webp) | **480 ms**, Tuyến tính | Dải lượt đi cùng trục ngang với pha, chữ 20/28 px, màu phe hiện tại. Lượng hạt bằng 0. | Hai nốt trầm xác nhận lượt mới. | Lượt 6 của đối thủ, pha Rút, đổi dấu phe hoạt động. |
| [Thắng](../../design/shots/v3/motion/win-1440.webp) | **480 ms**, bảng Bắt đầu, ấn Tuyến tính | Kết quả nổi tại 48% chiều cao sân, 0,91 → 1 lần. 24 hạt vàng sau bảng. | Ba nốt đi lên. | Đối thủ 0 LP, bảng **Bạn thắng** giữ lại. |
| [Thua](../../design/shots/v3/motion/lose-1440.webp) | **480 ms**, bảng Bắt đầu, ấn Tuyến tính | Cùng vị trí bảng thắng, viền tím và 8 hạt. | Hai nốt hạ thấp. | Bạn 0 LP, bảng **Bạn thua** giữ lại. |

Đường kính ấn lớn lấy 71% cạnh ngắn của vùng sân. Lá giữa ấn rộng 35% đường kính, tối đa 240 CSS px theo token chi tiết. Ở Pendulum, hai tâm lá cách 104% bề rộng lá. Tay bài dịch về vị trí mới trong 200 ms khi số lá đổi.

## Đối chiếu ảnh trong Edge

Ảnh lấy từ Microsoft Edge 158.0.4370.45 trên Windows, DPR 2. Ảnh sân chụp toàn trang. Ảnh hiệu ứng dừng đồng hồ Web Animations ở một nhịp tiêu biểu. Dãy ảnh trong bảng thời gian bao phủ cả 27 cảnh. Dãy dưới đối chiếu bố cục và cách vào các cảnh ở mỗi chiều rộng.

| Khung nhìn CSS | Vùng sân CSS | Rộng hộp thử | Rộng lá giữa ấn | Ảnh |
| --- | ---: | ---: | ---: | --- |
| 1920 × 1080 | 1345 × 1018 | 768 px | 240 px | [Trước](../../design/shots/v3/motion/before-1920.webp) · [Sau](../../design/shots/v3/motion/after-1920.webp) · [Hộp thử](../../design/shots/v3/motion/menu-1920.webp) · [Lộ lá](../../design/shots/v3/motion/fusion-1920.webp) |
| 1440 × 900 | 976,36 × 838 | 768 px | 208,24 px | [Trước](../../design/shots/v3/motion/before-1440.webp) · [Sau](../../design/shots/v3/motion/after-1440.webp) · [Hộp thử](../../design/shots/v3/motion/menu-1440.webp) · [Lộ lá](../../design/shots/v3/motion/fusion-reveal-1440.webp) |
| 1280 × 800 | 867,88 × 738 | 768 px | 183,39 px | [Trước](../../design/shots/v3/motion/before-1280.webp) · [Sau](../../design/shots/v3/motion/after-1280.webp) · [Hộp thử](../../design/shots/v3/motion/menu-1280.webp) · [Lộ lá](../../design/shots/v3/motion/fusion-1280.webp) |
| 768 × 1024 | 586,38 × 962 | 720 px | 145,62 px | [Trước](../../design/shots/v3/motion/before-768.webp) · [Sau](../../design/shots/v3/motion/after-768.webp) · [Hộp thử](../../design/shots/v3/motion/menu-768.webp) · [Pendulum](../../design/shots/v3/motion/pendulum-768.webp) |
| 390 × 844 dọc | 366 × 540,16 | 352 px | 90,95 px | [Trước](../../design/shots/v3/motion/before-390.webp) · [Sau](../../design/shots/v3/motion/after-390.webp) · [Hộp thử](../../design/shots/v3/motion/menu-390.webp) · [Pendulum](../../design/shots/v3/motion/pendulum-390.webp) |
| 844 × 390 ngang | 658 × 345 | 768 px | 85,73 px | [Trước](../../design/shots/v3/motion/before-844.webp) · [Sau](../../design/shots/v3/motion/after-844.webp) · [Hộp thử](../../design/shots/v3/motion/menu-844.webp) · [Pendulum](../../design/shots/v3/motion/pendulum-844.webp) |

- **Tập trung điều khiển.** Hộp thử gom 27 nút vào 5 nhóm. Chữ nút 14/20 CSS px, bo 8 px, khe 8 px. Ở 844 × 390, chiều cao tối thiểu của cụm nút mới là 44 px, tăng 14 px so với nút cũ cao 30 px. Ở 390 × 844, toàn trang sân cao 870 px, giảm 32 px. Hộp thử dọc và ngang cuộn trong chính hộp thoại. [Trước ở 844](../../design/shots/v3/motion/before-844.webp) · [Sau ở 844](../../design/shots/v3/motion/after-844.webp) · [Hộp thử ở 390](../../design/shots/v3/motion/menu-390.webp)
- **Tay bài ở tablet.** Ở 768 × 1024, hộp tay bài co từ 487,81 × 159,70 xuống 340 × 116,61 CSS px. Hộp tay và hộp LP còn giao 29,14 px theo trục ngang. LP nằm trên lớp HUD và vẫn đọc được. [Trước](../../design/shots/v3/motion/before-768.webp) · [Sau](../../design/shots/v3/motion/after-768.webp)
- **Chuyển động sát lá.** Triệu hồi thường cho một bản lá bay từ tay tới Quái 1. Đòn đánh cho lá lao dọc vệt chém, rồi đổi LP và đánh dấu điểm va. Phá hủy tách bốn mảnh trước khi hạ phần còn lại về Mộ. [Triệu hồi trước](../../design/shots/v3/motion/before-summon-1440.webp) · [Triệu hồi sau](../../design/shots/v3/motion/summon-1440.webp) · [Đánh trước](../../design/shots/v3/motion/before-attack-1440.webp) · [Đánh sau](../../design/shots/v3/motion/attack-1440.webp) · [Va chạm](../../design/shots/v3/motion/attack-impact-1440.webp) · [Phá hủy trước](../../design/shots/v3/motion/before-destroy-1440.webp) · [Phá hủy sau](../../design/shots/v3/motion/destroy-1440.webp)
- **Đọc chuỗi ở cả hai nhịp.** Số 48 × 48 CSS px hiện tại tâm ô đang giải, mắt 2 đi trước mắt 1. Xếp chuỗi vẽ đường nối từ ô gốc đến ô đáp. [Trước](../../design/shots/v3/motion/before-chain-1440.webp) · [Xếp](../../design/shots/v3/motion/chain-add-1440.webp) · [Giải mắt 2](../../design/shots/v3/motion/chain-resolve-1440.webp) · [Giải mắt 1](../../design/shots/v3/motion/chain-resolve-1-1440.webp)
- **Hai Scale và hai đích Pendulum.** Giữ số tại hai ô Scale trong lúc con lắc chuyển động. Lá thứ hai đáp muộn hơn 80 ms. [Gom ở 1440](../../design/shots/v3/motion/pendulum-gather-1440.webp) · [Lộ ở 1440](../../design/shots/v3/motion/pendulum-1440.webp) · [Trạng thái cuối ở 390 với giảm chuyển động](../../design/shots/v3/motion/reduced-pendulum-390.webp)

## Kiểm bản Pages và đo Performance

Chạy 27 cảnh ở mỗi khung trên bằng bản Pages local, một lượt thường ở DPR 2 và một lượt giảm chuyển động ở DPR 1. Cả 324 lượt đều có trạng thái cuối đúng và lớp ảnh tạm rỗng. Cùng cấu hình mở thêm trang chủ, xây bộ, mở pack và bảng chất liệu. Các lần mở có 0 cuộn ngang cấp tài liệu, 0 lỗi JavaScript và 0 phản hồi HTTP thất bại. Kích thước đo theo Edge desktop mô phỏng viewport điện thoại.

Ở 390 px, nút **Bỏ qua** đo 80,64 × 44 CSS px. Đã thử chạm, Esc, xoay sang 844 × 390 giữa lúc Pendulum hạ lá, và bật giảm chuyển động giữa lúc mất LP. Chuỗi vẫn đi hết 2 → 1, đòn đánh trừ 500 LP đúng một lần, kết quả thắng giữ đến khi đặt lại. Focus quay về nút mở khi cảnh kết thúc. Đã kiểm Tab/Enter, kết thúc lượt, nút pha, xem chuỗi, và bật/tắt tín hiệu âm thanh. Axe kiểm riêng hộp thử cho 12 quy tắc đạt và 0 vi phạm. [Hộp ở 320 CSS px](../../design/shots/v3/motion/menu-320.webp) · [Hộp ở cỡ chữ 200%](../../design/shots/v3/motion/menu-390-text200.webp)

Ở 320 px, nút **Đóng** đo 62,38 × 44 CSS px. Khi tăng chữ 200% ở 390 px, nút đo 122,73 × 88 CSS px và chuyển xuống dưới tiêu đề. Tiêu đề ngắt theo từ thành hai dòng, **Đóng** vẫn một dòng và hộp thử rộng 318 px bên trong, bằng chiều rộng cuộn.

Bảng ghi khoảng cách giữa các callback khung bằng requestAnimationFrame, trong lượt phát 27 cảnh có thu trace bằng Edge DevTools Protocol. Các số gồm nhịp dựng cảnh sau khi đóng hộp thử và chuyển từ cảnh này sang cảnh khác. CPU 1×, DPR 2, phát ở tốc độ thường. Ảnh tạm dừng được chụp ở lượt riêng. [Cách đọc Frames trong Edge DevTools](https://learn.microsoft.com/en-us/microsoft-edge/devtools/performance/reference#analyze-frames-per-second-fps)

| Khung nhìn CSS | FPS trung bình | P95 | Khung >25 ms | Tác vụ ≥50 ms | Nhịp chậm nhất |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1920 × 1080 | 58,34 | 16,8 ms | 11 | 3 | 183,3 ms |
| 1440 × 900 | 58,99 | 16,8 ms | 11 | 3 | 100 ms |
| 1280 × 800 | 59,72 | 16,8 ms | 5 | 1 | 50 ms |
| 768 × 1024 | 59,72 | 16,8 ms | 5 | 1 | 50 ms |
| 390 × 844 | 59,58 | 16,8 ms | 7 | 2 | 50,1 ms |
| 844 × 390 | 59,77 | 16,8 ms | 5 | 0 | 33,3 ms |

Giữ nguyên DOM của lá và chồng bài khi dữ liệu giống nhau, gom các phép đo vị trí, và giới hạn lớp raster ấn lớn ở 1,25×. Lượt thu trace 1920 sau tối ưu giảm từ 10 xuống 3 tác vụ ≥50 ms. Trung bình lượt có trace vẫn dưới 60 FPS. [Số đo gốc](../../design/shots/v3/motion/measurements.json)

Đo riêng phần đang diễn của Rút bài, Dung hợp, Pendulum, Link, Tấn công và Giải chuỗi, sau một lượt làm nóng, cho **59,58–59,86 FPS** ở sáu khung. P95 vẫn là 16,8 ms. Lượt này tránh chi phí ghi trace và thời gian mở hộp chọn. [Số đo theo từng khung](../../design/shots/v3/motion/measurements.json)

Vite có thể thu gọn 480 ms thành .48 s trong CSS Pages. Bộ đọc token chuẩn hóa cả hai đơn vị sang ms trước khi truyền cho Web Animations. Bài kiểm Edge dưới đây xác nhận trực tiếp nhịp gom 480 ms và mở lớp tối 200 ms rồi thử bỏ qua, tấn công, giảm chuyển động và tăng chữ tới 200%.

```powershell
npx vite preview --config vite.pages.config.ts
node design/v3/motion-qa.mjs http://localhost:4173/meme-duel/v3/duel.html
```

Phần này hoàn chỉnh cho sân mẫu v3. Sự kiện vào bộ phát đến từ các tình huống mẫu. Bố cục chung của v3, kể cả vị trí LP so với tay bài, thuộc lượt soát giao diện tiếp theo.
