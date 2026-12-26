# Màn đấu: số đo để bám theo

Màn đấu của Meme Duel theo bố cục, tỷ lệ, vị trí và nhịp của Master Duel. Hình vẽ, tên gọi, chữ và âm thanh là của riêng Meme Duel. Các số dưới đây đo từ những ván đấu trọn vẹn xem trên trình duyệt, ở khung 1920×1080. Khung vẽ của game là 1600×900, nên lấy số ở đây chia cho 1,2.

Bài kiểm `measured@1920x1080` ([StoneAudit.cs](../../unity/MemeDuel/Assets/Scripts/Client/StoneAudit.cs)) so game với các số này. Đổi vị trí thì đổi số ở cả hai nơi.

## Bàn đấu

Đơn vị mét, gốc ở giữa bàn. Số cho nửa của mình; nửa đối thủ xoay 180 độ.

| Thứ | Vị trí và cỡ |
|---|---|
| Cột | cách nhau 1,61 |
| Hàng quái / hàng phép bẫy | z −1,81 / −3,43 |
| Ô quái, ô phép bẫy, ô chung ở giữa | 1,60×1,59 / 1,60×1,32 / 1,57×1,67 |
| Bộ chính, xưởng chế | (±5,0; −4,53), xoay 20,5–21 độ, mặt bệ cao 0,28 |
| Mộ | tâm (4,84; −2,73), miệng cao 0,37 |
| Vùng loại | tâm (5,17; −1,54), miệng cao 0,38 |
| Bệ linh thú | hình vuông 2,0, tâm (−7,0; −1,33), cao 0,43–0,60 |
| Chân tường | x ±5,72 ở vạch giữa, thụt vào ±5,49 trước bệ bài; z ±4,25 |
| Nền ngoài tường | cao hơn mặt ô 0,20–0,22 |
| Vạch giữa | dày 18,5 px, chạy hết chiều ngang màn hình, ngắt ở hai ô chung |

Bốn sân đá sáng nhất ở giữa bàn, tối dần ra bốn góc. Sân meme sáng đều. Không vật cao nào che ô, hố hay bộ bài. Dải dưới tay bài và dải trên tay bài đối thủ luôn thấp và yên.

## Lá bài

| Thứ | Số đo |
|---|---|
| Tỷ lệ lá | rộng = 0,684 × cao (bản in 726×1062) |
| Quái / phép bẫy / phép sân / bộ bài | cao 1,565 / 1,305 / 1,165 / 1,485 m |
| Độ nổi trên ô | 0,15 m |
| Tay mình | rộng 160 px, mép trên y 909, cách nhau 129–130, nghiêng 2,7 độ mỗi lá |
| Tay đối thủ | rộng 131, mép dưới y 96, cách nhau 107–108, nghiêng 2,5 độ mỗi lá |
| Rê chuột | nhô 24–26 px, giữ độ nghiêng, to thêm 3–4 %, trong 0,1 giây |
| Đang chọn | dựng thẳng, mép trên ở y 837 |
| Nút hành động | tròn 105 px, hai nút cách nhau 162 px, tâm cao hơn mép lá 50 px |

## Khung quanh bàn

Mỗi dòng là x, y, rộng, cao theo pixel.

| Thứ | Vị trí |
|---|---|
| Nút cài đặt | tâm (62; 62), 76 |
| Bảng tên mình / đối thủ | 24, 955, 374, 107 / 1522, 14, 376, 108 |
| Ba nút tròn | tâm (1660; 1760; 1860, 1020), 76 |
| Nút pha, lượt mình / lượt đối thủ | 1405, 424, 151, 142 / 1400, 429, 160, 133 |
| Mặt đồng hồ | 389, 436, 127, 117 |
| Khung đọc lá | 25, 142, 393, 716 |
| Danh sách chồng bài | dải 1770–1895 × 142–972, lá 78×115 |
| Thanh nhắc chọn ô | 431, 211, 1058, 97 |

## Nhịp

| Lúc | Thời gian |
|---|---|
| Băng đổi pha / băng đổi lượt | 0,95 / 1,4 giây |
| Lá bay từ tay xuống ô | 0,45–0,57 giây |
| Nảy khi quái chạm ô | 0,16 giây |
| Bảng chọn lệnh hiện ra | 0,12–0,20 giây |
| Bộ bài hiện trên bàn / chia bài | 0,8 / 0,8–1,0 giây |
| Đồ của người thua vỡ lần lượt | cách nhau 0,12–0,20 giây, rồi lặng 0,8–1,1 giây |

## Chỗ cố ý khác bản gốc

- Mặt đồng hồ đếm thời gian của lượt đang chơi và không giới hạn giờ, vì luật của Meme Duel không có giờ.
- Màn tải trước ván chỉ dài bằng thời gian tải thật.
- Lượt rút bài đầu đủ nhịp, các lượt sau rút ngắn còn tối đa 1,6 giây.
- Hiệu ứng vẫn theo cài đặt của người chơi: "Rút gọn" và "Giảm chuyển động".
