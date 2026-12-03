# Meta v2 — kiểm cân bằng các bộ mẫu

## Cách chạy lại

Chạy trên bản sao sạch của commit cần đo. Công cụ dùng bộ mẫu `DECKS` và kho `CARD_DB` mà bản chơi thử nạp sau validator.

```powershell
node scripts/bot/meta.mjs --list
node scripts/bot/meta.mjs --level 3 --games 32 --seed 250001 --out meta-3.json
node scripts/bot/meta.mjs --level 5 --games 32 --seed 250001 --out meta-5.json
```

- Mỗi cặp bộ khác nhau gặp nhau một lượt giải. Số ván mỗi cặp chia hết cho 4 để đổi đủ ghế và quyền đi trước. Bốn ván dùng bốn seed riêng. Với 37 bộ và 32 ván/cặp, mỗi hệ có 1.152 ván trước khi trừ lỗi. Ở tỉ lệ gần 50%, khoảng Wilson 95% rộng khoảng ±2,9 điểm phần trăm.
- Số worker mặc định bằng số luồng CPU hệ điều hành cấp. Tiến trình chạy dưới mức ưu tiên thường. Bot dùng ngân sách theo số bước để seed cho kết quả lặp lại. Giới hạn mặc định là 2.500 nước mỗi ván.
- Bộ đệm trong thư mục tạm lưu từng nhóm 4 ván. Dùng cùng `--cache`, cấp bot và seed khi chạy lại. Ở cấp 3, khi đổi lá hoặc bộ mẫu, các cặp liên quan được đo lại. Đổi luật hoặc bot làm mới toàn bộ lượt đo. Cấp 5 lấy mẫu bài ẩn từ kho công khai, nên thay định nghĩa lá nào trong kho cũng làm mới lượt đo cấp 5.
- `--focus pokemon,brainrot` lấy các cặp có ít nhất một trong hai hệ. `--decks pokemon,brainrot` chỉ lấy cặp đó. Thêm `--replay 0` để tái hiện ván số 0 với cùng cấp, seed và giới hạn nước. `--cache-only` tổng hợp nhóm đã lưu trong khi lượt giải đang chạy.
- Tỉ lệ thắng tính trên ván kết thúc, kể cả hoà. Ván lỗi và ván chạm giới hạn được đếm riêng. Tỉ lệ theo hệ, cặp, quyền đi trước và theo lá dùng khoảng Wilson 95%. Độ dài trung bình theo lượt hoặc nước dùng khoảng 95% dựa trên sai số chuẩn.
- **Rút** tính tay đầu và sự kiện bốc bài. **Thấy** tính cả những đường đưa lá lên tay. **Chơi** tính đặt, triệu hồi, lật hoặc kích hoạt. Mỗi lá được tính tối đa một lần mỗi ván ở mỗi cột. Tỉ lệ thắng khi chơi có thể tăng do bên đang dẫn gọi được nhiều quái Extra Deck. Dùng số liệu để chọn thử nghiệm, rồi đối chiếu trên cùng cặp và seed.
- Báo cáo ghi ván kết thúc ở lượt 1, ván vượt giới hạn và seed cần đọc lại. Ba lượt liên tiếp của một bên thiếu đặt bài, triệu hồi, kích hoạt hoặc tấn công là dấu hiệu để soát diễn biến. Chỉ xác nhận khoá cứng khi tái hiện được hiệu ứng hoặc trạng thái khiến đối thủ hết đường đi.

## Mốc trước khi chỉnh · cấp 3

Ảnh chụp dữ liệu `24d1429`, Node 26.12.1, mã luật `e7a6bfd302c1`. Có 709 định nghĩa trong kho chơi, 648 mã lá nằm trong ít nhất một bộ mẫu. Lượt giải gồm 37 bộ, 666 cặp, 32 ván/cặp và 12 worker.

- Hoàn tất **21.312/21.312 ván** trong 32 phút 38 giây. Có 1 ván hòa, 1.536 ván kết thúc vì hết bài, 0 lỗi, 0 ván chạm giới hạn nước và 0 ván thắng ở lượt 1.
- Đi trước thắng **47,94%** (KTC 95% 47,27–48,61%). Ván dài trung bình 16,65 lượt (16,47–16,83) và 214,01 nước (212,01–216,01).
- **10/37** hệ nằm trong 45–55%. Có **490/666** cặp lệch quá 65/35 theo tỉ lệ quan sát. Trong 250 cặp, cận dưới 95% của bên thắng nhiều hơn cũng vượt 65%.
- Có 1.479 ván với ít nhất ba lượt liên tiếp một bên thiếu hành động làm thay đổi thế trận theo phép đo trên. Không ván nào có một lượt đạt 100 nước.

Ba ván có chuỗi đứng thế trận dài nhất đã chạy lại. 500BRO–Ngọt (`2833703793`) và Ngọt–Wrapped (`2780227401`) kéo dài khi Album Gieo bảo vệ Token Kẹo Con qua một lần giao chiến trong lượt và Album 3 bổ sung Token. Chicken Gang–JoJo (`2723033231`) giữ nguyên các quái phòng thủ ở những lượt cuối. Cả ba ván vẫn rút bài và chuyển pha, rồi kết thúc vì hết bài ở lượt 70, 64 và 69.

Mỗi hệ có 1.152 ván, gồm 576 ván đi trước và 576 ván đi sau. Dữ liệu đầy đủ chứa từng cặp, vai trò và từng lá trong bộ mẫu. [Số liệu gốc cấp 3](meta-v2-baseline.json)

| Hệ | Thắng [KTC 95%] | Đi trước | Đi sau | Lượt trung bình |
| --- | ---: | ---: | ---: | ---: |
| Brainrot | 95,66% [94,32%–96,69%] | 94,79% | 96,53% | 9,15 |
| Hội Anh Em | 81,68% [79,35%–83,81%] | 78,30% | 85,07% | 11,15 |
| Chicken Gang | 77,17% [74,66%–79,50%] | 76,91% | 77,43% | 15,20 |
| Wrapped | 76,56% [74,03%–78,92%] | 75,17% | 77,95% | 15,43 |
| Toang | 76,39% [73,85%–78,75%] | 75,17% | 77,60% | 10,53 |
| Hallyu | 70,57% [67,88%–73,13%] | 69,62% | 71,53% | 14,28 |
| Genshin | 69,62% [66,90%–72,21%] | 68,75% | 70,49% | 11,56 |
| Bóng Đá Việt | 69,01% [66,28%–71,61%] | 67,01% | 71,01% | 16,38 |
| F1 | 67,88% [65,13%–70,52%] | 64,06% | 71,70% | 15,90 |
| Ngọt | 60,76% [57,91%–63,54%] | 60,59% | 60,94% | 18,99 |
| Cà Khịa | 58,94% [56,08%–61,75%] | 53,30% | 64,58% | 14,16 |
| Naruto | 58,77% [55,90%–61,58%] | 55,56% | 61,98% | 18,30 |
| HoYoverse | 56,25% [53,37%–59,09%] | 56,94% | 55,56% | 12,04 |
| One Piece | 55,90% [53,02%–58,75%] | 51,04% | 60,76% | 19,15 |
| Liên Minh | 55,38% [52,50%–58,23%] | 51,56% | 59,20% | 16,60 |
| Lướt Reels | 51,65% [48,76%–54,52%] | 50,87% | 52,43% | 12,49 |
| Truyện Tranh Mạng | 51,39% [48,50%–54,27%] | 48,26% | 54,51% | 16,26 |
| Streamer | 51,13% [48,24%–54,01%] | 46,53% | 55,73% | 15,63 |
| Mèo Meme | 50,87% [47,98%–53,75%] | 51,22% | 50,52% | 19,89 |
| Triều Đình | 50,26% [47,38%–53,14%] | 51,22% | 49,31% | 33,91 |
| Lật Kèo | 49,31% [46,43%–52,19%] | 42,53% | 56,08% | 17,94 |
| Minecraft & Roblox | 49,22% [46,34%–52,10%] | 43,06% | 55,38% | 16,24 |
| CS | 46,18% [43,32%–49,07%] | 44,79% | 47,57% | 20,63 |
| Đấu Đồ | 45,57% [42,72%–48,46%] | 41,49% | 49,65% | 20,31 |
| Project Sekai | 45,31% [42,46%–48,20%] | 41,67% | 48,96% | 13,64 |
| 500BRO | 41,06% [38,25%–43,92%] | 39,06% | 43,06% | 22,71 |
| Chiikawa | 39,76% [36,97%–42,61%] | 39,93% | 39,58% | 15,21 |
| JoJo | 37,85% [35,09%–40,68%] | 37,85% | 37,85% | 20,13 |
| Túi Thần Kỳ | 37,15% [34,41%–39,98%] | 34,20% | 40,10% | 24,55 |
| VTuber | 34,72% [32,03%–37,52%] | 32,99% | 36,46% | 15,93 |
| Vocaloid | 30,56% [27,96%–33,28%] | 25,87% | 35,24% | 12,18 |
| Murica | 27,34% [24,85%–29,99%] | 25,87% | 28,82% | 13,78 |
| Ai Hỏi | 20,31% [18,09%–22,73%] | 19,79% | 20,83% | 19,41 |
| Bộ Tộc Mixi | 18,32% [16,19%–20,65%] | 18,06% | 18,58% | 17,63 |
| Sinh Viên | 14,93% [12,99%–17,10%] | 14,06% | 15,80% | 17,03 |
| AI & Công Nghệ | 13,89% [12,01%–16,01%] | 13,02% | 14,76% | 16,26 |
| Pokémon | 12,59% [10,79%–14,63%] | 12,67% | 12,50% | 15,55 |

## Thử độ ổn định · cấp 5

Trên cùng ảnh chụp dữ liệu, lượt thử gồm Brainrot, Hội Anh Em, Pokémon, Sinh Viên và Wrapped. Sáu cặp đã ghi được đủ bốn ván/cặp trước khi dừng. Chỉ 3 trong 24 ván kết thúc. 21 ván còn lại báo `RangeError: Invalid array length` từ `attach` khi bộ tìm kiếm dựng nước Xyz. Ví dụ Brainrot gặp Hội Anh Em, seed ván `3915664070`, Brainrot đi trước, lỗi ở Main Phase 1 lượt 5.

```powershell
node scripts/bot/meta.mjs --level 5 --seed 250001 --decks brainrot,hoi-ae --replay 0
```

Để tái hiện mốc cũ, lấy `scripts/bot/meta.mjs`, `meta-sim.ts` và `meta-stats.ts` từ `c86d775` trên nguồn ở `24d1429`.

Chạy lại trên bot từ `a2a2d49`, với danh sách bộ của chính bot truyền qua `ownDeck` như trang chơi. Cả hai lượt trước và sau khi đổi Pokémon đều kết thúc 12/12 ván, gồm ba cặp giữa Brainrot, Hội Anh Em và Pokémon. Pokémon thắng 0/8 [0–32,44%] trước và 1/8 [2,24–47,09%] sau. Hai mẫu cấp 5 còn nhỏ và khoảng tin cậy rộng.

## Đợt 1 · Bộ mẫu Pokémon

Cùng engine, bot cấp 3 và lịch seed của mốc gốc. Đổi 4 vị trí trong bộ mẫu Pokémon. 630 cặp còn lại có kết quả giống hệt mốc gốc. Đã dùng lại 20.556/21.312 ván từ bộ đệm, gồm 20.160 ván của 630 cặp đó và 396 ván của thử nghiệm trước. Cả 21.312 ván kết thúc, 0 lỗi, 0 ván chạm giới hạn và 0 ván thắng ở lượt 1. [Số liệu sau chỉnh](meta-v2-pokemon.json)

| Chỉ số | Trước | Sau |
| --- | ---: | ---: |
| Pokémon thắng trên 1.152 ván | 145 · 12,59% [10,79–14,63%] | 340 · 29,51% [26,95–32,21%] |
| Pokémon đi trước · 576 ván | 12,67% [10,20–15,64%] | 27,08% [23,61–30,86%] |
| Pokémon đi sau · 576 ván | 12,50% [10,05–15,45%] | 31,94% [28,27–35,86%] |
| Pokémon · 720 ván ngoài lượt chọn cấu hình | 90 · 12,50% [10,28–15,12%] | 213 · 29,58% [26,36–33,02%] |
| Pokémon · lượt trung bình | 15,55 [14,93–16,16] | 13,72 [13,20–14,23] |
| Toàn giải đi trước thắng | 47,94% [47,27–48,61%] | 47,80% [47,13–48,48%] |
| Cặp của Pokémon vượt 65/35 | 32/36 | 27/36 |
| Toàn giải · cặp vượt 65/35 | 490/666 | 485/666 |
| Toàn giải · cận dưới KTC của bên mạnh hơn vượt 65% | 250/666 | 242/666 |
| Hệ trong khoảng 45–55% | 10/37 | 10/37 |

Các số đo theo lá dùng để giải thích thay đổi cả bộ. Chúng chịu ảnh hưởng của bài đi kèm, cặp đấu và thời điểm rút. [Số bản trước và sau theo lá](changelog.md#meta-v2--bộ-mẫu-pokémon)
