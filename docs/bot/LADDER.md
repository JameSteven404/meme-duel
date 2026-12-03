# Thang độ khó bot

| Cấp | Cách chơi |
| --- | --- |
| 1 Thằng Đần | Chọn ngẫu nhiên từ các nước hợp lệ. Trong pha Chiến đấu, thường bỏ qua dù còn quái có thể đánh. |
| 2 Gà Mờ | Ưu tiên ATK cao, sát thương trực tiếp và phản ứng đơn giản với đòn tấn công. |
| 3 Bình Thường | Bot tham lam mặc định. Chấm điểm hiệu ứng, mục tiêu, vật tế, thế công thủ, Triệu hồi Extra Deck và Pendulum. |
| 4 Cao Thủ | So tối đa ba nước gốc và thêm tối đa hai nước trong lượt. Giải quyết chi phí, mục tiêu, chain và giao chiến. Cân nhắc bỏ qua cửa sổ phản hồi để giữ bẫy và hand-trap. |
| 5 Trùm Cuối | Mô phỏng tối đa tám nước gốc, giữ các phương án có triển vọng để xét tiếp tới lượt đối thủ. Đối chiếu với hai mẫu bài ẩn. Chấm thế trận theo trọng số học từ tự đấu. |

Bot dùng `viewFor`, các nước từ `legalActions` và kho lá công khai. Cấp 4–5 dùng số bản còn lại trong danh sách Main Deck và Extra Deck của chính mình để dựng bàn giả. Danh tính lá ẩn của đối thủ được lấy mẫu theo các lá đã lộ. Cả hai bộ được tráo trong mô phỏng. Các bài kiểm đổi tay, bài úp và thứ tự bộ trong trạng thái thật, kiểm cách giữ hand-trap và kiểm một đòn kết liễu cần tấn công đúng thứ tự.

## Huấn luyện trên kho mở rộng

`scripts/bot-train/` dùng `CARD_DB`, bộ mẫu `DECKS`, `createMatch` và ghế bot của Worker. Các bộ thử phụ bổ sung những lá `CARD_DB` bị cắt khi dựng bộ mẫu. Lượt học đã đưa 732 lá vào 69 bộ thử. Mỗi thế bài có bốn ván, đổi ghế và lượt đi trước. Các Worker dùng toàn bộ CPU khả dụng ở mức ưu tiên thấp. Ván vượt giới hạn bước hoặc thời gian vẫn có mặt trong mẫu thống kê.

```powershell
node scripts/bot-train/run.mjs inventory
node scripts/bot-train/run.mjs train --report "$env:TEMP/meme-duel-train.json"
node scripts/bot-train/run.mjs ladder --split holdout --report "$env:TEMP/meme-duel-ladder.json"
node scripts/bot-train/run.mjs ladder --split holdout --high 5 --against 3
```

Huấn luyện dùng seed từ `260001` và hai bot cấp 4 cùng thuật toán tìm kiếm. Mỗi cấu hình đổi trọng số ở ghế thách đấu và giữ cấu hình gốc ở ghế đối chiếu. Cả 1.104 ván kết thúc. Cấu hình theo tài nguyên thắng 143/276 ván, sau đó là cấu hình gốc 138/276, trọng số V1 136/276 và cấu hình theo sức ép 134/276. Cấu hình được chọn tăng điểm cho bài trên tay, khả năng triển khai, Phép/Bẫy đã đặt và tài nguyên dự trữ. [`weights.json`](../../src/bot/weights.json)

Lượt phát triển dùng seed từ `360001`. Lượt giữ riêng dùng seed từ `460001`, cùng một bộ cho hai ghế và đổi cả ghế lẫn lượt đi trước. Khi kho có thêm lá chơi được, `inventory` kiểm tra lại độ phủ và `--split refresh` dùng seed từ `560001` để kiểm định lại sau khi học.

Trên 40 ván thuộc 10 bộ ở lượt phát triển, cách giữ hai nhánh trong cùng lượt thắng 20 ván. Hồi quy từ 3.216 thế trận của 272 ván tự đấu cho cấu hình thắng 21 ván trên cùng bài kiểm. Mô phỏng toàn bộ bài ẩn của đối thủ theo bộ mẫu suy đoán chạm giới hạn bộ nhớ. Bản triển khai giữ cấu hình theo tài nguyên và cách duyệt đã dùng trong lượt giữ riêng.

## Kết quả trên tập giữ riêng

Lượt kiểm dùng 731 lá trong 37 bộ mẫu và 31 bộ phụ, với seed `460001–460068`. Hoàn tất 1.360 ván, 0 ván hoà, 0 ván kẹt và 0 lỗi. SHA-256 của bundle kiểm định là `ead9d6c99b376acadb3b75c27016ddc6c3b0c186335e4e8ed5e7545c736b509c`.

| Cặp cấp | Ván | Thắng khi đi trước | Thắng khi đi sau | Tổng thắng | Tỉ lệ |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2–1 | 272 | 131/136 | 132/136 | 263 | 96,69% |
| 3–2 | 272 | 93/136 | 99/136 | 192 | 70,59% |
| 4–3 | 272 | 98/136 | 105/136 | 203 | 74,63% |
| 5–4 | 272 | 65/136 | 87/136 | 152 | 55,88% |
| 5–3 | 272 | 104/136 | 119/136 | 223 | 81,99% |

Ba cặp liền cấp đầu vượt mốc 70%. Trùm Cuối đạt 55,88% trước Cao Thủ và 81,99% trước Bình Thường dùng chính sách tham lam. Hai kết quả này còn cách mục tiêu của task.

Số thắng trên số ván của cấp cao theo hệ, gộp bộ mẫu và các bộ phụ cùng hệ.

| Hệ của bộ mẫu | 2–1 | 3–2 | 4–3 | 5–4 | 5–3 |
| --- | ---: | ---: | ---: | ---: | ---: |
| ai-hoi | 8/8 | 2/8 | 8/8 | 5/8 | 8/8 |
| ca-khia | 11/12 | 9/12 | 8/12 | 7/12 | 8/12 |
| toang | 12/12 | 11/12 | 7/12 | 8/12 | 10/12 |
| hoi-ae | 12/12 | 11/12 | 7/12 | 7/12 | 9/12 |
| lat-keo | 8/8 | 5/8 | 7/8 | 4/8 | 7/8 |
| brainrot | 5/8 | 7/8 | 6/8 | 5/8 | 7/8 |
| meo | 8/8 | 3/8 | 5/8 | 3/8 | 5/8 |
| sinh-vien | 8/8 | 6/8 | 8/8 | 4/8 | 8/8 |
| doraemon | 8/8 | 5/8 | 7/8 | 7/8 | 6/8 |
| trieu-dinh | 8/8 | 6/8 | 8/8 | 2/8 | 8/8 |
| mixi | 8/8 | 5/8 | 8/8 | 4/8 | 8/8 |
| ckg | 8/8 | 4/8 | 6/8 | 3/8 | 8/8 |
| ngot | 8/8 | 5/8 | 5/8 | 4/8 | 8/8 |
| f1 | 8/8 | 4/8 | 8/8 | 5/8 | 7/8 |
| vocaloid | 7/8 | 6/8 | 5/8 | 6/8 | 6/8 |
| chiikawa | 8/8 | 7/8 | 5/8 | 3/8 | 6/8 |
| sekai | 8/8 | 8/8 | 6/8 | 4/8 | 6/8 |
| dau-do | 8/8 | 6/8 | 6/8 | 4/8 | 8/8 |
| jojo | 7/8 | 6/8 | 6/8 | 2/8 | 7/8 |
| 500bro | 8/8 | 3/8 | 4/8 | 4/8 | 4/8 |
| one-piece | 8/8 | 4/8 | 6/8 | 4/8 | 7/8 |
| vtuber | 8/8 | 7/8 | 8/8 | 2/8 | 8/8 |
| wrapped | 8/8 | 8/8 | 6/8 | 4/8 | 4/8 |
| bong-da | 6/8 | 5/8 | 6/8 | 5/8 | 7/8 |
| hoyo | 8/8 | 6/8 | 6/8 | 7/8 | 7/8 |
| pokemon | 7/8 | 8/8 | 6/8 | 5/8 | 6/8 |
| hallyu | 8/8 | 6/8 | 5/8 | 5/8 | 5/8 |
| streamer | 8/8 | 7/8 | 4/8 | 5/8 | 6/8 |
| naruto | 4/4 | 2/4 | 2/4 | 3/4 | 2/4 |
| ai-tech | 4/4 | 2/4 | 4/4 | 3/4 | 4/4 |
| cs | 4/4 | 2/4 | 4/4 | 2/4 | 4/4 |
| khoi | 4/4 | 2/4 | 3/4 | 1/4 | 3/4 |
| truyen-tranh | 4/4 | 4/4 | 0/4 | 4/4 | 3/4 |
| murica | 4/4 | 2/4 | 4/4 | 3/4 | 4/4 |
| lol | 4/4 | 2/4 | 4/4 | 2/4 | 3/4 |
| genshin | 4/4 | 4/4 | 2/4 | 3/4 | 3/4 |
| reels | 4/4 | 2/4 | 3/4 | 3/4 | 3/4 |

## Mốc V1 trước khi mở rộng dữ liệu thử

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

Cả năm cấp chạy trong Web Worker. Ngân sách mặc định là 320 ms cho Cao Thủ và 1.700 ms cho Trùm Cuối. `play.html?botMs=900` chỉnh ngân sách cấp 4–5. Tìm kiếm đặt trần 1.750 ms để chừa thời gian chuẩn bị thế bài và trả kết quả. Khi hết thời gian, bot chọn từ các phương án đã chấm hoặc dùng nước dự phòng từ bảng điểm nhanh. Khoảng nghỉ giữa các nước trên trang chơi được tính riêng.

Bản Pages với trọng số mới chạy 195 nước Trùm Cuối trên Edge 158.0.4370.45, gồm các bộ Wrapped và Genshin. P95 là 92,1 ms và nước chậm nhất là 126,6 ms. Phép đo tính từ khi Worker đến lượt bot tới khi Worker trả thế trận tiếp theo, với khoảng nghỉ hoạt ảnh đặt về 0.

Đã kiểm bản Pages trên Edge 158 ở 1.440 × 900 và 390 × 844. Ô chọn có đủ năm cấp và mặc định cấp 3. Ván với cấp 5 trên desktop và cấp 4 trên điện thoại đều tải Worker, hiện đúng tên bot và trả lượt. Với `botMs=120`, P95 khoảng cách khung hình trong hai lượt đo 6,5 giây lần lượt là 16,7 và 16,8 ms. Cả hai lượt có 0 khoảng cách từ 50 ms trở lên.
