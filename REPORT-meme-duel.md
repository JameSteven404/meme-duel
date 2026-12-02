# Báo cáo tải và rà soát ảnh lá Meme Duel

Ngày 02/12/2026. Đã đưa **20 ứng viên mới cho 20 lá** lên đầu danh sách duyệt. Bảy lá chưa có ảnh chính thức sử dụng ứng viên mới trong chỉ mục game. Mười ba lá đã có ảnh chính thức có thêm phương án trên trang duyệt. Có 59 cặp ảnh trùng hoặc gần trùng đang hiển thị. Trong số đó, 14 cặp có ít nhất một lá vừa nhận phương án mới.

## Phạm vi và kết quả

| Nhóm theo TASK-2 | Số lá | Có ảnh mới | Kết quả còn lại |
| --- | --- | --- | --- |
| 1 · Chưa chính thức, từng bị loại | 37 | 4 | 33 lá chưa có ảnh mới đạt yêu cầu. Từng ảnh đã loại được nhận diện theo tên tệp trong rejected.json. |
| 2 · Chưa chính thức, chưa từng bị loại | 58 | 3 | 55 lá còn lại được đối chiếu với nội dung thiết kế, gồm 25 lá Spotify Wrapped. Chi tiết từng lá ở cuối báo cáo. |
| 3 · Dùng ảnh giống hoặc gần giống lá khác | 64 | 13 | 28 cụm, 59 cặp. Giữ ảnh ở một lá tiêu biểu mỗi cụm. Trong 36 lá còn lại, 13 có phương án mới và 23 chưa có tệp mới. |

Chỉ mục sau cùng có **1.367 lá**, gồm 1.272 lá chính thức và 95 lá chưa duyệt. Có 1.365 lá trỏ tới ảnh. Feat. thuộc cả nhóm 2 và nhóm 3. Trong lúc rà soát, nhánh main nhận thêm 25 lá Wrapped. Đã bổ sung đủ 25 lá vào phép so ảnh và phần đọc nguồn. Các số trong bảng tính theo chỉ mục sau cập nhật.

Hai mã vẫn chưa trỏ tới ảnh là `mot-ngay-tram-ho-mot-doi-doi-ta` (ảnh của các đôi ngoài đời) và `o-algo-keys` (lá đã được thay trong bản thiết kế). Một trường hợp cần chủ lá xử lý riêng là `doi-trang-thay-den`. Chỉ mục đang có ảnh bàn cờ, còn dòng thiết kế dành ảnh cho chủ lá tự gắn.

## 20 ảnh chờ duyệt

Mỗi hàng dẫn tới nguồn và tệp WebP. Bản gốc nằm trong `Media_Downloads/Images/Original/meme-duel/`. Trường `originalSHA256` trong manifest khớp bản gốc và trường `sha256` khớp WebP. Giữ nguyên khung hình khi thu nhỏ. 19 ảnh dùng chất lượng 88, riêng Bảo Vệ Đồ Án dùng 85. Dung lượng từ 4.116 đến 233.572 byte.

| Nhóm | Lá và tệp duyệt | Ảnh và giới hạn nhận diện | WebP · byte | Tác giả · quyền theo nguồn |
| --- | --- | --- | --- | --- |
| 1 | [Aura Farming](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/aura-farming-d1.webp>) | Hào quang toả mạnh quanh một bóng người đứng yên. Minh họa cơ chế tích Aura khi không tấn công. | 512×512 · 9.430 | Lorc · [CC BY 3.0](<https://game-icons.net/1x1/lorc/aura.html>) · [gốc](<https://game-icons.net/icons/ffffff/000000/1x1/lorc/aura.png>) |
| 1 | [Đỡ Đòn Đẩy Hướng](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/do-don-day-huong-d1.webp>) | Tia đánh vào mặt khiên rồi bật chéo ra ngoài. Hình làm rõ hành động đổi hướng mục tiêu. | 512×512 · 8.234 | Lorc · [CC BY 3.0](<https://game-icons.net/1x1/lorc/shield-reflect.html>) · [gốc](<https://game-icons.net/icons/ffffff/000000/1x1/lorc/shield-reflect.png>) |
| 1 | [Mèo Cau Có](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/meo-cau-co-d1.webp>) | Tardar Sauce tựa cằm trên gối đỏ tại VidCon, trước bảng Friskies. Đây là một góc chụp khác ảnh bị loại có người bế mèo. | 840×560 · 41.842 | Gage Skidmore · [CC BY-SA 2.0](<https://www.flickr.com/photos/gageskidmore/14351394877/>) · [gốc](<https://live.staticflickr.com/3869/14351394877_c6aa32e078_o.jpg>) |
| 1 | [Quay xe 180°](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/quay-xe-180-d1.webp>) | Biển I.409 có mũi tên trắng uốn ngược trên nền xanh. Minh họa nghĩa quay đầu 180 độ của lá. | 840×840 · 4.900 | Government of Vietnam · [Public domain](<https://commons.wikimedia.org/wiki/File:Vietnam_road_sign_I409.svg>) · [gốc](<https://upload.wikimedia.org/wikipedia/commons/0/03/Vietnam_road_sign_I409.svg>) |
| 2 | [Bảo Vệ Đồ Án](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/bao-ve-do-an-d1.webp>) | Bản khắc năm 1751 vẽ buổi bảo vệ luận án tại Paris. Minh họa tình huống sinh viên đứng trước hội đồng. | 614×867 · 233.572 | P. F. Tardieu, theo C. Eisen, Wellcome Collection · [Public domain](<https://wellcomecollection.org/works/r5q6aaz6>) · [gốc](<https://iiif.wellcomecollection.org/image/V0049824/full/full/0/default.jpg>) |
| 2 | [Hội Đồng Chấm Thi](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/hoi-dong-cham-thi-d1.webp>) | Tranh châm biếm năm 1800 vẽ thí sinh Roderick Random đứng trước cả bàn giám khảo. | 840×671 · 195.688 | J. Stadler, theo S. Collings và T. Smollett, Wellcome Collection · [Public domain](<https://wellcomecollection.org/works/h2hr8njw>) · [gốc](<https://iiif.wellcomecollection.org/image/V0010902/full/full/0/default.jpg>) |
| 2 | [Tân Sinh Viên](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/tan-sinh-vien-d1.webp>) | Harold Lloyd trong phim hài The Freshman, đội mũ lệch và mặc áo chữ T của trường. Khung hình tại 16 phút 54 giây. | 840×472 · 27.820 | Harold Lloyd Corporation, Fred C. Newmeyer, Sam Taylor · [Public Domain Mark 1.0 (phim 1925, chỉ lấy hình)](<https://archive.org/details/CollegeDays>) · [gốc](<https://archive.org/download/CollegeDays/IMG_7817.mp4>) |
| 3 | [Cho Tôi Đi Theo](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/cho-toi-di-theo-d1.webp>) | Ngọt biểu diễn tại buổi tái bản album đầu tay ở REC Room. Ảnh tư liệu cho bài giới thiệu album, chưa xác nhận ca khúc đang được chơi. | 840×482 · 47.406 | DangTungDuong at Vietnamese Wikipedia · [CC BY 3.0](<https://commons.wikimedia.org/wiki/File:Ngot_2016.jpg>) · [gốc](<https://upload.wikimedia.org/wikipedia/commons/b/bc/Ngot_2016.jpg>) |
| 3 | [Main Vocal Lên Nốt Cao](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/main-vocal-len-not-cao-d1.webp>) | Taeyeon cầm micro giữa sân khấu The Tense, Seoul 2025. Ảnh minh họa vai trò giọng ca chính, ảnh tĩnh không xác định được cao độ. | 840×560 · 98.578 | Spes Sublimitas · [CC BY-SA 2.0](<https://www.flickr.com/photos/200274192@N05/54387668364/>) · [gốc](<https://live.staticflickr.com/65535/54387668364_730f7918e1_o.jpg>) |
| 3 | [Plan B](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/plan-b-d1.webp>) | Đội Ferrari tập trung quanh xe ở khu pit trong GP Hungary 2003. Minh họa quyết định chiến thuật của đội. | 840×630 · 97.512 | Mitja at w:Picasa · [CC BY 3.0](<https://commons.wikimedia.org/wiki/File:Ferrari_pit_stop_at_the_2003_Hungarian_Grand_Prix.jpg>) · [gốc](<https://upload.wikimedia.org/wikipedia/commons/4/43/Ferrari_pit_stop_at_the_2003_Hungarian_Grand_Prix.jpg>) |
| 3 | [Cà khịa](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/ca-khia-d1.webp>) | Mèo nhướng khóe miệng, nheo mắt nhìn người đối diện. Dùng biểu cảm trêu chọc cho lá Cà khịa. | 618×618 · 21.842 | OpenMoji · [CC BY-SA 4.0](<https://github.com/hfg-gmuend/openmoji/blob/17.0.0/color/618x618/1F63C.png>) · [gốc](<https://raw.githubusercontent.com/hfg-gmuend/openmoji/17.0.0/color/618x618/1F63C.png>) |
| 3 | [Cà khịa đến cùng](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/ca-khia-den-cung-d1.webp>) | Nụ cười ranh mãnh và hai mắt híp hiện trên nền đen. Dùng cho lá bẫy tiếp tục trêu đối thủ. | 512×512 · 5.870 | Lorc · [CC BY 3.0](<https://game-icons.net/1x1/lorc/sly.html>) · [gốc](<https://game-icons.net/icons/ffffff/000000/1x1/lorc/sly.png>) |
| 3 | [Bay Màu](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/bay-mau-d1.webp>) | Hình đầu lâu đang tan thành từng chấm nhỏ, minh họa hiệu ứng biến mất. | 512×512 · 10.268 | Lorc · [CC BY 3.0](<https://game-icons.net/1x1/lorc/disintegrate.html>) · [gốc](<https://game-icons.net/icons/ffffff/000000/1x1/lorc/disintegrate.png>) |
| 3 | [Ăn hành](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/an-hanh-d1.webp>) | Gương mặt choáng váng, mắt hình dấu chéo, sao xoay trên đầu. Minh họa nghĩa game thủ bị đánh choáng. | 512×512 · 9.438 | Skoll · [CC BY 3.0](<https://game-icons.net/1x1/skoll/knockout.html>) · [gốc](<https://game-icons.net/icons/ffffff/000000/1x1/skoll/knockout.png>) |
| 3 | [Thuê bao quý khách…](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/thue-bao-quy-khach-d1.webp>) | Điện thoại hiện chữ OFF, minh họa thuê bao tắt máy khi người khác gọi tới. | 618×618 · 4.116 | OpenMoji · [CC BY-SA 4.0](<https://github.com/hfg-gmuend/openmoji/blob/17.0.0/color/618x618/1F4F4.png>) · [gốc](<https://raw.githubusercontent.com/hfg-gmuend/openmoji/17.0.0/color/618x618/1F4F4.png>) |
| 3 | [Sân khấu lật kèo](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/san-khau-lat-keo-d1.webp>) | Rèm sân khấu vén sang hai phía, giữa sân khấu còn trống. Minh họa lá Phép Sân. | 512×512 · 6.770 | Delapouite · [CC BY 3.0](<https://game-icons.net/1x1/delapouite/theater-curtains.html>) · [gốc](<https://game-icons.net/icons/ffffff/000000/1x1/delapouite/theater-curtains.png>) |
| 3 | [Livestream Bắt Đầu!](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/livestream-bat-dau-d1.webp>) | Khung chờ STARTING SOON có đồng hồ 04:59 trước giờ lên sóng. Chụp toàn bộ vùng trình diễn của hoạt họa gốc. | 840×473 · 27.566 | Govindu Sasanka · [MIT](<https://govindusasanka.github.io/opus-motion-library/motion/stream-starting-soon/>) · [gốc](<https://govindusasanka.github.io/opus-motion-library/#/gallery/stream-starting-soon>) |
| 3 | [Kèo nhậu](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/keo-nhau-d1.webp>) | Hai vại bia đầy bọt cụng nhau, đúng lời rủ đi nhậu của lá. | 618×618 · 16.132 | OpenMoji · [CC BY-SA 4.0](<https://github.com/hfg-gmuend/openmoji/blob/17.0.0/color/618x618/1F37B.png>) · [gốc](<https://raw.githubusercontent.com/hfg-gmuend/openmoji/17.0.0/color/618x618/1F37B.png>) |
| 3 | [Còn cái nịt Tối Thượng](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/con-cai-nit-toi-thuong-d1.webp>) | Nhiều dây thun màu quấn thành một quả cầu. Biến câu “còn cái nịt” thành hình ảnh cho bản dung hợp Tối Thượng. | 600×450 · 30.332 | shorts and longs (Julie Rybarczyk) · [CC BY 2.0](<https://www.flickr.com/photos/48424574@N07/5430972082/>) · [gốc](<https://live.staticflickr.com/5257/5430972082_c727be4d9d_o.jpg>) |
| 3 | [Cúp Vàng](<https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/cup-vang-d1.webp>) | Cúp màu vàng có hai quai và đế, minh họa riêng phần thưởng vô địch của lá. Đây là hình biểu tượng. | 618×618 · 11.954 | OpenMoji · [CC BY-SA 4.0](<https://github.com/hfg-gmuend/openmoji/blob/17.0.0/color/618x618/1F3C6.png>) · [gốc](<https://raw.githubusercontent.com/hfg-gmuend/openmoji/17.0.0/color/618x618/1F3C6.png>) |

Manifest lưu trang tác giả, URL tài nguyên, liên kết giấy phép và mô tả phần đã dùng cho từng ảnh. Các WebP chuyển từ tác phẩm CC BY-SA dùng giấy phép tương ứng của nguồn. Màn chờ của Govindu Sasanka có nguyên văn thông báo MIT trong manifest. Với The Freshman, tệp gốc lưu là khung PNG ở 16 phút 54 giây của phim năm 1925. Với màn chờ, tệp PNG ghi lại toàn bộ vùng trình diễn lúc đồng hồ còn 04:59.

## Thử nghiệm công cụ và nguồn

Mười báo cáo tải ghi 49 mục. Có 30 bản gốc với 30 SHA-256 khác nhau, tổng cộng 41.662.863 byte. Trong 47 lượt tải trực tiếp hoặc qua gallery-dl, có 28 lượt lưu thành công và 19 lượt lỗi (40,4%). Hai bản còn lại là khung phim và khung trình diễn đã ghi qua bộ quản lý thư viện. Đã mở ảnh trước khi chọn, giữ 20 trong 30 bản cho game.

| Công cụ và nguồn | Kết quả đo được | Nhận xét từ lần chạy này |
| --- | --- | --- |
| media.py search · Wikimedia Commons | 68 truy vấn có bấm giờ, trung vị 1,36 giây. 18 có kết quả, 48 rỗng, 2 lỗi (2,9%). Một lượt Grumpy Cat riêng trả 8 kết quả. | Hai lỗi kỹ thuật là HTTP 429 và cirrussearch-too-busy-error. Tìm được ảnh nghệ sĩ, đua xe và biển báo. Nhiều câu thoại tiếng Việt trả danh sách rỗng. |
| media.py fetch direct · Wikimedia Commons | 6/24 thành công, 18/24 HTTP 429 (75%). | Danh sách kết quả tìm kiếm và tải tệp gốc có thể cho kết quả khác nhau. Đã ghi lỗi và chuyển sang nguồn tác giả khi có. |
| Openverse → nguồn tác giả | 21/21 truy vấn HTTP 200, 9 có mục trả về, trung vị 1,18 giây. | Dùng để tìm trang Flickr, sau đó đối chiếu tác giả, quyền và ảnh gốc. Hai kết quả về Độ Mixi không còn bản nguồn dùng được. |
| gallery-dl · Flickr và Commons | Flickr thành công 7/8 (lỗi 12,5%). Commons thành công 1/1. | Có ảnh Grumpy Cat, Taeyeon và quả cầu dây thun. Ảnh Grumpy Cat ở lượt gallery Commons lại đúng góc đã bị loại nên bỏ. |
| media.py fetch direct · Game-icons, OpenMoji, Wellcome | Game-icons 8/8, OpenMoji từ GitHub 4/4, Wellcome Collection 2/2. | Quyền và tác giả truy được đến từng mục. Hai bản khắc Wellcome phù hợp hai lá sinh viên. Một số biểu tượng đã tải quá chung để phân biệt cơ chế lá. |
| yt-dlp · YouTube | 32/32 lần đọc metadata có bấm giờ trả video public, trường license là NA. Trung vị 2,83 giây. | Video là căn cứ nhận diện. Một liên kết trận đấu của Độ Mixi kiểm tra thêm đã chuyển riêng tư. Các nguồn Minecraft có ghi quyền cho nhạc nhưng chưa xác minh quyền phần hình chơi. |
| yt-dlp + FFmpeg · Internet Archive | Lấy được đoạn 3 giây, 854×480. FFprobe đọc được thời lượng. Xuất và giữ 1 khung PNG. | Lượt đầu gặp lỗi TLS trong môi trường hạn chế. Lượt thành công lấy đúng đoạn 16:53–16:56 của The Freshman. |
| Playwright · Pinterest và Opus Motion | Một pin công khai trả HTTP 200. media.py browse thu được 0 URL tải ở pin đó. gallery-dl đọc được ID pin trong 1,70 giây khi chạy thử không tải. Lấy được một khung hình từ trình diễn Opus Motion. | Lượt Playwright đầu trên Pinterest gặp lỗi Windows khi khởi chạy. Ở lượt đọc được pin, trang không yêu cầu đăng nhập. Chỉ dùng pin để khảo sát. |
| Trang gốc của Spotify và báo PLO | 25/25 URL ảnh Spotify trả HTTP 200, gồm 18 PNG và 7 JPEG. Đã đọc bài PLO gốc ngày 18/10/2019. | Spotify giúp xác minh 25 ảnh đang có. Ảnh PLO có hai hành khách ngoài đời. Đã tìm đúng sự kiện và giữ thông tin nguồn trong báo cáo. |
| JDownloader | 0 lô giao cho JDownloader trong TASK-2. | Không có số đo tốc độ hoặc tỉ lệ lỗi JDownloader cho đợt này. |

**Nhật ký tải trên máy.** Các tệp dưới đây ở `Media_Downloads/Download_Reports/`. Thời gian là số giây từ lúc tạo mã lô đến bản ghi cuối, gồm cả thời gian chờ máy chủ. Hai lô ghi khung hình được lập sau khi chụp, nên số giây ở hai lô đó chỉ đo bước ghi thư viện.

Ở lần mở lại 20 trang nguồn bằng HTTP, 14 trang trả 200, hai trang tác phẩm của Wellcome trả 202 và bốn trang xem tệp GitHub của OpenMoji trả 503. Hai ảnh IIIF của Wellcome và bốn PNG gốc OpenMoji đều đã tải và so SHA-256 thành công. Cột “gốc” ở bảng ảnh dẫn trực tiếp tới những tài nguyên đó.

| Báo cáo tải | Số mục | Đã lưu | Lỗi | Giây |
| --- | --- | --- | --- | --- |
| `20261202-162920-e63931c3.json` | 1 | 1 | 0 | 2 |
| `20261202-163144-be137058.json` | 12 | 6 | 6 | 49 |
| `20261202-164103-2bb4ae60.json` | 15 | 9 | 6 | 55 |
| `20261202-164133-9f677b1b.json` | 1 | 1 | 0 | 48 |
| `20261202-164736-eab38b05.json` | 7 | 4 | 3 | 104 |
| `20261202-165459-6749a3f3.json` | 4 | 4 | 0 | 51 |
| `20261202-170616-74bf28e5.json` | 1 | 1 | 0 | 0 |
| `20261202-170633-ece9fd6f.json` | 3 | 1 | 2 | 24 |
| `20261202-171434-5b5220b5.json` | 4 | 2 | 2 | 48 |
| `20261202-171543-3b7d57a7.json` | 1 | 1 | 0 | 0 |

## 59 cặp ảnh trùng và cách xử lý

Đã đọc toàn bộ 1.272 ảnh chính thức và 93 ảnh ứng viên đang hiển thị của lá chưa duyệt. So SHA-256 cho tệp giống hệt. Với ảnh nén, đổi cỡ hoặc khác viền, so sánh pHash DCT 64 bit (khoảng cách Hamming ≤8) hoặc dHash ngang 64 bit (≤5), rồi mở hai ảnh cạnh nhau. Lặp phép so với phần viền gần đồng màu được bỏ tạm trong bản phân tích. Bước này tìm thêm cặp Cho Tôi Lang Thang / Feat. Ballerina Cappuccina và Gậy Ông Đập Lưng Ông giống chỉ số dHash vì bố cục, nhưng hình khác nhau nên đã loại khỏi danh sách.

Có **47 cặp giống từng byte và 12 cặp gần giống**. Bảng đầu chỉ ra lá nên giữ ảnh cho mỗi cụm và việc đã làm với lá còn lại. Bảng tiếp theo liệt kê từng cặp. Toàn bộ 13 ứng viên nhóm 3 thuộc lá đã có ảnh chính thức, nên 59 cặp vẫn đang dùng ảnh cũ cho đến khi người duyệt chọn.

| Cụm | Lá đề nghị giữ ảnh | Các lá còn lại | Xử lý |
| --- | --- | --- | --- |
| 1 | Album "Ngọt" (2016) | Cho Tôi Đi Theo | Giữ bìa album cho chính album. Đề xuất ảnh ban nhạc trong buổi tái bản cho lá ca khúc. |
| 2 | Tộc Trưởng | Anh Em Bộ Tộc, Âu Mài Gót, Chúng Tôi Không Làm Gì Sai Cả, Hí Anh Em, Kệ Đi, Nghèo Nhưng Không Hèn, Vui Vẻ Không Quạu Nha | Chân dung dùng chung hợp nhất với biệt danh Tộc Trưởng. Hai mục chân dung khác từ Openverse đã mất bản nguồn. Video trận đấu 2019 hiện ở chế độ riêng tư. Tìm được video chính kênh vẽ r/place với Bộ Tộc nhưng chưa xác minh quyền dùng ảnh, sáu câu nói còn thiếu khung đúng câu. |
| 3 | Tung Tung Tung Sahur | Bảy Câu Prompt | Giữ hình nhân vật cho Tung Tung. Bản nguyên khung tải thêm vẫn cùng cảnh, chưa có ảnh tác giả thể hiện bảy câu prompt. |
| 4 | BọT bIểN cHế NhẠo | Cà khịa | Giữ khuôn Mocking SpongeBob cho đúng tên meme. Đề xuất mèo cười nhếch mép cho Cà Khịa. |
| 5 | Siêu Phẩm Giữa Trời Tuyết Trắng Thường Châu | Cái Chân Trái Ma Thuật, Treo Bóng Kiểu Lá Vàng Rơi | Giữ ảnh cú sút trên tuyết cho Siêu Phẩm. Ảnh mới Quang Hải có trẻ em đứng hàng trước. Hai lá kia đã có ảnh số 2 khác nhau: cầu thủ mừng bàn trên tuyết và Quang Hải áo số 19 đứng trên sân. Chưa có file mới đạt. |
| 6 | Còn Lặng Nghe Tôi Làm Gì | Muốn Điểm Cao Thì… | Ảnh ghép có cả hai câu và cử chỉ suỵt. Ưu tiên câu gắn với tư thế lặng nghe, pin của lá điểm cao vẫn dẫn về cùng khung. |
| 7 | Đội Tuyển Vô Địch AFF | Cúp Vàng, Trận Chung Kết | Giữ ảnh cả đội nâng cúp cho Đội Tuyển. Có minh họa cúp riêng. Hai sơ đồ chung kết 2018 trả 429, ảnh lễ chào cờ chung kết 2008 có hàng trẻ em đứng trước cầu thủ. Trận Chung Kết vẫn chờ. |
| 8 | Tralalero Tralala | Đọc Tên Ba Lần | Giữ cá mập mang giày cho đúng nhân vật. Ảnh tĩnh của Boneca hoặc cả nhóm chưa thể hiện việc gọi tên ba lần. |
| 9 | Tộc Trưởng Say Hi | Hí Anh Em, Hẹn Mai Live | Dấu tay chữ V khớp chính pin của Tộc Trưởng Say Hi. Chưa có bài báo nghỉ live đúng câu với quyền dùng thích hợp. |
| 10 | Khum quan tâm | Hội Đồng Không Ai Hỏi | Giữ ảnh phản ứng “See? Nobody cares” cho Khum quan tâm. Chưa có tranh một hội đồng cùng phản ứng thờ ơ, có nguồn quyền phù hợp. |
| 11 | Visual Của Nhóm | Main Vocal Lên Nốt Cao | Sơ đồ vai trò có thể giữ cho Visual. Đề xuất ảnh giọng ca chính Taeyeon cầm micro trong concert. |
| 12 | Nani?! | Ngươi Đã Chết Rồi | Khung đôi có phản ứng sững người, ưu tiên Nani. Ứng viên số 2 sẵn có của Ngươi Đã Chết Rồi tập trung vào riêng Kenshiro, chưa có ảnh mới quyền rõ. |
| 13 | Ngồi Chờ Một Mình | Thuê bao quý khách… | Giữ Lonely Pablo cho cảnh ngồi chờ. Đề xuất biểu tượng điện thoại tắt cho câu báo thuê bao. |
| 14 | ORA ORA ORA | Yare Yare… Star Platinum | Giữ chuỗi đấm cho ORA. Lá Star Platinum có sẵn ảnh số 2 màu tím khác khung. Mẫu 3D tìm được chưa xác minh được bản gốc và quyền. |
| 15 | We Are Checking | Plan B | Giữ ảnh pitwall cho câu radio. Có ảnh khác chụp cả đội Ferrari khi dừng pit. |
| 16 | Speedrunner | Speedrun Any% | Giữ nhân vật Dream cho Speedrunner. Bản cũ số 2 của Speedrun Any% có nhiều khung Minecraft. Tại các video giải ESI, phần mô tả ghi Creative Commons cho nhạc và logo, chưa xác minh quyền đoạn chơi. |
| 17 | Bàn Nhậu Thiếu Một Người | Kèo nhậu | Giữ ảnh bàn bia cho lá Bàn Nhậu. Đề xuất hình hai vại đang cụng cho lời rủ Kèo Nhậu. |
| 18 | Bóc phốt | Video Này Rất Meme Chỉ Là Tôi Không Chứng Minh Được Điều Đó | Giữ bảng chứng cứ kiểu Pepe Silvia cho Bóc Phốt. Lá còn lại chỉ đúng khi gắn với video riêng của ACN, yt-dlp chưa xác minh được quyền. |
| 19 | Búng Tay | Meme Mà Sẽ Khiến Cho Kênh Bạn Bay Màu (Đúng Theo Nghĩa Đen) | Giữ Thanos cho Búng Tay. Video chỉ định cho lá ACN chưa có giấy phép xác minh. |
| 20 | Mèo To Đùng | Những Meme NẶNG Nhất Internet | Giữ mèo béo cho Mèo To Đùng. Video chỉ định cho lá ACN chưa có giấy phép xác minh. |
| 21 | Trollface | Cà khịa đến cùng | Giữ mặt Trollface cho chính meme đó. Đề xuất mặt cười ranh mãnh cho lá bẫy. |
| 22 | Gigachad | Meme Mà Sẽ Khiến Bạn Trở Thành Boi Phố | Giữ chân dung cho Gigachad. Ứng viên cũ khác là Gus Fring, chưa có bản mới từ video Boi Phố có quyền dùng rõ. |
| 23 | Xoá Ký Ức | Bay Màu | Giữ cục tẩy cho ý xóa. Có hình đầu lâu tan biến cho Bay Màu. |
| 24 | Đã Lên Sóng! | Livestream Bắt Đầu! | Giữ biển ON AIR cho trạng thái đang phát. Đề xuất màn đếm ngược STARTING SOON cho lá màn chờ. |
| 25 | Cú Tát Của Người Dơi | Ăn hành | Giữ Batman tát Robin cho đúng tên lá. Đề xuất hình choáng váng sau đòn đánh cho Ăn hành. |
| 26 | Tôi Đã Xem Phim Này Để Bạn Khỏi Phải Xem | Sân khấu lật kèo | Giữ biến thể có chữ ABSOLUTE CINEMA cho lá về xem phim. Đề xuất rèm sân khấu riêng cho lá Phép Sân. |
| 27 | Còn cái nịt | Còn cái nịt Tối Thượng | Giữ khung câu nói gốc cho Còn Cái Nịt. Có ảnh quả cầu làm từ nhiều dây thun cho bản Tối Thượng. |
| 28 | Cho Tôi Lang Thang | Feat. | Giữ bìa cho bài Cho Tôi Lang Thang. Feat. có sẵn feat-c2.webp ghi Đen ft Ngọt, xem phương án này ở trang duyệt. Chưa có bản tải mới phù hợp hơn. |

| Cụm | Lá A | Lá B | Phép đối chiếu | Ứng viên mới cho cặp |
| --- | --- | --- | --- | --- |
| 1 | Album "Ngọt" (2016) | Cho Tôi Đi Theo | SHA-256 trùng | Cho Tôi Đi Theo |
| 2 | Anh Em Bộ Tộc | Âu Mài Gót | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Anh Em Bộ Tộc | Chúng Tôi Không Làm Gì Sai Cả | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Anh Em Bộ Tộc | Hí Anh Em | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Anh Em Bộ Tộc | Kệ Đi | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Anh Em Bộ Tộc | Nghèo Nhưng Không Hèn | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Anh Em Bộ Tộc | Tộc Trưởng | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Anh Em Bộ Tộc | Vui Vẻ Không Quạu Nha | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Âu Mài Gót | Chúng Tôi Không Làm Gì Sai Cả | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Âu Mài Gót | Hí Anh Em | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Âu Mài Gót | Kệ Đi | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Âu Mài Gót | Nghèo Nhưng Không Hèn | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Âu Mài Gót | Tộc Trưởng | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Âu Mài Gót | Vui Vẻ Không Quạu Nha | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Chúng Tôi Không Làm Gì Sai Cả | Hí Anh Em | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Chúng Tôi Không Làm Gì Sai Cả | Kệ Đi | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Chúng Tôi Không Làm Gì Sai Cả | Nghèo Nhưng Không Hèn | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Chúng Tôi Không Làm Gì Sai Cả | Tộc Trưởng | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Chúng Tôi Không Làm Gì Sai Cả | Vui Vẻ Không Quạu Nha | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Hí Anh Em | Kệ Đi | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Hí Anh Em | Nghèo Nhưng Không Hèn | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Hí Anh Em | Tộc Trưởng | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Hí Anh Em | Vui Vẻ Không Quạu Nha | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Kệ Đi | Nghèo Nhưng Không Hèn | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Kệ Đi | Tộc Trưởng | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Kệ Đi | Vui Vẻ Không Quạu Nha | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Nghèo Nhưng Không Hèn | Tộc Trưởng | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Nghèo Nhưng Không Hèn | Vui Vẻ Không Quạu Nha | SHA-256 trùng | Xem hướng xử lý của cụm |
| 2 | Tộc Trưởng | Vui Vẻ Không Quạu Nha | SHA-256 trùng | Xem hướng xử lý của cụm |
| 3 | Bảy Câu Prompt | Tung Tung Tung Sahur | SHA-256 trùng | Xem hướng xử lý của cụm |
| 4 | BọT bIểN cHế NhẠo | Cà khịa | SHA-256 trùng | Cà khịa |
| 5 | Cái Chân Trái Ma Thuật | Siêu Phẩm Giữa Trời Tuyết Trắng Thường Châu | SHA-256 trùng | Xem hướng xử lý của cụm |
| 5 | Cái Chân Trái Ma Thuật | Treo Bóng Kiểu Lá Vàng Rơi | SHA-256 trùng | Xem hướng xử lý của cụm |
| 5 | Siêu Phẩm Giữa Trời Tuyết Trắng Thường Châu | Treo Bóng Kiểu Lá Vàng Rơi | SHA-256 trùng | Xem hướng xử lý của cụm |
| 6 | Còn Lặng Nghe Tôi Làm Gì | Muốn Điểm Cao Thì… | SHA-256 trùng | Xem hướng xử lý của cụm |
| 7 | Cúp Vàng | Đội Tuyển Vô Địch AFF | SHA-256 trùng | Cúp Vàng |
| 7 | Cúp Vàng | Trận Chung Kết | SHA-256 trùng | Cúp Vàng |
| 7 | Đội Tuyển Vô Địch AFF | Trận Chung Kết | SHA-256 trùng | Xem hướng xử lý của cụm |
| 8 | Đọc Tên Ba Lần | Tralalero Tralala | SHA-256 trùng | Xem hướng xử lý của cụm |
| 9 | Hí Anh Em, Hẹn Mai Live | Tộc Trưởng Say Hi | SHA-256 trùng | Xem hướng xử lý của cụm |
| 10 | Hội Đồng Không Ai Hỏi | Khum quan tâm | SHA-256 trùng | Xem hướng xử lý của cụm |
| 11 | Main Vocal Lên Nốt Cao | Visual Của Nhóm | SHA-256 trùng | Main Vocal Lên Nốt Cao |
| 12 | Nani?! | Ngươi Đã Chết Rồi | SHA-256 trùng | Xem hướng xử lý của cụm |
| 13 | Ngồi Chờ Một Mình | Thuê bao quý khách… | SHA-256 trùng | Thuê bao quý khách… |
| 14 | ORA ORA ORA | Yare Yare… Star Platinum | SHA-256 trùng | Xem hướng xử lý của cụm |
| 15 | Plan B | We Are Checking | SHA-256 trùng | Plan B |
| 16 | Speedrun Any% | Speedrunner | SHA-256 trùng | Xem hướng xử lý của cụm |
| 17 | Bàn Nhậu Thiếu Một Người | Kèo nhậu | pHash 0, dHash 0 | Kèo nhậu |
| 18 | Bóc phốt | Video Này Rất Meme Chỉ Là Tôi Không Chứng Minh Được Điều Đó | pHash 0, dHash 0 | Xem hướng xử lý của cụm |
| 19 | Búng Tay | Meme Mà Sẽ Khiến Cho Kênh Bạn Bay Màu (Đúng Theo Nghĩa Đen) | pHash 0, dHash 0 | Xem hướng xử lý của cụm |
| 20 | Mèo To Đùng | Những Meme NẶNG Nhất Internet | pHash 0, dHash 0 | Xem hướng xử lý của cụm |
| 21 | Cà khịa đến cùng | Trollface | pHash 0, dHash 1 | Cà khịa đến cùng |
| 22 | Gigachad | Meme Mà Sẽ Khiến Bạn Trở Thành Boi Phố | pHash 0, dHash 2 | Xem hướng xử lý của cụm |
| 23 | Bay Màu | Xoá Ký Ức | pHash 0, dHash 8 | Bay Màu |
| 24 | Đã Lên Sóng! | Livestream Bắt Đầu! | pHash 2, dHash 0 | Livestream Bắt Đầu! |
| 25 | Ăn hành | Cú Tát Của Người Dơi | pHash 2, dHash 2 | Ăn hành |
| 26 | Sân khấu lật kèo | Tôi Đã Xem Phim Này Để Bạn Khỏi Phải Xem | pHash 6, dHash 11 | Sân khấu lật kèo |
| 27 | Còn cái nịt Tối Thượng | Còn cái nịt | pHash 20, dHash 5 | Còn cái nịt Tối Thượng |
| 28 | Cho Tôi Lang Thang | Feat. | pHash 4, dHash 1 sau bỏ viền | Xem hướng xử lý của cụm |

## Đối chiếu các lá chưa có ảnh chính thức

Cột nhận xét mô tả ứng viên hiển thị **trước** TASK-2. “Khớp” chỉ đánh giá nội dung hình với thiết kế lá. Các trường hợp có ảnh thay mới ghi ở cột cuối. Với ảnh cũ lấy từ phim, YouTube hoặc pin, nguồn đã nhận diện vẫn có thể thiếu thông tin tái sử dụng.

### 37 lá từng bị loại

| Lá · nguồn của ứng viên cũ khi có | Kết quả xem ảnh và đối chiếu nguồn | Tệp mới |
| --- | --- | --- |
| [99% Anh Em Xem Video Này Đều Là Fan Cứng](<https://www.youtube.com/watch?v=XelHlPJAY_0>) | ACN đeo tai nghe trong đúng video ghi ở lá. Hình tĩnh hiện ngày sinh, chưa chứng minh được câu nói ở 4:37. | Chưa có ảnh mới |
| [À Ra Thế](<https://www.qiubiaoqing.com/img_detail/779027853176997184.html>) | Chữ 我悟了 diễn ý “đã hiểu”. Chưa thấy lá fan chế đề “I See” có nguồn cho phép dùng. | Chưa có ảnh mới |
| [Ae mình cứ thế thôi hẹ hẹ](<https://fptshop.com.vn/tin-tuc/danh-gia/anh-em-minh-cu-the-thoi-he-he-he-la-gi-183426>) | Ba bó hẹ và dòng “Anh em mình cứ thế thôi” khớp lối chơi chữ. Chưa có bản tác giả cho phép dùng thêm. | Chưa có ảnh mới |
| [Aura Farming](<https://tenor.com/view/piccolo-aura-farming-gif-4118895907791957143>) | Piccolo và caption “aura farming” khớp trào lưu. Có thêm hình minh họa cơ chế đứng yên tích Aura. | Đã thêm d1 |
| [Bá Đạo Tổng Tài](<https://www.youtube.com/watch?v=CHLF2xyyiTA>) | Khung tổng tài mặc vest giữa tiệc đúng mô-típ. Video tham chiếu không trả trường giấy phép. | Chưa có ảnh mới |
| [Bánh Mì Tên Lửa](<https://en.eloutput.com/news/science/All-about-the-Baguette-One-orbital-space-rocket:-French-innovation-at-the-service-of-satellites/>) | Bánh mì bay giữa các vì sao đúng ý lá sáng tác. Chưa tìm thấy hình đồ ăn Việt lai tên lửa có quyền rõ hơn. | Chưa có ảnh mới |
| [Bốc Trúng Sít Rịt](<https://www.carousell.sg/p/brand-new-authentic-labubu-secret-duoduo-the-monsters-have-a-seat-vinyl-plush-blind-box-v2-popmart-1333657221/>) | Hộp và nhân vật Have a Seat khớp ngữ cảnh mở túi mù. Chưa xác minh nguồn độc lập cho ảnh trúng bản hiếm. | Chưa có ảnh mới |
| [Brainrot Tiến Hoá](<https://www.youtube.com/watch?v=2kD4pe-va4U>) | Hai hình thái kèm cấp 1 và 9999 thể hiện tiến hóa. Chưa tìm được bản khác có quyền phù hợp. | Chưa có ảnh mới |
| [Cái Tát Giữa Tiệc Đính Hôn](<https://www.youtube.com/watch?v=VRamRQ9zNzI>) | Tranh bữa tiệc có nhân vật vung tay, đúng tình huống. Video tìm được thiếu thông tin quyền dùng. | Chưa có ảnh mới |
| [Cảnh Báo Học Vụ](<https://imgflip.com/i/1ialsl>) | Caption ghi rõ “academic probation”. Chưa tìm thấy ảnh khác cùng câu đùa có quyền rõ. | Chưa có ảnh mới |
| [City boy](<https://tenor.com/view/city-boy-sheriff-blubs-police-gravity-falls-gif-14693799>) | Khớp. Nhân vật Gravity Falls đối diện Dipper và có phụ đề “CITY BOY”. | Chưa có ảnh mới |
| [Cô Dâu Thế Thân](<https://www.youtube.com/watch?v=vEplNKPeHhM>) | Poster ghi đúng “Cô Dâu Thế Thân”. Chưa xác minh quyền dùng một bản phim hoặc poster khác. | Chưa có ảnh mới |
| [Định Luật Bảo Toàn Túi Tiền](<https://www.youtube.com/watch?v=gAV-gqv6l3o>) | Khung ACN và con rùa từ đúng video. Chữ trong ảnh nói về đoán đáp án. Chưa có khung khác xác minh được quyền. | Chưa có ảnh mới |
| [Định Luật Thứ Tư Của Newton Mà Tôi Không Giải Thích Được](<https://www.youtube.com/watch?v=vMy7yhfu2oI>) | Khung ACN xem hoạt hình nằm trong video chỉ định. Chưa có quyền dùng khung minh họa rõ định luật hơn. | Chưa có ảnh mới |
| [Đỡ Đòn Đẩy Hướng](<https://deekshalearning.com/blog/most-important-science-diagrams-how-to-label-them-for-full-marks/>) | Sơ đồ tia tới và tia phản xạ đúng cơ chế. Có thêm hình khiên bật tia rõ khi thu nhỏ. | Đã thêm d1 |
| [Đừng Khinh Thiếu Niên Nghèo](<https://v.qq.com/x/cover/mzc00100gse1me9/x3348kpw7it.html>) | Khung đối thoại hoạt hình từ nguồn Đấu Phá Thương Khung. Hình tĩnh chưa xác nhận được câu thoại cụ thể. | Chưa có ảnh mới |
| [Hội Đồng Brainrot](<https://wall.alphacoders.com/big.php?i=1396558>) | Ảnh hiện có nhiều nhân vật họp mặt. Bản ghép bốn nhân vật vừa tải trùng ảnh chính thức của Brainrot Hợp Thể. | Chưa có ảnh mới |
| [Hội Đồng Quản Trị](<https://en.meming.world/wiki/Boardroom_Suggestion>) | Tranh họp hội đồng nhiều ô, kết thúc bằng cảnh ném qua cửa sổ. Chưa có bản mới được tác giả cấp quyền. | Chưa có ảnh mới |
| [Hôn Ước Từ Nhỏ](<https://www.youtube.com/watch?v=lGFKlH22fTM>) | Đúng phim có mô-típ hôn ước theo nguồn tham khảo. Poster riêng lẻ chưa chứng minh được chi tiết “từ nhỏ”. | Chưa có ảnh mới |
| [Khoảnh Khắc Cắt Tóc Hoàn Hảo #15](<https://www.youtube.com/watch?v=ghpTZm64-mQ>) | Khung ACN xem Minecraft ở đúng tập 15. Chưa thấy chữ dịch nhầm “haircut” trong khung hoặc bản khác có quyền rõ. | Chưa có ảnh mới |
| [La Vaca Saturno Saturnita](<https://brainrotcharacters.net/character/la-vaca-saturno-saturnita/>) | Con bò mang thân hành tinh, vành đai và hai bàn chân. Chưa có hình mới đúng nhân vật và nguồn quyền. | Chưa có ảnh mới |
| [Lương về](<https://khoanhdep.com/meme-tien-luong/>) | Tranh thỏ có nguyên dòng “Lương đã về”. Chưa có bản khác cùng câu đùa có quyền rõ. | Chưa có ảnh mới |
| [Mèo Cau Có](<https://www.today.com/pets/viral-sensation-grumpy-cat-has-died-7-t154340>) | Đúng Tardar Sauce. Đã đối chiếu ảnh bị loại và ba ảnh của task 6 trước khi chọn thêm một ảnh tại VidCon. | Đã thêm d1 |
| Một Ngày Trăm Họ, Một Đời Đôi Ta | Báo mô tả trend ảnh cưới. Những ví dụ tìm thấy là ảnh đời tư của các cặp đôi. Lá vẫn trống. | Chưa có ảnh mới |
| [Nữ Chính Trùng Sinh](<https://www.youtube.com/watch?v=qgccoHgfCJs>) | Poster có chữ “Trùng sinh báo thù”. Chưa có bản mới xác minh được quyền dùng. | Chưa có ảnh mới |
| O Algo Keys | Mã cũ còn trong chỉ mục nhưng dòng lá đã được thay ở expansion-05. Không tìm ảnh để đưa lá đã gỡ quay lại. | Chưa có ảnh mới |
| [Phong Sát](<https://www.youtube.com/watch?v=G0I5d3UNukE>) | Thông tin nguồn gắn với phim về phong sát. Khung nữ chính đang ăn không thể hiện rõ tình tiết cấm cửa. | Chưa có ảnh mới |
| [Plus Ultra](<https://www.desertcart.in/products/318242494-my-hero-academia-plus-ultra-merchandise-sticker-sticker-graphic-auto-wall-laptop-cell-truck-sticker-for-windows-cars-trucks>) | Chữ “PLUS ULTRA” hiện rõ và không có nhân vật. Chưa có bản chữ đúng ngữ cảnh với quyền dùng rõ hơn. | Chưa có ảnh mới |
| [Quay xe 180°](<https://symbols.vn/meme-quay-xe.html>) | Tranh Tom có caption quay xe. Có thêm biển I.409 của Việt Nam minh họa hành động quay đầu. | Đã thêm d1 |
| [Thực Tập Sinh Tập Đoàn](<https://www.koreatimes.co.kr/business/tech-science/20141221/office-workers-already-missing-misaeng>) | Cảnh văn phòng từ Misaeng phù hợp vai thực tập sinh. Chưa có bản mới từ nhà phát hành cho phép dùng. | Chưa có ảnh mới |
| [Thức Tỉnh Đê](<https://fptshop.com.vn/tin-tuc/danh-gia/la-bai-meme-172257>) | Thấy Tom, tên lá và nguyên câu “Thức tỉnh đê”. Chưa có bản tác giả khác quyền rõ. | Chưa có ảnh mới |
| [Tôi Đánh Giá Abcxyz Của Bạn](<https://www.youtube.com/watch?v=X5n0QcHp0Bo>) | Ảnh bìa nằm trong một tập của series, không phải ảnh riêng cho toàn playlist. Chưa có bản mới xác minh được quyền. | Chưa có ảnh mới |
| [Tôi Đánh Giá Abcxyz Của Bạn #Hai Mươi Hai (Phím Số Của Tôi Bị Liệt)](<https://www.youtube.com/watch?v=qRgkYXpw1Zw>) | Khung ACN chấm Minecraft từ video quy định. Tiêu đề viết số bằng chữ chưa hiện trong khung. | Chưa có ảnh mới |
| [Tổng Tài Giấu Thân Phận](<https://www.youtube.com/watch?v=vprDp2EXCvg>) | Ảnh nam chính ăn mặc xuề xòa cạnh xe sang phù hợp mô-típ giấu thân phận. Video chưa xác minh được quyền. | Chưa có ảnh mới |
| [Trợ Lý Đặc Biệt](<https://mydramalist.com/character/cha-seong-hun>) | Poster nhân vật trợ lý Cha Sung-hoon của Business Proposal. Chưa có ảnh nhà phát hành cho phép dùng lại. | Chưa có ảnh mới |
| ["Trời Lạnh Rồi, Cho Nhà Họ Vương Phá Sản Đi"](<https://baike.sogou.com/v70768353.htm>) | Văn bản tiếng Trung hiện đúng câu về trời lạnh và cho tập đoàn họ Vương phá sản. | Chưa có ảnh mới |
| [Truy Thê Hoả Táng Tràng](<https://www.youtube.com/watch?v=TwmcQBs6elM>) | Ảnh hai nhân vật trong văn phòng, nguồn phim có mô-típ theo đuổi vợ cũ. Khung đơn chưa thể hiện diễn biến đó. | Chưa có ảnh mới |

### 33 lá còn lại trong lần quét đầu

| Lá · nguồn của ứng viên cũ khi có | Kết quả xem ảnh và đối chiếu nguồn | Tệp mới |
| --- | --- | --- |
| [24 Giờ Trước Khi Thi](<https://www.youtube.com/shorts/AyjIm7HoRUY>) | Khớp. Nhân vật áo vàng dưới đúng dòng “me 24 hours before the exam”. | Chưa có ảnh mới |
| [AI Không Thể Thay Thế Những Meme Này](<https://www.youtube.com/watch?v=-AJGpIAnTQA>) | Có ACN trước micro và liên kết đúng tập. Riêng ảnh tĩnh không thể hiện chủ đề AI. | Chưa có ảnh mới |
| [Bảnh Ơi](<https://thuthuatnhanh.com/hinh-anh-kha-banh-trai-tim/>) | Người trong ảnh tham khảo đeo kính đen, cười và làm hình trái tim, khớp tạo hình trong hồ sơ lá. | Chưa có ảnh mới |
| [Bảo Vệ Đồ Án](<https://mydissertationeditor.com/dissertation-memes-for-every-season/>) | Tranh xkcd dùng kiếm để chơi chữ “defend”. Có thêm bản khắc về một buổi bảo vệ luận án. | Đã thêm d1 |
| [Bồi Thường Gấp Mười](<https://www.youtube.com/watch?v=LO7p7ddihoY>) | Poster có tình huống đổi tiền của đôi nhân vật trong phim. Không thể đọc ra hệ số gấp mười từ riêng khung hình. | Chưa có ảnh mới |
| [Bugatti Màu Gì?](<https://www.youtube.com/watch?v=kFx8ZrWIV48>) | Ảnh có xe màu đồng và nguyên câu hỏi “What color is your Bugatti?”. Đúng câu đùa. | Chưa có ảnh mới |
| [Cá Mập Sấu Bom Giày](<https://www.youtube.com/watch?v=sC6pe39ATHs>) | Cá mập mang giày, cá sấu máy bay và dấu cộng thể hiện đúng hai thành phần ghép. | Chưa có ảnh mới |
| [Cần Cù Thì Bù Siêng Năng](<https://palada.vn/can-cu-bu-thong-minh/>) | Chú thích trên ảnh ghi đúng câu lặp nghĩa. Chân dung được thể hiện bằng hình vẽ. | Chưa có ảnh mới |
| [Cô Đã Thành Công Chọc Giận Tôi](<https://www.qiubiaoqing.com/img/gif/detail/608a678f49b1a.html>) | Hình đang dùng ghi 引起我的注意, nghĩa là “thu hút sự chú ý của tôi”. Lá cần câu “chọc giận tôi”. Chưa tìm được bản khớp. | Chưa có ảnh mới |
| [Đi Học Hộ](<https://www.pinterest.com/burge0272/attendance/>) | Caption có 80 chữ ký khi lớp chỉ có 35 sinh viên, khớp trò ký tên đi học hộ. | Chưa có ảnh mới |
| [Đổi trắng thay đen](<https://commons.wikimedia.org/wiki/File:Staunton_chess_set_in_black_and_white.jpg>) | Dòng thiết kế dành ảnh cho chủ lá tự gắn. Hiện chỉ mục đang trỏ đến ảnh bàn cờ của luồng cũ. | Chưa có ảnh mới |
| [Feat.](<https://www.youtube.com/watch?v=gUr4qp6YGLs>) | Bìa Ngọt và Đen đúng ý hợp tác nhưng trùng bìa lá Cho Tôi Lang Thang. Ứng viên c2 cũ ghi “Đen ft Ngọt”. | Chưa có ảnh mới |
| [Full HD Không Che](<https://www.pinterest.com/pin/1097119159234325367/>) | Tên pin gợi “full hd k che”. Khung ảnh không có câu chữ đủ để xác nhận nhân vật hoặc trò đùa. | Chưa có ảnh mới |
| [Hội Đồng Chấm Thi](<https://mindthegraph.com/blog/dissertation-defense/>) | Tranh cũ có năm kiểu giám khảo. Có thêm tranh châm biếm cảnh thí sinh đối diện bàn giám khảo. | Đã thêm d1 |
| [Hôn Trán](<https://www.youtube.com/watch?v=WxIJXLz1viU>) | Vị trí môi và trán cùng caption “Forehead kiss?!” cho thấy đúng hành động. | Chưa có ảnh mới |
| [Keo Dán Mắt](<https://theselfishmeme.co.uk/meme-rua-mat>) | Tranh đánh tráo lọ nhỏ mắt và chai keo đúng trò đùa. Chữ “502” vẫn hiện trong ảnh, trong khi dòng thiết kế yêu cầu tránh tên thương hiệu. | Chưa có ảnh mới |
| [Kha Khen Ông Trời](<https://www.pinterest.com/pin/965318501375439236/>) | Ảnh là bằng khen chế. Chưa thấy đúng câu “Khá khen ông trời” của pin tham khảo. | Chưa có ảnh mới |
| [Khoá Căn Cứ](<https://www.deviantart.com/megatalks/art/Steal-A-Brainrot-Base-1217312138>) | Căn cứ Roblox có hàng rào laser và đồng hồ “Locked: 60s”, đúng trạng thái khóa. | Chưa có ảnh mới |
| [Khúc Gỗ Múa Ba Lê](<https://music.youtube.com/playlist?list=OLAK5uy_k8fV-bKODOCydJVXSGQUJh5ACPJvg7vSk>) | Hai nhân vật được ghép trong tư thế múa, tên cả hai hiện ở đầu hình. | Chưa có ảnh mới |
| [Khum Bít Nói J](<https://www.pinterest.com/pin/846817536208234811/>) | Khớp phần nhìn. Caption “khum bít nói j” hiện ngay phía trên người cầm cúp. | Chưa có ảnh mới |
| [Mang Thai Bỏ Trốn](<https://www.youtube.com/watch?v=8p1SUPNNH6o>) | Khung có mẹ, trẻ nhỏ và nam chính trong nguồn phim. Hình tĩnh chưa thể hiện việc bỏ trốn lúc mang thai. | Chưa có ảnh mới |
| [Muốn Bùng Cháy](<https://znews.vn/anh-dich-sai-ve-tho-bay-mau-bi-cong-dong-nuoc-ngoai-che-gieu-post507076.html>) | Khớp. Tranh thỏ trắng trên ngọn lửa có nguyên câu “Muốn bùng cháy!”. | Chưa có ảnh mới |
| [Người Phụ Nữ Của Tôi, Ai Dám Động?](<https://v.qq.com/x/page/z3360z3qmwa.html>) | Hai khung cùng nhân vật từ đoạn phim tham khảo. Không thấy phụ đề xác nhận nguyên câu thoại. | Chưa có ảnh mới |
| [Phản Dame](<https://unsplash.com/photos/two-silver-swords-on-shield-6CfpUEmNWAU>) | Ảnh khiên và hai kiếm chỉ gợi phản đòn. Hai biểu tượng mũi tên tải thử không thể hiện luật mỗi bên chịu một nửa. Chưa tìm được lá chế gốc. | Chưa có ảnh mới |
| [Server Việt Nam](<https://www.youtube.com/watch?v=eOdhmmvZCWY>) | Ảnh Liên Minh có caption tiếng Việt và chỉ số ping đỏ. Khớp ngữ cảnh chơi ở máy chủ Việt Nam. | Chưa có ảnh mới |
| [Tấm Ảnh May Mắn Của Người Hâm Mộ](<https://www.pexels.com/photo/1884574/>) | Đã tìm lại bài gốc PLO ngày 18/10/2019. Bài nói về hai hành khách chụp với HLV Park và quà có chữ ký. Ảnh khán đài hiện tại chỉ minh họa chung. | Chưa có ảnh mới |
| [Tân Sinh Viên](<https://evbn.org/top-7-anh-che-sinh-vien-moi-nhat-nam-2022-1657740413/>) | Tranh cũ hỏi “Ai mới đậu đại học nghe đây!”. Có thêm khung hình sinh viên năm nhất Harold Lamb trong phim hài năm 1925. | Đã thêm d1 |
| [Tắt Stream Đi Ngủ](<https://uk.pinterest.com/pin/cute-4x-animated-twitch-stream-screens-8bit-pixel-art-offline-banners-starting-ending-offline-brb-kawaii-sweet-dreams-night-skies-etsy-canada--1020909809270641669/>) | Màn chờ đêm màu tím ghi “Stream is ending”, đúng tín hiệu kết thúc buổi phát. | Chưa có ảnh mới |
| [Thắng Ngọt Lè Lưỡi](<https://www.pinterest.com/pin/1066860599233164297/>) | Khớp biểu cảm. Chân dung đen trắng đeo kính có động tác lè lưỡi. Bản khác chưa xác minh được nguồn. | Chưa có ảnh mới |
| [Thắng Ngọt Tóc Vàng](<https://tuoitre.vn/lan-dau-tien-thang-ngot-len-tieng-sau-tuyen-bo-ngung-hoat-dong-cua-ban-nhac-20240328191940532.htm>) | Ảnh sân khấu có ca sĩ tóc sáng màu, đeo kính, áo trắng và guitar. Màu tóc khớp mô tả. | Chưa có ảnh mới |
| [Thư Ký Mới Vào Làm](<https://www.youtube.com/watch?v=zi8oNj24uus>) | Khung tuyển dụng có nữ chính áo sơ mi ngồi trước người phỏng vấn. Chức danh thư ký dựa trên nguồn phim. | Chưa có ảnh mới |
| [Thuật Toán Đề Xuất](<https://filmora.wondershare.com/image-to-video/italian-brainrot-meme.html>) | Ảnh có bảng xếp hạng nhân vật Brainrot và giao diện video ngắn. Minh họa đề xuất nội dung, không thấy trực tiếp thuật toán. | Chưa có ảnh mới |
| [Trúng Tủ](<https://vietgiaitri.com/den-vau-tro-thanh-thanh-phan-de-thi-van-2019-mv-hai-trieu-nam-dung-top-1-trending-20190625i4057303/>) | Meme đặt Đen Vâu dưới đề thi Văn 2019, đúng tình huống đoán trúng đề. | Chưa có ảnh mới |

Riêng Tấm Ảnh May Mắn Của Người Hâm Mộ, bài PLO kể việc hai hành khách gặp HLV Park Hang-seo và nhận quà có chữ ký. Ảnh khán đài đang có không tái hiện câu chuyện. [Bài PLO gốc ngày 18/10/2019](https://plo.vn/nhung-tam-anh-may-man-cua-nguoi-ham-mo-bong-da-viet-nam-post545687.html)

### 25 lá Spotify Wrapped xuất hiện trong khi rà soát

| Trang của Spotify | Các lá đã kiểm tra | Kết quả |
| --- | --- | --- |
| [Wrapped 2022](<https://newsroom.spotify.com/2022-11-30/get-to-know-your-music-listening-personality-from-2022-wrapped/>) | The Adventurer, The Deep Diver, The Devotee, The Early Adopter, The Enthusiast, The Fan Clubber, The Jukeboxer, The Nomad, The Replayer, The Specialist, The Time Traveler, The Voyager | 12 đồ họa tên nhóm tính cách. Chữ trên ảnh khớp tên lá. |
| [Wrapped 2023](<https://newsroom.spotify.com/2023-11-29/me-in-2023-streaming-habits-wrapped/>) | Alchemist, Collector, Cyclops, Mastermind, Roboticist, Shapeshifter, Vampire | 7 hình nhân vật. Đã đối chiếu đồ họa và tên tệp chính thức của từng nhân vật. |
| [Wrapped 2025](<https://newsroom.spotify.com/2025-12-03/wrapped-clubs-overview/>) | Cloud State Society, Club Serotonin, Cosmic Stereo Club, Full Charge Crew, Grit Collective, Soft Hearts Club | 6 phù hiệu câu lạc bộ. Đã đối chiếu hình với tài nguyên mang tên tương ứng. Soft Hearts Club dùng khung tím có mặt người. Cloud State Society dùng hình ngồi thiền. |

## So sánh với task 6 và kiểm tra cuối

Manifest của task 6 có **61 lá, 130 WebP** mang ghi chú `codex: `. Đã mở giải mã 130 tệp và đối chiếu được 130 SHA-256 khác nhau. Task 6 phủ 35/37 lá từng bị loại và 26/33 lá chưa duyệt ở lần quét đầu. Bảy lá chưa chính thức nhận d1 ở đợt này đều đã có ứng viên task 6. Mười ba lá nhận d1 ở nhóm ảnh trùng nằm ngoài danh sách 61 lá đó. Cả 20 tệp mới đều khác SHA-256 với toàn bộ 130 tệp của task 6.

Các ứng viên task 6 thường có giá trị nhất ở đúng câu chữ hoặc đúng tập phim. Ở Aura Farming, bản cũ có Piccolo và caption, còn d1 minh họa cơ chế tích Aura. Ở Bảo Vệ Đồ Án, bản xkcd dùng lối chơi chữ và d1 cho thấy buổi bảo vệ luận án. Ở Mèo Cau Có, đã bỏ một ảnh tải về trùng góc bị loại và so với cả ba ảnh task 6 trước khi giữ góc chụp VidCon khác. Người duyệt vẫn có thể chọn từng phương án cũ.

Đã chạy lại `node scripts/images/build-index.mjs`, đọc lại cả hai chỉ mục, và kiểm tra thứ tự ứng viên cũ trên đủ 20 lá. Đã đối chiếu SHA-256 toàn bộ 1.272 ảnh chính thức với lần quét đầu. Trong bản dựng trang duyệt chạy trên máy, đã tìm đủ 20 lá bằng tên, mở từng thẻ, xác nhận ảnh giải mã ở đúng chiều rộng, ghi chú downloader và liên kết nguồn trong hộp chi tiết. Việc gắn ảnh chính thức thuộc bước duyệt của chủ dự án.

Trên máy, kết quả so ảnh, SHA-256 trước khi thêm ứng viên, kết quả Playwright và sổ đối chiếu 20 tệp nằm trong `.runtime/task2/` của media-downloader. Trong repo game, tra danh sách nguồn và thông tin từng ảnh ở [manifest downloader](https://github.com/JameSteven404/meme-duel/blob/main/public/cards/_candidates/manifest.zzzzzz-downloader.json).
