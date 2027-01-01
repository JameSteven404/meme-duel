# Triệu hồi · Bản để so cạnh phim Vòng 5

[Danh sách mốc hình và tiếng trước khi sửa](TRIEU-HOI-TRUOC.md) được lưu trước các thay đổi này. Cảnh lớn của lá tĩnh có ba nhịp. Khi vật liệu gặp nhau, tiếng mở ở ngay điểm lộ mặt lá. Phần đọc giữ tranh đứng yên. Cú hạ kết thúc khi cạnh lá tới ô.

| Tình huống | Mở | Đọc | Hạ | Chạm bàn |
| --- | ---: | ---: | ---: | ---: |
| Cắt ghép | 38 | 45 | 14 | 97 |
| Remix | 35 | 42 | 15 | 92 |
| Xếp chồng | 40 | 39 | 17 | 96 |
| Kịch bản | 44 | 49 | 18 | 111 |
| Lập group | 32 | 41 | 12 | 85 |
| Hai thang | 36 | 44 | 14 | 94 |
| Đặc biệt cấp cao | 31 | 40 | 13 | 84 |
| Tế cấp cao | 43 | 44 | 18 | 105 |

Đơn vị là khung tương đương ở 30 hình mỗi giây từ lúc bắt đầu động tác. Phim có thêm khoảng đợi trước mỗi cảnh. Hai thang là cấu hình dự phòng của đường trình diễn. Kịch bản so sánh hiện có bảy tình huống lớn. Lá động giữ đồng hồ riêng để cảnh mở khung khớp nguồn GIF. Đặt thường, hiệu ứng ngắn và tắt chuyển động không đi qua bảng này.

## Mỗi loại, mỗi tộc một kiểu (27/12)

Màu, cách mở và họa tiết của dải màu được tính từ dữ liệu lá, không ghi tay cho từng lá. Bảng nằm ở [SummonLook.cs](../../unity/MemeDuel/Assets/Scripts/Studio/SummonLook.cs), phần vẽ ở [Ribbon.cs](../../unity/MemeDuel/Assets/Scripts/Studio/Ribbon.cs).

| Điều nhìn thấy | Lấy từ | Số kiểu |
| --- | --- | --- |
| Màu dải và màu họa tiết | tộc bài | 36 cặp màu, không cặp nào quá giống nhau |
| Cách dải mở ra | loại lá: thường, hiệu ứng, Tuner, Cắt ghép, Remix, Xếp chồng, Lập group, Kịch bản | 8 |
| Họa tiết trên dải và mảnh văng ra | lối chơi của bộ (`strategy.tsv`): khung thoại, mũi tên quay lại, vạch sóng, hai người, cờ ca rô, dấu chân, mạng lan truyền | 7, thêm 1 cho lá trung lập |

- Lá GIF được gọi thường: nhân vật rời lá từ 0,18 giây, lúc lá còn đang bay. Đường ra là lò xo nhún nhẹ, đường về có lấy đà, bóng mờ phía sau là vị trí thật của các khung trước.
- Lá thường được gọi đặc biệt: một khung màu của tộc dựng lên ở ô đích, lá bước ra từ đó, chạm bàn thì có vòng sáng. Triệu hồi thường không có khung này.
- Cảnh lớn: họa tiết bị hút vào tâm, tối và nín 0,085 giây, rồi nổ. Cú nổ mỗi cách gọi một kiểu. Chỉ một lần chớp, màn rung theo thanh Rung màn hình trong Cài đặt.
- Phép thử thuần nằm ở `scripts/arena/LookTest.cs`, chạy cùng `check-collection.ps1`. Thêm tộc mới mà quên màu thì phép thử báo hỏng.

## Hình

- Mặt bài dừng hẳn sau khi xoay. Vật liệu Xếp chồng lồng lên nhau. Tế ép từ hai phía. Đặc biệt dùng khe sáng mở ngang và ghi đúng phương thức ở cả hai dòng tên.
- Bỏ màn bụi sao, tia và vòng tròn dùng chung. Cắt ghép giữ hai dòng màu, Remix giữ đường nhịp, Lập group giữ hướng liên kết. Nền chuyển sang tĩnh khi đến phần đọc.
- Bốn dấu sát góc lá thay cho một lượt vẽ hiệu ứng toàn màn hình mỗi khung chạm. Vết nứt chỉ xuất hiện từ mức lực 0,78 khi triệu hồi. Cú đánh giữa hai lá có đường chỉ hướng và cụm nét ở phía chịu lực. Giữ phản ứng của bàn và các tùy chọn giảm chuyển động.

## Tiếng

Ba mẫu `trung` đã có trong gói dùng làm nguồn. [LandingSound.cs](../../unity/MemeDuel/Assets/Scripts/Sound/LandingSound.cs) chỉnh dải trầm, thân tiếng, tiếng mép và độ tắt theo kiểu hạ. Xếp chồng có hai lần mép thẻ nảy lại. Lập group tắt ngắn. Tế giữ phần thân lâu hơn. Nhạc nhường cú hạ từ 0,22 đến 0,56 giây. Tiếng chạm giữa hai quân khi giao tranh và các kênh nhạc giữ nguyên. Dữ liệu đã xử lý đi vào cùng bộ nhớ đệm cho bản chơi và phim.

## Kiểm lại

- `./scripts/arena/check-arrivals.ps1` kiểm 8 cấu hình ở 6 tần số khung hình và 4 tốc độ phát. Có thể thêm `-AudioRoot <thư mục chứa trung-1.wav>` để kiểm ba mẫu gốc, không cần bật thiết bị âm thanh.
- `./scripts/arena/check-player.ps1 -Scenario sounds -Label <nhãn mới>` kiểm tiếng mở theo mốc 0,96 giây và đúng một cú hạ ở khung tiếp xúc. `fight` kiểm hướng văng và hóa giải, `impact` kiểm sát thương và kết thúc, `feedback` kiểm tạm dừng.
- Dùng hai bản ở cùng độ phân giải, cùng nhãn cảnh với `-Scenario movie -Take impact` và hồ sơ riêng cho từng lượt. Nhật ký mới ghi `ARRIVAL` kèm đầu chương, lộ lá, chạm bàn, mã lá và số cấu hình tiếng. Đối chiếu với `chapters.tsv`. Chương Đánh thua có thêm 27 khung đệm để nghe hết dư âm khi chuyển cảnh. Đường chơi thực tế không có khoảng đệm này.
- Cần xem tại 1280×720 lẫn 1600×900 và nghe cả bản đầy đủ lẫn bản giới hạn trầm. Kiểm trực tiếp trong Player vẫn cần thiết dù phép kiểm tín hiệu đã đạt.
