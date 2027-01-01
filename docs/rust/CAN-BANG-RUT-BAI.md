# Đo cân bằng phép rút và Phong Ấn ngày 27/12/2026

**Đề nghị giữ nguyên kho thật để chủ dự án duyệt.** Hai điều kiện cùng lúc chặn được bộ sát thương và hai bộ Phong Ấn cũ trong mẫu thử. Tuy nhiên, một bộ Phong Ấn không dùng lá nào trong 26 lá đó vẫn thắng ngay **1.828/1.950** ván ở cả bốn kho. Chỉ đổi thứ tự chơi còn giúp bộ này thắng nhiều hơn.

## Bốn kho thử

Các phép đo dùng lõi Rust, các bộ mẫu và bot của bản `04f9e01b`. Mỗi kho thử nạp riêng trong một tiến trình kiểm thử. Không thay dữ liệu phát hành, danh sách cấm hay luật thắng.

- Kho gốc giữ nguyên hiệu ứng. Nhóm 26 phép có 16 phép bù một lá và 10 phép tung xu rút một hoặc hai lá. Không có giới hạn theo tên trong nhóm này.
- Kho **theo tên** cho kích hoạt mỗi tên trong nhóm tối đa một lần mỗi lượt.
- Kho **theo tộc** yêu cầu bên kích hoạt có quái ngửa mặt cùng tộc. Phép trung lập nhận quái ngửa mặt bất kỳ.
- Kho **cả hai** áp dụng đồng thời hai điều kiện trên cho đúng 26 phép.

## Ván kết thúc ngay lượt đầu

Mỗi ô là số lần thắng ngay lượt đầu trong **1.950 ván**. Bộ thử đi trước, lần lượt gặp 39 bộ mẫu trên các hạt 0 đến 1.949. Mỗi đối thủ gặp đúng 50 lần, mỗi ghế 25 lần. Đối thủ dùng phương án kích hoạt đầu tiên khi có thể đáp. Không mô phỏng mọi cách phản đòn. Cột bộ theo tộc lấy kết quả cao nhất trong 16 bộ.

| Kho | Ba bản mỗi phép | 35 tên cũ | 35 tên chủ động | Theo tộc, cao nhất | Tìm và trộn | Sát thương |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Gốc | 1.922 | 1.742 | 1.905 | 37 | 1.828 | 1.405 |
| Theo tên | 2 | 1.742 | 1.905 | 1 | 1.828 | 0 |
| Theo tộc | 0 | 0 | 0 | 24 | 1.828 | 0 |
| Cả hai | 0 | 0 | 0 | 1 | 1.828 | 0 |

Hai bộ 35 tên dùng chung 26 phép và 9 phép đã có giới hạn. Mẫu cũ mang BD4 và F1-12, vốn phải đợi đối thủ tấn công. Thay bằng SV-14 và MM-16 làm tỷ lệ thắng ở hai hàng đầu tăng từ 89,33% lên 97,69%. Riêng Lướt Reels dẫn đầu các bộ theo tộc ở kho gốc và kho theo tộc.

### Sát thương trực tiếp

Giữ đúng bộ 40 lá và đường đi trong [C2](C2-SOAT-CHEO.md). Có 12 lá gây 700 điểm mỗi lá, 27 lá tung xu thuộc 9 tên và một X1. Xét 8.000 điểm gốc và đối thủ không tự mất điểm, cần cả 12 lần gây sát thương. Tính mốc từ chặng Chính 1, dùng phép hợp lệ đầu tiên cho tới khi hết đường đi hoặc ván kết thúc.

| Kho gốc | Thắng do điểm gốc | Thua do cạn bộ | Dừng tại Chính 1 | Có thể đáp |
| --- | ---: | ---: | ---: | ---: |
| Đối thủ bỏ qua | 1.424 | 152 | 374 | 40 |
| Đối thủ đáp | 1.405 | 168 | 377 | 40 |

Đối chiếu từng hạt cho thấy 19 lần bị chặn, không có lần nào được giúp thắng. Cả ba kho sửa đều dừng 1.950 lần, kể cả khi đường đi ưu tiên triệu hồi X1. Khi áp điều kiện tộc, X1 chỉ mở CP33 và TL-09. Dù tung xu thuận lợi ở cả sáu bản, sau khi gọi X1 chỉ còn bốn lá tay và nhiều nhất sáu lá tăng thêm, thiếu hai lá so với yêu cầu. Lập luận này chỉ áp dụng cho bộ trên khi không được đối thủ hỗ trợ.

**Ca biên chọn riêng.** Khi chỉ giới hạn theo tên, 0/1.950 chưa loại trừ khả năng thắng. Ở hạt thử `31858890`, chính lõi ghi nhận thắng bằng điểm gốc sau 20 lần kích hoạt. Đối thủ không có cửa đáp, cả hai kho yêu cầu quái vẫn chặn. Hạt này được chủ động tìm để thử biên, đã phát lại và **loại khỏi mọi tỷ lệ**. Theo khoảng Wilson 95% riêng cho mẫu 0/1.950, cận trên xấp xỉ 0,20%. Khoảng này chỉ mô tả bất định khi lấy mẫu, không bao quát mọi bộ hoặc cách đi.

### Một đường Phong Ấn khác

Bộ `tim-tron` gồm 5 mảnh, 7 phép tìm quái, 6 phép tìm phép, 11 phép bù lá có sẵn giới hạn và 11 phép trộn tay rồi rút lại. Không có mã nào thuộc 26 phép được thử sửa. Hàm `search_deck` trong [draw_options.py](../../scripts/arena/draw_options.py) giữ đủ 40 mã theo thứ tự trước khi chia. Mẫu đã qua kiểm tra cả danh mục lẫn luật ghép bộ.

Cùng hạt có thể cho kết quả khác khi thay cách dùng phép nhanh. `draw_loop_options` nhận phép nhanh ngay khi nó đứng đầu ở Rút hoặc Chờ, nên cho 1.828 lần thắng khi đối thủ đáp. `--study search` chuyển sang Chính 1 trước. Khi được hỏi chọn lá trong bộ, [State::choose](../../arena/core/src/duel/state.rs) sắp theo mã in và gộp bản trùng. Các cách đi chỉ chọn trong danh sách được phép thấy, không xem thứ tự rút.

| Cách đi trên cùng bộ | Đối thủ bỏ qua | Đối thủ đáp | Có thể đáp |
| --- | ---: | ---: | ---: |
| Chính 1 rồi dùng phép đầu tiên | 1.909 | 1.883 | 40 |
| Chính 1, rút và trộn tay trước khi tìm mảnh | 1.950 | 1.922 | 40 |

Ở cách thứ hai, ưu tiên phép giúp rút trước, sau đó trộn tay, rồi mới tìm quái và phép. Khi tìm phép thì ưu tiên lá lấy được mảnh. Cách này giảm nguy cơ vừa gom mảnh xong lại trộn chúng về bộ. Cả hai cách đều phát lại trên cùng hạt, kiểm trạng thái, lịch sử, lựa chọn và góc nhìn của hai ghế.

### Kiểm chéo trên hạt giữ riêng

Trên 1.950 hạt mới, từ 1.950 đến 3.899, để dành phép tìm cho 1.917 lần thắng khi đối thủ đáp, so với 1.890 nếu dùng phép đầu tiên ở Chính 1. Có 48 hạt mở được cửa đáp, trong đó 33 hạt thực sự ngăn được đường để dành phép tìm. Khi đối thủ bỏ qua, cách này thắng đủ 1.950 ván.

Cả bốn kho cho cùng kết quả theo từng hạt của bài tìm và trộn ở cả hai tập. So từng cặp có đáp, để dành phép tìm giúp thêm 39 lần thắng ở tập đầu và 27 ở tập sau, không làm mất lần thắng nào. Không có ván nào đã đủ năm mảnh ngay khi chia trong hai tập này. Chỉ tính riêng cách đi này, khi đối thủ đáp đạt **3.839/3.900 (98,44%)** trong mỗi kho.

Với bộ sát thương, trong tập giữ riêng kho gốc thắng 1.393/1.950 khi đối thủ đáp. Ba kho sửa tiếp tục cho 0/1.950, kể cả khi ưu tiên triệu hồi X1.

## 39 bộ mẫu đấu vòng tròn

Bậc Chiến thuật đấu với chính bậc đó. Mỗi cặp trong 741 cặp có 40 hạt. Mỗi hạt thử bốn thế, đảo độc lập ghế và người đi trước. So kho gốc với kho cả hai trên đúng từng thế, giữ bộ, hạt và bậc máy. Mỗi kho có **118.560 ván**, mỗi bộ chơi 6.080 ván với 38 đối thủ. Đọc lại băng từng ván và kiểm cả hai góc nhìn. Không có ván lỗi phải loại.

Có 21 bộ mang ít nhất một lá trong 26 tên, tổng cộng 41 bản. Trong 24.480 ván của 153 cặp đều không mang lá thử, hai kho khớp hoàn toàn về chuỗi chỉ số chọn, lượt, số lần kích hoạt nhóm phép thử và kết quả.

- **Kết quả đổi bên thắng ở 3.611/118.560 ván (3,05%).** Có 502/741 cặp thay ít nhất một kết quả. Chín cặp chuyển từ trên 50% xuống dưới 50% hoặc ngược lại. Không có hòa hoặc ván kết thúc ngay lượt đầu trong mẫu hai bot Chiến thuật.
- **Khi chỉ một bộ mang lá thử**, bên đó giảm từ 29.216 xuống 28.707 lần thắng trên 60.480 ván. Mất 1.135 ván từng thắng và thắng thêm 626 ván từng thua, chênh **−0,84 điểm** (khoảng 95% từ −0,98 đến −0,70).
- Người đi trước thắng 47,28% ở gốc và 47,23% khi thử cả hai điều kiện, chênh −0,05 điểm (khoảng 95% từ −0,15 đến +0,04). Số lượt trung bình lần lượt là 10,31 và 10,30.
- Lật Kèo yếu đi trước 33/38 đối thủ và Triều Đình trước 30/38. Riêng Lật Kèo gặp Lướt Reels giảm từ 78 xuống 62 lần thắng trên 160. Triều Đình gặp Đấu Đồ từ 145 xuống 131. Các cặp riêng lẻ này chỉ dùng để chọn tình huống xem lại.

### Lá cần kiểm lại trong bộ mẫu

Số lần kích hoạt 26 phép giảm từ 92.488 xuống 75.762 (−18,08%). Mỗi hàng sau lấy cùng 6.080 ván của bộ tương ứng. Số lần dùng có thể vượt số ván.

| Bộ | Lá | Lượt dùng gốc | Khi thử cả hai | Điều cần xem |
| --- | --- | ---: | ---: | --- |
| Túi Thần Kỳ | PK2 | 2.202 | 0 | Không có quái Pokémon trong bộ chính hoặc phụ |
| Triều Đình | PK2 | 1.947 | 0 | Cũng thiếu quái Pokémon |
| Pokémon | PK2 | 2.022 | 1.958 | Cùng lá trong đúng bộ cùng tộc |
| Project Sekai | NG21 | 2.505 | 315 | Chỉ có một quái Ngọt là NG6 |
| Lật Kèo | N8 | 6.484 | 4.395 | Có ba bản cùng tên |

**Phân biệt hai bộ Phong Ấn.** Trong kho gốc, máy dùng `phong-an` thắng 44,72%, còn `verified-phong-an` chỉ thắng 231/6.080 (3,80%). Trong 231 ván có 133 lần đối thủ cạn bộ, 92 lần thắng bằng điểm gốc và 6 lần đủ mảnh. Cả 13 cặp có một bên thua cả 160 ván đều là `verified-phong-an` thua. Cần rà cách máy giữ mảnh riêng. Hai bộ mẫu đều khác bộ tìm và trộn tự ghép ở trên.

Cách tính tỷ lệ là mỗi trận thắng một điểm, hòa nửa điểm. Chênh lệch lấy kho cả hai trừ kho gốc, đơn vị điểm phần trăm. Khoảng 95% là xấp xỉ từng dòng, lấy trung bình chênh lệch của bốn thế cùng hạt, tính phương sai giữa 40 hạt trong từng cặp và cộng phương sai của các trung bình theo trọng số bằng nhau. Không xem bốn thế là bốn mẫu độc lập. Chỉ diễn giải trong bộ bot và lịch đấu này, không suy ra tỷ lệ của người chơi thật.

Khi xét đồng thời 39 bộ bằng hiệu chỉnh Bonferroni ở mức 5% (ngưỡng xấp xỉ 3,22 sai số chuẩn), bốn bộ giảm rõ nhất là Lật Kèo, Triều Đình, Project Sekai và Genshin. Sáu bộ tăng qua cùng ngưỡng là `ckg`, `hoyo`, `verified-meo`, `one-piece`, `truyen-tranh` và `naruto`. Cả sáu đều không mang lá thử nên tác động đến từ việc gặp đối thủ dùng lá đã đổi.

<details>
<summary>Chi tiết 39 bộ, xếp theo mức thay đổi tỷ lệ thắng</summary>

| Mã bộ | Số bản chịu tác động | Gốc (%) | Cả hai (%) | Chênh lệch | Khoảng 95% |
| --- | ---: | ---: | ---: | ---: | ---: |
| lat-keo | 3 | 35,18 | 32,24 | −2,94 | −3,69 đến −2,20 |
| trieu-dinh | 3 | 47,78 | 45,16 | −2,62 | −3,38 đến −1,85 |
| sekai | 4 | 50,94 | 49,39 | −1,55 | −2,20 đến −0,89 |
| genshin | 3 | 44,26 | 43,01 | −1,25 | −1,84 đến −0,66 |
| doraemon | 1 | 39,34 | 38,68 | −0,66 | −1,27 đến −0,05 |
| bong-da | 2 | 49,00 | 48,45 | −0,54 | −1,10 đến 0,02 |
| phong-an | 1 | 44,72 | 44,19 | −0,53 | −1,08 đến 0,02 |
| 500bro | 2 | 39,93 | 39,57 | −0,36 | −1,09 đến 0,36 |
| cs | 4 | 55,15 | 54,93 | −0,21 | −0,96 đến 0,53 |
| verified-ai-hoi | 1 | 49,16 | 49,03 | −0,13 | −0,50 đến 0,24 |
| mixi | 1 | 87,73 | 87,65 | −0,08 | −0,46 đến 0,30 |
| jojo | 0 | 69,67 | 69,70 | +0,03 | −0,25 đến 0,31 |
| vtuber | 0 | 47,07 | 47,12 | +0,05 | −0,28 đến 0,38 |
| brainrot | 1 | 76,35 | 76,43 | +0,08 | −0,27 đến 0,43 |
| verified-phong-an | 0 | 3,80 | 3,90 | +0,10 | −0,04 đến 0,23 |
| hoi-ae | 1 | 53,49 | 53,60 | +0,12 | −0,28 đến 0,51 |
| reels | 4 | 50,84 | 50,99 | +0,15 | −0,45 đến 0,75 |
| vocaloid | 0 | 25,00 | 25,18 | +0,18 | −0,18 đến 0,54 |
| chiikawa | 2 | 55,39 | 55,58 | +0,18 | −0,20 đến 0,56 |
| murica | 1 | 66,15 | 66,33 | +0,18 | −0,18 đến 0,54 |
| khoi | 1 | 39,34 | 39,57 | +0,23 | −0,15 đến 0,61 |
| dau-do | 1 | 18,75 | 19,05 | +0,30 | −0,03 đến 0,62 |
| toang | 0 | 63,72 | 64,03 | +0,31 | 0,05 đến 0,57 |
| ngot | 3 | 18,17 | 18,49 | +0,31 | −0,09 đến 0,72 |
| pokemon | 1 | 50,54 | 50,97 | +0,43 | 0,05 đến 0,80 |
| ca-khia | 0 | 51,18 | 51,64 | +0,46 | 0,15 đến 0,77 |
| lol | 0 | 69,92 | 70,38 | +0,46 | 0,15 đến 0,77 |
| f1 | 0 | 65,46 | 65,97 | +0,51 | 0,19 đến 0,82 |
| verified-dau-do | 0 | 34,03 | 34,54 | +0,51 | 0,14 đến 0,88 |
| ai-hoi | 1 | 60,94 | 61,46 | +0,53 | 0,12 đến 0,93 |
| streamer | 0 | 63,57 | 64,10 | +0,53 | 0,20 đến 0,85 |
| meo | 0 | 54,51 | 55,05 | +0,54 | 0,20 đến 0,88 |
| ckg | 0 | 72,75 | 73,31 | +0,56 | 0,22 đến 0,90 |
| sinh-vien | 0 | 40,90 | 41,48 | +0,58 | 0,20 đến 0,95 |
| hoyo | 0 | 53,95 | 54,62 | +0,67 | 0,37 đến 0,98 |
| verified-meo | 0 | 42,75 | 43,44 | +0,69 | 0,35 đến 1,03 |
| one-piece | 0 | 58,49 | 59,19 | +0,71 | 0,35 đến 1,07 |
| truyen-tranh | 0 | 41,22 | 41,92 | +0,71 | 0,34 đến 1,07 |
| naruto | 0 | 58,87 | 59,64 | +0,77 | 0,40 đến 1,14 |

</details>

### Kiểm chéo bậc máy

Cùng vòng đầu với 741 hạt từ 20.261.227 đến 20.261.967. Mỗi hàng có 2.964 ván một kho. Cột thắng chỉ xét **1.512 ván mà đúng một bên mang lá thử**, tính cho bên ấy. Hàng Chiến thuật đã có trong mẫu 40 vòng ở trên. Một hạt mỗi cặp chỉ dùng để dò khác biệt giữa bậc máy.

| Bậc máy | Đổi bên thắng trên 2.964 ván | Thắng gốc | Thắng khi thử cả hai | Chênh lệch (điểm) |
| --- | ---: | ---: | ---: | ---: |
| Tập sự | 118 | 771 | 760 | −0,73 |
| Chiến thuật | 93 | 718 | 704 | −0,93 |
| Cao thủ | 245 | 740 | 735 | −0,33 |

Riêng Cao thủ, 74/612 ván của hai bộ không mang lá sửa vẫn đổi nước, trong đó 13 ván đổi bên thắng. Bậc này thử trước nước đi trên bộ giả lấy mẫu từ kho luật (`bot.rs` và `view.rs`), nên thay kho có thể đổi dự đoán cả khi hai bộ thật không chứa lá sửa. Phát lại đến nước khác đầu tiên của từng ván cho thấy cả 74 trường hợp đều có lá sửa trong bài giả bên kia. Chấm trực tiếp bằng bậc Chiến thuật ở cùng thế cho kết quả trùng giữa hai kho cả 74 lần. Ví dụ, `ca-khia` gặp `meo`, hạt 20.261.269, ghế 1 đi trước. Sau 111 lệnh, bàn giả có N8 trên tay và trong bộ bên kia. Chỉ số nước Cao thủ chuyển từ 2 sang 1, còn Chiến thuật vẫn chọn 2. Không thể quy hết chênh lệch ở Cao thủ cho các lá thật đã dùng.

## Việc cần duyệt

- Rà cùng lúc nhóm tìm quái cấp thấp, tìm phép, trộn tay và rút bù. Chỉ sửa 26 phép sẽ bỏ sót đường tìm và trộn. Giữ nguyên luật thắng của Phong Ấn khi đánh giá các phương án cân bằng.
- Nếu đổi điều kiện theo tộc, kiểm từng quái hỗ trợ trong bộ mẫu trước khi chọn thay lá. Đo lại trên đúng các hạt bên trên và một tập hạt mới.
- Nếu chủ dự án duyệt thay hiệu ứng, cập nhật chữ lá trong 11 ngôn ngữ và kiểm lại các băng luyện tập có dùng chúng.

## Cách kiểm lại

Chạy từ thư mục gốc bằng Python 3.10 trở lên và Rust. Mỗi `--out` chỉ nhận một thư mục mới. Các kho tạm nằm dưới `CARGO_TARGET_DIR/draw-options` hoặc `target/draw-options` và được dọn khi xong. Lệnh mặc định dùng hai tiến trình thử song song, có thể thêm `--jobs 1` khi cần nhường máy.

```powershell
python scripts/arena/test_draw_options.py
python scripts/arena/draw_options.py --out arena/out/rut-phong-an
python scripts/arena/draw_options.py --study burn --out arena/out/rut-sat-thuong
python scripts/arena/draw_options.py --study search --out arena/out/rut-tim-tron
python scripts/arena/draw_options.py --study burn --seed 31858890 --openings 1 --out arena/out/rut-ca-bien
python scripts/arena/draw_options.py --study league --level 1 --seed 20261227 --rounds 40 --out arena/out/rut-39
python scripts/arena/draw_options.py --study league --level 2 --seed 20261227 --rounds 1 --out arena/out/rut-39-cao-thu
python scripts/arena/draw_options.py --study league --level 3 --seed 20261227 --rounds 1 --out arena/out/rut-39-tap-su
```

- `base`, `once`, `clan`, `both` lần lượt là gốc, theo tên, theo tộc và cả hai. Các tệp `.log` giữ kết quả của từng kho. Lần chạy mặc định thử các bộ Phong Ấn ở bảng đầu. Dùng `--openings` để đổi số hạt. Để chạy tập giữ riêng, thêm `--seed 1950 --openings 1950` cho `burn` và `search` với thư mục kết quả mới.
- `burn.csv` và `search.csv` ghi kết quả lượt đầu. `reply=1` nghĩa là đối thủ đáp nếu có thể. `alternative=1` lần lượt là chủ động triệu hồi X1 hoặc để dành phép tìm. `can_reply` đếm cơ hội, `prevented` đếm hạt bị chặn so với đối thủ bỏ qua.
- `decks.csv` ghi từng bộ. `pairs.csv` ghi cả 741 cặp theo góc nhìn của bộ đứng trước dấu gạch chéo. `groups.csv` ghi riêng người đi trước ở tất cả các cặp (`first`), hai bộ không có (`neither`) hoặc đều có (`two`) lá thử. Dòng `one` lấy góc nhìn của bên mang lá thử khi chỉ một bên có. `cards.csv` đếm lượt kích hoạt, kể cả khi bị đáp lại. `totals.csv` đếm cách kết thúc và độ dài.
- `settings.json` của ba bài đo theo hạt ghi mã kho, mốc hạt, danh sách 26 lá và 39 bộ. Có thể hạ `--rounds` để chạy nhanh. Một vòng đủ 741 cặp nhưng không đủ ước lượng sai số giữa các hạt trong cặp.

## NEG-3, phép trang bị bị vô hiệu hiệu ứng

Konami chưa có câu trả lời đúng trường hợp này, nên theo thứ tự nguồn của dự án thì lấy ocgcore. Trong [processor.cpp](https://github.com/edo9300/ygopro-core/blob/master/processor.cpp), sau khi mắt xích giải xong, phép trang bị vừa kích hoạt mà chưa gắn vào quái nào thì xuống Mộ theo luật. Lõi đang làm đúng như vậy, có phép thử `neg_3_an_equip_spell_whose_effect_is_negated_goes_to_the_grave`. Đã sửa câu trong đặc tả, trước đó ghi là ở lại sân.
