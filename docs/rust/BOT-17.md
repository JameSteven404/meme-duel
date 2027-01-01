# Máy Tập sự và Cao thủ · 17/12/2026

> **Số đo của luật cũ.** Lõi và các chương trình đo trong bài đã xoá ở bước 30. Muốn chạy lại thì dùng commit `451d2438`.

## Hai quyết định đã sửa

- **Tập sự** ưu tiên gọi đặc biệt bằng Đuổi kịp khi chỉ đối phương có quái. Nếu gọi thường trước, máy tự làm mất điều kiện để dùng Đuổi kịp. Chẳng hạn, khi có AH-05 và AH-10 trên tay, máy có thể gọi AH-05, rút một lá và vẫn còn lượt gọi thường.
- **Tập sự và Cao thủ** tính Xuyên thủ theo trạng thái công khai của quái. Hiệu ứng tạm thời từ Q10 cũng được tính. Trong tình huống kiểm thử, đối thủ còn 1.000 LP và một quái thủ 800. Máy dùng quái công 2.700 có Xuyên thủ để thắng ngay, dù quái công 2.000 đứng trước cũng hạ được quái thủ.

Máy vẫn chỉ chọn lệnh hợp lệ từ góc nhìn của người chơi. Giữ nguyên luật, chỉ số, dữ liệu bộ, cách chia bài và cách tính điểm cho hai mức 0 và 1.

## Tỷ lệ thắng trong bốn bộ đủ ảnh

Mỗi mức gồm sáu cặp bộ, 2.048 hạt giống liên tiếp từ 83.215.513, hai cách xếp ghế và hai bên đi trước. So cùng lịch 49.152 ván trước và sau trên mỗi mức. Mỗi bộ góp mặt trong 24.576 ván, kể cả hòa. Mỗi ván được phát lại rồi so lệnh và góc nhìn cuối của cả hai bên.

| Bộ | Tập sự trước | Tập sự sau | Cao thủ trước | Cao thủ sau |
|---|---:|---:|---:|---:|
| Mèo Meme | 54,51% | 54,34% | 49,61% | 49,61% |
| Ai Hỏi | 39,54% | 44,42% | 55,11% | 55,11% |
| Đấu Đồ | 48,39% | 44,85% | 49,80% | 49,80% |
| Phong Ấn | 57,52% | 56,36% | 45,49% | 45,49% |

Ở mức Tập sự, Ai Hỏi thắng thêm 1.200 ván, từ 9.717 lên 10.917. Tỷ lệ khi đi sau tăng từ 32,85% lên 39,61%. Trong lần thử chỉ thay Đuổi kịp, số trận thắng của Ai Hỏi cũng là 10.917. Khoảng cách giữa bộ mạnh nhất và yếu nhất giảm từ 17,98 xuống 11,93 điểm phần trăm.

| Ai Hỏi ở mức Tập sự | Trước | Sau |
|---|---:|---:|
| Gặp Mèo Meme | 32,89% | 36,13% |
| Gặp Đấu Đồ | 46,56% | 55,88% |
| Gặp Phong Ấn | 39,17% | 41,25% |

Cặp gặp Đấu Đồ đã đổi bên chiếm ưu thế và lệch xa mốc 50% hơn trước. Đấu Đồ cũng giảm 3,54 điểm phần trăm trên cả ba đối thủ. Khi chơi thử, nên đổi bên đi trước ở cặp này và cặp Ai Hỏi gặp Mèo Meme.

Phong Ấn ở mức Tập sự đi trước thắng 61,23% và đi sau thắng 51,48%, chênh 9,75 điểm phần trăm so với 12,00 trước đó. Ở mức Cao thủ, Phong Ấn vẫn chênh 15,37 điểm phần trăm (53,17% so với 37,80%). Dữ liệu bot chưa cho biết người chơi thật có gặp cùng chênh lệch hay không.

Đã chạy lại bản cũ và so với CSV lưu ngày 16/12. Cả 16 dòng của mỗi mức đều trùng. Bản mới qua 21 bài kiểm thử quyết định của bot.

## Kiểm tra lại

Chạy ở gốc kho, trên bản trước thay đổi (`d2ffa1f`) và bản mới. Dùng tên tệp khác nhau khi giữ kết quả cả hai lần.

```powershell
cargo test --locked -p meme-duel-core bot::levels
cargo run --locked --release -p meme-duel-core --example curated_pairs -- 83215513 2048 2 3 3 > tap-su.csv
cargo run --locked --release -p meme-duel-core --example curated_pairs -- 83215513 2048 2 2 2 > cao-thu.csv
```

[Mốc cũ theo từng đối thủ](curated-pairs-tap-su.csv) · Mã chọn nước và các thế kiểm thử · Chương trình mô phỏng
