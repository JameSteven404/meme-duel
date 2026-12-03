# Thang độ khó bot

| Cấp | Cách chơi |
| --- | --- |
| 1 Thằng Đần | Chọn ngẫu nhiên từ các nước hợp lệ. Trong pha Chiến đấu, thường bỏ qua dù còn quái có thể đánh. |
| 2 Gà Mờ | Ưu tiên ATK cao, sát thương trực tiếp và phản ứng đơn giản với đòn tấn công. |
| 3 Bình Thường | Bot tham lam mặc định. Chấm điểm hiệu ứng, mục tiêu, vật tế, thế công thủ, Triệu hồi Extra Deck và Pendulum. |
| 4 Cao Thủ | Thử tối đa hai nước gốc trên bàn nhìn thấy, đi qua cửa sổ phản hồi và giải quyết chain hoặc giao chiến. Giữ phương án bỏ qua trong cửa sổ phản hồi để cân nhắc bài úp và chi phí dùng hand-trap. |
| 5 Trùm Cuối | Duyệt thêm các nhóm hành động và tối đa bảy quyết định tiếp theo trên thế tham chiếu. Đối chiếu với hai thế bài ẩn lấy mẫu từ kho lá công khai. Chấm thế trận bằng trọng số đã huấn luyện. |

Bot nhận góc nhìn `viewFor`, các nước từ `legalActions` và kho định nghĩa lá công khai. Bộ tìm kiếm tráo cả hai bộ ở mỗi thế giả. Test đổi danh tính bài tay và bài úp của đối thủ, seed và thứ tự bộ trong trạng thái thật rồi kiểm cả năm cấp vẫn chọn cùng nước khi góc nhìn giống nhau.

## Self-play

`simulate` trong `scripts/bot/duels.ts` dùng `createMatch` với hai ghế điều khiển riêng, cùng chính sách ghế bot như Worker. Dữ liệu kiểm dùng năm bộ gốc Ai Hỏi, Cà Khịa, Toang, Hội Anh Em và Lật Kèo với kho lá V1.

```powershell
node scripts/bot/run.mjs train 8
node scripts/bot/run.mjs ladder
```

Lượt huấn luyện dùng seed `140001–140008`. Sáu bộ trọng số, gồm cấu hình khởi đầu, đấu cùng cấp 4 trên cùng 32 ván. Cấu hình khởi đầu thắng 19/32. Cấu hình thắng 23/32 được lưu trong [`src/bot/weights.json`](../../src/bot/weights.json). Trọng số được chọn tăng giá trị LP, sức mạnh quái và áp lực chiến đấu. Sau lượt huấn luyện, cấp 5 tăng độ sâu tìm kiếm và cấp 4 giảm số phương án gốc được xét trước khi chạy bảng kiểm.

Mỗi cặp liền cấp trong lượt kiểm dùng 50 seed `143001–143050`, mỗi bộ có 10 seed. Hai bên dùng cùng một bộ ở từng thế bài để kiểm chênh lệch do cách chơi. Mỗi thế có bốn ván, đổi cả ghế của hai bot lẫn ghế đi trước. Mỗi cấp cao có 100 ván đi trước và 100 ván đi sau. Tỉ lệ thắng tính trên toàn bộ ván, gồm cả hoà và ván vượt giới hạn 2.500 nước. Bộ kiểm có giới hạn số lượt mô phỏng cho mỗi nước để kết quả tất định.

| Cặp cấp | Số ván | Thắng khi đi trước | Thắng khi đi sau | Tổng thắng | Tỉ lệ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gà Mờ – Thằng Đần | 200 | 100 | 98 | 198 | 99,0% |
| Bình Thường – Gà Mờ | 200 | 70 | 73 | 143 | 71,5% |
| Cao Thủ – Bình Thường | 200 | 65 | 77 | 142 | 71,0% |
| Trùm Cuối – Cao Thủ | 200 | 68 | 78 | 146 | 73,0% |

Cả bốn cặp vượt mốc 70%. Toàn bộ 800 ván kết thúc, với 0 ván hoà và 0 ván kẹt.

| Cấp | Thời gian nghĩ trung bình mỗi nước |
| --- | ---: |
| 1 Thằng Đần | 0,46 ms |
| 2 Gà Mờ | 0,83 ms |
| 3 Bình Thường | 0,57 ms |
| 4 Cao Thủ | 3,68 ms |
| 5 Trùm Cuối | 158,74 ms |

Số đo trên Node 26.12.1 lấy từ các ván chạy song song, theo tổng thời gian chia cho tổng số nước của từng cấp. Đồng hồ chạy từ lúc chuẩn bị góc nhìn đến khi chọn nước. Với riêng các nước có nhiều lựa chọn, Trùm Cuối trung bình 313,81 ms. Lượt đo tự đấu dùng ngân sách theo số bước để so kết quả tất định.

## Giới hạn trên trang chơi

Cả năm cấp chạy trong Web Worker. Ngân sách tìm kiếm mặc định là 320 ms cho Cao Thủ và 1.700 ms cho Trùm Cuối. Có thể dùng `play.html?botMs=900` để chỉnh cho cấp 4–5, trong khoảng 0–2.000 ms. Khi hết giờ trong một mẫu đang xét, bot dùng kết quả của những mẫu đã hoàn tất hoặc nước tham lam hợp lệ nếu chưa hoàn tất mẫu nào. Thời gian chờ hoạt ảnh của trang chơi được tính riêng.

Đã kiểm bản Pages trên Edge 158 ở 1.440 × 900 và 390 × 844. Ô chọn có đủ năm cấp và mặc định cấp 3. Ván với cấp 5 trên desktop và cấp 4 trên điện thoại đều tải Worker, hiện đúng tên bot và trả lượt. Với `botMs=120`, P95 khoảng cách khung hình trong hai lượt đo 6,5 giây lần lượt là 16,7 và 16,8 ms. Cả hai lượt có 0 khoảng cách từ 50 ms trở lên.
