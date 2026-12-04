# Meta v2 — kiểm cân bằng các bộ mẫu

[Kết quả chốt Task 24](#kết-quả-chốt-task-24) ghi đủ 40 hệ sau 21.840 ván bot Cao Thủ. Tỉ lệ thắng chung của các hệ nằm trong **45,88–54,85%**.

## Cách chạy lại

Chạy trên bản sao sạch của commit cần đo. Công cụ dùng bộ mẫu `DECKS` và kho `CARD_DB` mà bản chơi thử nạp sau validator.

```powershell
node scripts/bot/meta.mjs --list
node scripts/bot/meta.mjs --level 4 --games 32 --seed 240001 --revision (git rev-parse HEAD) --out meta-4.json
node scripts/bot/meta.mjs --level 4 --games 32 --seed 240011 --include-hidden --focus acn,tong-tai --revision (git rev-parse HEAD) --out meta-4-internal.json
node scripts/bot/meta.mjs --level 4 --games 28 --seed 240001 --hidden-seed 240011 --include-hidden --jobs 12 --worker-timeout-ms 1800000 --revision (git rev-parse HEAD) --out meta-4-40.json
```

- Mỗi cặp bộ khác nhau gặp nhau một lượt giải. Số ván mỗi cặp chia hết cho 4 để đổi đủ ghế và quyền đi trước. Bốn ván dùng bốn seed riêng. Với 38 bộ và 32 ván/cặp, giải công khai có 22.496 ván và mỗi hệ có 1.184 ván trước khi trừ lỗi. Ở tỉ lệ gần 50%, khoảng Wilson 95% chung rộng khoảng ±2,85 điểm phần trăm và khoảng theo một vị trí đi trước hoặc đi sau rộng khoảng ±4,02 điểm.
- Số worker mặc định bằng số luồng CPU hệ điều hành cấp. Tiến trình chạy dưới mức ưu tiên thường. Bot dùng ngân sách theo số bước để seed cho kết quả lặp lại. Giới hạn mặc định là 2.500 nước mỗi ván.
- Bộ đệm trong thư mục tạm lưu từng nhóm 4 ván. Dùng cùng `--cache`, cấp bot và seed khi chạy lại. Ở cấp 3 và 4, khi đổi lá hoặc bộ mẫu, các cặp liên quan được đo lại. Đổi luật hoặc bot làm mới toàn bộ lượt đo. Cấp 5 lấy mẫu bài ẩn từ kho đang đo, nên thay định nghĩa lá nào trong kho cũng làm mới lượt đo cấp 5.
- `--focus pokemon,brainrot` lấy các cặp có ít nhất một trong hai hệ. `--decks pokemon,brainrot` chỉ lấy cặp đó. Thêm `--replay 0` để tái hiện ván số 0 với cùng cấp, seed và giới hạn nước. `--cache-only` tổng hợp nhóm đã lưu trong khi lượt giải đang chạy.
- Sau task 23, giải công khai có 38 bộ mẫu, gồm bộ **Phong Ấn** với sáu mảnh giới hạn một bản. `--level 4` dùng bot Cao Thủ. `--include-hidden` đưa hai bộ **Tổng Tài** và **ACN** vào giải nội bộ. `--lists FILE` nhận object JSON dạng `{ "pokemon": { "main": [...], "extra": [...] } }` để thử thay bộ trên cùng seed. Danh sách thay thế qua luật kiểm bộ của engine.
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

Lượt đối chiếu rộng hơn dùng cùng bot và 36 đối thủ cho Pokémon, bốn ván mỗi cặp. Cả 144 ván mỗi cấu hình kết thúc, 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1. Pokémon tăng từ 41/144 (28,47% [21,74–36,33%]) lên 51/144 (35,42% [28,08–43,51%]). Cặp Đấu Đồ–Pokémon kéo dài thời gian mô phỏng, rồi hoàn tất đủ cả bốn ván. [Số liệu đối chiếu cấp 5](meta-v2-level5.json)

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

## Đợt 2 · Hội Anh Em và AI & Công Nghệ

Trên cùng mốc engine và seed cấp 3, giảm Đông Như Kiến xuống một bản trong Extra Deck của Hội Anh Em và thay ba vị trí Main Deck trong AI & Công Nghệ. Vòng sàng lọc thử 8 bộ trên 2.080 ván. Lượt xác nhận đo đủ 21.312 ván, cùng 1.152 ván mỗi hệ. [Dữ liệu sau hai đợt](meta-v2-after.json)

| Hệ | Mốc gốc [KTC 95%] | Sau đợt 1 [KTC 95%] | Sau đợt 2 [KTC 95%] |
| --- | ---: | ---: | ---: |
| Pokémon | 12,59% [10,79–14,63%] | 29,51% [26,95–32,21%] | 28,30% [25,77–30,97%] |
| Hội Anh Em | 81,68% [79,35–83,81%] | 81,60% [79,26–83,73%] | 76,74% [74,21–79,08%] |
| AI & Công Nghệ | 13,89% [12,01–16,01%] | 12,33% [10,55–14,35%] | 20,40% [18,17–22,82%] |
| Brainrot | 95,66% [94,32–96,69%] | 95,66% [94,32–96,69%] | 95,92% [94,62–96,92%] |

- Trên 816 ván kiểm riêng cho mỗi bộ, so cùng seed với các đối thủ giữ bộ mẫu, Hội Anh Em giảm 4,78 điểm phần trăm (KTC 95% từ −6,39 đến −3,16), AI & Công Nghệ tăng 9,07 điểm (6,34–11,80).
- Với Sinh Viên, bốn vị trí thử cho mức tăng 2,45 điểm trên 816 ván kiểm riêng (−0,04 đến 4,94). Giữ bộ mẫu gốc vì kết quả vẫn gần sai số.
- Với Brainrot, thử giảm ATK Khỉ Chuối Siêu Cấp 2.700 → 2.100, Cá Mập Sáu Bom Giấy 2.500 → 2.100 và bốc 2 → 1 lá. Kết quả sau thử là 399/432 ván thắng (92,36% [89,47–94,51%]), từ 412/432 (95,37% [92,96–96,98%]). Giữ thông số gốc sau phép thử.
- Số cặp lệch quá 65/35 qua ba mốc là **490 → 485 → 482**. Số cặp có cả cận dưới KTC 95% vượt 65% là **250 → 242 → 234**. Độ lệch tuyệt đối trung bình của tỉ lệ thắng theo hệ so với 50% giảm từ 15,45 xuống 14,92 điểm.
- Có **9/37** hệ trong dải 45–55% ở mốc cuối, từ 10/37 ở mốc gốc. Liên Minh đổi từ 54,95% sau đợt 1 thành 55,12% sau đợt 2. Đi trước thắng 47,70% [47,03–48,37%]. Có 1 ván hòa, 1.521 ván hết bài, 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1.

Kiểm lại hai bộ trên `5bfab44`, dùng Brainrot, Mèo Meme, Pokémon, Sinh Viên và hai bộ vừa chỉnh. Mỗi cấu hình có 36 ván ở mỗi cấp, gồm 20 ván của từng bộ vừa chỉnh. Ở cấp 3, Hội Anh Em thắng 17 → 16 và AI & Công Nghệ thắng 3 → 4. Ở cấp 5, Hội Anh Em giữ 14/20 và AI & Công Nghệ tăng 6 → 9/20. Cả 144 ván kết thúc và không có ván thắng lượt 1. Mẫu cấp 5 cho thấy AI & Công Nghệ đi cùng chiều với cấp 3, còn hiệu quả giảm Đông Như Kiến ở cấp 5 chưa rõ. [Các cặp và khoảng tin cậy](meta-v2-level5.json)

### Chạy lại sau task 23

Chốt commit của engine, kho lá và bot trước cả hai lượt. Dùng cùng seed và số ván mỗi cặp. Nếu số bộ mẫu thay đổi, tăng số ván đến khi mỗi hệ có ít nhất 1.068 ván kết thúc cho mục tiêu sai số 3 điểm phần trăm ở vùng 50%. Kiểm riêng chênh lệch theo cặp và đọc lại các seed có chuỗi đứng thế trận dài. Khi đánh giá thay đổi số bản, so các ván cùng seed trước khi áp hạn chế cho toàn kho.

## Task 24 · Mốc kho đã nạp đủ hiệu ứng

Nguồn `176eba5`, mã luật `a107faa60792`, Node `26.12.1` và seed `240001`. Lượt sàng lọc cấp 3 có **7.992/7.992 ván** trên 37 bộ có sẵn, gồm 12 ván/cặp. Mỗi hệ có 432 ván, 216 ván mỗi quyền đi. Số ván này cho sai số Wilson lớn nhất khoảng ±4,7 điểm phần trăm theo hệ.

- **5/37** bộ trong khoảng 45–55%. Có 12 bộ thắng dưới 42% và 12 bộ trên 58%. Đi trước thắng **47,95%** [46,85–49,04%]. Ván dài trung bình 16,70 lượt.
- Ghi nhận 1 ván hòa, 477 ván hết bài, 0 ván lỗi, 0 ván vượt 2.500 nước và 0 ván thắng lượt 1. Trong 487 ván, có ít nhất một bên thiếu hành động làm thay đổi thế trận trong ba lượt của mình liên tiếp.
- Lượt thăm dò cấp 5 dùng cùng mốc và seed, gồm Ai Hỏi, Brainrot, Ngọt, Pokémon, Lướt Reels và Wrapped. Hoàn tất 60/60 ván. Brainrot thắng 20/20, đi trước thắng 28/60 toàn lượt. Cỡ mẫu 20 ván mỗi bộ dùng để chọn hướng thử tiếp.

| Hệ | Thắng / ván | Thắng [KTC 95%] | Đi trước | Đi sau |
| --- | ---: | ---: | ---: | ---: |
| Brainrot | 384/432 | 88,89% [85,58–91,52%] | 85,65% | 92,13% |
| Chicken Gang | 344/432 | 79,63% [75,58–83,16%] | 79,17% | 80,09% |
| Hội Anh Em | 342/432 | 79,17% [75,09–82,73%] | 74,54% | 83,80% |
| Wrapped | 340/432 | 78,70% [74,60–82,30%] | 75,93% | 81,48% |
| Toang | 338/432 | 78,24% [74,11–81,87%] | 76,39% | 80,09% |
| Đấu Đồ | 302/432 | 69,91% [65,42–74,04%] | 69,44% | 70,37% |
| Genshin | 302/432 | 69,91% [65,42–74,04%] | 69,44% | 70,37% |
| Bóng Đá Việt | 282/432 | 65,28% [60,67–69,61%] | 63,43% | 67,13% |
| Hallyu | 275/432 | 63,66% [59,02–68,05%] | 62,50% | 64,81% |
| Cà Khịa | 273/432 | 63,19% [58,55–67,61%] | 57,87% | 68,52% |
| Ngọt | 263/432 | 60,88% [56,20–65,37%] | 57,41% | 64,35% |
| Project Sekai | 263/432 | 60,88% [56,20–65,37%] | 60,19% | 61,57% |
| Naruto | 241/432 | 55,79% [51,07–60,40%] | 53,70% | 57,87% |
| HoYoverse | 240/432 | 55,56% [50,84–60,17%] | 54,63% | 56,48% |
| Streamer | 239/432 | 55,32% [50,61–59,94%] | 54,17% | 56,48% |
| Lướt Reels | 225/432 | 52,08% [47,37–56,76%] | 54,63% | 49,54% |
| Triều Đình | 225/432 | 52,08% [47,37–56,76%] | 49,54% | 54,63% |
| Liên Minh | 218/432 | 50,46% [45,76–55,15%] | 48,15% | 52,78% |
| Pokémon | 212/432 | 49,07% [44,39–53,78%] | 44,44% | 53,70% |
| Mèo Meme | 201/432 | 46,53% [41,88–51,24%] | 42,13% | 50,93% |
| Chiikawa | 193/432 | 44,68% [40,06–49,39%] | 43,52% | 45,83% |
| Vocaloid | 190/432 | 43,98% [39,37–48,69%] | 43,98% | 43,98% |
| Lật Kèo | 189/432 | 43,75% [39,15–48,46%] | 38,43% | 49,07% |
| Truyện Tranh Mạng | 184/432 | 42,59% [38,02–47,30%] | 38,89% | 46,30% |
| F1 | 183/432 | 42,36% [37,79–47,07%] | 39,81% | 44,91% |
| One Piece | 175/432 | 40,51% [35,98–45,20%] | 39,81% | 41,20% |
| Minecraft & Roblox | 170/432 | 39,35% [34,86–44,03%] | 34,72% | 43,98% |
| CS | 157/432 | 36,34% [31,95–40,98%] | 33,80% | 38,89% |
| 500BRO | 152/432 | 35,19% [30,83–39,80%] | 35,19% | 35,19% |
| Murica | 151/432 | 34,95% [30,61–39,56%] | 29,17% | 40,74% |
| Túi Thần Kỳ | 132/432 | 30,56% [26,40–35,05%] | 29,17% | 31,94% |
| VTuber | 132/432 | 30,56% [26,40–35,05%] | 27,31% | 33,80% |
| AI & Công Nghệ | 122/432 | 28,24% [24,20–32,66%] | 24,54% | 31,94% |
| JoJo | 111/432 | 25,69% [21,80–30,02%] | 26,85% | 24,54% |
| Ai Hỏi | 90/432 | 20,83% [17,27–24,91%] | 21,30% | 20,37% |
| Bộ Tộc Mixi | 79/432 | 18,29% [14,93–22,21%] | 17,59% | 18,98% |
| Sinh Viên | 72/432 | 16,67% [13,45–20,47%] | 16,67% | 16,67% |

## Task 24 · Triều Đình và giới hạn đòn đánh của Khúc Gỗ

Xem lại ba ván đứng thế trận dài nhất của mốc cấp 3. Chicken Gang–Ngọt (seed `3966102849`), Chicken Gang–Triều Đình (`281312998`) và Sekai–Triều Đình (`3032898152`) đều còn chuyển pha và rút bài. Ba ván kết thúc do hết bài ở lượt 68, 69 và 66. Lượt dài nhất trong từng ván lần lượt có 21, 16 và 14 nước.

Triều Đình dùng 9 vị trí Main Deck để mở đường Synchro Mèo và giữ một bản Tạ Ơn Hoàng Thượng. Trong 180 thế bài cấp 3 đối chiếu theo cặp, bộ cũ thắng **86/180** (47,78%) và bộ sửa thắng **99/180** (55,00%). Dùng 15 đối thủ, 12 ván/cặp, seed gốc `241131` và cùng thứ tự ghế cho hai cấu hình. Kết quả sàng lọc gồm 39 ván đổi từ thua sang thắng và 26 ván đổi chiều ngược lại. [Số bản và lý do theo lá](changelog.md#task-24--triều-đình-và-khúc-gỗ-múa-ba-lê)

Trong bài kiểm riêng, seed `0` cho hai mặt ngửa đầu tiên. Trước chỉnh, đòn thứ hai của Khúc Gỗ lại tung xu và mở đòn thứ ba. Sau chỉnh, hiệu ứng chỉ tung một lần trong lượt của mỗi bản Khúc Gỗ. Đòn thứ hai vẫn thực hiện được khi lần tung đầu ra ngửa.

### Vòng tròn bot Cao Thủ · cấp 4

Đo trước từ `a6bc2ad` và đo lại sau hai thay đổi ở trên. Node `26.12.1`, luật `75cb23e5148d`, seed `240001`. Mỗi lượt hoàn tất **2.812/2.812 ván** giữa 38 bộ, 4 ván/cặp. Mỗi hệ có 148 ván, 74 ván mỗi quyền đi. Sai số Wilson lớn nhất khoảng ±8 điểm phần trăm theo hệ.

- Triều Đình tăng **21/148 → 45/148**. Brainrot vẫn thắng **145/148**. Cả hai lượt có 8/38 bộ trong khoảng 45–55%.
- Đi trước thắng **46,91%** [45,07–48,75%] ở cả hai lượt. Sau chỉnh có 11 ván hết bài, 0 hòa, 0 lỗi, 0 ván chạm giới hạn và 0 ván thắng lượt 1.

| Hệ | Trước | Thắng / ván sau | Sau [KTC 95%] | Đi trước sau chỉnh | Đi sau sau chỉnh |
| --- | ---: | ---: | ---: | ---: | ---: |
| Brainrot | 97,97% | 145/148 | 97,97% [94,21–99,31%] | 97,30% | 98,65% |
| Ai Hỏi | 76,35% | 113/148 | 76,35% [68,89–82,48%] | 75,68% | 77,03% |
| Toang | 75,00% | 111/148 | 75,00% [67,45–81,28%] | 70,27% | 79,73% |
| Hội Anh Em | 72,30% | 107/148 | 72,30% [64,59–78,87%] | 72,97% | 71,62% |
| Đấu Đồ | 71,62% | 106/148 | 71,62% [63,88–78,27%] | 68,92% | 74,32% |
| Murica | 70,95% | 106/148 | 71,62% [63,88–78,27%] | 68,92% | 74,32% |
| Chicken Gang | 68,24% | 101/148 | 68,24% [60,36–75,20%] | 63,51% | 72,97% |
| Wrapped | 68,24% | 101/148 | 68,24% [60,36–75,20%] | 64,86% | 71,62% |
| Lật Kèo | 66,89% | 99/148 | 66,89% [58,97–73,96%] | 62,16% | 71,62% |
| Streamer | 64,19% | 95/148 | 64,19% [56,20–71,46%] | 54,05% | 74,32% |
| Genshin | 60,81% | 90/148 | 60,81% [52,77–68,31%] | 55,41% | 66,22% |
| Cà Khịa | 57,43% | 84/148 | 56,76% [48,70–64,47%] | 47,30% | 66,22% |
| Liên Minh | 57,43% | 84/148 | 56,76% [48,70–64,47%] | 52,70% | 60,81% |
| Bóng Đá Việt | 55,41% | 81/148 | 54,73% [46,69–62,53%] | 51,35% | 58,11% |
| Project Sekai | 52,03% | 76/148 | 51,35% [43,37–59,27%] | 44,59% | 58,11% |
| JoJo | 50,68% | 75/148 | 50,68% [42,71–58,61%] | 48,65% | 52,70% |
| One Piece | 51,35% | 75/148 | 50,68% [42,71–58,61%] | 51,35% | 50,00% |
| Hallyu | 50,68% | 74/148 | 50,00% [42,05–57,95%] | 47,30% | 52,70% |
| Phong Ấn | 48,65% | 72/148 | 48,65% [40,73–56,63%] | 43,24% | 54,05% |
| Túi Thần Kỳ | 46,62% | 68/148 | 45,95% [38,12–53,98%] | 37,84% | 54,05% |
| Ngọt | 45,95% | 67/148 | 45,27% [37,47–53,31%] | 45,95% | 44,59% |
| Lướt Reels | 45,95% | 66/148 | 44,59% [36,82–52,64%] | 41,89% | 47,30% |
| HoYoverse | 41,89% | 61/148 | 41,22% [33,61–49,27%] | 40,54% | 41,89% |
| Minecraft & Roblox | 41,89% | 60/148 | 40,54% [32,97–48,59%] | 37,84% | 43,24% |
| Mèo Meme | 41,89% | 60/148 | 40,54% [32,97–48,59%] | 40,54% | 40,54% |
| Pokémon | 40,54% | 60/148 | 40,54% [32,97–48,59%] | 35,14% | 45,95% |
| CS | 41,22% | 59/148 | 39,86% [32,33–47,91%] | 36,49% | 43,24% |
| AI & Công Nghệ | 39,19% | 57/148 | 38,51% [31,06–46,55%] | 37,84% | 39,19% |
| Chiikawa | 38,51% | 57/148 | 38,51% [31,06–46,55%] | 40,54% | 36,49% |
| VTuber | 38,51% | 56/148 | 37,84% [30,43–45,87%] | 32,43% | 43,24% |
| Naruto | 33,11% | 49/148 | 33,11% [26,04–41,03%] | 33,78% | 32,43% |
| Sinh Viên | 33,11% | 48/148 | 32,43% [25,42–40,34%] | 28,38% | 36,49% |
| 500BRO | 31,08% | 45/148 | 30,41% [23,57–38,23%] | 36,49% | 24,32% |
| Triều Đình | 14,19% | 45/148 | 30,41% [23,57–38,23%] | 27,03% | 33,78% |
| Vocaloid | 31,08% | 45/148 | 30,41% [23,57–38,23%] | 27,03% | 33,78% |
| Truyện Tranh Mạng | 28,38% | 41/148 | 27,70% [21,13–35,41%] | 18,92% | 36,49% |
| Bộ Tộc Mixi | 27,03% | 40/148 | 27,03% [20,52–34,70%] | 18,92% | 35,14% |
| F1 | 23,65% | 33/148 | 22,30% [16,34–29,66%] | 24,32% | 20,27% |

## Task 24 · Thử thay đổi đợt ba

Thử từng cấu hình riêng với bộ mẫu đối thủ cố định ở mốc `a6bc2ad`. Cùng một cặp, seed, ghế và quyền đi trước chạy ở cả hai cấu hình. Lượt sàng lọc cấp 4 gồm 944 ván trên mười cấu hình, 0 lỗi và 0 ván chạm giới hạn. Các mẫu từ 44–48 ván mỗi cấu hình dùng để chọn hướng chỉnh. [Chỉ số và số bản đã áp](changelog.md#task-24--dung-hợp-brainrot-và-bốn-bộ-mẫu)

| Bộ | Thắng trước → sau | Đổi từ thua sang thắng / ngược lại | Kết quả |
| --- | ---: | ---: | --- |
| Brainrot | 45/48 → 42/48 | 0 / 3 | Siết nguyên liệu, đặt chi phí và giới hạn Bảy Câu Prompt, giảm ATK và lượt bốc. |
| Bộ Tộc Mixi | 15/44 → 25/44 | 10 / 0 | Bổ sung quái 4 sao, lựa chọn Xyz, tăng ATK hai quái Mixi. |
| AI & Công Nghệ | 16/44 → 22/44 | 8 / 2 | Tăng quái mở bàn 4 sao và đường Xyz chung. |
| F1 | 15/48 → 25/48 | 13 / 3 | Thêm Tuner, quái 4 sao và đường Xyz. |
| Sinh Viên | 19/48 → 23/48 | 8 / 4 | Tăng số bản trên đường Thủ Khoa và Giảng Đường. |
| Triều Đình | 9/48 → 21/48 | 13 / 1 | Xác nhận lại bộ Synchro đã áp ở đợt hai. |
| Chicken Gang | 42/48 → 42/48 | 0 / 0 | Giữ cấu hình gốc sau khi thử giới hạn ba đường tạo nguyên liệu và tăng chi phí tấn công trực tiếp. |
| Ai Hỏi | 36/48 → 36/48 | 5 / 5 | Giữ cấu hình gốc sau khi thử bộ đã tăng 37 → 53 ván thắng trên 180 thế chia cấp 3. |
| JoJo | 30/48 → 31/48 | 4 / 3 | Giữ cấu hình gốc. |
| Túi Thần Kỳ | 22/48 → 29/48 | 10 / 3 | Giữ cấu hình gốc. Bộ này đạt 45,95% trong vòng tròn cấp 4 sau đợt hai. |

Lượt nội bộ cùng cấp, seed `240011`, thử 12 ván/cặp có ít nhất một trong hai bộ ACN, Tổng Tài. Hai bộ gặp nhau và gặp Brainrot, Hội Anh Em, Phong Ấn, Triều Đình. Hoàn tất 108/108 ván, 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1.

Đưa năm cấu hình đã chọn vào vòng tròn cấp 4, cùng seed `240001` và 4 ván/cặp như đợt hai. Hoàn tất **2.812/2.812 ván**. Có 8 ván hết bài, 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1. Đi trước thắng **46,27%** [44,43–48,11%]. Số bộ ngoài ngưỡng 42–58% giảm 27 → 25, độ lệch tuyệt đối trung bình so với 50% giảm 13,90 → 13,19 điểm. Có 7/38 bộ trong khoảng 45–55%.

| Hệ đã chỉnh | Đợt hai | Đợt ba | Đi trước đợt ba | Đi sau đợt ba |
| --- | ---: | ---: | ---: | ---: |
| Brainrot | 145/148 · 97,97% | 137/148 · 92,57% | 95,95% | 89,19% |
| Bộ Tộc Mixi | 40/148 · 27,03% | 78/148 · 52,70% | 43,24% | 62,16% |
| AI & Công Nghệ | 57/148 · 38,51% | 64/148 · 43,24% | 39,19% | 47,30% |
| F1 | 33/148 · 22,30% | 58/148 · 39,19% | 33,78% | 44,59% |
| Sinh Viên | 48/148 · 32,43% | 60/148 · 40,54% | 32,43% | 48,65% |

Trong 148 ván Brainrot, Brainrot Hợp Thể được chơi ở 86 ván, Cá Mập ở 66 ván và Khỉ Chuối ở 44 ván. Kiểm tra sau đó ưu tiên dư địa gọi lại cả ba quái giữa các lượt.

Lượt mở rộng cùng seed ở cấp 4 với 8 ván/cặp hoàn tất **5.624/5.624 ván**, 296 ván mỗi bộ. Đi trước thắng **46,73%** [45,43–48,03%]. Có 14 ván hết bài, 0 lỗi, 0 ván chạm giới hạn và 0 ván thắng lượt 1. Brainrot thắng 273/296 (92,23%) và 8/38 bộ ở khoảng 45–55%. Triều Đình (24,66%), Truyện Tranh Mạng (22,97%) và 500BRO (27,36%) nằm ở cuối bảng.

## Task 24 · Lượt chỉnh tiếp Triều Đình và bộ nội bộ ACN

- Triều Đình sàng lọc cùng 48 thế bài cấp 4 sau đợt ba. Thêm ba quái Mèo và hai quái 4 sao ở Main Deck, cùng hai quái Xyz. Tỉ lệ thắng tăng **4/48 → 14/48**, gồm mười ván đổi từ thua sang thắng.
- ACN thắng 14/60 (23,33%) và Tổng Tài thắng 26/60 (43,33%) trong lượt nội bộ 108 ván. Trên tám đối thủ cấp 4 khác, tăng số quái 4 sao và dồn đường Nghi lễ của ACN cho kết quả **13/32 → 22/32**, gồm chín ván đổi từ thua sang thắng. [Chỉnh số bản trong hai bộ](changelog.md#task-24--lượt-chỉnh-tiếp-triều-đình-và-bộ-nội-bộ-acn)
- Thử thêm một phương án Brainrot sau đợt ba, giới hạn số bản ba Fusion trong bộ mẫu và giảm chỉ số, tung xu của các Fusion. Kết quả **46/48 → 44/48**. Mức giảm này vẫn để Brainrot trên 90% trong nhóm đối thủ thử.

## Task 24 · Lượt chỉnh nhịp triển khai

Hai lượt cấp 4 chọn cấu hình trên cùng thế chia. Lượt `242501` thử 14 cấu hình từ mốc `a6bc2ad` trên 12 đối thủ. Lượt `243731` thử sáu cấu hình trên dữ liệu `0c2893c` với 10 đối thủ. Cả hai lượt đều dùng 4 ván cho mỗi cặp và cân quyền đi trước. [Chỉ số, điều kiện và số bản theo từng lá](changelog.md#task-24--nhịp-triển-khai-và-số-bản-của-các-bộ-còn-lệch)

| Cấu hình đã chọn | Thắng trước → sau | Ván đổi sang thắng / ngược lại |
| --- | ---: | ---: |
| Brainrot | 35/40 → 22/40 | 0 / 13 |
| Ai Hỏi | 36/48 → 32/48 | 1 / 5 |
| Hội Anh Em | 30/44 → 28/44 | 1 / 3 |
| Đấu Đồ | 30/48 → 28/48 | 0 / 2 |
| Murica | 31/48 → 28/48 | 0 / 3 |
| Lật Kèo | 31/44 → 29/44 | 4 / 6 |
| 500BRO | 12/48 → 23/48 | 11 / 0 |
| Chiikawa | 17/48 → 23/48 | 8 / 2 |
| CS | 14/40 → 21/40 | 7 / 0 |
| HoYoverse | 15/40 → 18/40 | 3 / 0 |
| Minecraft & Roblox | 11/40 → 22/40 | 12 / 1 |
| Naruto | 15/48 → 22/48 | 10 / 3 |
| Truyện Tranh Mạng | 15/48 → 21/48 | 9 / 3 |
| Vocaloid | 9/48 → 26/48 | 18 / 1 |
| VTuber | 15/48 → 27/48 | 12 / 0 |

Giữ cấu hình của Toang (33/48 → 33/48), Wrapped (36/48 → 35/48) và Streamer (25/48 → 24/48) sau lượt thử này. Các thử nghiệm tăng số quái của Pokémon (14/40 → 16/40) và Mèo Meme (9/40 → 11/40) cần thêm đối chứng ngoài nhóm đã dùng để chọn lá.

### Danh sách hạn chế đề xuất thử

| Lá | Số bản đề xuất | Căn cứ |
| --- | ---: | --- |
| Brainrot Hợp Thể | 1 | Có mặt trong 86/148 ván của Brainrot sau đợt ba. Lượt chỉnh sau đó thay cả điều kiện, ATK và số bản. Nên đo riêng 1 và 2 bản với cùng điều kiện Dung hợp để định lượng tác động ở bộ người chơi tự xây. |
| Đông Như Kiến | 1 | Có mặt trong 126/148 ván Hội Anh Em ở lượt đầu cấp 4 dù bộ mẫu đã dùng một bản. So sánh 1 với 3 bản để đo sức mạnh của lần gọi thêm. |

Vòng tròn cấp 4 trên `0632936`, seed `240001` và 4 ván/cặp, hoàn tất **2.812/2.812 ván**. Đi trước thắng **44,59%** [42,77–46,44%]. Có 6 ván hết bài, 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1. Độ lệch tuyệt đối trung bình giảm 13,19 → 9,32 điểm. Số hệ trong khoảng 45–55% tăng 7 → 11. Số hệ ngoài 42–58% giảm 25 → 21, cặp lệch quá 65/35 giảm 515 → 470.

| Hệ | Đợt ba | Nhịp triển khai | Đi trước sau chỉnh | Đi sau sau chỉnh |
| --- | ---: | ---: | ---: | ---: |
| Brainrot | 137/148 · 92,57% | 83/148 · 56,08% | 51,35% | 60,81% |
| Ai Hỏi | 113/148 · 76,35% | 86/148 · 58,11% | 55,41% | 60,81% |
| Minecraft & Roblox | 54/148 · 36,49% | 80/148 · 54,05% | 51,35% | 56,76% |
| Vocaloid | 42/148 · 28,38% | 78/148 · 52,70% | 48,65% | 56,76% |
| VTuber | 53/148 · 35,81% | 73/148 · 49,32% | 43,24% | 55,41% |
| Naruto | 46/148 · 31,08% | 69/148 · 46,62% | 45,95% | 47,30% |
| Triều Đình | 37/148 · 25,00% | 55/148 · 37,16% | 29,73% | 44,59% |
| Toang | 113/148 · 76,35% | 115/148 · 77,70% | 71,62% | 83,78% |
| Đấu Đồ | 108/148 · 72,97% | 107/148 · 72,30% | 70,27% | 74,32% |
| Chicken Gang | 101/148 · 68,24% | 103/148 · 69,59% | 62,16% | 77,03% |

Lượt mở rộng trên cùng hai mốc `0c2893c` và `0632936` dùng 8 ván/cặp, hoàn tất **5.624/5.624 ván** ở mỗi mốc. Ở `0632936`, đi trước thắng **45,55%** [44,26–46,86%], 12 ván hết bài, 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1. Mỗi hàng có 296 ván, chia đều hai vị trí, với khoảng Wilson 95% chung rộng nhất khoảng ±5,7 điểm. Có 10/38 hệ nằm trong khoảng 45–55% và 18/38 hệ còn ngoài 42–58%. Độ lệch tuyệt đối trung bình giảm 12,89 → 9,14 điểm.

| Hệ | `0c2893c` | `0632936` [KTC 95%] | Đi trước | Đi sau |
| --- | ---: | ---: | ---: | ---: |
| Toang | 76,35% | 76,69% [71,55–81,15%] | 74,32% | 79,05% |
| Đấu Đồ | 74,32% | 71,96% [66,59–76,77%] | 67,57% | 76,35% |
| Chicken Gang | 70,95% | 71,62% [66,23–76,46%] | 64,86% | 78,38% |
| Wrapped | 67,57% | 68,24% [62,74–73,28%] | 64,86% | 71,62% |
| Hội Anh Em | 69,93% | 63,18% [57,54–68,47%] | 60,81% | 65,54% |
| Murica | 67,57% | 61,49% [55,83–66,85%] | 55,41% | 67,57% |
| Lật Kèo | 68,24% | 59,80% [54,12–65,22%] | 53,38% | 66,22% |
| Streamer | 61,15% | 59,80% [54,12–65,22%] | 53,38% | 66,22% |
| Ai Hỏi | 71,62% | 58,45% [52,76–63,92%] | 54,73% | 62,16% |
| Minecraft & Roblox | 37,84% | 58,11% [52,42–63,59%] | 54,05% | 62,16% |
| Bóng Đá Việt | 55,74% | 56,42% [50,72–61,95%] | 52,03% | 60,81% |
| Genshin | 60,14% | 56,42% [50,72–61,95%] | 56,76% | 56,08% |
| Vocaloid | 29,39% | 55,41% [49,71–60,96%] | 50,00% | 60,81% |
| Brainrot | 92,23% | 54,73% [49,03–60,30%] | 54,73% | 54,73% |
| VTuber | 39,53% | 51,01% [45,34–56,66%] | 43,92% | 58,11% |
| JoJo | 53,38% | 50,34% [44,67–55,99%] | 45,27% | 55,41% |
| Bộ Tộc Mixi | 52,36% | 49,32% [43,67–54,99%] | 42,57% | 56,08% |
| Cà Khịa | 51,01% | 48,99% [43,34–54,66%] | 38,51% | 59,46% |
| CS | 42,91% | 48,31% [42,68–53,99%] | 43,24% | 53,38% |
| Liên Minh | 51,35% | 47,30% [41,68–52,98%] | 44,59% | 50,00% |
| Naruto | 33,78% | 46,62% [41,02–52,31%] | 45,95% | 47,30% |
| HoYoverse | 42,57% | 45,95% [40,36–51,64%] | 42,57% | 49,32% |
| Phong Ấn | 47,64% | 45,61% [40,03–51,30%] | 35,81% | 55,41% |
| Project Sekai | 51,01% | 44,93% [39,37–50,63%] | 41,89% | 47,97% |
| Hallyu | 47,64% | 44,26% [38,71–49,95%] | 41,89% | 46,62% |
| Chiikawa | 37,50% | 43,92% [38,38–49,61%] | 37,16% | 50,68% |
| One Piece | 46,96% | 43,58% [38,05–49,28%] | 42,57% | 44,59% |
| 500BRO | 27,36% | 42,91% [37,39–48,60%] | 34,46% | 51,35% |
| Ngọt | 43,58% | 42,23% [36,74–47,92%] | 39,86% | 44,59% |
| Lướt Reels | 42,91% | 42,23% [36,74–47,92%] | 39,19% | 45,27% |
| Túi Thần Kỳ | 43,24% | 39,19% [33,80–44,85%] | 29,05% | 49,32% |
| Sinh Viên | 40,54% | 37,84% [32,50–43,49%] | 33,11% | 42,57% |
| Triều Đình | 24,66% | 37,84% [32,50–43,49%] | 32,43% | 43,24% |
| AI & Công Nghệ | 42,23% | 37,50% [32,18–43,14%] | 35,14% | 39,86% |
| Pokémon | 35,14% | 35,47% [30,24–41,08%] | 30,41% | 40,54% |
| F1 | 40,20% | 35,14% [29,92–40,73%] | 34,46% | 35,81% |
| Mèo Meme | 36,49% | 33,78% [28,63–39,35%] | 34,46% | 33,11% |
| Truyện Tranh Mạng | 22,97% | 33,45% [28,31–39,00%] | 25,68% | 41,22% |

Giải nội bộ cùng commit dùng seed `240011` và tám ván cho mỗi cặp có ACN hoặc Tổng Tài, hoàn tất **616/616 ván**. Có 312 ván mỗi hệ. ACN thắng **56,41%** [50,86–61,80%], đi trước 48,08% và đi sau 64,74%. Tổng Tài thắng **36,22%** [31,08–41,69%], đi trước 32,69% và đi sau 39,74%. Lượt đo có 0 lỗi và 0 ván thắng lượt 1.

## Task 24 · Vòng chỉnh sau mốc 0632936

Bộ nội bộ Tổng Tài thêm quái 4 sao và giảm quái cần vật tế trong tay đầu. Trên 40 thế chia đối chứng cấp 4 với 10 đối thủ, seed gốc `246001`, tỉ lệ thắng tăng **14/40 → 20/40**. Có tám ván đổi từ thua sang thắng và hai ván đổi theo chiều ngược lại. [Thay đổi số bản](changelog.md#task-24--bộ-mẫu-nội-bộ-tổng-tài)

Lượt thử với 12 đối thủ ở cấp 4, seed gốc `245011`, hoàn tất 480/480 ván. Mỗi cấu hình dùng 48 thế chia đối chứng trước và sau. [Chi tiết Toang và Chicken Gang](changelog.md#task-24--toang-và-chicken-gang)

| Hệ | Thắng trước → sau | Ván đổi sang thắng / ngược lại | Cấu hình |
| --- | ---: | ---: | --- |
| Toang | 41/48 → 32/48 | 2 / 11 | Đổi bảy vị trí ở Main Deck, giảm bản sao Synchro và giảm Lễ cúng deadline còn một bản. |
| Chicken Gang | 31/48 → 20/48 | 1 / 12 | Jett cần thêm quái CKG trên sân, Sangtraan Đại Ca cần ba nguyên liệu. |
| Wrapped | 27/48 → 26/48 | 2 / 3 | Thử tăng nguyên liệu Grit Collective và giảm số bản Cosmic Stereo Club. Giữ cấu hình hiện hành. |
| Triều Đình | 10/48 → 10/48 | 2 / 2 | Thử tăng ATK hai quái và hồi LP của Tạ Ơn. Giữ cấu hình hiện hành. |
| Genshin | 28/48 → 28/48 | 0 / 0 | Thử một lần/lượt cho Musou No Hitotachi. Giữ cấu hình hiện hành. |

Vòng tròn của đợt này ở cấp 4, seed `240001` và 4 ván/cặp, hoàn tất **2.812/2.812 ván**. Có 9 ván hết bài, 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1. Đi trước thắng **45,13%** [43,30–46,97%]. So với lượt đo 4 ván/cặp trước đó, Toang **77,70% → 67,57%** (đi trước 70,27%, đi sau 64,86%) và Chicken Gang **69,59% → 45,95%** (40,54%, 51,35%). Số hệ trong khoảng 45–55% tăng **11 → 14** và độ lệch tuyệt đối trung bình giảm **9,32 → 8,57 điểm**. Đấu Đồ (73,65%), Wrapped (67,57%) và Hội Anh Em (66,89%) vẫn vượt 58%.

Đo lại `2e1f96d` với 8 ván/cặp hoàn tất **5.624/5.624 ván**. Đi trước thắng **45,91%** [44,61–47,22%]. Có 20 ván hết bài, 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1. Số hệ trong 45–55% tăng **10 → 12**, số hệ ngoài 42–58% giảm **18 → 16** và độ lệch tuyệt đối trung bình giảm **9,14 → 8,37 điểm** so với `0632936`. Toang thắng **211/296 (71,28%)**, đi trước 72,30% và đi sau 70,27%. Chicken Gang thắng **143/296 (48,31%)**, đi trước 45,27% và đi sau 51,35%.

Lượt nội bộ tại `2e1f96d` dùng lại seed `240011` và 8 ván cho mỗi cặp có ACN hoặc Tổng Tài. Hoàn tất **616/616 ván**, 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1. ACN thắng **180/312 (57,69%)** [52,15–63,05%], đi trước 50,00% và đi sau 65,38%. Tổng Tài thắng **190/312 (60,90%)** [55,38–66,15%], đi trước 55,13% và đi sau 66,67%.

## Task 24 · Lượt chỉnh quái mở sân

Hai lượt đối chứng cấp 4 trên cấu hình `0632936` đã hoàn tất **576/576** ván với seed `245731` và **664/664** ván với seed `246551`. Mỗi cấu hình gặp 11 hoặc 12 đối thủ với bốn thế chia cân quyền đi trước. [Chỉ số và số bản theo từng lá](changelog.md#task-24--quái-mở-sân-và-tỷ-lệ-bài-hỗ-trợ)

| Hệ | Thắng trước → sau | Ván đổi sang thắng / ngược lại |
| --- | ---: | ---: |
| Túi Thần Kỳ | 21/48 → 31/48 | 13 / 3 |
| F1 | 17/48 → 19/48 | 5 / 3 |
| AI & Công Nghệ | 18/48 → 21/48 | 7 / 4 |
| Mèo Meme | 10/48 → 20/48 | 10 / 0 |
| Ngọt | 21/48 → 25/48 | 6 / 2 |
| Lướt Reels | 16/48 → 22/48 | 6 / 0 |
| Sinh Viên | 11/44 → 15/44 | 6 / 2 |
| 500BRO | 20/48 → 23/48 | 5 / 2 |
| Chiikawa | 14/48 → 19/48 | 6 / 1 |
| Hội Anh Em | 24/48 → 18/48 | 2 / 8 |

Lượt giảm bản Kho Biểu Cảm, thu 500 LP khi lấy lại bài và giảm chỉ số Cậu Có Áp Lực đưa Đấu Đồ từ **31/48 → 35/48**. Giữ cấu hình cũ. Các phương án đổi số quái của Pokémon (**17/48 → 17/48**) và giảm nhịp gọi quái Murica (**21/48 → 20/48**) cũng giữ nguyên để thử riêng tác động ở lượt sau.

Vòng tròn cấp 4 trên bộ mẫu và luật chơi ở `f9572ab` hoàn tất **2.812/2.812 ván** với seed `240001` và 4 ván/cặp. Bản mô phỏng khởi chạy trước khi khôi phục dấu cho chữ hiển thị của năm lá. Đã đối chiếu bản sau sửa, với cùng định nghĩa cơ chế và danh sách bài. Đi trước thắng **45,45%** [43,62–47,29%]. Có 6 ván hết bài, 0 lỗi, 0 vượt giới hạn và 0 ván thắng lượt 1. So với vòng 4 ván/cặp trước đó, số hệ trong 45–55% tăng **14 → 21**, số hệ ngoài 42–58% giảm **21 → 13** và độ lệch tuyệt đối trung bình giảm **8,57 → 6,61 điểm**.

| Hệ | Trước → sau | Đi trước sau chỉnh | Đi sau sau chỉnh |
| --- | ---: | ---: | ---: |
| Túi Thần Kỳ | 37,84% → 54,05% | 48,65% | 59,46% |
| F1 | 35,14% → 49,32% | 48,65% | 50,00% |
| AI & Công Nghệ | 37,84% → 39,19% | 37,84% | 40,54% |
| Mèo Meme | 39,19% → 41,22% | 43,24% | 39,19% |
| Ngọt | 41,89% → 52,70% | 51,35% | 54,05% |
| Lướt Reels | 40,54% → 52,03% | 44,59% | 59,46% |
| Sinh Viên | 39,19% → 53,38% | 47,30% | 59,46% |
| 500BRO | 41,22% → 45,27% | 40,54% | 50,00% |
| Chiikawa | 41,89% → 50,00% | 45,95% | 54,05% |
| Hội Anh Em | 66,89% → 54,73% | 51,35% | 58,11% |

Đấu Đồ (71,62%), Murica (65,54%), Wrapped (64,86%), Toang (63,51%) và Lật Kèo (60,81%) vẫn trên 58%. Nhóm thấp nhất là Truyện Tranh Mạng (31,08%), Pokémon (36,49%), Triều Đình (37,84%) và AI & Công Nghệ (39,19%).

## Task 24 · Đối trọng cho vòng sau

Các lượt sàng lọc sau `2e1f96d` chọn cấu hình bằng bot cấp 4 trên 11–14 đối thủ. Mỗi cặp dùng cùng bốn thế chia trước và sau, cân quyền đi trước. Ba lượt công khai dùng seed `240001`, có **1.104**, **672** và **656** ván tính cả trước và sau. Lượt nội bộ dùng seed `240011`, có **208** ván. Tất cả các lượt này đã hoàn tất. [Danh sách thay đổi từng lá](changelog.md#task-24--chi-phí-triển-khai-và-đối-trọng-đầu-ván)

| Hệ | Thắng trước → sau | Ván đổi sang thắng / ngược lại |
| --- | ---: | ---: |
| Đấu Đồ | 32/48 → 24/48 | 2 / 10 |
| Toang | 34/56 → 26/56 | 2 / 10 |
| Triều Đình | 20/52 → 24/52 | 10 / 6 |
| Pokémon | 24/52 → 32/52 | 13 / 5 |
| Minecraft & Roblox | 23/48 → 20/48 | 3 / 6 |
| Hallyu | 21/56 → 25/56 | 7 / 3 |
| Truyện Tranh Mạng | 14/48 → 24/48 | 10 / 0 |
| Streamer | 29/48 → 28/48 | 1 / 2 |
| Murica | 30/48 → 28/48 | 2 / 4 |
| Tổng Tài nội bộ | 24/52 → 20/52 | 2 / 6 |

Murica chạy thêm **96/96 ván** trên cùng đối thủ để xác thực cấu hình đủ ba lá. Giới hạn Đơn Vị Tự Do về một mục tiêu cho cùng số ván thắng như lượt chỉ chỉnh Bữa Sáng và tiền tip. Các cấu hình thử giảm Wrapped và Lật Kèo chuyển ít ván theo hướng mong muốn. F1 ở 49,32% trong vòng tròn `f9572ab`. ACN thử giảm hai vị trí Main Deck và một vị trí Extra Deck, từ **28/52 → 21/52**.

Vòng tròn cấp 4 của `3a69c10` hoàn tất **2.812/2.812 ván**. Đi trước thắng **46,69%** [44,85–48,54%]. Có 8 ván hết bài, 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1. Số hệ trong 45–55% tăng **21 → 25** và độ lệch tuyệt đối trung bình giảm **6,61 → 4,52 điểm** trên cùng bốn thế chia mỗi cặp.

| Hệ | Trước → sau | Đi trước sau chỉnh | Đi sau sau chỉnh |
| --- | ---: | ---: | ---: |
| Đấu Đồ | 71,62% → 54,73% | 50,00% | 59,46% |
| Toang | 63,51% → 50,00% | 54,05% | 45,95% |
| Triều Đình | 37,84% → 48,65% | 50,00% | 47,30% |
| Pokémon | 36,49% → 54,05% | 52,70% | 55,41% |
| Minecraft & Roblox | 52,70% → 50,68% | 54,05% | 47,30% |
| Hallyu | 45,27% → 51,35% | 55,41% | 47,30% |
| Truyện Tranh Mạng | 31,08% → 45,27% | 33,78% | 56,76% |
| Streamer | 56,76% → 56,76% | 48,65% | 64,86% |
| Murica | 65,54% → 64,19% | 63,51% | 64,86% |

Murica (64,19%), Wrapped (63,51%) và Lật Kèo (60,81%) ở đầu bảng. AI & Công Nghệ (39,86%), Naruto (41,22%), Chicken Gang và One Piece (cùng 41,89%) còn dưới 42%. Mèo Meme vào khoảng mục tiêu ở 47,97% sau khi dùng chung các thay đổi của Triều Đình.

Giải nội bộ của `3a69c10` hoàn tất **616/616 ván**, seed `240011` và tám ván cho mỗi cặp có ACN hoặc Tổng Tài. Có 1 ván hết bài, 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1. ACN thắng **171/312 (54,81%)** [49,26–60,24%], đi trước 45,51% và đi sau 64,10%. Tổng Tài thắng **151/312 (48,40%)** [42,91–53,93%], đi trước 46,15% và đi sau 50,64%.

## Task 24 · Lượt chỉnh cặp Xyz và quái chủ lực

Hai lượt cấp 4 đối chứng trên cấu hình `f9572ab` dùng các thế chia từ seed `240001`. Hoàn tất **664/664** và **560/560** ván tính cả trước và sau. Mỗi cấu hình gặp 11 hoặc 12 đối thủ. [Chỉ số, điều kiện và số bản](changelog.md#task-24--mật-độ-quái-chủ-lực-và-xyz-wrapped)

| Hệ | Thắng trước → sau | Ván đổi sang thắng / ngược lại |
| --- | ---: | ---: |
| Wrapped | 28/44 → 19/44 | 2 / 11 |
| Lật Kèo | 27/44 → 21/44 | 5 / 11 |
| One Piece | 21/48 → 28/48 | 8 / 1 |
| Phong Ấn | 21/48 → 27/48 | 7 / 1 |
| AI & Công Nghệ | 20/48 → 23/48 | 5 / 2 |
| Naruto | 18/48 → 25/48 | 9 / 2 |
| Liên Minh | 20/48 → 25/48 | 6 / 1 |
| Chicken Gang | 19/44 → 21/44 | 2 / 0 |

Lượt thử Mèo Meme có kết quả **21/48 → 31/48** khi ghép các thay đổi Triều Đình cùng bốn vị trí Main Deck và tăng thêm hai chỉ số quái Mèo. Phương án nhẹ hơn trên nhóm đối thủ khác cho kết quả **19/48 → 19/48**. Cả hai phương án đều tính từ trước khi áp dụng các thay đổi Triều Đình cho Mèo Thỉnh Kinh và Hoàng Thượng.

Vòng tròn cấp 4 của `c1d372d` hoàn tất **2.812/2.812 ván**, seed `240001` và 4 ván/cặp. Đi trước thắng **46,19%** [44,36–48,04%]. Có 7 ván hết bài, 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1. Số hệ trong khoảng 45–55% tăng **25 → 29** và độ lệch tuyệt đối trung bình giảm **4,52 → 3,31 điểm**.

| Hệ | Trước → sau | Đi trước sau chỉnh | Đi sau sau chỉnh |
| --- | ---: | ---: | ---: |
| Wrapped | 63,51% → 50,00% | 45,95% | 54,05% |
| Lật Kèo | 60,81% → 47,30% | 43,24% | 51,35% |
| One Piece | 41,89% → 49,32% | 47,30% | 51,35% |
| Phong Ấn | 42,57% → 55,41% | 51,35% | 59,46% |
| AI & Công Nghệ | 39,86% → 46,62% | 44,59% | 48,65% |
| Naruto | 41,22% → 46,62% | 48,65% | 44,59% |
| Liên Minh | 42,57% → 52,03% | 45,95% | 58,11% |
| Chicken Gang | 41,89% → 46,62% | 45,95% | 47,30% |

Murica (63,51%), Genshin (58,78%) và Streamer (57,43%) ở đầu bảng. HoYoverse (43,24%), JoJo, Project Sekai và Truyện Tranh Mạng (cùng 43,92%) nằm cuối bảng.

### Đối chứng số bản của hai lá được đề xuất hạn chế

Ở cấp 4 trên `3a69c10`, mỗi cấu hình dùng bốn thế chia với 13 đối thủ, seed `240001`. Hai lần chạy trước và sau hoàn tất **208/208 ván**. Giữ cùng Main Deck và chỉ thêm hai bản của lá cần thử vào Extra Deck.

| Lá | Thắng với 1 bản | Thắng với 3 bản | Số ván đổi kết quả |
| --- | ---: | ---: | ---: |
| Brainrot Hợp Thể | 28/52 | 28/52 | 0 |
| Đông Như Kiến | 25/52 | 28/52 | 3 sang thắng, 0 theo chiều ngược lại |

Ưu tiên thử hạn chế **Đông Như Kiến còn một bản mỗi bộ**. Ba ván đổi kết quả đều có lợi cho bản ba lá. Với Brainrot Hợp Thể, giữ việc theo dõi số bản qua các lượt chỉnh Dung hợp. Cùng 52 thế chia cho kết quả giống nhau ở cả hai số bản.

## Task 24 · Điều chỉnh các hệ còn ngoài khoảng

Bốn lượt đối chứng cấp 4 dùng cấu hình `3a69c10` hoặc `c1d372d`. Mỗi dòng dùng bốn thế chia với 12 hoặc 13 đối thủ từ seed `240001`. [Chi tiết từng lá](changelog.md#task-24--chỉ-số-đầu-ván-và-thời-hạn-khống-chế)

| Hệ | Thắng trước → sau | Ván đổi sang thắng / ngược lại |
| --- | ---: | ---: |
| HoYoverse | 16/48 → 23/48 | 7 / 0 |
| JoJo | 27/52 → 30/52 | 3 / 0 |
| Streamer | 28/52 → 25/52 | 3 / 6 |
| Genshin | 28/52 → 24/52 | 2 / 6 |
| Project Sekai | 20/52 → 21/52 | 1 / 0 |
| Truyện Tranh Mạng | 23/52 → 25/52 | 2 / 0 |
| Murica | 34/52 → 31/52 | 3 / 6 |

Lượt đầu Murica thử trả 500 LP cho Kilometer, giảm ATK hồi vào sân của Đừng Gọi Xe Cứu Thương và đổi ba vị trí Main Deck. Kết quả **33/52 → 33/52**. Lượt sau chuyển sang giảm chỉ số trên sân và thu hẹp lượt khống chế của Yeehaw. Test Genshin xác nhận Boo Tao chỉ nhận một phần thưởng khi quái và Token bị phá cùng lượt. Test Murica xác nhận Kilometer chỉ có mục tiêu trên sân của chủ lá.

Mỗi bản `c1d372d` và `a194c56` hoàn tất **5.624/5.624 ván** cấp 4, seed `240001` và 8 ván/cặp. Số hệ trong 45–55% tăng **29 → 30**, độ lệch tuyệt đối trung bình từ 50% giảm **3,45 → 3,13 điểm**, và tỉ lệ thắng đi trước tăng **46,50% → 46,78%**. Ở `a194c56`, KTC Wilson 95% cho đi trước là **[45,48–48,09%]**. Số ván hết bài giảm **15 → 13**. Cả hai lượt có 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1. Mỗi hệ chơi 296 ván, với bán kính Wilson lớn nhất **±5,66 điểm**.

| Hệ | `c1d372d` | `a194c56` | Đi trước ở `a194c56` | Đi sau ở `a194c56` |
| --- | ---: | ---: | ---: | ---: |
| Murica | 59,12% | 56,76% | 54,73% | 58,78% |
| Genshin | 57,43% | 55,41% | 58,78% | 52,03% |
| Streamer | 53,72% | 50,34% | 45,27% | 55,41% |
| HoYoverse | 43,92% | 51,01% | 50,00% | 52,03% |
| JoJo | 46,62% | 54,73% | 50,68% | 58,78% |
| Project Sekai | 40,20% | 38,51% | 33,78% | 43,24% |
| Truyện Tranh Mạng | 42,23% | 43,92% | 33,11% | 54,73% |

Lượt riêng của `c1d372d` hoàn tất **2.464/2.464 ván** cấp 4, seed `240011`, 32 ván cho mỗi cặp có bộ ẩn. Có 3 ván hết bài, 0 lỗi, 0 ván vượt giới hạn và 0 ván thắng lượt 1. ACN thắng **686/1.248 (54,97%)** [52,20–57,71%], đi trước 47,60% và đi sau 62,34%. Tổng Tài thắng **589/1.248 (47,20%)** [44,44–49,97%], đi trước 42,15% và đi sau 52,24%.

## Task 24 · Chặn vòng lặp Toang và đo lại các bộ đầu, cuối bảng

Ở cặp Liên Minh–Toang, seed ván `3713498305`, Tôi ổn :) tự hồi sinh khi bị Katarina Mains phá trong lượt 5 rồi tiếp tục tấn công và mất 100 LP mỗi lần. Trước khi chỉnh, ván có **323 thao tác**, tối đa **245** trong một lượt. Dùng cùng hai danh sách bài, cùng bot cấp 4, cùng seed và chỉ thay định nghĩa Tôi ổn :), ván có **110 thao tác**, tối đa **17** trong một lượt. Cả hai ván kết thúc bằng LP. Bản sửa loại mọi bản cùng tên khỏi mục tiêu và áp một lần mỗi lượt cho cả tên lá. Test hồi quy kiểm danh sách mục tiêu và lần kích hoạt thứ hai khi hai bản bị phá trong cùng lượt.

Ở `a194c56`, Mèo Meme (41,55%), Project Sekai (38,51%), Truyện Tranh Mạng (43,92%), Ai Hỏi (56,42%), Phong Ấn (55,74%) và Murica (56,76%) nằm ngoài đích. Hai lượt sàng lọc cấp 4 sau dùng cùng thế chia trước và sau, seed `240001`. [Chi tiết điều chỉnh](changelog.md#task-24--hồi-sinh-toang-và-quái-mở-sân)

| Hệ | Thắng trước → sau | Ván đổi sang thắng / ngược lại |
| --- | ---: | ---: |
| Mèo Meme | 46/96 → 53/96 | 13 / 6 |
| Project Sekai | 45/96 → 54/96 | 13 / 4 |
| Ai Hỏi | 55/96 → 50/96 | 7 / 12 |
| Murica | 34/52 → 27/52 | 5 / 12 |
| Phong Ấn | 34/52 → 28/52 | 0 / 6 |

Nhóm 96 ván dùng tám thế chia trên 12 đối thủ. Nhóm 52 ván dùng bốn thế chia trên 13 đối thủ. Hai mức Murica dùng cùng đối thủ và chung mốc trước chỉnh, từ **34/52** xuống **31/52** ở `a194c56` rồi **27/52** với thay đổi mới. Project Sekai thử cả mức tăng Tenma Saki đã có từ `a194c56` cùng thay đổi Rui, Toya và hai vị trí Main Deck. Giải 40 bộ có thể tái dùng hai nhóm thế chia bằng `--include-hidden --seed 240001 --hidden-seed 240011`, với seed riêng áp dụng cho mọi cặp có ACN hoặc Tổng Tài.

Ở `587fccc`, vòng tròn công khai hoàn tất **5.624/5.624 ván** cấp 4, seed `240001` và 8 ván/cặp. Số hệ đạt 45–55% tăng **30 → 33** và độ lệch tuyệt đối trung bình giảm **3,13 → 2,76 điểm**. Đi trước thắng **46,66%** [45,36–47,96%]. Có 12 ván hết bài, 0 lỗi, 0 ván chạm giới hạn, 0 ván thắng lượt 1 và 0 ván có ít nhất 100 thao tác trong một lượt. Bản trước đó có ván lên tới 245 thao tác trong một lượt do vòng lặp Toang.

| Hệ | `a194c56` | `587fccc` | Đi trước ở `587fccc` | Đi sau ở `587fccc` |
| --- | ---: | ---: | ---: | ---: |
| Ai Hỏi | 56,42% | 51,35% | 47,97% | 54,73% |
| Mèo Meme | 41,55% | 58,45% | 58,11% | 58,78% |
| Murica | 56,76% | 50,68% | 45,95% | 55,41% |
| Phong Ấn | 55,74% | 51,35% | 44,59% | 58,11% |
| Project Sekai | 38,51% | 51,69% | 48,65% | 54,73% |
| Toang | 49,66% | 44,26% | 42,57% | 45,95% |
| Truyện Tranh Mạng | 43,92% | 42,91% | 33,11% | 52,70% |
| Wrapped | 45,27% | 44,26% | 40,54% | 47,97% |
| Sinh Viên | 46,62% | 44,59% | 41,89% | 47,30% |

Lượt nội bộ của `587fccc` hoàn tất **2.464/2.464** ván, seed `240011`, 32 ván cho mỗi cặp có bộ ẩn. Có 3 ván hết bài và 0 lỗi, ván chạm giới hạn hoặc thắng lượt 1. ACN thắng **680/1.248 (54,49%)** [51,71–57,23%], đi trước 46,15% và đi sau 62,82%. Tổng Tài thắng **577/1.248 (46,23%)** [43,48–49,01%], đi trước 41,35% và đi sau 51,12%.

## Task 24 · Không Ai Hỏi và năm ô quái chính

Trước khi chỉnh, ba bản Không Ai Hỏi ở ba cột giữa khóa cả năm ô quái chính của đối thủ. Test tái hiện bản thứ ba vào sân qua triệu hồi Link hợp lệ. Hiệu ứng giờ chỉ có tác dụng khi lá ở Vùng Quái Phụ. Hai test xác nhận đối thủ có thể triệu hồi thường khi cả ba bản nằm ở Vùng Quái Chính và vẫn mất đúng hai ô nếu một bản ở Vùng Quái Phụ.

Ván Đấu Đồ–Phong Ấn với seed `2394459490` có 21 lượt liên tiếp của Đấu Đồ thiếu thao tác làm đổi thế trận. Bản `a194c56` khi chạy lại vẫn liệt kê triệu hồi thường, đặt và kích hoạt Phép hợp lệ trong pha chính ở lượt 19, 35 và 53. Bot chuyển pha với 500 LP và ván kết thúc khi Đấu Đồ hết bài ở lượt 55.

Đối chứng cấp 4 trên `a194c56` dùng tám thế chia cùng seed `240001` trên 14 đối thủ mỗi hệ, **672/672 ván** tính cả trước và sau. Truyện Tranh Mạng tăng **44/112 → 55/112**, với 13 ván đổi sang thắng và 2 ván đổi sang thua. Số ván thắng khi đi trước tăng **14/56 → 22/56**. Chọn cấu hình Truyện Tranh Mạng. Genshin và Minecraft & Roblox cùng **57/112 → 52/112** với cách đổi một vị trí Main Deck, giữ cấu hình `587fccc` vì cả hai đang trong khoảng 45–55%. [Thay đổi từng lá](changelog.md#task-24--giới-hạn-khóa-ô-và-đầu-ván-truyện-tranh)

Thử tiếp ở `587fccc` với 13 hoặc 14 đối thủ, tám thế chia mỗi cặp và cùng seed `240001`. Cả **656/656 ván** trước và sau đều kết thúc.

| Hệ | Thắng trước → sau | Ván đổi sang thắng / ngược lại |
| --- | ---: | ---: |
| Mèo Meme | 63/112 → 59/112 | 4 / 8 |
| Toang | 50/112 → 56/112 | 8 / 2 |
| Wrapped | 45/104 → 57/104 | 13 / 1 |

Mèo Meme giảm ATK và số bản Mèo Tom Cười Nham Hiểm sau khi lên 58,45% ở vòng tròn. Toang dùng lại một bản Deadline sau khi loại vòng lặp hồi sinh. Wrapped dùng thêm The Early Adopter để mở sân trước hai Xyz yêu cầu ba nguyên liệu.

Mốc 12 ván/cặp của `587fccc` hoàn tất **8.436/8.436 ván**, 444 mỗi hệ. Có **34/38** hệ trong 45–55%, độ lệch tuyệt đối trung bình **2,49 điểm**, đi trước thắng **46,95%** [45,89–48,02%], 19 ván hết bài, 0 lỗi, 0 ván chạm giới hạn và 0 ván thắng lượt 1. Mèo Meme 58,11%, Truyện Tranh Mạng và Wrapped 44,82%, Sinh Viên 44,14%. Toang ở 46,85% trước khi thêm bản Deadline.

## Task 24 · Bộ lọc khi tăng chỉ số và gọi quái

Sáu test hồi quy dùng kho bài đang chơi được. Trước khi chỉnh, Thì? cộng nhầm **2.000 ATK** cho Mặt cười và các quái khác. Đông như kiến nhận cả **500 ATK** từ Swole Doge. Gét gô, Anh em ơi và Tẻn tẻn hiện sai lựa chọn số sao, còn Gọi đồng bọn hiện cả quái Trung lập hoặc thiếu tag hệ. Sau khi chỉnh, test xác nhận tăng ATK chỉ áp cho lá mang hiệu ứng và bộ lọc giới hạn đúng sao hoặc tag khi chọn quái. Đối chiếu dữ liệu của 40 bộ xác nhận chỉ bảy bộ cần chạy lại vì thay đổi danh sách hoặc định nghĩa lá. [Thay đổi từng lá](changelog.md#task-24--phạm-vi-tăng-atk-và-điều-kiện-chọn-quái)

Đối chứng Sinh Viên ở `587fccc`, tám thế chia với 14 đối thủ từ seed `240001`, hoàn tất **224/224 ván** trước và sau. Thắng **54/112 → 59/112** với sáu ván đổi sang thắng và một ván đổi sang thua. Khi đi trước, thắng **29/56 → 32/56**.

Vòng tròn cấp 4 của `5038d0b` hoàn tất **6.240/6.240 ván** giữa 40 bộ mẫu, tám ván/cặp với seed `240001` cho cặp công khai và `240011` cho cặp có ACN hoặc Tổng Tài. Có **39/40** hệ trong 45–55%. Cà Khịa còn **138/312 (44,23%)**, đi trước 36,54% và đi sau 51,92%. Triều Đình đứng đầu ở 54,81%. Đi trước thắng **46,89%** [45,66–48,13%]. Có 12 ván hết bài, 0 lỗi, 0 ván chạm giới hạn và 0 ván thắng lượt 1. Biên Wilson 95% lớn nhất theo hệ còn **±5,55 điểm**.

## Task 24 · Vòng lặp Toya và Combo

Seed `1462520727` của cặp Túi Thần Kỳ–Project Sekai ở `587fccc` có **198 thao tác** trong lượt 20. Toya Mất Full Combo tấn công Liêm và bị phá, hiệu ứng Sân xóa Combo, rồi Toya hồi sinh và đặt lại hai Combo. Chuỗi lặp nhiều lần trong cùng lượt, mỗi đòn làm chủ Toya mất 100 LP.

Chạy lại cùng seed, bot cấp 4 và hai danh sách bài, chỉ thay định nghĩa Toya. Số thao tác giảm **471 → 423**, tối đa trong một lượt giảm **198 → 23**. Trước khi sửa, Project Sekai thắng do LP ở lượt 22. Sau khi sửa, Túi Thần Kỳ thắng vì đối thủ hết bài ở lượt 32. Test hồi quy cho Toya hồi sinh sau lần bị phá đầu tiên và ở lại mộ sau lần thứ hai trong cùng lượt.

## Task 24 · Vòng lặp Neuro-sama và hai hệ ngoài khoảng

Trong test dùng hai Neuro-sama 1600 ATK, mỗi bên có Con Rùa Lập Trình. Trước khi chỉnh, hai quái cùng bị phá khi giao chiến rồi cùng hồi sinh. Hai bên vẫn ở **8.000 LP** và Neuro-sama có thể tấn công lại trong cùng lượt. Sau khi giới hạn hiệu ứng Con Rùa, mỗi bên hồi sinh Neuro-sama đúng một lần. Hai quái ở lại mộ sau giao chiến tiếp theo.

Mốc `5038d0b` đạt **9.360/9.360 ván** cấp 4 ở 12 ván/cặp. Đi trước thắng **47,02%** [46,01–48,03%]. Có 20 ván hết bài, 0 lỗi, 0 ván chạm giới hạn và 0 ván thắng lượt 1. Có 38/40 hệ trong 45–55%, với 468 ván mỗi hệ. Cà Khịa thắng **202/468 (43,16%)** và Triều Đình thắng **264/468 (56,41%)**.

Sau khi sửa Toya ở `8225768`, cùng 12 ván/cặp hoàn tất **9.360/9.360 ván**. Có 21 ván hết bài, 0 lỗi, 0 ván chạm giới hạn và 0 ván thắng lượt 1. Đi trước thắng **47,04%** [46,03–48,05%]. Cà Khịa và Triều Đình vẫn ở lần lượt 43,16% và 56,41%.

Hai đối chứng dùng seed `240001` ở cấp 4, tám thế chia trên 14 đối thủ cho Cà Khịa và 15 cho Triều Đình. Tổng cộng **464/464 ván** trước và sau đều kết thúc. [Phạm vi thay đổi từng lá](changelog.md#task-24--giới-hạn-con-rùa-và-điều-chỉnh-bộ-mẫu)

| Bộ mẫu | Thắng trước → sau | Ván đổi sang thắng / ngược lại | Đi trước trước → sau |
| --- | ---: | ---: | ---: |
| Cà Khịa | 56/112 → 63/112 | 11 / 4 | 27/56 → 29/56 |
| Triều Đình | 66/120 → 55/120 | 0 / 11 | 34/60 → 28/60 |

## Task 24 · Đợt đo sâu và hai vị trí Main Deck

Mốc `d625f74` có **40/40** hệ trong 45–55% sau **9.360/9.360 ván**. Mốc **12.480/12.480 ván** còn 39/40 hệ trong khoảng. Đấu Đồ thắng **346/624 (55,45%)**. Mốc 20 ván/cặp hoàn tất **15.600/15.600 ván**, có 38/40 hệ trong khoảng. Đấu Đồ thắng **435/780 (55,77%)**, Ngọt thắng **437/780 (56,03%)** và Hallyu ở **351/780 (45,00%)**. Đi trước thắng **46,62%** [45,83–47,40%]. Có 35 ván hết bài, 0 lỗi, 0 ván vượt giới hạn thao tác và 0 ván thắng lượt 1.

Đối chứng một vị trí Main Deck trên `d625f74`, seed `240001` và tám thế chia mỗi đối thủ. Chọn thay đổi cho hai bộ trên ngưỡng. [Hai vị trí được chọn](changelog.md#task-24--đổi-một-vị-trí-cho-đấu-đồ-và-ngọt)

| Bộ mẫu | Thắng trước → sau | Ván đổi sang thắng / ngược lại |
| --- | ---: | ---: |
| Đấu Đồ, 15 đối thủ | 60/120 → 57/120 | 3 / 6 |
| Ngọt, 15 đối thủ | 62/120 → 56/120 | 2 / 8 |
| Hallyu, 15 đối thủ | 57/120 → 57/120 | 1 / 1 |

Kiểm lại số bản Extra Deck trên cùng mốc `d625f74` sau khi sửa bộ lọc ATK của Đông như kiến. Giữ nguyên Main Deck và dùng tám thế chia trên 15 đối thủ. Với một và ba bản, Đông như kiến cho **66/120 → 68/120** thắng, hai ván đổi sang thắng. Brainrot Hợp Thể cho **68/120** ở cả hai mức và 0 ván đổi kết quả. Đề xuất thử trần một bản Đông như kiến trong giải riêng và giữ một bản trong bộ mẫu. Mức tăng hai ván trong đối chứng hiện tại hỗ trợ bước thử đó. Brainrot Hợp Thể tiếp tục được theo dõi qua bộ mẫu.

Ván Lật Kèo–Triều Đình seed `1070024118` có 20 lượt thiếu hành động làm đổi thế trận. Chạy lại cho thấy Lật Kèo vẫn có thể triệu hồi từ Extra Deck và Triều Đình có thể lật quái. Triều Đình hết bài ở lượt 68. Công cụ đo nhận `--worker-timeout-ms` cho thời gian chờ một nhóm bốn ván. Có thể tăng ngưỡng khi chạy lại một cặp mất nhiều thời gian tìm nước đi bằng cùng seed và cùng cấu hình bot.

## Task 24 · Quái Pendulum bị chiếm và ba hệ sát ngưỡng

Mốc `c244471` có **37/40** hệ trong khoảng 45–55% ở 28 ván/cặp. Hallyu thắng **486/1.092 (44,51%)**, Brainrot **602/1.092 (55,13%)** và ACN **605/1.092 (55,40%)**. Có **21.839/21.840** ván kết thúc, 53 ván hết bài, 0 ván vượt giới hạn nước và 0 ván thắng lượt 1.

Ván Đấu Đồ–Pokémon seed `2459232397` dừng ở lượt 10, sau 172 thao tác. Lỗi xuất hiện khi Tôi Khó Quá Rồi đã đổi quyền điều khiển rồi bị phá. Hiệu ứng chọn ô Pendulum theo người đang điều khiển, nhưng khi đặt lá, ô được tra theo chủ sở hữu và ô đó đã có bài. Hai test tái hiện lỗi bằng Tôi Khó Quá Rồi và Rolling Girl. Sau khi cả hai lá yêu cầu người điều khiển cũng là chủ sở hữu, quái bị chiếm trở về Extra Deck ngửa của chủ sở hữu khi bị phá. Seed trên chạy lại đến lượt 12, sau 201 thao tác, Đấu Đồ thắng bằng LP.

Đối chứng dùng cùng tám thế chia trên 15 đối thủ mỗi bộ. Brainrot và Hallyu dùng seed giải `240001`, ACN dùng `240011`. [Changelog theo từng lá](changelog.md#task-24--pendulum-và-ba-hệ-sát-ngưỡng)

| Phương án | Thắng trước → sau | Ván đổi sang thắng / ngược lại |
| --- | ---: | ---: |
| Giảm một Tralalero Tralala và tăng một Glorbo Fruttodrillo | 64/120 → 61/120 | 3 / 6 |
| Giảm một Thả Tim Bằng Cơ Bắp và tăng một Đăng Art Lên Kênh Của Tao Xong Tự Ghi Là Tao | 61/120 → 59/120 | 2 / 4 |
| Tăng Thực Tập Sinh từ 1.500 lên 1.600 ATK | 61/120 → 64/120 | 4 / 1 |

Trong ba phương án khác cho Hallyu, đổi một Fan Cứng Đi Vote lấy Oppa Saranghae còn 59/120, tăng riêng Nhóm Tân Binh Debut từ 2.200 lên 2.300 ATK được 62/120 và tăng cả Thực Tập Sinh lẫn Nhóm Tân Binh được 65/120. Lượt này chỉ tăng 100 ATK cho Thực Tập Sinh.

## Kết quả chốt Task 24

Đo trên `bcef4f79660dadb2f2eb01c2e84b6b8627da60fc` bằng bot **Cao Thủ (cấp 4)**, Node 26.12.1, mã luật `75cb23e5148d`. Giải dùng 38 bộ công khai và hai bộ nội bộ ACN, Tổng Tài, với một bộ hợp lệ cho mỗi hệ. Kho nạp 1.246 định nghĩa lá khi có hai hệ nội bộ. Mã, tên và tag của toàn bộ định nghĩa nguồn khớp với `176eba5`.

- **21.840/21.840 ván kết thúc** trên **780 cặp**. Mỗi cặp có 28 ván, chia đều bốn tổ hợp ghế và quyền đi trước. Mỗi hệ có **1.092 ván**, gồm 546 đi trước và 546 đi sau. Seed giải là `240001` cho cặp công khai và `240011` cho cặp có hệ nội bộ. Bộ đệm lưu từng nhóm bốn ván theo phiên bản bộ bài, định nghĩa lá, luật và seed. Sau đợt chỉnh cuối, 185 cặp bị ảnh hưởng đã được chạy với dữ liệu mới.
- **40/40 hệ** có tỉ lệ thắng chung quan sát nằm trong 45–55%. Hallyu thấp nhất với **501/1.092 (45,88%)**. Túi Thần Kỳ cao nhất với **599/1.092 (54,85%)**. Cận Wilson 95% xa tỉ lệ quan sát nhất **2,97 điểm phần trăm** đối với tỉ lệ chung của một hệ. Tính riêng theo quyền đi trước hoặc đi sau, khoảng cách lớn nhất là **4,19 điểm**, với mẫu nhỏ hơn.
- Đi trước thắng **10.193/21.840 (46,67%)**, KTC Wilson 95% **46,01–47,33%**. Đi sau thắng **11.647/21.840 (53,33%)**, KTC **52,67–53,99%**. Trung bình mỗi ván dài 11,27 lượt và 146,81 thao tác.
- Lượt chốt có **0 lỗi, 0 ván vượt 2.500 thao tác, 0 ván thắng ở lượt 1, 0 lượt có từ 100 thao tác**, 52 ván kết thúc do hết bài và 0 ván hòa. Có 76 ván ghi nhận ít nhất ba lượt liên tiếp một bên thiếu hành động làm thay đổi thế trận. Hai chuỗi dài nhất thuộc JoJo–Project Sekai và Lật Kèo–Triều Đình đã được chạy lại trong các đợt trên, kết thúc do hết bài ở lượt 64 và 68.

Các đợt trước đã sửa những vòng lặp từ Tôi ổn :), Toya Mất Full Combo và Con Rùa Lập Trình. Điều kiện Vùng Quái Thêm của Không Ai Hỏi chặn tình huống khóa cả năm ô quái chính. Đề xuất thử giới hạn một bản **Đông như kiến** trong giải riêng dựa trên đối chứng số bản Extra Deck. Các thay đổi có lý do và số liệu trước, sau theo từng lá. [Changelog](changelog.md) · [Báo cáo JSON đầy đủ](meta-v2-final.json)

| Hệ | Ván thắng | Chung và KTC Wilson 95% | Đi trước | Đi sau |
| --- | ---: | ---: | ---: | ---: |
| Túi Thần Kỳ | 599/1.092 | 54,85% [51,89%–57,78%] | 48,35% | 61,36% |
| ACN | 583/1.092 | 53,39% [50,42%–56,33%] | 46,15% | 60,62% |
| Minecraft & Roblox | 580/1.092 | 53,11% [50,15%–56,06%] | 49,45% | 56,78% |
| Truyện Tranh Mạng | 579/1.092 | 53,02% [50,06%–55,97%] | 45,97% | 60,07% |
| Vocaloid | 578/1.092 | 52,93% [49,96%–55,88%] | 50,55% | 55,31% |
| Toang | 572/1.092 | 52,38% [49,42%–55,33%] | 51,83% | 52,93% |
| Project Sekai | 571/1.092 | 52,29% [49,32%–55,24%] | 47,62% | 56,96% |
| Ngọt | 570/1.092 | 52,20% [49,23%–55,15%] | 47,25% | 57,14% |
| Brainrot | 566/1.092 | 51,83% [48,87%–54,78%] | 49,27% | 54,40% |
| Hội Anh Em | 566/1.092 | 51,83% [48,87%–54,78%] | 49,08% | 54,58% |
| Phong Ấn | 564/1.092 | 51,65% [48,68%–54,60%] | 44,32% | 58,97% |
| Bóng Đá Việt | 563/1.092 | 51,56% [48,59%–54,51%] | 44,51% | 58,61% |
| Wrapped | 562/1.092 | 51,47% [48,50%–54,42%] | 48,17% | 54,76% |
| One Piece | 560/1.092 | 51,28% [48,32%–54,24%] | 52,01% | 50,55% |
| Genshin | 558/1.092 | 51,10% [48,14%–54,05%] | 51,65% | 50,55% |
| Cà Khịa | 557/1.092 | 51,01% [48,04%–53,96%] | 44,32% | 57,69% |
| Chicken Gang | 552/1.092 | 50,55% [47,59%–53,51%] | 51,28% | 49,82% |
| HoYoverse | 552/1.092 | 50,55% [47,59%–53,51%] | 48,72% | 52,38% |
| Đấu Đồ | 548/1.092 | 50,18% [47,22%–53,14%] | 45,79% | 54,58% |
| JoJo | 545/1.092 | 49,91% [46,95%–52,87%] | 46,70% | 53,11% |
| Ai Hỏi | 544/1.092 | 49,82% [46,86%–52,78%] | 49,08% | 50,55% |
| Lật Kèo | 540/1.092 | 49,45% [46,49%–52,41%] | 46,89% | 52,01% |
| Naruto | 539/1.092 | 49,36% [46,40%–52,32%] | 49,45% | 49,27% |
| Sinh Viên | 538/1.092 | 49,27% [46,31%–52,23%] | 44,87% | 53,66% |
| VTuber | 538/1.092 | 49,27% [46,31%–52,23%] | 43,59% | 54,95% |
| Lướt Reels | 537/1.092 | 49,18% [46,22%–52,14%] | 51,28% | 47,07% |
| Triều Đình | 537/1.092 | 49,18% [46,22%–52,14%] | 46,34% | 52,01% |
| 500BRO | 533/1.092 | 48,81% [45,85%–51,77%] | 46,52% | 51,10% |
| Streamer | 532/1.092 | 48,72% [45,76%–51,68%] | 43,59% | 53,85% |
| Chiikawa | 529/1.092 | 48,44% [45,49%–51,41%] | 43,41% | 53,48% |
| Murica | 529/1.092 | 48,44% [45,49%–51,41%] | 42,86% | 54,03% |
| F1 | 524/1.092 | 47,99% [45,03%–50,95%] | 45,79% | 50,18% |
| Mèo Meme | 524/1.092 | 47,99% [45,03%–50,95%] | 48,72% | 47,25% |
| CS | 521/1.092 | 47,71% [44,76%–50,68%] | 43,77% | 51,65% |
| Liên Minh | 519/1.092 | 47,53% [44,58%–50,49%] | 45,60% | 49,45% |
| Bộ Tộc Mixi | 512/1.092 | 46,89% [43,94%–49,85%] | 41,39% | 52,38% |
| Tổng Tài | 508/1.092 | 46,52% [43,58%–49,49%] | 40,66% | 52,38% |
| Pokémon | 506/1.092 | 46,34% [43,40%–49,30%] | 43,22% | 49,45% |
| AI & Công Nghệ | 504/1.092 | 46,15% [43,22%–49,12%] | 44,14% | 48,17% |
| Hallyu | 501/1.092 | 45,88% [42,94%–48,84%] | 42,67% | 49,08% |

Một worker dừng sau 10 phút khi xử lý nhóm bốn ván JoJo–Project Sekai ở `d625f74`. Khi chạy riêng từng seed, ván `578092164` mất nhiều thời gian ở khâu bot cấp 4 chấm nước đi. Ván kết thúc do hết bài ở lượt **64**, với **656 thao tác**, tối đa **17** trong một lượt. Ba seed còn lại của nhóm kết thúc do LP. Lượt cô lập hoàn tất cả **28/28 ván** của cặp với cùng luật và giới hạn 2.500 thao tác mỗi ván.
