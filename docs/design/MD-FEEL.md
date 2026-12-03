# Hố Ghim v3 · Nghiên cứu cảm giác đấu bài

Sân là vật thể lớn nhất trên màn hình. Hai người ngồi ở hai đầu, lá bài giữ đủ khung và một nước đi có điểm xuất phát, điểm chạm, kết quả. Đây là ba quyết định chính để đưa Meme Duel trở lại cảm giác đấu bài. Hố Ghim dùng [lore Kho Lưu Truyền](LORE.md) làm bối cảnh cho phiến đá, ấn ghim, vệt mực và hai hội đối đầu.

## Khung hình tham chiếu

- **A · Sân đá, khung đọc và đòn đánh.** Ảnh 1920 × 1080 do KONAMI cung cấp trên Steam. Khung đọc Prank-Kids Rocksies mở bên trái, hai góc có LP, phía dưới là ba lá tay và một đòn xanh đang chạm mục tiêu. [Ảnh gốc A](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1449850/ss_f4e2257edc1cb8093f1f0b40d7daf96211405f90.jpg) · [Trang phát hành](https://store.steampowered.com/app/1449850/YuGiOh_Master_Duel/)
- **B · Mặt bàn kim loại và đường đánh.** Ảnh báo chí 16:9 của bản phát triển. Có gờ đồng, rãnh trên kim loại, khe Extra và vệt xanh từ Knightmare Phoenix đến quái mục tiêu. Dùng ảnh này để đối chiếu chất liệu và hướng chuyển động. [Ảnh gốc B](https://mnd-assets.mynewsdesk.com/image/upload/c_fill%2Cdpr_auto%2Cf_auto%2Cg_auto%2Cq_auto%3Agood%2Cw_1782/imhamy2ryfgtayqmfieb)
- **C · Tay bài nhấc và chỉ số trên lá.** Ảnh chụp trận của tác giả bài review. Pot of Duality ở cao hơn các lá cạnh khoảng 70 px, cùng một khung ảnh có ô ATK/DEF ở sân và thông tin đọc bên trái. [Ảnh gốc C](https://noisypixel.net/wp-content/uploads/2022/01/MD-Screenshot-2.jpg)
- **D · Video gameplay và âm thanh.** Trailer tiếng Anh trên Steam cho thấy chain khoảng 0:45, đánh trực tiếp 0:55, hướng dẫn đánh quái 2:05–2:10 và mở pack 2:45–2:55. Academy có phần vùng sân ở 2:04 và thực hành ở 4:40. Đội phát triển ghi mục tiêu 4K để đọc lá trên sân và nghe âm thanh sự kiện. [Trailer KONAMI trên Steam](https://cdn.akamai.steamstatic.com/steam/apps/256875527/movie480.webm) · [Các video Tutorial](https://www.konami.com/yugioh/masterduel/us/en/#tutorial) · [Academy](https://www.youtube.com/watch?v=qWgb9dDKt_c&t=280s) · [KONAMI](https://www.konami.com/yugioh/masterduel/us/en/message/)

Tỉ lệ dưới đây là ước lượng từ các khung hình 16:9. W và H là chiều rộng và chiều cao của khung hình. Màu mô tả theo ảnh quan sát, thay đổi theo loại sân và sự kiện. Danh mục sân ghi thêm các biến thể. [Duel Field trên Yugipedia](https://yugipedia.com/wiki/List_of_Yu-Gi-Oh%21_Master_Duel_accessories/Duel_Field)

| Thành phần | Quan sát trong nguồn | Cách thể hiện tại Hố Ghim |
| --- | --- | --- |
| Phối cảnh | Vùng chơi chính trong A khoảng x 21–80% W, y 12–88% H. Mép xa rộng khoảng 3/4 mép gần khi bỏ các chồng bài bên hông. B cho thấy bậc cạnh và bóng dưới chồng bài, nên ô trống vẫn có cao độ. | Một phiến bazan nghiêng bằng CSS perspective với nhiều lớp chân đế. Các vùng của hai bên và hai ô Extra Monster nằm trên cùng mặt phẳng. Sảnh cột, bóng tiếp xúc và chân bàn tách nền, mặt bàn và lá. |
| Lá trên sân | Bề rộng một lá trong A khoảng 5–6% W, chiều cao 10–15% H tùy hàng và tư thế. Màu khung cam, xanh, tím nhận diện loại ngay cả khi dòng hiệu ứng quá nhỏ. ATK/DEF nổi trên phần nền tối cạnh lá. | Vẽ nguyên lá bằng `renderCard` ở tay và sân, gắn tên truy cập và chỉ số tách khỏi chữ in. Dùng viền vàng của Hố Ghim để chọn. Lá úp dùng ấn ghim riêng. |
| Tay bài | Ba lá của A chiếm khoảng 21% W từ x 39–61% và hiện ở 15% H cuối. Pot of Duality trong C dịch lên khoảng 6–7% H so với lá kế. Đối thủ để lộ số lá bằng mặt lưng. | Tay bài dưới tâm bàn, xoè 5 lá quanh cạnh dưới. Hover và focus nâng lá, chạm mở bảng đọc. Tay đối thủ ở cạnh xa, úp cả bốn lá mẫu. |
| LP và avatar | Cụm trên phải ở x 79–99% W, y 1–12% H và cụm dưới trái ở x 1–21% W, y 88–99% H trong A. Số trắng lớn, viền phe đỏ và xanh, avatar đa giác. | Đặt phù hiệu hai hội ở góc đối diện, kèm tên, LP lớn và thanh mức. Màu đồng hồng ở Đội Đảo Băng, ngọc sáng ở Hội Gác Cổng. |
| Pha và kết lượt | Con dấu tròn trong A rộng 8% W và cao 13% H ở mép phải sân. B thấy vòng kim loại vàng và chữ pha trên nền đen. Pha đổi khi người chơi gửi lựa chọn. | Đĩa sáu mốc `Rút · Chờ · Chính 1 · Chiến · Chính 2 · Kết` có tâm ghi lượt và pha, chọn pha theo kịch bản và có nút Kết thúc lượt riêng. |
| Khung đọc | A và C có khung trái gần 20% W × 67% H, nền tối, tên và loại nhuộm theo lá. Mặt lá thu nhỏ và chữ hiệu ứng cỡ lớn cùng xuất hiện. | Khung trái giữ mặt lá và hiệu ứng từ mẫu. Chữ hiệu ứng tối thiểu 15 px, màu ngà. Điện thoại dùng bảng đọc khi chạm, giữ mặt bàn cho trận. |
| Chain | D khoảng 0:45 dùng số xanh sáng gắn ở mép hai lá nổi và nét nối trong lúc cả sân hạ sáng. Số trên lá tiền cảnh rộng khoảng 3–4% W. Thứ tự giải quyết bắt đầu từ mắt cuối. | Hai vòng đánh số gắn ở hai lá liên quan. Người xem có thể mở chuỗi rồi chạy lần lượt 2 → 1. Thẻ nguồn, tên và trạng thái được đọc song song với tín hiệu màu. [Rulebook KONAMI](https://www.yugioh-card.com/en/rulebook/) |
| Chất liệu và ánh sáng | Khoảng 60–75% W ở tâm A/B có bề mặt nhìn được. A dùng đá ngà, rêu và ánh xanh sống động. B dùng gờ đồng, bạc xước, khe phát sáng lạnh và hạt quanh mép. Ánh sáng mạnh dồn vào sự kiện, bề mặt tĩnh vẫn thấy rãnh và vết nứt. | Sảnh chìm và đá đen tự vẽ, gờ đồng cũ, năm hàng khắc lõm, đường trung tuyến dẫn tới ấn ghim. Hạt nhỏ ở viền và hai đốm lửa hội. Vùng dưới chữ giữ nền tối. |
| Triệu hồi, tấn công, phá hủy | D từ 0:16–0:20 cho ba lá nguyên liệu Dung hợp chiếm khoảng 85% W, thu vào xoáy lam/cam rồi chuyển sang cảnh quái xuất hiện. B cho thấy đường đánh dài khoảng 33% W. A bắt vệt xanh khi chạm rộng khoảng 26% W. Trong D từ 2:09–2:11, số sát thương hiện trước, tiếp đến lá lóe trắng rồi ánh xanh chuyển về Mộ. | Triệu hồi thường đi từ tay xuống ô và dựng vòng ấn tại điểm đặt. Đòn đánh chạy theo trục từ quái đến mục tiêu rồi hiện sát thương. Phá hủy tách mảnh sáng và đưa lá vào Mộ. |
| Âm thanh | Âm thanh phủ toàn cảnh. Trailer phối nhạc với tiếng sự kiện và lời dẫn. KONAMI mô tả soundtrack đổi theo trận và nhấn vào âm thanh lá. | Web Audio tạo tiếng đặt lá, vút, chạm, vỡ và hai tiếng báo chain. Nút bật nằm cùng nhóm thao tác ở khoảng 6% W bên phải trên desktop. Mặc định âm thanh tắt để người xem tự bật. [Trang sản phẩm](https://www.yugioh-card.com/en/products/master_duel/) |

## Đối chiếu bố cục

Khi duyệt, mở Ảnh gốc A và ảnh sân v3 ở hai cửa sổ cùng cỡ. Đọc từ tâm ra ngoài theo thứ tự sân, tay, LP, pha, chi tiết. Ảnh của KONAMI dùng để đối chiếu tại nguồn. Ảnh đối chiếu trong repo chỉ vẽ hình học và lưu cảnh do Meme Duel tạo.


## Kiểm trên bản Pages

Ảnh cuối và số đo dưới đây lấy từ bản build `8968885` trên `main`, với bộ dựng khung lá đã cập nhật. Đã mở Edge 158.0.4370.45 ở 1920 × 1080, 1440 × 900, 1280 × 800, 390 × 844 dọc và 844 × 390 ngang. Cả năm viewport đều dùng DPR 2. Đã xem ảnh của từng màn và các trạng thái chuỗi, đọc bài, mở pack. Những lỗi thấy trên ảnh đã được sửa gồm dấu tiếng Việt bị tách ở tiêu đề, lá tay che bảng LP dọc và nút giải quyết chuỗi, mở pack xuống dưới khung nhìn ngang. Bản đo có 0 tràn ngang, 0 lỗi JavaScript và 0 phản hồi HTTP lỗi từ v3. Trong các ảnh lá đã tải ở trạng thái đầu, tỉ lệ nhỏ nhất giữa ảnh nguồn và kích cỡ ô ảnh là 3,26×.

| Màn hoặc trạng thái | 1920 | 1440 | 1280 | 390 dọc | 844 ngang |
| --- | --- | --- | --- | --- | --- |
| Trang chủ | [1920](../../design/shots/v3/index-1920.webp) | [1440](../../design/shots/v3/index-1440.webp) | [1280](../../design/shots/v3/index-1280.webp) | [390](../../design/shots/v3/index-390.webp) | [844](../../design/shots/v3/index-844.webp) |
| Sân Hố Ghim | [1920](../../design/shots/v3/duel-1920.webp) | [1440](../../design/shots/v3/duel-1440.webp) | [1280](../../design/shots/v3/duel-1280.webp) | [390](../../design/shots/v3/duel-390.webp) | [844](../../design/shots/v3/duel-844.webp) |
| Chuỗi hai mắt | [1920](../../design/shots/v3/duel-chain-1920.webp) | [1440](../../design/shots/v3/duel-chain-1440.webp) | [1280](../../design/shots/v3/duel-chain-1280.webp) | [390](../../design/shots/v3/duel-chain-390.webp) | [844](../../design/shots/v3/duel-chain-844.webp) |
| Xóm In Lại | [1920](../../design/shots/v3/deck-1920.webp) | [1440](../../design/shots/v3/deck-1440.webp) | [1280](../../design/shots/v3/deck-1280.webp) | [390](../../design/shots/v3/deck-390.webp) | [844](../../design/shots/v3/deck-844.webp) |
| Quầy Niêm Phong | [1920](../../design/shots/v3/pack-1920.webp) | [1440](../../design/shots/v3/pack-1440.webp) | [1280](../../design/shots/v3/pack-1280.webp) | [390](../../design/shots/v3/pack-390.webp) | [844](../../design/shots/v3/pack-844.webp) |
| Kết quả mở pack | [1920](../../design/shots/v3/pack-opened-1920.webp) | [1440](../../design/shots/v3/pack-opened-1440.webp) | [1280](../../design/shots/v3/pack-opened-1280.webp) | [390](../../design/shots/v3/pack-opened-390.webp) | [844](../../design/shots/v3/pack-opened-844.webp) |
| Bảng chất liệu | [1920](../../design/shots/v3/moodboard-1920.webp) | [1440](../../design/shots/v3/moodboard-1440.webp) | [1280](../../design/shots/v3/moodboard-1280.webp) | [390](../../design/shots/v3/moodboard-390.webp) | [844](../../design/shots/v3/moodboard-844.webp) |

- Đọc lá bằng chạm ở [390 dọc](../../design/shots/v3/duel-card-390.webp) và [844 ngang](../../design/shots/v3/duel-card-844.webp).
- Ba khung hình khi hiệu ứng đang chạy gồm [triệu hồi thường](../../design/shots/v3/duel-summon-1440.webp), [đòn đánh](../../design/shots/v3/duel-attack-1440.webp) và [phá hủy](../../design/shots/v3/duel-destroy-1440.webp).
- [Ảnh đối chiếu bố cục](../../design/shots/v3/layout-comparison.webp) đặt sơ đồ từ số đo của ảnh A cạnh hình v3 chụp trong Edge. [Ảnh A tại Steam CDN](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1449850/ss_f4e2257edc1cb8093f1f0b40d7daf96211405f90.jpg)
- Đã kiểm phím Tab tới liên kết bỏ qua điều hướng, rê chuột nhấc lá Quay xe, tên truy cập của 26 nút sân đấu, bố cục bổ sung ở 320 px và chế độ giảm chuyển động. DevTools ghi nhận AudioContext chuyển sang `running` và tạo dao động khi bật âm thanh.

Đo nhịp khung qua `requestAnimationFrame` trong 4,6 giây mỗi lượt, ở CPU 1× và DPR 2. Ép chế độ chuyển động thường trong hồ sơ thử để cả ba hiệu ứng chạy. Ở bản tách, gộp vòng sáng và mảnh sáng thành một lớp Canvas và chuyển thanh LP sang transform đưa lượt 1920 từ 49,39 lên 58,70 FPS. Lượt đo cuối trên `main` đạt 60,00 FPS trung bình và P95 16,8 ms ở cả năm cỡ. Mỗi lượt ghi 0 tác vụ JavaScript từ 50 ms.

| Viewport CSS | FPS trung bình | Khung trên 25 ms |
| --- | ---: | ---: |
| 1920 × 1080 | 60,00 | 0 |
| 1440 × 900 | 60,00 | 0 |
| 1280 × 800 | 60,00 | 0 |
| 390 × 844 | 60,00 | 0 |
| 844 × 390 | 60,00 | 0 |

## Tự chấm

| Hạng mục | Kết quả | Bằng chứng |
| --- | --- | --- |
| Mặt sân và chiều sâu | Đạt | 32 vùng trên mặt đá cùng phép chiếu, có chân đế, hốc âm, Mộ và Loại bỏ hai bên. Mặt bàn chiếu rộng 67–72% W và cao 57–58% H trên desktop. |
| Khung và chỉ số | Đạt | Tất cả lá ngửa trên sân dùng `renderCard` với khung, tên, hình và ô chữ. ATK/DEF hoặc Link in riêng ở cạnh lá. |
| Tay xoè và nhấc lá | Đạt | Tay năm lá ở cạnh gần, đối thủ úp bốn lá. Hover hoặc focus làm lá nhấc. Chạm để đọc lá. |
| LP và avatar | Đạt | Hai phù hiệu góc đối diện. Đòn mẫu đưa đối thủ 7400 → 6900 LP. Đặt lại khôi phục tình huống. |
| Vòng pha và kết lượt | Đạt | Sáu pha chọn được. Kết thúc lượt chuyển chủ lượt và về pha Rút. Màn thấp đặt các nút pha thành hai hàng. |
| Bảng đọc | Đạt | Bảng trái ở desktop, hộp đọc khi chạm trên điện thoại. Hiệu ứng 15 px và thoát hộp bằng Esc hoặc nút Đóng. |
| Chuỗi hiệu ứng | Đạt | Hai vòng số trên sân. Nút giải quyết chạy mắt 2 rồi mắt 1 và đưa cả hai lá về Mộ. |
| Đá, đồng và ánh sáng | Đạt | Sảnh, bazan và ấn ghim tự vẽ bằng Canvas 2D, xuất WebP. Ánh vàng báo chỗ chọn, hai màu hội báo hướng bàn, hạt sáng giữ ở mép. |
| Hoạt ảnh hành động | Đạt | Kiểm ba demo trên cả năm viewport. Triệu hồi lấy Cheems từ tay vào ô Quái 1. Đòn đánh trừ LP và phá mục tiêu. Nút Phá hủy đưa lá còn lại vào Mộ. Chế độ giảm chuyển động cập nhật trạng thái với hiệu ứng tĩnh. |
| Âm thanh | Đạt | Công tắc tạo tín hiệu Web Audio. Bộ tiếng theo hành động được tổng hợp từ dao động và bao âm lượng. |
| Các màn cùng chất liệu | Đạt | Trang chủ dẫn vào các phòng. Xóm In Lại lọc theo tên/loại và thay đổi Main/Extra Deck. Quầy Niêm Phong mở năm lá và chuyển sang pack mẫu kế tiếp. |

## Những lựa chọn riêng của Meme Duel

- V3 chừa chiều cao cho cổng và sảnh, dùng đá bazan và gờ đồng. Hai phía đọc cùng chiều chữ trên lá. Phù hiệu hội là hình học tự vẽ theo Kho Lưu Truyền.
- Vòng pha có nút kết lượt riêng. Trên điện thoại dọc, vùng thao tác xuống dưới sân và khung đọc mở khi chạm. Ba demo diễn ra ngay tại ô bài để giữ mắt trên sân.
- Âm thanh là các tín hiệu ngắn theo thao tác. Mở trận, xây bộ và pack dùng dữ liệu mẫu của nguyên mẫu. Phông tiêu đề là Noto Serif, có hai bộ ký tự Latin và tiếng Việt đi kèm giấy phép SIL OFL. [Nguồn Noto Serif](https://github.com/google/fonts/tree/main/ofl/notoserif)
