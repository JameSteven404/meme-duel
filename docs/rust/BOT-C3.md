# Ba mức đấu máy · 27/12/2026

Trong **Đấu tự do**, chọn bộ của bạn, bộ của máy rồi chọn một trong ba nút. Dòng dưới nút giải thích cách máy đánh. Cả 11 ngôn ngữ dùng chung ba mã lưu.

| Mức | Mã | Cách đánh |
| --- | --- | --- |
| Tập sự | 3 | Chọn nước có lợi đầu tiên. Khi có đòn kết thúc rõ ràng, ưu tiên đòn đó. |
| Chiến thuật | 1 | So hiệu ứng, chi phí, mục tiêu và sức mạnh quái. Đây cũng là mức dùng cho gợi ý. |
| Cao thủ | 2 | Tìm cách dọn quái bằng đòn vừa đủ để giữ đòn mạnh đánh thẳng. So tối đa ba phương án đến hết lượt tiếp theo. |

Trước thay đổi này, mã 3 đi vào cùng nhánh với mã 2. Hồ sơ, lệnh `bot` qua DLL, luật và định dạng băng vẫn giữ nguyên. Hai chương đầu tiếp tục dùng mã 0. Mã này có xác suất chọn ngẫu nhiên một phần tư, với hạt giống lấy từ số lần chính ghế đó trả lời. Các mã số hợp lệ lớn hơn 3 vẫn dùng Cao thủ.

## Máy được biết gì?

- [Góc nhìn của máy](../../arena/core/src/duel/view.rs) giữ bài mình được xem, lá công khai, quái đang được công bố khi triệu hồi và tên hiện trong danh sách tìm bài. Máy biết thành phần bộ chính của mình. Hai dãy rút được sắp lại rồi xáo riêng trước khi chơi thử.
- Bài kín của đối thủ được thay bằng lá đoán từ kho luật, ưu tiên loại phù hợp với vị trí và những hệ có nhiều lá công khai nhất. Giữ cả nhóm khi hòa, bỏ vật thế và lá ngoài cuộc. Gán lá giả theo vùng và ô, không theo thứ tự cấp mã. Máy không cần danh sách bộ của đối thủ. Lá đoán có thể sai và tập hợp các lá đoán có thể khác một bộ hợp lệ. Chúng chỉ xuất hiện trong bàn thử.
- [Bộ chọn nước](../../arena/core/src/duel/bot.rs) tính cả điều kiện và con số của hiệu ứng trên bàn đã che. Bàn thử dùng xúc xắc riêng dựa vào lượt và số câu của chính máy. Với thao tác tìm bài, tên và phía của lá quyết định cách đối chiếu, vì cùng một lá có thể mang số nội bộ khác ở bàn thử.
- So tối đa ba nhánh trên cùng một bàn giả. Khi phép so đầu muốn bỏ nước Chiến thuật, Cao thủ thử riêng hai nước đó trên bàn giả thứ hai, đổi bit 63 của hạt mô phỏng. Chỉ đổi nước nếu tổng điểm của cả hai lần cao hơn. Mỗi nhánh tối đa 460 lần `State::step` và 68 câu trả lời tiếp theo. Khi không đi hết hoặc thiếu lựa chọn, máy giữ nước Chiến thuật. Không mở luồng riêng cho mỗi phương án. Đồng hồ chỉ dùng trong phép đo.

## Bản tích hợp ngày 27/12

### Kiểm tra góc nhìn

Đổi mã nội bộ từng cặp lá, đổi vị trí bài kín và thứ tự rút, đồng thời giữ nguyên những gì ghế đang chọn được xem và các lệnh có thể chọn. Đối chiếu bốn mã máy 0, 3, 1 và 2. Nếu bất kỳ mức nào đổi quyết định trên một cặp thì tính cặp đó là lệch.

Bộ băng kiểm riêng của nhánh bot có **30.759 cặp**. Bản trước sửa lệch 1.589 cặp, bản `c240f1e9` lệch 0. Lỗi cũ xuất hiện khi số thứ tự nội bộ làm thay đổi cách gán lá giả hoặc cách chọn giữa hai nước ngang điểm. Các ca đại diện nằm trong [sáu phép thử góc nhìn](../../arena/core/src/duel/tests/bots/projection.rs). Cả sáu đã chạy lại trên bản tích hợp.

### Sức chơi trên 39 bộ dựng sẵn

Đo lại trên bản `3988ada3`. Các bản `eaba8a73` và `268e89c2` giữ cùng mã nguồn lõi. Đổi chỗ hai bộ, hai ghế đi trước và hai cách giao máy trong mỗi cụm. Phương pháp lấy mẫu lại theo cụm được mô tả bên dưới.

| Hạt | Cặp máy | Bậc cao thắng / tổng ván | Tỷ lệ | Khoảng 95% |
| ---: | --- | ---: | ---: | ---: |
| 20261226 | Chiến thuật gặp Tập sự | 3.470 / 5.928 | 58,54% | 57,46% – 59,60% |
| 20261226 | Cao thủ gặp Chiến thuật | 3.695 / 5.928 | 62,33% | 61,34% – 63,34% |
| 20261226 | Cao thủ gặp Tập sự | 4.208 / 5.928 | 70,99% | 69,85% – 72,12% |
| 20261227 | Chiến thuật gặp Tập sự | 708 / 1.248 | 56,73% | 54,49% – 58,89% |
| 20261227 | Cao thủ gặp Chiến thuật | 801 / 1.248 | 64,18% | 61,78% – 66,59% |
| 20261227 | Cao thủ gặp Tập sự | 876 / 1.248 | 70,19% | 67,79% – 72,68% |

**21.528 ván, 3.271.021 nước**, không hòa. Hai lịch chia bài không trùng hạt con. Mỗi ván đều được phát lại và đối chiếu quan sát cuối của hai ghế. Đây là kết quả trên bộ dựng sẵn. Riêng bài thử bộ ngẫu nhiên `looking_ahead_beats_the_greedy_bot` với `MEME_DUELS=512` cho 605/1.024 ván thắng trên bản tích hợp. Bài này dùng bộ khác và không góp vào bảng trên.

### Độ trễ của cùng một lõi

- Lượt đo 741 cụm chạy bốn luồng cùng thời gian biên dịch. Khi gặp Chiến thuật, p95 chọn nước của Cao thủ là 11,30 ms và p99 là 29,45 ms. Lượt 156 cụm chạy ba luồng lần lượt là 9,48 và 14,57 ms.
- Qua DLL Windows, chạy hai lần cùng 165 ván. Khớp hạt, kết quả, độ dài từng ván và số lượt gọi, tổng cộng 26.556 nước một lần. Ở 1.814 nhóm quyết định Cao thủ, p95 khi máy đang biên dịch là 46,28 ms và khi đã bớt tải là 10,80 ms. Tương ứng 258 và 13 nhóm vượt 16,67 ms. Đây là đường gọi trực tiếp, gồm Python và JSON, chưa vẽ hình.

### Hai ván có hoạt ảnh trong mỗi lần chạy Unity

Dùng `botframes`, hạt 161017, 1600×900, 60 Hz. Bản `test18` tính ngay trên luồng giao diện, `test19` chuyển sang việc nền, `test20` dời thêm bước tạo thư mục sang luồng ghi ván. Lịch đấu, trạng thái cuối lưu trong băng, 208 lệnh máy, 116 nhóm nước và số sự kiện ở các ranh giới đều khớp. Bảng ghi p95 theo mili giây.

| Lượt | Phần chuẩn bị trên giao diện | Tính ở nền | Chờ nhận | Khung chuẩn bị | Nhóm áp nước | Khung áp nước |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `test18-s1` | 9,695 | — | — | 26,12 | 6,20 | 26,37 |
| `test19-t1` | 0,092 | 8,31 | 0,0006 | 17,64 | 4,74 | 24,82 |
| `test20-u1` | 0,045 | 8,57 | 0,0005 | 17,81 | 4,86 | 24,46 |

`think` chỉ đo phần chuẩn bị chiếm luồng giao diện. Sau khi tách luồng, đây là thời gian xếp việc. `think_worker` đo lúc chạy ở nền, `think_join` đo thời gian chờ khi cần nhận kết quả. Phân vị cho từng nhóm được tính riêng. Hai khung trên không diễn ra cùng lúc. Chỉ một việc nền được chờ, và chỉ lệnh `bot` áp dụng lựa chọn. Thoát hay đổi ván ngay sau khi bắt đầu chuẩn bị có thể phải chờ.

Một lần lưu mất 72,85 ms ở ván thứ hai của `test18`. Hiện tượng này đã không lặp ở `test19` trước khi đổi luồng tạo thư mục, nên chưa quy chênh lệch cho thay đổi đó. Khung triệu hồi và đòn đánh đầu tiên vẫn có thể lâu hơn lần lặp. Đo trên một máy với cùng hạt không bảo đảm những khung khác luôn dưới 16,67 ms.

## Cách so sức

[Chương trình đo](../../arena/core/examples/bot_ladder.rs) dùng đủ 39 bộ dựng sẵn, gồm 35 bộ mẫu và 4 bộ đủ ảnh. Một cụm gồm hai bộ khác nhau và một hạt giống. Chơi tám ván trong mỗi cụm, đủ hai cách đặt bộ vào hai ghế, hai ghế đi trước và hai cách giao quyền cho máy. Mỗi lần đổi máy giữ nguyên hai tay bài ban đầu và người đi trước. Ba cặp mức dùng chung lịch.

Tỷ lệ thắng tính theo số ván bậc cao hơn thắng chia tổng số ván. Điểm tính 1 cho thắng, ½ cho hòa và 0 cho thua. Khoảng 95% dùng 10.000 lần lấy mẫu lại theo cụm, giữ cả tám ván cùng nhau. Khoảng này mô tả độ dao động trên các cụm chia bài đã thử. Người chơi thật và bộ tự xếp có thể cho kết quả khác.

### Mốc đối chứng ngày 26/12, trước sửa góc nhìn

Hạt 9191 và 12731 dùng khi điều chỉnh. Hai đợt xác nhận sau đó dùng hạt riêng. Mỗi ván phải kết thúc bình thường, không chọn `Back` và phát lại đúng quan sát cuối của cả hai ghế.

- Hạt 20261227, lấy 156 cặp bộ cân bằng. Mỗi máy chơi 32 lần mỗi bộ trong mỗi cặp mức.
- Hạt 20261226, lấy đủ 741 cách ghép hai bộ khác nhau. Mỗi máy chơi 152 lần mỗi bộ trong mỗi cặp mức.

| Số cụm | Cặp máy | Thắng / hòa / thua của bậc cao | Tỷ lệ thắng | Khoảng 95% |
| ---: | --- | ---: | ---: | ---: |
| 156 | Chiến thuật gặp Tập sự | 711 / 0 / 537 | 56,97% | 54,73% – 59,21% |
| 156 | Cao thủ gặp Chiến thuật | 772 / 0 / 476 | 61,86% | 59,78% – 64,02% |
| 156 | Cao thủ gặp Tập sự | 845 / 0 / 403 | 67,71% | 65,14% – 70,27% |
| 741 | Chiến thuật gặp Tập sự | 3.456 / 0 / 2.472 | 58,30% | 57,27% – 59,35% |
| 741 | Cao thủ gặp Chiến thuật | 3.513 / 0 / 2.415 | 59,26% | 58,23% – 60,29% |
| 741 | Cao thủ gặp Tập sự | 3.991 / 0 / 1.937 | 67,32% | 66,16% – 68,51% |

Tổng cộng 21.528 ván, 3.385.024 lần chọn nước. Bảng dưới tách tỷ lệ thắng của mức cao hơn trong đợt 741 cặp bộ. A và B là hai bộ được xếp vào một cặp trước khi đổi chỗ.

| Cặp máy | Đi trước | Đi sau | Ghế 0 | Ghế 1 | Cầm A | Cầm B |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chiến thuật gặp Tập sự | 56,28% | 60,32% | 57,83% | 58,77% | 60,29% | 56,31% |
| Cao thủ gặp Chiến thuật | 55,03% | 63,50% | 58,27% | 60,26% | 60,56% | 57,96% |
| Cao thủ gặp Tập sự | 64,41% | 70,24% | 66,23% | 68,42% | 68,32% | 66,33% |

## Độ trễ trên máy thử ngày 26/12

Đo bằng Rust 1.100.1, cấu hình release, AMD Ryzen 7 5800X. Máy có chạy việc khác. Chương trình đo dùng bốn luồng ở mức ưu tiên BelowNormal để chạy các ván khác nhau. Từng lần chọn nước chỉ dùng một luồng. Thời gian tính bằng mili giây, đo quanh hàm `choose` trong đợt 741 cặp bộ. Cột p95 là mốc mà 95% lần gọi hoàn tất trong khoảng thời gian đó.

| Máy | Gặp | Lần gọi | p50 | p95 | p99 | Chậm nhất | Trên 16,67 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Tập sự | Chiến thuật | 466.382 | 0,015 | 0,037 | 0,064 | 2,820 | 0 |
| Chiến thuật | Tập sự | 488.788 | 0,016 | 0,037 | 0,062 | 1,640 | 0 |
| Chiến thuật | Cao thủ | 496.375 | 0,017 | 0,042 | 0,073 | 6,860 | 0 |
| Cao thủ | Chiến thuật | 461.450 | 1,977 | 8,184 | 12,123 | 92,626 | 681 |
| Tập sự | Cao thủ | 453.697 | 0,017 | 0,043 | 0,075 | 30,929 | 1 |
| Cao thủ | Tập sự | 444.739 | 1,908 | 8,095 | 12,005 | 50,738 | 620 |

Ở đợt 741 cặp bộ, Cao thủ có 1.301 trong 906.189 lần chọn vượt 16,67 ms (0,14%). Có lần đạt 92,63 ms. Phép đo thời gian thực trên máy đang dùng chung chưa phân biệt được thời gian tính với thời gian chờ hệ điều hành.

Đợt so trước và sau dùng cùng lịch 32 ván giữa Cao thủ và Chiến thuật với hạt 9191. Ở `76a68f57`, Cao thủ mở bốn luồng khi thử nước, p95 là 19,88 ms và 432/3.603 lần gọi vượt 16,67 ms. Sau thay đổi, p95 là 10,81 ms và 12/3.421 lần gọi vượt mốc đó. Khác lối đánh làm thay đổi cả độ dài ván. Đây là hai lượt chạy ở thời điểm khác nhau.

## Kiểm giao tiếp với Unity ngày 26/12

[Chương trình kiểm DLL](../../scripts/arena/bot_abi.py) gọi `md_request` và `md_release` trên bản release, dùng Python đọc và ghi JSON. Đấu 39 ván mỗi mã 0, 3, 1, 2. Cho bên người chơi đi theo gợi ý, kiểm tiếp tục từ băng giữa ván và cuối ván, kiểm từ chối sai ghế, sai số lượt trả lời và mã lớn hơn 255. Đánh thêm tám ván theo hạt và bộ đối thủ của tám chương cùng một ván theo hạt 105 của bài kiểm nút. Tổng cộng 165 ván.

Với chỉ số `i` đếm từ 0 trong `arena/data/decks.json`, ghế 0 cầm bộ `i`, ghế 1 cầm bộ `(i + 9) % 39`, hạt `161000 + 17 × i`, ghế đi trước `i % 2`. Tám ván theo `Season.json` dùng bộ `meo` đi trước, hai chương đầu ở mã 0, các chương sau ở mã 1. Ván hạt 105 dùng `meo` đi trước gặp `ai-hoi` ở mã 3.

Khi máy còn lượt và chưa có sự kiện mới, [BotMove](../../unity/MemeDuel/Assets/Scripts/Client/AskTray.cs) gọi tiếp. Mô phỏng cách nhóm này với Cao thủ cho 2.787 lần gọi trong 1.811 nhóm, mỗi nhóm tối đa 5 câu. Cả bốn lần chạy đều cho cùng kết quả và số nước của 165 ván. Độ trễ mỗi nhóm, tính bằng ms, bao gồm chi phí Python và JSON.

| Lần đo Cao thủ | Ưu tiên tiến trình | p95 | p99 | Đỉnh | Nhóm trên 16,67 ms |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | BelowNormal | 9,69 | 12,88 | 41,69 | 5 |
| 2 | BelowNormal | 25,33 | 98,02 | 303,83 | 143 |
| 3 | BelowNormal | 9,51 | 12,42 | 19,40 | 2 |
| 4 | Normal | 11,49 | 14,77 | 25,81 | 10 |

Có nguy cơ khựng với lần chạy thứ hai. Sau lượt này đã thêm số giây CPU và thời gian thực của cả 39 ván vào báo cáo. Hai lượt sau lần lượt dùng 10,64 trên 10,93 giây và 11,84 trên 12,45 giây. Chưa xác định được nguyên nhân của đỉnh ở lượt thứ hai. Cần đo riêng `JsonUtility` và thời gian dựng hình trong Player.

## Đo khung hình khi Cao thủ đi trong Player

Dùng bản chơi đã dựng lại với DLL mới và nhãn chưa tồn tại. Mỗi lần chạy có hồ sơ riêng trong `arena/out/qa/<nhãn>/profile`.

```powershell
./scripts/arena/check-player.ps1 -Scenario botframes -Label c3-botframes-01 -Timeout 420
./scripts/arena/check-player.ps1 -Scenario botframes -Label c3-botframes-02 -Rounds 2 -Timeout 840
```

[Kịch bản](../../unity/MemeDuel/Assets/Scripts/Client/BotFrameAudit.cs) cho máy mức 2 cầm `mixi` đi trước, đối thủ cầm `ca-khia`, hạt 161017. Phía người chơi theo gợi ý khi tới lúc chọn. Đáp trả tự động vẫn qua `Advance`. Khác với bài kiểm nút `click` và bài chạy nhanh `long`, phép đo giữ đồng hồ, chia bài, hoạt ảnh, khoảng nghỉ và lưu mỗi nước. Không chụp ảnh hoặc ép nhịp khung. Từ 1 đến 6 ván lặp lại cùng hạt, kiểm băng đã lưu, đối chiếu bàn cuối khi phát lại và so từng băng giữa các lần. Muốn thử lại lúc bộ nhớ đệm còn trống, chạy lệnh mới với nhãn khác.

[Bộ đo](../../unity/MemeDuel/Assets/Scripts/Client/BotFrameRecorder.cs) giữ số trong bộ nhớ. Sau các ván mới xuất ba tệp CSV trong thư mục nhãn, không ghi tên hoặc nội dung lá vào bảng.

| Tệp | Cách đọc |
| --- | --- |
| `bot-summary.csv` | Số mẫu, p50, p95, p99 và đỉnh tính bằng ms, chọn phần tử ở hạng làm tròn lên. Hai cột cuối đếm mẫu dài hơn 1/60 và 1/30 giây. `bot_frames` đo cả khung có nước máy. `other_frames` loại cả khung chuẩn bị lẫn khung đi nước, gộp các khung còn lại, kể cả hoạt ảnh và nước theo gợi ý. `one_request` tính từng lần vào DLL. Các hàng còn lại tính theo nhóm câu máy. |
| `bot-frames.csv` | Một dòng mỗi khoảng giữa hai lần hết khung. Lọc `phase=bot`. `to_rev - from_rev` phải bằng `calls`. `wall_ms` gồm cả thời gian chờ khung. `batch_ms` bằng `move_ms` cho BotMove cộng `observe_ex_save_ms` và `save_ms` trên luồng chính. Lưu thường gồm chuẩn bị dữ liệu và xếp hàng. `save_pending=1` khi tác vụ ghi còn chờ thu kết quả. Lưu kết ván có thể ghi đồng bộ. |
| `bot-calls.csv` | Nối theo `round` và `frame`. Mỗi `to_rev` là một câu. `request_ms` chỉ bao quanh `md_request`, gồm xử lý nước và tạo phản hồi. `decode_ms` bao gồm sao chép UTF-8, trả vùng nhớ và kiểm lỗi. `json_ms` đo `JsonUtility.FromJson`, `map_ms` đo đổi gói sang bàn. Trong bảng khung, bốn cột này là tổng cả nhóm. |

`thread_ms` là thời gian CPU của luồng chính quanh nhóm, lấy từ Windows, độ phân giải thô. Giá trị −1 nghĩa là không đo, giá trị 0 có thể do bộ đếm chưa nhảy. `gc` và `bot_gc` là chênh lệch số lần thu gom thế hệ 0 trong cả khung và trong nhóm. Dùng `player.log` kiểm kích thước, nhịp đích và vSync. Một khung dài riêng lẻ chưa xác định được lỗi GPU hoặc máy suy nghĩ chậm. Kiểm lại mốc đó giữa các ván và các cột thành phần. Chạy đạt xác nhận luồng nước đi và dữ liệu đo, không đặt ngưỡng tốc độ để cho qua.

## Chạy lại

Từ gốc kho với PowerShell 7, đặt `CARGO_TARGET_DIR` trên ổ còn trống rồi dùng các lệnh sau.

```powershell
New-Item -ItemType Directory -Path arena/out -Force | Out-Null
cargo build --release --locked -p meme-duel-core --lib --example bot_ladder
python -B -X utf8 scripts/arena/bot_abi.py "$env:CARGO_TARGET_DIR/release/meme_duel_core.dll" arena/out/bot-abi.json
cargo test --release --locked -p meme-duel-core --lib duel::tests::bots -- --test-threads=1
cargo test --release --locked -p meme-duel-core --lib duel::tests::bots::projection -- --nocapture
cargo test --release --locked -p meme-duel-core --example bot_ladder
cargo run --release --locked -p meme-duel-core --example bot_ladder -- 156 20261227 3 > arena/out/bot-check.json
cargo run --release --locked -p meme-duel-core --example bot_ladder -- 741 20261226 4 > arena/out/bot-all.json
node scripts/arena/languages.mjs
node scripts/check.mjs
```

Với phép đo DLL, chọn tên báo cáo chưa có trên đĩa. Với `bot_ladder`, các đối số lần lượt là số cụm, hạt giống và số luồng từ 1 đến 4. Thêm `31`, `12` hoặc `32` ở cuối nếu chỉ đo một cặp. Tệp JSON có danh sách bộ, tỷ lệ theo ghế, đi trước và bộ, thời gian chọn nước, từng hạt giống và kết quả tám ván.

Để lặp riêng lịch 32 ván, thay ba đối số của `bot_ladder` bằng `4 9191 1 12`. Để mở rộng nhóm bài ngẫu nhiên, đặt `$env:MEME_DUELS="100"` trước khi chạy riêng `cargo test --release --locked -p meme-duel-core --lib duel::tests::bots::looking_ahead -- --nocapture`. Bỏ biến sau khi đo. Ở mốc đối chứng ngày 26/12, Cao thủ đã thắng 15/24 với mẫu mặc định và 114/200 với mẫu mở rộng.

[Kiểm thử bot](../../arena/core/src/duel/tests/bots.rs) đổi bài úp, tay, bộ phụ, cả thành phần bộ kín của đối phương, thứ tự rút hai bên, xúc xắc và số câu riêng. Kiểm tra thêm việc tìm bài dù số nội bộ thay đổi, ưu tiên đòn xuyên thủ đủ thắng và giữ đòn mạnh đánh thẳng.

Khi ghép vào bản chơi, dựng lại DLL lõi và bảng dịch với `node scripts/arena/languages.mjs --unity`. Dùng hồ sơ QA riêng với `-Scenario click` để kiểm cả ba nút, lưu và mở lại ván. `-Scenario long` kiểm mã máy của từng chương và từng đợt đấu tự do. Khi thay đổi luật hoặc mã mức máy, kiểm lại cả hai trong Player sau khi tích hợp.

## Lưu băng và chuẩn bị nước đi

Phép đo ở bản ghép ngày 26/12 dùng 39 cặp bộ, mỗi cặp ba lần trên cùng hạt, tổng cộng 117 ván. Trình thử C# gọi DLL Windows tối ưu hóa qua C ABI. Giữ nguyên thứ tự nước, số sự kiện, băng và thế cuối. Mốc 16,67 ms là ngân sách lý thuyết của một khung ở 60 Hz. Các số sau chưa gồm vẽ hình, đọc đầu vào hoặc ghi tệp vật lý.

| Hạng mục | Trước | Giữ mã hiệu ứng suốt ván |
| --- | ---: | ---: |
| Lấy băng sau nước đi, trung vị | 1,757 ms | 0,047 ms |
| Lấy băng sau nước đi, phân vị 95 | 2,473 ms | 0,090 ms |
| Toàn nhóm kể cả lấy băng, phân vị 95 | 12,581 ms | 10,271 ms |
| Toàn nhóm kể cả lấy băng, phân vị 99 | 16,303 ms | 13,769 ms |
| Nhóm vượt 16,67 ms | 45/5.433 | 9/5.433 |

Hai bộ bài và luật không đổi trong một ván. Mỗi lần lưu vẫn chép lại nước mới, đồng hồ hết hạn và cờ hỏi đáp. Lần lưu đầu của một ván mở lại vẫn phải tính mã. Kiểm tra dữ liệu lúc khôi phục băng giữ nguyên. Các số thời gian phụ thuộc tải máy lúc đo.

Ở mức Cao thủ, phần chọn nước đầu tiên của máy có thể chạy trong một khung chờ còn 60–270 ms. Thao tác `think` trả về `{}`, giữ riêng lựa chọn ở đúng ván, số nước và độ khó. Lệnh `bot` mới thay đổi cuộc đấu. Không chạy song song với thao tác thay đổi ván. Nếu người chơi tạm dừng, game đang lưu, còn dưới một giây hoặc đã hết khung chờ, máy vẫn có thể đi nước theo đường trực tiếp. Học viện, tập luyện, xem lại và phòng mạng bỏ qua bước chuẩn bị.

Trong Player, dùng `-Scenario botframes -Rounds 2` với nhãn mới. Kiểm riêng các dòng `think` (thời gian chuẩn bị), `think_frames` (toàn khung chuẩn bị), `batch` (cả nhóm trả lời của máy) và `bot_frames` (toàn khung áp nước). Hai khung này diễn ra ở các thời điểm khác nhau. Không gộp phần chuẩn bị vào thời gian trống khi đánh giá.
