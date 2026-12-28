# Hai tộc meme

Mỗi meme thuộc đúng một tộc.

- **Meme GIF** (185 lá): người ta biết tới nó qua thứ có chuyển động, như clip, điệu nhảy hay cảnh phim.
- **Meme tĩnh** (330 lá): người ta biết tới nó qua một tấm ảnh, một câu nói hay một khung truyện.

Phép và bẫy không có tộc. Tộc chỉ là nhãn: không lá nào mạnh hơn nhờ tộc, luật và máy tập không đọc tới tộc.

Danh sách nằm ở một chỗ duy nhất là `unity/MemeDuel/Assets/Scripts/Client/Clans.cs`. Muốn chuyển một lá sang tộc kia, thêm hoặc xoá mã của lá ở đó rồi chạy `node scripts/arena/print.mjs` để in lại mặt lá.

## Ảnh động trong lá và khi triệu hồi

Lá quái có tệp GIF thật thì ảnh trong lá chạy liên tục ở mọi chỗ thấy mặt lá: trên tay, trên bàn, bảng đọc lá, Kho bài. Khi triệu hồi, chính GIF đó là cảnh triệu hồi: nhân vật bỏ nền, nhảy ra khỏi ô ảnh, đứng cao gần hết màn hình cạnh tên lá cỡ lớn rồi lao ngược vào lá trên ô. Clip không tách được nhân vật (ghi trong `arena/data/cutouts.json`) thì mở to cả khung ảnh giữa màn hình rồi khép lại thành lá.

Mọi lá khác đứng yên hoàn toàn. Không còn chuyển động lắc, nhún dựng từ ảnh in, cũng không còn 18 cảnh 2D vẽ tay trước đây.

Tắt được trong **Cài đặt → Trận đấu → Ảnh GIF trong lá**. Chọn **Chuyển động → Giảm** cũng dừng mọi ảnh. Ảnh lá thấp hơn 72 điểm (danh sách, nhật ký) dùng ảnh in, và tối đa 16 GIF chạy cùng lúc.

Cách thêm GIF thật:

1. Đặt tệp vào `arena/local/motion`, tên tệp là mã lá, ví dụ `MM-02.gif`. Nhận `.gif`, `.mp4`, `.webm`, `.webp`, `.mkv`. Mỗi mã chỉ giữ một tệp.
2. Ghi `title`, `author`, `source`, `license` của tệp vào `arena/data/motion.json`, theo mã lá, thêm `terms` là địa chỉ trang giấy phép nếu có. Muốn lấy đúng đoạn và đúng khung thì ghi thêm `start` (giây bắt đầu), `seconds` (dài mấy giây) và `window` là `[x, y, cạnh]` của ô vuông, tính theo điểm ảnh của tệp gốc. Phần ô vuông nằm ngoài hình được tô trắng, muốn màu khác thì thêm mã màu vào cuối `window`.
3. Chạy `node scripts/arena/motion.mjs`. Máy cần có ffmpeg.
4. Chạy `python scripts/arena/cutouts.py MM-02` để tách nhân vật, `--sheet <ảnh.jpg>` để xem kết quả, rồi `--pack` để đưa vào game. Hình đã tách nằm trong kho riêng `cutouts-gif` và theo cùng giấy phép với clip gốc.

Cả `arena/local/motion` lẫn thư mục ảnh đã chuyển đều không nằm trong git. Dựng bản phát hành ở máy khác thì chép clip gốc của những lá đã có phép vào `arena/local/motion` rồi chạy lại bước 3 và `--pack` ở bước 4. Bước kiểm sẽ dừng nếu thiếu clip đã có phép, hoặc clip trong game không khớp tệp gốc. Tên tác giả và giấy phép hiện ở trang **Ghi nguồn** (`Nguon-anh.html`) đi kèm game.

Tệp được cắt vuông 480 × 480, tối đa 3 giây, 25 hình mỗi giây, không tiếng. Công cụ đo độ chớp theo WCAG 2.3.1: clip nào chớp quá ba lần một giây mới bị làm dịu, vì làm dịu khiến hình nhoè đi.

Clip chưa có phép của chủ thì ghi thêm `"trial": true`. Clip đó chạy được trong bản dựng trên máy bạn, còn gói phát hành (`build.ps1 -ReleaseZip`) sẽ liệt kê các clip này và dừng cho tới khi bạn xoá chúng khỏi `StreamingAssets/Motion`. Mỗi lần chạy lại bước 3, clip thử sẽ được tạo lại. Có phép rồi thì bỏ `trial` và ghi lại `license`.

Cảnh thắng Vũ Công Người Brazil dùng tấm `Motion/vu-cong.jpg`, do `scripts/arena/dancer.py` cắt từ GIF gốc (chỉ bỏ nền đen). Chưa rõ chủ của GIF nên tấm này cũng là hình chạy thử: có trong bản dựng trên máy bạn, và gói phát hành sẽ dừng cho tới khi có phép hoặc xoá nó. Không có tấm này thì cảnh dùng mặt lá X1.

## Lá nên xem lại

100 lá dưới đây chưa đủ chứng cứ để chắc tộc nào.

### Đang xếp vào Meme GIF (34)

| Mã | Tên | Vì sao |
|---|---|---|
| 5B5 | Rush B Không Dừng | Câu hô Rush B, sớm nhất từ video YouTube 2010 |
| AE-10 | Có Gì Hài Hơn 24? 25! | Cảnh SpongeBob đố Patrick số hài hơn 24, có ảnh mẫu |
| AE-E4 | Anh Em Mình Cứ Thế Thôi, Hẹ Hẹ Hẹ Hẹ | Tiếng cười hẹ hẹ được cho là từ livestream Tú Sena |
| AH-E5 | Hội Đồng Không Ai Hỏi | Ảnh động nhóm Stardust Crusaders đi tìm người đã hỏi |
| BD1 | Quang Hải Đang Làm Thơ Trên Sân Cỏ | Lời bình trực tiếp của BLV Tạ Biên Cương trên truyền hình |
| CE1-MX-E1 | Buổi Live 24 Giờ | Ý tưởng về buổi livestream của Độ Mixi, chưa có nguồn |
| CKG-E4 | CKG Mất Chất | Câu “mất chất” lan từ các video của Sangtraan |
| CKG3 | Ăng Seng | Câu cửa miệng Ăng Seng từ buổi phát của Sangtraan |
| CKG4 | Nếu Mày Nhảy Thì Tao Nhảy | Đoạn nhảy của Sangtraan, chưa xác nhận đúng clip |
| CKG5 | Remind Pikachu | Video Remind mặc đồ Pikachu dẫn chương trình VCS |
| CP34 | "Tôi Có Thể Làm Cả Ngày" | Cảnh phim Captain America nói câu này, có cả ảnh mẫu |
| CS2 | Thằng Bạn Cầm P90 Chạy Thẳng | Trò Rush B lan từ video chơi CS, nguồn là video |
| CS4 | Một Phát Deagle | Tiếng hô One Deag trong video bắn Counter-Strike |
| CS5 | Ok Let's Go | Tiếng hô đầu vòng Counter-Strike, dùng trong clip chế game |
| CW8 | Kurimanju "Puhaa!" | Tiếng thở dài Kurimanju, nổi qua video diễn viên hài bắt chước |
| DO2 | Doraemon Lục Túi | Cảnh Doraemon cuống cuồng lục túi, ném đồ tứ tung |
| F1-17 | Simply Lovely | Câu cửa miệng Verstappen nói sau các chặng đua |
| GS10 | Rap God | Hữu Trung bình luận giao tranh nhanh như đọc rap |
| GS3 | Susan 0175 | Trận Nasus 0/17/5 của Thầy Giáo Ba trên sóng |
| HY1 | Khai Phá Giả Lục Thùng Rác | Cảnh lục thùng rác trong game và video Trash Can Song |
| HY28 | Robin Hát | Bài hát Had I Not Seen the Sun của Robin |
| JJ-E5 | Gold Experience Requiem | Cảnh anime GER nói Diavolo không bao giờ tới được sự thật |
| JJ-E6 | Made in Heaven | Cảnh Made in Heaven tăng tốc thời gian, trò đùa tua nhanh |
| JJ10 | MUDA MUDA MUDA | Cảnh anime JoJo tung chuỗi đấm hô Muda liên hồi |
| JJ11 | ZA HANDO! | Cảnh anime Okuyasu vung tay hô Za Hando |
| JJ5 | Câu Tiếp Theo Của Ngươi Là… | Cảnh Joseph đoán câu tiếp theo, lan qua video tổng hợp |
| JJ6 | I, Giorno Giovanna, Have a Dream | Cảnh Giorno nói về ước mơ trong anime Golden Wind |
| LK-08 | He Chose… Poorly | Cảnh phim The Last Crusade chọn nhầm chén kèm lời thoại |
| MC9 | Hừm. (Dân Làng) | Tiếng “hừm” lặp lại của dân làng trong game Minecraft |
| OP6 | Chopper: Khen Tôi Cũng Chẳng Vui Đâu, Đồ Ngốc! | Cảnh anime Chopper uốn éo chối lời khen |
| RP9 | Cười Mỉm Và Im Lặng | Shkreli cười mỉm trong phiên điều trần, dùng làm ảnh động |
| US2 | Tiếng Thét Đại Bàng Hói | Phim lồng tiếng diều hâu đuôi đỏ cho đại bàng hói |
| US3 | Đại Bàng Hói Kêu Thật (Chíp Chíp) | Trò đùa dựa trên clip tiếng kêu thật của đại bàng hói |
| VT5 | Ahoy! | Lời chào Ahoy của Houshou Marine lan từ các buổi stream |

### Đang xếp vào Meme tĩnh (66)

| Mã | Tên | Vì sao |
|---|---|---|
| 5B9 | Kỹ Năng 1 Tâm Sự, Kỹ Năng 2 Bia Rượu | Câu Mimosa trêu Bomman kèm ảnh bàn nhậu, chưa thấy clip gốc |
| AE-E1 | Đi Bão AFF Cup 2018 | Ảnh chụp đi bão ở Hà Nội và loạt ảnh chế |
| BR-12 | Bánh Mì Tên Lửa | Chưa có meme gốc, chỉ có ảnh ổ bánh có cánh |
| BR-13 | Cá Rô Cầm Dép Lào | Ý tưởng tự nghĩ, hồ sơ không có clip gốc |
| CE1-CKG-E1 | Gà Chiên Vàng | Ảnh chụp bốn miếng gà rán, chưa rõ trò đùa gốc |
| CE1-F1-3 | Honey Badger | Biệt danh Ricciardo, fan dùng trong ảnh chế chia tay |
| CE1-MX4 | Tộc Trưởng Cosplay Đô Đốc | Ảnh Độ Mixi nhả khói trong tuyển tập, chưa rõ clip gốc |
| CE1-SV-E2 | Lớp Trưởng | Ảnh Woody cầm mặt nạ giống mình, ghép lời Việt |
| CK-09 | Thân chưa mà giỡn | Câu nói hot 2025 trong bình luận, chưa thấy clip gốc |
| CK-E5 | Anti-fan cứng | Chưa rõ gốc, tư liệu chỉ có ảnh phản ứng game thủ |
| CS7 | Smurf Ở Rank Bạc | Ảnh chế có chữ nhại lời thoại của Bane |
| CW1 | Chiikawa Khóc | Hình vẽ Chiikawa rưng rưng, dùng làm nhãn dán lẫn GIF |
| CW4 | Usagi – Fūn? (フゥーン？) | Khung truyện Usagi với bóng thoại フゥーン |
| CW5 | Usagi Cướp Đồ Ăn | Ảnh Usagi ăn ngon lành kèm câu His greed sickens me |
| DD4 | Đi Ngang Bán Xì Dầu 路过卖酱油 | Hình người đội nón gánh hai chum xì dầu |
| DO3 | Nobita Ngủ Trong 0,93 Giây | Trang truyện Doraemon tập 30 ghi Nobita ngủ sau 0,93 giây |
| DO6 | Xeko Khoe Đồ Chơi Mới | Ảnh mẫu Xeko nhắm mắt cười tự mãn trên Imgflip |
| F1-24 | Mazespin | Biệt danh chơi chữ Mazespin, không gắn riêng một clip |
| GI25 | Ước Gì Mình Là Slime | Câu bình luận đùa dưới tranh vẽ có con Slime |
| GI4 | Zhongli Quên Mang Mora | Ảnh Zhongli kèm phụ đề về Mora, trò đùa quên tiền |
| GS-E2 | Thầy Ba Xin Pelu Đừng Phán Nữa | Biệt danh tiên tri ngược và bình luận của Thầy Ba |
| HY-E5 | Proxy Belle Và Wise | Trò đùa bằng chữ về danh tính Phaethon và logo trên Eous |
| HY14 | Bangboo "En Nah! Ah!" | Tiếng kêu Bangboo nhại bằng chữ, không có clip cụ thể |
| HY15 | Nicole Cháy Túi | Trò đùa bằng chữ về Nicole nợ hóa đơn |
| HY23 | Cảnh Nguyên Ngủ Gật | Biệt danh Tướng quân ngủ gật, không gắn riêng một clip |
| HY5 | March 7th Xin Chụp Một Tấm | Ảnh March 7th nhìn điện thoại, chưa rõ meme gốc |
| HY8 | Sparkle Là Goat | Lời khen best wingwoman trong bài đăng Reddit |
| HY9 | Keep Gambling | Ảnh ghép Aventurine giữa tiền bay với chữ Keep Gambling |
| JJ1 | Yare Yare Daze | Câu cửa miệng Jotaro, lan bằng chữ và ảnh chạm vành mũ |
| JJ12 | Killer Queen Đã Chạm Vào Lá Đó | Câu chế thay đồ vật, ghép lên ảnh Killer Queen |
| JJ2 | Kono Dio Da! | Ảnh chụp mặt Dio sửa phụ đề, lan chủ yếu dạng ảnh chế |
| JJ29 | Ichiban Yori No.2 | Câu cửa miệng Hol Horse, lan qua ảnh chế |
| LC2 | Mèo Của Tổng Tài | Ảnh chân dung mèo Ba Tư, chưa có bản chế gốc |
| LK-05 | Tới công chuyện | Câu bình luận và ảnh chế hai mèo ôm nhau |
| LL13 | Rengar Nhảy Từ Bụi | Trò đùa Rengar nhảy từ bụi, không có clip riêng |
| LL2 | Captain Teemo Reporting For Duty! | Câu thoại Teemo được nhắc bằng chữ, không có clip riêng |
| LL20 | Darius Úp Rổ | Tranh trang phục Darius bóng rổ, không rõ clip gốc |
| LL9 | Demacia! | Tiếng hô của Garen, không gắn với clip cụ thể nào |
| MN14 | Ghast Khóc | Hình Ghast rơi nước mắt, chưa rõ bản meme gốc |
| MX16 | Nghèo Nhưng Không Hèn | Câu nói có từ 2012, chưa có clip đối chứng |
| MX8 | Tộc Trưởng Há Hốc Mồm | Khung hình Độ Mixi mắt tròn, miệng chữ O |
| MX9 | Tộc Trưởng Like Mạnh | Ảnh Độ Mixi bĩu môi giơ ngón cái trên Pinterest |
| N22 | Bàn Nhậu Thiếu Một Người | Ý tưởng tự viết, chưa có clip hay ảnh gốc |
| N4 | Hỏi Câu Nào Khó Câu Đó | Chưa có meme gốc, chỉ là câu chữ trên bàn nhậu |
| N6 | Thua Đời | Câu chữ tự trào “thua đời 1-0”, không có clip riêng |
| NR1 | Dattebayo! | Câu cửa miệng Naruto trên ảnh phụ đề, không có clip riêng |
| NR8 | SHANNARO! | Tiếng hô của Sakura trong ảnh chế có phụ đề |
| OP1 | Tôi Sẽ Trở Thành Vua Hải Tặc! | Câu thề Luffy lặp nhiều lần, lan qua tranh chế |
| OP8 | SUPER! | Dáng ghép tay hình sao của Franky, không có clip riêng |
| PJ3 | Shizuku Lạc Đường | Ảnh chế Reddit Shizuku lạc đường dù cầm bản đồ |
| PJ7 | I Am a Star! | Ảnh Tsukasa dang tay ghép chữ “bro think he a star” |
| PJ9 | Rui Và Phát Minh Nổ Tung | Tranh Rui với vụ nổ sau lưng, đùa về phát minh |
| PK22 | Eevee | Tranh Eevee kèm câu đùa chữ, không thấy clip gốc |
| PN12 | Thì Ra Mày Chọn Cái Chết | Khung Saruman kèm chữ So You Have Chosen Death |
| PT22 | Đứa Trẻ Vô Tư Năm Ấy… Giờ Vô Dụng | Ảnh mèo trên xe đạp kèm câu chơi chữ vô dụng |
| RL28 | Chúng Tôi Đơn Giản Là Phân Giải 144p | Nhãn Ultra HD 4K vỡ hạt, dù có bản GIF |
| RL6 | Nhà Ráng Tạo Nội Dung | Câu chơi chữ đổi sáng thành ráng, lan bằng chữ |
| SV-02 | Sinh Viên Cày Đêm | Bộ ảnh mắt thâm quầng trêu sinh viên ôn thi đêm |
| TG-10 | Ra đê mà ở | Khung Squidward ngồi thùng giấy cầm cốc, mẫu Spare Change |
| TG-12 | Hồi sinh sau deadline | Ảnh mẫu Gene Wilder cắt từ phim Young Frankenstein |
| TL-01 | Tôi hỏi | Khung ảnh có chữ I asked đáp trò ai hỏi |
| VC4 | Rin và Len Trên Xe Lu | Tranh Rin Len lái xe lu, dù khởi nguồn từ video Niconico |
| VT20 | Vedal trong VRChat | Trò đùa Vedal đổi dạng rùa và ếch, không có clip riêng |
| VT4 | Doog | Biệt danh chơi chữ DOOG và tranh chó mang tóc Korone |
| VT6 | Elite | Biệt danh Elite của Sakura Miko, không gắn một clip riêng |
| VT8 | Suicopath | Tranh hai ô Suisei vui vẻ rồi tối sầm |

## Lá đã chắc

### Meme GIF (151)

| Mã | Tên | Vì sao |
|---|---|---|
| 5B7 | Clutch 1 Đánh 5 | Clip donk đấu một chọi năm với Vitality trên Nuke |
| AE-03 | Ae mình cứ thế thôi hẹ hẹ | Tiếng cười cắt từ livestream Tú Sena, lan qua video TikTok |
| AE-04 | Just Do It! | Video Shia LaBeouf hô Just Do It trước phông xanh |
| AE-08 | City boy | Clip hai cảnh sát hô “City boy” được cắt làm phản ứng |
| AE-E5 | Gatsby Nâng Ly | GIF Gatsby nâng ly, lan trên Tumblr từ tháng 5/2013 |
| BD-E4 | Cái Chân Trái Ma Thuật | Pha sút phạt cầu vồng trong tuyết của Quang Hải |
| BD14 | Pha Phối Hợp Xứng Đáng Đưa Vào Sách Giáo Khoa | Câu bình luận truyền hình trận Việt Nam gặp UAE |
| BD20 | Ronaldo Ngã Ngửa Khi Ăn Mừng Siuuu | Đoạn quay Ronaldo ngã ngửa khi nhảy Siuuu trận Al-Fateh |
| BR-01 | Tralalero Tralala | Video AI cá mập Tralalero Tralala đi giày xanh |
| BR-02 | Bombardiro Crocodilo | Video AI cá sấu máy bay có giọng đọc tiếng Ý |
| BR-03 | Tung Tung Tung Sahur | Video AI TikTok khúc gỗ cầm gậy gọi Sahur. |
| BR-04 | Ballerina Cappuccina | Video AI Italian Brainrot về vũ công đầu tách cà phê. |
| BR-05 | Cappuccino Assassino | Video AI brainrot Ý, tách cà phê sát thủ kèm giọng đọc |
| BR-06 | Chimpanzini Bananini | Video AI Italian Brainrot về tinh tinh trong quả chuối. |
| BR-07 | Lirilì Larilà | Video AI Lirilì Larilà voi xương rồng |
| BR-08 | Brr Brr Patapim | Video AI Italian Brainrot, Patapim giữa rừng kèm giọng đọc |
| BR-09 | Boneca Ambalabu | Video AI Boneca Ambalabu đầu ếch thân lốp |
| BR-10 | Frigo Camelo | Lạc đà tủ lạnh từ video AI Italian Brainrot |
| BR-11 | Trippi Troppi | Video AI Italian Brainrot mèo lai tôm |
| BR-21 | Bombombini Gusini | Video AI Italian Brainrot, ngỗng máy bay kèm giọng đọc |
| BR-22 | La Vaca Saturno Saturnita | Bò Sao Thổ từ video AI Italian Brainrot có nhạc |
| BR-23 | Trulimero Trulicina | Mèo lai cá từ video AI Italian Brainrot |
| BR-24 | Glorbo Fruttodrillo | Cá sấu dưa hấu từ video AI Italian Brainrot |
| BR-25 | Burbaloni Luliloli | Chuột lang nước vỏ dừa từ video AI Italian Brainrot |
| BR-26 | Svinino Bombondino | Nhân vật lợn trong trào lưu video AI Italian Brainrot |
| BR-E1 | Tralalero Tralala vs Bombardiro Crocodilo | Video AI cá mập đấu cá sấu máy bay |
| BR-E2 | Ballerina Cappuccina và Tung Tung Tung Sahur | Video AI Ballerina Cappuccina múa bên Tung Tung Sahur |
| BR-E3 | Italian Brainrot (Bốn Ô) | Loạt video AI đọc, hát tên các nhân vật nối tiếp |
| BR-E4 | Italian Brainrot | Loạt video AI Italian Brainrot trên TikTok |
| BR-E5 | Chimpanzini Bananini (Dung Hợp) | Video AI Italian Brainrot về Chimpanzini Bananini. |
| BR-E6 | Anh Em Ném Bom | Video AI Bombombini Gusini trên TikTok |
| CE1-BR1 | Bobrito Bandito | Video AI Italian Brainrot có giọng đọc tên nhân vật |
| CE1-BR2 | Orangutini Ananassini | Video AI Orangutini Ananassini đười ươi thân dứa |
| CE1-BR3 | Tric Trac Baraboom | Video AI brainrot quả bí xanh chân to kèm nhạc. |
| CE1-BR4 | Udin Din Din Din Dun | Video AI brainrot quả cam mặt người cơ bắp |
| CE1-CKG1 | Jett Biên Hòa | Clip stream Sangtraan hóa trang Jett Biên Hòa |
| CE1-MM1 | Chipi Chipi Chapa Chapa | GIF mèo lắc đầu theo bài Dubidubidu |
| CE1-MM2 | Happy Happy Happy | Clip mèo nhảy theo nhạc “happy happy happy” |
| CK-02 | Còn cái nịt | Video Tiến Bịp kể chuyện nhặt tiền |
| CK-03 | Ối dồi ôi | Clip Huấn Hoa Hồng thốt Ối dồi ôi |
| CK-04 | Gét gô | Clip Tới Trời Thần thử thách sáu ngày sáu đêm, gét gô. |
| CK-E2 | Tham Lam, Ngu Dốt, Còn Cái Nịt | Clip Tiến Bịp chốt câu “còn cái nịt” |
| CP11 | Chằn Tinh Có Nhiều Lớp | Cảnh phim Shrek cầm củ hành giảng cho Donkey. |
| CP17 | Mèo Cầu Vồng Bánh Quy | Ảnh động mèo pixel Nyan Cat bay kéo đuôi cầu vồng. |
| CP41 | Ánh Mắt Tử Thần Của Em Trai Thợ Ống Nước | Clip Luigi liếc ngang khi vượt xe trong Mario Kart 8 |
| CS-E2 | Counter-Terrorists Win | Âm thanh báo thắng CS được ghép vào các clip chế |
| CS-E3 | Terrorists Win | Tiếng báo hết vòng CS ghép vào clip lật kèo |
| CS-E5 | Spinbot 360 Độ | Ảnh động nhân vật CS gian lận xoay vòng liên tục |
| CW-E2 | Chiikawa Nổi Giận | Ảnh động Angry Chiikawa cắt từ anime |
| CW3 | Hachiware Ôm Đàn Hát | Cảnh anime tập 11, Hachiware ôm đàn hát Hitorigotsu. |
| CW6 | Momonga Đòi Được Khen | Cảnh anime Chiikawa tập 157, Momonga đòi được khen. |
| CW7 | Rakko Ăn Parfait | Cảnh anime tập 54 Rakko ăn parfait dâu |
| DD10 | Cậu Có Áp Lực, Tôi Có Áp Lực 你有壓力，我有壓力 | Câu nói từ clip Bus Uncle trên xe buýt Hồng Kông 2006. |
| DD21 | Người Làm Công 打工人 | Câu chào dân đi làm lan từ video ngắn năm 2020 |
| DD6 | City Không City? City不City | Câu hỏi trong video du lịch của blogger 保保熊. |
| DD8 | Tôi Đã Dùng Hết Sức Mạnh Hồng Hoang 洪荒之力 | Clip Phó Viên Tuệ trả lời phỏng vấn ở Olympic Rio |
| DD9 | Tôi Khó Quá Rồi 我太难了 | Clip Kuaishou người đàn ông ôm trán than “tôi khó quá” |
| DO1 | "Doraemon Ơi!" | Cảnh anime Nobita khóc ré gọi Doraemon cứu. |
| F1-10 | Just Leave Me Alone, I Know What to Do | Đoạn radio đội đua của Kimi Räikkönen trên truyền hình |
| F1-11 | Bwoah | Clip phỏng vấn Kimi Räikkönen với tiếng đệm Bwoah |
| F1-15 | Smooth Operator | Đoạn Carlos Sainz hát Smooth Operator qua radio đội đua. |
| GI1 | Ehe Te Nandayo?! | Đoạn thoại Paimon chất vấn “ehe” trong Genshin |
| GI11 | Furina Khóc | Cảnh Furina khóc trong game, lan bằng nhiều GIF |
| GI23 | Qiqi Quên Mất Rồi | Video giới thiệu Qiqi quên câu tiếp theo |
| GI3 | Ehe~ (Venti) | Đoạn hội thoại Venti cười Ehe trong Genshin |
| GS1 | Vỗ Tay, Vỗ Tay, Vỗ Tay! | Clip PewPew nói vỗ tay châm chọc trên stream |
| GS15 | Để Tôi Kể Cho Các Ông Nghe | Câu mở màn kể chuyện của MisThy trên sóng |
| GS2 | Lee Sin Solo Tryndamere | Tiếng PewPew hét “Bố mày lại sợ mày quá” trên stream |
| GS5 | Tôi Nói Thật Với Các Bạn | Câu cửa miệng của Mimosa khi phát trực tiếp |
| HY-E2 | Herta — Kuru Kuru Kururin | Đoạn Herta xoay vòng lặp theo tiếng Kuru Kuru |
| HY17 | Ellen Joe Muốn Tan Ca | Đoạn phim chế Ellen sốt ruột chờ tan ca trên Bilibili |
| HY2 | Kuru Kuru Kururin! | Ảnh động Herta chibi xoay vòng kèm tiếng Kuru Kuru |
| HY24 | Blade | Video GMFU về Blade của Wenl trên YouTube |
| JJ-E2 | Star Platinum: ORA ORA ORA | Cảnh phim Star Platinum tung chuỗi đấm hô ORA |
| JJ-E3 | ZA WARUDO | Cảnh phim DIO hô Za Warudo dừng thời gian |
| JJ-E4 | Killer Queen Daisan no Bakudan: Bites the Dust | Cảnh phim JoJo tập 35 với tiếng hô Bites Za Dusto |
| JJ13 | Arrivederci | Cảnh anime Bruno chào Arrivederci bằng hai ngón tay |
| JJ20 | Pillar Men Thức Giấc | Cảnh anime Pillar Men thức giấc cùng nhạc nền. |
| JJ4 | NIGERUNDAYO! | Cảnh anime Joseph rủ Smokey bỏ chạy |
| JJ7 | Rerorerorero | Cảnh Kakyoin đảo lưỡi liên tục với quả anh đào |
| JJ8 | WRYYYYY | Cảnh DIO hét WRYYYYY trong JoJo |
| JJ9 | ORA ORA ORA | Cảnh Star Platinum đấm liên hoàn cùng tiếng hô ORA |
| LC4 | Brainrot Bàn Phím | Trào lưu 6-7 lan từ bài hát và clip múa tay. |
| LK-01 | Quay xe | Clip cãi nhau có câu gọi Hải quay xe. |
| LK-03 | Plot twist | Cảnh phim Luke hét “No” khi nghe Vader nhận là cha |
| LK-E1 | Cú lừa | MV Never Gonna Give You Up dùng để Rickroll. |
| LL18 | Lee Sin Đá Ngược | Pha Lee Sin đá ngược đối thủ của tuyển thủ inSec |
| LL21 | Kiss Cam – My Sister | Clip Kiss Cam trận khúc côn cầu, giơ biển My Sister |
| MC1 | Tôi… Là Steve | Cảnh Jack Black nói “I am Steve” trong phim Minecraft |
| MC13 | Gà Dung Nham | Bài hát Lava Chicken của Jack Black trong phim Minecraft |
| MC2 | Chicken Jockey! | Cảnh phim Minecraft “Chicken Jockey” khiến cả rạp hò hét |
| MM-01 | Mèo "Hả?" | Clip mèo trắng đốm đen há miệng kêu “Huh?” |
| MM-02 | Mèo Xoay Ú Ì Á | Video mèo mướp xoay theo nhạc Oo Ee A E A |
| MM-03 | Mèo Xoay Vòng Vòng | Clip mèo Maxwell xoay vòng |
| MM-06 | Mèo Chuối Khóc | Clip TikTok mèo trong vỏ chuối khóc nức nở |
| MM-08 | Mèo Đẩy Ly Khỏi Bàn | Clip mèo gạt ly khỏi bàn, ghép nhạc Thug Life. |
| MM-11 | Mèo Lắc Đầu Theo Nhạc | Clip mèo Minette lắc đầu theo nhạc |
| MM-E3 | Mèo Xoay Vô Cực | Video mèo Ethel xoay theo âm thanh OIIA |
| MN-E4 | Server Lâu Đời Nhất | Câu mở đầu video của FitMC về máy chủ 2b2t. |
| MN-E5 | Speedrunner | Loạt video Minecraft Manhunt, Dream chạy trốn thợ săn. |
| MX1 | Hí Anh Em | Câu chào Hí anh em trên stream Độ Mixi |
| MX2 | Alo Vũ Hả Vũ? | Clip Độ Mixi gọi điện "Alo Vũ" được chế lại nhiều lần. |
| N10 | Cơm Nước Gì Chưa Người Đẹp? | Câu hỏi thăm lan từ clip của Nghi Khùn |
| N15 | Fainting Goats | Video dê cứng chân rồi ngã lăn |
| N17 | NPC | Livestream người thật lặp động tác như nhân vật game |
| N7 | Aura Farming | Clip cậu bé múa trên mũi thuyền đua ở Indonesia |
| NR10 | NARUTOOO! | Cảnh anime Sasuke hét tên Naruto |
| NR16 | Killer B: Ya Fool! | Cảnh anime Killer B rap câu Ya fool |
| NR18 | Tiên Nhân Cóc Jiraiya Giá Lâm! | Cảnh phim Jiraiya xưng danh rồi tạo dáng kiểu kabuki |
| NR2 | Kakashi Đọc Sách | Cảnh anime tập 4 Kakashi vừa né đòn vừa đọc |
| NR3 | Rock Lee Tháo Tạ | Cảnh anime Rock Lee thả tạ xuống đất |
| NR6 | Wake Up To Reality | Đoạn độc thoại anime của Madara, có ảnh động |
| NR9 | SASUKEEE! | Cảnh anime Naruto hét tên Sasuke |
| OP-E3 | Gear 5: Nika Cười Ha Ha Ha | Cảnh anime Luffy Gear 5 ôm bụng cười |
| OP10 | Tôi Muốn Sống! | Cảnh anime Robin khóc hét “Tôi muốn sống” |
| OP11 | Cảm Ơn Vì Đã Yêu Thương Em | Cảnh anime Ace từ biệt Luffy, được dùng làm ảnh động. |
| OP2 | Thịt!!! | Ảnh động Luffy phồng má ăn thịt |
| PK-E4 | Dragonite Đưa Thư | Cảnh phim Pokémon 1998 Dragonite giao thư, có GIF |
| PK1 | Pikachu Không Chịu Vào Bóng | Cảnh anime Pikachu từ chối vào bóng, được chế lời thành video |
| PK17 | Biệt Đội Rùa Kính Râm | Cảnh phim Pokémon nhóm Squirtle đeo kính râm, có ảnh động |
| PK18 | Ditto Biến Hình | Cảnh phim Ditto biến thành cuốn sách của Jessie |
| Q5 | Mission failed | Đoạn thoại báo thất bại trong game Call of Duty |
| RL-E2 | 9 + 10 = 21 | Clip Vine cậu bé trả lời 9 + 10 bằng 21 |
| RL2 | Meme Này Không Hề Oi Oi Oi Tí Nào | Video TikTok ấu trùng đỏ hát “Oi Oi Oi” năm 2024 |
| RL3 | Tung Tung Tung Sahur | Video AI Italian Brainrot về Tung Tung Tung Sahur. |
| RL4 | Never Gonna Give You Up | MV Never Gonna Give You Up của Rick Astley. |
| SV-03 | Học Đến Khi Tan Đá | Video thử thách học đến khi đá tan trên TikTok, Douyin |
| SV-08 | Học Nhóm Toàn Buôn Chuyện | Cảnh phim Community, Jeff vào chào từng người nhóm học. |
| TG-01 | Toang rồi | Clip nhóm khiêng quan tài nhảy Coffin Dance |
| TG-08 | Cứu | Clip Bà Toạn đọc SOS thành ét o ét |
| TL-06 | 6-7 | Clip cậu bé hô “6-7” giữa đám đông xem bóng rổ |
| TL-E3 | Tổng tài | Trào lưu video ngắn diễn nhại cảnh tổng tài ngôn tình |
| TN1 | Ở Thị Trấn Này Ai Cũng Đi Quẩy Trừ Tôi | Clip Roblox cầm bóng rổ được lồng tiếng, phối nhạc |
| TN13 | Thả Tim Bằng Cơ Bắp | Trào lưu video TikTok gập tay tạo trái tim cơ bắp |
| US-E3 | Grimace Shake | Trào lưu video uống Grimace Shake rồi chuyển cảnh gục ngã. |
| VC-E3 | Bộ Ba Ngốc Nghếch | Bài hát và MV Triple Baka của Miku, Neru, Teto |
| VC-E5 | Ngàn Cánh Hoa Miku | Bài hát và MV Senbonzakura của Miku |
| VC1 | Miku Xoay Hành Lá | Hoạt hình Miku xoay hành theo bài Ievan Polkka |
| VC11 | Món Ăn Yêu Thích Của Tôi Là Bánh Mì Pháp Ăn Với Bơ Thực Vật | Câu hát trong bài Teto Territory |
| VC13 | Hachune Miku | Video Ievan Polkka có Miku chibi vung hành lá |
| VC19 | Rolling Girl | MV bài Rolling Girl và loạt video nhại lăn tròn |
| VT18 | Neuro-sama — Filtered. | Neuro-sama nói “Filtered” khi bị chặn từ trên stream |
| VT2 | A | Clip Gura chào “a” trong buổi stream ra mắt |
| VT7 | Shuba Shuba | Clip vịt Shuba nhảy theo nhạc |
| VT9 | I'm a Fox, Not a Cat | Clip stream Fubuki cãi mình là cáo, không phải mèo |
| X1 | Vũ Công Người Brazil | Video Ricardo Milos nhảy với khăn đỏ |
| X2 | Tay Phải của Vũ Công Người Brazil | Clip Ricardo Milos nhảy |
| X3 | Tay Trái của Vũ Công Người Brazil | Video Ricardo Milos nhảy, phần tay trái |
| X4 | Chân Phải của Vũ Công Người Brazil | Clip Ricardo Milos nhảy |
| X5 | Chân Trái của Vũ Công Người Brazil | Video Ricardo Milos nhảy |
| X6 | Phần Giữa của Vũ Công Người Brazil | Video Ricardo Milos nhảy với khăn trùm đầu. |

### Meme tĩnh (264)

| Mã | Tên | Vì sao |
|---|---|---|
| AE-01 | Anh em ơi | Tranh hai cánh tay siết chặt, mẫu dán nhãn. |
| AE-02 | Apes Together Strong | Ảnh chụp Caesar kèm chữ, lan trên Reddit từ 2019 |
| AE-05 | Tẻn tẻn | Ảnh hai khung rối khỉ liếc ngang ngượng ngùng |
| AE-06 | Hội chị em bạn dì | Tranh bốn cô bạn quàng khăn đeo kính đen kiểu ảnh đại diện |
| AE-07 | Chill guy | Tranh chú chó mặc áo len của Phillip Banks |
| AE-09 | Quẩy lên | Tranh SpongeBob đội mũ tiệc bên Patrick và Sandy |
| AE-E2 | Không Gì Mạnh Hơn Gia Đình | Loạt ảnh chế Dom Toretto nói về gia đình |
| AE-E3 | The Godfather | Khung Bố Già thành mẫu ảnh chế Imgflip |
| AH-01 | Ai hỏi? | Câu đáp bằng chữ, chế thành ảnh xe đi tìm người hỏi |
| AH-03 | Bộ trưởng trả lời? | Ảnh chế bản tin nền xanh kèm câu hỏi. |
| AH-04 | Hỏi chấm | Ảnh Nick Young nheo mắt kèm dấu hỏi |
| AH-05 | Unsettled Tom | Ảnh phản ứng Tom mắt vàng mở to |
| AH-06 | Thấy Chưa, Chẳng Ai Quan Tâm | Ảnh chế hai khung Jurassic Park kèm câu đáp. |
| AH-07 | Chờ Tin Nhắn Đến Hóa Xương | Mẫu ảnh bộ xương ngồi chờ Waiting Skeleton |
| AH-08 | Cạn lời | Tranh người que hai khung giơ tay rồi im |
| AH-09 | Sad Pablo Escobar | Mẫu ảnh Imgflip ghép các khung Pablo ngồi một mình |
| AH-10 | Ai Hỏi Mà Mày Trả Lời? | Ảnh nhại logo Ai là triệu phú kèm câu chữ |
| AH-E1 | Left on Read | Ảnh chụp màn hình tin nhắn đã xem không trả lời. |
| AH-E2 | Boy and Girl Texting | Mẫu ảnh hai người nhắn tin với bóng thoại trống |
| AH-E3 | Colonel Toad | Ảnh con cóc mặc vest, mẫu ảnh chế Colonel Toad |
| AH-E4 | Không Ai Hỏi | Ảnh sửa thông báo Among Us, số người hỏi bằng 0 |
| BD-E1 | Tôi Đang Rất Là Nhạy Cảm Đấy Nhé, Hế! | Ảnh cầu thủ áo số 11 trên sân tuyết kèm lời chế |
| BD13 | Ngày Mai Lại Được Xem Tuyển Đá | Truyện tranh bốn khung của Owker |
| BD5 | Bị Bốn Cầu Thủ Kẹp | Ảnh chụp Quang Hải bị bốn cầu thủ kẹp |
| CE1-MM-E1 | Chonky Cat | Ảnh mèo cam béo ngồi trên chăn |
| CE1-MM4 | Mèo Ổ Bánh Mì | Ảnh mèo xám thu chân trong khay bánh |
| CE1-MX1 | Tộc Trưởng Đội Mũ Bảo Hiểm Hồng | Ảnh Độ Mixi đội mũ bảo hiểm hồng tai gấu |
| CE1-MX5 | Độ Mixi Mặc Vest | Ảnh Độ Mixi mặc vest đen trên nền trắng |
| CE1-NG1 | Thắng Ngọt Meme P.3 | Tranh vẽ và ảnh ghép Thắng của fan Ngọt |
| CE1-NG2 | Thắng Ngọt Tóc Vàng | Ảnh chân dung Thắng Ngọt ghép tóc vàng kiểu anime. |
| CE1-SV-E1 | Đồ Án Nhóm Một Người Gánh | Tranh con ngựa vẽ dở, càng về sau càng nguệch ngoạc. |
| CE1-SV3 | Đi Học Muộn Một Phút | Mẫu ảnh chế Imgflip dán nhãn sinh viên và giáo viên |
| CE1-VT-E1 | Evil Neuro | Ảnh mẫu Imgflip Evil Neuro chỉ tay lên thái dương |
| CE1-VT3 | Okayu Ôm Korone | Tranh Okayu ôm Korone, khuôn ảnh chế. |
| CE1-VT4 | Ninomae Ina’nis Drake Meme | Mẫu ảnh hai ô Ina từ chối rồi đồng ý. |
| CE1-VT5 | Takanashi Kiara | Khuôn ảnh Kiara hai hàng kiểu Drakeposting |
| CK-01 | Thì? | Lá bài chế nền vàng in chữ THÌ? |
| CK-05 | Báo thủ | Ảnh chụp cô bé cười trước ngôi nhà cháy |
| CK-06 | Ủa em? | Tin nhắn Ủa em, ảnh người nhìn qua rèm. |
| CK-07 | Gà | Loạt ảnh Gà Ri vàng dùng để đáp tin nhắn |
| CK-08 | Hóng drama | Nhãn dán gấu trúc ôm dưa hấu hóng chuyện. |
| CK-10 | Bóc phốt | Ảnh phản ứng Charlie trước bảng chằng dây đỏ |
| CK-E1 | Thì? Max cấp | Ảnh Kermit nhấp trà, chữ But That’s None of My Business. |
| CK-E3 | Joker Đốt Tiền | Khung phim Joker đốt tiền thành mẫu ảnh chế Imgflip |
| CK-E4 | Trùm khẩu nghiệp | Khung Kermit đối diện bản trùm mũ, mẫu ảnh Evil Kermit |
| CKG-E2 | CKG But Weezer | Ảnh nhại bìa đĩa Weezer Blue Album |
| CKG-E3 | Absolute Sangtraan | Ảnh ghép Sangtraan theo dáng Absolute Cinema |
| CKG-E5 | Winner Winner Chicken Dinner! | Dòng chữ hiện trên màn hình thắng của PUBG |
| CKG10 | Tôi Nhận Ra Mình Dễ Bị Lợi Dụng… Bỗng Nhớ Ra Mình Vô Dụng | Câu chơi chữ vô dụng đặt trên hai khung hình |
| CKG11 | I Have Two Sides | Mẫu ảnh ghép hai nửa trắng đen I Have Two Sides |
| CKG14 | Longaoden Shocked | Ảnh phản ứng Longaoden cận mặt há miệng, kính đen |
| CKG2 | Sangtraan Phán Xét Bạn | Ảnh ghép hai khung Sangtraan liếc ống kính |
| CKG8 | Absolute Freaky | Ảnh đen trắng thè lưỡi, biến thể ảnh chế Absolute Cinema |
| CP1 | Pikachu Ngạc Nhiên | Khung hình tĩnh Pikachu há miệng ngạc nhiên |
| CP12 | Big Chungus | Hình thỏ béo ghép vào ảnh bìa trò chơi |
| CP13 | Feels Good Man | Khung truyện tranh Pepe nói Feels good man |
| CP14 | Ếch Buồn | Hình vẽ ếch Pepe buồn Feels Bad Man |
| CP16 | Mèo Cau Có | Ảnh chế mèo cau có Tardar Sauce |
| CP18 | Mèo Tom Cười Nham Hiểm | Khung hình Tom chống nạnh đắc ý, mẫu ảnh Imgflip. |
| CP21 | Người Nhện Chỉ Tay Nhau | Khung hình hai Người Nhện chỉ tay vào nhau |
| CP23 | Thần Chết Học Sinh Tiểu Học | Ảnh ghép Conan viết Death Note, biệt danh thần chết |
| CP29 | Kiếm Sĩ Lạc Đường | Ảnh ghép Zoro đi lạc sang các vũ trụ khác |
| CP30 | Mr. Bean Chép Bài | Mẫu ảnh Mr. Bean liếc bài thi được gắn nhãn |
| CP39 | Vịt Đau Đầu | Hình Psyduck ôm đầu trong loạt ảnh chế Vịt bối rối |
| CP5 | Mực Ngồi Cửa Sổ | Khung hình Squidward nhìn qua cửa sổ được chế thành ảnh. |
| CP7 | Ông Cua Bối Rối | Khung hình ông Cua bối rối với vệt mờ xoáy. |
| CS1 | Rank Bạc Đoàn Kết | Ảnh chế bốn ô hỏi đáp về hạng Bạc. |
| CW-E5 | Hachiware Hóa Kimera | Khung truyện Hachiware hóa Kimera hô “Dễ quá”, lan qua tranh nhại |
| CW12 | Kimera | Hình vẽ Hachiware dạng Kimera trong truyện Chiikawa |
| CW2 | Nantoka Nare! (Rồi Sẽ Ổn Thôi!) | Câu hô của Hachiware từ khung truyện tranh Chiikawa |
| DD-E2 | Vua Đấu Đồ 斗图王 | Ảnh chế “vua đấu đồ” giơ khiên |
| DD-E4 | Gấu Trúc Kim Quán Trường | Ảnh biểu cảm mặt cười ghép vào đầu gấu trúc. |
| DD-E5 | Nhìn Gì? Nhìn Mày Thì Sao? 你瞅啥？瞅你咋地 | Nhãn dán Tom và Jerry kèm cặp câu khiêu khích Đông Bắc |
| DD1 | Gấu Trúc Mặt Người 熊猫头 | Ảnh biểu cảm đầu gấu trúc đen trắng |
| DD2 | Kim Quán Trường Cười Ha Hả 金馆长 | Ảnh mặt cười 金馆长 cắt ghép thành biểu cảm. |
| DD22 | Văn Học Versailles 凡尔赛文学 | Lối viết khoe ngầm trên Weibo, kèm nhãn dán gấu trúc. |
| DD23 | Buông Xuôi 摆烂 | Cụm chữ 摆烂 trên nhãn dán gấu trúc buông thõng. |
| DD24 | Sát Thủ Kem Que 雪糕刺客 | Cách gọi kem giá cao, kèm biểu tượng ninja Weibo |
| DD3 | Tôi Là Ai? Tôi Đang Ở Đâu? 我是谁我在哪 | Ảnh thỏ ngơ ngác kèm chữ hỏi mình là ai |
| DD5 | Nằm Thẳng 躺平 | Lối nói 躺平 kèm tranh mèo nằm ngửa. |
| DD7 | Tôi Và Các Bạn Nhỏ Của Tôi Đều Kinh Ngạc 我和我的小伙伴都惊呆了 | Câu văn trong bài kể tích bánh ú |
| DO4 | "Của Mày Là Của Tao" | Câu lý lẽ của Chaien trong truyện, lan bằng chữ |
| F1-14 | Ghế Phơi Nắng Bên Đường Đua | Ảnh Alonso ngả ghế phơi nắng, được ghép vào nhiều nơi. |
| F1-20 | Leclerc Khóc Rồi Đua Tiếp | Ảnh Leclerc ôm mũ bên xe Ferrari, mẫu Imgflip. |
| GI10 | Nahida Biết Hết Lore | Bài đăng và ảnh chế ví Nahida với Google |
| GI12 | Neuvillette Buồn Thì Trời Mưa | Câu chữ chế "Hydro Dragon" xin Rồng Nước khóc cho mưa. |
| GI13 | Kaeya Lại Trêu Diluc | Tranh fan vẽ Kaeya gác tay lên đầu Diluc |
| GI16 | I Pulled a Qiqi | Bài đăng chữ và ảnh ghép lời bài chế về Qiqi |
| GI21 | Cocogoat Tăng Ca | Biệt danh Cocogoat của Ganyu, lan qua tranh và chữ. |
| GI22 | Mona Không Có Mora | Tranh Mona nhỏ và câu đùa cô nàng rỗng túi |
| GI24 | Wanderer Và Cái Mũ To | Biệt danh Hat Guy và chiếc mũ to của Wanderer |
| GI5 | Childe Bao Hết | Tranh vẽ Childe trả tiền thay Zhongli. |
| GI8 | Boo Tao | Biệt danh chơi chữ cho con ma cạnh Hu Tao. |
| GS7 | Pelu — Nhà Tiên Tri | Loạt ảnh chế dự đoán ngược của Hoàng Luân |
| HY-E1 | Kafka, Thợ Săn Stellaron | Ảnh chế Kafka theo mẫu We Are Not the Same |
| HY-E3 | What If I Hugged Firefly? | Ảnh chụp chung với Firefly kèm lời chế muốn ôm cô |
| HY18 | Đúng Là Billy The Kid | Mẫu truyện hai khung người đi khỏi vụ nổ, áo rách |
| HY19 | Kiana Vung Gậy Bóng Chày | Tranh và câu đùa về gậy bóng chày nhà Kaslana |
| HY27 | Argenti Tặng Hoa Hồng | Áp phích bàn tay bọc giáp nâng bó hoa hồng |
| HY3 | Mommy Kafka | Biệt danh người hâm mộ đặt cho Kafka |
| HY4 | Silver Wolf Hack Game | Bức thư trong game của Silver Wolf tặng Nhiên Liệu. |
| HY7 | Ông Nội Welt | Ảnh ghép ba tư thế Welt nhìn điện thoại kèm chữ |
| JJ24 | My Name Is Yoshikage Kira | Đoạn tự giới thiệu của Kira, lan dạng văn bản chép lại |
| JJ27 | Dojyaaa~n | Khung truyện Funny Valentine tạo dáng, dùng trong ảnh chế |
| JJ3 | Oh? You're Approaching Me? | Khung DIO và Jotaro đối mặt được lấy ra chế ảnh |
| JJ31 | Mày Vừa Nói Gì Về Tóc Tao? | Khung truyện Josuke nổi giận vì tóc, nhiều bản chế lời |
| LC1 | I Had Fun Once. It Was Awful. | Ảnh Grumpy Cat cau có kèm hai dòng chữ. |
| LC5 | Sinh Viên Nuôi Mèo | Loạt ảnh mèo nằm chắn vở lúc học bài |
| LK-04 | Hú hồn chim én | Câu cảm thán tiếng Việt, không bắt nguồn từ clip cụ thể |
| LK-06 | Tôi biết nhưng không thể chứng minh | Ảnh phản ứng James Doakes nhìn nghi ngờ sau vô lăng |
| LK-07 | Baton Roue | Tranh ba ô tự chọc gậy vào bánh xe |
| LK-09 | Tưởng thế nào | Ảnh hai biểu cảm từ kỳ vọng sang thất vọng |
| LK-10 | Ăn hành | Khung truyện tranh Batman tát Robin |
| LK-E2 | Quay xe 180° | Tranh chế mèo đen chỉ qua đầu Tom kèm chữ quay xe |
| LK-E3 | Bị lừa rồi | Ảnh chụp Đô đốc Ackbar kèm chữ It's a Trap |
| LK-E4 | Lật Kèo Vương | Ảnh thẻ UNO đảo chiều dùng để đáp trả |
| LK-E5 | Thánh lật kèo | Ảnh ghép găng tay từ các lá Uno đổi chiều |
| LL10 | Ezreal Mains | Câu đùa bằng chữ về Ezreal quên đánh thường, không có clip |
| LL22 | Give Yuumi a Gun | Hình ghép Yuumi cầm súng trên Reddit |
| LL3 | Yasuo 0/10 Power Spike | Câu đùa chữ và ảnh chế Yasuo 0/10. |
| LL4 | What We See / What Faker Sees | Ảnh chế hai ô Ryze và Death Note của Faker. |
| LL8 | Kéo Trượt Rồi | Ảnh chế và lời kể Blitzcrank kéo hụt bị mắng |
| MC17 | Noob Vàng | Hình nhân vật Noob Roblox đầu vàng áo xanh |
| MC18 | Tóc Thịt Xông Khói | Ngoại hình mặc định tóc nâu cam trong Roblox |
| MC6 | Xìiiii… | Chuỗi chữ “ssss” giả tiếng Creeper trên diễn đàn |
| MC7 | Đã Xoá Herobrine | Dòng chữ “Removed Herobrine” trong ghi chú cập nhật Minecraft |
| MC8 | Đừng Nhìn Vào Mắt Enderman | Câu đùa tránh nhìn mắt Enderman qua ảnh và mô hình |
| MM-04 | Mèo Bị Quát | Ảnh ghép người phụ nữ quát và mèo trắng |
| MM-05 | Mèo Lịch Sự | Ảnh chụp mèo mím miệng cười lịch sự. |
| MM-07 | Mèo Trọc Bingus | Ảnh mèo trụi lông Bingus được giữ hai bên |
| MM-09 | Mèo Chất Lỏng | Ảnh chụp mèo lấp kín hộp nhựa |
| MM-10 | Mèo Ngồi Lên Laptop | Ảnh chụp mèo nằm chắn bàn phím, kiểu If It Fits. |
| MM-12 | Hoàng Thượng Ngủ Trưa | Loạt ảnh mèo buồn ngủ kèm chữ |
| MM-13 | Gọi Mãi Không Thèm Quay Lại | Ảnh chế hai ô mèo lờ chủ, nghe túi đồ ăn. |
| MM-E1 | Hoàng Thượng | Ảnh chế mèo làm hoàng thượng, không gắn clip nào. |
| MM-E2 | The Cat King | Mẫu ảnh hai con mèo nhại Vua sư tử |
| MM-E4 | Mèo To Đùng | Ảnh mèo béo kèm câu Absolute Unit |
| MM-E5 | Mèo Đen Về Nhà | Bài đăng tự động báo Pépito về nhà kèm ảnh, giờ |
| MN1 | Đấm Cây | Câu chế bằng chữ về chuyện đấm cây trong Minecraft. |
| MN5 | Zombie Gõ Cửa | Ảnh mẫu hai khung so cửa gỗ và cửa sắt |
| MN6 | Skeleton Bắn Như Aimbot | Ảnh chế bộ xương Minecraft nhìn thẳng người chơi. |
| MX-E5 | Hí Anh Em, Hẹn Mai Live | Bài đăng báo nghỉ trong nhóm fan mở đầu “Hí anh em” |
| MX4 | Tưởng Thế Là Kinh À | Ảnh Độ Mixi chỉ tay ghép chữ "Tưởng thế là kinh à". |
| MX7 | Tộc Trưởng Say Hi | Ảnh Độ Mixi nhắm mắt cười giơ chữ V. |
| N11 | Fen Ơi | Cách gọi bạn bè bằng chữ, không có clip gốc |
| N16 | Cảnh Báo Học Vụ | Khung Ted tròn mắt thành ảnh chế Conspiracy Keanu |
| N20 | Một Con Khỉ Đột | Câu hỏi 100 người đấu khỉ đột, kéo theo ảnh chế |
| N5 | Thắng Đời | Câu chữ Thắng đời 1-0 trong bài đăng và chú thích ảnh |
| NG1 | Thắng Ngọt | Ảnh chân dung Thắng Ngọt đeo kính tròn tỉnh bơ. |
| NG3 | Đúng Là Con Nhỏ Kẹo Con | Khung tranh đen trắng cô gái khóc kèm bìa album Ngọt. |
| NG6 | Muốn Điểm Cao Thì… | Ảnh Thắng đeo kính tròn kèm hai dòng chữ chế |
| OP-E4 | Bow Down to Shanks | Bản ghép năm khung truyện Shanks ở Marineford |
| OP-E5 | Sabo Còn Sống! | Khung truyện ba chén rượu và tranh fan vẽ Sabo |
| OP12 | Buggy Sống Sót Trước Ba Đô Đốc | Ảnh ghép Buggy ba lần chạm trán các đô đốc. |
| OP13 | Râu Đen Viết Luận | Ảnh mẫu Râu Đen cầm bút lông viết |
| OP26 | Zoro Ngủ Trưa | Áp phích Zoro chế theo Keep Calm and Carry On |
| OP27 | Kizaru Bắn Chìa Khóa | Khung truyện chế Kizaru bắn chìa khóa trên Reddit |
| OP3 | Nothing Happened | Khung truyện đen trắng Zoro nói không có gì xảy ra. |
| OP4 | Nami Mắt Beri | Hình vẽ Nami với đôi mắt ký hiệu tiền Beri |
| OP5 | Usopp, Thuyền Trưởng Của 8000 Quân | Tranh fan vẽ 8000 quân đứng sau Usopp |
| OP7 | Let Sanji Cook | Ảnh Sanji nấu ăn kèm chữ let him cook |
| OP9 | Yohohoho — Skull Joke! | Áp phích bộ xương Skull Joke kiểu Keep Calm |
| PJ11 | Kanade Và Mì Cốc | Ảnh Kanade nằm gục trước cốc mì |
| PJ12 | Mafuyu Mắt Vô Hồn | Ảnh ghép mặt Mafuyu mắt vô hồn lên nhân vật khác |
| PJ2 | Tenma Saki | Ảnh ghép Saki bên sông, nhại ảnh chế của Doyoung |
| PJ4 | Cả Đời Tôi Chỉ Dính Nhờ Băng Keo Da Báo | Ảnh chế Airi nền xanh với băng keo da báo |
| PJ5 | Akito Và Thẻ Một Sao | Ảnh thẻ Akito một sao trong trò chơi |
| PJ6 | Toya Mất Full Combo | Ảnh chụp dòng nhật ký mô phỏng báo Toya đứt chuỗi |
| PJ8 | Wonderhoy! | Nhãn dán Emu vẫy tay kèm chữ Wonderhoy |
| PK-E1 | Pikachu Gigantamax | Tranh và ảnh chế dáng Pikachu mập trở lại |
| PK10 | Sudowoodo Giả Làm Cây | Câu chữ trong game và tranh Sudowoodo giả cây chặn đường. |
| PK16 | Charizard Không Thèm Nghe Lời | Tranh chế Charizard nằm hỏi Ash là ai |
| PK19 | Slowpoke Phản Ứng Chậm | Mẫu ảnh Slowpoke trên nền tia hồng |
| PK20 | Metapod Dùng Harden | Ảnh chế bốn ô phóng to vỏ Metapod thành Nokia. |
| PK3 | Ash Mãi Mãi 10 Tuổi | Ảnh chế chữ về Ash mãi mười tuổi. |
| PK4 | Magikarp Dùng Splash! | Ảnh chế Magikarp dùng chiêu Splash vô dụng. |
| PK5 | Magikarp Hóa Gyarados | Ảnh chế tự cổ vũ với Magikarp tiến hóa thành Gyarados |
| PK8 | Snorlax Chặn Đường | Ảnh Snorlax nhồi bông chặn cầu thang, mẫu Blocks Your Path |
| PN13 | Thắt Lưng Và Dép Lào | Mẫu ảnh Who Would Win so thắt lưng với dép |
| PN18 | Like a Boss | Mặt vẽ rage comic vênh váo Like a Boss |
| PN21 | À Ra Thế | Ảnh phản ứng Danny DeVito kèm phụ đề I get it now |
| PN30 | Big Brain Wojak | Hình vẽ Wojak đeo kính với bộ não khổng lồ. |
| PN5 | Điện Thoại Cục Gạch Bất Tử | Ảnh điện thoại Nokia 3310 bền không thể phá. |
| PT1 | Thần Ngu Dốt | Ảnh ghép mèo đội mũ quan với chữ “Thần ngu dốt” |
| PT17 | Nước Ngoài Có Ma Cà Rồng, Việt Nam Có Ma Cà Mèo | Ảnh mèo mướp nhe răng nanh Vampire Cat ghép chữ. |
| PT18 | Mày Nói J Cơ?? | Ảnh mèo trắng đứng thẳng kèm chữ thách đấu |
| PT20 | Kiến Thức Kì Quái Này Đã Được Tiếp Thu | Ảnh mèo MUR tròn mắt kèm chữ |
| PT23 | Ái Chà Chà | Ảnh mèo và các gương mặt ghép chữ "Ái chà chà". |
| PT24 | Tôi Nhịn Không Phải Tôi Hiền | Ảnh mèo kèm câu “Tôi nhịn không phải tôi hiền” |
| PT26 | Sì Trét | Ảnh mèo mệt lả cạnh chai truyền dịch. |
| PT27 | Mèo VN | Ảnh ghép mèo trắng đội mũ cối, chữ “Mèo vn” |
| PT29 | Nghe Nói Mà Vã Cả Mồ Hôi | Ảnh người đàn ông lau mồ hôi bằng khăn kèm chữ |
| PT3 | Thần Lĩnh Chỉ | Ảnh mèo đội mũ quan kèm chữ “Thần Lĩnh Chỉ” |
| PT4 | Mèo Thỉnh Kinh | Ảnh ghép mặt mèo vào Đường Tăng mặc cà sa |
| Q11 | Task failed successfully | Ảnh hộp thoại giả kiểu Windows XP |
| Q14 | Doomer | Tranh nét đen trắng nhân vật Doomer đội mũ len. |
| Q15 | Swole Doge | Ảnh ghép Doge thân lực sĩ đối lập Cheems. |
| Q16 | Cheems | Ảnh ghép chó Cheems với chữ BONK |
| Q17 | Sigma | Mẫu ảnh Patrick Bateman đan tay ngồi sau bàn |
| Q2 | Ratio | Lời đáp chữ "ratio" trên mạng xã hội. |
| Q20 | Gigachad | Ảnh chân dung nghiêng đen trắng GigaChad |
| Q8 | Bruh | Ảnh tráo mặt Mike và Sulley trên Imgflip |
| RL-E1 | The Future Is Now, Old Man | Ảnh phản ứng Dewey kèm phụ đề, mẫu Imgflip |
| RL-E3 | Những Meme NẶNG Nhất Internet | Ảnh mèo béo trắng đen ngồi dựng, mẫu Imgflip |
| RL-E4 | Cursed Cat | Ảnh mèo đen đứng hai chân trên đường |
| RL11 | Tiktok Xứng Đáng Giải Nobel Khoa Học | Ảnh ghép mèo tự chụp cùng Einstein và các nhà khoa học |
| RL12 | Tiktok Đang Dần Trở Thành Instagram | Tranh hai người não nhỏ hét nhau, một người não to |
| RL24 | GigaChad (Reels) | Chân dung GigaChad chụp đen trắng. |
| RL8 | I Don’t Believe My Eyes | Ảnh chế mèo con tròn mắt có dòng chữ |
| RP3 | Ngồi Chờ Một Mình | Mẫu ba khung Pablo Escobar ngồi chờ trong Narcos. |
| RP4 | Bảnh Ơi | Ảnh Khá Bảnh đeo kính râm, xếp tay hình trái tim. |
| RP7 | Ảnh Thẻ Đẹp Trai Nhất Đồn | Ảnh thẻ cảnh sát chụp Jeremy Meeks năm 2014. |
| SV-01 | Tân Sinh Viên | Ảnh SpongeBob và Patrick đeo ba lô, chữ "Freshmen". |
| SV-04 | 80 Chữ Ký, 35 Sinh Viên | Câu đùa chữ trên ảnh mẫu Teacher Tom đọc giấy |
| SV-05 | Trúng Tủ | Ảnh ghép bìa Sóng và bài đăng của Đen Vâu |
| SV-06 | Quiz Kid – Chuyền Giấy | Hai khung truyện tranh Quiz Kid chuyền giấy |
| SV-07 | Hai Đứa Toang Rồi, Ít Ra Còn Có Nhau | Ảnh chế mùa thi của Đại học Malta |
| SV-09 | Thi Online Treo Thời Khoá Biểu | Ảnh chụp tấm bảng lịch thi online trước nhà |
| TB-E1 | Thỏ Bảy Màu Và Én Xanh | Truyện tranh và nhãn dán Thỏ Bảy Màu đối đáp Én. |
| TB-E2 | Quỳnh Aka Và Củ Cải | Khung truyện tranh Quỳnh Aka ôm Củ Cải Trắng |
| TB-E3 | Chị Đậu Đỏ Và Anh Đậu Xanh | Truyện tranh bốn ô Đậu Đỏ và Đậu Xanh |
| TB-E5 | Mèo Mốc Và Đồng Bọn | Truyện tranh và nhãn dán Mèo Mốc |
| TB1 | Thỏ Bảy Màu | Truyện tranh Thỏ Bảy Màu, biểu cảm dùng thay bình luận. |
| TB15 | Quỳnh Aka | Hình vẽ nhân vật Quỳnh Aka nhe cả hàm răng. |
| TB16 | Hạt Đậu Đỏ Hiền Lành Muốn Thống Trị Cả Thế Giới | Nhân vật truyện tranh mạng Đậu Đỏ, có bộ nhãn dán |
| TB18 | Vàng Và Xám | Khung truyện tranh Vàng Xám có bóng thoại |
| TB19 | Én Quên Não | Nhân vật chú Én trong truyện tranh mạng Én Comics. |
| TB9 | Thỏ Bảy Màu Làm Giang Hồ | Ảnh chế truyện tranh Thỏ Bảy Màu làm giang hồ |
| TG-02 | Tôi ổn :) | Ảnh Harold cười gượng cạnh máy tính |
| TG-03 | Chằm Zn | Ảnh Pepe kèm chữ chơi chằm Zn |
| TG-04 | Deadline | Ảnh mèo đen mắt thâm gõ laptop, chữ Deadline dí |
| TG-05 | Thứ Hai | Tranh mèo Garfield cau có ghét thứ Hai |
| TG-06 | Cuối tháng hết tiền | Ảnh tô mì có hành lá xếp chữ Hết tiền |
| TG-07 | Chết chùm | Ảnh dãy domino lớn dần, mẫu để dán nhãn. |
| TG-09 | Where Banana | Ảnh ba đười ươi trên ghế đỏ hỏi chuối. |
| TG-11 | Cột sống của team | Hình Atlas gánh Trái Đất, mẫu dán nhãn. |
| TG-E1 | Toang Toàn Tập | Mẫu ảnh hai khung tàu hỏa đâm xe buýt trường học. |
| TG-E2 | Chằm Zn Cuối Tuần | Ảnh chụp Keanu Reeves ngồi buồn trên ghế công viên. |
| TG-E3 | Ổn mà :) | Ảnh mèo ngấn nước mắt giơ ngón cái |
| TG-E4 | Đi làm như đi đày | Ảnh mẫu Squidward gục trên vô lăng đi làm |
| TG-E5 | Deadline Vô Tận | Khung hình hai bộ xương làm việc, mẫu ảnh trên Imgflip. |
| TL-02 | Mặt cười :) | Hình mặt cười vàng Smiley và ký hiệu :) trong tin nhắn. |
| TL-07 | Liêm | Ảnh ghép bốn nhân vật The Liems kèm chú thích |
| TL-11 | Trà xanh | Tiếng lóng “trà xanh” lan bằng chữ, không gắn một clip |
| TL-E1 | Thì? :) | Biểu tượng mặt cười mỉm |
| TL-E2 | Bạn bè xã giao | Ảnh ghép bắt tay tuyên bố hết làm bạn với Mudasir |
| TL-E4 | Hội người ổn | Khung truyện tranh chú chó ngồi trong phòng cháy. |
| TN9 | Hôn Mê Sau Bữa Tối Lễ Tạ Ơn | Ảnh chế Garfield ăn no lăn ra ngủ sau Lễ Tạ Ơn |
| US-E1 | Đại Bàng Tự Do | Loạt ảnh chế đại bàng trước cờ Mỹ |
| US-E4 | Họ Không Thể Cản Tất Cả Chúng Ta | Trang sự kiện Facebook kêu gọi xông vào Khu 51 |
| US1 | 'MURICA | Ảnh đại bàng đầu trắng với nhãn ’Murica |
| US4 | What The Hell Is A Kilometer | Ảnh chế in câu hỏi kilômét là cái gì |
| US5 | Dùng Chuối Để So Sánh | Ảnh đặt quả chuối cạnh đồ vật để so kích thước |
| US6 | Florida Man | Meme chữ từ các tiêu đề báo "Florida Man". |
| US7 | Yeehaw! 🤠 | Loạt ảnh chế chơi chữ yee với haw |
| US8 | Uncle Sam: I WANT YOU | Áp phích Uncle Sam chỉ tay "I Want You". |
| VC-E1 | Miku 39 — Cảm Ơn Mọi Người | Lối chơi chữ số 39 đọc thành Miku và cảm ơn |
| VC10 | GUMI Cà Rốt | Tranh fan vẽ GUMI cùng cà rốt |
| VC12 | Akita Neru Bấm Điện Thoại | Tranh Akita Neru cầm điện thoại, vật gắn với nhân vật |
| VC14 | Mikudayo | Ảnh linh vật Mikudayo với gương mặt đặc trưng |
| VC30 | Miku Trong Fortnite | Tranh màn hình tải và ảnh tạo hình Miku trong Fortnite. |
| VC7 | Luka Vác Cá Ngừ | Tranh Luka cùng cá ngừ, món đồ fan gắn cho cô |
| VC8 | KAITO Và Que Kem | Tranh KAITO gắn với món kem |
| VT1 | Pekora Khóc | Khung hình Pekora khóc, mẫu ảnh trên Imgflip. |
