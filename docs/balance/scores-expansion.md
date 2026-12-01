# Điểm cân bằng — lá mở rộng

Sinh tự động bởi `node docs/balance/score-expansion.mjs` (đừng sửa tay). Công thức: `budget.md` (giống bộ v1).
Nguồn: `docs/cards/expansion-01.md` (127 lá; Brainrot dùng tên gốc từ expansion-03), `docs/cards/expansion-02.md` (31 lá), `docs/cards/expansion-03.md` (39 lá: 7 Brainrot, 21 CP, 10 RP, 1 CQ), `docs/cards/expansion-04.md` (40 lá: 13 Doraemon, 27 CP), `docs/cards/expansion-05.md` (14 lá TN — TN7 đã gỡ ở 5dfcf58; đề xuất đã áp ở 896c5c1 (TN10 ở 82ad59b); TN1, TN9, TN10, TN11 chấm theo bản dedup 28e7536), `docs/cards/expansion-06.md` (27 lá PT; đề xuất đã áp ở 6032c6b; PT10, PT13, PT19 chấm theo bản dedup e1ac871, đề xuất buff áp ở 1d46b2a), `docs/cards/expansion-07.md` (52 lá: 25 Mixi, 25 CKG, PT28–29; đề xuất đã áp ở c245517; mã CK… đổi thành CKG…), `docs/cards/expansion-09.md` (28 lá Vocaloid; đề xuất đã áp ở da831b5; VC15, VC20 chấm theo bản dedup), `docs/cards/expansion-07.md` §4 (Hệ Ngọt làm lại ở 87207a4: 26 lá NG + 6 CE1-NG + PT30/PT31; đề xuất đã áp, trừ NG8 chờ đề xuất mới), `docs/cards/expansion-08.md` (26 lá F1; đề xuất đã áp ở d303137), `docs/cards/expansion-13.md` (28 lá JoJo; đề xuất **chưa áp**). Thêm `docs/cards/expansion-10.md` (25 lá Chiikawa; đề xuất đã áp ở 803c091). Thêm `docs/cards/expansion-11.md` (36 lá Project Sekai gồm PJ24–PJ31; đề xuất đã áp ở 803c091). Thêm `docs/cards/expansion-12.md` (đề xuất đã áp ở 8c11e34). Thêm `docs/cards/expansion-15.md` (One Piece cả hai đợt; đề xuất đã áp ở 30b1543, gồm sửa OP5 token 3 sao và OP22 tự gửi xuống mộ). Thêm `docs/cards/expansion-17.md` (27 lá VTuber) và F1-22…F1-30 (đề xuất đã áp ở b730359). Thêm `docs/cards/expansion-14.md` (27 lá 500BRO; đề xuất đã áp ở 5d2e89d; counter đổi tên Bom → C4). Thêm `docs/cards/expansion-16.md` (27 lá ACN; đề xuất đã áp ở 77d0054; ACN16, ACN20 chấm theo bản dedup 17260bd). Thêm `docs/cards/expansion-18.md` (26 lá Genshin; đề xuất đã áp ở 575c4fd; GI6 áp ở 811c397; thêm GI22–GI27). Thêm `docs/cards/expansion-19.md` (27 lá HoYoverse; đề xuất đã áp ở 575c4fd). Thêm `docs/cards/expansion-20.md` (27 lá Lướt Reels; đề xuất đã áp ở 40ed11c; RL8/17/19/20/22 chấm theo bản dedup 7cbae41). Thêm `docs/cards/expansion-21.md` (25 lá Bóng Đá Việt; đề xuất đã áp ở c3df92a; BD-E5 giờ chỉ gọi bằng cách chồng lên Xyz Bóng Đá hạng 4 khi có ≥3 Bàn Thắng). Thêm OP24–OP30 và `docs/cards/expansion-26.md` (27 lá Thỏ Bảy Màu; One Piece + Thỏ Bảy Màu đã áp ở 30b1543; TB2, TB3, TB11, TB19 chấm theo bản dedup). Thêm `docs/cards/expansion-22.md` (Hệ Pokémon) và lá đợt 2 VC24–VC32, CW21–CW26, HY23–HY29 (đề xuất đã áp ở b82594e, kể cả PK22 Eevee). Thêm `docs/cards/expansion-ce1.md` (54 lá vá CE1-…; đề xuất đã áp ở 277c326). Thêm `docs/cards/expansion-27.md` (27 lá Minecraft & Roblox; đề xuất đã áp ở 9a924a6). Thêm `docs/cards/expansion-28.md` (26 lá AI & Công Nghệ), ACN23–30, RL23–30 (đề xuất đã áp ở 9a924a6). Thêm `docs/cards/expansion-25.md` (25 lá Giới Streamer Việt) và 500BRO đợt 2 5B23–5B29, 5B-E6 (đề xuất đã áp ở 35d8a9f). Thêm `docs/cards/expansion-32.md` (26 lá Minecraft MN; đề xuất đã áp ở 95a8bf8). Thêm `docs/cards/expansion-31.md` (25 lá CS; đề xuất đã áp ở d029aa0). Thêm `docs/cards/expansion-23.md` (25 lá Hallyu) và DD21–DD28 (đề xuất đã áp ở 780f575). Thêm `docs/cards/expansion-24.md` (27 lá Naruto) và JJ24–JJ31, JJ-E6 (đề xuất **chưa áp**). Thêm `docs/cards/expansion-30.md` (27 lá League of Legends; đề xuất đã áp ở 23c66a5). Thêm `docs/cards/expansion-29.md` (27 lá Murica; đề xuất đã áp ở 2fdb42c, US20 chờ đề xuất mới). Phiên balance **không sửa** các file đó. Với expansion-01/02 và CP1–CP21, RP1–RP3, CQ1: cột "Chỉnh sửa" đã được phiên card-expansion áp ở commit d056f37/5f8bfbc, trừ dòng ghi **Chờ áp**. Với RP4–RP10 và expansion-04: cột "Chỉnh sửa" đã được áp ở commit 84f290f (CP33, CP35 ở 74c64db); 8 lá RP4, RP9, DO6, CP24, CP33, CP34, CP35, CP47 được chấm theo bản phiên dedup sửa ở 437cad9.

**Đơn vị mới:** 1 Tín chỉ ≈ 150 điểm (≈ 1 sao vật tế Nghi lễ). Token Con Sen (Tuner 1 sao) 300. Đồng xu tính trung bình hai mặt. Dung hợp tiếp xúc (Brainrot) dùng ngân sách Dung hợp **không** cộng phép.

## Brainrot

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| BR-1 | Tralalero Tralala | Q L4 | 2500 | 2625 | +5% | — | 2625 | +5% | ổn |
| BR-2 | Bombardiro Crocodilo | Q L7 | 3800 | 4325 | +14% | — | 4325 | +14% | ổn |
| BR-3 | Tung Tung Tung Sahur | Q L4 | 2500 | 2420 | -3% | — | 2420 | -3% | ổn |
| BR-4 | Ballerina Cappuccina | Q L3 | 1900 | 2170 | +14% | — | 2170 | +14% | ổn |
| BR-5 | Cappuccino Assassino | Q L4 | 2500 | 2325 | -7% | — | 2325 | -7% | ổn |
| BR-6 | Chimpanzini Bananini | Q L4 | 2500 | 2520 | +1% | — | 2520 | +1% | ổn |
| BR-7 | Lirilì Larilà | Q L5 | 3000 | 3075 | +3% | — | 3075 | +3% | ổn |
| BR-8 | Brr Brr Patapim | Q L3 | 1900 | 2170 | +14% | — | 2170 | +14% | ổn |
| BR-9 | Boneca Ambalabu | Q L2 | 1300 | 1410 | +8% | — | 1410 | +8% | ổn |
| BR-10 | Frigo Camelo | Q L4 | 2500 | 2650 | +6% | — | 2650 | +6% | ổn |
| BR-11 | Trippi Troppi | Q L3 | 1900 | 2200 | +16% | +16%: lá tìm bài 3 sao kiêm nối hệ; chấp nhận. | 2200 | +16% | mạnh |
| BR-12 | Bánh Mì Tên Lửa | Q L4 | 2500 | 2440 | -2% | — | 2440 | -2% | ổn |
| BR-13 | Cá Rô Cầm Dép Lào | Q L1 | 700 | 700 | 0% | — | 700 | 0% | ổn |
| BR-14 | Lò Đúc Brainrot AI | Phép field | 650 | 840 | +29% | Bỏ vế +300 ATK; giữ đồng xu 1 lần/lượt. | 600 | -8% | ổn |
| BR-15 | Bảy Câu Prompt | Phép fusion | 700 | 700 | 0% | — | 700 | 0% | ổn |
| BR-16 | Đọc Tên Ba Lần | Phép quickplay | 450 | 700 | +56% | Thành Phép Thường, phá tối đa 2 lá; mỗi lượt 1 lá có tên này. Phép Nhanh phá 1.5 lá trung bình là quá rẻ, và ghép "Thuật Toán Đề Xuất" thành phá chắc. Từ expansion-03 hệ có thêm lá phá bài bằng đồng xu (Bombombini, Anh Em Ném Bom), nên càng cần giới hạn. | 631 | +26% | mạnh |
| BR-17 | Tay Chụm Kiểu Ý | Bẫy normal | 550 | 525 | -5% | — | 525 | -5% | ổn |
| BR-18 | Thuật Toán Đề Xuất | Phép continuous | 650 | 900 | +38% | Chỉ áp dụng cho lần tung **đúng 1** đồng xu (không dùng cho Đọc Tên Ba Lần, Khúc Gỗ). Đổi thành "1 lần mỗi ván" thì lá quá yếu. | 600 | -8% | ổn |
| BR-19 | Brainrot Lây Lan | Bẫy continuous | 650 | 700 | +8% | — | 700 | +8% | ổn |
| BR-20 | Gen Alpha Gào Thét | Bẫy counter | 500 | 500 | 0% | — | 500 | 0% | ổn |
| BR-E1 | Cá Mập Sấu Bom Giày | Fusion L6 tiếp xúc | 4250 | 3950 | -7% | — | 3950 | -7% | ổn |
| BR-E2 | Khúc Gỗ Múa Ba Lê | Fusion L5 tiếp xúc | 4888 | 3725 | -24% | Yếu: 2200/1500 → 2500/1800. | 4175 | -15% | ổn |
| BR-E3 | Brainrot Hợp Thể | Fusion L8 tiếp xúc | 6375 | 5200 | -18% | ATK = 700 × số tên Brainrot trong bộ, tối đa 4200; với 26 tên Brainrot (sau expansion-03) bộ thường có ≥6 tên nên tính trung bình 4000 (trước: 3500). Yếu trên giấy vì công thức 3 nguyên liệu (xem budget.md); để mô phỏng quyết định. | 5200 | -18% | yếu |
| BR-E4 | Hội Đồng Brainrot | Fusion L10 tiếp xúc | 10625 | 6850 | -36% | Mặt ngửa đổi thành "lượt này đối thủ không thể kích hoạt Phép/Bẫy" (như phiên expansion đã gợi ý). Khoá trọn 1 lượt theo xác suất 50% mỗi lượt là thua không có cách chơi, dù điểm trên giấy thấp (công thức 5 nguyên liệu phóng to ngân sách). | 5950 | -44% | RẤT YẾU |
| BR-E5 | Khỉ Chuối Siêu Cấp | Fusion L7 tiếp xúc | 4250 | 4500 | +6% | — | 4500 | +6% | ổn |
| BR-21 | Bombombini Gusini | Q L5 | 3000 | 3125 | +4% | — | 3125 | +4% | ổn |
| BR-22 | La Vaca Saturno Saturnita | Q L6 | 3400 | 3900 | +15% | +15%: đúng ngưỡng; theo dõi. | 3900 | +15% | ổn |
| BR-23 | Trulimero Trulicina | Q L3 | 1900 | 1925 | +1% | — | 1925 | +1% | ổn |
| BR-24 | Glorbo Fruttodrillo | Q L4 | 2500 | 2450 | -2% | — | 2450 | -2% | ổn |
| BR-25 | Burbaloni Luliloli | Q L2 | 1300 | 1600 | +23% | +23% vì lá 2 sao; tường thủ, giữ. | 1600 | +23% | mạnh |
| BR-26 | Svinino Bombondino | Q L3 | 1900 | 1500 | -21% | Yếu (−21%): mặt sấp tự mất 800 triệt tiêu mặt ngửa. Sấp: bạn mất 400 thay vì 800. | 1620 | -15% | ổn |
| BR-E6 | Anh Em Ném Bom | Fusion L8 tiếp xúc | 6647 | 4620 | -30% | Phiên dedup đã đổi từ phá lá sang đốt 800 mỗi mặt ngửa (tối đa 2400). Yếu trên giấy vì nguyên liệu 7 sao + 5 sao đắt, và chuỗi Bombardiro → Bombombini không còn dọn ~4 lá. Giữ; để mô phỏng quyết định có buff không. | 4620 | -30% | yếu |

<details><summary>Chi tiết giá Brainrot</summary>

- **BR-1** 1600/1000 · đồng xu: gọi từ bộ / tìm 1 +525
- **BR-2** 2600/1800 · đồng xu: phá 2 / phá 1 +825
- **BR-3** 1700/900 · +600 ATK tới hết lượt ×1.5 (3 xu × 400, kỳ vọng +600) +270
- **BR-4** 1200/1400 · ½ vô hiệu hiệu ứng chọn mục tiêu ×1.5 +270
- **BR-5** 1700/800 · đối thủ bỏ 1 lá ×0.5 +225
- **BR-6** 1400/1400 · 2 tag con +100; bốc 1 ×0.8 +320
- **BR-7** 1900/1600 · 1 quái không tấn công ×1.5 +375
- **BR-8** 1000/1700 · bốc 1 ×0.8 +320
- **BR-9** 800/500 · tìm 1 lá từ bộ ×0.8 +360
- **BR-10** 1300/1900 · khoá 1 quái tới hết lượt kế đối thủ +400
- **BR-11** 1100/1100 · tìm 1 lá từ bộ +450; tag chéo +100
- **BR-12** 1600/1200 · đốt 500 ×0.8 +240
- **BR-13** 300/200 · Dung hợp tiếp xúc dùng thêm nguyên liệu từ tay +300
- **BR-14** +300 ATK cho cả hệ +240; đồng xu: tìm 1 / gửi 1 xuống mộ ×2 +600
- **BR-15** Dung hợp tiếp xúc thêm +400; nguyên liệu từ mộ +300
- **BR-16** 3 xu, mỗi ngửa phá 1 (kỳ vọng 1.5) +825; 1/8 phá hết Brainrot của mình -125
- **BR-17** đồng xu: chặn + kết thúc Battle / hồi sinh 1 +525
- **BR-18** chọn kết quả 1 lần tung/lượt ×3 +900
- **BR-19** biến quái đối thủ thành nguyên liệu của mình (xoá vĩnh viễn) +700
- **BR-20** vô hiệu hiệu ứng quái +600; xáo 1 Brainrot từ mộ (chi phí) -100
- **BR-E1** 2500/1800 · 2 xu, mỗi ngửa phá 1 quái +550
- **BR-E2** 2200/1500 · không chết do chiến đấu +400; ½ đánh thêm 1 lần ×1.5 +375
- **BR-E3** 4000/2400
- **BR-E4** 3500/3000 · đồng xu: đối thủ mất nguyên 1 lượt / lấy lại 1 nguyên liệu ×2 +1850
- **BR-E5** 2700/2000 · bốc 2 +800
- **BR-21** 2000/1400 · tự triệu hồi đặc biệt (khả năng 0.3) +150; phá 1 lá ×0.5 (ngửa: phá 1 Phép/Bẫy) +275
- **BR-22** 2200/2200 · đồng xu: cả hệ không bị phá bởi hiệu ứng / xáo 1 từ mộ + bốc 1 ×1.5 +600
- **BR-23** 1000/1200 · tìm 1 lá từ bộ ×0.5 (cần cơ chế loại bỏ tạm của Mèo) +225; tag chéo +100
- **BR-24** 1500/1500 · hồi 1000 LP ×0.8 +200
- **BR-25** 400/1800 · bảo vệ quái Brainrot khác khỏi bị tấn công +300
- **BR-26** 1200/600 · đồng xu: đốt 800 đối thủ / đốt 800 bản thân +0
- **BR-E6** 2900/2000 · đốt 800 ×1.5 (3 xu, mỗi ngửa đốt 800) +720

</details>

## Mèo Meme

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| MEO-1 | Mèo "Hả?" | Q L2 | 1300 | 1750 | +35% | Né + gọi thêm quái trên Tuner 2 sao (+35%). 800/600 → 600/400. | 1450 | +12% | ổn |
| MEO-2 | Mèo Xoay Ú Ì Á | Q L1 | 700 | 750 | +7% | — | 750 | +7% | ổn |
| MEO-3 | Mèo Xoay Vòng Vòng | Q L4 | 2500 | 2460 | -2% | — | 2460 | -2% | ổn |
| MEO-4 | Mèo Bị Quát | Q L4 | 2500 | 2560 | +2% | — | 2560 | +2% | ổn |
| MEO-5 | Mèo Lịch Sự | Q L3 | 1900 | 2110 | +11% | — | 2110 | +11% | ổn |
| MEO-6 | Mèo Chuối Khóc | Q L2 | 1300 | 1300 | 0% | — | 1300 | 0% | ổn |
| MEO-7 | Mèo Trọc Bingus | Q L4 | 2500 | 2500 | 0% | — | 2500 | 0% | ổn |
| MEO-8 | Mèo Đẩy Ly Khỏi Bàn | Q L4 | 2500 | 2950 | +18% | Gỡ Phép/Bẫy lặp mỗi lượt trên quái 4 sao (+18%). ATK 1700 → 1500. | 2750 | +10% | ổn |
| MEO-9 | Mèo Chất Lỏng | Q L3 | 1900 | 1950 | +3% | — | 1950 | +3% | ổn |
| MEO-10 | Mèo Ngồi Lên Laptop | Q L2 | 1300 | 1450 | +12% | — | 1450 | +12% | ổn |
| MEO-11 | Mèo Lắc Đầu Theo Nhạc | Q L4 | 2500 | 2890 | +16% | +16%: tăng mạnh khi đông Mèo; theo dõi. | 2890 | +16% | mạnh |
| MEO-12 | Hoàng Thượng Ngủ Trưa | Q L5 | 3000 | 3525 | +18% | DEF 2200 → 1800 (+18%). | 3325 | +11% | ổn |
| MEO-13 | Gọi Mãi Không Thèm Quay Lại | Q L3 | 1900 | 2240 | +18% | Cùng khuôn với "Seen không rep" (đã hạ 1000/1000). 1000/1200 → 1000/1000. | 2140 | +13% | ổn |
| MEO-14 | Pate Thưởng | Phép continuous | 650 | 1200 | +85% | Khi kích hoạt chỉ đặt 1 counter Mạng lên 1 quái Mèo; mỗi quái Mèo giữ tối đa 1 counter Mạng (trừ Mèo Chín Mạng). Rải counter cho cả sân = cả sân không bị phá 1 lần. | 750 | +15% | ổn |
| MEO-15 | Hộp Các-tông | Phép quickplay | 450 | 725 | +61% | Bỏ vế +500 ATK. | 500 | +11% | ổn |
| MEO-16 | Cơn Điên 3 Giờ Sáng | Phép normal | 500 | 600 | +20% | +20%: không đánh trực tiếp được; chấp nhận. | 600 | +20% | mạnh |
| MEO-17 | Bạc Hà Mèo | Phép equip | 500 | 850 | +70% | +700 → +500 ATK; chỉ tìm Tuner khi lá này bị đối thủ phá (không phải rời sân bằng mọi cách). | 530 | +6% | ổn |
| MEO-18 | Gọi Sen | Phép normal | 500 | 500 | 0% | — | 500 | 0% | ổn |
| MEO-19 | Mèo Nhìn Chằm Chằm | Bẫy normal | 550 | 600 | +9% | — | 600 | +9% | ổn |
| MEO-20 | Sen Hầu Hạ | Bẫy continuous | 650 | 900 | +38% | Tối đa 3 → 2 Con Sen (+38%). | 600 | -8% | ổn |
| MEO-E1 | Hoàng Thượng | Synchro L6 | 3230 | 4505 | +39% | Boss nhưng phá lặp mỗi lượt + miễn phá (+39%). 2400/2000 → 2200/1800; chỉ phá **quái**; bỏ vế không bị phá bởi hiệu ứng. | 3850 | +19% | mạnh |
| MEO-E2 | Mèo Chín Mạng | Synchro L8 | 4250 | 5530 | +30% | Giữ 9 counter (đúng tên) nhưng mỗi lượt chỉ bỏ được 1 counter để thay việc bị phá; bỏ vế +100 ATK/counter. | 4750 | +12% | ổn |
| MEO-E3 | Mèo Xoay Vô Cực | Synchro L5 | 2720 | 3950 | +45% | Nhanh → khởi động (chỉ trong lượt mình), chỉ xoá tạm **quái** đối thủ; 2100/1600 → 1800/1400. | 3100 | +14% | ổn |
| MEO-E4 | Mèo To Đùng | Synchro L7 (3 ng.liệu) | 3825 | 4400 | +15% | — | 4400 | +15% | ổn |
| MEO-E5 | Mèo Đen Về Nhà | Synchro L4 | 2210 | 2900 | +31% | 1800/1400 → 1500/1000 (+31%). | 2400 | +9% | ổn |

<details><summary>Chi tiết giá Mèo Meme</summary>

- **MEO-1** 800/600 · né hiệu ứng chọn mục tiêu +300; gọi thêm 1 quái từ tay +350
- **MEO-2** 300/300 · loại bỏ tạm 1 Mèo (dùng lại hiệu ứng triệu hồi) +300
- **MEO-3** 1500/1200 · đốt 300 ×2 +360
- **MEO-4** 1600/1300 · đốt 500 ×0.7 +210; tag chéo +100
- **MEO-5** 1000/1500 · tìm 1 lá từ bộ ×0.8 (Lật, chậm) +360
- **MEO-6** 600/800 · 1 counter Mạng +300
- **MEO-7** 1400/1400 · nguyên liệu Synchro quay lại sân +400
- **MEO-8** 1700/1000 · gửi 1 Phép/Bẫy ngửa xuống mộ + tự né ×1.5 +750
- **MEO-9** 900/1600 · tự triệu hồi đặc biệt (khả năng 0.5) +250
- **MEO-10** 700/700 · vô hiệu 1 lần bốc bài (khắc chế Phong Ấn) +400
- **MEO-11** 1500/1500 · +200/Mèo khác tên cho cả hệ (~+400 × 2 quái) +640
- **MEO-12** 1600/2200 · thế thủ không bị chọn tấn công +300; lấy 1 lá từ mộ/Extra ×1.5 +525
- **MEO-13** 1000/1200 · vô hiệu hiệu ứng chọn mục tiêu ×1.5 +540; tự né +100
- **MEO-14** counter Mạng cho mọi Mèo (~2) +600; thêm 1 counter Mạng ×2 +600
- **MEO-15** né + dùng lại hiệu ứng triệu hồi +500; +500 ATK tới hết lượt ×1.5 +225
- **MEO-16** mọi Mèo đánh quái 2 lần +600
- **MEO-17** +700 ATK lâu dài +490; tìm 1 lá từ bộ ×0.8 (rời sân bằng mọi cách) +360
- **MEO-18** 2 token +600; lượt này Extra chỉ ra Synchro -100
- **MEO-19** xoá tạm quái vừa triệu hồi suốt 1 lượt +600
- **MEO-20** 1 token ×3 +900
- **MEO-E1** 2400/2000 · không bị phá bởi hiệu ứng ×0.7 +280; phá 1 lá ×1.5 +825
- **MEO-E2** 2800/2400 · 9 lần thay thế bị phá ≈ bất tử +900; +900 ATK lâu dài +630
- **MEO-E3** 2100/1600 · Nhanh: né + xoá tạm 1 lá đối thủ ×1.5 +1050
- **MEO-E4** 2800/2500 · miễn đổi thế/trả về tay/cướp +350
- **MEO-E5** 1800/1400 · gọi ngay mọi Mèo bị loại bỏ tạm +400

</details>

## Sinh Viên

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| SV-1 | Tân Sinh Viên | Q L2 | 1300 | 1550 | +19% | 800/600 → 600/400 (+19%). | 1250 | -4% | ổn |
| SV-2 | Sinh Viên Cày Đêm | Q L4 | 2500 | 2450 | -2% | — | 2450 | -2% | ổn |
| SV-3 | Học Đến Khi Tan Đá | Q L3 | 1900 | 1850 | -3% | — | 1850 | -3% | ổn |
| SV-4 | Đi Học Hộ | Q L1 | 700 | 600 | -14% | — | 600 | -14% | ổn |
| SV-5 | Trúng Tủ | Q L4 | 2500 | 2360 | -6% | — | 2360 | -6% | ổn |
| SV-6 | Học Lệch Tủ | Q L3 | 1900 | 2015 | +6% | — | 2015 | +6% | ổn |
| SV-7 | Bạn Cùng Phòng Cũng Chín Rồi | Q L4 | 2500 | 2480 | -1% | — | 2480 | -1% | ổn |
| SV-8 | Học Nhóm Toàn Buôn Chuyện | Q L3 | 1900 | 2100 | +11% | — | 2100 | +11% | ổn |
| SV-9 | Thi Online Treo Thời Khoá Biểu | Q L2 | 1300 | 1650 | +27% | +27% vì lá 2 sao ngân sách nhỏ; tường thủ, giữ. | 1650 | +27% | mạnh |
| SV-10 | Giảng Đường | Phép field | 650 | 750 | +15% | — | 750 | +15% | ổn |
| SV-11 | Bảo Vệ Đồ Án | Phép ritual | 700 | 600 | -14% | — | 600 | -14% | ổn |
| SV-12 | Nộp Bài Lúc 23:59 | Phép quickplay | 450 | 700 | +56% | Gọi Nghi lễ tốc độ 2 không mất quái (+56%). Chỉ gọi quái Nghi lễ từ 6 sao trở xuống; mỗi lượt 1 lá có tên này. Vẫn +22%: lá trụ của hệ. | 550 | +22% | mạnh |
| SV-13 | Học Lại | Phép normal | 500 | 450 | -10% | — | 450 | -10% | ổn |
| SV-14 | 24 Giờ Trước Khi Thi | Phép normal | 500 | 800 | +60% | 1 bản/bộ (như phiên expansion gợi ý) và thêm "lượt này không thể triệu hồi đặc biệt". | 500 | 0% | ổn |
| SV-15 | Phao Thi | Phép equip | 500 | 460 | -8% | — | 460 | -8% | ổn |
| SV-16 | Cô Ơi Em Ốm | Bẫy normal | 550 | 450 | -18% | Hơi yếu (−18%); bẫy phòng thủ rẻ, giữ. | 450 | -18% | yếu |
| SV-17 | Qua Môn | Bẫy normal | 550 | 660 | +20% | — | 660 | +20% | mạnh |
| SV-18 | Tạch Môn | Bẫy normal | 550 | 540 | -2% | — | 540 | -2% | ổn |
| SV-19 | Mã Đề Thách Đố | Bẫy continuous | 650 | 500 | -23% | Lá tech (−23%), khắc chế bộ tìm bài; giữ. | 500 | -23% | yếu |
| SV-20 | Kiểm Tra 15 Phút Đột Xuất | Bẫy normal | 550 | 600 | +9% | — | 600 | +9% | ổn |
| SV-R1 | Thủ Khoa | Nghi lễ L8 | 4505 | 4700 | +4% | — | 4700 | +4% | ổn |
| SV-R2 | Đồ Án 10 Điểm | Nghi lễ L6 | 3825 | 3925 | +3% | — | 3925 | +3% | ổn |
| SV-R3 | Thạc Sĩ Chạy Bài Báo | Nghi lễ L7 | 4165 | 3975 | -5% | — | 3975 | -5% | ổn |
| SV-R4 | Sinh Viên Năm Cuối | Nghi lễ L4 | 3060 | 3350 | +9% | — | 3350 | +9% | ổn |
| SV-E1 | Hội Đồng Chấm Thi | Link-3 | 3300 | 2825 | -14% | — | 2825 | -14% | ổn |

<details><summary>Chi tiết giá Sinh Viên</summary>

- **SV-1** 800/600 · tìm 1 lá từ bộ +450
- **SV-2** 1500/1000 · 1 Tín chỉ ×3 +450
- **SV-3** 1000/1200 · 2 Tín chỉ +300; không tấn công -50
- **SV-4** tính là 4 sao khi tế Nghi lễ +600
- **SV-5** 1600/800 · tìm 1 lá từ bộ ×0.8 +360
- **SV-6** 1200/1000 · tìm 1 lá từ bộ ×0.7 +315
- **SV-7** 1400/1400 · 2 quái không chết do chiến đấu ×0.7 +280; tag chéo +100
- **SV-8** 1100/1100 · gọi thêm 1 quái từ tay +350; tag chéo +100
- **SV-9** 500/1500 · không bị phá do chiến đấu 1 lần/lượt +250; 1 Tín chỉ +150
- **SV-10** 1 Tín chỉ ×3 +450; cho dùng Tín chỉ thay vật tế +300
- **SV-11** Nghi lễ +400; tế bằng Tín chỉ +200
- **SV-12** Nghi lễ ở lượt đối thủ, chỉ bằng Tín chỉ +700
- **SV-13** bỏ 2 Tín chỉ -300; lấy 1 lá từ mộ/Extra +350; bốc 1 +400
- **SV-14** bốc tới 4 lá (~2.5 lá) +1000; bỏ Battle Phase -200
- **SV-15** +800 ATK lâu dài +560; bị phá khi đối thủ dùng Bẫy -100
- **SV-16** vô hiệu đòn tấn công +300; 1 Tín chỉ +150
- **SV-17** vô hiệu hiệu ứng quái ×0.6 (chỉ hiệu ứng chọn mục tiêu quái Nghi lễ) +360; 2 Tín chỉ +300
- **SV-18** gọi 1 quái từ bộ ×0.9 +540
- **SV-19** giới hạn tìm bài của đối thủ +500
- **SV-20** đối thủ chọn: bỏ 1 lá / mất 1000 +450; 1 Tín chỉ +150
- **SV-R1** 3000/2500 · miễn hiệu ứng đối thủ lượt ra sân +300; phá 1 lá (trả 3 Tín chỉ) ×1.5 +150
- **SV-R2** 2400/2000 · 1 Tín chỉ ×1.5 +225; bảo vệ quái Sinh Viên khác khỏi bị tấn công +300
- **SV-R3** 2600/2300 · vô hiệu Phép/Bẫy (trả 2 Tín chỉ) ×1.5 +225
- **SV-R4** 1800/1800 · gọi chỉ bằng Tín chỉ +200; tìm 1 lá từ bộ +450
- **SV-E1** 2300/LINK · 1 Tín chỉ ×1.5 +225; Nghi lễ được chỉ tới không chết do chiến đấu +300

</details>

## Tổng Tài

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| TT-1 | Quản Gia "Lâu Rồi Thiếu Gia Không Cười" | Q L3 | 1900 | 1920 | +1% | — | 1920 | +1% | ổn |
| TT-2 | Thư Ký Riêng | Q L4 | 2500 | 2525 | +1% | — | 2525 | +1% | ổn |
| TT-3 | Tài Xế Riêng | Q L2 | 1300 | 1400 | +8% | — | 1400 | +8% | ổn |
| TT-4 | Vệ Sĩ Áo Đen | Q L4 | 2500 | 2500 | 0% | — | 2500 | 0% | ổn |
| TT-5 | "Nữ Nhân, Cô Đã Thu Hút Sự Chú Ý Của Tôi" | Q L6 | 3400 | 4000 | +18% | ATK 2400 → 2200 (+18%). | 3800 | +12% | ổn |
| TT-6 | "Trời Lạnh Rồi, Cho Nhà Họ Vương Phá Sản Đi" | Q L8 | 4200 | 5140 | +22% | Đối thủ gửi 2 → 1 lá từ tay (+22%). | 4780 | +14% | ổn |
| TT-7 | Tổng Tài Giấu Thân Phận | Q L5 | 3000 | 3710 | +24% | 2100/1500 → 1900/1200: quái 5 sao không cần tế mà vẫn tìm bài (+24%). | 3360 | +12% | ổn |
| TT-8 | Mẹ Chồng "Cầm Năm Tỷ Rời Xa Con Trai Tôi" | Q L5 | 3000 | 3000 | 0% | — | 3000 | 0% | ổn |
| TT-9 | Bạch Nguyệt Quang | Q L4 | 2500 | 2700 | +8% | — | 2700 | +8% | ổn |
| TT-10 | Nữ Chính Trùng Sinh | Q L4 | 2500 | 2950 | +18% | ATK 1600 → 1400 (+18%). | 2750 | +10% | ổn |
| TT-11 | Cô Dâu Thế Thân | Q L3 | 1900 | 2220 | +17% | 1300/1000 → 1000/1000 (+17%). | 1920 | +1% | ổn |
| TT-12 | Hợp Đồng Hôn Nhân Một Năm | Phép equip | 500 | 1100 | +120% | 1 bản/bộ; hết hạn ở Standby thứ **2**; nếu quái mượn bị tế hoặc làm nguyên liệu, bạn mất 1000 LP ("bồi thường hợp đồng"). Vẫn +40%: lá tuyệt chiêu của hệ, 1 bản. | 700 | +40% | RẤT MẠNH |
| TT-13 | Thẻ Đen Không Hạn Mức | Phép continuous | 650 | 650 | 0% | — | 650 | 0% | ổn |
| TT-14 | Tập Đoàn Đa Quốc Gia | Phép field | 650 | 1075 | +65% | +500 → +300 ATK; chỉ tìm bài khi Tribute Summon bằng 2 vật tế (+65%). | 578 | -11% | ổn |
| TT-15 | Ký Séc | Phép quickplay | 450 | 425 | -6% | Đã áp: trả 500 LP, mỗi lượt 1 lá có tên này. −6%, ổn. | 425 | -6% | ổn |
| TT-16 | Thu Mua Công Ty | Phép normal | 500 | 825 | +65% | Trả LP bằng **toàn bộ** ATK của quái đó; mỗi lượt 1 lá có tên này (+65%). | 600 | +20% | mạnh |
| TT-17 | Đừng Khinh Thiếu Niên Nghèo | Bẫy normal | 550 | 600 | +9% | — | 600 | +9% | ổn |
| TT-18 | Cái Tát Giữa Tiệc Đính Hôn | Bẫy normal | 550 | 1150 | +109% | Chỉ dùng khi bạn điều khiển quái Tổng Tài; bỏ vế 1000 sát thương (+109%). | 595 | +8% | ổn |
| TT-19 | Phong Sát | Bẫy normal | 550 | 455 | -17% | — | 455 | -17% | yếu |
| TT-20 | Hôn Ước Từ Nhỏ | Phép normal | 500 | 800 | +60% | Tìm 2 lá từ 1 lá (+60%): thêm chi phí bỏ 1 lá (như "Mãi đỉnh"). | 500 | 0% | ổn |
| TT-E1 | Hội Đồng Quản Trị | Link-3 | 3300 | 3100 | -6% | — | 3100 | -6% | ổn |
| TT-E2 | Bá Đạo Tổng Tài | Xyz R6 | 5780 | 5100 | -12% | — | 5100 | -12% | ổn |
| TT-E3 | Cặp Đôi Ngôn Tình | Fusion L8 | 6451 | 4340 | -33% | **Hệ Tổng Tài không có phép Dung hợp** (phép "Cà khịa" chỉ gọi quái Cà Khịa) nên lá này không gọi được. Đề xuất Dung hợp tiếp xúc: tế 2 nguyên liệu trên sân. Kèm 2800/2600 → 3000/2500. | 4490 | -22% | yếu |
| TT-E4 | Trợ Lý Đặc Biệt | Link-2 | 2200 | 1950 | -11% | — | 1950 | -11% | ổn |
| TT-E5 | Truy Thê Hoả Táng Tràng | Synchro L9 | 4675 | 4825 | +3% | Hệ Tổng Tài không có Tuner: cần Tuner hệ khác (Con Sen, Toang). | 4825 | +3% | ổn |

<details><summary>Chi tiết giá Tổng Tài</summary>

- **TT-1** 1000/1200 · bốc 1 ×0.8 +320
- **TT-2** 1400/1200 · thêm 1 lần Tribute Summon ×1.5 +525
- **TT-3** 600/800 · tính là 2 vật tế +400
- **TT-4** 1700/1100 · nhận đòn thay Tổng Tài +250
- **TT-5** 2400/1800 · cướp quái tới hết lượt +500; quái mượn tế tiếp được = xoá vĩnh viễn +200
- **TT-6** 2900/2200 · đối thủ gửi 2 lá từ tay (tự chọn) +810; phá 1 lá ×0.6 +330
- **TT-7** 2100/1500 · úp không cần tế +500; tìm 1 lá từ bộ ×0.8 +360
- **TT-8** 1800/2000 · trả 1 lá về tay +450; đối thủ hồi 1000 -250
- **TT-9** 1200/1800 · +1000 ATK tới hết lượt ×2 +600
- **TT-10** 1600/1000 · 1 lần/ván: hồi sinh +1000 ATK +750; tag chéo +100
- **TT-11** 1300/1000 · vô hiệu hiệu ứng quái ×0.7 +420
- **TT-12** cướp quái 3 lượt (tế tiếp được) +1100
- **TT-13** Tribute Summon không cần tế (trả 1000 LP) ×2 +700; không tấn công trực tiếp -50
- **TT-14** +500 ATK cho cả hệ +400; tìm 1 lá từ bộ ×1.5 +675
- **TT-15** trả 500 LP -125; phá 1 lá +550
- **TT-16** trả ½ ATK (~900) -225; xoá 1 quái đối thủ +550; Tribute Summon miễn phí +500
- **TT-17** Tribute Summon ở lượt đối thủ ×0.6 +600
- **TT-18** chặn + phá quái tấn công +850; đốt 1000 ×0.5 +300
- **TT-19** phá quái Extra Deck ×0.7 +455
- **TT-20** tìm 2 lá từ bộ +900; không triệu hồi đặc biệt -100
- **TT-E1** 2400/LINK · thêm 1 lần triệu hồi thường Tổng Tài ×2 +700
- **TT-E2** 2800/2200 · khoá hiệu ứng quái yếu hơn 1 lượt ×2 +1200
- **TT-E3** 2800/2600 · không bị phá bởi hiệu ứng ×0.6 +240
- **TT-E4** 1500/LINK · tìm 1 lá từ bộ +450
- **TT-E5** 3200/2400 · trả + phá quái đang mượn, đốt 500/quái ×0.5 +425

</details>

## Bổ sung hệ cũ (expansion-01 §10)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| N1 | Thả Haha | Bẫy counter | 500 | 450 | -10% | — | 450 | -10% | ổn |
| N2 | Tin Nhắn Đã Thu Hồi | Phép quickplay | 450 | 300 | -33% | Yếu (−33%): thêm "rồi bạn có thể úp nó ngay". | 400 | -11% | ổn |
| N3 | Tắt Bình Luận | Phép continuous | 650 | 600 | -8% | — | 600 | -8% | ổn |
| N4 | Hỏi Câu Nào Khó Câu Đó | Q L4 | 2500 | 2650 | +6% | — | 2650 | +6% | ổn |
| N5 | Thắng Đời | Q L4 | 2500 | 2570 | +3% | — | 2570 | +3% | ổn |
| N6 | Thua Đời | Q L3 | 1900 | 2346 | +23% | 1000/1500 → 800/1200 (+24%). | 1996 | +5% | ổn |
| N7 | Aura Farming | Q L4 | 2500 | 2720 | +9% | — | 2720 | +9% | ổn |
| N8 | Bốc Trúng Sít Rịt | Phép normal | 500 | 560 | +12% | Mỗi lượt 1 lá có tên này (cùng lý do "Còn thở là còn gỡ": máy đào bài cho bộ Phong Ấn). | 560 | +12% | ổn |
| N9 | Plus Ultra | Phép quickplay | 450 | 240 | -47% | Yếu (−47%). Điều kiện "LP ≤ 2000" → "LP bạn thấp hơn đối thủ". | 360 | -20% | yếu |
| N10 | Cơm Nước Gì Chưa Người Đẹp? | Q L3 | 1900 | 1800 | -5% | — | 1800 | -5% | ổn |
| N11 | Fen Ơi | Q L2 | 1300 | 1400 | +8% | — | 1400 | +8% | ổn |
| N12 | Clanker | Bẫy normal | 550 | 510 | -7% | Đánh được cả token Hội AE và Con Sen của Mèo, không chỉ Brainrot; chấp nhận vì là lá khắc chế chung cho bộ token. | 510 | -7% | ổn |
| N13 | Ngươi Đã Chết Rồi | Phép normal | 500 | 1090 | +118% | Phá vô điều kiện + đốt nửa ATK (+118%). Bỏ vế đốt; sát thương thêm để dành cho "Nani?!". | 550 | +10% | ổn |
| N14 | Nani?! | Bẫy normal | 550 | 520 | -5% | — | 520 | -5% | ổn |
| N15 | Xỉu Ngang | Q L3 | 1900 | 1860 | -2% | — | 1860 | -2% | ổn |
| N16 | Cảnh Báo Học Vụ | Q L2 | 1300 | 1450 | +12% | — | 1450 | +12% | ổn |
| N17 | NPC | Q L1 | 700 | 450 | -36% | Yếu trên giấy; Tuner 1 sao, giữ. | 450 | -36% | RẤT YẾU |
| N18 | Bay Màu | Phép normal | 500 | 500 | 0% | — | 500 | 0% | ổn |
| N19 | 100 Người Đấu 1 Khỉ Đột | Phép normal | 500 | 450 | -10% | Token "Người" không thể dùng làm nguyên liệu triệu hồi Extra Deck: 5 thân quái từ 1 lá = Link-4 ngay lập tức. Giữ đúng meme (đông mà yếu). Điểm thấp vì token 1 sao tính rẻ; nguy hiểm thật nằm ở nguyên liệu Link. | 450 | -10% | ổn |
| N20 | Một Con Khỉ Đột | Q L8 | 4200 | 4750 | +13% | — | 4750 | +13% | ổn |
| N21 | Đi Bão | Phép normal | 500 | 1770 | +254% | Có 4+ quái thì cả sân đánh thẳng = thắng ngay (+254%). Chỉ 1 quái Hội AE được tấn công trực tiếp. | 600 | +20% | mạnh |
| N22 | Bàn Nhậu Thiếu Một Người | Q L3 | 1900 | 1750 | -8% | — | 1750 | -8% | ổn |

<details><summary>Chi tiết giá Bổ sung hệ cũ (expansion-01 §10)</summary>

- **N1** vô hiệu Bẫy +400; phá +50
- **N2** lấy lại 1 Phép/Bẫy của mình +300
- **N3** đối thủ tối đa 2 hiệu ứng quái/lượt +600
- **N4** 1500/1300 · vô hiệu 1 quái khi lá này còn ngửa +500
- **N5** 1500/1200 · Pendulum: bị phá thì về Extra Deck +200; +300 ATK cho cả hệ ×0.5 +120; đánh 2 lần ×0.3 +150
- **N6** 1000/1500 · Pendulum: bị phá thì về Extra Deck +200; đốt 1100 ×0.6 (nửa ATK quái thắng) +396
- **N7** 1400/1400 · Pendulum: bị phá thì về Extra Deck +200; +500/counter, chậm +420
- **N8** ½ bốc 3, ½ bốc 1 ×0.7 (chỉ khi đang thua) +560
- **N9** +2000 ATK tới hết lượt ×0.4 (LP ≤ 2000) +240
- **N10** 1200/800 · đối thủ chọn: mất 500 / đổi thế +200
- **N11** 700/500 · tìm 1 lá từ bộ +450
- **N12** phá Token/Brainrot + đốt 500 ×0.6 +510
- **N13** phá 1 lá +550; đốt 900 +540
- **N14** đốt 1000 ×0.7 +420; kích hoạt từ tay +100
- **N15** 1000/1000 · hồi sinh 1 ×0.8 +360
- **N16** 600/600 · tìm 1 lá từ bộ +450; tag chéo +100
- **N17** 100/100 · 1 lần/ván tự hồi sinh +300
- **N18** gửi 2 Toang khác tên từ bộ xuống mộ +600; không tấn công -100
- **N19** 5 token ×0.6 (đối thủ đúng 1 quái) +450
- **N20** 3000/2500 · tự triệu hồi đặc biệt (khả năng 0.2) +100; đánh mọi quái ×0.5 +400
- **N21** +300 ATK tới hết lượt ×3 +270; mọi quái đánh trực tiếp (~OTK) ×0.3 +1500
- **N22** 1000/1000 · tự triệu hồi đặc biệt (khả năng 0.5) +250

</details>

## Liên kết chéo mới (expansion-01 §10b)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| LC1 | Mèo Brainrot Lai | Fusion L6 tiếp xúc | 4250 | 3900 | -8% | — | 3900 | -8% | ổn |
| LC2 | Mèo Của Tổng Tài | Q L5 | 3000 | 3350 | +12% | — | 3350 | +12% | ổn |
| LC3 | Thực Tập Sinh Tập Đoàn | Q L3 | 1900 | 1960 | +3% | — | 1960 | +3% | ổn |
| LC4 | Brainrot Bàn Phím | Q L4 | 2500 | 2540 | +2% | Brainrot × Cà Khịa thành máy đốt theo đồng xu. Tối đa 600 sát thương mỗi lượt. | 2540 | +2% | ổn |
| LC5 | Sinh Viên Nuôi Mèo | Q L2 | 1300 | 1575 | +21% | +21% vì lá 2 sao; giữ. | 1575 | +21% | mạnh |

<details><summary>Chi tiết giá Liên kết chéo mới (expansion-01 §10b)</summary>

- **LC1** 2300/1700 · né + ½ xoá tạm 1 lá đối thủ ×1.5 +750
- **LC2** 2000/1500 · tế bằng 1 Con Sen +200; 1 token +300; 2 tag +100
- **LC3** 1000/1300 · 2 Tín chỉ ×0.7 +210; 2 tag +100
- **LC4** 1400/1200 · đốt 300 ×3 (~3 mặt ngửa / 2 lượt; "Đọc Tên Ba Lần" = 3 xu) +540
- **LC5** 700/900 · 1 Tín chỉ ×1.5 +225; Tuner cho Synchro Mèo +100; 2 tag +100

</details>

## Mở rộng 02 (PN)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| PN1 | OK. | Phép quickplay | 450 | 225 | -50% | Rất yếu (−50%). Điều kiện → "tay bạn có tối đa 1 lá khác". | 375 | -17% | yếu |
| PN2 | Đỡ Đòn Đẩy Hướng | Bẫy counter | 500 | 540 | +8% | — | 540 | +8% | ổn |
| PN3 | Tam Giác Biết Tuốt | Phép normal | 500 | 465 | -7% | — | 465 | -7% | ổn |
| PN4 | Keo Dán Mắt | Phép quickplay | 450 | 400 | -11% | — | 400 | -11% | ổn |
| PN5 | Điện Thoại Cục Gạch Bất Tử | Q L2 | 1300 | 1640 | +26% | Tường bất tử + ép đánh vào nó = khoá cả Battle Phase của bộ đánh thường (+64%). Bỏ vế ép tấn công; DEF 1000 → 500. | 1150 | -12% | ổn |
| PN6 | Cấm Sủa Bậy | Bẫy continuous | 650 | 500 | -23% | Lá tech (−23%); giữ. | 500 | -23% | yếu |
| PN7 | Rơi Não | Phép normal | 500 | 350 | -30% | Không được lấy lá có giới hạn 1 bản (nếu không thì "Chiến Tranh Meme" dùng được 2 lần). | 350 | -30% | yếu |
| PN8 | Né Cực Mạnh | Phép quickplay | 450 | 500 | +11% | — | 500 | +11% | ổn |
| PN9 | Xoá Ký Ức | Phép quickplay | 450 | 250 | -44% | Lá tech (−44%), khắc chế Phong Ấn; giữ. | 250 | -44% | RẤT YẾU |
| PN10 | Cầm Chữ L Về | Phép normal | 500 | 500 | 0% | — | 500 | 0% | ổn |
| PN11 | Vua Lì Đòn | Q L4 | 2500 | 1850 | -26% | Yếu (−26%). Cần 2 counter thay vì 3. | 2050 | -18% | yếu |
| PN12 | Thì Ra Mày Chọn Cái Chết | Q L5 | 3000 | 3025 | +1% | — | 3025 | +1% | ổn |
| PN13 | Thắt Lưng Và Dép Lào | Fusion L7 | 4845 | 4590 | -5% | Cần tag `ca-khia` (hoặc `toang`) trên chính lá Fusion thì phép "Cà khịa" mới gọi được; nếu không thì không gọi được. | 4590 | -5% | ổn |
| PN14 | Thượng Phương Bảo Kiếm | Phép equip | 500 | 550 | +10% | — | 550 | +10% | ổn |
| PN15 | Gạch Việt Nam Chất Lượng Cao | Phép equip | 500 | 1000 | +100% | +1000 → +500 ATK; đốt 500 → 300 (+100%). | 530 | +6% | ổn |
| PN16 | Mở Cửa, FBI Đây! | Bẫy normal | 550 | 400 | -27% | Lá tech (−27%); giữ. | 400 | -27% | yếu |
| PN17 | Chiến Tranh Meme | Phép normal | 500 | 900 | +80% | +80%: đã 1 bản/bộ (lá tuyệt chiêu). Kèm sửa "Rơi Não" để không lấy lại được. | 900 | +80% | RẤT MẠNH |
| PN18 | Ta Đã Tới | Q L4 | 2500 | 2300 | -8% | — | 2300 | -8% | ổn |
| PN19 | Phản Dame | Bẫy normal | 550 | 850 | +55% | Phần đối thủ nhận tối đa 1000 trong lượt (+55%). | 600 | +9% | ổn |
| PN20 | Thức Tỉnh Đê | Phép quickplay | 450 | 400 | -11% | — | 400 | -11% | ổn |
| PN21 | À Ra Thế | Q L3 | 1900 | 2000 | +5% | — | 2000 | +5% | ổn |
| PN22 | Mày Đã Kích Hoạt Bài Bẫy Của Tao! | Bẫy normal | 550 | 220 | -60% | Rất yếu (−60%). Kích hoạt khi lá úp này rời sân do hiệu ứng đối thủ (phá, trả về tay, loại bỏ): phá 1 lá đối thủ và bốc 1 lá. | 475 | -14% | ổn |
| PN23 | Bảo Vệ Chính Tả | Bẫy counter | 500 | 225 | -55% | Hẹp (−55%), cố ý: chủ yếu phạt các lá Tổng Tài tên dài. Giữ theo ý người dùng. | 225 | -55% | RẤT YẾU |
| PN24 | Giải Trừ Cấm Bài | Phép quickplay | 450 | 275 | -39% | Bỏ điều kiện "phải đang ngăn bạn": phá được mọi Phép/Bẫy Duy trì ngửa (−39%). | 440 | -2% | ổn |
| PN25 | Chống Rickroll | Phép continuous | 650 | 450 | -31% | Lá tech (−31%); giữ. | 450 | -31% | RẤT YẾU |
| PN26 | Ngươi Không Được Qua! | Bẫy continuous | 650 | 900 | +38% | 3 → 2 lượt (+38%). | 600 | -8% | ổn |
| PN27 | Lợi Thế Địa Hình | Phép continuous | 650 | 900 | +38% | −1000 → −700 ATK (+38%). | 660 | +2% | ổn |
| PN28 | Lâu Đài Tình Ái | Phép continuous | 650 | 240 | -63% | Rất yếu (−63%). 4 → 2 counter. | 480 | -26% | yếu |
| PN29 | Bạt Tai Thập Bát Chưởng | Phép normal | 500 | 690 | +38% | Trả quái Extra Deck về đã là xoá luôn; bỏ vế đốt 800 (+38%). | 450 | -10% | ổn |
| PN30 | IQ Căng Cực | Q L4 | 2500 | 2300 | -8% | — | 2300 | -8% | ổn |
| PN31 | Lưu Về Máy | Phép continuous | 650 | 375 | -42% | Rất yếu (−42%). Khi kích hoạt: đặt 2 Tín chỉ. | 675 | +4% | ổn |

<details><summary>Chi tiết giá Mở rộng 02 (PN)</summary>

- **PN1** vô hiệu 1 hiệu ứng bất kỳ ×0.3 (tay không còn lá nào khác) +225
- **PN2** đổi mục tiêu sang lá đối thủ ×0.6 +540
- **PN3** xem tay đối thủ +150; đối thủ bỏ 1 lá ×0.7 (nếu có Phép) +315
- **PN4** 1 quái không tấn công 2 lượt +400
- **PN5** 500/1000 · không bao giờ chết do chiến đấu +400; khiêu khích (taunt) ×0.8 +240
- **PN6** khoá hiệu ứng quái trên tay +500
- **PN7** lấy 1 lá từ mộ/Extra +350
- **PN8** vô hiệu đòn tấn công +300; bốc 1 ×0.5 +200
- **PN9** đối thủ đổi 1 lá ngẫu nhiên trên tay +250
- **PN10** đốt 1000 ×0.5 +300; token chiếm ô đối thủ +200
- **PN11** 100/2900 · 3 counter → 3000 ATK, đánh thẳng (chậm) +300
- **PN12** 2000/1000 · +1500 ATK lâu dài ×0.5 (chỉ khi bị đánh) +525
- **PN13** 2600/1800 · phá 1 lá +550; đốt 900 +540
- **PN14** phá 1 lá +550
- **PN15** +1000 ATK lâu dài +700; đốt 500 +300
- **PN16** giữ lá đối thủ vừa tìm tới End Phase +400
- **PN17** phá mọi quái (đối thủ thường nhiều hơn) +900
- **PN18** 1700/600 · khoá Bẫy khi tấn công lượt này +300
- **PN19** chia đôi mọi sát thương chiến đấu cả lượt +850
- **PN20** +500 ATK tới hết lượt ×2 +300; vô hiệu hiệu ứng giảm ATK +100
- **PN21** 1100/1300 · xem mọi lá úp đối thủ +250
- **PN22** phá 1 lá ×0.4 +220
- **PN23** vô hiệu 1 hiệu ứng bất kỳ ×0.3 (chỉ tên ≥8 chữ) +225
- **PN24** vô hiệu + phá Duy trì đang khoá bạn ×0.5 +275
- **PN25** miễn Rickroll +50; vô hiệu 1 Bẫy Thường +400
- **PN26** vô hiệu đòn tấn công ×3 +900
- **PN27** quái tấn công −1000 (lần đầu mỗi lượt) ×3 +900
- **PN28** gọi 1 quái từ bộ ×0.4 (cần 4 lần Tribute Summon) +240
- **PN29** trả 1 lá về tay +450; đốt 800 ×0.5 +240
- **PN30** 1600/1000 · bốc 1 ×0.5 +200
- **PN31** 1 Tín chỉ ×2.5 +375

</details>

## Mở rộng 03 — nhân vật có bản quyền (CP)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| CP1 | Pikachu Ngạc Nhiên | Q L3 | 1900 | 2160 | +14% | Phiên dedup đã đổi hiệu ứng (không còn phá quái); điểm tính theo bản mới. | 2160 | +14% | ổn |
| CP2 | BọT bIểN cHế NhẠo | Phép quickplay | 450 | 720 | +60% | Dội lại tối đa 1000 sát thương; chỉ hiệu ứng gây sát thương (không tính trả LP làm chi phí). Không có trần thì "Báo thủ vô đối" (1500) thành vũ khí của bên kia. | 480 | +7% | ổn |
| CP3 | Trí Tưởng Tượng | Phép normal | 500 | 800 | +60% | Chép nguyên chỉ số = thêm 1 quái 2500–3000 ATK từ 1 lá (+60%). Token cùng sao nhưng ATK/DEF bằng **một nửa**. | 600 | +20% | mạnh |
| CP4 | Mình Wumbo, Bạn Wumbo | Phép quickplay | 450 | 540 | +20% | +20%: chỉ 1 lượt; chấp nhận. | 540 | +20% | mạnh |
| CP5 | Mực Ngồi Cửa Sổ | Q L4 | 2500 | 2580 | +3% | — | 2580 | +3% | ổn |
| CP6 | Mực Đẹp Trai | Q L6 | 3400 | 3450 | +1% | **Hiệu ứng thừa:** quái 6 sao vốn chỉ cần 1 vật tế. Đổi thành 7 sao (giữ chỉ số) để "chỉ với 1 vật tế" có tác dụng. | 3950 | +4% | ổn |
| CP7 | Ông Cua Bối Rối | Q L2 | 1300 | 1300 | 0% | — | 1300 | 0% | ổn |
| CP8 | Búng Tay | Phép normal | 500 | 600 | +20% | +20%: đã 1 bản/bộ. Toang và Hội AE hưởng lợi khi bị phá; theo dõi. | 600 | +20% | mạnh |
| CP9 | Cân Bằng Hoàn Hảo | Phép normal | 500 | 900 | +80% | Đã áp (54fd704): bản cân bằng **số lá trên tay**, bỏ tối đa 2 lá, cần ≥1 quái và ≥1 lá khác trên tay, 1 bản/bộ. Bản chưa giới hạn là +170% (đối thủ bỏ tới 4). Còn +80%: chấp nhận vì là tuyệt chiêu 1 bản. | 900 | +80% | RẤT MẠNH |
| CP10 | Mày Làm Gì Trong Đầm Lầy Của Tao?! | Phép field | 650 | 850 | +31% | −500 → −400 ATK (+31%). | 700 | +8% | ổn |
| CP11 | Chằn Tinh Có Nhiều Lớp | Q L7 | 3800 | 4700 | +24% | 2700/2300 → 2500/2000 (+24%). | 4350 | +14% | ổn |
| CP12 | Big Chungus | Q L4 | 2500 | 1800 | -28% | **Hiệu ứng chết:** không có quái Xyz hạng 8 nào (cao nhất R6). Đổi thành: "khi Xyz Summon quái Hội AE, lá này được tính là 2 nguyên liệu". | 2200 | -12% | ổn |
| CP13 | Feels Good Man | Q L4 | 2500 | 2338 | -6% | — | 2338 | -6% | ổn |
| CP14 | Ếch Buồn | Q L1 | 700 | 615 | -12% | — | 615 | -12% | ổn |
| CP15 | Nhưng Đó Không Phải Việc Của Tôi | Phép continuous | 650 | 410 | -37% | Ghi rõ "mất LP vì hiệu ứng của chính họ" **gồm cả trả LP làm chi phí** (Skill issue, Gáy sớm, Thẻ Đen, Ký Séc…); nếu không thì gần như không bao giờ kích hoạt. Vẫn yếu: lá tech. | 530 | -18% | yếu |
| CP16 | Mèo Cau Có | Q L3 | 1900 | 2425 | +28% | Vô hiệu Phép lặp mỗi lượt trên quái 3 sao (+28%). 900/1500 → 800/1000. | 2075 | +9% | ổn |
| CP17 | Mèo Cầu Vồng Bánh Quy | Q L3 | 1900 | 2100 | +11% | — | 2100 | +11% | ổn |
| CP18 | Mèo Tom Cười Nham Hiểm | Q L4 | 2500 | 2700 | +8% | Không giới hạn: vô hiệu mọi đòn đánh vào quái Mèo = khoá Battle Phase đối thủ. Thêm 1 lần/lượt. | 2550 | +2% | ổn |
| CP19 | Kẻ Giả Mạo Chui Ống Thông Gió | Bẫy normal | 550 | 330 | -40% | Lá tech (−40%), khắc chế Toang; giữ. | 330 | -40% | RẤT YẾU |
| CP20 | Phản Đối! | Bẫy counter | 500 | 450 | -10% | — | 450 | -10% | ổn |
| CP21 | Người Nhện Chỉ Tay Nhau | Q L4 | 2500 | 2940 | +18% | 1 lần triệu hồi thường ra 2 quái 4 sao = Xyz hạng 4 ngay (+18%). 1400/1400 → 1200/1200; hiệu ứng gọi bản sao 1 lần/lượt theo tên. | 2640 | +6% | ổn |

<details><summary>Chi tiết giá Mở rộng 03 — nhân vật có bản quyền (CP)</summary>

- **CP1** 1000/1000 · quái đã phá nó −1000 ATK lâu dài ×0.6 (phải chết trong chiến đấu) +420; bốc 1 ×0.6 +240
- **CP2** dội lại 1 hiệu ứng đốt của đối thủ (không trần; ~1200 khi gặp bộ đốt) +720
- **CP3** token cùng sao/ATK/DEF với quái mạnh nhất của mình +800
- **CP4** Hội AE +100/quái trên sân (~+600 × 3 quái) tới hết lượt +540
- **CP5** 1500/1500 · +1000 ATK và không chết do chiến đấu ×0.3 (đối thủ ≥4 quái) +330
- **CP6** 2300/1700 · "Tribute Summon chỉ với 1 vật tế" (6 sao vốn chỉ cần 1) +0; không bị chọn làm mục tiêu +300
- **CP7** 700/700 · tự triệu hồi đặc biệt (khả năng 0.5) +250
- **CP8** mỗi bên mất nửa số quái (ngẫu nhiên); dùng khi đối thủ đông hơn +600
- **CP9** đối thủ bỏ 2 lá +900
- **CP10** quái đối thủ triệu hồi đặc biệt −500 ATK (lâu dài) +750; đối thủ không dùng Phép Sân +100
- **CP11** 2700/2300 · tế 1 khi có Phép Sân Đầm Lầy ×0.5 +250; 1 lần/lượt mất 700 ATK thay vì bị phá +600
- **CP12** 1200/1200 · tính là 8 sao cho Xyz — kho bài không có Xyz hạng 8 +0
- **CP13** 1600/1100 · hồi 500 LP ×1.5 +188
- **CP14** 200/200 · tìm 1 lá từ bộ ×0.7 +315
- **CP15** miễn sát thương "cả hai người chơi" +50; bốc 1 ×0.9 (khi đối thủ tự mất LP; ~30% lượt × 3) +360
- **CP16** 900/1500 · Nhanh: tự né + vô hiệu Phép ×1.5 +675; tag chéo +100
- **CP17** 1000/1000 · đánh trực tiếp +400; tự né sau khi đánh +200
- **CP18** 1600/1000 · vô hiệu đòn tấn công ×2 (không giới hạn lượt) +600
- **CP19** loại bỏ quái hồi sinh ×0.6 +330
- **CP20** vô hiệu 1 hiệu ứng bất kỳ ×0.6 (chain ≥2 khâu) +450
- **CP21** 1400/1400 · gọi 1 quái từ bộ +600; không bị chọn làm mục tiêu ×0.8 +240

</details>

## Mở rộng 03 — người thật (RP) và concert (CQ)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| RP1 | Cần Cù Thì Bù Siêng Năng | Phép normal | 500 | 620 | +24% | 2 → 1 Tín chỉ (+24%). | 470 | -6% | ổn |
| RP2 | Bánh Mì Kẹp Phô Mai Lễ Hội VIP | Phép normal | 500 | 385 | -23% | Phiên dedup đổi (20d4d5b): lấy lại chính quái Toang thay vì bốc 1. Hơi yếu (−23%) vì chỉ quái Toang mới tính; chấp nhận, có "1 lá/lượt". | 385 | -23% | yếu |
| RP3 | Ngồi Chờ Một Mình | Q L4 | 2500 | 2320 | -7% | — | 2320 | -7% | ổn |
| RP4 | Bảnh Ơi | Q L4 | 2500 | 2500 | 0% | Phiên dedup đổi hiệu ứng (437cad9). | 2500 | 0% | ổn |
| RP5 | Cháo Gà Nguyên Lông | Phép normal | 500 | 375 | -25% | Yếu (−25%). Thay vế hồi 500 LP: nếu quái bỏ đi là quái Toang, gửi thêm 1 quái Toang từ bộ xuống mộ. | 390 | -22% | yếu |
| RP6 | Bugatti Màu Gì? | Phép normal | 500 | 230 | -54% | Rất yếu (−44%). Bỏ vế cho đối thủ huỷ việc bốc bài. Vẫn −30%: lá thay thế chính nó, giữ cho vui. | 350 | -30% | yếu |
| RP7 | Ảnh Thẻ Đẹp Trai Nhất Đồn | Q L4 | 2500 | 2550 | +2% | — | 2550 | +2% | ổn |
| RP8 | Giọng Trầm Bất Thường | Phép quickplay | 450 | 300 | -33% | Lá tech (−33%). Rủi ro combo: mượn tên làm nguyên liệu chỉ định ("Thì?" cho "Thì? :)", "Uno Reverse" cho Lật Kèo Vương). Theo dõi; nếu thành vấn đề thì thêm "không dùng tên mượn cho nguyên liệu". | 300 | -33% | RẤT YẾU |
| RP9 | Cười Mỉm Và Im Lặng | Q L3 | 1900 | 2050 | +8% | Phiên dedup đổi hiệu ứng (437cad9). | 2050 | +8% | ổn |
| RP10 | Bán Cho Tôi Cây Bút Này | Phép normal | 500 | 800 | +60% | Vế nào cũng là +1 lá sạch (+60%). Đổi vế thứ hai thành "bạn bốc 2 lá rồi bỏ 1 lá"; đối thủ sẽ chọn vế đó. | 500 | 0% | ổn |
| CQ1 | Concert quốc gia | Phép normal | 500 | 210 | -58% | Token 1 sao vô dụng cho Xyz (không có hạng 1) trong khi lượt đó chỉ được ra Xyz; sang lượt sau lại thành 2–3 nguyên liệu Link miễn phí. Đổi: token 3 sao (như "Thằng bạn"), không thể dùng làm nguyên liệu Link. | 420 | -16% | yếu |

<details><summary>Chi tiết giá Mở rộng 03 — người thật (RP) và concert (CQ)</summary>

- **RP1** 2 Tín chỉ +300; bốc 1 ×0.8 +320
- **RP2** gửi 1 lá trên cùng bộ của mình xuống mộ (nhiên liệu) +150; lấy lại chính quái Toang vừa gửi ×0.4 (~40% là quái Toang) +160; hồi 500 LP ×0.6 +75
- **RP3** 1200/1600 · bốc 1 ×0.8 (~40% lượt × 2) +320
- **RP4** 1600/1200 · 1 quái Hội AE khác thành 4 sao tới hết lượt (mở Xyz hạng 4) +300
- **RP5** bỏ 1 quái (với Toang là nhiên liệu) -100; bốc 1 +400; hồi 500 LP ×0.6 +75
- **RP6** cho xem 1 quái Tổng Tài -50; bốc 1 ×0.7 (đối thủ huỷ được bằng cách lật 1 lá úp) +280
- **RP7** 1700/1100 · quái ATK ≤ lá này không đánh được nó +300
- **RP8** mượn tên 1 quái trên sân tới hết lượt +300
- **RP9** 1100/1300 · bị nhắm: về thủ + bốc 1 ×0.6000000000000001 (1 lần/lượt, khi bị nhắm) +300
- **RP10** đối thủ chọn: đưa bạn 1 lá ngẫu nhiên / bạn bốc 2 (cả hai ≈ +2 lá chênh lệch) +800
- **CQ1** 2 token ×0.7 (token 1 sao, không có Xyz hạng 1) +210

</details>

## Mở rộng 04 — Túi Thần Kỳ (Doraemon)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| DO1 | "Doraemon Ơi!" | Q L2 | 1300 | 922 | -29% | Yếu (−29%): chỉ tìm bài khi bị nhắm. Thêm "khi được triệu hồi thường" vào điều kiện (chung giới hạn 1 lần/lượt). | 1125 | -13% | ổn |
| DO2 | Doraemon Lục Túi | Q L4 | 2500 | 2565 | +3% | — | 2565 | +3% | ổn |
| DO3 | Nobita Ngủ Trong 0,93 Giây | Q L1 | 700 | 1150 | +64% | Tường bất tử trên lá 1 sao (+64%). Chỉ không bị phá bởi chiến đấu **1 lần/lượt**; DEF 1200 → 1000. Vẫn +29% vì ngân sách 1 sao nhỏ. | 900 | +29% | mạnh |
| DO4 | "Của Mày Là Của Tao" | Q L5 | 3000 | 3150 | +5% | Gặp "Hợp Đồng Hôn Nhân" thì cướp luôn quái đang bị mượn; theo dõi. | 3150 | +5% | ổn |
| DO5 | Buổi Hoà Nhạc Của Chaien | Phép normal | 500 | 500 | 0% | — | 500 | 0% | ổn |
| DO6 | Xeko Khoe Đồ Chơi Mới | Q L3 | 1900 | 1820 | -4% | Phiên dedup đổi hiệu ứng (437cad9). | 1820 | -4% | ổn |
| DO7 | Cánh Cửa Thần Kỳ | Phép quickplay | 450 | 600 | +33% | Gọi quái từ bộ ở tốc độ Phép Nhanh (+33%). Đổi thành Phép Thường. Vẫn +20%: lá trụ của mini-hệ. | 600 | +20% | mạnh |
| DO8 | Chong Chóng Tre | Phép equip | 500 | 600 | +20% | +20%: chấp nhận. | 600 | +20% | mạnh |
| DO9 | Bánh Mì Trí Nhớ | Phép normal | 500 | 550 | +10% | — | 550 | +10% | ổn |
| DO10 | Cỗ Máy Thời Gian | Phép normal | 500 | 450 | -10% | — | 450 | -10% | ổn |
| DO11 | Đèn Pin Thu Nhỏ | Phép quickplay | 450 | 400 | -11% | — | 400 | -11% | ổn |
| DO12 | Bánh Rán | Phép equip | 500 | 686 | +37% | +800 → +500 ATK (+37%). | 476 | -5% | ổn |
| DO-E1 | Nhóm Bạn Phố Nobita | Link-3 | 3300 | 2950 | -11% | — | 2950 | -11% | ổn |

<details><summary>Chi tiết giá Mở rộng 04 — Túi Thần Kỳ (Doraemon)</summary>

- **DO1** 300/300 · tìm 1 lá từ bộ ×1.0499999999999998 (khi bị nhắm, 1 lần/lượt) +472
- **DO2** 1500/1500 · lật 1: Bảo Bối lên tay (~40%), không thì xuống mộ ×1.5 +315
- **DO3** thế thủ không bao giờ chết do chiến đấu +400; hồi 300 LP ×2 +150
- **DO4** 2100/1500 · cướp 1 Phép Duy trì/Trang bị ×0.5 +300
- **DO5** mọi quái về thế thủ, đối thủ không đổi thế lượt này +500
- **DO6** 1000/1000 · không bị chọn tấn công ×0.4 +120; gọi "Của Mày Là Của Tao" (5 sao) từ tay miễn phí ×0.4 (nếu có trên tay) +200
- **DO7** gọi 1 quái từ bộ +600
- **DO8** đánh trực tiếp, nửa sát thương (~2 lượt) +600
- **DO9** bốc 2, trả 1 lên đầu bộ +550
- **DO10** bốc 1 +400; xáo 3 lá mộ vào bộ +50
- **DO11** +1000 ATK tới hết lượt +300; coi là 1 sao +100
- **DO12** +800 ATK lâu dài +560; Lục Túi dùng 2 lần/lượt ×0.4 +126
- **DO-E1** 2200/LINK · tìm 1 Bảo Bối từ bộ/mộ +450; quái doraemon được chỉ tới miễn phá bởi hiệu ứng đối thủ +300

</details>

## Mở rộng 04 — nhân vật có bản quyền đợt 2 (CP22–CP48)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| CP22 | Chân Lý Chỉ Có Một | Phép quickplay | 450 | 370 | -18% | Hơi yếu (−18%); Phép Nhanh rẻ, giữ. | 370 | -18% | yếu |
| CP23 | Thần Chết Học Sinh Tiểu Học | Q L3 | 1900 | 2080 | +9% | — | 2080 | +9% | ổn |
| CP24 | Ảnh Phân Thân | Phép quickplay | 450 | 250 | -44% | Phiên dedup đổi hiệu ứng (437cad9). Lá tech (−44%), cần token sẵn; giữ. | 250 | -44% | RẤT YẾU |
| CP25 | Chạy Kiểu Naruto | Phép quickplay | 450 | 250 | -44% | Yếu (−44%). +500 → +1000 ATK. | 400 | -11% | ổn |
| CP26 | Thuật Thuyết Giáo | Phép normal | 500 | 500 | 0% | — | 500 | 0% | ổn |
| CP27 | Điệu Nhảy Hợp Thể | Phép fusion | 700 | 400 | -43% | Điểm thấp nhưng rủi ro là **mở Fusion cho mọi hệ** (Brainrot vat+do 4 sao, Thì? Max cấp, Anti-fan cứng, Thắt Lưng Và Dép Lào, Cặp Đôi Ngôn Tình). Thêm: "lượt này bạn chỉ có thể triệu hồi đặc biệt từ Extra Deck quái Fusion" và mỗi lượt 1 lá có tên này. Không cần ràng buộc cùng hệ (nguyên liệu cùng sao đã chặn "Thì? :)" 4+1 sao và Lật Kèo Vương 5+7 sao). | 350 | -50% | RẤT YẾU |
| CP28 | Đậu Thần | Phép quickplay | 450 | 400 | -11% | — | 400 | -11% | ổn |
| CP29 | Kiếm Sĩ Lạc Đường | Q L5 | 3000 | 2600 | -13% | — | 2600 | -13% | ổn |
| CP30 | Mr. Bean Chép Bài | Q L3 | 1900 | 1860 | -2% | — | 1860 | -2% | ổn |
| CP31 | Banana! | Phép normal | 500 | 450 | -10% | 3 token = 3 vật tế cho Tổng Tài / 3 nguyên liệu Xyz hạng 1 (không có); giữ. | 450 | -10% | ổn |
| CP32 | Đèn Đỏ Đèn Xanh | Phép continuous | 650 | 825 | +27% | Phá quái đối thủ mỗi lượt 50% (+27%). Sấp: vô hiệu đòn tấn công và đổi quái đó sang thế thủ (thay vì phá). | 675 | +4% | ổn |
| CP33 | Kẹo Đường Dalgona | Phép normal | 500 | 162 | -68% | Phiên dedup đổi (437cad9), nhưng bản mới rất yếu (−68%): nửa số lần mất lá mà không được gì. Thêm: "Dù đúng hay sai, sau đó bạn bốc 1 lá." | 562 | +12% | ổn |
| CP34 | "Tôi Có Thể Làm Cả Ngày" | Q L4 | 2500 | 2630 | +5% | Phiên dedup đổi hiệu ứng (437cad9); đề xuất hạ DEF trước đó không còn cần. | 2630 | +5% | ổn |
| CP35 | Avengers, Tập Kết! | Phép normal | 500 | 700 | +40% | Phiên dedup đổi (437cad9) thành lấy 2 quái từ mộ: +40%. Thêm 1 quái; nếu bạn không điều khiển quái, thêm tối đa 2. | 525 | +5% | ổn |
| CP36 | Cú Tát Của Người Dơi | Bẫy counter | 500 | 600 | +20% | +20%: lá khắc chế Cà Khịa; chấp nhận. | 600 | +20% | mạnh |
| CP37 | Chúng Ta Sống Trong Một Xã Hội | Phép continuous | 650 | 450 | -31% | Yếu (−31%). Tính cả khi bị phá bởi chiến đấu. | 720 | +11% | ổn |
| CP38 | Ta Chọn Ngươi! | Phép normal | 500 | 300 | -40% | Yếu (−40%) có chủ đích: lá gọi quái chung cho mọi hệ dễ thành mắt xích combo. | 300 | -40% | RẤT YẾU |
| CP39 | Vịt Đau Đầu | Q L2 | 1300 | 1360 | +5% | — | 1360 | +5% | ổn |
| CP40 | Lại Thất Bại Rồi! | Bẫy normal | 550 | 300 | -45% | Yếu (−45%). Đổi thành Bẫy Duy trì, 1 lần/lượt. | 600 | -8% | ổn |
| CP41 | Ánh Mắt Tử Thần Của Em Trai Thợ Ống Nước | Q L4 | 2500 | 2500 | 0% | — | 2500 | 0% | ổn |
| CP42 | "Nah, I'd Win" | Phép quickplay | 450 | 150 | -67% | Rất yếu (−67%). Ở End Phase: ATK quái đó còn một nửa ("bị chém đôi") thay vì gửi xuống mộ. | 350 | -22% | yếu |
| CP43 | Bành Trướng Lãnh Địa | Phép field | 650 | 860 | +32% | Khoá hand trap cả lượt + tăng ATK lâu dài (+32%). Bỏ vế +200 ATK. | 700 | +8% | ổn |
| CP44 | Lùi Vào Bụi Cây | Phép quickplay | 450 | 300 | -33% | Lá tech (−33%); giữ. | 300 | -33% | RẤT YẾU |
| CP45 | Wubba Lubba Dub Dub | Phép normal | 500 | 350 | -30% | Yếu (−30%). Ngưỡng 2000 → 1000 sát thương. | 463 | -7% | ổn |
| CP46 | Gấu Mặc Vest | Q L4 | 2500 | 2480 | -1% | — | 2480 | -1% | ổn |
| CP47 | Vài Tiếng Sau… | Phép quickplay | 450 | 300 | -33% | Phiên dedup đổi hiệu ứng (437cad9). Lá tech (−33%): mạnh khi ghép Stonks, Ván này tui gánh, Aura Farming, Hợp Đồng Hôn Nhân; giữ, theo dõi. | 300 | -33% | RẤT YẾU |
| CP48 | Ôi Không… | Bẫy normal | 550 | 850 | +55% | Khi bị đánh trực tiếp bạn thường không có quái, nên vế "phá 1 quái của bạn" không tốn gì (+55%). Đổi: phá quái đó, rồi **bạn** nhận 1000 sát thương (đối thủ không nhận). | 600 | +9% | ổn |

<details><summary>Chi tiết giá Mở rộng 04 — nhân vật có bản quyền đợt 2 (CP22–CP48)</summary>

- **CP22** xem 1 lá úp +150; phá 1 lá ×0.4 (nếu là Bẫy) +220
- **CP23** 1000/1200 · bốc 1/quái bị phá lượt này, tối đa 2 (~1.2) +480
- **CP24** 1 token mượn tên + sao quái Hội AE (nguyên liệu Xyz) +250
- **CP25** +500 ATK tới hết lượt +150; miễn Bẫy chọn mục tiêu +100
- **CP26** khoá 1 quái về thủ tới hết lượt kế đối thủ +500
- **CP27** Dung hợp cho mọi hệ (nguyên liệu cùng sao) +400
- **CP28** hồi 1000 LP +250; xoá giảm chỉ số +150
- **CP29** 2300/1200 · đối thủ chọn mục tiêu tấn công -300
- **CP30** 1000/1000 · xem tay đối thủ +150; gọi thêm 1 quái từ tay ×0.6 +210
- **CP31** 3 token +450
- **CP32** phá 1 lá ×1.5 (½ phá quái tấn công đầu tiên, ~3 lượt) +825
- **CP33** đoán đúng loại (~50%): thêm lá đó +225; đoán sai: mất 500 LP -63
- **CP34** 1500/1700 · +800 ATK lâu dài ×0.5 (khi đang thua, ½ chênh lệch LP, tối đa +1000) +280
- **CP35** lấy 2 lá từ mộ/Extra +700
- **CP36** vô hiệu 1 lá đốt ×0.5 +300; đốt 500 +300
- **CP37** đốt 500 ×1.5 (chỉ khi bị đối thủ phá bằng hiệu ứng) +450
- **CP38** gọi thêm 1 quái từ tay +350; không tấn công -50
- **CP39** 600/800 · đối thủ bỏ 1 lá ×0.8 +360
- **CP40** quái Toang chết trận về tay +300
- **CP41** 1600/1200 · đổi thế 1 quái ×1.5 +300
- **CP42** thắng 1 trận đấu với quái mạnh hơn +550; mất quái đó ở End Phase -400
- **CP43** phá mọi Phép Sân khác +200; khoá hiệu ứng quái đối thủ lượt kích hoạt +500; +200 ATK cho cả hệ +160
- **CP44** úp lại 1 quái của mình (né + dùng lại hiệu ứng Lật) +300
- **CP45** tìm 1 lá từ bộ ×0.5 (nhận ≥2000 sát thương lượt trước) +225; hồi 500 LP +125
- **CP46** 1400/1400 · +1000 ATK lâu dài ×0.4 +280; tag chéo +100
- **CP47** +2 counter hoặc cho 1 lá có thời hạn hết hạn ngay +300
- **CP48** chặn đòn trực tiếp bằng cách phá quái tấn công +850

</details>

## Mở rộng 05 — trend cuối 11/2026 (TN)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| TN1 | Ở Thị Trấn Này Ai Cũng Đi Quẩy Trừ Tôi | Q L3 | 1900 | 2038 | +7% | Phiên dedup đổi (28e7536): bỏ +1500 ATK, thành lá tìm Hội AE 3 sao. Combo cũ với "Huss Huss Huss" (2800 ATK, đánh 2 lần) không còn. | 2038 | +7% | ổn |
| TN2 | Huss Huss Huss | Phép quickplay | 450 | 390 | -13% | — | 390 | -13% | ổn |
| TN3 | Lucia Will Appreciate This | Phép continuous | 650 | 480 | -26% | Yếu (−26%), chậm. Cần 2 counter thay vì 3. | 640 | -2% | ổn |
| TN4 | Đám Tang Giả Để Nghỉ Làm Chơi GTA 6 | Phép normal | 500 | 650 | +30% | **Lỗi luật:** quái Pendulum Lật Kèo rời sân thì về Extra Deck ngửa, không vào mộ, nên vế "triệu hồi từ mộ" thất bại với gần như cả hệ Lật Kèo. Sửa: "triệu hồi đặc biệt quái đó từ mộ hoặc Extra Deck ngửa". +30%: chấp nhận vì quái biến mất trọn 1 lượt (không chặn, không làm nguyên liệu). | 650 | +30% | mạnh |
| TN5 | What Was General Grant Doing On The Thermostat? | Bẫy continuous | 650 | 1000 | +54% | Quái ≤2 sao bất tử + né mục tiêu = tường vĩnh viễn (+54%); ghép "Burbaloni Luliloli" (đối thủ không được đánh quái Brainrot khác) hoặc "Nobita Ngủ" là khoá Battle Phase. Chỉ "không bị phá bởi **hiệu ứng**" (vẫn chết khi chiến đấu). | 700 | +8% | ổn |
| TN6 | I Got So Mad | Phép quickplay | 450 | 305 | -32% | Yếu (−32%). Sấp: 100 → 500 sát thương. | 425 | -6% | ổn |
| TN8 | Remember November 2026 Is Coming | Phép continuous | 650 | 245 | -62% | Rất yếu (−62%). Lấy lại ở Standby thứ **2**, được chọn tối đa **2** lá trong mộ. | 560 | -14% | ổn |
| TN9 | Hôn Mê Sau Bữa Tối Lễ Tạ Ơn | Q L4 | 2500 | 2375 | -5% | Phiên dedup đổi hiệu ứng (28e7536). | 2375 | -5% | ổn |
| TN10 | Sơn Tùng Cũng Phải Xuống Đường Marketing Nhạc | Phép normal | 500 | 250 | -50% | Phiên dedup đổi (28e7536): không còn gọi quái, nên đề xuất cũ bỏ. Bản mới rất yếu (−50%): mất 1 lá, công khai tay, chỉ để "bốc trước" 1 quái. Bỏ vế cho xem tay; đặt lá đó lên đầu bộ rồi bốc 1 lá. | 450 | -10% | ổn |
| TN11 | Được Rồi Đi Thôi | Phép quickplay | 450 | 400 | -11% | Phiên dedup đổi hiệu ứng (28e7536); đề xuất +500 ATK cũ bỏ. | 400 | -11% | ổn |
| TN12 | Một Ngày Trăm Họ, Một Đời Đôi Ta | Phép quickplay | 450 | 225 | -50% | Rất yếu (−50%). Quái còn lại cũng không bị phá cho tới hết lượt đó. | 425 | -6% | ổn |
| TN13 | Thả Tim Bằng Cơ Bắp | Q L4 | 2500 | 2413 | -3% | — | 2413 | -3% | ổn |
| TN14 | Khoe Profile Trong Một Bức Ảnh | Phép normal | 500 | 400 | -20% | **Rủi ro bộ Phong Ấn:** 5 mảnh đều 1 sao, nên cho xem 1 mảnh là tìm được mảnh khác (3 bản = tìm 3 mảnh). Thêm: không thể thêm lá có giới hạn 1 bản; mỗi lượt 1 lá có tên này. Điểm thấp nhưng sửa vì combo, không vì điểm. | 400 | -20% | yếu |
| TN15 | Philomena Cunk Hỏi | Bẫy counter | 500 | 750 | +50% | Vế nào cũng có lợi (+50%). Thêm chi phí trả 1000 LP; giữ hai vế. | 500 | 0% | ổn |

<details><summary>Chi tiết giá Mở rộng 05 — trend cuối 11/2026 (TN)</summary>

- **TN1** 1000/1200 · tìm 1 lá từ bộ ×0.75 (chỉ khi là quái duy nhất, 1 lần/lượt) +338; tag chéo +100
- **TN2** +300 ATK tới hết lượt ×3 +270; TN1 đánh 2 lần ×0.2 +120
- **TN3** bốc 2 ×0.6 (cần 3 lượt dùng Phép Thường) +480
- **TN4** né 1 lượt + nhiên liệu mộ +150; hồi sinh 1 +450; +500 ATK +50
- **TN5** không bị chọn làm mục tiêu +300; không bị phá (cả chiến đấu lẫn hiệu ứng), lâu dài +700
- **TN6** đồng xu: phá 1 lá / đốt 100 +305
- **TN8** lấy 1 lá từ mộ/Extra ×0.7 (chậm 3 lượt) +245
- **TN9** 1200/2000 · không đánh lượt ra sân -50; quái đánh vào nó bị cấm đánh lượt sau ×0.75 +225
- **TN10** công khai tay -100; đặt 1 quái chọn từ bộ lên đầu bộ (= bốc nó lượt sau) +350
- **TN11** Battle Phase thứ hai cho quái Hội AE chưa đánh (vd. vừa Xyz ở Main 2) +400
- **TN12** +1000 ATK cho quái còn lại ×0.5 +225
- **TN13** 1700/900 · trả 500: +1000 ATK tới hết lượt ×1.5 +263
- **TN14** cho xem 1 quái -50; tìm 1 lá từ bộ +450
- **TN15** đối thủ chọn: tự vô hiệu (750) / bạn bốc 2 (800) → ≥750 +750

</details>

## Mở rộng 06 — Pinterest (PT)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| PT1 | Thần Ngu Dốt | Q L2 | 1300 | 1450 | +12% | — | 1450 | +12% | ổn |
| PT2 | Tạ Ơn Hoàng Thượng | Phép quickplay | 450 | 455 | +1% | — | 455 | +1% | ổn |
| PT3 | Thần Lĩnh Chỉ | Q L3 | 1900 | 2050 | +8% | — | 2050 | +8% | ổn |
| PT4 | Mèo Thỉnh Kinh | Q L3 | 1900 | 1525 | -20% | Hơi yếu (−20%): Tuner của mini-bộ 4 lá; giữ. | 1525 | -20% | yếu |
| PT5 | Thí Chủ Né Ra | Bẫy normal | 550 | 340 | -38% | Yếu (−38%): ít quái đáng sợ có ATK ≤1500. Ngưỡng 1500 → 1900. | 510 | -7% | ổn |
| PT6 | Siêu Bá Khí | Q L4 | 2500 | 2500 | 0% | — | 2500 | 0% | ổn |
| PT7 | Cảnh Tượng Thực Tế Khi Đi Học | Phép continuous | 650 | 225 | -65% | Rất yếu (−65%). Mỗi Standby đặt 1 Tín chỉ; nếu đối thủ điều khiển nhiều quái hơn thì đặt 2. | 675 | +4% | ổn |
| PT8 | Tôi Bị Ngu, Đừng Bắt Tôi Làm Gì | Q L3 | 1900 | 1100 | -42% | Lá tech (−42%): tường + khắc chế bỏ bài (Còn cái nịt, Tam Giác Biết Tuốt); giữ. | 1100 | -42% | RẤT YẾU |
| PT9 | Làm Ơn Đừng Làm Vậy | Bẫy counter | 500 | 50 | -90% | Rất yếu (−90%): trả 1000 LP cho lá rất hẹp. Bỏ chi phí, và phá luôn lá đó. Vẫn yếu: lá tech chống phá hàng loạt. | 320 | -36% | RẤT YẾU |
| PT10 | Hiểu Rồi! Đừng Nói Nữa | Bẫy continuous | 650 | 400 | -38% | Phiên dedup đổi (e1ac871) sang khoá theo tên lá trong mộ; bản mới yếu (−38%) vì chỉ khoá được lá đối thủ đã dùng hết 1 bản. Cho phép tuyên bố tên 1 lá trong mộ **hoặc ngửa trên sân** của đối thủ. | 550 | -15% | ổn |
| PT11 | Nước Đi Hay Đấy | Bẫy normal | 550 | 270 | -51% | Rất yếu (−51%). Đổi thành Bẫy Duy trì, 1 lần/lượt. | 540 | -17% | yếu |
| PT12 | Ghi Âm Thử Giọng Hát Của Mình Xong Đem Ra Nghe | Phép normal | 500 | 675 | +35% | Gần như "bốc 2" miễn phí (+35%), lại là máy đào bài cho bộ Phong Ấn. Tự nhận 500 → 1000 sát thương; mỗi lượt 1 lá có tên này. | 550 | +10% | ổn |
| PT13 | Uống Miếng Nước Đi Rồi Sủa Tiếp | Bẫy normal | 550 | 270 | -51% | Phiên dedup đổi (e1ac871) thành +1000 ATK; bản mới rất yếu (−51%): bẫy 1 lần, điều kiện hẹp. Thêm: "rồi bạn bốc 1 lá". | 510 | -7% | ổn |
| PT14 | Đùa Tí, Làm Gì Căng | Phép quickplay | 450 | 500 | +11% | Không quá mạnh (+11%): quái vẫn bị phá trong chiến đấu, chỉ chặn sát thương, và áp cho cả hai bên. Giữ. | 500 | +11% | ổn |
| PT15 | Người Đẳng Cấp Không Chấp Kẻ Tầm Thường | Q L6 | 3400 | 3600 | +6% | — | 3600 | +6% | ổn |
| PT16 | Đấm Làm Đau Con Hả? Cho Chừa Luôn | Phép quickplay | 450 | 275 | -39% | Lá tech (−39%); giữ. | 275 | -39% | RẤT YẾU |
| PT17 | Nước Ngoài Có Ma Cà Rồng, Việt Nam Có Ma Cà Mèo | Q L4 | 2500 | 2400 | -4% | — | 2400 | -4% | ổn |
| PT18 | Mày Nói J Cơ?? | Q L4 | 2500 | 2400 | -4% | — | 2400 | -4% | ổn |
| PT19 | Nói Thế Thì Chịu | Phép quickplay | 450 | 240 | -47% | Phiên dedup đổi (e1ac871): không còn cứu khỏi thua, nên đề xuất 1 bản/bộ cũ là vì lý do khác (đã áp). Bản mới yếu (−47%) vì LP ≤1000 hiếm khi còn kịp dùng. Ngưỡng 1000 → 2000 LP. | 360 | -20% | yếu |
| PT20 | Kiến Thức Kì Quái Này Đã Được Tiếp Thu | Q L3 | 1900 | 2050 | +8% | — | 2050 | +8% | ổn |
| PT21 | Ọe Ọe Ọe Tao Ói Nè | Phép normal | 500 | 500 | 0% | — | 500 | 0% | ổn |
| PT22 | Tuổi Trẻ Vô Tư Năm Ấy… Giờ Vô Dụng | Q L4 | 2500 | 2920 | +17% | ATK 2000 → 1800 (+17%). | 2720 | +9% | ổn |
| PT23 | Ái Chà Chà | Q L2 | 1300 | 1320 | +2% | — | 1320 | +2% | ổn |
| PT24 | Im Lặng Không Phải Tôi Hiền Mà Là Bạn Chưa Đủ Tư Cách Để Làm Phiền Đến Tôi | Q L4 | 2500 | 2550 | +2% | — | 2550 | +2% | ổn |
| PT25 | Tôi Bị Xay Mê Vẻ Đẹp Của Em | Phép equip | 500 | 300 | -40% | Yếu (−40%). Thêm: quái đó cũng không thể kích hoạt hiệu ứng chọn mục tiêu quái Tổng Tài. | 500 | 0% | ổn |
| PT26 | Sì Trét | Q L3 | 1900 | 1800 | -5% | — | 1800 | -5% | ổn |
| PT27 | Mèo VN | Q L3 | 1900 | 1960 | +3% | — | 1960 | +3% | ổn |

<details><summary>Chi tiết giá Mở rộng 06 — Pinterest (PT)</summary>

- **PT1** 600/800 · chặn đòn đánh vào nó + về thủ ×1.5 +450
- **PT2** hồi 1000 + bốc 1 ×0.7 (cần Hoàng Thượng / Synchro Mèo) +455
- **PT3** 1000/1200 · tìm 1 lá từ bộ +450
- **PT4** 900/900 · gọi thêm 1 quái từ tay ×0.5 +175
- **PT5** phá quái tấn công ×0.4 (chỉ quái ATK ≤1500) +340
- **PT6** 1800/1000 · đổi thế 1 quái +200
- **PT7** 1 Tín chỉ ×1.5 (chỉ khi đối thủ đông hơn) +225
- **PT8** chống bỏ bài từ tay +200
- **PT9** trả 1000 LP -250; vô hiệu 1 hiệu ứng bất kỳ ×0.4 (chỉ lá phá ≥2 lá) +300
- **PT10** cấm đối thủ dùng 1 tên lá đã có trong mộ họ (còn ≤2 bản) +400
- **PT11** tìm 1 lá từ bộ ×0.6 (phải cùng loại, đối thủ phải tìm bài) +270
- **PT12** đốt -208.33333333333334 -125; bốc 2 +800
- **PT13** 1 quái Cà Khịa +1000 ATK tới hết lượt sau ×0.6 (cần đối thủ đốt máu) +270
- **PT14** cả lượt không ai nhận sát thương chiến đấu +500
- **PT15** 2400/1800 · miễn hiệu ứng quái ≤4 sao của đối thủ +300
- **PT16** phá 1 lá ×0.5 (chỉ Phép Sân / Duy trì) +275
- **PT17** 1600/1000 · hồi 800 LP ×1.5 +300
- **PT18** 1700/800 · phá Phép nhắm vào nó +300
- **PT19** bỏ cả tay (~2 lá) để bốc 3 ×0.4 (chỉ khi LP ≤1000) +240
- **PT20** 1000/1200 · loại bỏ 1 lá trong mộ +150; 2 Tín chỉ +300
- **PT21** bốc 2 +800; bỏ 2 lá (chi phí) -600; 2 lá vào mộ (nhiên liệu Toang) +300
- **PT22** 2000/1000 · −500 ATK mỗi lượt -300; bốc 2 ×0.9 +720
- **PT23** 700/700 · đốt 500 ×0.9 +270
- **PT24** 1500/1500 · không bị chọn tấn công khi có quái khác +300
- **PT25** 1 quái đối thủ không đánh được quái Tổng Tài +300
- **PT26** 800/1400 · hồi 300/Tín chỉ bỏ ra (~4) +300
- **PT27** 1100/1100 · gọi thêm 1 quái từ tay ×0.6 +210; tag chéo +100

</details>

## Mở rộng 07 — Bộ Tộc Mixi

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| MX1 | Hí Anh Em | Q L3 | 1900 | 2150 | +13% | — | 2150 | +13% | ổn |
| MX2 | Alo Vũ Hả Vũ? | Q L4 | 2500 | 2450 | -2% | — | 2450 | -2% | ổn |
| MX3 | Sợ Quá Sợ Quá, Phải Ban Nó Thôi | Bẫy counter | 500 | 350 | -30% | Phiên dedup đổi chi phí thành chỉ bỏ 3 Donate (5bb7503): giờ hơi yếu (−30%) và chết khi chưa có Donate. Chi phí 3 → **2** Donate (đã áp ở d303137). | 500 | 0% | ổn |
| MX4 | Tưởng Thế Là Kinh À | Q L4 | 2500 | 2402 | -4% | — | 2402 | -4% | ổn |
| MX5 | Mày Tới Số Rồi À!!! | Phép equip | 500 | 590 | +18% | +18%: Phép Trang bị chỉ cho Mixi; chấp nhận. | 590 | +18% | mạnh |
| MX6 | Ném Dép | Phép quickplay | 450 | 400 | -11% | — | 400 | -11% | ổn |
| MX7 | Tộc Trưởng Say Hi | Q L2 | 1300 | 900 | -31% | Yếu (−31%). 500/500 → 800/600. | 1250 | -4% | ổn |
| MX8 | Tộc Trưởng Há Hốc Mồm | Q L3 | 1900 | 1763 | -7% | — | 1763 | -7% | ổn |
| MX9 | Tộc Trưởng Like Mạnh | Q L4 | 2500 | 2510 | 0% | — | 2510 | 0% | ổn |
| MX10 | Hăm Tơ Bán Khô Gà | Phép normal | 500 | 400 | -20% | Hơi yếu (−20%) riêng lẻ, nhưng mỗi lần hồi máu còn kích Phòng Stream (+Donate) và Like Mạnh (+ATK); giữ. | 400 | -20% | yếu |
| MX11 | Phòng Stream Của Tộc Trưởng | Phép field | 650 | 915 | +41% | Máy Donate tới 2 lần mỗi lượt (+41%): đủ 3 Donate mỗi 2 lượt là loại bỏ được 1 lá. Tối đa **1** lần mỗi lượt. | 690 | +6% | ổn |
| MX12 | Donate Đi Anh Em | Phép quickplay | 450 | 300 | -33% | Lá tiêu Donate (−33%); giữ. | 300 | -33% | RẤT YẾU |
| MX13 | Vui Vẻ Không Quạu Nha | Phép continuous | 650 | 645 | -1% | — | 645 | -1% | ổn |
| MX14 | Chúng Tôi Không Làm Gì Sai Cả | Bẫy normal | 550 | 485 | -12% | — | 485 | -12% | ổn |
| MX15 | Kệ Đi | Phép quickplay | 450 | 400 | -11% | — | 400 | -11% | ổn |
| MX16 | Nghèo Nhưng Không Hèn | Q L4 | 2500 | 2400 | -4% | — | 2400 | -4% | ổn |
| MX17 | Âu Mài Gót | Phép quickplay | 450 | 350 | -22% | Yếu (−22%); lá kích hoạt hồi máu cho hệ, giữ. | 350 | -22% | yếu |
| MX18 | Tộc Trưởng Hoá Thần Tài | Phép continuous | 650 | 600 | -8% | — | 600 | -8% | ổn |
| MX19 | Thà Để Mồ Hôi Rơi Trên Sách Còn Hơn Nước Mắt Rơi Trên Bài Thi | Phép normal | 500 | 400 | -20% | Lá nối hệ (−20%); giữ. | 400 | -20% | yếu |
| MX20 | Anh Em Bộ Tộc | Phép normal | 500 | 500 | 0% | — | 500 | 0% | ổn |
| MX-E1 | Mod Bộ Tộc | Link-1 | 1100 | 1115 | +1% | — | 1115 | +1% | ổn |
| MX-E2 | Bộ Tộc MixiGaming | Link-2 | 2200 | 1800 | -18% | Yếu (−18%). ATK 1500 → 1700. | 2000 | -9% | ổn |
| MX-E3 | Mixi City | Link-3 | 3300 | 2975 | -10% | — | 2975 | -10% | ổn |
| MX-E4 | Tộc Trưởng | Link-4 | 4400 | 3380 | -23% | Yếu (−23%) cho Link-4 trùm hệ. ATK 2800 → 3000; loại bỏ chỉ tốn 2 Donate. | 3805 | -14% | ổn |
| MX-E5 | Hí Anh Em, Hẹn Mai Live | Link-2 | 2200 | 1800 | -18% | Yếu (−18%). ATK 1400 → 1600. | 2000 | -9% | ổn |

<details><summary>Chi tiết giá Mở rộng 07 — Bộ Tộc Mixi</summary>

- **MX1** 1000/1000 · tìm 1 lá từ bộ +450; bốc 1 ×0.5 (nếu bỏ Battle Phase) +200
- **MX2** 1500/1200 · gọi thêm 1 quái từ tay +350
- **MX3** vô hiệu triệu hồi HOẶC hiệu ứng quái +700; loại bỏ lá đó +100; bỏ 3 Donate -450
- **MX4** 1700/900 · +800 ATK lâu dài ×0.44999999999999996 (khi đối thủ ra quái ≥2000) +252
- **MX5** +700 ATK lâu dài +490; quái bị phá trong chiến đấu bị loại bỏ +100
- **MX6** +1000 ATK tới hết lượt +300; tuỳ chọn: bỏ 3 Donate loại bỏ quái đó +100
- **MX7** 500/500 · 1 Donate +150
- **MX8** 1100/1100 · 1 Donate ×0.75 (khi đối thủ dùng Bẫy, 1 lần/lượt) +113
- **MX9** 1500/1300 · +300 ATK tới hết lượt ×4 (~2 lần hồi máu × 2 quái) +360
- **MX10** hồi 1000 LP +250; 1 Donate +150
- **MX11** 1 Donate ×4.5 (tối đa 2 lần/lượt × 3 lượt) +675; +300 ATK cho cả hệ +240
- **MX12** đổi Donate lấy bài (giá Donate tính ở lá tạo Donate) +300
- **MX13** lần đốt đầu mỗi lượt thành hồi nửa ×1.5 +645
- **MX14** vô hiệu hiệu ứng quái ×0.6 +360; hồi 500 LP +125
- **MX15** vô hiệu 1 Phép/Bẫy Duy trì 1 lượt +250; 1 Donate +150
- **MX16** 1400/1600 · không bị phá bởi hiệu ứng ×0.5 (khi đang thua) +200
- **MX17** hồi 1000 LP +250; kích Donate / Like Mạnh +100
- **MX18** hồi 300 LP ×4 +300; 1 Donate ×2 (kích Phòng Stream) +300
- **MX19** 2 Tín chỉ hoặc bốc 1 (có Mixi) +400
- **MX20** 2 token +500
- **MX-E1** 800/LINK · bỏ 1 Donate: vô hiệu hiệu ứng nhắm quái Mixi ×1.5 +315
- **MX-E2** 1500/LINK · 2 Donate +300
- **MX-E3** 2300/LINK · quái Mixi được chỉ tới không chết do chiến đấu +300; bỏ 2 Donate: loại bỏ 1 Phép/Bẫy ×1.5 +375
- **MX-E4** 2800/LINK · +100/Donate (~4) +280; bỏ 3 Donate: loại bỏ 1 lá ×1.5 +300
- **MX-E5** 1400/LINK · rời sân: lấy lại 1 quái Mixi + 1 Donate ×0.8 +400

</details>

## Mở rộng 07 — CKG (Chicken Gang)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| CKG2 | Sangtraan Phán Xét Bạn | Q L4 | 2500 | 2515 | +1% | — | 2515 | +1% | ổn |
| CKG1 | Đưa Tiền Đây | Phép normal | 500 | 595 | +19% | +19%: hút máu là trục chính của hệ; chấp nhận. | 595 | +19% | mạnh |
| CKG3 | Angseng | Q L4 | 2500 | 2150 | -14% | — | 2150 | -14% | ổn |
| CKG4 | Nếu Mày Nhảy Thì Tao Nhảy | Q L4 | 2500 | 2395 | -4% | — | 2395 | -4% | ổn |
| CKG5 | Remind Pikachu | Q L4 | 2500 | 2460 | -2% | — | 2460 | -2% | ổn |
| CKG6 | Lửa | Phép quickplay | 450 | 435 | -3% | — | 435 | -3% | ổn |
| CKG7 | Giận Dữ | Bẫy normal | 550 | 580 | +5% | — | 580 | +5% | ổn |
| CKG8 | Absolute Freaky | Q L4 | 2500 | 2350 | -6% | — | 2350 | -6% | ổn |
| CKG9 | Bé Ngoan Đích Thực — Không Bao Giờ Đòi Intro | Phép quickplay | 450 | 500 | +11% | — | 500 | +11% | ổn |
| CKG10 | Tôi Nhận Ra Mình Dễ Bị Lợi Dụng… Bỗng Nhớ Ra Mình Vô Dụng | Q L2 | 1300 | 1770 | +36% | 1 lá 2 sao = 2 nguyên liệu Xyz hạng 4, lại bốc bài khi bị tháo (+36%). Bỏ vế bốc 1. | 1450 | +12% | ổn |
| CKG11 | I Have Two Sides | Q L4 | 2500 | 2100 | -16% | **Hiệu ứng chết** (như Big Chungus): không có quái Xyz hạng 8. Đổi thành "tính là 3 sao hoặc 4 sao", mở cả Xyz hạng 3 (Hội AE). | 2400 | -4% | ổn |
| CKG12 | Quá Vô Đạo Bất Lương, Dừng Lại Đi, Quá Khủng Khiếp | Bẫy counter | 500 | 500 | 0% | Đã áp (c245517) với chi phí tháo 1 nguyên liệu Xyz CKG thay cho trả 1000 LP: tương đương (0%), ổn. | 500 | 0% | ổn |
| CKG13 | Đâu, Thằng Nào Chọc Đàn Em Của Tao? | Bẫy normal | 550 | 650 | +18% | +18%. Gần trùng hiệu ứng với CKG17 (cùng gọi quái CKG từ tay rồi đổi mục tiêu); nên để phiên dedup xét. | 650 | +18% | mạnh |
| CKG14 | Longaoden Shocked | Q L4 | 2500 | 2354 | -6% | — | 2354 | -6% | ổn |
| CKG15 | Anh Long Ẩm Thực | Phép normal | 500 | 380 | -24% | Hơi yếu (−24%); lá hồi máu + nguyên liệu, giữ. | 380 | -24% | yếu |
| CKG16 | Idol Giới Trẻ À | Phép quickplay | 450 | 360 | -20% | Hơi yếu (−20%); giữ. | 360 | -20% | yếu |
| CKG17 | Remind Sau Lưng Anh Kìa.. | Bẫy normal | 550 | 385 | -30% | Phiên dedup đổi (c245517): hết trùng CKG13. Hơi yếu (−30%) nhưng là bẫy gỡ Phép/Bẫy; giữ. | 385 | -30% | yếu |
| CKG18 | Bạn Có Thấy Sangtraan Đẹp Trai, Thân Thiện… | Bẫy normal | 550 | 400 | -27% | Phiên dedup đổi (c245517). Hơi yếu (−27%), là lá may rủi; giữ. | 400 | -27% | yếu |
| CKG19 | Tư Liệu Hiếm | Phép normal | 500 | 350 | -30% | Yếu (−30%). Nếu bạn điều khiển quái Xyz CKG, thêm tối đa 2. | 525 | +5% | ổn |
| CKG20 | Gà Nhà | Phép normal | 500 | 600 | +20% | 1 lá = 2 nguyên liệu Xyz hạng 4 (+20%), cùng khuôn "Gọi Sen". Thêm: lượt này chỉ triệu hồi đặc biệt từ Extra Deck quái Xyz CKG. | 500 | 0% | ổn |
| CKG-E1 | Chicken Gang | Xyz R4 | 4250 | 4038 | -5% | — | 4038 | -5% | ổn |
| CKG-E2 | CKG But Weezer | Xyz R4 (3 ng.liệu) | 6375 | 4690 | -26% | Yếu trên giấy vì công thức 3 nguyên liệu (xem budget.md); giữ. | 4690 | -26% | yếu |
| CKG-E3 | Sangtraan Đại Ca | Xyz R4 | 4250 | 4320 | +2% | Phiên dedup đổi (c245517): không còn cướp quái. | 4320 | +2% | ổn |
| CKG-E4 | CKG Mất Chất | Xyz R2 | 2210 | 2600 | +18% | Xyz 2 sao bốc 2 lá (+18%). 1200/1200 → 1000/1000. | 2300 | +4% | ổn |
| CKG-E5 | Chiến Thắng Bữa Tối Gà | Xyz R4 (3 ng.liệu) | 6375 | 5050 | -21% | **Vế nhân đôi thừa:** đối thủ ≤2000 LP thì 2800 sát thương trực tiếp đã đủ hạ gục. Combo bạn lo (CKG1/CKG6 hút máu rồi kết liễu) thật ra nằm ở vế "tháo 1: đánh thẳng" — mỗi lượt 2800 không chặn được, 3 lượt liền. Đề xuất: bỏ vế nhân đôi; vế đánh thẳng 1 lần/lượt và lượt đó các quái khác của bạn không tấn công. Điểm thấp trên giấy (công thức 3 nguyên liệu) nhưng là đường kết liễu chính của hệ; theo dõi trong mô phỏng. | 4825 | -24% | yếu |

<details><summary>Chi tiết giá Mở rộng 07 — CKG (Chicken Gang)</summary>

- **CKG2** 1700/1000 · xem 1 lá úp +150; phá 1 lá ×0.3 (nếu là Phép) +165
- **CKG1** đốt 500 +300; hồi 500 LP +125; gấp đôi nếu có Sangtraan ×0.4 +170
- **CKG3** 1300/1300 · tự triệu hồi đặc biệt (khả năng 0.4) +200
- **CKG4** 1500/1300 · gọi thêm 1 quái từ tay ×0.7 +245
- **CKG5** 1400/1400 · tìm 1 lá từ bộ ×0.8 +360
- **CKG6** đốt 600 +360; hồi 300 LP +75
- **CKG7** đốt 800 +480; hồi 400 LP +100
- **CKG8** 1600/1100 · đổi thế 1 quái +200
- **CKG9** Xyz Summon giữa Battle Phase +500
- **CKG10** 500/500 · tính là 2 nguyên liệu Xyz 4 sao +600; bốc 1 ×0.8 (khi được tháo) +320; tag chéo +100
- **CKG11** 1400/1400 · 4 hoặc 8 sao cho Xyz — kho bài không có Xyz hạng 8 +0
- **CKG12** vô hiệu triệu hồi +700; chỉ quái Extra Deck +100; tháo 1 nguyên liệu Xyz CKG -300
- **CKG13** gọi thêm 1 quái từ tay +350; đổi mục tiêu tấn công +300
- **CKG14** 1700/900 · bị nhắm: hút 400 ×0.6 +204
- **CKG15** hồi 800 LP +200; thành nguyên liệu Xyz ×0.6 +180
- **CKG16** +800 ATK tới hết lượt ×1.5 +360
- **CKG17** phá 1 lá ×0.7 (Phép/Bẫy, khi bị tấn công và có quái CKG) +385
- **CKG18** bốc 2 ×0.5 (hai bên chọn kín trùng nhau) +400
- **CKG19** lấy 1 lá từ mộ/Extra +350
- **CKG20** 2 token +600
- **CKG-E1** 2400/2000 · tháo 1: hút 500 ×1.5 +638
- **CKG-E2** 2500/2200 · phá 1 lá ×1.8 (chỉ Phép/Bẫy) +990; miễn phá khi 4 nguyên liệu khác tên +100
- **CKG-E3** 2600/2000 · +300/nguyên liệu (~2) +420; tháo 2: 1 quái yếu hơn còn nửa ATK 1 lượt +300
- **CKG-E4** 1200/1200 · bốc 1 ×2 +800
- **CKG-E5** 2800/1800 · tháo 1: đánh thẳng lượt này ×1.5 +1350; nhân đôi sát thương trực tiếp khi đối thủ ≤2000 LP +0

</details>

## Mở rộng 07 — PT28–PT29

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| PT28 | Thôi, Cho Bần Tăng Xin | Phép quickplay | 450 | 480 | +7% | +7%: chênh 2 lá nhưng điều kiện khó. Ghi rõ: lá bị cướp không được là lá giới hạn 1 bản hay mảnh Phong Ấn (tránh "cướp" mảnh của đối thủ để chặn bộ Phong Ấn mãi mãi). | 480 | +7% | ổn |
| PT29 | Nghe Nói Mà Vã Cả Mồ Hôi | Q L3 | 1900 | 1890 | -1% | — | 1890 | -1% | ổn |

<details><summary>Chi tiết giá Mở rộng 07 — PT28–PT29</summary>

- **PT28** cướp lá đối thủ vừa tìm (+1 bạn, −1 họ) ×0.6 (cần cùng loại lá trên sân) +480
- **PT29** 1000/1300 · bốc 1 ×0.6000000000000001 +240

</details>

## Mở rộng 09 — Vocaloid

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| VC1 | Miku Xoay Hành Lá | Q L4 | 2500 | 3060 | +22% | Vừa sinh Nhịp vừa tìm bài (+22%). ATK 1600 → 1400. | 2860 | +14% | ổn |
| VC2 | Ievan Polkka | Phép continuous | 650 | 550 | -15% | — | 550 | -15% | ổn |
| VC3 | 1, 2, 3, Miku Miku Beam!!! | Phép quickplay | 450 | 540 | +20% | +20%: Phép Nhanh phá quái có điều kiện; chấp nhận. | 540 | +20% | mạnh |
| VC4 | Kagamine Rin | Q L3 | 1900 | 2510 | +32% | Thân 3 sao + Scale tăng ATK + tìm Len (+32%). 1200/1000 → 1000/800. Vẫn +16% vì là cặp lá mở hệ. | 2210 | +16% | mạnh |
| VC5 | Kagamine Len | Q L3 | 1900 | 2305 | +21% | DEF 1200 → 800 (+21%). | 2105 | +11% | ổn |
| VC6 | Road Roller Da! | Phép normal | 500 | 413 | -17% | — | 413 | -17% | yếu |
| VC7 | Luka Vác Cá Ngừ | Q L5 | 3000 | 3825 | +28% | Pendulum Summon kèm 1 quái từ mộ mỗi lượt (+28%). Chỉ quái từ mộ **từ 4 sao trở xuống**; ATK 2000 → 1800. | 3400 | +13% | ổn |
| VC8 | KAITO Và Que Kem | Q L4 | 2500 | 3025 | +21% | Thân 4 sao tìm bài khi được **mọi** kiểu triệu hồi (+21%). 1500/1500 → 1400/1200. Tag `ngot` đã có (Hệ Ngọt). | 2775 | +11% | ổn |
| VC9 | MEIKO Chị Cả | Q L6 | 3400 | 3720 | +9% | — | 3720 | +9% | ổn |
| VC10 | GUMI Cưỡi Cà Rốt | Q L4 | 2500 | 2790 | +12% | — | 2790 | +12% | ổn |
| VC11 | Món Ăn Yêu Thích Của Tôi Là Bánh Mì Pháp Ăn Với Bơ Thực Vật | Q L4 | 2500 | 3035 | +21% | ATK 1700 → 1500 (+21%). | 2835 | +13% | ổn |
| VC12 | Akita Neru Bấm Điện Thoại | Q L3 | 1900 | 1825 | -4% | — | 1825 | -4% | ổn |
| VC13 | Hachune Miku | Q L1 | 700 | 1235 | +76% | Lá 1 sao vừa sinh Nhịp vừa tìm bài khi vào mộ (+76%, kiểu "Mặt cười :)"). 300/300 → 0/0; vế tìm bài 1 lần/lượt theo tên. Vẫn +12%. | 785 | +12% | ổn |
| VC14 | Mikudayo | Q L5 | 3000 | 2250 | -25% | Thấp trên giấy (−22%): 5 sao cần tế, 0 ATK, hiệu ứng Lật chậm. Hiệu ứng thật mạnh (Book of Moon cả sân) nhưng bị chậm bù lại; **đừng hạ xuống 4 sao**. Theo dõi. | 2250 | -25% | yếu |
| VC15 | Miku Cầm Bình Xịt Muỗi | Bẫy normal | 550 | 440 | -20% | Phiên dedup đổi điều kiện (da831b5). Hơi yếu (−20%), là lá khắc bộ gọi đông (Hội AE, Pendulum); giữ. | 440 | -20% | yếu |
| VC16 | World is Mine | Phép continuous | 650 | 870 | +34% | +34%. Bỏ vế Liên khúc. | 750 | +15% | ổn |
| VC17 | Senbonzakura | Phép continuous | 650 | 850 | +31% | Máy phá Phép/Bẫy mỗi lượt (+31%), trùng vai với "Senbonzakura Miku". Cần bỏ 3 Nhịp. | 550 | -15% | ổn |
| VC18 | Triple Baka | Phép normal | 500 | 900 | +80% | Bốc 2–3 lá từ 1 lá (+80%). Bốc số lá bằng con số đó **trừ 1**; đủ cả 3 nhóm thì bốc thêm 1 rồi bỏ 1. | 500 | 0% | ổn |
| VC19 | Rolling Girl | Q L4 | 2500 | 2875 | +15% | +15%: đúng ngưỡng; theo dõi. | 2875 | +15% | ổn |
| VC20 | Mesmerizer | Phép quickplay | 450 | 500 | +11% | Phiên dedup đổi (da831b5): đổi mục tiêu thay cho vô hiệu. +11%, ổn. | 500 | +11% | ổn |
| VC21 | Tetoris | Phép continuous | 650 | 1320 | +103% | Phá 1–2 lá **mỗi lần** Pendulum Summon (+103%); cùng "Magical Mirai" (Pendulum Summon 2 lần) là phá tới 4 lá/lượt. **1 lần/lượt**; phá 1 lá; đúng 4 quái thì thêm bốc 1 ("Tetris!"). | 740 | +14% | ổn |
| VC22 | Bad Apple!! | Bẫy normal | 550 | 700 | +27% | Bỏ vế Liên khúc (+27%). | 500 | -9% | ổn |
| VC23 | Miku Expo: Biển Que Phát Sáng | Phép field | 650 | 940 | +45% | Phép Sân lấy lại 1 lá mỗi lượt miễn phí (+45%). Thêm chi phí: bỏ 1 Nhịp. | 640 | -2% | ổn |
| VC-E1 | Miku 39 — Cảm Ơn Mọi Người | Xyz R4 | 4250 | 4800 | +13% | ATK = 400 × số lá Vocaloid trên sân + mộ, tối đa 4000; tính trung bình 3200 (~8 lá). +13%: trần 4000 ổn. | 4800 | +13% | ổn |
| VC-E2 | Song Ca Kagamine | Fusion L6 | 4399 | 4450 | +1% | Hệ không có phép Dung hợp riêng; gọi được nhờ "Điệu Nhảy Hợp Thể" (CP27, nguyên liệu cùng sao: Rin 3 + Len 3). | 4450 | +1% | ổn |
| VC-E3 | Bộ Ba Ngốc Nghếch | Fusion L7 (3 ng.liệu) | 7429 | 4750 | -36% | **Không gọi được:** hệ không có phép Dung hợp, và "Điệu Nhảy Hợp Thể" (CP27) chỉ nhận 2 nguyên liệu cùng sao. Đề xuất: cho Dung hợp tiếp xúc (đưa 3 nguyên liệu trên sân/Vùng Pendulum về Extra Deck ngửa, như Lật Kèo Vương). Điểm thấp trên giấy vì công thức 3 nguyên liệu. | 4750 | -30% | yếu |
| VC-E4 | Magical Mirai: Cả Nhà Lên Sân Khấu | Link-4 | 4400 | 4200 | -5% | −5%: ổn khi "Tetoris" có giới hạn 1 lần/lượt (đề xuất ở VC21). | 4200 | -5% | ổn |
| VC-E5 | Senbonzakura Miku | Xyz R4 | 4250 | 4738 | +11% | — | 4738 | +11% | ổn |

<details><summary>Chi tiết giá Mở rộng 09 — Vocaloid</summary>

- **VC1** 1600/1200 · Pendulum: bị phá thì về Extra Deck +200; 1 Nhịp ×2 +300; tìm 1 lá từ bộ ×0.8 +360
- **VC2** 1 Nhịp ×3 +450; đổi 4 Nhịp lấy 1 quái từ tay/Extra +100
- **VC3** phá 1 lá ×0.8 (cần lá Miku, ATK không cao hơn) +440; tuỳ chọn: bỏ 3 Nhịp phá thêm 1 +100
- **VC4** 1200/1000 · Pendulum: bị phá thì về Extra Deck +200; +200 ATK cho cả hệ +160; tìm 1 lá từ bộ +450
- **VC5** 1000/1200 · Pendulum: bị phá thì về Extra Deck +200; 1 Nhịp ×1.5 +225; Rin + Len không chết do chiến đấu ×0.7 +280
- **VC6** phá mọi quái thế thủ đối thủ (~1.5) ×0.5 (cần cả Rin lẫn Len) +413
- **VC7** 2000/1500 · Pendulum: bị phá thì về Extra Deck +200; hồi sinh 1 ×1.5 (Pendulum Summon thêm 1 quái từ mộ) +675; xuyên thủ +200
- **VC8** 1500/1500 · Pendulum: bị phá thì về Extra Deck +200; hồi 300 khi dùng lá do-ngot (tag đổi ở fe20d57) +25; tìm 1 lá từ bộ +450; tag chéo +100
- **VC9** 2200/1800 · Pendulum: bị phá thì về Extra Deck +200; +300 ATK cho cả hệ ×0.5 +120; triệu hồi thường không cần tế ×0.6 +300
- **VC10** 1400/1600 · Pendulum: bị phá thì về Extra Deck +200; bỏ 2 Nhịp: bốc 1 ×1.5 +150; bốc 1 ×0.6 +240
- **VC11** 1700/1100 · Pendulum: bị phá thì về Extra Deck +200; 1 Nhịp ×1.5 +225; tìm 1 lá từ bộ ×0.8 +360
- **VC12** 1000/1200 · xem 1 lá tay đối thủ, chặn úp Bẫy đó ×1.5 +225
- **VC13** 300/300 · Pendulum: bị phá thì về Extra Deck +200; 1 Nhịp ×1.5 +225; tìm 1 lá từ bộ ×0.8 +360
- **VC14** Lật: úp mọi quái đối thủ ×0.6 (phải úp rồi sống sót tới lúc lật) +900; tag chéo +100
- **VC15** mỗi quái vừa ra −800 (~2) + đốt 500 ×0.5 (chỉ khi đối thủ gọi ≥2 quái cùng lúc) +390; tag chéo +50
- **VC16** 1 Nhịp ×3 +450; không bị chọn làm mục tiêu +300; Liên khúc: không bị chọn tấn công ×0.4 +120
- **VC17** 1 Nhịp ×3 +450; bỏ 2 Nhịp: phá 1 Phép/Bẫy ×2 +400
- **VC18** bốc = số nhóm Miku/Teto/Neru (~2–3) +900
- **VC19** 1400/1000 · Pendulum: bị phá thì về Extra Deck +200; hồi sinh 1 ×1.5 (tự quay lại mỗi Standby) +675; tag chéo +100
- **VC20** chọn lại mục tiêu tấn công của 1 quái đối thủ (kể cả quái phe họ) +400; cướp quái tới hết lượt ×0.2 (có Miku + Teto: cướp thay vào đó) +100
- **VC21** phá 1–2 lá mỗi lần Pendulum Summon ≥3 quái ×2 +1320
- **VC22** 1 quái thành quái thường 2 lượt +500; Liên khúc: thêm 1 quái ×0.4 +200
- **VC23** +300 ATK cho cả hệ +240; lấy 1 lá từ mộ/Extra ×2 (mỗi lượt lấy lại 1 quái Pendulum từ Extra) +700
- **VC-E1** 3200/2000 · 2 Nhịp ×2 +600
- **VC-E2** 2400/2000 · đánh 2 lần +600; hồi sinh 1 +450
- **VC-E3** 2600/2200 · bốc tới 3 (~2) +800; miễn Bẫy +250
- **VC-E4** 3000/LINK · Pendulum Summon thêm 1 lần ×1.5 +1050; Liên khúc: quái được chỉ tới miễn phá ×0.5 +150
- **VC-E5** 2500/2000 · phá 1 lá ×1.5 (Phép/Bẫy) +825; phá 1 lá ×0.75 (thêm 1 nếu có "Senbonzakura") +413

</details>

## Mở rộng 07 — Hệ Ngọt (NG, làm lại 87207a4)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| NG1 | Thắng Ngọt | Q L4 | 2500 | 2760 | +10% | — | 2760 | +10% | ổn |
| NG2 | Kẹo Con | Q L1 | 700 | 750 | +7% | Luật hệ: Token Kẹo Con **không làm nguyên liệu Link** (như Token các hệ khác). Không có dòng này, NG20 (gọi tới 3 quái) + token miễn phí = Link-4/5 ngay lượt 1. | 750 | +7% | ổn |
| NG3 | Đúng Là Con Nhỏ Kẹo Con | Q L3 | 1900 | 2265 | +19% | +19%: tìm Album + tự cộng ATK. 1000/1000 → 800/800. | 1965 | +3% | ổn |
| NG4 | Kha Khen Ông Trời | Phép normal | 500 | 625 | +25% | +25%, và bốc 2 giúp đào bài cho bộ Phong Ấn. Vế có Thắng Ngọt bốc **1**; thêm "1 lá có tên này mỗi lượt". | 425 | -15% | ổn |
| NG5 | Khum Bít Nói J | Bẫy normal | 550 | 270 | -51% | Lá tech (−51%); giữ. | 270 | -51% | RẤT YẾU |
| NG6 | Muốn Điểm Cao Thì… | Q L2 | 1300 | 1350 | +4% | — | 1350 | +4% | ổn |
| NG7 | Còn Lặng Nghe Tôi Làm Gì | Phép quickplay | 450 | 540 | +20% | +20%, nhỉnh nhưng điều kiện có Token gần như luôn đúng trong hệ; chấp nhận. | 540 | +20% | mạnh |
| NG8 | Thắng Ngọt Sybau | Bẫy normal | 550 | 200 | -64% | Bản dedup 121 (aec2d2e) giữ chi phí gửi 1 Token Kẹo Con → vẫn −64%. Giữ chi phí (đúng ý dedup), thêm: "rồi bạn bốc 1 lá" (+9%). | 600 | +9% | ổn |
| NG9 | Full HD Không Che | Phép normal | 500 | 350 | -30% | Yếu (−30%); lá thông tin, giữ. | 350 | -30% | yếu |
| NG10 | Cuộc Sống Is Not Cuộc Đời Anymore | Phép quickplay | 450 | 300 | -33% | −33%, lá tình huống; giữ. | 300 | -33% | RẤT YẾU |
| NG11 | Album "Ngọt" (2016) | Phép continuous | 650 | 440 | -32% | −32%; Album chủ yếu là để đếm. Giữ. | 440 | -32% | RẤT YẾU |
| NG12 | Album "Ng'bthg" (2017) | Phép continuous | 650 | 350 | -46% | −46%, Album yếu nhất; có thể hồi 500 thay 300 nếu muốn. | 350 | -46% | RẤT YẾU |
| NG13 | Album "3" (2019) | Phép continuous | 650 | 450 | -31% | −31%; điều kiện ≥3 Album. Giữ. | 450 | -31% | RẤT YẾU |
| NG14 | Album "Gieo" (2022) | Phép continuous | 650 | 850 | +31% | +31%, và là nửa của khoá chiến đấu: Token bất tử + NG-E3 (đối thủ chỉ đánh được NG-E3) + NG18 (đủ 3 Token thì kết thúc Battle Phase) → đối thủ gần như không đánh được. Đổi thành "lần đầu mỗi lượt, mỗi Token không bị phá trong chiến đấu". | 700 | +8% | ổn |
| NG15 | Em Dạo Này | Phép normal | 500 | 350 | -30% | −30%; giữ. | 350 | -30% | yếu |
| NG16 | Cho Tôi Đi Theo | Phép quickplay | 450 | 180 | -60% | Rất yếu (−60%): +300 × ~2 Token tới hết Battle Phase. +300 → +500 mỗi Token. | 300 | -33% | RẤT YẾU |
| NG17 | Lần Cuối | Bẫy normal | 550 | 270 | -51% | Yếu (−51%); giữ. | 270 | -51% | RẤT YẾU |
| NG18 | Thấy Chưa | Bẫy normal | 550 | 275 | -50% | −50% trên giấy. Combo với NG14 Gieo đã xử lý ở NG14; sau sửa Gieo thì đối thủ vẫn phá được Token ở lượt sau. | 275 | -50% | RẤT YẾU |
| NG19 | Không Làm Gì | Phép normal | 500 | 600 | +20% | +20%. Bốc 2 đào bài cho Phong Ấn: thêm "1 lá có tên này mỗi lượt". | 600 | +20% | mạnh |
| NG20 | Concert Ngọt | Phép normal | 500 | 525 | +5% | +5%. Ổn khi Token không làm nguyên liệu Link (xem NG2). | 525 | +5% | ổn |
| NG21 | Feat. | Phép fusion | 700 | 500 | -29% | −29%, lá trụ của hệ; giữ. | 500 | -29% | yếu |
| NG-E1 | Ban Nhạc Ngọt | Fusion L8 | 8015 | 4525 | -44% | −44% trên giấy (3 nguyên liệu chỉ định đích danh nên ngân sách cao). Album tối đa 4 tên → trần 4000 ATK, không vượt; ổn. | 4525 | -44% | RẤT YẾU |
| NG-E2 | Cho Tôi Lang Thang | Fusion L6 | 4335 | 3650 | -16% | — | 3650 | -16% | yếu |
| NG-E3 | Fandom Kẹo | Fusion L5 | 2380 | 3300 | +39% | +39%: 3 Token (gần như miễn phí) ra quái 2000/2000 che cả hệ. 1600/1600. | 2700 | +13% | ổn |
| NG-E4 | Ở Đài Truyền Hình | Fusion L7 | 5572 | 3800 | -32% | −32% trên giấy (nguyên liệu chỉ định); giữ. | 3800 | -32% | RẤT YẾU |
| NG-E5 | Mười Năm Ngọt | Fusion L10 | 10459 | 5450 | -48% | −48% trên giấy; cần 4 nguyên liệu và đủ 4 Album, lá "trùm" khó gọi. Giữ. | 5450 | -48% | RẤT YẾU |
| PT30 | Gấu Mèo Rửa Kẹo Bông | Phép quickplay | 450 | 250 | -44% | Lá tech chống Token (−44%); giữ. | 250 | -44% | RẤT YẾU |
| PT31 | Ồ, Kể Tôi Nghe Thêm Đi | Bẫy normal | 550 | 360 | -35% | Đổi theo dedup 120 (đã đóng). −35%, lá tech; giữ. | 360 | -35% | RẤT YẾU |

<details><summary>Chi tiết giá Mở rộng 07 — Hệ Ngọt (NG, làm lại 87207a4)</summary>

- **NG1** 1700/1200 · 1 Token Kẹo Con (lên sân bạn, L1 0/0) +250; +200 ATK lâu dài ×1.5 (~1.5 Album) +210
- **NG2** 300/300 · 1 Token Kẹo Con (lên sân bạn, L1 0/0) +250; tính là Token khi làm nguyên liệu +50
- **NG3** 1000/1000 · tìm 1 lá từ bộ +450; +300 ATK lâu dài ×1.5 (~1.5 Album) +315
- **NG4** bốc 2 ×0.5 (có Thắng Ngọt) +400; tìm 1 lá từ bộ ×0.5 (không có: tìm Thắng Ngọt) +225
- **NG5** vô hiệu Phép ×0.6 (chỉ Phép/Bẫy chọn quái Ngọt) +270
- **NG6** 600/800 · 1 Tín chỉ hoặc 1 Token Kẹo Con +250; tag chéo sinh-vien +100
- **NG7** 1 quái không tấn công được +300; bốc 1 ×0.6 (có Token) +240
- **NG8** vô hiệu 1 hiệu ứng tìm bài +450; chi phí: gửi 1 Token Kẹo Con xuống mộ -250
- **NG9** xem tay đối thủ +150; bốc 1 ×0.5 (tay đối thủ có Bẫy) +200
- **NG10** đổi ATK/DEF gốc 1 quái +300
- **NG11** +300 ATK cho cả hệ +240; là 1 Album (đếm cho NG1/NG3/NG-E1/NG-E5) +200
- **NG12** hồi 300 LP ×2 (~2 lượt có Token) +150; là 1 Album (đếm cho NG1/NG3/NG-E1/NG-E5) +200
- **NG13** 1 Token Kẹo Con (lên sân bạn, L1 0/0) ×1 (~2 Token, cần ≥3 Album (×0.5)) +250; là 1 Album (đếm cho NG1/NG3/NG-E1/NG-E5) +200
- **NG14** 1 Token Kẹo Con (lên sân bạn, L1 0/0) +250; mọi Token không bị phá trong chiến đấu +400; là 1 Album (đếm cho NG1/NG3/NG-E1/NG-E5) +200
- **NG15** lấy 1 lá từ mộ/Extra +350
- **NG16** +600 ATK tới hết lượt +180
- **NG17** hồi sinh 1 ×0.6 (quái Ngọt vừa bị phá, loại bỏ ở End Phase) +270
- **NG18** vô hiệu đòn + kết thúc Battle Phase ×0.5 (cần 3 Token) +275
- **NG19** bốc 2 +800; bỏ Battle Phase, chỉ dùng ở MP1 -200
- **NG20** gọi thêm 1 quái từ tay ×1.5 (tối đa = số Token (≤3), thế thủ) +525
- **NG21** Dung hợp +400; dùng Token làm nguyên liệu +100
- **NG-E1** 2800/2400 · +300 ATK lâu dài ×2.5 (~2.5 Album) +525
- **NG-E2** 2300/1800 · tìm 1 lá từ bộ +450
- **NG-E3** 2000/2000 · đối thủ không chọn tấn công quái Ngọt khác +300
- **NG-E4** 2500/2000 · đối thủ không dùng Bẫy lượt này +300
- **NG-E5** 3000/2500 · bốc 3 +1200
- **PT30** loại bỏ 1 Token trên sân +250
- **PT31** sau khi Phép đối thủ giải quyết: họ đặt 1 lá trên tay xuống đáy bộ +360

</details>

## Mở rộng 08 — Hệ F1

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| F1-1 | Kỹ Sư Đường Đua | Q L2 | 1300 | 1550 | +19% | Tuner 2 sao tìm bài (+19%). 800/600 → 600/400. | 1250 | -4% | ổn |
| F1-2 | Box, Box | Phép quickplay | 450 | 550 | +22% | +22%: lá trụ "pit stop" của hệ; chấp nhận. | 550 | +22% | mạnh |
| F1-3 | Lốp Mềm | Phép equip | 500 | 400 | -20% | Hơi yếu (−20%), cố ý: lốp mềm mòn nhanh. | 400 | -20% | yếu |
| F1-4 | Lốp Cứng | Phép equip | 500 | 610 | +22% | +22%: chấp nhận. | 610 | +22% | mạnh |
| F1-5 | DRS | Phép equip | 500 | 500 | 0% | — | 500 | 0% | ổn |
| F1-6 | Safety Car | Phép quickplay | 450 | 450 | 0% | Phiên dedup đổi (f3d632e): không còn kết thúc Battle Phase. 0%, ổn: chặn đòn kết liễu trực tiếp và các lá đánh nhiều lần, nhưng quái vẫn đánh nhau được. | 450 | 0% | ổn |
| F1-7 | We Are Checking | Bẫy normal | 550 | 450 | -18% | Không quá mạnh (−18%): hiệu ứng vẫn giải quyết, chỉ trễ; mạnh nhất khi chặn combo Main Phase 1. Giữ. | 450 | -18% | yếu |
| F1-8 | Plan B | Phép quickplay | 450 | 180 | -60% | Lá tech (−60%); giữ. | 180 | -60% | RẤT YẾU |
| F1-9 | Ferrari Clown Pitwall | Bẫy continuous | 650 | 1575 | +142% | Vô hiệu 1 lá mỗi lượt suốt ~3 lượt, kể cả lượt của bạn (+142%). Chỉ trong **lượt của đối thủ**; phá lá này ở End Phase **đầu tiên** của đối thủ. | 600 | -8% | ổn |
| F1-10 | Leave Me Alone, I Know What I'm Doing | Q L5 | 3000 | 3250 | +8% | — | 3250 | +8% | ổn |
| F1-11 | Bwoah | Q L3 | 1900 | 1740 | -8% | — | 1740 | -8% | ổn |
| F1-12 | Bỏ Đua Đi Du Thuyền | Phép quickplay | 450 | 600 | +33% | Hồi 1000 → 500 LP (+33%). | 475 | +6% | ổn |
| F1-13 | GP2 Engine, GP2! | Bẫy normal | 550 | 450 | -18% | Hơi yếu (−18%); giữ. | 450 | -18% | yếu |
| F1-14 | Ghế Phơi Nắng Bên Đường Đua | Q L4 | 2500 | 2413 | -3% | — | 2413 | -3% | ổn |
| F1-15 | Smooth Operator | Q L4 | 2500 | 2550 | +2% | — | 2550 | +2% | ổn |
| F1-16 | Is It Hammer Time? | Phép quickplay | 450 | -50 | -111% | Âm giá trị (−111%): +1000 một lượt đổi lấy −500 vĩnh viễn. +1500 ATK; hình phạt chỉ −500 ATK tới hết lượt kế tiếp. | 375 | -17% | yếu |
| F1-17 | Simply Lovely | Q L7 | 3800 | 4120 | +8% | — | 4120 | +8% | ổn |
| F1-18 | Toto Đập Bàn | Bẫy normal | 550 | 440 | -20% | Hơi yếu (−20%); giữ. | 440 | -20% | yếu |
| F1-19 | Is That Glock? | Phép quickplay | 450 | 300 | -33% | Lá kết liễu hẹp (−33%); giữ. | 300 | -33% | RẤT YẾU |
| F1-20 | Leclerc Khóc Rồi Đua Tiếp | Q L4 | 2500 | 2588 | +4% | Phiên dedup đổi (f9ee371): bỏ +1000 ATK. | 2588 | +4% | ổn |
| F1-21 | Vòng Phân Hạng | Phép normal | 500 | 700 | +40% | Tìm + gọi quái 7 sao ("Simply Lovely" 2700) không cần tế ngay lượt đó (+40%). Đổi "không cần tế" thành "chỉ cần 1 vật tế". | 575 | +15% | ổn |
| F1-E1 | Xe Đua Công Thức 1 | Synchro L6 | 3230 | 3540 | +10% | Combo DRS: 3 đòn 2400 chỉ khi đối thủ đông quái hơn, nên thường dùng để dọn sân, khó kết liễu. Giữ. | 3540 | +10% | ổn |
| F1-E2 | Pit Crew Hai Giây | Synchro L4 | 2210 | 3000 | +36% | Synchro 4 sao né hiệu ứng mỗi lượt (+36%). 1800/1200 → 1500/1000. Vẫn +18%. | 2600 | +18% | mạnh |
| F1-E3 | Drive To Survive | Synchro L7 | 3740 | 4350 | +16% | +16%: đúng ngưỡng; giữ. | 4350 | +16% | mạnh |
| F1-E4 | Nhà Vô Địch Thế Giới | Synchro L9 (3 ng.liệu) | 4845 | 4750 | -2% | — | 4750 | -2% | ổn |
| F1-E5 | Cờ Ca-rô Về Đích | Synchro L8 | 4250 | 3950 | -7% | — | 3950 | -7% | ổn |

<details><summary>Chi tiết giá Mở rộng 08 — Hệ F1</summary>

- **F1-1** 800/600 · tìm 1 lá từ bộ +450
- **F1-2** trả 1 quái F1 về tay (né + dùng lại hiệu ứng) +200; gọi thêm 1 quái từ tay +350
- **F1-3** +800 ATK ~2 lượt +400
- **F1-4** +300 ATK lâu dài +210; miễn phá bởi hiệu ứng đối thủ +400
- **F1-5** đánh 2 lần ×0.5 (chỉ khi đối thủ đông quái hơn) +500
- **F1-6** lượt này không ai đánh trực tiếp, mỗi quái đánh 1 lần +450
- **F1-7** hoãn 1 hiệu ứng quái tới End Phase (mất nhịp) +450
- **F1-8** tìm 1 lá từ bộ ×0.4 +180
- **F1-9** vô hiệu 1 hiệu ứng bất kỳ ×2.1 (lá thứ 2 mỗi lượt, ~3 lượt) +1575
- **F1-10** 2100/1500 · miễn mọi Phép/Bẫy trừ Lốp/DRS +400
- **F1-11** 1000/1000 · bốc 1 ×0.6 +240
- **F1-12** cứu quái F1 về tay +350; hồi 1000 LP +250
- **F1-13** quái tấn công còn nửa ATK gốc +450
- **F1-14** 1200/2000 · hồi 300 LP ×1.5 +113; tag chéo +100
- **F1-15** 1700/1100 · đánh thẳng khi đối thủ toàn quái thủ ×0.3 +300
- **F1-16** +1000 ATK tới hết lượt +300; ATK gốc −500 vĩnh viễn -350
- **F1-17** 2700/2000 · bốc 1 ×1.05 +420
- **F1-18** phá 1 lá ×0.8 +440
- **F1-19** thêm 1 đòn đánh thẳng khi đối thủ ≤1000 LP +300
- **F1-20** 1500/1300 · hồi sinh 1 ×0.75 (1 lần/lượt, bị phá khi đang thua: hồi sinh ở Standby kế) +338; tag chéo +100
- **F1-21** tìm 1 lá từ bộ +450; triệu hồi thường không cần tế ×0.5 +250
- **F1-E1** 2400/1800 · có DRS: đánh 3 lần ×0.3 +240
- **F1-E2** 1800/1200 · Nhanh: trả + gọi lại 1 quái F1 (né + dùng lại hiệu ứng) ×1.5 +600
- **F1-E3** 2600/2200 · lấy 1 lá từ mộ/Extra +350; quái F1 khác không bị phá lượt này +300
- **F1-E4** 3100/2500 · miễn hiệu ứng quái yếu hơn của đối thủ +400
- **F1-E5** 2800/2000 · khoá Bẫy khi tấn công ×0.5 +150

</details>

## Mở rộng 13 — Hệ JoJo

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| JJ1 | Yare Yare Daze | Q L4 | 2500 | 2650 | +6% | — | 2650 | +6% | ổn |
| JJ2 | Kono Dio Da! | Q L4 | 2500 | 2370 | -5% | — | 2370 | -5% | ổn |
| JJ3 | Oh? You're Approaching Me? | Q L4 | 2500 | 2430 | -3% | — | 2430 | -3% | ổn |
| JJ4 | NIGERUNDAYO! | Q L3 | 1900 | 1900 | 0% | — | 1900 | 0% | ổn |
| JJ5 | Câu Tiếp Theo Của Ngươi Là… | Q L4 | 2500 | 2340 | -6% | — | 2340 | -6% | ổn |
| JJ6 | I, Giorno Giovanna, Have a Dream | Q L4 | 2500 | 2734 | +9% | — | 2734 | +9% | ổn |
| JJ7 | Rerorerorero | Q L3 | 1900 | 1938 | +2% | — | 1938 | +2% | ổn |
| JJ8 | WRYYYYY | Q L5 | 3000 | 2990 | 0% | — | 2990 | 0% | ổn |
| JJ9 | ORA ORA ORA | Q L4 | 2500 | 2850 | +14% | +14%. Cùng Star Platinum (JJ-E2) là nguồn đánh nhiều lần chính; đề xuất siết ở JJ-E2. | 2850 | +14% | ổn |
| JJ10 | MUDA MUDA MUDA | Q L4 | 2500 | 2630 | +5% | — | 2630 | +5% | ổn |
| JJ11 | ZA HANDO! | Q L3 | 1900 | 2125 | +12% | — | 2125 | +12% | ổn |
| JJ12 | Killer Queen Đã Chạm Vào Lá Đó | Q L4 | 2500 | 2675 | +7% | — | 2675 | +7% | ổn |
| JJ13 | Arrivederci | Q L4 | 2500 | 2100 | -16% | Yếu (−16%). Thêm: khi trang bị, người dùng +300 ATK. | 2310 | -8% | ổn |
| JJ14 | ゴゴゴゴ | Phép field | 650 | 480 | -26% | Hơi yếu (−26%) riêng lẻ; ゴ còn trả cho Pillar Men và Roundabout. Giữ. | 480 | -26% | yếu |
| JJ15 | Toki wo Tomare | Phép normal | 500 | 240 | -52% | Điểm thấp nhưng là đường **thắng trong 1 lượt**: khoá phản ứng + Star Platinum đánh 3 lần + "ROAD ROLLER DA!". Theo gợi ý của phiên JoJo: lượt đó tổng sát thương chiến đấu bạn gây ra tối đa 4000. Giữ "1 lần/trận" và hình phạt mất Battle Phase. | 240 | -52% | RẤT YẾU |
| JJ16 | ROAD ROLLER DA! | Phép normal | 500 | 385 | -23% | Đã áp: phiên JoJo giữ điều kiện "người dùng mang Stand" (chặt hơn đề xuất "có quái jojo") và bỏ vế 500 sát thương. Hơi yếu (−23%), chấp nhận vì không thể bị vô hiệu sau Toki wo Tomare. | 385 | -23% | yếu |
| JJ17 | JoJo Pose | Phép quickplay | 450 | 650 | +44% | Phép Nhanh bảo vệ 2 lớp + thêm ゴ (+44%). Bỏ vế "không bị phá bởi hiệu ứng", giữ không bị chọn làm mục tiêu. | 450 | 0% | ổn |
| JJ18 | Giorno's Theme | Phép continuous | 650 | 990 | +52% | Mỗi trận chiến với người dùng mang Stand là xoá quái đó, không giới hạn (+54%). **1 lần/lượt**. | 770 | +18% | mạnh |
| JJ19 | Ngươi Có Nhớ Mình Đã Ăn Bao Nhiêu Ổ Bánh Mì Không? | Bẫy normal | 550 | 450 | -18% | Hơi yếu (−18%); giữ. | 450 | -18% | yếu |
| JJ20 | Pillar Men Thức Giấc | Q L8 | 4200 | 4020 | -4% | — | 4020 | -4% | ổn |
| JJ21 | Roundabout | Phép quickplay | 450 | 315 | -30% | Lá nối hệ (−27%); giữ. | 315 | -30% | yếu |
| JJ22 | Is This a JoJo Reference? | Bẫy counter | 500 | 575 | +15% | — | 575 | +15% | ổn |
| JJ23 | Daga Kotowaru | Bẫy counter | 500 | 300 | -40% | Lá tech (−40%); giữ. | 300 | -40% | RẤT YẾU |
| JJ-E1 | Mũi Tên Stand | Link-1 | 1100 | 1100 | 0% | — | 1100 | 0% | ổn |
| JJ-E2 | Yare Yare… Star Platinum | Link-2 | 2200 | 2900 | +32% | Link-2 dọn 3 quái/lượt (+32%), và là mắt xích của combo Toki wo Tomare. Tối đa **2** lần. | 2400 | +9% | ổn |
| JJ-E3 | ZA WARUDO | Link-3 | 3300 | 3150 | -5% | −5%: ổn. Đồng ý gợi ý của phiên JoJo (chỉ dùng khi có người dùng ở ô mũi tên) nếu muốn khớp chất "Stand không rời người dùng"; không bắt buộc. Lưu ý cộng dồn với "To be continued", "Nói Thế Thì Chịu": mỗi lá 1 lần/trận nên chấp nhận được. | 3150 | -5% | ổn |
| JJ-E4 | Killer Queen Daisan no Bakudan: Bites the Dust | Link-3 | 3300 | 3300 | 0% | Điểm ổn (0%) nhưng "tua lại lượt" cần engine chụp toàn bộ trạng thái — lá duy nhất cần, rủi ro lỗi cao. Dùng phương án dự phòng của phiên JoJo: "triệu hồi đặc biệt tối đa 3 quái của bạn bị phá trong lượt này; trả các quái đối thủ triệu hồi trong lượt này về tay/Extra Deck". | 3150 | -5% | ổn |
| JJ-E5 | Gold Experience Requiem | Link-4 | 4400 | 4080 | -7% | −7%: ổn nhờ "1 lần/lượt"; không cần siết thêm. | 4080 | -7% | ổn |

<details><summary>Chi tiết giá Mở rộng 13 — Hệ JoJo</summary>

- **JJ1** 1600/1200 · tìm 1 lá từ bộ +450
- **JJ2** 1200/1500 · Lật: gọi Stand từ bộ + trang bị ×0.7 +420
- **JJ3** 1500/1500 · bị đánh: gắn Stand từ tay + quái tấn công −500 ×0.6 +180
- **JJ4** 1100/900 · chặn đòn, tự về tay cùng Stand ×1.5 +450; mất nhịp -100
- **JJ5** 1400/1400 · bốc 1 ×0.6 (đoán đúng loại) +240
- **JJ6** 1700/1000 · hồi sinh 1 +450; +300 ATK lâu dài ×0.4 +84
- **JJ7** 1200/800 · tìm 1 lá từ bộ ×0.75 (~50% lật trúng lá jojo) +338
- **JJ8** 2000/1000 · không bị phá bởi hiệu ứng ×0.7 +280; 1 ゴ ×1.4 +210
- **JJ9** 1500/1000 · +500 ATK lâu dài +350; người dùng đánh quái 2 lần +500
- **JJ10** 1400/1100 · +400 ATK lâu dài +280; đối thủ không phản ứng khi người dùng tấn công +400
- **JJ11** 1200/600 · trả 1 lá về tay ×1.5 +675; lượt đó không đánh thẳng -50
- **JJ12** 1300/1100 · phá 1 lá ×1.5 (counter Bom rồi phá) +825
- **JJ13** 1400/1200 · quái bị phá trong chiến đấu bị loại bỏ +100
- **JJ14** quái đối thủ −100/ゴ (~3 ゴ × 2 quái) +480
- **JJ15** đối thủ không phản ứng suốt Battle Phase ×0.6 (cần ZA WARUDO) +540; mất Battle Phase lượt sau -300
- **JJ16** phá 1 lá ×0.7 (cần người dùng đang mang Stand) +385
- **JJ17** 1 quái miễn mục tiêu + miễn phá 1 lượt +500; 1 ゴ +150
- **JJ18** phá 1 lá ×1.8 (mọi quái chiến đấu với người dùng mang Stand) +990
- **JJ19** quái tấn công −100/lá mộ đối thủ (tối đa −1500) +450
- **JJ20** 2700/2000 · tự gọi: tế 1 + bỏ 3 ゴ +50; +300 ATK tới hết lượt ×3 +270
- **JJ21** tìm "To be continued" / 2 ゴ + bốc 1 ×0.7 (khi đang thua) +315
- **JJ22** vô hiệu 1 hiệu ứng bất kỳ ×0.7 (bản thứ 2+ của 1 lá (bộ hay chơi 3 bản)) +525; loại bỏ +50
- **JJ23** vô hiệu bỏ bài/gửi mộ/cướp quái + bốc 1 ×0.3 +300
- **JJ-E1** 700/LINK · tìm 1 lá từ bộ +450; chỉ đánh khi có người dùng được chỉ tới -50
- **JJ-E2** 2000/LINK · đánh quái tới 3 lần (lần 2–3 −500) +1000; chỉ đánh khi có người dùng được chỉ tới -100
- **JJ-E3** 2500/LINK · 1 lần/trận: bỏ Battle Phase đối thủ +750; chỉ đánh khi có người dùng được chỉ tới -100
- **JJ-E4** 2300/LINK · 1 lần/trận: tua lại lượt đối thủ +1500; hiến 1 người dùng -400; chỉ đánh khi có người dùng được chỉ tới -100
- **JJ-E5** 3000/LINK · vô hiệu + xáo vào bộ lá nhắm nó hoặc quái được chỉ tới ×0.9 (1 lần/lượt) +1080

</details>

## Mở rộng 10 — Hệ Chiikawa

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| CW1 | Chiikawa Khóc | Q L2 | 1300 | 1590 | +22% | **Luật Khóc (áp cho cả hệ):** chặn cả hiệu ứng phá thì mỗi quái 2 sao có 1 lần miễn phá mỗi lượt, kể cả trước "Chiến Tranh Meme" hay Raigeki-loại. Chỉ chặn **đòn tấn công** (hiệu ứng phá dành cho "Mắt Rưng Rưng"). Với luật đó lá này +11%. | 1440 | +11% | ổn |
| CW2 | Nantoka Nare! (Rồi Sẽ Ổn Thôi!) | Q L3 | 1900 | 2060 | +8% | — | 2060 | +8% | ổn |
| CW3 | Hachiware Ôm Đàn Hát | Q L3 | 1900 | 1903 | 0% | Thêm tag `meo` (fe20d57): +5%, ổn; Mèo Lắc Đầu, Pate Thưởng và Synchro Mèo dùng được lá này. | 1903 | 0% | ổn |
| CW4 | Ura! Yaha! | Q L3 | 1900 | 2030 | +7% | +7%: không quá mạnh — kỳ vọng chỉ ~0.33 quái bị phá, và 1/6 tự mất lá. Giữ. | 2030 | +7% | ổn |
| CW5 | Usagi Cướp Đồ Ăn | Q L2 | 1300 | 1206 | -7% | — | 1206 | -7% | ổn |
| CW6 | Momonga Đòi Được Khen | Q L2 | 1300 | 1912 | +47% | Thân 2 sao 900 ATK + Khóc + đốt (+47%). 900/700 → 600/500; Khóc theo luật mới (chỉ chặn đòn tấn công). | 1362 | +5% | ổn |
| CW7 | Rakko Ăn Parfait | Q L6 | 3400 | 4172 | +23% | Quái 6 sao tự gọi không cần tế + tìm bài mỗi lần thắng trận (+23%). 2400/1800 → 2200/1600. | 3872 | +14% | ổn |
| CW8 | Kurimanju "Puhaa!" | Q L4 | 2500 | 2400 | -4% | — | 2400 | -4% | ổn |
| CW9 | Shisa Làm Thêm Ở Tiệm Ramen | Q L3 | 1900 | 1925 | +1% | — | 1925 | +1% | ổn |
| CW10 | Kani | Q L1 | 700 | 1100 | +57% | Lá 1 sao = 2 nguyên liệu Link (+57%; cùng khuôn CKG10 đã bỏ vế bốc bài). 500/500 → 300/300. Vẫn +14% vì ngân sách 1 sao nhỏ. | 800 | +14% | ổn |
| CW11 | Áo Giáp Lao Động | Q L4 | 2500 | 2960 | +18% | Cùng "Nhổ Cỏ" là bốc 1 mỗi lượt trên thân 4 sao chỉ số đầy đủ (+18%). DEF 1800 → 1400. | 2760 | +10% | ổn |
| CW12 | Kimera | Q L4 | 2500 | 1680 | -33% | Điểm thấp (−33%) nhưng **lỗi thiết kế:** quái đặt sang sân đối thủ thì đối thủ dùng được — đánh bạn 1800, tế để Tribute Summon (Tổng Tài), làm nguyên liệu Xyz hạng 4 / Link. Thêm: "khi ở sân đối thủ, lá này không thể tấn công, không thể bị tế và không làm nguyên liệu, trừ cho quái Chiikawa". "Bốc 4 lá" mà phiên Chiikawa lo không xảy ra: 1 Kimera không thể vừa bị phá trong chiến đấu vừa làm nguyên liệu cho "Hachiware Hóa Kimera". | 2080 | -17% | yếu |
| CW13 | Nhổ Cỏ | Phép continuous | 650 | 635 | -2% | — | 635 | -2% | ổn |
| CW14 | Kỳ Thi Thảo Phạt Cấp 5 | Phép field | 650 | 800 | +23% | +500 → +300 ATK (+23%). | 640 | -2% | ổn |
| CW15 | Cây Chĩa Sasumata | Phép equip | 500 | 665 | +33% | +700/+1200 → +500/+900 (+33%). | 490 | -2% | ổn |
| CW16 | Nanka Chiisakute Kawaii Yatsu | Phép normal | 500 | 585 | +17% | +17%: lá tìm bài của hệ; chấp nhận. | 585 | +17% | mạnh |
| CW17 | Ôm Nhau Đông Đủ | Bẫy normal | 550 | 540 | -2% | — | 540 | -2% | ổn |
| CW18 | Mắt Rưng Rưng | Bẫy counter | 500 | 575 | +15% | — | 575 | +15% | ổn |
| CW19 | Ramen Rou Lấy Rồi!! | Phép normal | 500 | 410 | -18% | Hơi yếu (−18%); giữ. | 410 | -18% | yếu |
| CW20 | Chui Vào Chăn | Phép quickplay | 450 | 595 | +32% | Bảo vệ 2 quái khỏi mọi kiểu phá (+33%). Chỉ không bị phá **bởi chiến đấu**. | 500 | +11% | ổn |
| CW-E1 | Đội Thảo Phạt Ba Người | Link-3 | 3300 | 3270 | -1% | — | 3270 | -1% | ổn |
| CW-E2 | Chiikawa Nổi Giận | Link-2 | 2200 | 1760 | -20% | Yếu (−20%). ATK gốc 1200 → 1400. | 1960 | -11% | ổn |
| CW-E3 | Chiikawa Và Hachiware | Link-2 | 2200 | 2200 | 0% | — | 2200 | 0% | ổn |
| CW-E4 | Rakko Hạng Nhất Bảng Thảo Phạt | Link-4 | 4400 | 3580 | -19% | Thấp trên giấy (−19%) nhưng "đánh mọi quái" là dọn sân; giữ. | 3580 | -19% | yếu |
| CW-E5 | Hachiware Hóa Kimera | Link-2 | 2200 | 2200 | 0% | 0%. Ghi chú: cho đối thủ bốc 1 cũng giúp bộ Phong Ấn đối diện; chấp nhận vì nhỏ. | 2200 | 0% | ổn |

<details><summary>Chi tiết giá Mở rộng 10 — Hệ Chiikawa</summary>

- **CW1** 500/800 · Có thể Khóc (chặn đòn tấn công HOẶC hiệu ứng phá, 1 lần/lượt) +450; bốc 1 ×0.6 (làm nguyên liệu Link khi có Dũng Cảm) +240
- **CW2** 1200/1000 · gọi 1 quái từ bộ ×0.6 (cần "Chiikawa Khóc") +360
- **CW3** 1000/1200 · hồi 500 + 1 Dũng Cảm khi bạn Khóc ×0.9 +203; tag chéo meo (fe20d57): nhận hỗ trợ hệ Mèo +100
- **CW4** 1400/600 · xúc xắc: 1/3 phá 1 quái, 1/3 bốc 1, 1/6 phá Phép/Bẫy, 1/6 tự phá +330
- **CW5** 1000/300 · xúc xắc: lẻ đối thủ bỏ 1 / chẵn bạn bỏ 1 ×0.75 +56
- **CW6** 900/700 · Có thể Khóc (chặn đòn tấn công HOẶC hiệu ứng phá, 1 lần/lượt) +450; đốt 300 ×0.9 (mỗi lần Khóc) +162; tag chéo +100; khó làm nguyên liệu Link -50
- **CW7** 2400/1800 · tự triệu hồi đặc biệt (khả năng 0.6) +300; tìm 1 lá từ bộ ×1.0499999999999998 (mỗi lần phá quái trong chiến đấu) +472; tag chéo +100
- **CW8** 1200/1600 · hồi 600 LP ×2 +300; 2 tag chéo +100
- **CW9** 1000/1400 · bỏ 2 Cỏ: tìm 1 Phép ×1.5 +225
- **CW10** 500/500 · tính là 2 nguyên liệu Link +350
- **CW11** 1500/1800 · bốc 1 ×1.4 (mỗi lượt có đặt Cỏ (Nhổ Cỏ)) +560
- **CW12** 1800/0 · gửi thân 1800 ATK sang đối thủ (họ đánh / tế / làm nguyên liệu được) -600; bốc 2 ×0.6 (bị quái Chiikawa phá trong chiến đấu) +480
- **CW13** 1 Cỏ ×3.9 (1–2 Cỏ mỗi lượt) +585; đổi 3 Cỏ lấy 1 quái +50
- **CW14** +500 ATK cho cả hệ +400; thắng quái mạnh hơn: 2 Cỏ hoặc bốc 1 ×1 +400
- **CW15** +700 ATK lâu dài +490; +500 ATK lâu dài ×0.5 (thêm +500 cho quái ≤2 sao) +175
- **CW16** tìm 1 lá từ bộ +450; tìm 1 lá từ bộ ×0.3 (không có quái: tìm 2) +135
- **CW17** hồi sinh 2 ×0.6 +540
- **CW18** vô hiệu 1 hiệu ứng bất kỳ ×0.5 (chỉ lá phá quái Chiikawa) +375; Dũng Cảm cho mọi quái Chiikawa (~2) +200
- **CW19** hồi 1000 LP +250; bốc 1 ×0.4 (cần Shisa) +160
- **CW20** 1 quái về thủ + không bị phá 1 lượt ×1.7 +595
- **CW-E1** 2400/LINK · quái được chỉ tới Khóc thêm 1 lần ×1.5 +450; bốc 1 ×1.05 +420
- **CW-E2** 1200/LINK · +400/Dũng Cảm của nguyên liệu (~2) +560
- **CW-E3** 1600/LINK · quái Chiikawa được chỉ tới không bị nhắm +300; 1 Cỏ ×2 +300
- **CW-E4** 3000/LINK · đánh mọi quái đối thủ ×0.5 +400; 2 Cỏ ×0.6 +180
- **CW-E5** 1800/LINK · bạn bốc 2, đối thủ bốc 1 +400

</details>

## Mở rộng 11 — Hệ Project Sekai

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| PJ1 | Hoshino Ichika | Q L4 | 2500 | 2650 | +6% | — | 2650 | +6% | ổn |
| PJ2 | Tenma Saki | Q L3 | 1900 | 1940 | +2% | — | 1940 | +2% | ổn |
| PJ3 | Shizuku Lạc Đường | Q L4 | 2500 | 2600 | +4% | Ổn; lưu ý lá vắng mặt suốt lượt đối thủ nên không chặn đòn được. | 2600 | +4% | ổn |
| PJ4 | Airi Không Bỏ Cuộc | Q L3 | 1900 | 2330 | +23% | Quái 3 sao bị phá là gọi quái từ bộ (+23%). 1300/1100 → 1100/900. | 2030 | +7% | ổn |
| PJ5 | Akito Và Thẻ Một Sao | Q L4 | 2500 | 2400 | -4% | — | 2400 | -4% | ổn |
| PJ6 | Toya Mất Full Combo | Q L4 | 2500 | 2595 | +4% | — | 2595 | +4% | ổn |
| PJ7 | Tenma Tsukasa, Ngôi Sao Tương Lai! | Q L4 | 2500 | 2620 | +5% | — | 2620 | +5% | ổn |
| PJ8 | Wonderhoy! | Q L3 | 1900 | 1920 | +1% | — | 1920 | +1% | ổn |
| PJ9 | Rui Và Phát Minh Nổ Tung | Q L4 | 2500 | 2700 | +8% | Điểm ổn (+8%) nhưng có vòng lặp: phá "Airi Không Bỏ Cuộc" (PJ4, bị phá thì gọi quái từ bộ) hoặc "Toya" là mỗi lượt +1 lá. Đổi chi phí thành **gửi** 1 lá khác của bạn xuống mộ (không tính là bị phá). | 2475 | -1% | ổn |
| PJ10 | Nene-Robo | Q L2 | 1300 | 1275 | -2% | — | 1275 | -2% | ổn |
| PJ11 | Kanade Không Ngủ | Q L4 | 2500 | 3040 | +22% | Đặt Combo ở End Phase của **cả hai** người (~6 Combo / 3 vòng, +22%), Full Combo quá nhanh. Chỉ End Phase **của bạn**. | 2645 | +6% | ổn |
| PJ12 | Mafuyu Mắt Vô Hồn | Q L4 | 2500 | 3300 | +32% | Tường không chết trong chiến đấu với chỉ số cao + gọi "25-ji" (Synchro 8 sao vô hiệu hiệu ứng) không cần Tuner (+32%). 1600/1600 → 1400/1000. **Luật:** quái Extra Deck gọi "bỏ qua điều kiện" không được tính là triệu hồi đúng cách, nên rời sân rồi thì không hồi sinh được; engine cần cờ này. | 2800 | +12% | ổn |
| PJ13 | Miku Sekai Lớp Học | Q L2 | 1300 | 1740 | +34% | Tuner 2 sao vừa sinh Combo vừa bốc bài (+34%). 800/800 → 500/500. | 1290 | -1% | ổn |
| PJ14 | Miku Sekai Sân Khấu | Q L3 | 1900 | 2250 | +18% | DEF 1000 → 600 (+18%). Cùng khuôn "gọi từ tay + đổi mục tiêu" với CKG13 (expansion-07); phiên dedup có thể xét. | 2050 | +8% | ổn |
| PJ15 | Miku Sekai Đường Phố | Q L3 | 1900 | 1925 | +1% | — | 1925 | +1% | ổn |
| PJ16 | KAITO Sekai Xứ Sở Diệu Kỳ | Q L2 | 1300 | 1788 | +38% | Tuner 2 sao hồi máu mỗi lượt + lấy lại bài (+38%). 700/900 → 500/500. | 1388 | +7% | ổn |
| PJ17 | Miku Sekai Trống Rỗng | Q L1 | 700 | 1100 | +57% | Lá 1 sao (+57%, kiểu "Mặt cười :)"). 400/400 → 200/200. | 800 | +14% | ổn |
| PJ18 | Live! Cả Unit Lên Sân Khấu | Phép normal | 500 | 910 | +82% | 1 lá ra 3 thân quái (+82%). Tối đa **2** quái (1 có thể là Virtual Singer từ bộ); lượt này chỉ triệu hồi đặc biệt từ Extra Deck quái Synchro Sekai. Vẫn +20%: lá trụ của hệ. | 600 | +20% | mạnh |
| PJ19 | Event: Cày Rank Xuyên Đêm | Phép field | 650 | 600 | -8% | Máy Combo của hệ; Combo tính nửa giá vì đã tính ở lá tiêu Combo. | 600 | -8% | ổn |
| PJ20 | Gacha Lệch | Phép normal | 500 | 485 | -3% | — | 485 | -3% | ổn |
| PJ21 | Rớt Combo Ở Nốt Cuối | Bẫy normal | 550 | 108 | -80% | Rất yếu (−80%): chuỗi 3 mắt xích hiếm. Ngưỡng 3 → 2 mắt xích. Vẫn yếu: lá tech. | 180 | -67% | RẤT YẾU |
| PJ22 | All Perfect! | Phép quickplay | 450 | 903 | +101% | Đổi Combo lấy phá bài quá rẻ: 9 Combo = 4 lá (+101%). Cứ **3** Combo phá 1 lá, **tối đa 2** lá. | 518 | +15% | ổn |
| PJ23 | Chơi Ngón Cái Hay Ngón Trỏ? | Phép quickplay | 450 | 400 | -11% | — | 400 | -11% | ổn |
| PJ24 | Honami Chăm Cả Nhóm | Q L3 | 1900 | 1885 | -1% | — | 1885 | -1% | ổn |
| PJ25 | Shiho Lạnh Lùng | Q L4 | 2500 | 2390 | -4% | — | 2390 | -4% | ổn |
| PJ26 | Minori Không Bao Giờ Bỏ Cuộc | Q L3 | 1900 | 1750 | -8% | Phiên dedup đổi (478f881): không còn hồi sinh khi Combo về 0. −8%, ổn. | 1750 | -8% | ổn |
| PJ27 | Haruka, Idol Hoàn Hảo | Q L4 | 2500 | 2372 | -5% | — | 2372 | -5% | ổn |
| PJ28 | Kohane Buồn Ngủ | Q L3 | 1900 | 1740 | -8% | — | 1740 | -8% | ổn |
| PJ29 | An Shiraishi | Q L4 | 2500 | 2416 | -3% | — | 2416 | -3% | ổn |
| PJ30 | Ena Chụp Selfie | Q L4 | 2500 | 2500 | 0% | — | 2500 | 0% | ổn |
| PJ31 | Mizuki Giữ Bí Mật | Q L3 | 1900 | 2080 | +9% | — | 2080 | +9% | ổn |
| PJ-E1 | Leo/need: Ready Steady | Synchro L7 | 3740 | 4190 | +12% | — | 4190 | +12% | ổn |
| PJ-E2 | MORE MORE JUMP!: Thần Tượng Đứng Dậy | Synchro L7 | 3740 | 4185 | +12% | — | 4185 | +12% | ổn |
| PJ-E3 | Vivid BAD SQUAD: Vượt Qua RAD WEEKEND | Synchro L8 | 4250 | 4410 | +4% | — | 4410 | +4% | ổn |
| PJ-E4 | Wonderlands×Showtime: Show Phải Tiếp Tục | Synchro L7 | 3740 | 4260 | +14% | — | 4260 | +14% | ổn |
| PJ-E5 | 25-ji, Nightcord de.: Bài Hát Cứu Rỗi | Synchro L8 | 4250 | 5213 | +23% | Synchro vô hiệu hiệu ứng quái mỗi lượt, lại là đích của "Mafuyu" (gọi không cần Tuner) (+23%). 2600/2600 → 2400/2000. | 4713 | +11% | ổn |

<details><summary>Chi tiết giá Mở rộng 11 — Hệ Project Sekai</summary>

- **PJ1** 1600/1200 · tìm 1 lá từ bộ +450
- **PJ2** 1200/1000 · bốc 1 ×0.6 (khi Synchro quái leoneed) +240
- **PJ3** 1800/1000 · không đánh: biến mất tới Standby sau + bốc 1 ×0.6 +300
- **PJ4** 1300/1100 · gọi 1 quái từ bộ ×0.8 +480
- **PJ5** 1700/1000 · tính 1 hoặc 4 sao cho Synchro +200
- **PJ6** 1500/1500 · rớt combo: tự gọi từ tay/mộ + 2 Combo ×0.5 +345
- **PJ7** 1800/800 · khiêu khích (taunt) +300; 1 Combo +120
- **PJ8** 1000/1000 · 2 Combo +240; tìm 1 lá từ bộ ×0.4 (cần Tsukasa) +180
- **PJ9** 1400/1400 · phá 1 lá mình để phá 1 lá đối thủ (với quái "khi bị phá" thì là lợi) ×1.5 +600
- **PJ10** quái wxs không chết trong chiến đấu 1 lần/lượt ×1.5 +375
- **PJ11** 1300/1700 · 6 Combo +720; −300 DEF mỗi End Phase -200; 1 Tín chỉ ×1.8 (nếu có quái Sinh Viên) +270; tag chéo +100
- **PJ12** 1600/1600 · không chết trong chiến đấu +400; sau 3 lần: gọi Synchro niigo bỏ qua điều kiện ×0.4 +400; tag chéo +100
- **PJ13** 800/800 · 1 Combo +120; bốc 1 ×0.8 (làm nguyên liệu Synchro leoneed) +320; tag vocaloid +100
- **PJ14** 1000/1000 · gọi thêm 1 quái từ tay +350; đổi mục tiêu tấn công +300; tag vocaloid +100
- **PJ15** 1200/800 · +500 ATK tới hết lượt +150; +500 ATK tới hết lượt ×0.5 (Full Combo: +1000) +75; tag vocaloid +100
- **PJ16** 700/900 · hồi 500 LP ×1.5 +188; lấy 1 lá từ mộ/Extra +350; tag vocaloid +100
- **PJ17** 400/400 · từ mộ: loại bỏ + tìm 1 Phép Sekai +400; tag vocaloid +100
- **PJ18** gọi tới 3 quái (1 Virtual Singer từ bộ) ×0.7 (chỉ làm nguyên liệu Synchro) +910
- **PJ19** 6 Combo +360; +300 ATK cho cả hệ +240; bỏ 7 Combo: bốc 2 (đổi ngang) +0
- **PJ20** trả 1000 LP -250; lật 3: lấy mọi quái Sekai (~1.5), không có thì bốc 1 +735
- **PJ21** đốt 600 ×0.3 (cần chuỗi ≥3 mắt xích) +108
- **PJ22** 2 Combo = phá 1 lá (6 Combo → 3 lá) ×0.7 (cần Full Combo) +903
- **PJ23** ngón cái: 1 Combo +300 / ngón trỏ: đánh thêm 1 lần +400
- **PJ24** 1000/1400 · hồi 500 LP +125; 1 Combo ×0.5 +60
- **PJ25** 1700/900 · miễn đổi thế bởi đối thủ +100; +500 ATK lâu dài ×0.4 (Synchro leoneed) +140
- **PJ26** 1100/1100 · sắp bị phá: bỏ 3 Combo thay thế +100
- **PJ27** 1600/1400 · 1 Combo ×0.6 +72
- **PJ28** 800/1400 · 1 Combo ×2 +240
- **PJ29** 1700/1000 · 2 Combo ×0.9 +216
- **PJ30** 1500/1300 · lấy 1 lá từ mộ/Extra +350
- **PJ31** 1200/1200 · bốc 1 ×0.7 (Lật) +280
- **PJ-E1** 2500/2000 · tìm 1 lá từ bộ +450; quái leoneed khác miễn phá bởi hiệu ứng ×0.6 +240
- **PJ-E2** 2400/2400 · quái mmj bị phá: hồi 1000 + bốc 1 ×0.9 +585
- **PJ-E3** 2600/2000 · +200/Combo (~4) +560; Full Combo: đánh 2 lần ×0.5 +250
- **PJ-E4** 2500/2200 · 1 quái đối thủ không đánh 2 lượt ×1.5 +600; 1 Combo +60
- **PJ-E5** 2600/2600 · vô hiệu hiệu ứng quái ×1.5 +900; phá 1 lá ×0.75 (Full Combo: phá luôn) +413

</details>

## Mở rộng 12 — Hệ Đấu Đồ (DD)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| DD1 | Gấu Trúc Mặt Người 熊猫头 | Q L4 | 2500 | 3110 | +24% | Vừa đào bài bằng Scale vừa tìm Phép/Bẫy khi Pendulum Summon (+30%); cùng "Nhóm Chat Đấu Đồ" là mỗi Phép/Bẫy của đối thủ cho bạn bốc 2 (đề xuất chính ở DD11). 1500/1200 → 1300/1000. Vẫn +12%: lá mở hệ. | 2810 | +12% | ổn |
| DD2 | Kim Quán Trường Cười Ha Hả 金馆长 | Q L3 | 1900 | 2450 | +29% | "Khi được triệu hồi" (mọi kiểu) nên mỗi lần Pendulum Summon lại nhét thêm quái vào Extra (+29%). Hiệu ứng quái 1 lần/lượt theo tên; 1200/900 → 1000/800. Vẫn +16%. | 2200 | +16% | mạnh |
| DD3 | Tôi Là Ai? Tôi Đang Ở Đâu? Tôi Đang Làm Gì? | Q L2 | 1300 | 1825 | +40% | Lá 2 sao có cả Scale Nhanh lẫn hiệu ứng khi triệu hồi (+40%). 700/700 → 300/300. | 1225 | -6% | ổn |
| DD4 | Tôi Chỉ Ra Ngoài Mua Xì Dầu 打酱油 | Q L1 | 700 | 763 | +9% | — | 763 | +9% | ổn |
| DD5 | Nằm Thẳng 躺平 | Q L3 | 1900 | 1750 | -8% | — | 1750 | -8% | ổn |
| DD6 | City Không City? City不City | Q L4 | 2500 | 2730 | +9% | — | 2730 | +9% | ổn |
| DD7 | Tôi Và Các Bạn Nhỏ Của Tôi Đều Kinh Ngạc | Q L4 | 2500 | 2805 | +12% | — | 2805 | +12% | ổn |
| DD8 | Tôi Đã Dùng Hết Sức Mạnh Hồng Hoang 洪荒之力 | Q L6 | 3400 | 3625 | +7% | — | 3625 | +7% | ổn |
| DD9 | Tôi Khó Quá Rồi 我太难了 | Q L2 | 1300 | 1818 | +40% | Lá 2 sao có Scale lấy lại bài + tự quay về Vùng Pendulum (+40%). 600/900 → 300/600. | 1368 | +5% | ổn |
| DD10 | Cậu Có Áp Lực, Tôi Có Áp Lực 你有壓力，我有壓力 | Q L4 | 2500 | 2462 | -2% | — | 2462 | -2% | ổn |
| DD11 | Nhóm Chat Đấu Đồ 斗图群 | Phép field | 650 | 960 | +48% | Bốc 1 mỗi lượt chỉ bằng việc nối chuỗi (+48%); cùng Scale của DD1 là mỗi Phép/Bẫy của đối thủ cho bạn bốc 2. Chỉ bốc khi lá Đấu Đồ của bạn là **rep cuối** (mắt xích cuối) của chuỗi. | 560 | -14% | ổn |
| DD12 | Thơm Thật! 真香 | Phép quickplay | 450 | 550 | +22% | Chép được cả lá giới hạn 1 bản ("Chiến Tranh Meme" PN17, "Cân Bằng Hoàn Hảo" CP9) = thêm 1 lần dùng lá tuyệt chiêu (+22%). Không chọn được lá có giới hạn 1 bản/bộ (cùng luật đã áp cho "Rơi Não" PN7). | 500 | +11% | ổn |
| DD13 | Duang~ | Phép quickplay | 450 | 820 | +82% | Bảo vệ + tăng ATK + tìm Scale từ 1 Phép Nhanh (+82%). Bỏ +500 ATK; vế đặt Scale chỉ khi lá này là **rep cuối** (không phải chỉ rep ảnh). Vẫn +29%: lá trụ của cơ chế rep cuối; theo dõi. | 580 | +29% | mạnh |
| DD14 | Giả Quân Bằng, Mẹ Cậu Gọi Về Ăn Cơm | Phép normal | 500 | 700 | +40% | Nhìn đối xứng nhưng quái Fusion/Synchro/Xyz/Link của đối thủ bị trả về Extra Deck = bị xoá, còn quái của bạn chỉ về tay (+40%). Chỉ chọn quái **Main Deck**. | 400 | -20% | yếu |
| DD15 | Tỏi Chim, Tỏi Chim 蒜鸟蒜鸟 | Bẫy counter | 500 | 600 | +20% | +20%. Lưu ý: nếu quái tấn công là quái Extra Deck thì "về tay" = về Extra Deck (xoá luôn); mạnh hơn điểm một chút, chấp nhận vì là Bẫy Phản 1 lần. | 600 | +20% | mạnh |
| DD16 | Rất Mạn Diệu 很曼妙 | Bẫy normal | 550 | 620 | +13% | — | 620 | +13% | ổn |
| DD17 | No Zuo No Die 不作死就不会死 | Bẫy normal | 550 | 225 | -59% | Lá tech (−59%), khắc chế Skill issue, Ý kiến hay đấy, Ký Séc, Thẻ Đen…; giữ. | 225 | -59% | RẤT YẾU |
| DD18 | Đi Làm Thì Cơ Bản, Tan Làm Thì Không Cơ Bản | Phép normal | 500 | 525 | +5% | — | 525 | +5% | ổn |
| DD19 | Đặt Mục Tiêu Nhỏ Trước Đã… | Phép normal | 500 | 400 | -20% | Hơi yếu (−20%); hợp bộ đốt/hút máu (Cà Khịa, CKG). Giữ. | 400 | -20% | yếu |
| DD20 | Nội Quyển 内卷 | Phép continuous | 650 | 450 | -31% | Hơi yếu (−31%), lá tech chống tìm bài. **Cách đếm Tín chỉ:** lá mang tag `sinh-vien` nên đã là "lá Sinh Viên ngửa" theo luật Sinh Viên; Tín chỉ trên nó được cộng chung như mọi Tín chỉ trên sân, không cần luật mới. Câu "Bạn có thể dùng Tín chỉ trên lá này cho hiệu ứng Sinh Viên" thừa, có thể bỏ. | 450 | -31% | RẤT YẾU |
| DD-E1 | Đấu Đồ Ba Trăm Hiệp | Xyz R4 | 4250 | 4300 | +1% | — | 4300 | +1% | ổn |
| DD-E2 | Vua Đấu Đồ 斗图王 | Synchro L7 | 3740 | 4213 | +13% | — | 4213 | +13% | ổn |
| DD-E3 | Kho Biểu Cảm 表情包 | Link-2 | 2200 | 2325 | +6% | — | 2325 | +6% | ổn |
| DD-E4 | Gấu Trúc Kim Quán Trường | Link-3 | 3300 | 2975 | -10% | −10%: ổn. Vô hiệu mọi thứ mỗi lượt nhưng trả 1 lá mỗi lần là giá chuẩn; nguyên liệu chỉ định 2 lá tên riêng. Giữ, theo dõi. | 2975 | -10% | ổn |
| DD-E5 | Nhìn Gì? Nhìn Mày Thì Sao? | Xyz R4 | 4250 | 4200 | -1% | — | 4200 | -1% | ổn |

<details><summary>Chi tiết giá Mở rộng 12 — Hệ Đấu Đồ (DD)</summary>

- **DD1** 1500/1200 · Pendulum: bị phá thì về Extra Deck +200; Scale Nhanh: nhét 1 quái Pendulum vào Extra + bốc 1 ×1.5 +450; tìm 1 lá từ bộ ×0.8 +360
- **DD2** 1200/900 · Pendulum: bị phá thì về Extra Deck +200; Scale: quái vừa Pendulum Summon không chết do chiến đấu +200; gửi 1 quái Pendulum từ bộ vào Extra ngửa (= tìm cho Pendulum Summon) +400
- **DD3** 700/700 · Pendulum: bị phá thì về Extra Deck +200; Scale Nhanh: quái kích hoạt hiệu ứng không được tấn công ×1.5 +375; đổi thế 1 quái +200
- **DD4** 100/100 · Pendulum: bị phá thì về Extra Deck +200; hồi 300 LP ×1.5 +113; không bị chọn làm mục tiêu +300
- **DD5** Pendulum: bị phá thì về Extra Deck +200; Scale: quái thủ +300 DEF +100; thế thủ không chết do chiến đấu +400
- **DD6** 1600/1000 · Pendulum: bị phá thì về Extra Deck +200; +300 ATK tới hết lượt ×2 +180; đánh 2 lần ×0.5 +250
- **DD7** 1400/1400 · Pendulum: bị phá thì về Extra Deck +200; 1 token ×0.7 +105; 2 token +400
- **DD8** 2300/1000 · Pendulum: bị phá thì về Extra Deck +200; +500 ATK tới hết lượt ×1.5 +225; +1000 ATK tới hết lượt ×1.5 +450; về thủ ở End Phase -50
- **DD9** 600/900 · Pendulum: bị phá thì về Extra Deck +200; lấy 1 lá từ mộ/Extra ×1.05 (Scale Nhanh khi quái Đấu Đồ bị phá) +368; bị phá thì lên Vùng Pendulum +200
- **DD10** 1800/600 · Pendulum: bị phá thì về Extra Deck +200; đốt 300 ×0.9 +162; bị đánh: mỗi bên mất 500 (đối xứng) +0
- **DD11** +200 ATK cho cả hệ +160; bốc 1 ×2 (mỗi lần rep ảnh, 1 lần/lượt) +800
- **DD12** chép 1 Phép Thường trong mộ đối thủ +500; loại bỏ lá đó +50
- **DD13** không bị phá bởi hiệu ứng +400; +500 ATK tới hết lượt +150; đặt 1 quái Pendulum từ bộ vào Vùng Pendulum ×0.6 (nếu là rep ảnh) +270
- **DD14** bốc 1 +400; quái Extra Deck của đối thủ bị "trả về tay" = về Extra (xoá) +300
- **DD15** vô hiệu đòn tấn công +300; trả 1 lá về tay +450; trả quái của mình về tay (dùng lại được) -150
- **DD16** vô hiệu hiệu ứng quái ×0.7 +420; úp lại dùng tiếp ×0.5 (nếu là rep cuối) +200
- **DD17** vô hiệu + phá lá trả LP làm chi phí ×0.3 +225
- **DD18** tìm 1 (Main 1) hoặc tìm 2 bỏ 1 (Main 2) +525
- **DD19** bốc 2 ×0.5 (đối thủ mất ≥1000 LP trong lượt) +400
- **DD20** 1 Tín chỉ ×3 (mỗi lần đối thủ tìm bài, tối đa 5) +450; bỏ 3: mỗi bên xáo 1 lá tay vào bộ (đối xứng) +0
- **DD-E1** 2400/1800 · vô hiệu Phép ×2 +900; rep cuối: gắn lá bị vô hiệu làm nguyên liệu +100
- **DD-E2** 2600/2000 · phá 1 lá ×0.75 (chuỗi ≥3, rep cuối của bạn) +413; bị phá: đặt Scale từ Extra +200
- **DD-E3** 1500/LINK · không bị chọn làm mục tiêu +300; lấy 1 lá từ mộ/Extra ×1.5 +525
- **DD-E4** 2300/LINK · Nhanh: bỏ 1 lá, vô hiệu 1 lần kích hoạt bất kỳ ×1.5 +675
- **DD-E5** 2500/1600 · ép chiến đấu ngay ở Main 1 (xoá 1 quái yếu hơn) ×2 +900

</details>

## Mở rộng 12 — lá lẻ meme Trung Quốc (CN)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| CN1 | Đại Sư Huynh, Sư Phụ Bị Yêu Quái Bắt Đi Rồi! | Bẫy normal | 550 | 300 | -45% | Lá tech (−45%); giữ. | 300 | -45% | RẤT YẾU |
| CN2 | Bảy Mươi Hai Phép Biến Hoá | Phép quickplay | 450 | 300 | -33% | Lá nối hệ (−33%); giữ. Rủi ro: thay nguyên liệu đích danh cho "Anh Em Ném Bom" (Bombardiro + Bombombini) — chấp nhận. | 300 | -33% | RẤT YẾU |
| CN3 | Yêu Quái, Ăn Một Gậy Của Lão Tôn! | Phép quickplay | 450 | 370 | -18% | Hơi yếu (−18%); giữ. | 370 | -18% | yếu |
| CN4 | Ăn Thịt Đường Tăng Trường Sinh Bất Lão | Phép normal | 500 | 455 | -9% | — | 455 | -9% | ổn |
| CN5 | Thần Thiếp Làm Không Được A! | Bẫy counter | 500 | 360 | -28% | Lá tech (−28%); giữ. | 360 | -28% | yếu |
| CN6 | Dung Ma Ma Châm Kim | Bẫy continuous | 650 | 420 | -35% | Yếu (−35%): −300 mỗi lượt quá chậm. −300 → −500. | 700 | +8% | ổn |
| CN7 | Thà Ngồi Khóc Trong Xe Sang Còn Hơn Cười Sau Xe Đạp | Phép normal | 500 | 400 | -20% | Hơi yếu (−20%); giữ. | 400 | -20% | yếu |
| CN8 | Bing Chilling 冰淇淋 | Phép quickplay | 450 | 500 | +11% | +11%: ổn trung bình, nhưng là lá khoá cứng các bộ đốt/hút máu (Cà Khịa, CKG) và chặn cả "Đổi trắng thay đen". Cần ghi rõ: **chi phí trả LP vẫn trả được** (không phải hiệu ứng), và sát thương chiến đấu không bị chặn. | 500 | +11% | ổn |

<details><summary>Chi tiết giá Mở rộng 12 — lá lẻ meme Trung Quốc (CN)</summary>

- **CN1** gọi 1 quái từ bộ ×0.5 (khi quái bị cướp/trả về/loại bỏ) +300
- **CN2** biến 1 quái thành Brainrot + thay nguyên liệu chỉ định +300
- **CN3** lật ngửa 1 quái úp +150; phá 1 lá ×0.4 (nếu là quái hiệu ứng) +220
- **CN4** hồi 1500 LP +375; bốc 1 ×0.2 +80
- **CN5** hiệu ứng bỏ bài/gửi mộ/mất LP áp cả lên đối thủ ×0.4 +360
- **CN6** 1 quái −300 ATK mỗi Standby đối thủ ×2 +420
- **CN7** hồi 1000 hoặc tìm 1 quái Tổng Tài +450; không đánh thẳng lượt này -50
- **CN8** đóng băng LP 2 bên trước hiệu ứng tới hết lượt kế +500

</details>

## Mở rộng 15 — Hệ One Piece

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| OP1 | Tôi Sẽ Trở Thành Vua Hải Tặc! | Q L4 | 2500 | 2710 | +8% | — | 2710 | +8% | ổn |
| OP2 | Thịt!!! | Q L3 | 1900 | 2050 | +8% | — | 2050 | +8% | ổn |
| OP3 | Nothing Happened | Q L4 | 2500 | 2855 | +14% | — | 2855 | +14% | ổn |
| OP4 | Nami Mắt Beri | Q L3 | 1900 | 1930 | +2% | — | 1930 | +2% | ổn |
| OP5 | Usopp, Thuyền Trưởng Của 8000 Quân | Q L3 | 1900 | 2150 | +13% | **Vế chết:** token 1 sao không làm nguyên liệu được cho Xyz Hội Anh Em nào (hệ chỉ có hạng 3 và 4). Đổi token thành 3 sao, hoặc bỏ câu "dùng được làm nguyên liệu Xyz cho Hội Anh Em". | 2150 | +13% | ổn |
| OP6 | Chopper: Khen Tôi Cũng Chẳng Vui Đâu, Đồ Ngốc! | Q L2 | 1300 | 1675 | +29% | Lá 2 sao lấy lại 1 quái mỗi lượt (+29%). 600/800 → 400/600. | 1375 | +6% | ổn |
| OP7 | Let Sanji Cook | Q L4 | 2500 | 2300 | -8% | — | 2300 | -8% | ổn |
| OP8 | SUPER! | Q L4 | 2500 | 3035 | +21% | Thân 4 sao chỉ số cao kèm 2 vế tăng ATK (+21%). 1700/1500 → 1600/1200. | 2785 | +11% | ổn |
| OP9 | Yohohoho — Skull Joke! | Q L4 | 2500 | 2420 | -3% | — | 2420 | -3% | ổn |
| OP10 | Tôi Muốn Sống! | Q L4 | 2500 | 2635 | +5% | — | 2635 | +5% | ổn |
| OP11 | Cảm Ơn Vì Đã Yêu Thương Em | Q L4 | 2500 | 2588 | +4% | — | 2588 | +4% | ổn |
| OP12 | Buggy Sống Sót Trước Ba Đô Đốc | Q L2 | 1300 | 1170 | -10% | — | 1170 | -10% | ổn |
| OP13 | Râu Đen Viết Luận | Q L5 | 3000 | 3370 | +12% | — | 3370 | +12% | ổn |
| OP14 | The One Piece Is Real! | Phép field | 650 | 1210 | +86% | Phép Sân tìm bài mỗi lượt (+86%, cùng khuôn "Miku Expo"). Chỉ tìm 1 Trái Ác Quỷ **khi kích hoạt**. | 760 | +17% | mạnh |
| OP15 | Gomu Gomu no Mi | Phép equip | 500 | 1220 | +144% | Ba lợi trên 1 lá (+144%), và vế "2 nguyên liệu khác tên" cho ra Gear 5 (Link-4) chỉ với 3 quái từ lượt 2. Bỏ vế 2 nguyên liệu; +800 → +500 ATK. Vẫn +32%: Trái Ác Quỷ được phép mạnh vì có Sợ nước và luật "ăn 2 trái là nổ". | 660 | +32% | RẤT MẠNH |
| OP16 | Ăn Trái Ác Quỷ Là Mất Khả Năng Bơi | Phép equip | 500 | 970 | +94% | +1000 ATK + miễn Bẫy (+94%). +1000 → +500 ATK. Vẫn +24%, cùng lý do OP15. | 620 | +24% | mạnh |
| OP17 | Sao Không Thả Nổi Mà Chill? | Phép quickplay | 450 | 400 | -11% | — | 400 | -11% | ổn |
| OP18 | God Usopp | Bẫy normal | 550 | 530 | -4% | — | 530 | -4% | ổn |
| OP19 | Galaxy Impact | Phép quickplay | 450 | 560 | +24% | +24%: Phép Nhanh chỉ cho quái one-piece; chấp nhận. | 560 | +24% | mạnh |
| OP20 | Shanks Haki 🥶 | Bẫy normal | 550 | 990 | +80% | Khoá đổi thế 2 lượt = đối thủ mất trọn 1 lượt tấn công (+80%); bản 5 Truy nã gần như "Stop Defense" toàn sân. Bỏ vế "không thể đổi thế" và vế 5 Truy nã; chỉ còn đổi quái ≤4 sao về thủ. | 600 | +9% | ổn |
| OP21 | Truy Nã: Dead or Alive | Phép normal | 500 | 230 | -54% | Rất yếu (−54%). Số Truy nã bằng **2 ×** số thành viên. | 480 | -4% | ổn |
| OP22 | Going Merry Về Với Biển | Phép continuous | 650 | 500 | -23% | **Thiếu cách tự kích:** lá chỉ chạy "khi bị gửi xuống mộ" mà không có cách nào để bạn tự gửi nó → phụ thuộc đối thủ phá giúp. Thêm: "Khởi động, khi có từ 3 Ký ức: gửi lá này xuống mộ". | 590 | -9% | ổn |
| OP23 | Oda Nghỉ Tuần | Bẫy normal | 550 | 500 | -9% | −9%: ổn. Khoá cả hai bên nên tự khoá luôn hệ mộ của chính mình; khắc chế Toang/Vocaloid/Mèo mạnh nhưng chỉ 2 lượt, yếu hơn "Tắt thông báo" (khoá vĩnh viễn, 1 bên). Giữ. | 500 | -9% | ổn |
| OP-E1 | Gear Second | Link-2 | 2200 | 2570 | +17% | +17%: như Star Platinum sau khi siết (2 lần, chỉ vào quái); chấp nhận. | 2570 | +17% | mạnh |
| OP-E2 | Gear Fourth: Boundman | Link-3 | 3300 | 3515 | +7% | — | 3515 | +7% | ổn |
| OP-E3 | Gear 5: Nika Cười Ha Ha Ha | Link-4 | 4400 | 4800 | +9% | Tự đặt ATK của chính nó lên 6000 + đối thủ không phản ứng khi tấn công = 1 đòn gần đủ kết liễu. Theo gợi ý của phiên One Piece: **chỉ chọn quái của đối thủ** (giữ 0…2×, dùng để hạ quái đối thủ). | 4575 | +4% | ổn |
| OP-E4 | Bow Down to Shanks | Link-3 | 3300 | 3760 | +14% | +14%; giữ. | 3760 | +14% | ổn |
| OP-E5 | Sabo Còn Sống! | Link-2 | 2200 | 2830 | +29% | Link-2 tự quay lại Extra Deck và còn gọi Luffy (+29%). ATK 1800 → 1500. | 2530 | +15% | ổn |

<details><summary>Chi tiết giá Mở rộng 15 — Hệ One Piece</summary>

- **OP1** 1700/1000 · tìm 1 lá từ bộ +450; 1 Truy nã (+100 ATK lâu dài, đổi được ra bài) ×0.6 +60
- **OP2** 1200/1200 · bỏ 1 lá: +500 ATK + 1 Truy nã ×1.5 +0; hồi 1000 LP +250
- **OP3** 1600/1600 · gánh 1 lần bị phá cho quái mu-rom khác (−1000 ATK/DEF) ×1.5 +405; nối CP29 +50
- **OP4** 1000/1200 · bỏ 2 Truy nã: bốc 1 ×1.5 +300; 1 Truy nã (+100 ATK lâu dài, đổi được ra bài) ×0.3 +30
- **OP5** 900/1100 · 2 token mồi, mỗi cái chặn 1 đòn +600; tag chéo +100
- **OP6** 600/800 · hồi 300 LP ×2 +150; lấy 1 lá từ mộ/Extra ×1.5 +525
- **OP7** 1600/1200 · bỏ 1 lá: hồi 400 × số thành viên ×1.5 +0; tag chéo +100
- **OP8** 1700/1500 · +300 ATK lâu dài ×1.5 +315; cả sân về thế công +300 ×1 +270
- **OP9** 1400/1000 · 1 lần/ván tự hồi sinh +450; 0.7 Truy nã (+100 ATK lâu dài, đổi được ra bài) +70
- **OP10** 1500/1400 · +500 ATK tới hết lượt ×0.8 (cả băng, chỉ khi bị đối thủ đưa xuống mộ) +120; hồi sinh 1 ×0.7 +315
- **OP11** 1900/0 · lá luffy +1000 vĩnh viễn + 2 Truy nã ×0.7 +588; tag chéo +100
- **OP12** 500/500 · vô hiệu hiệu ứng quái ×0.2 (đồng xu, khi bị nhắm) +120; 2 Truy nã (+100 ATK lâu dài, đổi được ra bài) +200; tag chéo +100
- **OP13** 2100/1600 · bốc 1 bỏ 1 + 1 Tín chỉ ×1.5 +300; +500 ATK lâu dài ×0.2 +70; tag chéo +100
- **OP14** +200 ATK cho cả hệ +160; 1 Truy nã (+100 ATK lâu dài, đổi được ra bài) ×1.5 +150; tìm 1 lá từ bộ ×2 (mỗi lượt tìm 1 Trái Ác Quỷ) +900
- **OP15** +800 ATK lâu dài +560; không chết trong chiến đấu (gần như mọi quái đối thủ không có Truy nã) ×0.9 +360; tính là 2 nguyên liệu Link khác tên +350; Sợ nước -50
- **OP16** +1000 ATK lâu dài +700; miễn Bẫy +250; Sợ nước -50; 0.7 Truy nã (+100 ATK lâu dài, đổi được ra bài) +70
- **OP17** bỏ Sợ nước + không chết trong chiến đấu 1 lượt, hoặc lấy lại 1 Trái +400
- **OP18** xem tay đối thủ +150; vô hiệu đòn tấn công +300; 2 Truy nã (+100 ATK lâu dài, đổi được ra bài) ×0.4 +80
- **OP19** không chết + xuyên giáp + phá được quái "không bị phá" ×0.8 +560
- **OP20** mọi quái ≤4 sao đối thủ về thủ, khoá đổi thế tới hết lượt kế +900; có 5 Truy nã: mọi quái không phải Link ×0.3 +90
- **OP21** 2.5 Truy nã (+100 ATK lâu dài, đổi được ra bài) +250; không đánh thẳng lượt này -20
- **OP22** hồi sinh 2 ×0.5 (cần 3 Ký ức và bị gửi xuống mộ) +450; tag chéo +50
- **OP23** khoá hồi sinh + hiệu ứng mộ cả hai bên tới hết lượt kế +500
- **OP-E1** 2000/LINK · đánh quái 2 lần +500; 0.7 Truy nã (+100 ATK lâu dài, đổi được ra bài) +70
- **OP-E2** 2600/LINK · Nâng cấp từ Gear Second +300; bỏ 2 Truy nã: phá 1 lá ×1.5 +615
- **OP-E3** 3000/LINK · Nâng cấp từ Gear Fourth +300; Nâng cấp: mọi quái đối thủ về thủ ×0.5 +200; đặt ATK 1 quái 0…2× gốc (hạ quái đối thủ về 0 hoặc tự lên 6000) ×1.5 +900; đối thủ không phản ứng khi nó tấn công +400
- **OP-E4** 2500/LINK · quái ≤4 sao đối thủ không tấn công được +600; 1 lần/ván: tìm Luffy + 3 Truy nã +660
- **OP-E5** 1800/LINK · +1000 ATK lâu dài ×0.4 (nếu Ace ở mộ) +280; bị phá: về Extra + gọi Luffy từ mộ +750

</details>

## Mở rộng 17 — Hệ VTuber

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| VT1 | Peko Peko | Q L4 | 2500 | 2860 | +14% | — | 2860 | +14% | ổn |
| VT2 | A | Q L3 | 1900 | 2410 | +27% | Thân 3 sao + Scale tăng ATK + tìm bài khi triệu hồi thường (+27%). 1000/1200 → 800/1000. | 2110 | +11% | ổn |
| VT3 | Senpai Tax | Phép quickplay | 450 | 350 | -22% | Hơi yếu (−22%); giữ. | 350 | -22% | yếu |
| VT4 | Doog | Q L4 | 2500 | 2775 | +11% | — | 2775 | +11% | ổn |
| VT5 | Ahoy! | Q L5 | 3000 | 3450 | +15% | +15%, đúng ngưỡng. **Cần chặn:** không được lấy lá giới hạn 1 bản/bộ (vd. "Chiến Tranh Meme", "Tuyệt đối điện ảnh", "Búng Tay") — nếu không thì lá 1 bản của đối thủ thành lá của bạn. Giữ chỉ số. | 3450 | +15% | ổn |
| VT6 | Elite | Q L4 | 2500 | 2900 | +16% | DEF 1500 → 1200 (+16%). | 2750 | +10% | ổn |
| VT7 | Shuba Shuba | Q L3 | 1900 | 2170 | +14% | — | 2170 | +14% | ổn |
| VT8 | Comet | Q L6 | 3400 | 4110 | +21% | Quái 6 sao Pendulum (gọi lại được) mỗi lần lên sân lại phá 1 Phép/Bẫy (+21%). 2300/1800 → 2100/1600. | 3810 | +12% | ổn |
| VT9 | I'm a Fox, Not a Cat | Q L4 | 2500 | 2500 | 0% | — | 2500 | 0% | ổn |
| VT10 | Ground Pound | Phép quickplay | 450 | 440 | -2% | — | 440 | -2% | ổn |
| VT11 | 草 (Kusa) | Bẫy continuous | 650 | 675 | +4% | Một mình ổn (+4%); vấn đề là cộng dồn với "Livestream Bắt Đầu!" — đề xuất ở VT17. | 675 | +4% | ổn |
| VT12 | Superchat Đọc Tên | Phép continuous | 650 | 540 | -17% | Hơi yếu (−17%); giữ. | 540 | -17% | yếu |
| VT13 | Clip Cắt Đúng Lúc | Phép quickplay | 450 | 200 | -56% | Điểm thấp (−56%) vì Stream tính tiền, nhưng rủi ro là **chép Phép bốc bài** ("Còn thở là còn gỡ", "Ghi Âm Thử Giọng…" có giới hạn "1 lá có tên này/lượt") — chép hiệu ứng không phải kích hoạt lá nên lách được giới hạn đó, thành máy đào cho bộ Phong Ấn. Thêm: không chép Phép có giới hạn theo tên mỗi lượt (ngoài giới hạn 1 bản đã có). Giữ chi phí; sửa vì combo, không vì điểm. | 200 | -56% | RẤT YẾU |
| VT14 | Collab | Phép normal | 500 | 630 | +26% | Pendulum Summon thêm cho **mọi** hệ Pendulum (Lật Kèo, Vocaloid, Đấu Đồ) (+26%). Các quái gọi bằng lần thêm này phải là quái VTuber khác tên. | 560 | +12% | ổn |
| VT15 | Ra Mắt 3D | Phép normal | 500 | 250 | -50% | Yếu (−50%). Chi phí 5 → 3 Stream. | 550 | +10% | ổn |
| VT16 | Graduation | Phép quickplay | 450 | 750 | +67% | Tìm bài + 2 Stream từ 1 Phép Nhanh (+67%). Bỏ vế đặt 2 Stream. | 450 | 0% | ổn |
| VT17 | Livestream Bắt Đầu! | Phép field | 650 | 1325 | +104% | **Lá bạn lo đúng:** tới 3 Stream/lượt, cộng Kusa và Superchat là 5+ Stream/lượt chỉ vì đối thủ chơi bài (+104%). Tối đa **1** lần mỗi lượt. | 650 | 0% | ổn |
| VT18 | Neuro-sama | Q L4 | 2500 | 2700 | +8% | — | 2700 | +8% | ổn |
| VT19 | Heart Heart Heart | Phép normal | 500 | 188 | -62% | Rất yếu (−62%). Thêm: đặt 1 Stream cho mỗi quái VTuber bạn điều khiển. | 563 | +13% | ổn |
| VT20 | Con Rùa Lập Trình | Q L2 | 1300 | 1430 | +10% | — | 1430 | +10% | ổn |
| VT21 | Cover Bài Vocaloid | Phép normal | 500 | 500 | 0% | — | 500 | 0% | ổn |
| VT22 | Unicorn | Bẫy counter | 500 | -20 | -104% | Phiên dedup thêm chi phí bỏ 2 Stream: lá tech vốn đã hẹp nay âm giá trị (−104%). Chi phí chỉ **1** Stream, và phá luôn quái đó. Vẫn −66%: lá tech đối đầu Hệ Ngọt. | 170 | -66% | RẤT YẾU |
| VT-E1 | Holo Collab Lớn | Link-3 | 3300 | 3050 | -8% | — | 3050 | -8% | ổn |
| VT-E2 | Superchat Đỏ | Link-2 | 2200 | 2025 | -8% | — | 2025 | -8% | ổn |
| VT-E3 | Đội 3D Live | Link-4 | 4400 | 3950 | -10% | −10%: ổn. Pendulum Summon thêm chỉ 1 lần (khi Link Summon), và "Tetoris" đã có giới hạn 1 lần/lượt nên không thành phá hàng loạt. | 3950 | -10% | ổn |
| VT-E4 | Gen Cùng Debut | Xyz R4 | 4250 | 4300 | +1% | — | 4300 | +1% | ổn |
| VT-E5 | Clip Viral 1 Triệu View | Link-2 | 2200 | 1375 | -37% | Điểm thấp (−34%) vì 4 Stream quá đắt. Chi phí 4 → 2 Stream, **1 lần/lượt**; và như VT13: không áp dụng Phép giới hạn 1 bản hoặc có giới hạn theo tên mỗi lượt. | 1825 | -17% | yếu |

<details><summary>Chi tiết giá Mở rộng 17 — Hệ VTuber</summary>

- **VT1** 1500/1300 · Pendulum: bị phá thì về Extra Deck +200; 1 Stream ×1 (khi đối thủ dùng Bẫy) +150; đốt 600 +360
- **VT2** 1000/1200 · Pendulum: bị phá thì về Extra Deck +200; +200 ATK cho cả hệ +160; tìm 1 lá từ bộ +450
- **VT3** bốc 1 + đối thủ mất 500 ×0.5 (phá quái sao cao hơn trong chiến đấu) +350
- **VT4** 1700/1000 · Pendulum: bị phá thì về Extra Deck +200; Scale: quái VTuber tấn công miễn Bẫy chọn mục tiêu +150; đối thủ bỏ 1 lá ×0.5 +225
- **VT5** 2000/1600 · Pendulum: bị phá thì về Extra Deck +200; lấy 1 Phép từ mộ đối thủ úp cho mình +450
- **VT6** 1500/1500 · Pendulum: bị phá thì về Extra Deck +200; chuyển mục tiêu tấn công/hiệu ứng sang VTuber khác ×1.5 +450
- **VT7** 1200/1000 · Pendulum: bị phá thì về Extra Deck +200; 2 Stream ×0.9 +270
- **VT8** 2300/1800 · Pendulum: bị phá thì về Extra Deck +200; phá 1 Phép/Bẫy khi triệu hồi +500; +500 ATK lâu dài ×0.6 +210
- **VT9** 1600/1200 · Pendulum: bị phá thì về Extra Deck +200; Scale: chặn hiệu ứng nhắm của quái Mèo (hẹp) +100
- **VT10** phá 1 lá ×0.8 +440
- **VT11** 1 Stream ×4.5 (~1.5 Phép đối thủ/lượt × 3 lượt) +675
- **VT12** hồi 300 + 1 Stream ×2.4 +540
- **VT13** chép hiệu ứng Phép Thường vừa dùng (~500) +500; bỏ 2 Stream -300
- **VT14** Pendulum Summon thêm 1 lần ×0.9 +630
- **VT15** bỏ 5 Stream -750; +1000 ATK/DEF gốc vĩnh viễn +1000
- **VT16** tìm 1 lá từ bộ +450; 2 Stream +300
- **VT17** 1 Stream ×7.5 (tới 3 lần/lượt × ~2.5 kích hoạt × 3 lượt) +1125; +100/3 Stream, tối đa +500 +200
- **VT18** 1600/1200 · vô hiệu lần đốt đầu mỗi lượt +400; tag chéo +100
- **VT19** hồi 750 LP +188
- **VT20** 500/1500 · hồi sinh 1 ×0.4 (chỉ khi có Neuro-sama) +180
- **VT21** tìm 1 lá từ bộ +450; tag chéo +50
- **VT22** vô hiệu triệu hồi ×0.4 (chỉ Fusion / nguyên liệu có Thính) +280; -2 Stream -300
- **VT-E1** 2300/LINK · 3 Stream +450; quái VTuber được chỉ tới miễn phá bởi hiệu ứng +300
- **VT-E2** 1500/LINK · bỏ 3 Stream: bốc 2 ×1.5 +525
- **VT-E3** 3000/LINK · Pendulum Summon thêm 1 lần khi ra sân +700; miễn Bẫy +250
- **VT-E4** 2400/2000 · tháo 1: 2 Stream + 1 quái +500 ×2 +900
- **VT-E5** 1600/LINK · bỏ 4 Stream: dùng lại 1 Phép Nhanh trong mộ rồi loại bỏ ×1.5 -225

</details>

## Mở rộng 08 — Hệ F1 (bổ sung F1-22…30)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| F1-22 | We Look Like A Bunch Of W*nkers | Phép normal | 500 | 210 | -58% | Không mạnh (−58%): chỉ +1 lá, điều kiện khó. Với bộ Phong Ấn còn bất lợi (xáo mảnh về bộ). Giữ. | 210 | -58% | RẤT YẾU |
| F1-23 | No Michael, No! That Was So Not Right! | Bẫy counter | 500 | 240 | -52% | Lá tech (−52%); giữ. | 240 | -52% | RẤT YẾU |
| F1-24 | Mazespin | Q L3 | 1900 | 1645 | -13% | — | 1645 | -13% | ổn |
| F1-25 | Multi 21 | Phép quickplay | 450 | 450 | 0% | Một mình ổn (0%) vì mất đòn của quái kia. Rủi ro là ghép "DRS" / "Xe Đua Công Thức 1" (đánh 2–3 lần): phần ATK cộng thêm được nhân 2–3. Thêm: lượt này quái được cộng chỉ tấn công được 1 lần. | 450 | 0% | ổn |
| F1-26 | Steiner Trượt Băng | Phép continuous | 650 | 450 | -31% | Lá tech (−31%); giữ. | 450 | -31% | RẤT YẾU |
| F1-27 | Shoey | Phép normal | 500 | 520 | +4% | — | 520 | +4% | ổn |
| F1-28 | El Plan | Phép continuous | 650 | 420 | -35% | Yếu (−35%), chậm. Cần 2 counter thay vì 3 (cùng cách đã sửa "Lucia Will Appreciate This"). | 510 | -22% | yếu |
| F1-29 | Bono, My Tyres Are Gone | Bẫy normal | 550 | 350 | -36% | Yếu (−36%). Đổi thành Bẫy Duy trì, 1 lần/lượt. | 700 | +8% | ổn |
| F1-30 | Blue Flags! | Bẫy continuous | 650 | 400 | -38% | Hơi yếu (−38%); bản Bẫy của "Ảnh Thẻ Đẹp Trai Nhất Đồn". Giữ. | 400 | -38% | RẤT YẾU |

<details><summary>Chi tiết giá Mở rộng 08 — Hệ F1 (bổ sung F1-22…30)</summary>

- **F1-22** đổi cả tay + bốc thêm 1 ×0.35 (thua ≥3000 LP) +210
- **F1-23** vô hiệu + phá lá đổi ATK/DEF trong Damage Step ×0.4 +240
- **F1-24** 1200/800 · đồng xu: +800 khi đánh / huỷ đòn và về thủ +45
- **F1-25** gộp ATK 2 quái vào 1 (mất 1 đòn đánh) +450
- **F1-26** đối thủ không đổi thế trong lượt họ +300; quái F1 miễn đổi thế bởi đối thủ +150
- **F1-27** hồi 1000 + bốc 1 ×0.8 +520
- **F1-28** tìm 1 quái F1 + cả đội +500 ×0.7 (chậm 3 lượt) +420
- **F1-29** lấy 1 lá từ mộ/Extra +350
- **F1-30** quái F1 mạnh nhất không bị quái yếu hơn đánh +400

</details>

## Mở rộng 14 — Hệ 500BRO

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| 5B1 | Bomman — Người Mìn | Q L4 | 2500 | 2380 | -5% | Một mình ổn (−5%). Cùng "Bom Đã Được Cài Đặt" mới thành phá hàng loạt: xem 5B11. | 2380 | -5% | ổn |
| 5B2 | Kíp Nổ | Q L2 | 1300 | 1464 | +13% | — | 1464 | +13% | ổn |
| 5B3 | Mìn Úp Đường | Q L3 | 1900 | 1420 | -25% | Thấp trên giấy (−26%) vì 0 ATK; thật ra là tường thủ + gần như nổ quái tấn công ở lượt sau (2 Bom + 1 Bom bất kỳ). Giữ. | 1420 | -25% | yếu |
| 5B4 | Một Viên AWP | Q L4 | 2500 | 2540 | +2% | — | 2540 | +2% | ổn |
| 5B5 | Rush B Không Dừng | Q L4 | 2500 | 2440 | -2% | — | 2440 | -2% | ổn |
| 5B6 | Cắm Góc | Q L3 | 1900 | 2370 | +25% | Tường thủ 3 sao DEF 2100 miễn phá bởi hiệu ứng khi úp, Lật còn úp quái đối thủ (+29%). DEF 2100 → 1500. | 2070 | +9% | ổn |
| 5B7 | Clutch 1 Đánh 5 | Q L4 | 2500 | 2648 | +6% | — | 2648 | +6% | ổn |
| 5B8 | Caster Giải Ao Làng | Q L4 | 2500 | 2710 | +8% | — | 2710 | +8% | ổn |
| 5B9 | Kỹ Năng 1 Tâm Sự, Kỹ Năng 2 Bia Rượu | Q L4 | 2500 | 2420 | -3% | Vế "Tâm sự" (mỗi người bốc 1, bạn bốc thêm 1) đào bài cho bộ Phong Ấn; chậm vì phải Lật, chấp nhận. | 2420 | -3% | ổn |
| 5B10 | Cài Bom | Phép normal | 500 | 300 | -40% | Yếu (−40%): 2 Bom chưa nổ, đối thủ gỡ được bằng 500 LP. Thêm: "lượt này đối thủ không thể gỡ Bom trên lá đó". | 400 | -20% | yếu |
| 5B11 | Bom Đã Được Cài Đặt | Phép continuous | 650 | 880 | +35% | **Phá hàng loạt chậm:** sau 5B1/5B10/5B-E1, mọi lá có Bom lên 3 Bom trong 2 Standby và nổ; đối thủ chỉ gỡ được 1 lá/lượt (+35%). Chỉ đặt lên **tối đa 2** lá đang có Bom mỗi Standby. | 650 | 0% | ổn |
| 5B12 | Flash Mù Mắt | Phép quickplay | 450 | 425 | -6% | — | 425 | -6% | ổn |
| 5B13 | Bom Khói | Phép quickplay | 450 | 500 | +11% | — | 500 | +11% | ổn |
| 5B14 | Lựu Nổ Diện Rộng | Phép normal | 500 | 450 | -10% | — | 450 | -10% | ổn |
| 5B15 | Studio 500Bros | Phép field | 650 | 970 | +49% | Vừa úp lại (dùng lại Lật) vừa bốc 1 lá mỗi lượt, kể cả lượt đối thủ (+49%). Chỉ bốc trong **lượt của bạn**. | 730 | +12% | ổn |
| 5B16 | Vào Đội Hình! | Phép fusion | 700 | 400 | -43% | Thấp (−43%) vì ràng buộc "chỉ quái úp" nặng; là lá trụ của hệ, không cần buff. Engine cần cờ "nguyên liệu phải úp". | 400 | -43% | RẤT YẾU |
| 5B17 | Molotov Vào Chuồng Gà | Phép quickplay | 450 | 285 | -37% | **Thế trận 500BRO vs CKG ≈ 55% cho 500BRO, không phải hard counter (dưới ngưỡng 60%, chưa cần nới).** Lý do: (1) 5 lá khắc đều 1 lần hoặc có chi phí: Molotov phải đánh trúng lúc Token Gà chưa thành nguyên liệu Xyz (Gà Nhà gọi rồi Xyz ngay), Caster Đọc Trận tốn 800 LP và chỉ chặn 1 hiệu ứng tháo; (2) đường thắng chính của CKG là hút LP bằng Phép (Đưa Tiền Đây, Lửa, Giận Dữ, Chicken Gang) không cần chạm tới quái úp, mà Phân Tích Sau Trận gần như vô dụng (xem 5B19); (3) 500BRO thật sự chặn được đòn kết liễu CKG-E5 (Giữ Site, Mìn Úp Đường) và Đại Chiến Hai Thế Giới ăn ATK theo nguyên liệu Xyz. Lưu ý ngược: "Absolute Freaky" (CKG8) đổi thế quái úp lên ngửa = lật → hiệu ứng Lật của 500BRO vẫn chạy. Showmatch (5B21) và Molotov là lá chỉ dùng tốt khi gặp CKG/bộ token; với bộ khác gần như chết — tốt cho việc "khắc" không lan sang hệ khác. | 285 | -37% | RẤT YẾU |
| 5B18 | Caster Đọc Trận | Bẫy normal | 550 | 160 | -71% | Lá tech (−71% trung bình; gặp CKG/Hội AE ~−27%). Giữ: đúng vai "khắc có chi phí". | 160 | -71% | RẤT YẾU |
| 5B19 | Phân Tích Sau Trận | Bẫy counter | 500 | -150 | -130% | Âm giá trị: mất 1 quái úp để đổi chiều ~500 LP hồi máu (chỉ có tác dụng với CKG). Bỏ chi phí; thêm "rồi bạn bốc 1 lá". Vẫn yếu ngoài thế trận CKG; lá tech. | 390 | -22% | yếu |
| 5B20 | Giữ Site | Bẫy normal | 550 | 650 | +18% | +18%: chặn đúng đòn kết liễu CKG-E5; với mọi bộ khác là bẫy chặn đánh thẳng bình thường. Chấp nhận. | 650 | +18% | mạnh |
| 5B21 | Showmatch 500Bros vs CKG | Phép normal | 500 | 630 | +26% | +26% khi gặp CKG, chết với mọi bộ khác (điều kiện "đối thủ điều khiển quái ckg"). Lá chỉ để ăn thế trận; giữ, 1 lần/lượt đã có. | 630 | +26% | mạnh |
| 5B22 | Tăng 2 Để Hôm Sau | Phép quickplay | 450 | 595 | +32% | Hồi sinh **mọi** quái (của bất kỳ hệ nào) bị phá trong chiến đấu (+33%). Chỉ quái 500BRO; 1 lần/lượt. | 505 | +12% | ổn |
| 5B-E1 | 500 Anh Em | Fusion L10 (5 quái úp) | 11220 | 6500 | -42% | Công thức 5 nguyên liệu làm ngân sách vô nghĩa (11220). Nhưng định tính: ra sân đặt 1 Bom lên mọi lá, Standby sau "Bom Đã Được Cài Đặt" thêm 1 Bom → hiệu ứng "phá mọi lá có từ 2 Bom" là **dọn sạch sân đối thủ mỗi lượt**. Đổi thành "1 lần/lượt: phá **tối đa 2** lá có từ 2 Bom". Gọi được rất khó (5 quái úp cùng lúc = đầy cả 5 ô quái); nếu mô phỏng cho thấy không ai gọi được thì có thể giữ bản gốc. | 6200 | -45% | RẤT YẾU |
| 5B-E2 | Người Mìn Phát Nổ | Fusion L6 | 5572 | 3732 | -33% | Thấp trên giấy (−28%) vì nguyên liệu chỉ định đích danh; giữ. | 3732 | -33% | RẤT YẾU |
| 5B-E3 | Hai Caster Một Trận | Fusion L5 | 4845 | 3450 | -29% | Thấp trên giấy (−29%) vì chi phí là Bom (tài nguyên tấn công); giữ. | 3450 | -29% | yếu |
| 5B-E4 | Ace Năm Mạng | Fusion L7 (3 ng.liệu) | 6970 | 3750 | -46% | Thấp trên giấy (−46%) do công thức 3 nguyên liệu; để mô phỏng quyết định. | 3750 | -46% | RẤT YẾU |
| 5B-E5 | Đại Chiến Hai Thế Giới | Fusion L8 | 4845 | 4090 | -16% | Hơi yếu (−16%) ngoài thế trận Xyz; giữ. | 4090 | -16% | yếu |

<details><summary>Chi tiết giá Mở rộng 14 — Hệ 500BRO</summary>

- **5B1** 1600/1200 · 1.5 C4 ×0.8 (Lật: 1 Bom, 2 nếu lá đã có Bom) +180
- **5B2** 300/1800 · phá 1 lá ×0.48 (Lật: phá 1 lá có Bom) +264
- **5B3** bị đánh khi úp: 2 Bom lên quái tấn công +300; +500 ATK tới hết lượt ×0.8 +120
- **5B4** 1900/600 · Lật: phá 1 quái có Bom, hoặc −800 ATK ×0.8 +340
- **5B5** 1700/1000 · Lật: +500 ATK, miễn Phép/Bẫy đối thủ 1 lượt ×0.8 +240
- **5B6** 800/2100 · khi úp: không bị phá bởi hiệu ứng +200; Lật: úp 1 quái đối thủ ×0.8 +320
- **5B7** 1800/1000 · Lật: quái duy nhất → phá tới 2 lá có Bom; không thì 1 Bom ×0.8 +348
- **5B8** 1500/1500 · tìm 1 lá từ bộ ×0.8 +360; tính là quái Mixi khi làm nguyên liệu Link +100
- **5B9** 1400/1400 · Lật: chọn +1 lá chênh lệch hoặc −400 ATK cả sân 2 lượt ×0.8 +320
- **5B10** 2 C4 ×1 (cần quái úp) +300
- **5B11** mỗi Standby +1 Bom lên MỌI lá đang có Bom (~2 lá nổ trong 2 lượt) +880
- **5B12** 1 quái không tấn công 1 lượt +250; vô hiệu hiệu ứng 1 quái tới hết lượt ×0.5 (nếu nó có Bom) +175
- **5B13** úp lại 1 quái 500BRO (dùng lại hiệu ứng Lật) +350; quái úp không bị nhắm 1 lượt +150
- **5B14** +500 ATK tới hết lượt ×2 +300; quái có Bom −1000 thay vì −500 +150
- **5B15** 1 lần/lượt úp lại 1 quái 500BRO ×1.4 +490; bốc 1 ×1.2 (lần đầu mỗi lượt 1 lá có Bom bị phá) +480
- **5B16** Dung hợp, chỉ bằng quái úp (hiệu ứng Lật không chạy) +400
- **5B17** phá tới 2 Token (trung bình mọi thế trận; với CKG ~600) +300; mất 300/Token -75; 1 C4 ×0.4 (nếu là Gà Chiên) +60
- **5B18** trả 800 LP -200; vô hiệu 1 hiệu ứng có chi phí tháo nguyên liệu Xyz ×0.6 (cần đối thủ chơi Xyz) +360
- **5B19** gửi 1 quái úp xuống mộ (chi phí) -300; cướp phần hồi LP của hiệu ứng hút máu ×0.6 +150
- **5B20** gọi úp 1 quái 500BRO từ tay +350; ép đòn đánh thẳng vào nó +300
- **5B21** tháo 1 nguyên liệu + ép 2 quái đấu nhau (không sát thương) ×1 (chỉ khi đối thủ có quái ckg) +630
- **5B22** hồi sinh 1 +450; úp lại = dùng lại Lật +100; +1 Donate ×0.3 +45
- **5B-E1** 3000/2500 · ra sân: 1 Bom lên mọi lá đối thủ (~4) +600; phá mọi lá có ≥2 Bom (cùng 5B11 = dọn sân mỗi lượt) ×1.5 +1650
- **5B-E2** 2400/1800 · đốt 300 ×2.4 (~2 lá có Bom bị phá × 2 lượt, trần 900/lượt) +432
- **5B-E3** 2000/2000 · bỏ 2 Bom đối thủ: vô hiệu hiệu ứng quái ×1.5 +450
- **5B-E4** 2600/1500 · đánh thêm tới 2 lần (quái có Bom) +600; không đánh trực tiếp -200
- **5B-E5** 2700/2200 · +200/nguyên liệu Xyz đối thủ (gặp CKG ~+600) +200; 1 C4 ×0.6 (lên quái Xyz đối thủ) +90

</details>

## Mở rộng 16 — Hệ ACN

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| ACN1 | Anh Công Nhân | Q L4 | 2500 | 2650 | +6% | — | 2650 | +6% | ổn |
| ACN2 | 99% Anh Em Xem Video Này Đều Là Fan Cứng | Q L3 | 1900 | 2140 | +13% | — | 2140 | +13% | ổn |
| ACN3 | Không Liên Quan Tới ACN Là Bỏ Qua | Q L2 | 1300 | 1750 | +35% | Lá 2 sao vô hiệu Nhanh mỗi lượt (+35%; cùng khuôn "Seen không rep", "Gọi Mãi Không Thèm Quay Lại" đã hạ chỉ số). 800/700 → 600/500. | 1450 | +12% | ổn |
| ACN4 | Đăng Art Lên Kênh Của Tao Xong Tự Ghi Là Tao | Q L4 | 2500 | 3010 | +20% | Cùng ACN10 (chấm X = 10) là mỗi lượt cướp 1 quái rồi tế luôn cho Nghi lễ ACN = xoá vĩnh viễn (+20%; lỗi như "Trà xanh" v1). Quái bị cướp không thể bị tế và không thể làm nguyên liệu. | 2650 | +6% | ổn |
| ACN5 | Những Câu Chuyện Được Kể Bởi Chuột | Q L1 | 700 | 575 | -18% | Hơi yếu (−18%); Tuner 1 sao duy nhất của hệ, giữ. | 575 | -18% | yếu |
| ACN6 | Hệ Thống Phòng Không Của Kênh | Q L4 | 2500 | 1472 | -41% | Rất yếu (−41%): quái vừa triệu hồi gần như không bao giờ có sẵn Điểm, nên vế phá hầu như không chạy. Phá nếu quái đó có **từ 4 Điểm** sau khi đặt; chỉ số 0/2000 → 1000/2000. | 2638 | +6% | ổn |
| ACN7 | Tôi Chơi Minecraft Trong Elden Ring | Q L7 | 3800 | 4080 | +7% | +7%, giữ. "Không cần hiến tế" có giá thật: bỏ 6 Điểm là xoá hết nhiên liệu Nghi lễ và các điều kiện Điểm cao/thấp trên sân đối thủ. | 4080 | +7% | ổn |
| ACN8 | Hãy Làm Người Thật Tốt | Nghi lễ L8 | 4505 | 5250 | +17% | Thân 2500/2800 + vô hiệu mọi hiệu ứng nhắm mục tiêu mỗi lượt (+17%). DEF 2800 → 2200 (gợi ý của phiên ACN). | 4950 | +10% | ổn |
| ACN9 | Tôi Đánh Giá Kiều Lương Tâm Của Bạn #32 | Nghi lễ L6 | 3825 | 3820 | 0% | — | 3820 | 0% | ổn |
| ACN10 | Tôi Đánh Giá Abcxyz Của Bạn | Phép continuous | 650 | 1725 | +165% | Lá trung tâm của mọi combo (+165%): chọn X tự do là đủ 5 sao vật tế từ 1 hành động, và bật ACN4 (chấm 10 → cướp), ACN19/ACN9 (chấm 1 → phá) ngay trong lượt. X chỉ từ **1 đến 7**; lá được chấm ở lượt này không thể bị ACN4 cướp trong cùng lượt; bỏ vế bốc bài. | 675 | +4% | ổn |
| ACN11 | Làm Ơn ACN, Tôi Cần Nó. Hãy Ra Tiếp Phần Tôi Đánh Giá Abcxyz | Phép ritual | 700 | 800 | +14% | Tỉ lệ 2 Điểm = 1 sao **giữ được** (Tín chỉ là 1 = 1 sao nhưng sinh chậm, 1–2 mỗi lượt). Vấn đề là ACN10 sinh 10 Điểm một lần (đã sửa ở ACN10). Thêm theo gợi ý phiên ACN: Điểm chỉ thay được **tối đa một nửa** số sao cần tế. | 650 | -7% | ổn |
| ACN12 | Video Mà Sẽ Lãng Phí Thời Gian Của Bạn | Phép ritual | 700 | 800 | +14% | +14%; cùng sửa "tối đa nửa số sao bằng Điểm" như ACN11. | 800 | +14% | ổn |
| ACN13 | Hóng Drama #4 | Phép field | 650 | 954 | +47% | Đối thủ chơi bài nào cũng nạp Drama (+47%); gặp hệ combo là 3 Điểm + tìm bài mỗi lượt. Tối đa **2** Drama mỗi lượt. | 711 | +9% | ổn |
| ACN14 | Định Luật Bảo Toàn Túi Tiền | Phép quickplay | 450 | 300 | -33% | Lá tech (−33%) khắc Mixi, CKG, Toang; giữ. | 300 | -33% | RẤT YẾU |
| ACN15 | Tôi Đã Xem Phim Này Để Bạn Khỏi Phải Xem | Phép quickplay | 450 | 400 | -11% | — | 400 | -11% | ổn |
| ACN16 | Những Khoảnh Khắc Cắt Hoàn Hảo | Bẫy counter | 500 | 343 | -31% | Phiên dedup đổi (17260bd): không còn vô hiệu. Hơi yếu (−31%), là lá lấy bài khi đối thủ nối chuỗi; giữ. | 343 | -31% | RẤT YẾU |
| ACN17 | Thế Là Quá Đủ Kiều Lương Tâm Cho Ngày Hôm Nay | Bẫy normal | 550 | 480 | -13% | Không quá mạnh (−13%): bẫy thường dùng 1 lần, khoá 1 lượt. Khác "Tắt Bình Luận" (N3, Duy trì, giới hạn 2 hiệu ứng quái mỗi lượt). Gặp Đấu Đồ/JoJo thì ngột ngạt đúng 1 lượt — giữ; không cần đổi thành "chỉ hiệu ứng quái". | 480 | -13% | ổn |
| ACN18 | Tôi Lại Sai Rồi | Bẫy normal | 550 | 455 | -17% | Hơi yếu (−17%); giữ. | 455 | -17% | yếu |
| ACN19 | Tôi Không Muốn Đánh Giá ACN Meme Của Bạn Nữa | Bẫy normal | 550 | 1150 | +109% | Phá hàng loạt (+109%) với điều kiện tự dựng được. Phá **tối đa 2** lá; bỏ hết Điểm còn lại **không hồi LP**; 1 bản/bộ. Vẫn +33% khi áp: chấp nhận vì 1 bản và tự xoá hết Điểm của hệ. | 730 | +33% | RẤT MẠNH |
| ACN20 | Hãy Dừng Những Cái Meme Xe Tesla Này Lại! | Bẫy counter | 500 | 225 | -55% | Phiên dedup đổi (17260bd): hết trùng JJ22. Lá tech (−55%) phạt dùng 2 bản cùng lượt; giữ. | 225 | -55% | RẤT YẾU |
| ACN21 | Cậu Ấy Sẽ Vượt Qua Độ Mixi | Phép normal | 500 | 545 | +9% | — | 545 | +9% | ổn |
| ACN22 | Jensen Huang Thực Sự Có Con Card Khỏe Nhất Hành Tinh | Phép equip | 500 | 850 | +70% | Lá trung lập, mọi bộ dùng được: +1000 ATK và bất tử trong chiến đấu (+70%). Bỏ vế "không bị phá bởi chiến đấu". | 450 | -10% | ổn |
| ACN-E1 | Tôi Đánh Giá ACMeme Của Bạn #1 | Link-2 | 2200 | 1975 | -10% | — | 1975 | -10% | ổn |
| ACN-E2 | Khoảnh Khắc Cắt Tóc Hoàn Hảo #15 | Xyz R4 | 4250 | 4325 | +2% | — | 4325 | +2% | ổn |
| ACN-E3 | Xếp Hạng Tất Cả Drama Năm 2025 | Link-3 | 3300 | 3525 | +7% | — | 3525 | +7% | ổn |
| ACN-E4 | Định Luật Thứ Tư Của Newton Mà Tôi Không Giải Thích Được | Synchro L6 | 3230 | 3490 | +8% | — | 3490 | +8% | ổn |
| ACN-E5 | MEGALIVE | Link-4 | 4400 | 4370 | -1% | −1%: ổn sau khi ACN10 giới hạn X ≤7 (trước đó chấm 10 là quái ACN +1000 ATK mỗi lượt). | 4370 | -1% | ổn |

<details><summary>Chi tiết giá Mở rộng 16 — Hệ ACN</summary>

- **ACN1** 1600/1200 · tìm 1 lá từ bộ +450
- **ACN2** 1300/900 · 2 Điểm +150; bốc 1 ×0.6 (khi bị tế cho Nghi lễ ACN) +240
- **ACN3** 800/700 · vô hiệu hiệu ứng 1 quái tới hết lượt ×1.5 (Nhanh, 1 lần/lượt) +525; 1 Điểm +75
- **ACN4** 1400/1300 · cướp quái có Điểm cao tới End Phase (tế/làm nguyên liệu được = xoá vĩnh viễn) ×1.2000000000000002 ("Abcxyz" chấm 10 là có mục tiêu mỗi lượt) +960
- **ACN5** 200/200 · xếp 3 lá trên cùng bộ đối thủ +200; 1 Điểm +75
- **ACN6** 2 Điểm ×1.5 +225; phá 1 lá ×0.44999999999999996 (chỉ khi quái đó vốn đã có ≥5 Điểm) +247
- **ACN7** 2400/1800 · triệu hồi thường không tế (bỏ 6 Điểm trên sân đối thủ) ×0.6 +330; 1 lần/trận tự hồi sinh +450
- **ACN8** 2500/2800 · hồi 1000 LP +250; không chết do chiến đấu khi LP cao hơn ×0.5 +200; Nhanh: vô hiệu hiệu ứng nhắm lá của bạn ×1.5 +900
- **ACN9** 2300/1600 · 3 Điểm +225; phá 1 lá Điểm thấp (hoặc đối thủ hồi 500, bạn bốc 1) ×0.8999999999999999 +495
- **ACN10** tự chọn X Điểm (tới 10 = 5 sao vật tế, bật mọi điều kiện Điểm cao/thấp) ×1.5 +1125; bốc 1 ×1.5 (lá Điểm cao rời sân) +600; ±500 ATK quái đối thủ theo Điểm +0
- **ACN11** Nghi lễ +400; tế bằng Điểm trên sân đối thủ (2 Điểm = 1 sao) +400
- **ACN12** Nghi lễ từ tay hoặc mộ +750; tế bằng Điểm +200; không vào Battle Phase -150
- **ACN13** ~9 Drama/3 lượt: 3 Điểm + tìm 1 lá +900; đốt 100 ×0.8999999999999999 (có "Hóng drama" CK-08) +54
- **ACN14** đảo hồi máu ↔ mất máu 1 lượt ×0.5 (chỉ khi đối thủ hồi/trả LP) +300
- **ACN15** xem 1 lá úp +150; khoá Phép/Bẫy đó 2 lượt / lật quái + 2 Điểm ×1 +250
- **ACN16** -2 Điểm -150; đặt 3 Điểm + bốc 1 (chuỗi ≥4: bốc thêm 1) ×0.7 (cần chuỗi ≥2 mắt xích) +493
- **ACN17** khoá mọi kích hoạt còn lại của lượt ×0.6 (từ lần kích hoạt thứ 3) +480
- **ACN18** hồi 1000 + bốc 1 ×0.7 +455
- **ACN19** phá mọi lá Điểm thấp (~2, dễ dựng bằng ACN10 chấm 1 / ACN9) +1100; bỏ hết Điểm, hồi 300/3 Điểm +50
- **ACN20** đối thủ mất 1000 LP + 2 Điểm ×0.3 (đối thủ dùng lại lá cùng tên trong lượt) +225
- **ACN21** tìm 1 lá từ bộ +450; 1 Donate ×0.3 +45; tag chéo +50
- **ACN22** +1000 ATK lâu dài +700; không chết do chiến đấu +400; trả 500 LP ×2 (phí duy trì) -250
- **ACN-E1** 1600/LINK · 2 Điểm ×1.5 +225; quái Nghi lễ được chỉ tới miễn mục tiêu ×0.5 +150
- **ACN-E2** 2200/2000 · Nhanh: vô hiệu mắt xích ≥2 ×1.4 +1050; 1 Điểm +75
- **ACN-E3** 2400/LINK · Điểm lên lá đối thủ mỗi lần họ kích hoạt (~4) +300; phá 1 lá ×1.5 +825
- **ACN-E4** 2300/1900 · đốt 1000 ×0.4 (quái có Điểm đánh vào bạn) +240
- **ACN-E5** 2800/LINK · 6 Điểm +450; quái ACN +100/Điểm trên sân đối thủ (~8 × 2 quái) +1120

</details>

## Mở rộng 18 — Hệ Genshin

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| GI1 | Ehe Te Nandayo?! | Q L1 | 700 | 1110 | +59% | Lá 1 sao tìm bài + khó bị đánh (+59%), lại lặp được qua "Paimon Không Phải Lương Thực Khẩn Cấp!" (gửi xuống mộ → lấy về → triệu hồi lại → tìm tiếp). 300/300 → 0/0; vế tìm bài 1 lần/lượt theo tên. Còn −6%. | 660 | -6% | ổn |
| GI2 | Paimon Không Phải Lương Thực Khẩn Cấp! | Phép quickplay | 450 | 550 | +22% | +22%: hồi 2000 lặp được nhưng mỗi bản chỉ lấy Paimon về 1 lần (phải loại bỏ chính nó), và vế tìm bài của Paimon đã giới hạn ở GI1. Cộng dồn với hệ hồi máu Mixi (Phòng Stream, Like Mạnh) chỉ khi ghép bộ; chấp nhận. | 550 | +22% | mạnh |
| GI3 | Ehe~ (Venti) | Q L4 | 2500 | 2725 | +9% | — | 2725 | +9% | ổn |
| GI4 | Zhongli Quên Mang Mora | Q L4 | 2500 | 3050 | +22% | Tường bất tử + bốc mỗi lượt (+22%). DEF 1900 → 1500. | 2850 | +14% | ổn |
| GI5 | Childe Bao Hết | Q L4 | 2500 | 2695 | +8% | +8%. Lưu ý bộ Phong Ấn: Childe + Zhongli = bốc 2 lá/lượt miễn phí, nhưng cần cả hai sống trên sân; theo dõi. | 2695 | +8% | ổn |
| GI6 | Hợp Đồng Của Morax | Bẫy continuous | 650 | 720 | +11% | Đã áp (811c397): 500 LP, tối đa 1 lần mỗi lượt. | 720 | +11% | ổn |
| GI7 | Thiên Tinh! | Phép normal | 500 | 855 | +71% | Phá 1 quái + khoá cả sân đối thủ không tấn công 1 lượt (+71%). Bỏ vế khoá tấn công. | 495 | -1% | ổn |
| GI8 | Boo Tao | Q L4 | 2500 | 2810 | +12% | — | 2810 | +12% | ổn |
| GI9 | Musou No Hitotachi | Phép quickplay | 450 | 430 | -4% | — | 430 | -4% | ổn |
| GI10 | Nahida Biết Hết Lore | Q L4 | 2500 | 2250 | -10% | — | 2250 | -10% | ổn |
| GI11 | Furina Khóc | Q L4 | 2500 | 2550 | +2% | — | 2550 | +2% | ổn |
| GI12 | Neuvillette Buồn Thì Trời Mưa | Q L4 | 2500 | 2700 | +8% | +8%: ổn; vế cấm quái hydro khác gắn Dấu đã đủ chặn. | 2700 | +8% | ổn |
| GI13 | Kaeya Lại Trêu Diluc | Q L4 | 2500 | 2312 | -8% | — | 2312 | -8% | ổn |
| GI14 | Diluc Chủ Tửu Trang | Q L5 | 3000 | 3510 | +17% | Bốc mỗi lần gây phản ứng, không giới hạn (+17%). Thêm 1 lần/lượt. | 3390 | +13% | ổn |
| GI15 | Klee Ném Bom Nảy Nảy | Q L3 | 1900 | 1980 | +4% | — | 1980 | +4% | ổn |
| GI16 | Long Qiqi Đến Phá 50/50 Của Bạn | Q L4 | 2500 | 2160 | -14% | — | 2160 | -14% | ổn |
| GI17 | Hilichurl | Q L2 | 1300 | 1500 | +15% | **Vế nguyên liệu chết:** Archon Genshin là Xyz hạng 4, Xyz Hội AE hạng 3–4, nên quái 2 sao không làm nguyên liệu được. Thêm "khi làm nguyên liệu Xyz, lá này được tính là 4 sao", và đổi vế gọi bản sao từ **bộ** sang **tay** (nếu không, 1 lần triệu hồi thường = 2 nguyên liệu = 1 Archon ngay). Sau đó +29% vì ngân sách 2 sao nhỏ; chấp nhận. | 1675 | +29% | mạnh |
| GI18 | Cầu Nguyện | Phép continuous | 650 | 600 | -8% | −8%: 500 LP mỗi lượt không rẻ (mặt trượt chỉ là gửi 1 lá xuống mộ). Đây là đường duy nhất lên [C4]/[C6] nên giữ. Lật bộ còn có thể lật trúng mảnh Phong Ấn và gửi nó xuống mộ — bất lợi cho bộ đó, không phải lợi. | 600 | -8% | ổn |
| GI19 | Tôi Thua 50/50 Cho Diluc, Kẻ Thù Truyền Kiếp | Phép normal | 500 | 470 | -6% | — | 470 | -6% | ổn |
| GI20 | Genshin Không Phải Bản Sao Zelda | Bẫy normal | 550 | 270 | -51% | Phiên dedup đổi (3a2c6cc): hết trùng ACN20/JJ22. Hơi yếu (−51%), lá tech; giữ. | 270 | -51% | RẤT YẾU |
| GI21 | Cocogoat Tăng Ca | Q L4 | 2500 | 2445 | -2% | Phiên dedup đổi (3a2c6cc): bỏ "tính là 2 vật tế". Lưu ý: lấy lại Phép/Bẫy từ mộ nên chặn lá giới hạn 1 bản như "Rơi Não". | 2445 | -2% | ổn |
| GI22 | Mona Không Có Mora | Q L4 | 2500 | 2200 | -12% | Hơi yếu (−12%). Xếp 3 lá đầu bộ mỗi lượt giúp bộ Phong Ấn tìm mảnh nhanh hơn chút; chấp nhận. | 2200 | -12% | ổn |
| GI23 | Qiqi Quên Mất Rồi | Q L3 | 1900 | 2100 | +11% | — | 2100 | +11% | ổn |
| GI24 | Wanderer Và Cái Mũ To | Q L4 | 2500 | 2550 | +2% | — | 2550 | +2% | ổn |
| GI25 | Ước Gì Mình Là Slime | Q L1 | 700 | 400 | -43% | Yếu trên giấy (−43%) vì ngân sách 1 sao nhỏ; lá nguyên liệu, giữ. | 400 | -43% | RẤT YẾU |
| GI26 | Nhà Lữ Hành Đổi Nguyên Tố | Q L4 | 2500 | 2500 | 0% | — | 2500 | 0% | ổn |
| GI27 | Quần Ngọc Các | Phép field | 650 | 560 | -14% | — | 560 | -14% | ổn |
| GI-E1 | Rex Lapis, Nham Thần | Xyz R4 | 4250 | 4777 | +12% | +12%. [C4] cùng khuôn "Thiên Tinh!" (phá + khoá tấn công) nhưng cần 4 nguyên liệu và tách làm tụt cung mệnh; giữ. | 4777 | +12% | ổn |
| GI-E2 | Raiden Shogun, Lôi Thần | Xyz R4 | 4250 | 4410 | +4% | +4%. [C4] đánh 2 lần tự giới hạn: dùng [C2] (tách nguyên liệu) là tụt khỏi [C4]; muốn giữ [C4] phải gọi bằng 4 quái 4 sao hoặc gắn 2 bản trùng qua Cầu Nguyện. Giữ. | 4410 | +4% | ổn |
| GI-E3 | Barbatos, Phong Thần | Xyz R4 | 4250 | 4002 | -6% | — | 4002 | -6% | ổn |
| GI-E4 | Nahida, Thảo Thần | Xyz R4 | 4250 | 4020 | -5% | — | 4020 | -5% | ổn |
| GI-E5 | Furina, Thủy Thần | Xyz R4 | 4250 | 4095 | -4% | — | 4095 | -4% | ổn |

<details><summary>Chi tiết giá Mở rộng 18 — Hệ Genshin</summary>

- **GI1** 300/300 · tìm 1 lá từ bộ +450; không bị chọn tấn công khi có quái khác ×0.7 +210
- **GI2** hồi 2000 LP +500; gửi Paimon (lấy lại được) -300; loại bỏ khỏi mộ: Paimon về tay +350
- **GI3** 1600/1200 · bị nhắm tấn công: về tay + Dấu Phong lên quái tấn công ×1.5 +525
- **GI4** 1400/1900 · thế thủ không chết do chiến đấu +400; bốc 1 ×0.75 (có Childe, 1 lần/lượt) +300
- **GI5** 1700/1000 · trả 500: bốc 1 (miễn phí nếu có Zhongli) ×1.5 +495
- **GI6** đốt 500 ×2.4 (từ lần thứ 2 mỗi lượt, tối đa 1 lần/lượt) +720
- **GI7** phá 1 quái + khoá tấn công các quái còn lại tới hết lượt kế ×0.9 (cần quái geo) +855
- **GI8** 1800/600 · mỗi quái đối thủ bị phá: hồi 300 + +300 ATK lâu dài (~2) +570; +500 ATK lâu dài ×0.4 (khi LP ≤ nửa) +140
- **GI9** phá 1 lá ×0.6 (quái có Dấu, cần quái electro) +330; có Raiden: phá lá bất kỳ +100
- **GI10** 1200/1600 · xem tay đối thủ +150; đặt Dấu Thảo +100
- **GI11** 1500/1500 · bị sát thương: Dấu Thủy lên mọi quái chưa có Dấu ×1.5 +300
- **GI12** 1700/1300 · mọi quái đối thủ coi như có Dấu Thủy (mở phản ứng cho mọi đòn Hỏa/Lôi/Băng) +400; quái hydro khác không gắn Dấu -50
- **GI13** 1600/1000 · +400 ATK lâu dài ×0.4 +112; Đóng Băng không mất Dấu ×0.5 +100
- **GI14** 2200/1400 · trả 1000 thay vật tế +250; bốc 1 ×0.9 (mỗi lần gây phản ứng) +360
- **GI15** 1300/800 · đốt 300 +180; đặt Dấu Hỏa +100
- **GI16** 1200/1800 · gọi 1 quái từ bộ ×0.5 (khi Cầu Nguyện lật trượt) +300; bỏ 1 lá (chi phí) ×0.8 (rời sân: bỏ 1 lá ngẫu nhiên) -240
- **GI17** 800/600 · gọi 1 quái từ bộ ×0.5 +300; tag chéo +100; nguyên liệu Xyz Genshin/Hội AE — nhưng chỉ 2 sao +0
- **GI18** trả 500: ~½ tìm quái Genshin / ½ gửi mộ + 1 Pity ×3 +600; bảo hiểm 9 Pity, lên cung mệnh bằng bản trùng +0
- **GI19** ½ tìm quái Genshin bất kỳ / ½ tìm Diluc hoặc Qiqi + 2 Pity +470
- **GI20** quái Genshin +ATK bằng quái đối thủ cùng sao vừa ra ×0.6 +270
- **GI21** 1400/1400 · lấy 1 lá từ mộ/Extra ×0.7 (khi bị tế: lấy lại 1 Phép/Bẫy) +245; tag chéo +100
- **GI22** 1300/1300 · không trả LP làm chi phí được -50; xếp lại 3 lá đầu bộ ×1.5 +300
- **GI23** 900/1500 · 1 lần/ván tự hồi sinh +450
- **GI24** 1700/900 · miễn Phép Trang bị đối thủ +100; đánh thẳng khi mọi quái đối thủ có Dấu ×0.3 +300
- **GI25** tính là 4 sao cho Xyz Genshin + chọn nguyên tố +400
- **GI26** 1600/1400 · đổi nguyên tố mỗi lượt (mở phản ứng) +200
- **GI27** +200 ATK cho cả hệ +160; trả 1000: tìm 1 quái Genshin 4 sao ×2 +400
- **GI-E1** 2400/3000 · [C2] quái Genshin khác không bị phá lần đầu mỗi lượt ×0.9 +450; [C4] tách 1: phá 1 + khoá tấn công ×0.44999999999999996 +427
- **GI-E2** 2600/2000 · [C2] tách 1: phá quái có Dấu ×1.5 +495; [C4] đánh 2 lần ×0.3 +300; [C6] miễn mục tiêu +15
- **GI-E3** 2300/2100 · [C2] Khuếch Tán không cần tấn công ×1.5 +450; trả 1 lá về tay ×0.44999999999999996 ([C4] tách 1) +202
- **GI-E4** 2100/2600 · [C2] quái có Dấu Thảo không kích hoạt hiệu ứng +500; bốc 1 ×0.3 ([C4]) +120
- **GI-E5** 2500/2200 · [C2] hồi nửa sát thương nhận ×1.5 +375; +500 ATK cho cả hệ ×0.3 ([C4]) +120

</details>

## Mở rộng 19 — Hệ HoYoverse

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| HY1 | Khai Phá Giả Lục Thùng Rác | Q L3 | 1900 | 2025 | +7% | Điểm ổn (+7%) nhưng lấy lại được cả Phép giới hạn 1 bản (Chiến Tranh Meme, Cân Bằng Hoàn Hảo, Tuyệt đối điện ảnh). Thêm như "Rơi Não": không lấy lá có giới hạn 1 bản. | 2025 | +7% | ổn |
| HY2 | Kuru Kuru Kururin! | Q L4 | 2500 | 2450 | -2% | — | 2450 | -2% | ổn |
| HY3 | Mommy Kafka | Q L5 | 3000 | 3435 | +14% | Phiên dedup đổi (3a2c6cc): không còn cướp quái; thay bằng dùng làm nguyên liệu Synchro trong lượt (kiểu "Thính" của Hệ Ngọt). +8%, ổn; đề xuất "quái cướp không làm nguyên liệu" cũ không còn cần. | 3435 | +14% | ổn |
| HY4 | Silver Wolf Hack Game | Q L4 | 2500 | 2450 | -2% | — | 2450 | -2% | ổn |
| HY5 | March 7th Xin Chụp Một Tấm | Q L4 | 2500 | 2470 | -1% | — | 2470 | -1% | ổn |
| HY6 | Pom-Pom Trưởng Tàu | Q L2 | 1300 | 1240 | -5% | — | 1240 | -5% | ổn |
| HY7 | Ông Nội Welt | Q L6 | 3400 | 3850 | +13% | — | 3850 | +13% | ổn |
| HY8 | Sparkle Là Goat | Q L4 | 2500 | 2250 | -10% | **Hiệu ứng gần như chết:** Synchro HoYo duy nhất cần nguyên liệu đích danh là "Proxy Belle Và Wise", mà tên cần là Tuner "Bangboo"; lá này không phải Tuner nên mượn tên không giúp được. Đổi thành: "khi làm nguyên liệu Synchro cho quái HoYo, lá này có thể được coi là Tuner". | 2400 | -4% | ổn |
| HY9 | Đi Đánh Bạc Thôi | Q L4 | 2500 | 2500 | 0% | Một mình ổn (0%), nhưng tính là Brainrot cho "Thuật Toán Đề Xuất" (chọn kết quả lần tung 1 xu) → mặt ngửa chắc chắn = bốc 2 mỗi lượt, máy đào cho bộ Phong Ấn. Ngửa: bốc 2 **rồi bỏ 1**; sấp: gửi **1** lá trên tay xuống mộ. | 2500 | 0% | ổn |
| HY10 | Đoàn Tàu Astral Express | Phép field | 650 | 520 | -20% | Hơi yếu (−20%) riêng lẻ; giá trị Sức Bền nằm ở lá tiêu (Synchro HoYo). Giữ. | 520 | -20% | yếu |
| HY11 | Đi Quay Ngọc Sao | Phép normal | 500 | 500 | 0% | — | 500 | 0% | ổn |
| HY12 | Thua 50/50 Cho Bailu Rồi | Bẫy normal | 550 | 490 | -11% | Phiên dedup đổi (cb1f789, cặp 91): hết trùng Rickroll — đối thủ giữ lá, bạn bốc 1. −11%, ổn. | 490 | -11% | ổn |
| HY13 | Nhiệm Vụ Hằng Ngày | Phép continuous | 650 | 885 | +36% | Bốc 1 lá mỗi lượt gần như chắc chắn, vì hệ luôn tiêu Sức Bền (+36%). Chỉ bốc nếu lượt đó bạn đã bỏ **từ 2** Sức Bền. | 729 | +12% | ổn |
| HY14 | Bangboo "En Nah! Ah!" | Q L1 | 700 | 850 | +21% | +21% vì lá 1 sao ngân sách nhỏ; Tuner tự gọi, giữ. | 850 | +21% | mạnh |
| HY15 | Nicole Cháy Túi | Q L3 | 1900 | 2138 | +13% | +13%: ổn. Tìm bài miễn phí mỗi lượt khi đang thua, nhưng chỉ tìm lá HoYo (không đào Phong Ấn). Theo dõi trong mô phỏng. | 2138 | +13% | ổn |
| HY16 | Tiệm Băng Đĩa Random Play | Phép continuous | 650 | 900 | +38% | Máy đổi bài mỗi lượt không tốn gì (+38%). Thêm chi phí: bỏ 1 Sức Bền. | 540 | -17% | yếu |
| HY17 | Ellen Joe Muốn Tan Ca | Q L4 | 2500 | 2274 | -9% | — | 2274 | -9% | ổn |
| HY18 | Đúng Là Billy The Kid | Q L4 | 2500 | 2750 | +10% | — | 2750 | +10% | ổn |
| HY19 | Kiana Vung Gậy Bóng Chày | Q L4 | 2500 | 2800 | +12% | — | 2800 | +12% | ổn |
| HY20 | Elysia, Tiểu Tiên Hồng | Q L4 | 2500 | 2303 | -8% | Phiên dedup đổi hiệu ứng (3a2c6cc). | 2303 | -8% | ổn |
| HY21 | Kiến Thức Kì Quái Đã Được Thêm Vào | Phép quickplay | 450 | 222 | -51% | Rất yếu (−51%). Loại bỏ tối đa **2** lá trong mộ đối thủ. Cùng meme với PT20 (bản Bronya, đã ghi là lá liên kết); để phiên dedup xét. | 372 | -17% | yếu |
| HY22 | Người Chơi Genshin Vs Người Chơi HSR | Phép normal | 500 | 345 | -31% | Yếu (−31%). Vế "nếu không": chỉ bốc 1 lá (bỏ vế gửi 1 lá xuống mộ). | 520 | +4% | ổn |
| HY-E1 | Kafka, Thợ Săn Stellaron | Synchro L8 | 4250 | 4475 | +5% | Phiên dedup đổi (3a2c6cc): không còn cướp quái nên hết lỗi "Trà xanh". | 4475 | +5% | ổn |
| HY-E2 | Herta Thật, Không Phải Con Rối | Synchro L7 | 3740 | 3920 | +5% | — | 3920 | +5% | ổn |
| HY-E3 | Firefly, SAM | Synchro L8 | 4250 | 4185 | -2% | — | 4185 | -2% | ổn |
| HY-E4 | Ẩm Nguyệt | Synchro L9 (3 ng.liệu) | 4845 | 4520 | -7% | −7%: ổn. 4 Sức Bền = 4 Standby (hoặc 2 lượt nếu có Pom-Pom/Proxy Belle), nên chỉ dùng được khoảng 1 lần mỗi 2–3 lượt. | 4520 | -7% | ổn |
| HY-E5 | Proxy Belle Và Wise | Synchro L6 (Tuner đích danh) | 3714 | 3885 | +5% | — | 3885 | +5% | ổn |

<details><summary>Chi tiết giá Mở rộng 19 — Hệ HoYoverse</summary>

- **HY1** 1000/1000 · lấy 1 lá từ mộ/Extra ×1.5 (1 Phép từ mộ mỗi lượt (lượt đó không dùng được)) +525
- **HY2** 1500/1300 · đổi thế 1 quái ×1.5 +300
- **HY3** 2100/1500 · đổi thế 1 quái +200; dùng quái đối thủ làm nguyên liệu Synchro = xoá 1 quái ×0.7 +385
- **HY4** 1400/1200 · ATK gốc 1 quái đối thủ thành 1000 tới hết lượt ×1.5 +450
- **HY5** 1300/1500 · vô hiệu hiệu ứng 1 quái tới hết lượt ×1.2 (Nhanh, khi đối thủ triệu hồi) +420
- **HY6** 600/800 · 1 Sức Bền +120; 1 Sức Bền +120
- **HY7** 2300/2000 · triệu hồi thường không cần tế ×0.5 +250; +500 ATK tới hết lượt ×2 +300
- **HY8** 1600/1000 · mượn tên quái HoYo khi làm nguyên liệu Synchro +150
- **HY9** 1500/1500 · đồng xu: bốc 2 / gửi 2 lá trên tay ×1.5 +150; tag chéo +100
- **HY10** 1 Sức Bền ×3 +360; +200 ATK cho cả hệ +160
- **HY11** tìm 1 lá từ bộ +450; 2 Pity lên "Cầu Nguyện" ×0.5 +50
- **HY12** bốc 1 +400; 3 Pity lên "Cầu Nguyện" ×0.3 +90
- **HY13** bốc 1 nếu đã tiêu Sức Bền / mất 500 nếu quên ×3 +885
- **HY14** 300/300 · tự triệu hồi đặc biệt (khả năng 0.8) +400
- **HY15** 1200/900 · trả 1000: tìm 1 lá HoYo (miễn phí khi đang thua) ×1.5 +488
- **HY16** đổi 1 quái HoYo trên tay lấy quái khác cùng sao ×3 +900
- **HY17** 1700/900 · +800 ATK lâu dài ×0.4 (chỉ khi đánh quái thủ) +224; về thủ sau khi đánh -100
- **HY18** 1600/1100 · đốt 500 ×2 (200/quái HoYo (~2.5), cả hai lượt) +600
- **HY19** 1800/800 · phá 1 Phép/Bẫy úp khi tấn công ×1.5 +600
- **HY20** 1400/1400 · hồi 900 LP ×0.9 (bị nhắm tấn công: hồi nửa ATK quái tấn công) +203
- **HY21** loại bỏ 1 lá trong mộ +150; 1 Tín chỉ hoặc 1 Sức Bền ×0.6 +72
- **HY22** bốc 2 ×0.3 (cần cả quái Genshin lẫn HoYo) +240; bốc 1 bỏ 1 ×0.7 +105
- **HY-E1** 2700/2200 · bỏ 2 Sức Bền: vô hiệu 1 quái 2 lượt + ép nó tấn công ×1.5 +675
- **HY-E2** 2500/2000 · bỏ 1 Sức Bền: đổi thế mọi quái đối thủ ×1.5 +420
- **HY-E3** 2800/1800 · bỏ 3 Sức Bền: +1000 + miễn hiệu ứng đối thủ 1 lượt ×1.5 +660; trả 1000 LP ×0.7 -175
- **HY-E4** 3000/2400 · bỏ 4 Sức Bền: đánh mọi quái (~1 lần/3 lượt) +320
- **HY-E5** 2200/2200 · 2 Sức Bền +240; bỏ 1 Sức Bền: lấy lại 1 Tuner HoYo ×1.5 +345

</details>

## Mở rộng 20 — Hệ Lướt Reels

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| RL1 | Rồi Đến Rồi Đến Rồi Đến Rồi Đến… | Q L2 | 1300 | 1150 | -12% | — | 1150 | -12% | ổn |
| RL2 | Meme Này Không Hề Oi Oi Oi Tí Nào | Q L3 | 1900 | 1700 | -11% | — | 1700 | -11% | ổn |
| RL3 | Meme Này Sẽ Làm Bạn Thung Thung Thung Thung Sahur | Q L1 | 700 | 900 | +29% | +29% vì lá 1 sao ngân sách nhỏ; Tuner nối hệ, giữ. | 900 | +29% | mạnh |
| RL4 | Tôi Ghét Loại Rickroll Mới Này Trên TikTok | Q L2 | 1300 | 1275 | -2% | — | 1275 | -2% | ổn |
| RL5 | Xem Tiktok Việt Nam Vì Tôi Là Một Doomscroller Nổi Loạn | Q L4 | 2500 | 2550 | +2% | — | 2550 | +2% | ổn |
| RL6 | Nhà Ráng Tạo Nội Dung | Q L4 | 2500 | 2600 | +4% | — | 2600 | +4% | ổn |
| RL7 | Những Reels Này Không Hề Real | Q L3 | 1900 | 2000 | +5% | — | 2000 | +5% | ổn |
| RL8 | Tôi Không Thể Tin Vào Video Trên Reels Được Nữa | Q L4 | 2500 | 2125 | -15% | Phiên dedup đổi (7cbae41). −15%, ổn. | 2125 | -15% | ổn |
| RL9 | Những Reels Bị Tôi Lãng Quên Từ 2 Tháng Trước | Q L2 | 1300 | 1450 | +12% | — | 1450 | +12% | ổn |
| RL10 | Lớp Học Trên TikTok Là Một Thứ Gì Đó | Q L4 | 2500 | 2575 | +3% | — | 2575 | +3% | ổn |
| RL11 | Tiktok Xứng Đáng Giải Nobel Khoa Học | Q L6 | 3400 | 4013 | +18% | Quái 6 sao ra sân miễn phí từ bộ qua Lướt, rồi mỗi lượt tự Lướt 3 (+18%). ATK 2300 → 2100. Không cần bỏ vế tự ra sân: phải trúng đúng lá này khi Lướt. | 3813 | +12% | ổn |
| RL12 | Tiktok Đang Dần Trở Thành Instagram | Q L4 | 2500 | 2325 | -7% | — | 2325 | -7% | ổn |
| RL13 | Những Ngôn Ngữ Instagram Dễ Hiểu Mà Không Cần Nói Ra | Q L3 | 1900 | 1900 | 0% | 0%: không quá mạnh — chỉ xem 1 lá ngẫu nhiên và khoá 1 lá, không bỏ bài; giữ. | 1900 | 0% | ổn |
| RL14 | Xem Tiktok Đã Giúp Tôi Có iPhone 16 | Phép normal | 500 | 500 | 0% | Không quá mạnh (0%): giống "Trúng Tủ" (xem 3 lấy 1) và đã có "1 lá có tên này/lượt". Ghép RL15 chỉ thêm 1 Giờ. Chỉ lấy được lá Reels nên không đào mảnh Phong Ấn. Giữ. | 500 | 0% | ổn |
| RL15 | Reels Facebook Đã Khiến Tôi Sợ Hãi | Phép field | 650 | 540 | -17% | Hơi yếu (−17%) riêng lẻ; Giờ còn trả cho RL16 và RL-E3. Giữ. | 540 | -17% | yếu |
| RL16 | Quá Đủ Reels Cho Ngày Hôm Nay | Phép quickplay | 450 | 550 | +22% | +22%: lá trả thưởng của counter, cần RL15 tích Giờ trước; chấp nhận. | 550 | +22% | mạnh |
| RL17 | Những Video Từ Temu | Phép quickplay | 450 | 275 | -39% | Phiên dedup đổi (7cbae41): hết trùng CP3. Hơi yếu (−39%) vì cấp ngẫu nhiên khó khớp Synchro/Xyz; giữ. | 275 | -39% | RẤT YẾU |
| RL18 | Kẻ Điên Nào Đã Làm Ra Những Game Tiktok Này? | Phép normal | 500 | 340 | -32% | Lá may rủi (−32%); giữ. | 340 | -32% | RẤT YẾU |
| RL19 | Những Thứ Hài Tới Mức Khiến Bạn Không Biết Phải Đặt Tiêu Đề Cho Video Là Gì | Phép normal | 500 | 350 | -30% | Phiên dedup đổi (7cbae41). Hơi yếu (−30%); vế "không có tên" lách được các lá xét tên (DD12, JJ22, ACN20) nhưng chỉ trong lượt, vô hại. | 350 | -30% | yếu |
| RL20 | Hình Phạt Cho Kẻ Thâu Đêm Xem Tiktok | Bẫy normal | 550 | 160 | -71% | Phiên dedup đổi (7cbae41) và hỏi lá này có quá mạnh không: **không** (−71%). Mất 1 lần bốc = 1 lá, điều kiện hẹp (đối thủ phải tìm bài 2 lần trong lượt), bẫy dùng 1 lần. Giữ. | 160 | -71% | RẤT YẾU |
| RL21 | Tôi Đã Hối Hận Khi Dùng Instagram | Bẫy normal | 550 | 469 | -15% | — | 469 | -15% | ổn |
| RL22 | Đừng Dùng Instagram Việt Nam… | Bẫy counter | 500 | 350 | -30% | Phiên dedup thêm chi phí (7cbae41). −30%, lá tech chống tìm bài; giữ. | 350 | -30% | yếu |
| RL-E1 | Những Meme Đến Từ Năm 2030 | Synchro L7 | 3740 | 4438 | +19% | Vừa xếp bộ vừa Lướt ra quái mỗi lượt (+19%). ATK 2500 → 2300. | 4238 | +13% | ổn |
| RL-E2 | Meme Tiktok Mà Bạn Sẽ Thấy Ở Lần Đầu Thai Thứ 911 | Synchro L5 | 2720 | 3160 | +16% | +16%: đúng ngưỡng; giữ. | 3160 | +16% | mạnh |
| RL-E3 | Những Meme NẶNG Nhất Internet | Synchro L9 (3 ng.liệu) | 4845 | 5210 | +8% | +8%, ổn. Chỉ cần ghi rõ trần: "+200 ATK cho mỗi Giờ Màn Hình, tối đa +1200" (đang không ghi; Giờ có thể tới 7 trước khi bị phạt = +1400, cộng RL15 +600 = 5000 ATK mà đối thủ không phản ứng được). | 5210 | +8% | ổn |
| RL-E4 | Những Thứ Mà Đến AI Cũng Không Thể Tạo | Synchro L6 | 3230 | 3782 | +17% | +17%: lá khắc bộ token (Hội AE, Ngọt, CKG, Con Sen); khi không gặp token chỉ là thân 2300. Giữ. | 3782 | +17% | mạnh |
| RL-E5 | Tiktok Đã Bị Fan MU Xâm Chiếm | Synchro L8 | 4250 | 4335 | +2% | +2% với ~1.5 lần Lướt mỗi lượt. Nhưng RL5 + RL14 + RL11 + RL-E1 cho 4–5 lần Lướt/lượt = 800–1000 sát thương/lượt (máy đốt như Cà Khịa trước khi nerf). Đề xuất an toàn: tối đa 600 sát thương mỗi lượt từ hiệu ứng này. | 4335 | +2% | ổn |

<details><summary>Chi tiết giá Mở rộng 20 — Hệ Lướt Reels</summary>

- **RL1** 600/400 · có hiệu ứng "Khi được lướt tới" +150; Lướt 1 +200
- **RL2** 1000/800 · Lướt 2 +300
- **RL3** 300/300 · có hiệu ứng "Khi được lướt tới" +150; thay 1 nguyên liệu Dung hợp tiếp xúc Brainrot +200; tag chéo +100
- **RL4** 700/500 · úp "Rickroll" từ bộ/mộ, dùng ngay ×0.5 (phải được lướt tới) +225; tag chéo +100
- **RL5** 1600/1000 · Lướt 2 ×1.5 +450
- **RL6** 1500/1300 · có hiệu ứng "Khi được lướt tới" +150; 1 token +300
- **RL7** 1200/1000 · 2 token ×0.5 (phải được lướt tới) +300
- **RL8** 1000/1800 · quái vừa triệu hồi đặc biệt mất chỉ số cộng thêm ×0.8999999999999999 +225
- **RL9** 800/800 · loại bỏ từ mộ: đặt 1 lá Reels lên đỉnh bộ +250
- **RL10** 1400/1400 · tự lên tay ×0.5 (khi được lướt tới) +200; 1 Tín chỉ hoặc Lướt 1 +175; tag chéo +100
- **RL11** 2300/1500 · 6 sao tự ra sân từ bộ, không tế ×0.5 (khi được lướt tới) +250; Lướt 3 + 300 ATK/lá Reels (~+450 tới hết lượt) ×1.5 +713
- **RL12** 1300/1300 · đổi cấp 1 quái Reels (chỉnh sao Synchro) ×1.5 +375
- **RL13** 1100/900 · xem 1 lá tay đối thủ +150; khoá Phép/Bẫy đó 2 lượt ×0.5 (nếu trúng Phép/Bẫy) +200
- **RL14** Lướt 3, hoặc lấy 1 lá Reels trong 3 lá lên tay (~88%) +400; 1 Giờ Màn Hình +100
- **RL15** +100/Giờ cho cả hệ (~+400 × 2 quái) +640; phạt ở 7 Giờ: bỏ 1 lá + reset -100
- **RL16** bỏ ~4 Giờ: bốc 2 +800; mất ATK cộng từ Giờ -200; không Lướt nữa lượt này -50
- **RL17** trả 500 LP -125; 2 token 0/0, cấp theo xúc xắc (nguyên liệu may rủi) +400
- **RL18** cược 800 LP theo cấp lá đỉnh bộ (~+140) +140; Lướt 1 +200
- **RL19** 1 lá tạm không có tên +50; Lướt 2 +300
- **RL20** đối thủ mất lần bốc ở Draw Phase kế (−1 lá) ×0.4 (đối thủ tìm bài lần 2 trong lượt) +160
- **RL21** quái Reels bị phá lên đỉnh bộ rồi Lướt 1 (thường ra sân lại) ×0.7 +469
- **RL22** lá đối thủ tìm bị đẩy xuống đáy bộ +550; trả 800 LP hoặc 2 Giờ Màn Hình -200
- **RL-E1** 2500/2000 · xếp 5 lá đỉnh bộ +300; Lướt 1, quái Reels có thể ra sân ×1.5 +638
- **RL-E2** 2000/1600 · bị phá: quái Reels từ mộ lên đỉnh bộ + Lướt 1 ×0.8 +360
- **RL-E3** 3000/2500 · +200/Giờ (~4 Giờ) +560; đối thủ không phản ứng khi nó tấn công +400
- **RL-E4** 2300/2000 · miễn hiệu ứng Token +100; đối thủ ra Token: phá + đốt 500 ×0.44999999999999996 +382
- **RL-E5** 2700/2100 · đốt 200 ×3 (~3 lần Lướt / 2 lượt) +360; gài 1 token sang sân đối thủ ×1.5 +225

</details>

## Mở rộng 21 — Hệ Bóng Đá Việt

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| BD1 | Quang Hải Đang Làm Thơ Trên Sân Cỏ | Q L4 | 2500 | 2290 | -8% | — | 2290 | -8% | ổn |
| BD2 | Treo Bóng Kiểu Lá Vàng Rơi | Phép quickplay | 450 | 336 | -25% | Hơi yếu (−25%); giữ. | 336 | -25% | yếu |
| BD3 | Siêu Phẩm Giữa Trời Tuyết Trắng Thường Châu | Phép normal | 500 | 330 | -34% | Yếu (−34%). Bỏ điều kiện "LP bạn thấp hơn đối thủ". | 510 | +2% | ổn |
| BD4 | Đứng Hình Tránh Việt Vị | Phép quickplay | 450 | 600 | +33% | Dùng trong lượt đối thủ thì hình phạt "không tấn công" mất tác dụng (+33%). Đổi thành: nó không được tấn công **tới hết lượt kế tiếp của bạn**. | 450 | 0% | ổn |
| BD5 | Bị Bốn Cầu Thủ Kẹp | Q L4 | 2500 | 2700 | +8% | +8%: không quá mạnh. Đạt 3000 ATK chỉ khi đối thủ có 4 quái — đó là lá khắc bộ gọi đông, đúng ý. Giữ. | 2700 | +8% | ổn |
| BD6 | Thầy Park | Q L7 | 3800 | 3950 | +4% | — | 3950 | +4% | ổn |
| BD7 | Đừng Có Đụng Vào Học Trò Của Tôi! | Bẫy normal | 550 | 770 | +40% | Phá quái tấn công gần như vô điều kiện + đốt (+40%), cùng khuôn "Cái Tát Giữa Tiệc Đính Hôn" (TT-18) đã được siết. Chỉ dùng khi bạn điều khiển "Thầy Park" hoặc quái Xyz Bóng Đá; bỏ vế 500 sát thương. | 510 | -7% | ổn |
| BD8 | Thầy Park Xem Trộm VAR | Bẫy counter | 500 | 345 | -31% | Lá tech (−31%); giữ. | 345 | -31% | RẤT YẾU |
| BD9 | VAR | Phép quickplay | 450 | 550 | +22% | Phép Nhanh xoá quái Extra Deck vừa ra (+22%; cùng lý do DD14). Chỉ dùng khi bạn điều khiển quái Bóng Đá. | 440 | -2% | ổn |
| BD10 | Kim Sang-sik Nhảy Hip-hop | Phép normal | 500 | 270 | -46% | Không mạnh trên giấy (−46%): Bàn Thắng chỉ có khi đánh trực tiếp, nên có 3 Bàn Thắng nghĩa là bạn đã đang thắng. Cùng BD-E2 thì 1 quái lên +2000 nhưng không thắng ngay. Giữ; xem đề xuất BD18. | 270 | -46% | RẤT YẾU |
| BD11 | Xin Cảm Ơn, Việt Nam Vô Địch | Phép normal | 500 | 410 | -18% | Hơi yếu (−18%); giữ. | 410 | -18% | yếu |
| BD12 | Tấm Ảnh May Mắn Của Người Hâm Mộ | Phép continuous | 650 | 113 | -83% | Gần như vô dụng (−83%). Thêm: "1 lần/lượt: bỏ 1 Bàn Thắng; bốc 1 lá". Vẫn −25%. | 488 | -25% | yếu |
| BD13 | Khoảnh Khắc Chúa Hề | Q L3 | 1900 | 1778 | -6% | — | 1778 | -6% | ổn |
| BD14 | Bình Luận Cười Đau Ruột | Q L3 | 1900 | 1840 | -3% | Đốt nhỏ; ghép bộ đốt Cà Khịa không đáng kể (100/lần). | 1840 | -3% | ổn |
| BD15 | Thủ Môn Bắt Penalty | Q L4 | 2500 | 2238 | -10% | Bản dedup e928542. Một trong 2 nguồn Bàn Thắng không cần đánh trực tiếp. | 2238 | -10% | ổn |
| BD16 | Loạt Sút Luân Lưu | Phép normal | 500 | 60 | -88% | Gần như vô dụng (−88%): vế đặt cược cân bằng nên giá trị ≈ 0. Nếu bạn thắng: đặt 1 Bàn Thắng **và bốc 1 lá**. Vẫn yếu; lá may rủi. | 220 | -56% | RẤT YẾU |
| BD17 | Đi Bão Cả Đêm | Phép normal | 500 | 550 | +10% | Lưu ý: "Đi Bão" (N21) chỉ tác dụng lên quái Hội AE, mà hệ Bóng Đá không có quái nào mang tag `hoi-ae` → vế lấy "Đi Bão" chỉ có ích cho bộ lai Hội AE. | 550 | +10% | ổn |
| BD18 | Trận Chung Kết | Phép field | 650 | 420 | -35% | **Lỗi cơ chế của hệ:** Bàn Thắng chỉ sinh khi gây sát thương trực tiếp, nên gặp đối thủ luôn giữ quái thì BD10, BD11, BD-E5 gần như chết. Thêm cho Phép Sân: "1 lần/lượt, khi bạn Xyz Summon quái Bóng Đá: đặt 1 Bàn Thắng lên lá này". | 645 | -1% | ổn |
| BD19 | Tiền Vệ Kiến Tạo | Q L4 | 2500 | 2500 | 0% | — | 2500 | 0% | ổn |
| BD20 | Cầu Thủ Ghi Bàn Ăn Mừng Kiểu Ronaldo… Nhưng Trượt Chân | Q L4 | 2500 | 2170 | -13% | — | 2170 | -13% | ổn |
| BD-E1 | U23 Thường Châu | Xyz R4 | 4250 | 4200 | -1% | — | 4200 | -1% | ổn |
| BD-E2 | Đội Tuyển Vô Địch AFF | Xyz R4 | 4250 | 4220 | -1% | Cùng BD10 thành 4500 ATK 1 lượt; không thắng ngay, giữ. | 4220 | -1% | ổn |
| BD-E3 | Thầy Park Và Các Học Trò | Xyz R4 (3 ng.liệu) | 6375 | 4090 | -36% | Yếu trên giấy (−36%) vì công thức 3 nguyên liệu; giữ. | 4090 | -36% | RẤT YẾU |
| BD-E4 | Cái Chân Trái Ma Thuật | Xyz R4 | 4250 | 4490 | +6% | +6%: ổn vì tốn 2 nguyên liệu (1 lần dùng). | 4490 | +6% | ổn |
| BD-E5 | Cúp Vàng | Xyz R5 | 5100 | 5075 | 0% | 0%: không quá mạnh vì 3 Bàn Thắng mỗi lần rất khó gom (chỉ từ đánh trực tiếp). Nếu áp đề xuất BD18 (Bàn Thắng khi Xyz) thì theo dõi tốc độ đốt, nhất là khi ghép bộ đốt Cà Khịa. Lưu ý: kho không có quái Bóng Đá 5 sao, nên cách gọi "2 quái 5 sao" không dùng được; chỉ còn cách chồng lên Xyz hạng 4. | 5075 | 0% | ổn |

<details><summary>Chi tiết giá Mở rộng 21 — Hệ Bóng Đá Việt</summary>

- **BD1** 1700/1000 · 1 Bàn Thắng ×0.6 (cần đánh trực tiếp) +90
- **BD2** đốt 800 ×0.7 (quái Bóng Đá phá quái trong chiến đấu) +336
- **BD3** +1500 ATK tới hết lượt ×0.6 (chỉ khi đang thua) +270; 1 Bàn Thắng ×0.4 +60
- **BD4** 1 quái miễn mục tiêu + miễn phá 1 lượt +700; không tấn công lượt đó -100
- **BD5** 1400/1200 · +400/quái đối thủ (~2.5, tối đa +1600) +700
- **BD6** 2500/2000 · không bị chọn làm mục tiêu ×1.5 (cả hệ (trừ chính nó)) +450
- **BD7** phá quái tấn công ×0.8 +680; đốt 500 ×0.3 (có "Thầy Park") +90
- **BD8** ½ vô hiệu + phá lá phá quái / ½ bốc 1 ×0.6 +345
- **BD9** trả quái vừa triệu hồi đặc biệt về tay (Extra Deck = xoá) +550
- **BD10** cả đội +1000 ATK 1 lượt ×0.3 (cần 3 Bàn Thắng) +270
- **BD11** hồi 1000 LP +250; bốc 1 ×0.4 (có 2 Bàn Thắng) +160
- **BD12** hồi 300 LP ×1.5 +113
- **BD13** 1100/900 · đổi thế quái thắng + đốt 300 ×0.6 +228
- **BD14** 1000/1200 · đốt 100 ×4 (~2 đòn/lượt × 2 lượt) +240
- **BD15** 800/2200 · bị đánh: ½ chặn đòn + 1 Bàn Thắng ×0.75 +338
- **BD16** mỗi bên 3 xu, bên ít ngửa mất 1000 (≈ 0) +0; 1 Bàn Thắng ×0.4 +60
- **BD17** tìm 1 lá từ bộ +450; tag chéo +100
- **BD18** +300 ATK cho cả hệ +240; 1 Bàn Thắng ×1.2 (chỉ khi đánh trực tiếp) +180
- **BD19** 1500/1300 · gọi thêm 1 quái từ tay +350
- **BD20** 1600/800 · 1 Bàn Thắng ×0.6 +90; về thủ sau khi ghi bàn -20; tag chéo +100
- **BD-E1** 2400/2000 · cả hệ không chết do chiến đấu 1 lượt ×2 +800
- **BD-E2** 2500/2000 · +1000 ATK 1 lượt (+1 Bàn Thắng nếu đánh thẳng) ×2 +720
- **BD-E3** 2300/2300 · không bị phá bởi hiệu ứng +400; +300 ATK cho cả hệ +240
- **BD-E4** 2600/1600 · tháo 2: phá 1 quái + đốt nửa ATK +1090
- **BD-E5** 2800/2400 · không chết do chiến đấu +400; bỏ 3 Bàn Thắng: đốt 1500 ×1.5 +675

</details>

## Mở rộng 15 — Hệ One Piece (đợt 2: OP24–OP30)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| OP24 | Bệnh "Không Thể Vào Hòn Đảo Này" | Bẫy counter | 500 | 325 | -35% | Lá tech (−35%) chống Phép Sân; giữ. | 325 | -35% | RẤT YẾU |
| OP25 | Binks' Sake | Phép continuous | 650 | 720 | +11% | +11%. Mang tag `vocaloid` + `bai-hat` nên tính là bài hát thứ 3 cho "Liên khúc" của Vocaloid và nhận Nhịp từ Hachune/Len; hợp lệ, không thấy combo lố. | 720 | +11% | ổn |
| OP26 | Zoro Ngủ Trưa | Q L4 | 2500 | 2930 | +17% | Tường thủ bất tử trong chiến đấu rồi phản đòn (+17%). DEF 1900 → 1500. | 2730 | +9% | ổn |
| OP27 | Kizaru "Ôi, Đáng Sợ Quá~" | Q L6 | 3400 | 3400 | 0% | **Vế thừa:** quái vốn đã tấn công được ngay lượt được triệu hồi (trừ lượt 1), nên "nhanh như ánh sáng" không làm gì. Đổi thành: "Khi được triệu hồi: quái đối thủ mang Truy nã −500 ATK tới hết lượt". Không phải hard counter: chỉ là quái 6 sao cần tế + bốc ~1 lá khi phá được quái có Truy nã; không chặn được máy Truy nã hay Gear của One Piece. Ngoài One Piece thì gần như quái thường. | 3580 | +5% | ổn |
| OP28 | Rượu Kết Nghĩa Ba Anh Em | Phép normal | 500 | 800 | +60% | Tìm 2 lá từ 1 lá (+60%), cùng khuôn "Mãi đỉnh"/"Hôn Ước Từ Nhỏ" đã thêm chi phí. Thêm: bỏ 1 lá. (Nhánh hồi sinh Sabo bỏ qua điều kiện: nhớ quái gọi kiểu này không được hồi sinh lại, như PJ12.) | 500 | 0% | ổn |
| OP29 | Robin, SAY YOU WANT TO LIVE!!! | Phép quickplay | 450 | 810 | +80% | Phép Nhanh vừa hồi sinh vừa bảo vệ cả sân (+80%). Bỏ vế "không bị phá bởi hiệu ứng của đối thủ". | 510 | +13% | ổn |
| OP30 | Gear 5 Mắt Lồi | Phép quickplay | 450 | 350 | -22% | Hơi yếu (−22%) vì cần Gear 5; lá hỗ trợ trùm, giữ. | 350 | -22% | yếu |

<details><summary>Chi tiết giá Mở rộng 15 — Hệ One Piece (đợt 2: OP24–OP30)</summary>

- **OP24** vô hiệu + phá Phép Sân ×0.3 (đối thủ phải có Phép Sân) +165; bốc 1 ×0.4 (có lá Usopp) +160
- **OP25** 1 Nhịp ×3 +450; mỗi ô nhịp: hồi 300 × thành viên (~2) +150; Brook miễn phá bởi hiệu ứng đối thủ ×0.3 +120
- **OP26** 1300/1900 · thế thủ không chết do chiến đấu +400; +800 ATK lâu dài ×0.5 (sau khi bị đánh, tới hết lượt sau) +280
- **OP27** 2300/1800 · "tấn công ngay lượt được triệu hồi" — luật gốc đã cho phép +0; bốc 1 mỗi 2 Truy nã trên quái bị phá ×0.5 +200
- **OP28** tìm 2 lá từ bộ +900; lượt này Extra chỉ ra quái one-piece -100
- **OP29** hồi sinh 1 ×0.6 (cần Robin trong mộ) +270; +300 ATK cho cả hệ +240; cả băng miễn phá bởi hiệu ứng 1 lượt +300
- **OP30** 1 quái: không tấn công, vô hiệu, ATK 0 (1 lượt) ×0.5 (cần Gear 5 trên sân) +350

</details>

## Mở rộng 26 — Hệ Thỏ Bảy Màu

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| TB1 | Thỏ Bảy Màu | Q L3 | 1900 | 2525 | +33% | Máy tìm Bẫy mỗi lượt trên quái 3 sao (+33%). Chỉ tìm "khi được triệu hồi"; 1200/1000 → 1000/1000. | 2100 | +11% | ổn |
| TB2 | Nghe Lời Thỏ, Kiếp Này Coi Như Bỏ | Bẫy counter | 500 | 495 | -1% | Phiên dedup đổi (cặp 100–103): hết trùng PN2. −1%, ổn. | 495 | -1% | ổn |
| TB3 | Nói Lại Xem Nào | Bẫy counter | 500 | 375 | -25% | Phiên dedup đổi (cặp 100–103): không còn vô hiệu. −25%, lá tech làm chậm; giữ. | 375 | -25% | yếu |
| TB4 | Đáng Ăn Đòn | Bẫy normal | 550 | 585 | +6% | — | 585 | +6% | ổn |
| TB5 | Tôi Ghi Nhận Sự Nỗ Lực Của Em | Bẫy counter | 500 | 750 | +50% | Bốc 1 + 2 Like mỗi lần đối thủ ra Extra Deck (rất thường xuyên) và còn khoá tấn công (+50%). Bỏ vế "không thể tấn công". | 550 | +10% | ổn |
| TB6 | Muốn Bùng Cháy | Phép quickplay | 450 | 415 | -8% | — | 415 | -8% | ổn |
| TB7 | Chị Xô | Q L4 | 2500 | 2900 | +16% | DEF 1400 → 1100 (+16%). | 2750 | +10% | ổn |
| TB8 | Thỏ Bảy Màu Thần Bài Miền Tây | Q L4 | 2500 | 2331 | -7% | Mang tag `brainrot` nên "Thuật Toán Đề Xuất" cho ngửa chắc → bốc 1 mỗi lượt miễn phí (đào cho bộ Phong Ấn), cùng lỗi HY9. Ngửa: bốc 1 **rồi bỏ 1** + 1 Like. | 2200 | -12% | ổn |
| TB9 | Thỏ Bảy Màu Làm Giang Hồ | Q L4 | 2500 | 2552 | +2% | — | 2552 | +2% | ổn |
| TB10 | Thỏ Bảy Màu — Timeline Của Tôi Có Gì? | Nghi lễ L6 | 3825 | 4065 | +6% | — | 4065 | +6% | ổn |
| TB11 | Thỏ Bảy Màu Và Những Người Nghĩ Nó Là Bạn | Nghi lễ L8 | 4505 | 4600 | +2% | Phiên dedup bỏ hẳn vế cướp quái → hết lỗi "Trà xanh". +2%, ổn. | 4600 | +2% | ổn |
| TB12 | Gọi Vốn Làm Phim Hoạt Hình | Phép continuous | 650 | 830 | +28% | Máy bốc bài của hệ (+28%). Bốc 1 cần 4 Like. | 680 | +5% | ổn |
| TB13 | Xuất Bản Sách | Phép ritual | 700 | 600 | -14% | Tỉ lệ 2 Like = 1 sao và trần "tối đa nửa số sao" khớp luật Điểm của ACN (đã chỉnh) → thống nhất, giữ. | 600 | -14% | ổn |
| TB14 | Chiến Tranh Cầu Cá | Phép normal | 500 | 350 | -30% | Hơi yếu (−30%): đối thủ chọn quái của họ nên thường thua; giữ. | 350 | -30% | yếu |
| TB15 | Quỳnh Aka | Q L4 | 2500 | 3095 | +24% | Tự gọi token để kích +500 cho chính nó (+24%). 1500/1500 → 1400/1100. | 2795 | +12% | ổn |
| TB16 | Hạt Đậu Đỏ Hiền Lành Muốn Thống Trị Cả Thế Giới | Q L2 | 1300 | 1496 | +15% | Điểm ổn (+15%) nhưng nếu sống 6 lượt là 3200 ATK miễn mọi hiệu ứng đối thủ = chỉ đánh chết được bằng chiến đấu. Đổi vế cuối: từ 3000 ATK chỉ "không bị chọn làm mục tiêu bởi hiệu ứng của đối thủ" (vẫn bị phá hàng loạt). | 1466 | +13% | ổn |
| TB17 | Nhật Kí Mèo Mốc | Q L3 | 1900 | 1675 | -12% | — | 1675 | -12% | ổn |
| TB18 | Vàng Và Xám | Q L4 | 2500 | 2860 | +14% | Đúng ngưỡng (+14%); là máy đốt nhỏ ghép được với Cà Khịa; theo dõi. | 2860 | +14% | ổn |
| TB19 | Én Quên Não | Q L2 | 1300 | 1250 | -4% | Phiên dedup đổi (cặp 100–103) thành "1 quái của bạn mất hiệu ứng tới hết lượt, rồi bốc 1": chọn chính lá này thì gần như miễn phí → bốc 1 lá mỗi lượt từ 1 Tuner 2 sao, đào bài cho bộ Phong Ấn. Quái được chọn phải là **quái khác** (không phải lá này). Đã áp ("cards: TB19 chỉ chọn quái khác"). Sửa vì combo, không vì điểm. | 1250 | -4% | ổn |
| TB20 | Hổ Tên Thỏ, Thỏ Tên Hổ | Phép quickplay | 450 | 300 | -33% | Lá tech (−33%). Rủi ro combo như "Giọng Trầm Bất Thường": mượn tên làm nguyên liệu chỉ định ("Thì?" cho "Thì? :)", "Uno Reverse" cho Lật Kèo Vương) hoặc làm hỏng điều kiện tag/thuộc tính của hệ khác trong 1 lượt. Theo dõi. | 300 | -33% | RẤT YẾU |
| TB21 | Ai Rồi Cũng Khác | Phép continuous | 650 | 1725 | +165% | **Khoá cộng dồn:** mỗi lượt thêm 1 quái mất hiệu ứng vĩnh viễn (+165%). Bỏ lựa chọn "biến thành quái Thường"; giữ đổi thuộc tính/tộc (vẫn đủ để phá điều kiện của hệ khác, như quái Nước của One Piece). Sau sửa −19%; đổi tộc/thuộc tính lâu dài vẫn là khoá mềm với hệ dựa thuộc tính — theo dõi. | 525 | -19% | yếu |
| TB22 | Crossover Hai Fanpage | Phép fusion | 700 | 490 | -30% | Lá trụ (−30%); Dung hợp của hệ cố ý không thưởng nhiều. Giữ. | 490 | -30% | yếu |
| TB-E1 | Thỏ Bảy Màu Và Én Xanh | Fusion L6 | 3812 | 4030 | +6% | — | 4030 | +6% | ổn |
| TB-E2 | Quỳnh Aka Và Củ Cải | Fusion L5 | 4985 | 3740 | -25% | Yếu trên giấy (−25%) do nguyên liệu chỉ định đích danh làm ngân sách cao; giữ. | 3740 | -25% | yếu |
| TB-E3 | Chị Đậu Đỏ Và Anh Đậu Xanh | Fusion L5 | 3812 | 3460 | -9% | — | 3460 | -9% | ổn |
| TB-E4 | Hội Fanpage Truyện Tranh Việt | Link-3 | 3300 | 3570 | +8% | — | 3570 | +8% | ổn |
| TB-E5 | Mèo Mốc Và Đồng Bọn | Xyz R3 | 3230 | 3215 | 0% | — | 3215 | 0% | ổn |

<details><summary>Chi tiết giá Mở rộng 26 — Hệ Thỏ Bảy Màu</summary>

- **TB1** 1200/1000 · 2 Like +150; tìm 1 lá từ bộ ×1.5 (1 lần/lượt, mọi lượt) +675
- **TB2** đối thủ phải áp cùng hiệu ứng lên 1 quái của họ (gỡ hoà) ×0.7 +420; 1 Like +75
- **TB3** Phép/Bẫy đối thủ về tay sau khi giải quyết + cấm dùng lại tên đó tới hết lượt kế +300; 1 Like +75
- **TB4** +1000 ATK tới hết lượt +300; thêm 1 đòn vào quái đó ×0.7 +210; 1 Like +75
- **TB5** bốc 1 +400; 2 Like +150; quái Extra vừa ra không tấn công lượt này +200
- **TB6** +800 ATK tới hết lượt +240; không bị phá do chiến đấu 1 lần/lượt ×0.7 +175
- **TB7** 1600/1400 · đỡ đòn/hiệu ứng thay quái Thỏ khác ×1.5 +450; 2 Like +150
- **TB8** 1500/1200 · đồng xu: bốc 1 + 1 Like / bỏ 1 lá ×1.5 +131; tag chéo +100
- **TB9** 1800/800 · đốt 700 ×0.6 (phá quái trong chiến đấu, 300 + 100/Like) +252; tag chéo +100
- **TB10** 2400/2000 · lấy 1 lá từ mộ/Extra +350; +300 ATK lâu dài ×1.5 +315
- **TB11** 2800/2400 · đổi tộc/thuộc tính 1 quái đối thủ + nó không đánh được quái Thỏ Bảy Màu tới hết lượt kế ×1.5 +600
- **TB12** 1 Like ×4 +300; bỏ 3 Like: bốc 1 ×2 +350; 10 Like: gọi Nghi lễ bỏ qua điều kiện ×0.3 +180
- **TB13** Nghi lễ +400; 2 Like thay 1 sao (tối đa nửa) +200
- **TB14** phá 1 lá ×0.5 (đối thủ tự chọn quái để so) +275; 2 Like ×0.5 +75
- **TB15** 1500/1500 · đổi ATK/DEF 1 quái 1 lượt ×1.5 +450; tự gọi Token Củ Cải +150; +500 ATK lâu dài ×0.7 +245
- **TB16** 800/600 · +800 ATK lâu dài ×0.6 (+400/Standby, ~2 lượt sống) +336; từ 3000 ATK: miễn hiệu ứng đối thủ ×0.1 +60
- **TB17** 1000/1000 · 1 Like ×1 +75; tag chéo +100
- **TB18** 1400/1800 · đổi ATK/DEF chính nó ×1 +200; đốt 200 ×3 (khi ATK > DEF, mỗi lần đối thủ kích hoạt) +360
- **TB19** 600/400 · 1 quái của bạn mất hiệu ứng 1 lượt ×1.5 -150; bốc 1 ×1.5 +600
- **TB20** đổi tên/thuộc tính/tộc 2 quái 1 lượt +300
- **TB21** biến 1 quái thành quái Thường lâu dài (cộng dồn mỗi lượt) ×3 +1500; 1 Like ×3 +225
- **TB22** Dung hợp +400; 2 Like ×0.6 +90
- **TB-E1** 2300/2000 · kích hoạt 1 Bẫy cau-che từ tay ×1.5 +450; lấy 1 lá từ mộ/Extra ×0.8 +280
- **TB-E2** 2100/1900 · không chết do chiến đấu khi có Củ Cải ×0.6 +240; đổi ATK/DEF 1 quái đối thủ ×1.5 +450
- **TB-E3** 1800/2200 · +400/Standby Đậu Đỏ đã qua (~2, tối đa +2000) +560
- **TB-E4** 2400/LINK · quái được chỉ tới +300/fanpage (~3) +720; bỏ 2 Like: tìm 1 Bẫy cau-che ×1.5 +450
- **TB-E5** 1900/1500 · tách: 2 Like + bốc 1 nếu là quái meo ×1.5 +465; tag chéo +100

</details>

## Mở rộng 22 — Hệ Pokémon

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| PK1 | Pikachu Không Chịu Vào Bóng | Q L4 | 2500 | 2325 | -7% | — | 2325 | -7% | ổn |
| PK2 | Who's That Pokémon? | Phép normal | 500 | 600 | +20% | +20%: lá bốc bài có thêm may rủi; chấp nhận. | 600 | +20% | mạnh |
| PK3 | Ash Mãi Mãi 10 Tuổi | Q L4 | 2500 | 2975 | +19% | Thân 4 sao tìm bài **mỗi lượt** (+19%). Chỉ tìm khi được triệu hồi (1 lần/lượt theo tên). | 2750 | +10% | ổn |
| PK4 | Magikarp Dùng Splash! | Q L1 | 700 | 300 | -57% | Cố ý vô dụng (−57%); giá trị nằm ở Gyarados. | 300 | -57% | RẤT YẾU |
| PK5 | Gyarados Nổi Giận | Nghi lễ L7 (tế Magikarp) | 3060 | 4800 | +57% | "Tế đúng con bất kể sao" nên Magikarp 1 sao → quái 7 sao 2800 kèm phá cả hàng Phép/Bẫy, chỉ từ 3 lá (+57% so với ngân sách tính theo vật tế 4 sao). 2800/2000 → 2200/1800; chỉ phá **1** Phép/Bẫy. Vẫn +18%: lá trụ, cần đúng Magikarp. | 3650 | +19% | mạnh |
| PK6 | It's Super Effective! | Phép quickplay | 450 | 420 | -7% | — | 420 | -7% | ổn |
| PK7 | It's Not Very Effective… | Bẫy normal | 550 | 300 | -45% | Lá tech (−45%); giữ. | 300 | -45% | RẤT YẾU |
| PK8 | Snorlax Chặn Đường | Q L6 | 3400 | 3400 | 0% | — | 3400 | 0% | ổn |
| PK9 | Gotta Catch 'Em All | Phép continuous | 650 | 465 | -28% | Hơi yếu (−28%); phụ thuộc Poké Ball, giữ. | 465 | -28% | yếu |
| PK10 | Sudowoodo Giả Làm Cây | Q L4 | 2500 | 2700 | +8% | — | 2700 | +8% | ổn |
| PK11 | Poké Ball | Phép normal | 500 | 520 | +4% | **Lỗi combo:** "ATK hiện tại thấp hơn ATK gốc" bị thoả bởi mọi lá giảm ATK lâu dài trong kho (ゴゴゴゴ −100/ゴ, Đầm Lầy −400, Melt −500…) → bắt được cả boss đối thủ từ 1 lá. Đổi điều kiện thành "ATK hiện tại **từ một nửa ATK gốc trở xuống**, hoặc từ 1000 trở xuống". Giữ vế "thoát bóng" (đối thủ bỏ 1 lá) — đó là lý do không cần cấm làm nguyên liệu như Trà xanh/ACN4 (quái bị bắt vĩnh viễn thì tế hay giữ đều như nhau). Sau sửa −35% trên giấy; chấp nhận để đổi lấy hết combo bắt boss. | 325 | -35% | RẤT YẾU |
| PK12 | Bóng Rung Ba Lần Rồi Vỡ | Bẫy counter | 500 | 245 | -51% | Lá tech (−51%) chống cướp quái (Trà xanh, Hợp Đồng Hôn Nhân, ACN4, Poké Ball); giữ. | 245 | -51% | RẤT YẾU |
| PK13 | Tiến Hoá | Phép ritual | 700 | 925 | +32% | Gọi quái Nghi lễ thẳng từ bộ + tế bất kể sao (+32%). Bỏ "hoặc bộ": chỉ gọi từ tay. | 700 | 0% | ổn |
| PK14 | Bấm B Huỷ Tiến Hoá | Bẫy counter | 500 | 800 | +60% | Vô hiệu triệu hồi + phá, không chi phí (+60%); mọi bẫy cùng loại trong kho đều có giá (CKG12 tháo nguyên liệu, Ý kiến hay đấy trả 1000 LP). Thêm chi phí: trả 1000 LP. | 550 | +10% | ổn |
| PK15 | Kẹo Hiếm | Phép quickplay | 450 | 450 | 0% | — | 450 | 0% | ổn |
| PK16 | Charizard Không Thèm Nghe Lời | Nghi lễ L8 (tế 1 quái Lửa) | 3060 | 4050 | +32% | Quái 8 sao từ 1 quái Lửa bất kỳ (+32%). 2900/2300 → 2600/2000. Vẫn +18%; đồng xu tự phạt bù lại. | 3600 | +18% | mạnh |
| PK17 | Biệt Đội Rùa Kính Râm | Q L3 | 1900 | 2265 | +19% | 1300/1100 → 1100/1000 (+19%). | 2015 | +6% | ổn |
| PK18 | Ditto Biến Hình | Q L2 | 1300 | 1200 | -8% | Mạnh theo thứ đối thủ có; −8% trên giấy. Khi chép "Eevee" thì làm nguyên liệu PK-E2 được (không cần luật riêng). | 1200 | -8% | ổn |
| PK19 | Slowpoke Phản Ứng Chậm | Q L3 | 1900 | 2110 | +11% | — | 2110 | +11% | ổn |
| PK20 | Metapod Dùng Harden | Q L2 | 1300 | 1150 | -12% | — | 1150 | -12% | ổn |
| PK21 | Giáo Sư Oak: Cháu Là Trai Hay Gái? | Phép normal | 500 | 450 | -10% | — | 450 | -10% | ổn |
| PK-E1 | Pikachu Gigantamax | Xyz R4 | 4250 | 4425 | +4% | — | 4425 | +4% | ổn |
| PK-E2 | Hệ Eevee | Fusion L6 tiếp xúc | 3714 | 3800 | +2% | **Quyết định "Eevee":** thêm 1 lá Main **PK22 "Eevee"** (Q L3 1000/1000, Gió): "Khi được triệu hồi thường: thêm 1 'Tiến Hoá' hoặc 'Kẹo Hiếm' từ bộ lên tay." (chấm riêng bên dưới, +3%). Và vì Hệ Pokémon không có phép Dung hợp ("Tiến Hoá" là Nghi lễ; "Điệu Nhảy Hợp Thể" cần 2 nguyên liệu cùng sao), cho PK-E2 **Dung hợp tiếp xúc**: gửi "Eevee" + 1 quái từ sân xuống mộ (như Lật Kèo Vương, VC-E3). Bỏ luật tạm "coi Ditto như Eevee" — Ditto chép tên Eevee trên sân thì tự tính là Eevee. | 3800 | +2% | ổn |
| PK22 | Eevee (đề xuất mới) | Q L3 | 1900 | 1950 | +3% | Lá đề xuất cho PK-E2; chưa có trong expansion-22. | 1950 | +3% | ổn |
| PK-E3 | Mewtwo | Link-3 | 3300 | 3475 | +5% | — | 3475 | +5% | ổn |
| PK-E4 | Dragonite Đưa Thư | Link-2 | 2200 | 2040 | -7% | — | 2040 | -7% | ổn |

<details><summary>Chi tiết giá Mở rộng 22 — Hệ Pokémon</summary>

- **PK1** 1600/1000 · miễn bị chiếm quyền +150; +500 ATK tới hết lượt ×0.5 +75
- **PK2** bốc 1 +400; bốc 1 ×0.5 (đối thủ đoán sai) +200
- **PK3** 1500/1500 · tìm 1 lá từ bộ ×1.5 (1 lần/lượt, mọi lượt) +675; miễn đổi sao +50
- **PK4** vật tế tiến hoá cho Gyarados +300
- **PK5** 2800/2000 · phá mọi Phép/Bẫy đối thủ (~2) +1000
- **PK6** nhân đôi ATK khi đang khắc ×0.6 +420
- **PK7** giảm nửa / về 0 sát thương 1 đòn +300
- **PK8** 1000/3000 · tự triệu hồi đặc biệt (khả năng 0.6) +300; khiêu khích (taunt) +300; đối thủ không đánh trực tiếp khi lá này thủ +300
- **PK9** bốc 1 ×0.9 (mỗi lần bắt bằng Poké Ball) +360; +300 ATK lâu dài ×0.5 +105
- **PK10** 1400/1600 · úp: miễn phá bởi hiệu ứng +200; bị đánh lúc úp: lật + chặn đòn +300
- **PK11** đối thủ chọn: bỏ 1 lá hoặc mất quái vĩnh viễn ×0.8 (điều kiện "ATK thấp hơn gốc" gần như luôn có) +520
- **PK12** vô hiệu + phá lá cướp quái ×0.35 +245
- **PK13** Nghi lễ +400; lấy quái Nghi lễ thẳng từ bộ ×0.5 +225; tế bất kể sao +300
- **PK14** vô hiệu triệu hồi +700; chỉ Extra/Nghi lễ (đáng giá hơn) +100
- **PK15** +1 sao +500 ATK hoặc tìm "Tiến Hoá" +450
- **PK16** 2900/2300 · ½ tự bỏ đòn tấn công -300; miễn hiệu ứng đối thủ trong Battle Phase +300
- **PK17** 1300/1100 · +300/quái Nước hoặc Hội AE khác (~1.5) +315; tag chéo +100
- **PK18** mỗi lượt chép tên/chỉ số/hiệu ứng 1 quái tới End Phase +1200
- **PK19** 900/1500 · đốt 1000 ×0.6 (nửa ATK quái tấn công, lượt sau) +360; tag chéo +100
- **PK20** +500 DEF mỗi lượt +150
- **PK21** tìm 1 lá từ bộ +450
- **PK-E1** 3000/2000 · phá 1 lá ×1.5 (quái yếu hơn) +825; tự về Extra sau 3 lượt -400
- **PK-E2** 2400/2000 · 1 hiệu ứng theo thuộc tính nguyên liệu (~) +400
- **PK22** 1000/1000 · tìm 1 lá từ bộ +450
- **PK-E3** 2800/LINK · miễn bị chiếm quyền +150; vô hiệu hiệu ứng 1 quái tới hết lượt ×1.5 +525
- **PK-E4** 1800/LINK · bốc 1 ×0.6 (chỉ bạn bốc khi có quái đã bắt; không thì cả hai) +240

</details>

## Mở rộng 09 — Vocaloid (đợt 2: VC24–VC32)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| VC24 | Melt | Phép continuous | 650 | 675 | +4% | Lưu ý: −500 ATK cho quái tấn công thoả điều kiện "ATK thấp hơn gốc" của Poké Ball (PK11) — đã xử lý ở PK11. | 675 | +4% | ổn |
| VC25 | Love is War | Phép quickplay | 450 | 150 | -67% | Rất yếu (−67%): 4 Nhịp chỉ đổi được +1200 ATK một lượt. +300 → +500 ATK mỗi Nhịp. Vẫn −22%: lá đổi tài nguyên. | 350 | -22% | yếu |
| VC26 | Matryoshka | Phép normal | 500 | 340 | -32% | Hơi yếu (−32%), là lá lọc bài + nuôi mộ; giữ. | 340 | -32% | RẤT YẾU |
| VC27 | Meltdown | Bẫy normal | 550 | 490 | -11% | — | 490 | -11% | ổn |
| VC28 | Ghost Rule | Bẫy normal | 550 | 510 | -7% | — | 510 | -7% | ổn |
| VC29 | PoPiPo | Phép normal | 500 | 270 | -46% | Rất yếu (−46%). Hồi 500 mỗi Phép bài hát; bốc thêm khi có từ **2** bài. | 490 | -2% | ổn |
| VC30 | Miku Trong Fortnite | Q L4 | 2500 | 2575 | +3% | — | 2575 | +3% | ổn |
| VC31 | Just Be Friends | Phép quickplay | 450 | 600 | +33% | Cắt 1 trận chiến + bốc 1 (+33%). Chỉ bốc nếu quái đối thủ được chọn có ATK cao hơn quái của bạn. | 400 | -11% | ổn |
| VC32 | Servant of Evil | Bẫy normal | 550 | 200 | -64% | Rất yếu (−64%): đổi 1 lá lấy 1 lá. Thêm "sau đó bốc 1 lá". **Lưu ý luật:** Len ngửa trên sân là quái Pendulum, rời sân thì về Extra Deck ngửa, không vào mộ — ghi "gửi xuống mộ (hoặc Extra Deck ngửa nếu là Pendulum)". | 600 | +9% | ổn |

<details><summary>Chi tiết giá Mở rộng 09 — Vocaloid (đợt 2: VC24–VC32)</summary>

- **VC24** 1 Nhịp ×3 +450; +500 ATK tới hết lượt ×1.5 (quái đánh vào lá Miku) +225
- **VC25** đổi ≤4 Nhịp lấy +300 ATK/Nhịp (đổi lỗ so với 4 Nhịp = gọi 1 quái) +150
- **VC26** bỏ 1 lá (chi phí) -300; quái Vocaloid vào mộ (nhiên liệu cho Luka) +100; tìm 1 lá từ bộ +450; tìm 1 lá từ bộ ×0.2 (lặp với GUMI) +90
- **VC27** gửi Rin: phá tối đa 2 quái đối thủ ×0.7 (cần Rin trên sân) +490
- **VC28** vô hiệu hiệu ứng quái ×0.6 +360; 2 Nhịp ×0.5 +150
- **VC29** hồi 600 LP +150; bốc 1 ×0.3 (cần ≥3 Phép bài hát) +120
- **VC30** 1500/1200 · Pendulum: bị phá thì về Extra Deck +200; hồi 200 LP ×1.5 +75; 1 Nhịp +150; là lá Miku +50
- **VC31** 2 quái không đánh nhau 2 lượt +200; bốc 1 +400
- **VC32** Len chết thay Rin +100; Len rời sân +100

</details>

## Mở rộng 10 — Chiikawa (đợt 2: CW21–CW26)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| CW21 | Hang Nhà Hachiware | Phép continuous | 650 | 425 | -35% | Yếu (−35%). Hồi 300 → 500 LP. | 575 | -12% | ổn |
| CW22 | Pyaa! | Phép quickplay | 450 | 210 | -53% | Rất yếu (−53%). Bỏ điều kiện "điều khiển Usagi"; giữ hiệu ứng xúc xắc. Vẫn −22%. | 350 | -22% | yếu |
| CW23 | Furuhonya | Q L4 | 2500 | 2575 | +3% | Bốc 1 mỗi lượt (+1 lá/lượt) — theo dõi với bộ Phong Ấn. | 2575 | +3% | ổn |
| CW24 | Tiệm Bánh Chiikawa | Phép normal | 500 | 600 | +20% | +20%: lá tìm bài nối hệ; chấp nhận. | 600 | +20% | mạnh |
| CW25 | Tiệc Ngủ Pyjama | Phép normal | 500 | 710 | +42% | 1 lá hồi sinh 2–3 thân quái = 2–3 nguyên liệu Link (+60%). Tối đa **2** quái; lượt này chỉ được triệu hồi đặc biệt từ Extra Deck quái Link Chiikawa. | 520 | +4% | ổn |
| CW26 | Kurimanju Và Cốc Bia | Phép quickplay | 450 | 225 | -50% | Lá cặp (−50%); giữ. | 225 | -50% | RẤT YẾU |

<details><summary>Chi tiết giá Mở rộng 10 — Chiikawa (đợt 2: CW21–CW26)</summary>

- **CW21** quái Chiikawa thủ +500 DEF +200; hồi 300 LP ×3 +225
- **CW22** xúc xắc: chẵn phá 1 Phép/Bẫy, lẻ đổi thế 1 quái ×0.6 (cần Usagi) +210
- **CW23** 1300/1500 · xáo 1 lá mộ vào bộ, bốc 1 ×1.5 +525
- **CW24** tìm 1 lá từ bộ +450; hồi 500 LP ×0.4 +50; tag chéo +100
- **CW25** hồi sinh 1 ×1.8 (~2 quái ≤2 sao khác tên) +810; không tấn công -100
- **CW26** hồi 1000 + bốc 1 nếu LP cao hơn ×0.5 (cần Kurimanju) +225

</details>

## Mở rộng 19 — HoYoverse (đợt 2: HY23–HY29)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| HY23 | Cảnh Nguyên Ngủ Gật | Q L6 | 3400 | 3930 | +16% | +300/Sức Bền tới +1800 (+16%). +200 mỗi Sức Bền, tối đa +1200. | 3720 | +9% | ổn |
| HY24 | Blade | Q L5 | 3000 | 2895 | -4% | — | 2895 | -4% | ổn |
| HY25 | Topaz Và Numby | Q L4 | 2500 | 2500 | 0% | — | 2500 | 0% | ổn |
| HY26 | Ruan Mei | Q L4 | 2500 | 2210 | -12% | — | 2210 | -12% | ổn |
| HY27 | Argenti Tặng Hoa Hồng | Q L4 | 2500 | 2475 | -1% | — | 2475 | -1% | ổn |
| HY28 | Robin Hát | Q L4 | 2500 | 2370 | -5% | — | 2370 | -5% | ổn |
| HY29 | Dr. Ratio: Đồ Ngốc | Phép quickplay | 450 | 345 | -23% | Hơi yếu (−23%); lá nối hệ, giữ. | 345 | -23% | yếu |

<details><summary>Chi tiết giá Mở rộng 19 — HoYoverse (đợt 2: HY23–HY29)</summary>

- **HY23** 2400/2000 · +300/Sức Bền (~3) +630; không đánh lượt ra sân -100
- **HY24** 2200/1000 · trả 1000: +1000 ATK 1 lượt ×1.5 +75; không chết do chiến đấu khi LP ≤2000 ×0.3 +120
- **HY25** 1500/1200 · Token Numby (Tuner 1 sao 500/500) +400
- **HY26** 1200/1600 · +500 ATK lâu dài ×0.6 (Synchro HoYo) +210
- **HY27** 1700/1000 · bốc 1 +400; đối thủ hồi 500 -125
- **HY28** 1400/1400 · bỏ 1 Sức Bền: cả hệ +400 ATK 1 lượt ×1.5 +270
- **HY29** đổi thế 1 quái +200; −500 DEF +50; 1 Tín chỉ ×0.3 +45; tag chéo +50

</details>

## Mở rộng CE1 — lá vá cho các hệ

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| CE1-BR1 | Bobrito Bandito | Q L4 | 2500 | 2400 | -4% | — | 2400 | -4% | ổn |
| CE1-BR2 | Orangutini Ananassini | Q L5 | 3000 | 3200 | +7% | — | 3200 | +7% | ổn |
| CE1-BR3 | Tric Trac Baraboom | Q L3 | 1900 | 1766 | -7% | — | 1766 | -7% | ổn |
| CE1-BR4 | Udin Din Din Din Dun | Q L2 | 1300 | 1550 | +19% | Tuner 2 sao tìm Phép (+19%), cùng khuôn F1-1 đã hạ. 700/700 → 500/500. | 1250 | -4% | ổn |
| CE1-BR5 | Khoá Căn Cứ | Phép continuous | 650 | 550 | -15% | Đổi theo dedup (95a8bf8) để khỏi trùng MC20. −15%, đúng ngưỡng; giữ. | 550 | -15% | ổn |
| CE1-BR6 | Brainrot Tiến Hoá | Phép continuous | 650 | 300 | -54% | Vá quá hẹp (−54%): chỉ 3 Fusion ≥8 sao hưởng. Áp cho **mọi** quái Fusion Brainrot. Vẫn −23%; Hệ Brainrot trung bình chỉ nhích ~+1%, không bị đẩy lên quá mạnh. | 500 | -23% | yếu |
| CE1-MM1 | Chipi Chipi Chapa Chapa | Q L2 | 1300 | 1350 | +4% | — | 1350 | +4% | ổn |
| CE1-MM2 | Happy Happy Happy | Q L3 | 1900 | 1750 | -8% | — | 1750 | -8% | ổn |
| CE1-MM3 | Mèo Lườm | Bẫy normal | 550 | 700 | +27% | Né + đốt 500 (+27%). Đốt 500 → 300. | 580 | +5% | ổn |
| CE1-MM4 | Mèo Ổ Bánh Mì | Q L4 | 2500 | 2550 | +2% | — | 2550 | +2% | ổn |
| CE1-MM5 | Mèo Đen Đi Ngang Đường | Bẫy normal | 550 | 325 | -41% | Yếu (−41%): mặt sấp mất trắng. Luôn huỷ đòn tấn công; đồng xu chỉ quyết vế −500 ATK vĩnh viễn. | 475 | -14% | ổn |
| CE1-MM-E1 | Mèo Chonky Ngồi Lên Ghế Sếp | Synchro L7 (3 ng.liệu) | 3825 | 4622 | +21% | Synchro 7 sao gần như không chết (+21%). 2600/2400 → 2400/2000. Hệ Mèo trung bình +9% → ~+9% (lá này sau sửa +10%); không đẩy hệ lên. | 4222 | +10% | ổn |
| CE1-SV1 | Thi Xong Quên Sạch | Phép quickplay | 450 | 315 | -30% | Đã áp (277c326): bỏ chi phí Tín chỉ. Lá tech chống mộ (−30%); giữ. | 315 | -30% | yếu |
| CE1-SV2 | Điểm F Đỏ Chót | Bẫy normal | 550 | 600 | +9% | — | 600 | +9% | ổn |
| CE1-SV3 | Đi Học Muộn Bị Ghi Tên | Q L3 | 1900 | 2200 | +16% | Tự ra sân ở lượt đối thủ + Tín chỉ (+16%). DEF 1500 → 1200. | 2050 | +8% | ổn |
| CE1-SV4 | Cô Ơi Cho Em Chép Kịp | Phép quickplay | 450 | 200 | -56% | Lá combo hẹp (−56%): tốn 2 lá cho 1 hiệu ứng. Cân nhắc gộp vào CE1-SV1 hoặc bỏ; giữ. | 200 | -56% | RẤT YẾU |
| CE1-SV-E1 | Đồ Án Nhóm Một Người Gánh | Xyz R3 | 3230 | 3850 | +19% | Gọi được (Sinh Viên có nhiều quái 3 sao). +1500 ATK khi còn 1 nguyên liệu là quá dễ đạt (+19%) → +1000. | 3675 | +14% | ổn |
| CE1-SV-E2 | Lớp Trưởng | Link-2 | 2200 | 2080 | -5% | Gọi được (2 quái Sinh Viên). Hệ Sinh Viên trung bình 0% → ~+1%. | 2080 | -5% | ổn |
| CE1-TT1 | Thư Ký Mới Vào Làm | Q L3 | 1900 | 1960 | +3% | Mở "Truy Thê Hoả Táng Tràng" (Synchro 9): Tuner 3 sao + "Nữ Nhân…" 6 sao, hoặc + Tổng Tài 5 sao + 1 sao. +3%, ổn. | 1960 | +3% | ổn |
| CE1-TT2 | Người Phụ Nữ Của Tôi, Ai Dám Động? | Bẫy normal | 550 | 540 | -2% | — | 540 | -2% | ổn |
| CE1-TT3 | Cô Đã Thành Công Chọc Giận Tôi | Q L5 | 3000 | 3025 | +1% | — | 3025 | +1% | ổn |
| CE1-TT4 | Mang Thai Bỏ Trốn | Phép quickplay | 450 | 780 | +73% | Né hiệu ứng rồi gọi lại quái 5–8 sao miễn tế kèm +1000 (+73%). Bỏ +1000 ATK; gọi lại ở thế thủ. | 500 | +11% | ổn |
| CE1-TT5 | Hôn Trán | Phép equip | 500 | 710 | +42% | +42%. +500 → +300 ATK. | 570 | +14% | ổn |
| CE1-TT6 | Bồi Thường Gấp Mười | Bẫy continuous | 650 | 612 | -6% | Phiên dedup đổi (954f0c5). −6%, ổn. Không còn thay Ký Séc TT-15 — xem đề xuất ở TT-15. | 612 | -6% | ổn |
| CE1-MX1 | Tộc Trưởng Đội Mũ Bảo Hiểm Hồng | Q L3 | 1900 | 2180 | +15% | +15%: đúng ngưỡng (tường + Donate); giữ. | 2180 | +15% | ổn |
| CE1-MX2 | Tộc Trưởng Nhảy Dù | Phép quickplay | 450 | 440 | -2% | — | 440 | -2% | ổn |
| CE1-MX3 | Tộc Trưởng Kéo Violin | Phép continuous | 650 | 495 | -24% | Hơi yếu (−24%); mảnh của máy hồi máu Mixi, giữ. | 495 | -24% | yếu |
| CE1-MX4 | Tộc Trưởng Cosplay Đô Đốc | Q L6 | 3400 | 3750 | +10% | — | 3750 | +10% | ổn |
| CE1-MX5 | Tộc Trưởng Tự Ti Với Hình Ảnh | Q L2 | 1300 | 1220 | -6% | — | 1220 | -6% | ổn |
| CE1-MX-E1 | Buổi Live 24 Giờ | Link-3 | 3300 | 2850 | -14% | Hệ Mixi trung bình −6% → ~−6%; ổn. | 2850 | -14% | ổn |
| CE1-CKG1 | Jett Trần Dance | Q L4 | 2500 | 2700 | +8% | — | 2700 | +8% | ổn |
| CE1-CKG2 | Hẳn Là Tin | Bẫy normal | 550 | 210 | -62% | Phiên dedup đổi (954f0c5): hết trùng HY12. Yếu (−62%), là bẫy nạp nguyên liệu; giữ. | 210 | -62% | RẤT YẾU |
| CE1-CKG3 | Bạn Đã Đoán Đúng | Phép quickplay | 450 | 420 | -7% | −7%. Cùng khuôn "Chân Lý Chỉ Có Một" (CP22); dedup xét. | 420 | -7% | ổn |
| CE1-CKG4 | Gánh Team Valorant | Q L4 | 2500 | 2650 | +6% | +6%. Vá đúng chỗ: CKG17 (−30%), CKG18 (−27%) có thể dùng như hand trap khi lá này trên sân → ước còn ~−20%. Hệ CKG không bị đẩy lên. | 2650 | +6% | ổn |
| CE1-CKG5 | Chuồng Gà | Phép continuous | 650 | 680 | +5% | — | 680 | +5% | ổn |
| CE1-CKG-E1 | Gà Chiên Vàng | Xyz R4 | 4250 | 4860 | +14% | Đã áp (277c326): đổi sang Xyz hạng 4 (2+ quái 4 sao, có CKG và Mixi) nên gọi được. +14%, ổn. | 4860 | +14% | ổn |
| CE1-NG1 | Thắng Ngọt Meme P.3 | Q L2 | 1300 | 1700 | +31% | +31%: quái 2 sao gọi Kẹo Con từ bộ (= 2 thân + 2 Token). 800/600 → 600/400. | 1400 | +8% | ổn |
| CE1-NG2 | Thắng Ngọt Tóc Vàng | Q L4 | 2500 | 2500 | 0% | — | 2500 | 0% | ổn |
| CE1-NG3 | Thắng Ngọt Lè Lưỡi | Phép quickplay | 450 | 300 | -33% | −33%; giữ. | 300 | -33% | RẤT YẾU |
| CE1-NG4 | Mấy Khi | Phép normal | 500 | 350 | -30% | −30%; cùng khuôn NG15 (lấy Album thay quái). | 350 | -30% | yếu |
| CE1-NG5 | Đốt | Bẫy normal | 550 | 300 | -45% | Lá tech (−45%); giữ. | 300 | -45% | RẤT YẾU |
| CE1-NG-E1 | Tìm Người Nhà | Fusion L6 | 3315 | 3650 | +10% | — | 3650 | +10% | ổn |
| CE1-F1-1 | Get In There, Lewis! | Phép quickplay | 450 | 300 | -33% | Hơi yếu (−33%). Ghép DRS + "Xe Đua Công Thức 1" là 4 đòn; nhưng chỉ sau khi phá được quái → giữ, theo dõi. | 300 | -33% | RẤT YẾU |
| CE1-F1-2 | Valtteri, It's James | Phép normal | 500 | 500 | 0% | — | 500 | 0% | ổn |
| CE1-F1-3 | Honey Badger | Q L4 | 2500 | 2500 | 0% | 0%. Cùng khuôn "Thì Ra Mày Chọn Cái Chết" (PN12); dedup xét. | 2500 | 0% | ổn |
| CE1-F1-4 | Rain Master | Phép field | 650 | 265 | -59% | Rất yếu (−59%): vế lốp hẹp. Thêm: ở Standby của bạn, nếu bạn không có lá "Lốp…" trên sân, thêm 1 "Lốp…" từ mộ lên tay. | 528 | -19% | yếu |
| CE1-F1-5 | Pit Stop 1.8 Giây | Phép quickplay | 450 | 380 | -16% | Đã áp (277c326): +600 ATK. | 380 | -16% | yếu |
| CE1-F1-E1 | Đội Đua Hai Tay Đua | Link-2 | 2200 | 1845 | -16% | Hơi yếu (−16%). ATK 1600 → 1700. | 1945 | -12% | ổn |
| CE1-VT1 | Pekodam | Phép continuous | 650 | 800 | +23% | Mọi token bị phá trên sân (cả Token Kẹo, Gà, Thằng bạn, Con Sen) đều cho Stream, tới 3 lần/lượt (+23%). Tối đa **1** lần mỗi lượt. | 600 | -8% | ổn |
| CE1-VT2 | Peanuts Peanuts | Bẫy counter | 500 | 400 | -20% | Lá khắc đốt máu (−20%); cùng vai "Cú Tát Của Người Dơi" (CP36). Giữ. | 400 | -20% | yếu |
| CE1-VT3 | Mogu Mogu | Q L3 | 1900 | 1875 | -1% | — | 1875 | -1% | ổn |
| CE1-VT4 | WAH! | Q L4 | 2500 | 2680 | +7% | — | 2680 | +7% | ổn |
| CE1-VT5 | Kikkeriki | Q L4 | 2500 | 2600 | +4% | — | 2600 | +4% | ổn |
| CE1-VT-E1 | Evil Neuro | Link-2 | 2200 | 1950 | -11% | −11%. Cần "Neuro-sama" (VT18) làm nguyên liệu, có trong kho. Lưu ý: mang tag Brainrot nên "Thuật Toán Đề Xuất" áp được — nhưng lá không tung xu, vô hại. | 1950 | -11% | ổn |

<details><summary>Chi tiết giá Mở rộng CE1 — lá vá cho các hệ</summary>

- **CE1-BR1** 1600/1000 · 1 quái Brainrot trong mộ tính là nguyên liệu tiếp xúc trên sân +300
- **CE1-BR2** 1900/1700 · tự triệu hồi đặc biệt (khả năng 0.5) +250; đồng xu: bốc 1 / không +200
- **CE1-BR3** 1100/900 · đốt 450 ×0.8 (300 × ~1.5 nguyên liệu khác) +216
- **CE1-BR4** 700/700 · tìm 1 lá từ bộ +450; 2 tag con +50
- **CE1-BR5** quái Brainrot miễn bị chiếm/trả về tay +250; Dung hợp tiếp xúc dùng thêm nguyên liệu từ vùng loại bỏ ×1.5 +300
- **CE1-BR6** +500 ATK cho cả hệ ×0.5 (chỉ Fusion ≥8 sao: Hợp Thể, Hội Đồng, Anh Em Ném Bom) +200; không bị trả về Extra Deck +100
- **CE1-MM1** 700/600 · đổi thế + kích lại hiệu ứng triệu hồi của 1 Mèo +350
- **CE1-MM2** 1100/1000 · hồi 600 LP +150
- **CE1-MM3** né hiệu ứng chọn mục tiêu (loại bỏ tạm) +400; đốt 500 +300
- **CE1-MM4** 1000/2000 · thế thủ không chết do chiến đấu +400; 1 counter Mạng khi quay lại ×0.5 +150
- **CE1-MM5** huỷ đòn + −500 ATK vĩnh viễn ×0.5 (đồng xu ngửa) +325
- **CE1-MM-E1** 2600/2400 · loại bỏ tạm thay cho bị phá ×1.5 +750; +300 ATK cho cả hệ ×0.3 (quái Tổng Tài) +72
- **CE1-SV1** xáo tối đa 3 lá mộ đối thủ vào bộ họ ×0.7 +315
- **CE1-SV2** 2 Tín chỉ +300; đốt 500 +300
- **CE1-SV3** 900/1500 · tự triệu hồi đặc biệt (khả năng 1) ×0.8 (ở End Phase đối thủ) +400; 1 Tín chỉ +150
- **CE1-SV4** cho dùng Phép Nhanh Sinh Viên từ tay trong lượt đối thủ +200
- **CE1-SV-E1** 2200/1800 · tháo 1: Tín chỉ = số nguyên liệu còn lại ×1.5 +225; +1500 ATK lâu dài ×0.5 (còn đúng 1 nguyên liệu) +525
- **CE1-SV-E2** 1600/LINK · 2 Tín chỉ +300; không bị chọn làm mục tiêu ×0.6 (quái Nghi lễ Sinh Viên được chỉ tới) +180
- **CE1-TT1** 1000/1000 · tìm 1 lá từ bộ ×0.8 (khi bị tế cho Tổng Tài) +360; Tuner cho Truy Thê (3 + quái Tổng Tài 6 sao = 9) +100
- **CE1-TT2** đổi mục tiêu tấn công sang quái Tổng Tài +300; +800 ATK tới hết lượt +240
- **CE1-TT3** 2000/1500 · phá 1 lá ×0.5 (quái đã tấn công lượt trước) +275
- **CE1-TT4** né + đưa quái Tổng Tài về tay +300; gọi lại miễn tế sau 2 lượt, +1000 ×0.6 +480
- **CE1-TT5** +500 ATK lâu dài +350; vô hiệu hiệu ứng quái ×0.6 (tự hy sinh chặn 1 hiệu ứng chọn mục tiêu) +360
- **CE1-TT6** Phép/Bẫy bị đối thủ phá: hút 800 ×0.9 (1 lần/lượt, ~1.5 lần × 0.6) +612
- **CE1-MX1** 1000/1200 · thế thủ không chết do chiến đấu +400; 1 Donate ×1.2 (mỗi lần bị tấn công) +180
- **CE1-MX2** -1 Donate -150; gọi thêm 1 quái từ tay +350; đánh thẳng nửa sát thương +240
- **CE1-MX3** hồi 500 LP ×1.8 (lượt không tấn công) +225; 1 Donate ×1.8 (kích Phòng Stream) +270
- **CE1-MX4** 2200/1800 · bỏ 3 Donate thay vật tế +50; loại bỏ 1 Phép/Bẫy úp +500; tính là 4 sao cho Xyz CKG +100
- **CE1-MX5** 400/1400 · 2 Donate ×0.4 (khi bị nhắm) +120
- **CE1-MX-E1** 2400/LINK · 1 Donate ×2 +300; bỏ 2 Donate: bốc 1 ×1.5 +150
- **CE1-CKG1** 1600/1100 · 1 token +300; đánh 2 lần ×0.5 (có Xyz CKG) +250
- **CE1-CKG2** gắn 1 nguyên liệu Xyz CKG hoặc 1 Token Gà Chiên ×0.7 (đối thủ tìm bài) +210
- **CE1-CKG3** xem 1 lá úp +150; phá + hồi 500 ×0.4 (đoán đúng loại) +270
- **CE1-CKG4** 1800/900 · không bị phá bởi hiệu ứng ×0.5 (có 2 quái CKG khác) +200; cho kích hoạt CKG17/18 từ tay +200
- **CE1-CKG5** hút 200 mỗi Token Gà ×4 +680
- **CE1-CKG-E1** 2500/2000 · tháo 1: hút 800 ×2 +1360
- **CE1-NG1** 800/600 · gọi 1 quái từ bộ +600
- **CE1-NG2** 1600/1400 · 1/lượt tính là Thắng Ngọt +200
- **CE1-NG3** quái tấn công quái Ngọt −500 tới hết lượt +300
- **CE1-NG4** lấy 1 lá từ mộ/Extra +350
- **CE1-NG5** phá 1 lá +550; chi phí: gửi 1 Token xuống mộ -250
- **CE1-NG-E1** 2200/2200 · lấy 1 lá từ mộ/Extra +350
- **CE1-F1-1** đánh thêm 1 lần sau khi phá quái ×0.6 +300
- **CE1-F1-2** 1 quái F1 miễn phá bởi hiệu ứng 2 lượt +600; trần ATK theo đồng đội -100
- **CE1-F1-3** 1500/1300 · +1000 ATK lâu dài ×0.5 (chỉ khi bị tấn công) +350
- **CE1-F1-4** +200 ATK cho cả hệ +160; Lốp Cứng kiêm Lốp Mềm (+300, không mòn) ×0.5 +105
- **CE1-F1-5** xoá counter Vòng (kéo dài Lốp) +200; +600 ATK tới hết lượt +180
- **CE1-F1-E1** 1600/LINK · lấy 1 lá từ mộ/Extra ×0.7 +245
- **CE1-VT1** Stream + hồi 200 mỗi token bị phá (cả hai bên) ×4 +800
- **CE1-VT2** đổi 1 lần đốt thành hồi cho bạn ×0.5 +400
- **CE1-VT3** 1000/1100 · Pendulum: bị phá thì về Extra Deck +200; hồi 500 LP +125
- **CE1-VT4** 1400/1400 · Pendulum: bị phá thì về Extra Deck +200; 1 Stream ×1.2 +180; đổi thế 1 quái +200
- **CE1-VT5** 1600/1000 · Pendulum: bị phá thì về Extra Deck +200; 1 Stream ×2 +300
- **CE1-VT-E1** 1700/LINK · tag Brainrot +50; "Filtered." của Neuro-sama chạy 2 lần/lượt ×0.5 +200

</details>

## Mở rộng 27 — Hệ Minecraft & Roblox

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| MC1 | Tôi… Là Steve | Q L4 | 2500 | 2785 | +11% | — | 2785 | +11% | ổn |
| MC2 | Chicken Jockey! | Q L3 | 1900 | 2230 | +17% | Gọi thêm quái + khoá Bẫy trên lá 3 sao (+18%). ATK 1400 → 1200. | 2030 | +7% | ổn |
| MC3 | Đá Lửa Và Thép! | Phép quickplay | 450 | 572 | +27% | Phép Nhanh phá Phép/Bẫy úp (+27%). Đổi thành Phép Thường. | 572 | +14% | ổn |
| MC4 | Đây Là… Nether | Phép quickplay | 450 | 690 | +53% | Né + tăng ATK + Đào 2 trên 1 Phép Nhanh (+53%). Bỏ vế +500 ATK; Đào 2 → Đào 1. | 420 | -7% | ổn |
| MC5 | Xô Nước… THẢ! | Bẫy normal | 550 | 495 | -10% | — | 495 | -10% | ổn |
| MC6 | Xìiiii… | Q L3 | 1900 | 1340 | -29% | Yếu (−29%): 1200/0 rồi tự nổ là đổi 1 lấy 1. 1200/0 → 1300/600. Nhắc CP48 "Ôi Không…" (bản đã áp: phá quái tấn công, bạn nhận 1000) — điều kiện "ở trong mộ" vẫn khớp. | 1740 | -8% | ổn |
| MC7 | Đã Xoá Herobrine | Q L6 | 3400 | 3020 | -11% | Không quá mạnh (−11%): miễn hiệu ứng nhưng DEF 0 và 2400 ATK nên chết trong chiến đấu; 4 Khoáng ≈ 1,3 lá. Giữ. | 3020 | -11% | ổn |
| MC8 | Đừng Nhìn Vào Mắt Enderman | Q L5 | 3000 | 3850 | +28% | Trả về tay MỌI quái tấn công nó + trả Phép/Bẫy mỗi lượt (+28%). Hai hiệu ứng **dùng chung "1 lần/lượt"** (chọn 1). | 3100 | +3% | ổn |
| MC9 | Hừm. (Dân Làng) | Q L2 | 1300 | 1015 | -22% | Yếu (−22%). ATK 300 → 500. Lá động cơ của hệ. | 1215 | -7% | ổn |
| MC10 | Đừng Bao Giờ Đào Thẳng Xuống | Phép normal | 500 | 285 | -43% | Rất yếu (−43%). Đào 3 → Đào 4. Vẫn −19%: rủi ro dung nham là phần meme. | 405 | -19% | yếu |
| MC11 | KIM CƯƠNG!! | Phép normal | 500 | 400 | -20% | Hơi yếu (−20%); giữ. | 400 | -20% | yếu |
| MC12 | Bàn Chế Tạo | Phép field | 650 | 720 | +11% | +11%: là cách duy nhất gọi Fusion Khối (hệ không có phép Dung hợp riêng). **Lỗi luật:** Token Khối Đất chưa cấm làm nguyên liệu Link → MC12/MC14/MC18 ra 1 nguyên liệu Link miễn phí mỗi lượt. Thêm vào luật hệ: "Token Khối Đất không thể dùng làm nguyên liệu Link" (như N19, CQ1). 3 Khoáng thay tối đa 1 nguyên liệu: chặt hơn Like/Điểm (2 = 1 sao, tối đa nửa), ổn. | 720 | +11% | ổn |
| MC13 | Gà Dung Nham | Q L4 | 2500 | 2280 | -9% | — | 2280 | -9% | ổn |
| MC14 | Nhà Đất Của Noob | Phép continuous | 650 | 850 | +31% | Token mỗi lượt + khoá tấn công khi đủ 3 token (+31%): token 0/800 không tấn công được nên chỉ để chắn, cộng Golem Sắt (MC-E1) là cả sân không chết trong chiến đấu. Bỏ vế khoá tấn công. Vế khoá cùng khuôn "taunt" của Thì? (CK-01) → phiên dedup xét nếu giữ. | 600 | -8% | ổn |
| MC15 | Vật Tổ Bất Tử | Phép equip | 500 | 650 | +30% | Hồi 1000 → 500 LP (+30%). | 525 | +5% | ổn |
| MC16 | Oof | Phép continuous | 650 | 720 | +11% | +11%. Vòng MC17 [Hồi sinh] + Oof (bốc mỗi lượt) phụ thuộc đối thủ chịu phá Noob Vàng; tự phá chỉ được qua Wither/Creeper. Theo dõi, chưa cần siết. | 720 | +11% | ổn |
| MC17 | Noob Vàng | Q L1 | 700 | 700 | 0% | — | 700 | 0% | ổn |
| MC18 | Tóc Thịt Xông Khói | Q L2 | 1300 | 1400 | +8% | — | 1400 | +8% | ổn |
| MC19 | Grow a Garden | Phép continuous | 650 | 520 | -20% | Hơi yếu (−20%), chậm; giữ. | 520 | -20% | yếu |
| MC20 | Steal a Brainrot | Phép normal | 500 | 475 | -5% | −5%. **Lỗi "Trà xanh":** quái Brainrot cướp về dùng làm nguyên liệu (Dung hợp Khối, Link) = xoá vĩnh viễn → thêm "quái bị cướp không thể dùng làm nguyên liệu". | 475 | -5% | ổn |
| MC21 | Admin Abuse | Phép quickplay | 450 | 720 | +60% | Một lượt cả đội +1000 và đối thủ không Bẫy (+60%), dễ thành đòn kết liễu. +1000 → +500 ATK. | 480 | +7% | ổn |
| MC22 | Obby | Bẫy continuous | 650 | 500 | -23% | Hơi yếu (−23%); bẫy làm chậm, giữ. | 500 | -23% | yếu |
| MC-E1 | Golem Sắt | Fusion L6 | 3400 | 4000 | +18% | 3 nguyên liệu tính cả Token 1 sao mà ra 2400/2400 bảo vệ cả sân (+18%). 2400/2400 → 2200/2200. | 3700 | +9% | ổn |
| MC-E2 | Wither | Fusion L10 | 8075 | 6000 | -26% | −26% trên giấy (công thức 4 nguyên liệu), nhưng nguyên liệu thật rất rẻ: Noob Vàng tính 2, Token Khối Đất, 3 Khoáng thay 1 → ~2 lá ra quái 3200 kèm phá cả sân. Giữ hiệu ứng; thêm: **Token và "Noob Vàng" không dùng được làm nguyên liệu cho lá này, không được thay bằng Khoáng**. Đồng ý gợi ý của phiên acn "chỉ Dung hợp bằng Bàn Chế Tạo" (thực ra hệ chỉ có cách đó). | 6000 | -26% | yếu |
| MC-E3 | Người Tuyết | Fusion L3 | 1785 | 1725 | -3% | — | 1725 | -3% | ổn |
| MC-E4 | Rồng Ender | Fusion L8 | 6842 | 5250 | -23% | Yếu trên giấy (−23%) vì công thức 3 nguyên liệu đích danh; giữ. | 5250 | -23% | yếu |
| MC-E5 | Server 47 Triệu Người | Link-2 | 2200 | 2100 | -5% | — | 2100 | -5% | ổn |

<details><summary>Chi tiết giá Mở rộng 27 — Hệ Minecraft & Roblox</summary>

- **MC1** 1700/1200 · tìm 1 lá từ bộ +450; +500 ATK lâu dài ×0.1 (cần ACN7) +35
- **MC2** 1400/600 · gọi thêm 1 quái từ tay +350; khoá Bẫy khi tấn công ×0.6 +180
- **MC3** phá 1 Phép/Bẫy úp +500; đốt 300 ×0.4 +72
- **MC4** né 1 lượt (loại bỏ tạm) +300; +500 ATK khi quay lại +150; 2 Khoáng +240
- **MC5** 1 lần sát thương chiến đấu thành 0 (~1500) +375; 1 Khoáng +120
- **MC6** 1200/0 · tự nổ: phá 1 quái cột gần ×0.8 +440; mất chính nó -300
- **MC7** 2400/0 · tự gọi bằng 4 Khoáng (bỏ qua tế) +20; không bị chọn làm mục tiêu +300; không bị phá bởi hiệu ứng đối thủ +400; không đánh thẳng -100
- **MC8** 2000/1000 · trả quái tấn công về tay, không giới hạn ×1.5 +675; trả 1 lá về tay ×1.5 (Phép/Bẫy ngửa) +675
- **MC9** 300/800 · bỏ 2 Khoáng: tìm 1 lá Khối ×1.5 +315
- **MC10** 3 Khoáng +360; lật trúng Bẫy: mất 1000 LP ×0.3 -75
- **MC11** 2 Khoáng +240; bốc 1 ×0.4 (Bàn Chế Tạo ≥6 Khoáng) +160
- **MC12** Dung hợp Fusion Khối ×1.5 +600; bỏ 1 Khoáng: 1 Token Khối Đất ×1.5 +120
- **MC13** 1800/400 · đốt 300 +180; thay 1 nguyên liệu Lửa +100
- **MC14** 1 Token Khối Đất (0/800, nguyên liệu) ×3 +600; ≥3 token: đối thủ chỉ được đánh token (khoá) ×0.5 +250
- **MC15** thay 1 lần bị phá +400; hồi 1000 LP +250
- **MC16** mỗi quái chết trong chiến đấu: chủ nó mất 100 (đối xứng) +0; bốc 1 ×1.8 (quái Roblox bị phá, 1 lần/lượt) +720
- **MC17** [Hồi sinh]: quay lại ở Standby, thế thủ, ATK 0 +300; thay 2 nguyên liệu Dung hợp Khối +400
- **MC18** 600/600 · [Hồi sinh]: quay lại ở Standby, thế thủ, ATK 0 +300; 1 Token Khối Đất (0/800, nguyên liệu) +200
- **MC19** 3 Hạt Giống: hồi 1000 + bốc 1 ×0.8 (mỗi 3 lượt) +520
- **MC20** cướp quái tới hết lượt ×0.3 (đối thủ phải chơi Brainrot) +150; lấy 1 lá từ mộ/Extra ×0.5 +175; có Roblox: chọn cả hai ×0.5 +150
- **MC21** Roblox +1000 cả đội + khoá Bẫy 1 lượt ×0.8 (1 lần/trận) +720
- **MC22** mỗi đòn đánh: đối thủ trả 300 hoặc bị huỷ +500
- **MC-E1** 2400/2400 · quái khác không chết trong chiến đấu (khi ở thế công) +400
- **MC-E2** 3200/2800 · ra sân: phá mọi quái khác (đối thủ mất ~2) +1100; miễn phá bởi Phép +300
- **MC-E3** 1000/1000 · +500 ATK tới hết lượt ×1.5 +225
- **MC-E4** 3000/2500 · 3 Khoáng +360; bốc 2 ×0.8 (khi bị phá) +640
- **MC-E5** 1500/LINK · quái Roblox được chỉ tới không bị chọn tấn công +300; [Hồi sinh] về ATK gốc ×1.5 +300

</details>

## Mở rộng 28 — Hệ AI & Công Nghệ

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| AT1 | Là Một Mô Hình Ngôn Ngữ Lớn, Tôi Không Thể… | Q L4 | 2500 | 2550 | +2% | — | 2550 | +2% | ổn |
| AT2 | Bàn Tay Sáu Ngón | Q L4 | 2500 | 2500 | 0% | — | 2500 | 0% | ổn |
| AT3 | Strawberry Có Mấy Chữ R? | Q L3 | 1900 | 1200 | -37% | Giá trị **âm** (−37%): 5/6 lần đổ là cho đối thủ bốc 1. Vế "Lệch" thành: không có gì xảy ra. | 1700 | -11% | ổn |
| AT4 | Bỏ Qua Mọi Chỉ Dẫn Trước Đó | Q L4 | 2500 | 2510 | 0% | — | 2510 | 0% | ổn |
| AT5 | AI Không Thể Thay Thế Những Meme Này | Q L4 | 2500 | 2230 | -11% | — | 2230 | -11% | ổn |
| AT6 | Những Video AI Này Đang Trở Nên Mất Kiểm Soát | Q L4 | 2500 | 2375 | -5% | — | 2375 | -5% | ổn |
| AT7 | Đừng Nhờ ChatGPT Cứu Khỏi Cá Mập | Q L3 | 1900 | 2065 | +9% | — | 2065 | +9% | ổn |
| AT8 | Robot Giả Lập Vợ Là Một "Con Ếch" Phát Nổ | Q L2 | 1300 | 1050 | -19% | Hơi yếu (−19%); lá nguyên liệu, giữ. | 1050 | -19% | yếu |
| AT9 | Chiếc Xe Này Sẽ Không Bay Đi Đâu Cả | Q L4 | 2500 | 1450 | -42% | Yếu (−42%): 0 ATK và không tấn công, chỉ để tìm ACN20/ACN22. Bỏ vế "không thể tấn công", ATK 0 → 1000 (meme vẫn là "xe không bay", chỉ chạy dưới đất). | 2550 | +2% | ổn |
| AT10 | Tôi Không Phải Là Người Máy | Bẫy normal | 550 | 330 | -40% | Lá tech (−40%), may rủi; giữ. | 330 | -40% | RẤT YẾU |
| AT11 | Ghibli Hoá Mọi Thứ | Phép normal | 500 | 800 | +60% | Phép Thường = 2 nguyên liệu + xoá 2 lá mộ đối thủ (+60%). Chỉ dùng khi bạn điều khiển Mô hình (không nạp được cho Mô hình triệu hồi sau trong lượt). | 560 | +12% | ổn |
| AT12 | Vibe Coding | Phép quickplay | 450 | 217 | -52% | Yếu (−52%) vì mặt 1 mất nguyên một Mô hình. Mặt 1: tháo hết nguyên liệu của Mô hình đó (thay vì phá). Vẫn −37%, lá may rủi; giữ. | 283 | -37% | RẤT YẾU |
| AT13 | Đã Thử Tắt Đi Bật Lại Chưa? | Phép quickplay | 450 | 450 | 0% | — | 450 | 0% | ổn |
| AT14 | Màn Hình Xanh Chết Chóc | Bẫy normal | 550 | 500 | -9% | Đối xứng; mạnh nhất khi chặn combo lượt đối thủ. −9%, ổn. | 500 | -9% | ổn |
| AT15 | 404 Not Found | Bẫy counter | 500 | 500 | 0% | 0%, ổn: Bẫy Phản dùng 1 lần, khắc chế có chủ đích các hệ chơi mộ (Toang, Hồi sinh, Chằm Zn). Lật Kèo ít bị ảnh hưởng vì quái Pendulum về Extra Deck chứ không vào mộ. Không cần siết. | 500 | 0% | ổn |
| AT16 | Luật Nuôi Con Và Luật AI Đang Vượt Tầm Kiểm Soát | Phép field | 650 | 660 | +2% | +2%. Ghép "Biết Tuốt" (AT-E1) thành máy +1 lá/lượt: Phép Sân nạp nguyên liệu miễn phí, AT-E1 tháo ra bốc bài. Siết ở AT-E1. | 660 | +2% | ổn |
| AT17 | Giáo Viên Bị Chỉ Trích Vì Chấm 0 Điểm Bài Thi Dùng AI | Bẫy normal | 550 | 455 | -17% | Lá tech (−26%) chống Xyz; giữ. | 455 | -17% | yếu |
| AT18 | Người Việt Và "Tác Phẩm" Phim Bằng AI Của Anh Ấy | Phép normal | 500 | 700 | +40% | Vừa gọi Xyz vừa Cào 1 (+40%). Thêm: lượt này Mô hình đó không tấn công được. | 550 | +10% | ổn |
| AT19 | Bảo Vệ Ngày Tận Thế Ngày Càng Điên Rồ | Phép continuous | 650 | 360 | -45% | Yếu (−45%): ít khi giữ được 3 nguyên liệu. Ngưỡng 3 → 2 nguyên liệu. Vẫn −22%; giữ. | 510 | -22% | yếu |
| AT20 | Tôi Chơi Minecraft Do AI Tạo Ra | Phép normal | 500 | 590 | +18% | +18%: lá nối hệ; chấp nhận. | 590 | +18% | mạnh |
| AT21 | AI Sợ Thì Đi Về | Phép quickplay | 450 | 325 | -28% | Lá tech (−28%); giữ. | 325 | -28% | yếu |
| AT-E1 | Biết Tuốt | Xyz R4 | 4250 | 4140 | -3% | −3% trên giấy, nhưng Cào dữ liệu rẻ (AT2, AT11, AT16 miễn phí mỗi lượt) nên giữ ≥4 nguyên liệu dễ: thành bốc 2 mỗi lượt gần như miễn phí, kể cả đào bài cho bộ Phong Ấn. Vế bốc 2 phải **tháo 2** nguyên liệu. | 4020 | -5% | ổn |
| AT-E2 | Máy Vẽ Sáu Ngón | Xyz R4 | 4250 | 4125 | -3% | — | 4125 | -3% | ổn |
| AT-E3 | Ảo Giác Tự Tin | Xyz R3 | 3230 | 3200 | -1% | Chỉ đổ lại được xúc xắc; "Thuật Toán Đề Xuất" (Brainrot) chỉ áp cho lần tung 1 đồng xu nên không chọn được kết quả xúc xắc. Không có combo chọn chắc kết quả. | 3200 | -1% | ổn |
| AT-E4 | Siêu Máy Tính Card Đồ Hoạ | Xyz R6 (hoặc lên hạng từ Mô hình R4) | 4888 | 4680 | -4% | +300/nguyên liệu không trần; lên hạng từ R4 (giữ nguyên liệu) nên rẻ; ghép "Jensen Huang…" (ACN22, +1000, miễn trả 500 LP mỗi Standby) và Cào dữ liệu là 5300+ ATK. Thêm trần: **tối đa +1500**. Lưu ý câu "không cần trả LP ở Standby" là miễn chi phí của ACN22, nên ghi rõ "chi phí Standby của lá Trang bị đó". Ngân sách tính theo đường lên hạng (R4 × 1,15) vì đó là cách gọi thật. | 4680 | -4% | ổn |
| AT-E5 | Trợ Lý Ảo | Link-2 | 2200 | 1950 | -11% | — | 1950 | -11% | ổn |

<details><summary>Chi tiết giá Mở rộng 28 — Hệ AI & Công Nghệ</summary>

- **AT1** 1500/1200 · tìm 1 lá từ bộ +450
- **AT2** 1400/1400 · Cào dữ liệu 1 +400
- **AT3** 1000/1000 · xúc xắc: 1/6 bốc 2, 5/6 đối thủ bốc 1 ×1.5 -300
- **AT4** 1600/800 · Nhanh: tháo 1 nguyên liệu, vô hiệu hiệu ứng quái ×1.5 +450; có Neuro-sama: miễn chi phí ×0.2 +60
- **AT5** 1300/1300 · lấy 1 lá từ mộ/Extra ×0.8 (bị tháo khỏi Mô hình thì về tay) +280
- **AT6** 1800/600 · xúc xắc: ⅓ tự phá / ⅓ bốc 1 / ⅓ phá 1 quái đối thủ ×1.5 +275
- **AT7** 1100/1300 · bị nhắm: ½ chặn đòn / ½ bốc 1 ×0.9 +315
- **AT8** 600/600 · đốt 500 ×0.5 (chỉ khi bị tháo khỏi Mô hình; bị phá thì 2 bên cùng mất) +150
- **AT9** không tấn công -100; tìm 1 lá từ bộ +450; tag chéo +100
- **AT10** phá 1 lá ×0.6 (đối thủ đoán sai loại lá đầu bộ) +330
- **AT11** Cào dữ liệu 2 +800
- **AT12** xúc xắc: 1/6 phá Mô hình / 4/6 +1 nguyên liệu / 1/6 lên hạng +217
- **AT13** né + dùng lại hiệu ứng triệu hồi (Mô hình mất nguyên liệu) +450
- **AT14** vô hiệu mọi hiệu ứng quái 2 bên 1 lượt +500
- **AT15** vô hiệu 1 hiệu ứng bất kỳ ×0.6 (chỉ hiệu ứng chọn lá trong mộ) +450; loại bỏ lá đó +50
- **AT16** Mô hình +100/nguyên liệu (~3) +240; Cào dữ liệu 1 ×1.05 (1 lần/lượt khi lá đối thủ từ sân vào mộ) +420
- **AT17** tháo hết nguyên liệu 1 Xyz đối thủ (~2) ×0.6 +360; 1 Tín chỉ ×0.3 +45; tag chéo +50
- **AT18** Xyz Summon bằng quái trên sân (mở đường) +300; Cào dữ liệu 1 +400
- **AT19** Mô hình ≥3 nguyên liệu miễn phá bởi hiệu ứng đối thủ ×0.6 +360
- **AT20** Cào dữ liệu 1 +400; 2 Khoáng nếu có Bàn Chế Tạo ×0.3 +90; tag chéo +100
- **AT21** 1 Xyz đối thủ không tấn công 1 lượt ×0.6 +150; 2 Điểm ×0.5 +75; tag chéo +100
- **AT-E1** 2300/2000 · tháo 1: bốc 1 (≥4 nguyên liệu: bốc 2) ×1.5 +840
- **AT-E2** 2200/2200 · tháo 1: ATK = quái đối thủ + 100 (thắng 1 trận đấu) ×1.5 +825
- **AT-E3** 1800/1800 · tháo 1: đổ lại xúc xắc Ảo giác ×2 +500
- **AT-E4** 2800/2500 · +300/nguyên liệu (~3) +630
- **AT-E5** 1500/LINK · gắn 1 lá mộ mình vào Mô hình được chỉ tới ×1.5 +450

</details>

## Mở rộng 16 — Hệ ACN (đợt 2: ACN23–30)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| ACN23 | Tôi Đánh Giá Độ Ngu Ngốc Của Abcxyz Của Bạn #25 | Q L3 | 1900 | 2065 | +9% | Đã áp (9a924a6): rõ ý "đẩy lá điểm cao xuống điểm thấp để ACN9, ACN19 phá". +3%, ổn. Không chồng được với ACN25 để lách trần X vì ACN25 đã cấm kết quả 1 và 10. | 2065 | +9% | ổn |
| ACN24 | Tôi Đánh Giá Sự Điềm Tĩnh Của Bạn #12 | Bẫy normal | 550 | 650 | +18% | +18%: kiểu "Waboku"; chấp nhận. | 650 | +18% | mạnh |
| ACN25 | Tôi Đánh Giá Abcxyz Của Bạn #Hai Mươi Hai (Phím Số Của Tôi Bị Liệt) | Phép quickplay | 450 | 400 | -11% | Lách trần của ACN10 (X 1–7, đã sửa để khỏi bật ACN4/ACN19/ACN9): 9 Điểm → 1 Điểm bật ngay vế phá của ACN19/ACN9; 1 → 9 lấy gần 5 sao vật tế. Thêm: kết quả không được là 1 hoặc 10; mỗi lượt 1 lá có tên này. | 350 | -22% | yếu |
| ACN26 | Bạn Sẽ Bị Tra Tấn Bởi Đống Meme Này | Phép normal | 500 | 360 | -28% | Hơi yếu (−28%): 100/Điểm, ~6 Điểm. Không tốn Điểm nên là lá kết liễu; giữ. | 360 | -28% | yếu |
| ACN27 | Anti Fan Này Mất 3 Năm Để Hack Facebook Tôi | Q L4 | 2500 | 2370 | -5% | — | 2370 | -5% | ổn |
| ACN28 | Tôi Chơi Trốn Tìm Bằng Tranh Vẽ Với Mọi Hoạ Sĩ | Phép quickplay | 450 | 458 | +2% | — | 458 | +2% | ổn |
| ACN29 | Tôi Chữa Đề Thi Toán THPT 2026 Và Nó Thật Hoang Dã | Phép normal | 500 | 445 | -11% | — | 445 | -11% | ổn |
| ACN30 | Tại Sao Tôi Bán Kênh ACN? | Phép normal | 500 | 500 | 0% | 0%; bản dedup (1 lần/lượt) ổn, kể cả với bộ Phong Ấn (cần quái ACN). | 500 | 0% | ổn |

<details><summary>Chi tiết giá Mở rộng 16 — Hệ ACN (đợt 2: ACN23–30)</summary>

- **ACN23** 1200/1000 · hạ Điểm lá đối thủ xuống ≤3 = mở đường cho ACN9/ACN19 phá ×0.5 +275; −300 ATK nếu Điểm thấp +90
- **ACN24** 1 lượt: quái ACN không chết + không nhận sát thương chiến đấu +500; hồi 600 LP +150
- **ACN25** đổi Điểm x → 10−x trên 1 lá +400
- **ACN26** đốt 600 +360
- **ACN27** 1500/1500 · lấy lại quái bị cướp + 3 Điểm ×0.2 +120
- **ACN28** úp 1 quái ACN (né) +300; 3 Điểm ×0.7 +158
- **ACN29** 4 Điểm +300; 1 Tín chỉ ×0.3 +45; tag chéo +100
- **ACN30** bốc 2 +800; gửi 1 quái ACN xuống mộ -300

</details>

## Mở rộng 20 — Hệ Lướt Reels (đợt 2: RL23–30)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| RL23 | Tiktok Lại Chứng Nào Tật Nấy… | Phép quickplay | 450 | 350 | -22% | — | 350 | -22% | yếu |
| RL24 | Meme Mà Sẽ Khiến Bạn Trở Thành Boi Phố | Q L4 | 2500 | 2304 | -8% | — | 2304 | -8% | ổn |
| RL25 | Meme Mà Sẽ Khiến Cho Kênh Bạn Bay Màu (Đúng Theo Nghĩa Đen) | Bẫy normal | 550 | 300 | -45% | Lá tech (−45%) chống bộ gọi đông; giữ. | 300 | -45% | RẤT YẾU |
| RL26 | Video Này Rất Meme Chỉ Là Tôi Không Chứng Minh Được Điều Đó | Phép normal | 500 | 250 | -50% | Yếu (−50%) vì đối thủ chọn vế nhẹ hơn; lá tech chống bài úp (500BRO, bẫy), giữ. | 250 | -50% | RẤT YẾU |
| RL27 | Những Khoảnh Khắc Cũ Nhưng Kim Cương | Phép normal | 500 | 350 | -30% | Hơi yếu (−30%); giữ. | 350 | -30% | yếu |
| RL28 | Chúng Tôi Đơn Giản Là Phân Giải 144p | Q L1 | 700 | 500 | -29% | Tuner 1 sao (−29% vì ngân sách nhỏ); giữ. | 500 | -29% | yếu |
| RL29 | Meme Thất Nghiệp Dành Cho Những Người Thất Nghiệp | Q L2 | 1300 | 1060 | -18% | Hơi yếu (−18%). Bốc 2 khi tay trống giúp nhẹ bộ Phong Ấn; chấp nhận. | 1060 | -18% | yếu |
| RL30 | Video Hài Tới Mức Tôi Quá Sợ Để Công Khai Từ Năm Ngoái (Tôi Quên) | Bẫy normal | 550 | 880 | +60% | Bốc 2 + Lướt 2 từ 1 lá (+60%), cùng khuôn "bốc 2 có điều kiện chậm" nhưng thêm Lướt; cũng đào bài cho bộ Phong Ấn. Bốc 2 → bốc 1. | 560 | +2% | ổn |

<details><summary>Chi tiết giá Mở rộng 20 — Hệ Lướt Reels (đợt 2: RL23–30)</summary>

- **RL23** đặt 1 lá Reels từ mộ lên đỉnh bộ +150; Lướt 1 +200
- **RL24** 1700/800 · có hiệu ứng "Khi được lướt tới" +150; +300 ATK tới hết lượt ×0.6 (~1 token) +54
- **RL25** khoá nguyên liệu các quái vừa ra 2 lượt ×0.6 +300
- **RL26** đối thủ chọn: lật 1 lá úp / trả 800 LP (≈ phần nhẹ hơn) +250
- **RL27** hồi sinh 1 +450; thế thủ, hiệu ứng vô hiệu lượt này -100
- **RL28** có hiệu ứng "Khi được lướt tới" +150; Synchro từ lá này né mục tiêu lượt đó +200
- **RL29** 500/500 · bốc 2 ×0.45 (tay trống, 1 lần/lượt) +360; tay ≥5 lá: không tấn công -50
- **RL30** bốc 2 + Lướt 2 ×0.8 (phải úp 2 lượt) +880

</details>

## Mở rộng 25 — Hệ Giới Streamer Việt

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| GS1 | Vỗ Tay, Vỗ Tay, Vỗ Tay! | Q L4 | 2500 | 2335 | -7% | — | 2335 | -7% | ổn |
| GS2 | Lee Sin Solo Tryndamere | Q L4 | 2500 | 2350 | -6% | — | 2350 | -6% | ổn |
| GS3 | Susan 0175 | Q L4 | 2500 | 1363 | -45% | Rất yếu (−45%): chỉ số KDA 0/1750 cố ý, nên bù bằng hiệu ứng. Vế "không chết + bốc 1" chạy cả khi offline, nếu lá đang ở thế thủ. Vẫn −34%: lá meme chỉ số cố định; giữ. | 1655 | -34% | RẤT YẾU |
| GS4 | Tú Ơi Cứu Anh Ba | Bẫy normal | 550 | 525 | -5% | — | 525 | -5% | ổn |
| GS5 | Tôi Nói Thật Với Các Bạn | Q L4 | 2500 | 2419 | -3% | — | 2419 | -3% | ổn |
| GS6 | Chào Em, Anh Đứng Đây Từ Chiều | Phép continuous | 650 | 160 | -75% | Rất yếu (−75%). Bỏ điều kiện "đã ở trên sân từ lượt trước"; +400 → +500 cho mọi quái Streamer. Vẫn −38%: Phép Duy trì chỉ tăng ATK luôn rẻ trong bảng giá; giữ. | 400 | -38% | RẤT YẾU |
| GS7 | Pelu — Nhà Tiên Tri | Q L4 | 2500 | 2330 | -7% | — | 2330 | -7% | ổn |
| GS8 | Chỉ Cần Không Bốc Vào Damwon | Phép quickplay | 450 | 600 | +33% | Không bao giờ lỗ (+33%): sai vẫn lấy lá, đúng thì bốc 2 — "bốc 2" có điều kiện trên Phép Nhanh, lại đào bài cho bộ Phong Ấn. Đúng: bốc **1** (thay vì 2); mỗi lượt 1 lá có tên này. | 425 | -6% | ổn |
| GS9 | Lót Chuột Pelu — Biết Chọn Ai Đây? | Phép equip | 500 | 450 | -10% | — | 450 | -10% | ổn |
| GS10 | Rap God | Q L4 | 2500 | 2290 | -8% | — | 2290 | -8% | ổn |
| GS11 | Thú Tượng Thạch Trái Cây | Phép quickplay | 450 | 450 | 0% | — | 450 | 0% | ổn |
| GS12 | Phân Chia Tiếng Cười | Phép normal | 500 | 200 | -60% | Rất yếu (−60%): hồi đối xứng không có lợi. Luôn bốc 1 lá (bỏ điều kiện đang live). Lưu ý: hồi LP cho đối thủ kích "Cà khịa đến cùng" của họ; hồi cho mình kích Mixi (Donate, Like Mạnh). | 400 | -20% | yếu |
| GS13 | Bản Năng Vô Dụng | Bẫy normal | 550 | 675 | +23% | Vô hiệu hiệu ứng quái không chi phí (+23%); các bẫy cùng việc trong kho đều có chi phí (Skill issue trả 1000). Thêm chi phí trả 500 LP. | 550 | 0% | ổn |
| GS14 | Nước Mắt MSI 2019 | Bẫy normal | 550 | 320 | -42% | Yếu (−42%), lá tình huống; giữ. | 320 | -42% | RẤT YẾU |
| GS15 | Để Tôi Kể Cho Các Ông Nghe | Q L3 | 1900 | 2036 | +7% | — | 2036 | +7% | ổn |
| GS16 | Đã Lên Sóng! | Phép quickplay | 450 | 400 | -11% | — | 400 | -11% | ổn |
| GS17 | Tắt Stream Đi Ngủ | Phép normal | 500 | 370 | -26% | Gần như "bốc 2" với chi phí rẻ (tắt live rồi bật lại bằng GS16 lượt sau), đào bài cho bộ Phong Ấn. Mỗi lượt 1 lá có tên này. −26% với điều kiện cần quái đang live; ổn khi có giới hạn. | 370 | -26% | yếu |
| GS18 | Văn Mẫu Streamer | Phép normal | 500 | 450 | -10% | −10%: lá tìm bài chuẩn của hệ (như "Kèo nhậu"). Chỉ tìm lá `streamer`, không đào được mảnh Phong Ấn hay lá giới hạn 1 bản; không cần chỉnh. | 450 | -10% | ổn |
| GS19 | Sà Bì Chưởng | Phép continuous | 650 | 700 | +8% | +7% riêng lẻ; trong bộ có Mixi thì mỗi lần hồi máu còn cho Donate/Like Mạnh (≈ +38%). Theo dõi khi ghép Mixi. | 700 | +8% | ổn |
| GS20 | Refund Top 1 PGI 2018 | Phép quickplay | 450 | 660 | +47% | +47%: ba lợi trên một Phép Nhanh. Bỏ vế bốc 1. | 500 | +11% | ổn |
| GS-E1 | Bộ Ba Ao Làng | Fusion L8 (3 ng.liệu) | 8015 | 4375 | -45% | **Không gọi được:** hệ không có phép Dung hợp, và "Điệu Nhảy Hợp Thể" (CP27) chỉ nhận 2 nguyên liệu. Đề xuất cho cả 5 quái "Collab" dùng **Dung hợp tiếp xúc**: gửi các nguyên liệu trên sân xuống mộ (như Lật Kèo Vương, VC-E3, PK-E2). Điểm thấp vì công thức 3 nguyên liệu đích danh; chỉ chơi được trong bộ trộn 3 hệ, giữ. | 4375 | -40% | RẤT YẾU |
| GS-E2 | Thầy Ba Xin Pelu Đừng Phán Nữa | Fusion L7 | 5572 | 4850 | -13% | Dùng mỗi lượt và kéo dài tới hết lượt kế của đối thủ → khoá liên tục 1 loại lá (tuyên bố "Bẫy" mỗi lượt là đối thủ không bao giờ dùng được Bẫy), nặng hơn GI6 (1 lá/loại/lượt) và N3 (tối đa 2 hiệu ứng quái). Theo gợi ý của phiên viết: chỉ **tới hết lượt này**. Gọi được bằng CP27 (Susan 4 sao + Pelu 4 sao) hoặc Dung hợp tiếp xúc nếu áp đề xuất GS-E1. Điểm sau đề xuất thấp (−21%) phần lớn do ngân sách nguyên liệu đích danh. | 4400 | -21% | yếu |
| GS-E3 | Hai Anh Em Cơm Tấm | Fusion L6 | 5572 | 3830 | -31% | Yếu trên giấy (−31%) vì nguyên liệu đích danh; giữ. | 3830 | -31% | RẤT YẾU |
| GS-E4 | Collab Văn Mẫu | Fusion L8 (3 ng.liệu) | 6970 | 4670 | -33% | Không gọi được (3 nguyên liệu, không có phép Dung hợp) — xem GS-E1. Điểm thấp vì công thức 3 nguyên liệu; giữ chỉ số. | 4670 | -27% | yếu |
| GS-E5 | Rap God Fast Flow | Fusion L7 | 5572 | 3550 | -36% | Yếu (−36%). ATK 2600 → 2800, và điều kiện 2 → 1 Phép Nhanh. Vẫn yếu trên giấy vì nguyên liệu đích danh. | 3900 | -30% | yếu |

<details><summary>Chi tiết giá Mở rộng 25 — Hệ Giới Streamer Việt</summary>

- **GS1** 1600/1200 · đốt 300 ×0.75 (đang live, khi quái đối thủ bị phá) +135
- **GS2** 1700/1000 · +700 khi đánh quái mạnh hơn ×0.5 +150
- **GS3** không chết do chiến đấu 1 lần/lượt + bốc 1 ×0.75 +488
- **GS4** gọi Streamer từ tay (đang live) + đổi mục tiêu ×0.7 +525
- **GS5** 1500/1500 · đoán loại lá đầu bộ: đúng thì lấy ×0.75 +169
- **GS6** +400 ATK cho cả hệ ×0.5 (chỉ quái đã ở sân từ lượt trước) +160
- **GS7** 1300/1700 · bốc 1 ×0.44999999999999996 (đoán sai thì bốc) +180
- **GS8** đúng (~½): gửi mộ + bốc 2; sai: thêm lá đó lên tay → luôn ≥ +1 lá +600
- **GS9** đối thủ chọn: +600 ATK / bạn bốc 1 → ≈ thắng 1 trận đấu ×1.5 +450
- **GS10** 1800/800 · +600 ATK tới hết lượt ×0.5 +90
- **GS11** ATK 1 quái đối thủ thành 0 + khoá đổi thế 1 lượt +450
- **GS12** mỗi bên hồi 800 +0; bốc 1 ×0.5 (chỉ khi có quái đang live) +200
- **GS13** vô hiệu hiệu ứng quái + quái đó thành quái Thường 2 lượt ×0.9 (cần quái Streamer) +675
- **GS14** bốc 2 ×0.4 (Streamer phá quái có ATK gốc cao hơn) +320
- **GS15** 1200/1200 · tìm 1 lá từ bộ ×0.5249999999999999 +236
- **GS16** bật live 1 quái (tiết kiệm 1 lượt Triệu hồi Thường) +400
- **GS17** tắt live 1 quái để bốc 2 ×0.7 (cần quái đang live) +420; lượt này không bật live được -50
- **GS18** tìm 1 lá từ bộ +450
- **GS19** hồi 500 LP ×2 +250; lấy 1 lá từ mộ/Extra +350; tag chéo +100
- **GS20** +1000 ATK tới hết lượt +300; xuyên thủ +200; bốc 1 ×0.4 (có cả streamer lẫn mixi) +160
- **GS-E1** 2800/2200 · chọn 1: C4 / Donate / bật live ×1.5 +375; 3 tag +100
- **GS-E2** 2500/2000 · khoá hiệu ứng 1 loại lá của đối thủ tới hết lượt kế ×1.5 +1350
- **GS-E3** 2300/2000 · +300 ATK tới hết lượt ×2 (mỗi lần hồi LP) +180; hồi 1000 LP +250; tag chéo +100
- **GS-E4** 2800/2000 · +200/Streamer khác tên trong mộ (~3) +420; bật live 1 quái ×1.5 +450
- **GS-E5** 2600/1600 · đánh thêm 1 lần khi đã dùng 2 Phép Nhanh ×0.3 +150

</details>

## Mở rộng 14 — Hệ 500BRO (đợt 2: 5B23–5B29, 5B-E6)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| 5B23 | Tam Thái Tử | Phép normal | 500 | 650 | +30% | 3 thân úp từ 1 lá (+30%): cộng 1 quái 500BRO là đủ 4 nguyên liệu úp cho "Tứ Đại Ác Nhân" (5B-E6) ngay lượt đó. Còn 2 Token. | 450 | -10% | ổn |
| 5B24 | 35 Tuổi Nhưng Các Thái Tử Không Cho Nghỉ Hưu | Q L4 | 2500 | 2610 | +4% | — | 2610 | +4% | ổn |
| 5B25 | IGL Bomman Call Team | Q L4 | 2500 | 2790 | +12% | +12%: ổn nhờ "1 lần/lượt" và các quái được lật không tấn công. Mạnh nhất khi 2 quái úp là lá Lật đắt (Bomman Người Mìn); theo dõi cùng 5B27. | 2790 | +12% | ổn |
| 5B26 | Phân Tích Demo | Phép quickplay | 450 | 320 | -29% | Hơi yếu (−29%), lá tech; giữ. | 320 | -29% | yếu |
| 5B27 | Bác Sĩ TheAnh96 Bắt Bệnh | Phép quickplay | 450 | 385 | -14% | — | 385 | -14% | ổn |
| 5B28 | Buổi Học Tiếng Anh Loạn Lạc | Phép normal | 500 | 200 | -60% | Rất yếu (−60%). Bạn luôn bốc thêm 1 (bỏ điều kiện Token Thái Tử). Vẫn −20%; là lá đổi bài, giữ. | 400 | -20% | yếu |
| 5B29 | 0/11/1 Rồi Comeback | Q L3 | 1900 | 1048 | -45% | Rất yếu (−45%): chỉ số KDA cố ý. Ngưỡng 3000 → 2000 LP. Vẫn −31%: lá meme; giữ. | 1310 | -31% | RẤT YẾU |
| 5B-E6 | Tứ Đại Ác Nhân | Fusion L8 (4 ng.liệu úp) | 9095 | 5150 | -43% | Không quá mạnh: mỗi lựa chọn chỉ 1 lần/ván, tổng ~4 lần dùng cả trận. Điểm thấp (−43%) do ngân sách 4 nguyên liệu bị thổi lên. Đường gọi nhanh là "Tam Thái Tử" (3 Token úp) + 1 quái: đã đề xuất hạ Tam Thái Tử còn 2 Token. Thế trận 500BRO vs CKG sau 8 lá mới: vẫn ≈ 55% (thêm nguồn C4 và 1 lần phá, nhưng không chạm đường thắng hút LP bằng Phép của CKG); không phải hard counter. | 5150 | -43% | RẤT YẾU |

<details><summary>Chi tiết giá Mở rộng 14 — Hệ 500BRO (đợt 2: 5B23–5B29, 5B-E6)</summary>

- **5B23** 3 token +600; tag chéo +50
- **5B24** 1500/1500 · xuống mộ thì tự úp lại ×0.8 +360
- **5B25** 1400/1600 · Lật: lật tới 2 quái 500BRO úp (chạy hiệu ứng Lật) ×0.8 +640; chúng không tấn công lượt này -50
- **5B26** xếp lại 3 lá đầu bộ đối thủ +200; 1 C4 ×0.8 (nếu có quái úp) +120
- **5B27** xem 1 lá úp +150; 1 C4 ×0.4 (nếu là Bẫy đối thủ) +60; lật quái úp của mình (chạy hiệu ứng Lật) ×0.5 +175
- **5B28** mỗi bên bỏ 1 bốc 1 (đối xứng) +0; bốc 1 ×0.5 (có Token Thái Tử) +200
- **5B29** +2500 ATK lâu dài ×0.25 (LP thấp hơn ≥3000) +438; 1 C4 ×0.4 +60
- **5B-E6** 2700/2000 · 4 lựa chọn, mỗi lựa chọn 1 lần/ván (2 C4, phá 1 lá có C4, +800, úp lại 1 quái) +1450

</details>

## Mở rộng 32 — Hệ Minecraft (MN)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| MN1 | Đấm Cây | Q L1 | 700 | 700 | 0% | — | 700 | 0% | ổn |
| MN2 | Đêm Đầu Tiên | Phép normal | 500 | 540 | +8% | — | 540 | +8% | ổn |
| MN3 | Ban Ngày | Phép continuous | 650 | 150 | -77% | Rất yếu (−77%) một mình: vế −500 đánh cả quái undead của chính bạn. Thêm "quái không phải undead của bạn +300 ATK" ("người chơi an toàn ban ngày"), đúng lối chơi đã mô tả. Vẫn −40%: là cặp lá động cơ với "Ban Đêm"; chấm theo cặp (~1000 cho 2 lá) thì ổn. | 390 | -40% | RẤT YẾU |
| MN4 | Ban Đêm | Phép continuous | 650 | 390 | -40% | Yếu (−40%) một mình; là cặp động cơ với "Ban Ngày". Lưu ý: đổi ở End Phase của bạn nên "Ban Đêm" có hiệu lực xen kẽ mỗi 2 lượt của bạn. | 390 | -40% | RẤT YẾU |
| MN5 | Zombie Gõ Cửa | Q L3 | 1900 | 2038 | +7% | — | 2038 | +7% | ổn |
| MN6 | Skeleton Bắn Như Aimbot | Q L4 | 2500 | 2266 | -9% | — | 2266 | -9% | ổn |
| MN7 | Phantom Vì Không Chịu Ngủ | Q L4 | 2500 | 2500 | 0% | — | 2500 | 0% | ổn |
| MN8 | Chết Vì Cát Rơi | Bẫy normal | 550 | 600 | +9% | — | 600 | +9% | ổn |
| MN9 | Rơi Vào Lava Mất Hết Đồ | Phép quickplay | 450 | 900 | +100% | Phép Nhanh phá quái tấn công không chi phí (+100%), mạnh hơn cả "Chết Vì Cát Rơi" (MN8) phải tế Token. Đổi đúng meme "mất hết đồ": nếu quái đó đang mang Phép Trang bị thì phá nó và loại bỏ các Phép đó; nếu không, nó −1000 ATK tới hết lượt. | 480 | +7% | ổn |
| MN10 | Giường Nổ Trong Nether | Phép normal | 500 | 175 | -65% | Không quá mạnh (−65%): khác "Chiến Tranh Meme" (PN17, phá MỌI quái, +80%) và "Búng Tay" (CP8, nửa số quái, +20%), lá này bỏ sót mọi quái >1500 và giết luôn Token Khối của chính hệ. Là lá khắc bộ gọi đông / token (Hội AE, Ngọt, Con Sen, Concert). Giữ 1 bản/bộ. | 175 | -65% | RẤT YẾU |
| MN11 | Cảm Biến Sculk | Phép ritual | 700 | 700 | 0% | Token Khối tính 2 sao làm Nghi lễ gần như miễn phí: Warden 10 sao = 5 Token. Thống nhất với luật Like/Điểm (2 counter = 1 sao, **thay tối đa nửa số sao**): Token Khối chỉ được thay tối đa nửa số sao cần tế. | 600 | -14% | ổn |
| MN12 | Cổng Nether | Phép ritual | 700 | 650 | -7% | **Vế chết:** không lá MN/MC nào đặt Token Khối sang sân đối thủ. Đổi thành "tế được Token **bất kỳ** do bạn tạo ra đang ở sân đối thủ" (liên kết Hệ Ngọt: Token Kẹo); cùng giới hạn nửa số sao như MN11. Hơi yếu (−7%) sau khi sửa; giữ. | 710 | +1% | ổn |
| MN13 | Warden | Nghi lễ L10 | 5015 | 5620 | +12% | +12% trên giấy. Rủi ro thật là giá gọi: 5 Token Khối là đủ 10 sao (xem đề xuất MN11 — Token chỉ thay tối đa nửa số sao). Không bị chọn mục tiêu nên chỉ gỡ bằng chiến đấu ≥3500 hoặc lá không chọn mục tiêu (Chiến Tranh Meme, Búng Tay, Cân Bằng Hoàn Hảo); chấp nhận cho boss 10 sao. | 5620 | +12% | ổn |
| MN14 | Ghast Khóc | Nghi lễ L7 | 4165 | 4130 | -1% | — | 4130 | -1% | ổn |
| MN15 | Speedrun Any% | Phép quickplay | 450 | 720 | +60% | Phép Nhanh bốc 2 (+60%), đào bài cho bộ Phong Ấn. Bốc 1; mỗi lượt 1 lá có tên này. | 480 | +7% | ổn |
| MN16 | 2b2t — Server Không Luật Lệ | Phép continuous | 650 | 600 | -8% | −8%. Trên giấy "đối xứng" nhưng lệch về phía MN: hệ trả mỗi lượt bằng 1 Token Khối 0/0, đối thủ trả bằng lá thật hoặc 500 LP; "Server Lâu Đời Nhất" (MN-E4) còn miễn nhiễm. Theo dõi; nếu khoá quá thì thêm "không được chọn Token". | 600 | -8% | ổn |
| MN17 | Mạch Redstone | Phép continuous | 650 | 440 | -32% | Hơi yếu (−32%). Cần ghi rõ việc "Ban Ngày"/"Ban Đêm" tự đổi chỗ (đặt ngửa) có tính là "kích hoạt Phép Duy trì" không; nếu không thì lá gần như không có counter. | 440 | -32% | RẤT YẾU |
| MN18 | Alex | Q L4 | 2500 | 2550 | +2% | — | 2550 | +2% | ổn |
| MN19 | Sniffer Đánh Hơi | Q L2 | 1300 | 1500 | +15% | +15%, đúng ngưỡng. Tag `minecraft` chung nên tìm được cả lá MC (expansion-27); chấp nhận. | 1500 | +15% | ổn |
| MN20 | Lò Nung | Phép continuous | 650 | 390 | -40% | Yếu (−40%), cần "Bàn Chế Tạo" của expansion-27 trên sân; lá nối hệ, giữ. | 390 | -40% | RẤT YẾU |
| MN21 | Chạy Về Nhặt Đồ Trong 5 Phút | Phép quickplay | 450 | 350 | -22% | Đã áp (95a8bf8): đổi tên, lấy 1 Phép Minecraft từ mộ. Hơi yếu (−22%) nhưng là Phép Nhanh; giữ. Nên chặn lá giới hạn 1 bản như "Rơi Não". | 350 | -22% | yếu |
| MN-E1 | Ngôi Làng | Link-2 | 2200 | 1900 | -14% | — | 1900 | -14% | ổn |
| MN-E2 | Raid Cướp Làng | Xyz R4 | 4250 | 4100 | -4% | Nguyên liệu: chỉ có 2 quái undead 4 sao (MN6, MN7); gọi được nhưng hẹp. | 4100 | -4% | ổn |
| MN-E3 | Pháo Đài Nether | Link-3 | 3300 | 2675 | -19% | Yếu (−19%). ATK 2300 → 2600. | 2975 | -10% | ổn |
| MN-E4 | Server Lâu Đời Nhất | Link-4 | 4400 | 3400 | -23% | Yếu (−23%) cho Link-4. ATK 2800 → 3000. Vẫn −18%. | 3600 | -18% | yếu |
| MN-E5 | Speedrunner | Xyz R4 | 4250 | 4450 | +5% | +5%. Cùng khuôn "Chiến Thắng Bữa Tối Gà" (CKG-E5, đã sửa thành đánh thẳng 1 lần/lượt, quái khác không tấn công) — nên áp cùng giới hạn cho nhất quán. Trùng meme speedrun với MN15 trong cùng hệ (dedup). | 4450 | +5% | ổn |

<details><summary>Chi tiết giá Mở rộng 32 — Hệ Minecraft (MN)</summary>

- **MN1** 300/300 · 1 Token Khối (0/0, = 2 sao vật tế Nghi lễ) +250
- **MN2** 2 Token Khối + quái Minecraft không chết do chiến đấu 2 lượt ×0.6 (cần "Ban Đêm") +540
- **MN3** undead cả hai bên −500 (hại cả undead của mình) +0; nửa động cơ chu kỳ ngày/đêm +150
- **MN4** +500 ATK cho cả hệ ×0.6 (undead, ~nửa thời gian vì tự đổi) +240; nửa động cơ chu kỳ ngày/đêm +150
- **MN5** 1300/800 · hồi sinh 1 ×0.75 (1 lần/lượt, chỉ ban đêm) +338
- **MN6** 1700/700 · đốt 400 ×0.9 (1 lần/lượt, không dùng ban ngày) +216
- **MN7** 1800/600 · đánh thẳng ban đêm ×0.4 +400
- **MN8** chặn + phá quái tấn công +850; tế 1 Token Khối -250
- **MN9** phá 1 quái đang tấn công, không chi phí +850; loại bỏ Phép Trang bị của nó +50
- **MN10** phá mọi quái ATK ≤1500 hai bên (~1.5 của đối thủ, ~1 của bạn kể cả Token Khối 0/0) +425; trả 1000 LP -250
- **MN11** Nghi lễ +400; Token Khối = 2 sao vật tế +300
- **MN12** Nghi lễ +400; tế Token Khối trên sân đối thủ — không lá nào đặt Token Khối sang đó +0; 1 Token Khối (0/0, = 2 sao vật tế Nghi lễ) +250
- **MN13** 3500/3000 · không bị chọn mục tiêu bởi hiệu ứng +350; +300 ATK tới hết lượt ×3 (mỗi lần đối thủ kích hoạt) +270
- **MN14** 2500/2000 · đốt 800 +480; hồi 300 LP ×2 +150
- **MN15** bốc 2 + 1 quái Minecraft đánh thẳng ×0.6 (cần ≥3 lá Minecraft trong mộ) +720
- **MN16** mỗi Standby đối thủ mất 1 lá hoặc 500 LP (~3 lượt) +900; bạn trả bằng Token Khối 0/0 (rẻ) -300
- **MN17** phá 1 lá ×0.8 (3 counter, ~1 counter/lượt) +440
- **MN18** 1600/1000 · tìm 1 lá từ bộ +450
- **MN19** 600/900 · tìm 1 lá từ bộ +450
- **MN20** đổi 1 Khoáng lấy 1 Token Khối ×3 +390
- **MN21** lấy 1 lá từ mộ/Extra +350
- **MN-E1** 1400/LINK · 2 Token Khối (0/0, = 2 sao vật tế Nghi lễ) +500
- **MN-E2** 2400/1800 · tháo 1: phá 1 Token + đối thủ mất 500 ×2 +800
- **MN-E3** 2300/LINK · Nghi lễ được chỉ tới +500 ATK, miễn phá bởi hiệu ứng ×0.5 +375
- **MN-E4** 2800/LINK · miễn Phép Duy trì +150; tế 1 Token Khối: phá 1 lá đối thủ ×1.5 +450
- **MN-E5** 2500/1500 · tháo 1: đánh thẳng ×1.5 +900; +1000 khi đối thủ ≤2000 LP (kết liễu) +300

</details>

## Mở rộng 31 — Hệ CS

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| CS1 | Rank Bạc Đoàn Kết | Q L2 | 1300 | 1100 | -15% | −15%: đúng ngưỡng; giữ. | 1100 | -15% | ổn |
| CS2 | Thằng Bạn Cầm P90 Chạy Thẳng | Q L3 | 1900 | 1900 | 0% | — | 1900 | 0% | ổn |
| CS3 | Tactical Crouch | Q L4 | 2500 | 2300 | -8% | — | 2300 | -8% | ổn |
| CS4 | Một Phát Deagle | Q L4 | 2500 | 2300 | -8% | — | 2300 | -8% | ổn |
| CS5 | Ok Let's Go | Q L4 | 2500 | 2280 | -9% | — | 2280 | -9% | ổn |
| CS6 | Bot Đứng Im Ở Spawn | Q L1 | 700 | 475 | -32% | Không giới hạn lượt: hồi sinh → làm nguyên liệu Link → vào mộ → hồi sinh lại, là nguyên liệu Link vô hạn chỉ tốn Tiền. Thêm **1 lần/lượt**. Vẫn −32%: lá 1 sao làm nguyên liệu; giữ. | 475 | -32% | RẤT YẾU |
| CS7 | Smurf Ở Rank Bạc | Q L4 | 2500 | 2350 | -6% | — | 2350 | -6% | ổn |
| CS8 | Đi Bộ Bằng Shift | Q L3 | 1900 | 2000 | +5% | — | 2000 | +5% | ổn |
| CS9 | kennyS No-Scope | Q L7 | 3800 | 4525 | +19% | Quái 7 sao từ tay bằng 5 Tiền (≈2–3 lượt tích, hoặc Eco Round + Dust 2) rồi phá quái mỗi lượt (+20%). ATK 2600 → 2400 (vế phá chỉ nhắm quái yếu hơn nên cũng nhẹ đi). Giữ chi phí 5 Tiền. | 4325 | +14% | ổn |
| CS10 | Global Elite | Q L5 | 3000 | 3350 | +12% | — | 3350 | +12% | ổn |
| CS11 | Dust 2 | Phép field | 650 | 500 | -23% | Yếu (−23%) cho Phép Sân trụ của hệ. Quái CS +100 → +200 ATK. | 580 | -11% | ổn |
| CS12 | Eco Round | Phép normal | 500 | 150 | -70% | Rất yếu (−70%): đổi 1 lá + 1 lượt tấn công lấy 3 Tiền. Thêm: "rồi bốc 1 lá". | 550 | +10% | ổn |
| CS13 | Full Buy | Phép normal | 500 | 500 | 0% | — | 500 | 0% | ổn |
| CS14 | Skin Dao Giá Bằng Một Căn Nhà | Phép equip | 500 | 570 | +14% | — | 570 | +14% | ổn |
| CS15 | Mở Case: Knife Pls | Phép normal | 500 | -20 | -104% | Âm giá trị (−104%): trả 2 Tiền + 1 lá để 30% lấy được 1 Phép Trang bị. Bỏ chi phí; lật 3 lá, thêm 1 Phép Trang bị CS trong đó lên tay, còn lại xuống đáy bộ (kiểu "Trúng Tủ"). Vẫn −37%: lá meme mở hòm; giữ. | 315 | -37% | RẤT YẾU |
| CS16 | Headshot! | Phép quickplay | 450 | 250 | -44% | Yếu (−44%). Chi phí 3 → 2 Tiền. Vẫn −22%: Phép Nhanh phá quái chỉ trong chiến đấu; giữ. | 350 | -22% | yếu |
| CS17 | Fire In The Hole! | Phép quickplay | 450 | 280 | -38% | −38% riêng lẻ, nhưng là nguồn đốt lặp: 10 Tiền = 5 lần × 800 nếu đủ lá. Không buff; theo dõi khi ghép Cà Khịa / "Nói ít hiểu nhiều". | 280 | -38% | RẤT YẾU |
| CS18 | Ninja Defuse | Bẫy normal | 550 | 420 | -24% | Lá tech khắc 500BRO (−24%); không tên trùng 500BRO (Giữ Site, Mìn Úp Đường, IGL…), giữ. | 420 | -24% | yếu |
| CS19 | VAC Ban | Bẫy counter | 500 | 400 | -20% | −20%: khắc hệ combo dài (Đấu Đồ, Vocaloid, Hội AE) là đúng thiết kế; bẫy dùng 1 lần, không cần siết. Gần khuôn "Bruh" (Q8, lá thứ 3) nhưng khác kết quả. | 400 | -20% | yếu |
| CS20 | Fnatic Manager Here, Please Delete This | Phép quickplay | 450 | 500 | +11% | — | 500 | +11% | ổn |
| CS-E1 | Đội Hình 5 Người | Link-2 | 2200 | 1700 | -23% | Yếu (−23%). ATK 1500 → 1800. | 2000 | -9% | ổn |
| CS-E2 | Counter-Terrorists Win | Link-3 | 3300 | 3080 | -7% | — | 3080 | -7% | ổn |
| CS-E3 | Terrorists Win | Link-3 | 3300 | 2500 | -24% | −24% trên giấy. Với 10 Tiền là +2000 sát thương một đòn (lá phiên kia lo): đó là đòn kết liễu của hệ và tiêu sạch Tiền tích ~5 lượt, nên giữ; nếu mô phỏng thấy thắng quá nhanh thì đặt trần +1200. | 2500 | -24% | yếu |
| CS-E4 | s1mple — GOAT | Link-4 | 4400 | 3585 | -19% | Yếu (−19%) cho Link-4 trùm hệ. Phá 1 lá chỉ tốn 2 Tiền. | 3735 | -15% | ổn |
| CS-E5 | Spinbot 360 Độ | Link-1 | 1100 | 1070 | -3% | Ổn (−3%) khi "Bot Đứng Im" có 1 lần/lượt (đề xuất ở CS6); nếu không, vòng Bot → Spinbot lặp được mỗi lượt. | 1070 | -3% | ổn |

<details><summary>Chi tiết giá Mở rộng 31 — Hệ CS</summary>

- **CS1** 500/500 · gọi thêm 1 quái từ tay +350
- **CS2** 1400/300 · đánh 2 lần (lần 2 −500) ×0.7 +350
- **CS3** 1200/1900 · về thủ, +500 DEF 2 lượt ×1.5 +150
- **CS4** 1600/1000 · phá quái thủ yếu hơn ngay đầu Damage Step (né hiệu ứng Lật) +200
- **CS5** 1500/1200 · +300 ATK tới hết lượt ×2 +180
- **CS6** bỏ 2 Tiền: tự hồi sinh từ mộ ×1.5 +375; nguyên liệu duy nhất của Spinbot (CS-E5) +100
- **CS7** 1900/600 · +1000 ATK tới hết lượt ×0.5 +150
- **CS8** 800/1800 · thế thủ: không bị chọn tấn công khi có quái khác +300
- **CS9** 2600/1500 · bỏ 5 Tiền thay 2 vật tế +500; phá 1 quái yếu hơn (lượt đó không đánh) ×1.5 +675
- **CS10** 2200/1800 · triệu hồi thường không tế khi có ≥4 Tiền (không tốn Tiền) ×0.5 +250
- **CS11** 1 Tiền ×4.2 (1–2 Tiền mỗi Standby × 3 lượt) +420; +100 ATK cho cả hệ +80
- **CS12** 3 Tiền +300; lượt này không tấn công -150
- **CS13** -4 Tiền -400; tìm 2 lá từ bộ +900
- **CS14** +500 ATK lâu dài +350; +500 ATK lâu dài ×0.2 (thêm +500 nếu là Tổng Tài) +70; ≥5 Tiền: miễn phá bởi hiệu ứng đối thủ +100; tag chéo +50
- **CS15** -2 Tiền -200; tìm 1 lá từ bộ ×0.3 (lật trúng Phép Trang bị) +135; gửi 0.3 lá trên cùng bộ của mình xuống mộ (nhiên liệu) +45
- **CS16** -3 Tiền -300; phá 1 lá +550
- **CS17** -2 Tiền -200; đốt 800 +480
- **CS18** vô hiệu + gỡ hết C4 của 500BRO ×0.3 (chỉ khi gặp 500BRO) +210; vô hiệu đòn tấn công ×0.7 (không có C4: chặn 1 đòn đánh thẳng) +210
- **CS19** vô hiệu + loại bỏ hiệu ứng thứ 3 trong lượt ×0.5 +400
- **CS20** quái CS mạnh hơn né tấn công + né hiệu ứng tới hết lượt kế +500
- **CS-E1** 1500/LINK · 2 Tiền +200
- **CS-E2** 2300/LINK · quái CS được chỉ tới không chết do chiến đấu +300; đốt 800 ×1 (đối thủ không gây được sát thương chiến đấu lượt đó) +480
- **CS-E3** 2400/LINK · đánh trúng: đổi hết Tiền thành +200/Tiền (~5 Tiền → +1000) +100
- **CS-E4** 3000/LINK · bỏ 3 Tiền: phá 1 lá ×1.5 +375; +1000 ATK lâu dài ×0.3 (chỉ khi là quái duy nhất) +210
- **CS-E5** 800/LINK · đối thủ bỏ 1 lá ×0.6 (khi bị phá) +270

</details>

## Mở rộng 23 — Hệ Hallyu

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| HL1 | Thực Tập Sinh 7 Năm Chưa Được Debut | Q L4 | 2500 | 2050 | -18% | Hơi yếu (−18%): lá mở hệ chỉ 1200/1000. Lên 1400/1000. | 2250 | -10% | ổn |
| HL2 | Visual Của Nhóm | Q L4 | 2500 | 2500 | 0% | — | 2500 | 0% | ổn |
| HL3 | Maknae On Top | Q L4 | 2500 | 2345 | -6% | Bản dedup (94–96). −6%, ổn. | 2345 | -6% | ổn |
| HL4 | Main Vocal Lên Nốt Cao | Q L4 | 2500 | 2325 | -7% | — | 2325 | -7% | ổn |
| HL5 | Main Dancer Nhảy Không Lệch Nhịp | Q L4 | 2500 | 2200 | -12% | — | 2200 | -12% | ổn |
| HL6 | Bias Wrecker | Q L4 | 2500 | 2800 | +12% | Bản dedup (94–96). +12%, ổn. | 2800 | +12% | ổn |
| HL7 | Oppa, Saranghae ♡ | Q L3 | 1900 | 2200 | +16% | +16%: đúng ngưỡng; cùng khuôn "tính là n sao" (GI17, CKG11 bản sửa), giữ. | 2200 | +16% | mạnh |
| HL8 | Fan Cứng Cầm Que Cổ Vũ | Q L2 | 1300 | 1000 | -23% | Hơi yếu (−23%); lá bảo vệ 2 sao, giữ. | 1000 | -23% | yếu |
| HL9 | Nam Phụ Tốt Bụng Luôn Thua | Q L4 | 2500 | 2790 | +12% | — | 2790 | +12% | ổn |
| HL10 | Con Trai Chủ Tịch Giả Làm Nhân Viên Mới | Q L6 | 3400 | 3850 | +13% | — | 3850 | +13% | ổn |
| HL11 | Lightstick | Phép equip | 500 | 500 | 0% | — | 500 | 0% | ổn |
| HL12 | Comeback! | Phép quickplay | 450 | 800 | +78% | Thăng hạng ở tốc độ Phép Nhanh, cả trong lượt đối thủ, không tốn gì (+78%). Đổi thành **Phép Thường**; quái Xyz mới không tấn công ở lượt được thăng hạng. Vẫn +30%: lá trụ của hệ, và là đường duy nhất lên hạng 6–7 (đã có "1 lá/lượt" nên Daesang cần 3 lượt). | 650 | +30% | mạnh |
| HL13 | Showcase Debut | Phép normal | 500 | 600 | +20% | +20%: vẫn tốn 2 lá trên tay, có "1 lá/lượt"; theo dõi vì mở Xyz không cần quái trên sân. | 600 | +20% | mạnh |
| HL14 | Đăng Fancam Dưới Mọi Bài Viết | Phép continuous | 650 | 720 | +11% | — | 720 | +11% | ổn |
| HL15 | Fan Cứng Đi Vote Đến 3 Giờ Sáng | Phép normal | 500 | 600 | +20% | +20%: 2 nguyên liệu = 2 lần dùng hiệu ứng tháo (tìm bài, phá Phép/Bẫy); chấp nhận. | 600 | +20% | mạnh |
| HL16 | Oppa Gangnam Style | Phép normal | 500 | 630 | +26% | +26%. +300 ATK chỉ cho quái Xyz được chọn, không cho cả hệ. | 450 | -10% | ổn |
| HL17 | Xe Tải Từ Đâu Lao Ra | Bẫy normal | 550 | 385 | -30% | Đã áp: "phá quái đó, rồi mỗi người chơi bốc 1 lá" (khác Phong Sát #19). −30%, bẫy hẹp, chấp nhận. | 385 | -30% | yếu |
| HL18 | Mất Trí Nhớ Tập Cuối | Bẫy normal | 550 | 360 | -35% | Lá tech chống Xyz (−35%); giữ. | 360 | -35% | RẤT YẾU |
| HL19 | Ăn Mì Gói Rồi Hãy Về? 라면 먹고 갈래? | Phép normal | 500 | 270 | -46% | Bản dedup (94–96) rất yếu (−46%): đối thủ tự chọn có cho bạn bốc hay không. Thêm: nếu họ có tấn công thì bạn bốc 1. | 510 | +2% | ổn |
| HL20 | Nắm Cổ Tay Kéo Đi | Bẫy normal | 550 | 300 | -45% | Yếu (−45%). Thêm: quái tấn công −500 ATK tới hết Damage Step. | 450 | -18% | yếu |
| HL-E1 | Nhóm Tân Binh Debut | Xyz R4 | 4250 | 4000 | -6% | — | 4000 | -6% | ổn |
| HL-E2 | Lên Top 1 Show Âm Nhạc | Xyz R5 | 5100 | 4500 | -12% | Nguyên liệu ghi "2 quái 5 sao" không giới hạn hệ: hệ khác (Lật Kèo có Uno Reverse, Gậy ông…) cũng gọi được, ngang "Bị lừa rồi" (R5). Hệ Hallyu không có quái 5 sao nên chỉ lên được bằng Comeback!. Chấp nhận; nếu muốn giữ riêng cho Hallyu thì ghi "chỉ triệu hồi bằng Comeback!" như Daesang. | 4500 | -12% | ổn |
| HL-E3 | All-Kill Bảng Xếp Hạng | Xyz R6 | 5780 | 4500 | -22% | Thấp trên giấy (−22%) vì ngân sách hạng 6 tính theo 2 quái 6 sao; thực tế lên bằng Comeback! mang theo nguyên liệu cũ (thường 3–4). Giữ. "2 quái 6 sao" cũng không giới hạn hệ. | 4500 | -22% | yếu |
| HL-E4 | Daesang — Đại Thưởng | Xyz R7 | 6460 | 5550 | -14% | −14%: ổn. Cần 3 lượt Comeback! liền (1 lá/lượt) và giữ được Xyz sống qua 3 lượt; phá 2 lá tốn 2 nguyên liệu. | 5550 | -14% | ổn |
| HL-E5 | Lời Nguyền Năm Thứ 7 | Xyz R4 | 4250 | 3720 | -12% | — | 3720 | -12% | ổn |

<details><summary>Chi tiết giá Mở rộng 23 — Hệ Hallyu</summary>

- **HL1** 1200/1000 · gọi thêm 1 quái từ tay +350
- **HL2** 1800/800 · quái Hallyu khác không bị chọn tấn công (thế công) +300
- **HL3** 1500/1200 · lấy 1 lá từ mộ/Extra ×0.7 (khi bị tháo làm chi phí: về tay) +245
- **HL4** 1600/1000 · tháo 1 nguyên liệu: đốt 500 ×1.5 +225
- **HL5** 1700/700 · không bị phá do chiến đấu 1 lần/lượt ×0.6 (khi làm nguyên liệu Xyz Hallyu) +150
- **HL6** 1600/1400 · gọi 1 quái từ bộ +600; trả 1 quái của mình về tay -100
- **HL7** 1300/900 · tính là 4 sao cho Xyz Hallyu +200; 1 quái đối thủ không tấn công lượt này +250
- **HL8** 400/400 · hy sinh thay Xyz Hallyu (từ tay hoặc sân) +400
- **HL9** 1700/1500 · bốc 1 ×0.6 +240; tag chéo +100
- **HL10** 2300/1800 · tế bằng 1 quái Xyz +100; tìm 1 lá từ bộ +450; tag chéo +100
- **HL11** +500 ATK lâu dài +350; Xyz miễn Bẫy chọn mục tiêu +150
- **HL12** thăng hạng Xyz +1, giữ nguyên liệu (= nâng 1 quái miễn phí) +800
- **HL13** Xyz hạng 4 thẳng từ 2 quái trên tay +600
- **HL14** 1 nguyên liệu Xyz ×2.4 (1 lần/lượt, khi đối thủ dùng Phép) +720
- **HL15** 1 nguyên liệu Xyz ×2 +600
- **HL16** +300 ATK tới hết lượt ×3 +270; 1 Xyz đánh mỗi quái đối thủ 1 lần ×0.6 +360
- **HL17** phá 1 lá ×0.7 (quái ≥2000 vừa triệu hồi đặc biệt) +385; mỗi bên bốc 1 (bù nhau) ×0.7 +0
- **HL18** tháo hết nguyên liệu 1 Xyz đối thủ (~2) ×0.6 +360
- **HL19** cho xem 1 quái -50; bốc 2 ×0.4 (đối thủ chọn không tấn công) +320
- **HL20** chuyển mục tiêu tấn công sang quái thủ +300
- **HL-E1** 2200/1800 · tìm 1 lá từ bộ ×2 +900
- **HL-E2** 2500/2000 · phá 1 Phép/Bẫy ×2 +1000
- **HL-E3** 2800/2200 · mọi quái đối thủ −500 tới hết lượt ×1.5 +450; không bị chọn làm mục tiêu ×0.5 (khi có ≥4 nguyên liệu) +150
- **HL-E4** 3200/2500 · tháo 2: phá tối đa 2 lá +1100
- **HL-E5** 2000/2000 · vào mộ: hồi sinh tối đa 2 quái Hallyu 4 sao ×0.8 +720

</details>

## Mở rộng 12 — Hệ Đấu Đồ (đợt 2: DD21–DD28)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| DD21 | Người Làm Công 打工人 | Q L4 | 2500 | 2838 | +14% | **Máy đào cho bộ Phong Ấn:** bộ Phong Ấn không bao giờ tấn công, nên Scale bốc 1 lá mỗi lượt miễn phí (+14%, nhưng lỗi combo). Scale: bốc 1 **rồi bỏ 1**. | 2651 | +6% | ổn |
| DD22 | Văn Học Versailles 凡尔赛文学 | Q L4 | 2500 | 2664 | +7% | — | 2664 | +7% | ổn |
| DD23 | Buông Xuôi 摆烂 | Q L3 | 1900 | 1260 | -34% | Yếu (−34%). 600/600 → 800/800. Vẫn −18%: lá Scale 1 phòng thủ khi đang thua; giữ. | 1560 | -18% | yếu |
| DD24 | Sát Thủ Kem Que 雪糕刺客 | Q L4 | 2500 | 2585 | +3% | — | 2585 | +3% | ổn |
| DD25 | Tuyệt Tuyệt Tử 绝绝子 | Phép quickplay | 450 | 365 | -19% | Hơi yếu (−19%); Phép Nhanh rẻ, giữ. | 365 | -19% | yếu |
| DD26 | Phá Phòng Rồi 破防了 | Bẫy normal | 550 | 400 | -27% | Lá tech (−27%); giữ. | 400 | -27% | yếu |
| DD27 | Lùi! Lùi! Lùi! 退！退！退！ | Bẫy normal | 550 | 385 | -30% | Lá tech chống gọi đông (−30%), cùng vai "Đừng tưởng bở" (LK-20); giữ. | 385 | -30% | yếu |
| DD28 | Chết Xã Hội 社死 | Phép normal | 500 | 450 | -10% | Gần PN3 "Tam Giác Biết Tuốt" (đã ghi trong file); −10%, ổn. | 450 | -10% | ổn |

<details><summary>Chi tiết giá Mở rộng 12 — Hệ Đấu Đồ (đợt 2: DD21–DD28)</summary>

- **DD21** 1500/1300 · Pendulum: bị phá thì về Extra Deck +200; bốc 1 ×0.75 (Scale: không tấn công thì bốc) +300; hồi 500 LP ×1.5 +188
- **DD22** 1200/1600 · Pendulum: bị phá thì về Extra Deck +200; bốc 1 ×0.6 (Scale: cho xem quái 7+ sao) +240; +800 ATK lâu dài ×0.4 (tay ≥4 lá) +224
- **DD23** 600/600 · Pendulum: bị phá thì về Extra Deck +200; không bị phá bởi hiệu ứng ×0.4 (Scale: khi đang thua, quái thủ) +160; bị phá: mỗi người bỏ 1 lá +0
- **DD24** 1700/500 · Pendulum: bị phá thì về Extra Deck +200; đốt 300 ×0.75 (Scale: khi đối thủ hồi LP) +135; đốt 1000 ×0.5 (chết trong chiến đấu) +300
- **DD25** +800 ATK tới hết lượt +240; không bị phá do chiến đấu 1 lần/lượt ×0.5 (nếu là rep cuối) +125
- **DD26** DEF quái thủ đối thủ về 0 + đổi sang thế công +400
- **DD27** trả quái thứ 2+ vừa triệu hồi đặc biệt (quái Extra = xoá) ×0.7 +385
- **DD28** xem tay đối thủ +150; cấm 1 tên Phép/Bẫy trên tay đối thủ tới hết lượt kế +300

</details>

## Mở rộng 24 — Hệ Naruto

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| NR1 | Dattebayo! | Q L4 | 2500 | 2550 | +2% | — | 2550 | +2% | ổn |
| NR2 | Kakashi Đọc Sách | Q L4 | 2500 | 2575 | +3% | — | 2575 | +3% | ổn |
| NR3 | Rock Lee Tháo Tạ | Q L4 | 2500 | 2900 | +16% | Quái 4 sao mỗi lượt lên 2800 và đánh 2 quái (+16%). Theo gợi ý của phiên: chi phí 1000 → 1500 LP. | 2563 | +3% | ổn |
| NR4 | Gaara Của Làng Cát | Q L4 | 2500 | 2400 | -4% | — | 2400 | -4% | ổn |
| NR5 | Forgive Me Sasuke, Maybe Some Other Time | Bẫy normal | 550 | 700 | +27% | Chặn đòn + bốc 1 vô điều kiện (+27%). Chỉ bốc nếu bạn điều khiển quái `naruto`. | 580 | +5% | ổn |
| NR6 | Wake Up To Reality | Q L8 | 4200 | 4200 | 0% | — | 4200 | 0% | ổn |
| NR7 | Shinra Tensei | Phép quickplay | 450 | 525 | +17% | Quét sạch Phép/Bẫy ở tốc độ Quick, dùng được giữa chuỗi trong lượt đối thủ (+17%). Chỉ dùng trong lượt của bạn (giữ "trả mọi Phép/Bẫy"; bỏ đường né bẫy giữa chuỗi). | 400 | -11% | ổn |
| NR8 | SHANNARO! | Q L4 | 2500 | 2395 | -4% | — | 2395 | -4% | ổn |
| NR9 | SASUKEEE! | Q L4 | 2500 | 2936 | +17% | Cặp tìm nhau + +800 khi đủ cặp (+17%). ATK 1700 → 1500; vế tìm 1 lần/lượt theo tên. | 2736 | +9% | ổn |
| NR10 | NARUTOOO! | Q L4 | 2500 | 2986 | +19% | Như SASUKEEE! (+19%). ATK 1700 → 1500; vế tìm 1 lần/lượt theo tên. | 2786 | +11% | ổn |
| NR11 | Kết Ấn | Phép normal | 500 | 450 | -10% | — | 450 | -10% | ổn |
| NR12 | Rasengan | Phép quickplay | 450 | 440 | -2% | — | 440 | -2% | ổn |
| NR13 | Chidori | Phép quickplay | 450 | 200 | -56% | Rất yếu (−56%): 2 Ấn cho xuyên giáp + khoá Bẫy 1 lượt. Chi phí 2 → 1 Ấn. | 350 | -22% | yếu |
| NR14 | Thuật Thế Thân (Khúc Gỗ) | Phép quickplay | 450 | 250 | -44% | Rất yếu (−44%). Bỏ chi phí Ấn. | 400 | -11% | ổn |
| NR15 | Ta Sẽ Trở Thành Hokage! | Phép continuous | 650 | 570 | -12% | — | 570 | -12% | ổn |
| NR16 | Killer B: Ya Fool! | Q L4 | 2500 | 2470 | -1% | — | 2470 | -1% | ổn |
| NR17 | Giải Phóng Vĩ Thú | Phép quickplay | 450 | 150 | -67% | Thấp trên giấy (−67%): giá trị chính nằm ở ngân sách quái Vĩ Thú. Lá trụ; giữ. | 150 | -67% | RẤT YẾU |
| NR18 | Tiên Nhân Cóc Jiraiya Giá Lâm! | Q L4 | 2500 | 2600 | +4% | — | 2600 | +4% | ổn |
| NR19 | Sadness and Sorrow | Phép continuous | 650 | 990 | +52% | Mỗi lần quái naruto bị phá là bốc 1 + 1 Ấn (+52%). Bỏ vế đặt Ấn, chỉ bốc 1. | 720 | +11% | ổn |
| NR20 | Tsukuyomi Vô Hạn | Bẫy continuous | 650 | 525 | -19% | Trên giấy −19%, nhưng NR15 sinh 1 Ấn mỗi End Phase bù đúng phí duy trì → khoá tấn công vĩnh viễn. Theo gợi ý của phiên: duy trì bỏ **2** Ấn mỗi End Phase. Điểm thấp có chủ đích: lá khoá phải tự hết hạn. | 240 | -63% | RẤT YẾU |
| NR21 | Naruto Run Đúng Chuẩn | Phép quickplay | 450 | 330 | -27% | Lá nối (−27%); giữ. | 330 | -27% | yếu |
| NR22 | Talk no Jutsu: Địch Thành Bạn | Phép normal | 500 | 530 | +6% | Quái chiếm được tế hoặc làm nguyên liệu được = xoá vĩnh viễn (lỗi "Trà xanh" v1, đã sửa ở Hợp Đồng Hôn Nhân, ACN4). Quái bị chiếm không bị tế, không làm nguyên liệu; bỏ vế chiếm hẳn (theo gợi ý phiên); bù lại chi phí 3 → 2 Ấn. | 500 | 0% | ổn |
| NR-E1 | Cửu Vĩ Kurama | Fusion L8 | 5572 | 5075 | -9% | −9%: phá 1 lá mỗi lượt nhưng mỗi lần tốn 2 Ấn, nên tự giới hạn. Giữ; không cần "chỉ phá quái". | 5075 | -9% | ổn |
| NR-E2 | Nhất Vĩ Shukaku | Fusion L7 | 5572 | 4300 | -23% | Yếu (−23%). ATK 2200 → 2500. | 4600 | -17% | yếu |
| NR-E3 | Bát Vĩ Gyūki | Fusion L8 | 5572 | 5225 | -6% | — | 5225 | -6% | ổn |
| NR-E4 | Susanoo | Fusion L8 | 5572 | 4825 | -13% | — | 4825 | -13% | ổn |
| NR-E5 | Thập Vĩ | Fusion L12 (3 ng.liệu) | 12610 | 9000 | -29% | Thấp trên giấy (−29%) vì ngân sách 3 Vĩ Thú bị thổi lên; gần như không gọi nổi (cần 3 quái Vĩ Thú trên sân + 3 Ấn). Đồng ý gợi ý của phiên "mỗi trận 1 lần" cho vế quét sân (không đổi điểm), vì quét sạch cả hai bên là kết trận. | 9000 | -29% | yếu |

<details><summary>Chi tiết giá Mở rộng 24 — Hệ Naruto</summary>

- **NR1** 1600/1200 · 2 Ấn +300; tag jinchuriki +50
- **NR2** 1400/1600 · không bị chọn làm mục tiêu ×0.5 (chỉ khi thế thủ) +150; 1 Ấn ×1.5 +225
- **NR3** 1300/1000 · trả 1000: +1500 ATK + đánh quái 2 lần ×1.5 +1200; khoá thế thủ lượt sau -100
- **NR4** 1000/2000 · không bị phá do chiến đấu 1 lần/lượt +250; +300 DEF khi trả Ấn +100; tag jinchuriki +50
- **NR5** vô hiệu đòn tấn công +300; bốc 1 +400
- **NR6** 2600/2200 · quái đối thủ mất hiệu ứng 1 lượt +500
- **NR7** -4 Ấn -600; trả mọi Phép/Bẫy đối thủ về tay (~2.5), cả trong lượt đối thủ +1125
- **NR8** 1500/1100 · bỏ 1 Ấn: phá 1 quái thế thủ ×1.5 +270; hồi 500 LP ×0.6 +75
- **NR9** 1700/900 · tìm 1 lá từ bộ +450; +800 ATK lâu dài ×0.6 +336
- **NR10** 1700/900 · tìm 1 lá từ bộ +450; +800 ATK lâu dài ×0.6 +336; tag jinchuriki +50
- **NR11** 3 Ấn +450
- **NR12** -2 Ấn -300; +1000 ATK tới hết lượt +300; phá 1 lá ×0.8 (quái chiến đấu cùng nó) +440
- **NR13** -2 Ấn -300; xuyên thủ +200; khoá Bẫy khi nó tấn công +300
- **NR14** -1 Ấn -150; thay việc bị phá bằng Token Khúc Gỗ +400
- **NR15** 1 Ấn ×3 +450; +500 ATK cho cả hệ ×0.3 (khi ≥7 Ấn) +120
- **NR16** 1500/1300 · 2 Ấn ×0.9 +270; tag jinchuriki +50
- **NR17** -3 Ấn -450; Dung hợp ở tốc độ Quick +600
- **NR18** 1500/1300 · tìm 1 lá từ bộ +450
- **NR19** quái naruto bị phá: +1 Ấn và bốc 1 ×1.8 (1 lần/lượt) +990
- **NR20** khoá tấn công của đối thủ khi ≥5 Ấn ×1.5 +750; -1 Ấn ×1.5 (duy trì mỗi End Phase) -225
- **NR21** tìm 1 lá từ bộ ×0.5 (chỉ lấy CP25, lá yếu) +225; 1 Ấn ×0.7 +105
- **NR22** -3 Ấn -450; chiếm quái thế thủ ~2 lượt +800; chiếm hẳn nếu CP26 ở mộ ×0.3 +180
- **NR-E1** 3000/2500 · 3 Ấn +450; bỏ 2 Ấn: phá 1 lá ×1.5 +375
- **NR-E2** 2200/3000 · quái naruto khác không chết do chiến đấu +600
- **NR-E3** 2800/2400 · đánh 2 lần +1000; 1 Ấn ×1.5 +225
- **NR-E4** 2900/2600 · miễn phá bởi hiệu ứng đối thủ +400; bỏ 2 Ấn: 1 quái −1500 ATK ×1.5 +225
- **NR-E5** 4000/4000 · phá mọi lá khác trên sân +3000

</details>

## Mở rộng 13 — Hệ JoJo (đợt 2: JJ24–JJ31, JJ-E6)

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| JJ24 | My Name Is Yoshikage Kira | Q L4 | 2500 | 2600 | +4% | — | 2600 | +4% | ổn |
| JJ25 | Kars Đã Ngừng Suy Nghĩ | Bẫy normal | 550 | 390 | -29% | Hơi yếu (−29%), chấp nhận: loại bỏ úp quái mạnh nhất là hiệu ứng nặng, điều kiện thua LP giữ nó khỏi thành lá phá bài thường. | 390 | -29% | yếu |
| JJ26 | Ta Vừa Trải Qua Chuyện Gì… Không Thể Giải Thích Nổi | Bẫy counter | 500 | 320 | -36% | Lá tech (−36%) chống khoá (ZA WARUDO, Tsukuyomi, Ferrari Clown Pitwall, Hợp Đồng Của Morax…); giữ. | 320 | -36% | RẤT YẾU |
| JJ27 | Dojyaaa~n | Q L5 | 3000 | 3420 | +14% | — | 3420 | +14% | ổn |
| JJ28 | Đếm Số Nguyên Tố Để Bình Tĩnh | Phép quickplay | 450 | 540 | +20% | +20%; chấp nhận vì ゴ tối đa 5 nên điều kiện dễ trượt khi đã có 4 ゴ. Theo dõi. | 540 | +20% | mạnh |
| JJ29 | Ichiban Yori No.2 | Q L4 | 2500 | 2574 | +3% | — | 2574 | +3% | ổn |
| JJ30 | Đây Là Mùi Vị Của Kẻ Nói Dối | Bẫy normal | 550 | 360 | -35% | Hơi yếu (−35%); giữ. | 360 | -35% | RẤT YẾU |
| JJ31 | Mày Vừa Nói Gì Về Tóc Tao? | Q L4 | 2500 | 2345 | -6% | — | 2345 | -6% | ổn |
| JJ-E6 | Made in Heaven | Link-4 | 4400 | 3800 | -14% | −14%: bốc 2 + 2 ゴ chỉ 1 lần/trận, không cần hạ còn bốc 1. Đẩy nhanh JJ20 Pillar Men/JJ14 ở mức chấp nhận được. | 3800 | -14% | ổn |

<details><summary>Chi tiết giá Mở rộng 13 — Hệ JoJo (đợt 2: JJ24–JJ31, JJ-E6)</summary>

- **JJ24** 1400/1400 · bốc 1 ×1 (lượt trước không tấn công) +400; Killer Queen đặt Bom lên 2 lá +100
- **JJ25** loại bỏ úp quái mạnh nhất đối thủ ×0.6 (chỉ khi đang thua LP) +390
- **JJ26** vô hiệu + phá lá khoá phase/khoá kích hoạt ×0.4 +320
- **JJ27** 1800/1600 · +400 ATK lâu dài +280; thay việc bị phá: gọi người dùng cùng tên từ bộ ×0.9 +540
- **JJ28** 2 ゴ +300; bốc 1 ×0.6 (nếu đúng 2, 3 hoặc 5 ゴ) +240
- **JJ29** 1600/1000 · +700 ATK + né mục tiêu ×0.6 +474
- **JJ30** xem mọi lá úp +150; phá 1 lá ×0.6 (nếu có Bẫy) +330; đối thủ bốc 1 ×0.3 -120
- **JJ31** 1500/1300 · +1000 ATK lâu dài ×0.35 (bị nhắm: +1000 hai lượt) +245; buộc tấn công -50
- **JJ-E6** 2800/LINK · 1 lần/trận: bốc 2 + 2 ゴ +1100; chỉ đánh khi có người dùng được chỉ tới -100

</details>

## Mở rộng 30 — Hệ League of Legends

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| LL1 | Khe Nứt Triệu Hồi | Phép field | 650 | 750 | +15% | **Lỗi luật / combo chéo hệ:** Token Lính chưa bị cấm làm nguyên liệu Link (các hệ khác — Token Khối Đất, 100 Người Đấu 1 Khỉ Đột — đã cấm), nên mỗi lượt có 1 nguyên liệu Link miễn phí; và là vật tế Triệu hồi Hiến tế cho **mọi** quái, nên Phép Sân này thành máy vật tế cho bộ Tổng Tài (Thẻ Đen, Tập Đoàn). Thêm: Token Lính không làm nguyên liệu Link, và chỉ tế được để Triệu hồi Hiến tế quái LoL. | 600 | -8% | ổn |
| LL2 | Captain Teemo Reporting For Duty! | Q L3 | 1900 | 2060 | +8% | — | 2060 | +8% | ổn |
| LL3 | Yasuo 0/10 Power Spike | Q L5 | 3000 | 2988 | 0% | Điểm ổn (0%) nhưng đếm **mọi** quái trong mộ: ghép bộ Toang (tự gửi bài xuống mộ) hay "ff 15" thì lên trần 3900 ATK ngay lượt 2–3 chỉ với 1 vật tế. Chỉ đếm **quái LoL** trong mộ (giữ trần +2000). | 2694 | -10% | ổn |
| LL4 | What Was That?! | Q L4 | 2500 | 2994 | +20% | Thân 4 sao 1800/1200 kèm né + đốt mỗi lượt (+20%). 1800/1200 → 1600/1000. | 2694 | +8% | ổn |
| LL5 | ff 15 | Phép quickplay | 450 | 360 | -20% | Hơi yếu (−20%), lá lật kèo; giữ. Gần khuôn "Nói Thế Thì Chịu" (PT19, bỏ tay bốc 3 khi LP thấp) → để phiên dedup xét. Lưu ý: nạp mộ cho Yasuo (xem LL3). | 360 | -20% | yếu |
| LL6 | Report Jungle | Bẫy normal | 550 | 450 | -18% | Hơi yếu (−18%); giữ. | 450 | -18% | yếu |
| LL7 | All Chat Toxic | Phép continuous | 650 | 590 | -9% | Dedup giữ cặp LL7/CK-E4 (bb1a670) nhưng chỉ ra cộng dồn: LL7 (100) + "Trùm khẩu nghiệp" CK-E4 (300) = 400 sát thương mỗi lần đối thủ kích hoạt lá; gặp bộ combo 6–8 kích hoạt là 2400–3200/lượt. LL7 mang tag `ca-khia` nên vào thẳng bộ Cà Khịa. Đặt trần: **tối đa 500 sát thương mỗi lượt** từ lá này. Điểm trung bình gần như không đổi; trần chỉ chặn trường hợp xấu. | 530 | -18% | yếu |
| LL8 | Kéo Trượt Rồi | Q L4 | 2500 | 2775 | +11% | — | 2775 | +11% | ổn |
| LL9 | Demacia! | Q L5 | 3000 | 3210 | +7% | — | 3210 | +7% | ổn |
| LL10 | Ezreal Mains | Q L4 | 2500 | 2670 | +7% | — | 2670 | +7% | ổn |
| LL11 | Đồ Doran | Phép equip | 500 | 173 | -65% | Rất yếu (−66%): tốn 1 Vàng cho +300 ATK. Đồ khởi đầu nên rẻ: bỏ chi phí Vàng, +300 → +500 ATK. | 463 | -7% | ổn |
| LL12 | Code Mì Ống Của Riot | Bẫy continuous | 650 | 450 | -31% | Lá tech đối xứng (−31%); giữ. Lưu ý: ai kích hoạt hiệu ứng thì người đó tung xu, nên "Thuật Toán Đề Xuất" (BR-18) cho phe Brainrot chọn mặt ngửa cho hiệu ứng của mình — lệch về phía người có lá đó, chấp nhận. | 450 | -31% | RẤT YẾU |
| LL13 | Rengar Nhảy Từ Bụi | Q L4 | 2500 | 2535 | +1% | — | 2535 | +1% | ổn |
| LL14 | Server Việt Nam | Phép continuous | 650 | 450 | -31% | Lá tech (−31%) khắc bộ đánh nhiều lần (Hội AE, Darius, Star Platinum); giữ. | 450 | -31% | RẤT YẾU |
| LL15 | gg ez | Bẫy normal | 550 | 420 | -24% | Hơi yếu (−24%): 500, hoặc 1000 nếu lần phá thứ 2+; giữ. | 420 | -24% | yếu |
| LL16 | Cướp Baron Bằng Q | Phép quickplay | 450 | 530 | +18% | +18%: Phép Nhanh phá quái lớn có điều kiện; chấp nhận. Nếu cần siết: +500 chỉ tới hết lượt. | 530 | +18% | mạnh |
| LL17 | Mua Mắt Đi! | Bẫy continuous | 650 | 400 | -38% | Lá tech (−38%) khắc Gank / Lật (500BRO); giữ. | 400 | -38% | RẤT YẾU |
| LL18 | Lee Sin Đá Ngược | Q L4 | 2500 | 2538 | +2% | — | 2538 | +2% | ổn |
| LL19 | PENTA KILL | Phép normal | 500 | 165 | -67% | Không quá mạnh (−67%): khi đã phá 3 quái bằng chiến đấu thì đối thủ thường còn ít quái; là lá kết thúc hoành tráng. Ghép Darius (LL20: phá 3 trong 1 lượt) là đường dùng chính, vẫn cần đối thủ có ≥4 quái mới đáng. Giữ. | 165 | -67% | RẤT YẾU |
| LL20 | Darius Úp Rổ | Q L6 | 3400 | 3700 | +9% | +9%. Tế được bằng Token Lính rẻ (LL1), nên ra sân sớm; ổn khi Token Lính chỉ tế cho quái LoL. | 3700 | +9% | ổn |
| LL21 | Katarina Mains | Q L4 | 2500 | 2350 | -6% | — | 2350 | -6% | ổn |
| LL22 | Yuumi Bám Đồng Đội | Q L1 | 700 | 550 | -21% | Hơi yếu (−21%) vì ngân sách 1 sao nhỏ; lá trang bị dùng lại được, giữ. | 550 | -21% | yếu |
| LL-E1 | Faker, Quỷ Vương Bất Tử | Link-3 | 3300 | 3250 | -2% | — | 3250 | -2% | ổn |
| LL-E2 | Đội Hình Năm Vai | Link-5 | 5500 | 4050 | -26% | Ngân sách Link-5 tự đặt 5500 (bảng LINK chỉ tới Link-4). −26%: cần đủ 5 vai, khó gọi; giữ, theo dõi. | 4050 | -26% | yếu |
| LL-E3 | Rồng Ngàn Tuổi | Link-2 | 2200 | 2570 | +17% | Link-2 vừa cho 2 Vàng vừa đốt thêm mỗi đòn (+17%). ATK 2000 → 1800. | 2370 | +8% | ổn |
| LL-E4 | Baron Nashor | Link-4 | 4400 | 5138 | +17% | Gọi ra là 3 Token 1300 ATK đánh thẳng (3900) cộng chính Baron 3000 = gần 7000 sát thương trong 1 lượt, từ 1 lần Link (+17% trên giấy nhưng là đòn kết liễu). Token +1000 → **+500** ATK, và lượt Baron được triệu hồi thì Baron không tấn công. | 4508 | +2% | ổn |
| LL-E5 | Cúp Summoner | Link-4 | 4400 | 3890 | -12% | — | 3890 | -12% | ổn |

<details><summary>Chi tiết giá Mở rộng 30 — Hệ League of Legends</summary>

- **LL1** 1 Token Lính ×3 (1 Token Lính mỗi Standby) +750; tế 1 Token đổi 1 Vàng +0
- **LL2** 1000/800 · đốt 300 ×2 (lần đầu mỗi lượt đối thủ tấn công) +360; không bị chọn tấn công khi có quái khác +300
- **LL3** 1900/1000 · +1200 ATK lâu dài ×0.7 (+200/quái trong mộ, ~6 quái) +588
- **LL4** 1800/1200 · vô hiệu hiệu ứng nhắm nó + đốt 500 ×0.9 (1 lần/lượt, khi bị nhắm) +594
- **LL5** đổi cả sân lấy bốc tới 3 + miễn sát thương 1 lượt ×0.6 (chỉ khi đang thua) +360
- **LL6** gọi 1 jungle úp từ bộ / hồi LP bằng sát thương +450
- **LL7** đốt 100 ×9 (~3 lần kích hoạt × 3 lượt) +540; tag chéo +50
- **LL8** 1200/1600 · ép đánh 1 quái + vô hiệu nó 1 lượt ×1.5 +825; trượt thì về thủ -50
- **LL9** 2100/1500 · đốt 400 ×1.5 (200 × ~2 quái khác của đối thủ, khi tấn công) +360
- **LL10** 1600/1000 · đốt 300 ×1.5 (khi tấn công) +270; bị nhắm tấn công: về tay (né) +300
- **LL11** -1 Vàng -150; +300 ATK lâu dài +210; hồi 300 LP ×1.5 +113
- **LL12** ½ vô hiệu hiệu ứng quái đầu tiên mỗi lượt, cả hai bên +450
- **LL13** 1700/800 · Gank +800 thay +500 ×0.45 +135; phá xong lặn lại thế úp (gank tiếp) +300
- **LL14** đối thủ tối đa 2 đòn mỗi Battle Phase +400; tag chéo +50
- **LL15** đốt 700 +420
- **LL16** phá 1 lá ×0.6 (chỉ quái ≥2500 ATK) +330; quái LoL +500 tới hết lượt kế của bạn +200
- **LL17** xem quái úp đối thủ +200; quái lật trong Battle Phase không nhận ATK cộng thêm +200
- **LL18** 1600/1200 · trả 1 lá về tay ×0.75 (chỉ lượt đã Gank, 1 lần/lượt) +338
- **LL19** phá mọi quái đối thủ ×0.15 (đã phá ≥3 quái bằng chiến đấu trong lượt) +165
- **LL20** 2400/1600 · phá quái thì đánh thêm, tối đa 2 lần +500
- **LL21** 1700/900 · reset: về tay rồi gọi lại khi quái đối thủ bị phá (né) +200
- **LL22** +500 ATK lâu dài +350; về tay khi đồng đội rời sân +100; tag chéo +100
- **LL-E1** 2600/LINK · không bị phá bởi hiệu ứng +400; không bị phá do chiến đấu 1 lần/lượt +250
- **LL-E2** 3500/LINK · quái LoL được chỉ tới +500 +400; bỏ 3 Vàng: phá 1 lá ×1.5 +150
- **LL-E3** 2000/LINK · 2 Vàng +300; đốt 300 ×1.5 (quái LoL gây sát thương chiến đấu) +270
- **LL-E4** 3000/LINK · 2 Token Lính +500; 3 Token 1300 ATK đánh thẳng (~3900) ×0.7 +1638
- **LL-E5** 3000/LINK · bốc 1/vai khác nhau trong mộ, tối đa 3 (~2) +800; không bị chọn làm mục tiêu ×0.3 +90

</details>

## Mở rộng 29 — Hệ Murica

| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |
|---|---|---|---|---|---|---|---|---|---|
| US1 | 'MURICA | Q L4 | 2500 | 2750 | +10% | — | 2750 | +10% | ổn |
| US2 | Tiếng Thét Đại Bàng Hói | Q L3 | 1900 | 1900 | 0% | — | 1900 | 0% | ổn |
| US3 | Đại Bàng Hói Kêu Thật (Chíp Chíp) | Q L4 | 2500 | 2300 | -8% | — | 2300 | -8% | ổn |
| US4 | What The Hell Is A Kilometer | Q L4 | 2500 | 2650 | +6% | — | 2650 | +6% | ổn |
| US5 | Dùng Chuối Để So Sánh | Q L1 | 700 | 1050 | +50% | Tuner 1 sao tính là 1–4 sao cho **mọi** Synchro: hệ nào cũng ghép vào được (Toang, Mèo, F1, HoYoverse…) (+50%). Chỉ đổi Level khi làm nguyên liệu cho Synchro `murica`. Vẫn +29% vì ngân sách 1 sao nhỏ; chấp nhận khi đã khoá vào hệ. | 900 | +29% | mạnh |
| US6 | Florida Man | Q L4 | 2500 | 2606 | +4% | +4%: ổn trung bình. Nhưng mặt 3 cướp quái tới End Phase lặp lỗi "Trà xanh": thêm "quái cướp được không bị tế, không làm nguyên liệu". | 2606 | +4% | ổn |
| US7 | Yeehaw! 🤠 | Q L4 | 2500 | 2700 | +8% | — | 2700 | +8% | ổn |
| US8 | Uncle Sam: I WANT YOU | Q L4 | 2500 | 2370 | -5% | — | 2370 | -5% | ổn |
| US9 | FREEDOM! | Phép quickplay | 450 | 533 | +18% | +18%: chấp nhận. Mạnh hơn "Giải Trừ Cấm Bài" (PN24, phá 1 Duy trì, ~−2%) nhờ vế Sân + bốc, nhưng chỉ đánh Duy trì/Sân. | 533 | +18% | mạnh |
| US10 | Đơn Vị Tự Do | Phép quickplay | 450 | 600 | +33% | Đổi Đơn Vị 2 quái (của mình ×1,6, của đối thủ ÷1,6) lật mọi trận chiến (+33%). Thêm: nhận 1 Hoá Đơn. | 420 | -7% | ổn |
| US11 | Ngày 4 Tháng 7 | Phép field | 650 | 870 | +34% | Phép Sân ba vế (+34%). Bỏ vế +300 ATK. | 630 | -3% | ổn |
| US12 | Mọi Thứ Đều To Hơn Ở Texas | Phép continuous | 650 | 410 | -37% | Yếu (−37%). +300/+300 → +500/+500. | 650 | 0% | ổn |
| US13 | Hoá Đơn Viện Phí | Phép normal | 500 | 30 | -94% | Trên giấy hoà vốn (−94%): hồi 3000 rồi trả lại ~2900 qua Hoá Đơn. Thành hồi máu miễn phí khi có US19 hoặc US-E5; chỉ là hồi máu nên chấp nhận. | 30 | -94% | RẤT YẾU |
| US14 | Bữa Sáng Kiểu Mỹ | Phép normal | 500 | 440 | -12% | Một mình ổn (−12%), nhưng khi "Đồng Hồ Nợ Quốc Gia" (US-E5) đang ở sân thì Hoá Đơn không mất LP → bốc 2 miễn phí, đào bài cho bộ Phong Ấn. Mỗi lượt 1 lá có tên này. | 440 | -12% | ổn |
| US15 | Quẹt Thẻ Ở Walmart | Phép normal | 500 | 270 | -46% | Yếu (−46%): tìm 1 lá đã có "1 lá/lượt" mà còn thêm nợ. Bỏ vế nhận Hoá Đơn. | 450 | -10% | ổn |
| US16 | Burger King Foot Lettuce | Phép quickplay | 450 | 540 | +20% | +20%: lá tech chống Extra Deck; chấp nhận. | 540 | +20% | mạnh |
| US17 | Storm Area 51: Họ Không Thể Cản Tất Cả Chúng Ta | Phép normal | 500 | 835 | +67% | +2 thân quái từ 1 lá (+67%), cùng khuôn "Tập hợp anh em". Thêm: lượt này Extra Deck chỉ ra Synchro `murica`, và nhận 1 Hoá Đơn. | 555 | +11% | ổn |
| US18 | Quần Đùi Cờ Mỹ | Phép equip | 500 | 165 | -67% | Yếu (−67%) với hệ thường. Với bộ Phong Ấn: lấy lại mảnh đối thủ đã ép bỏ (Còn cái nịt…) — giảm cách khắc chế. Chấp nhận vì tốn 2 Hoá Đơn và lá phải vào mộ; theo dõi. | 165 | -67% | RẤT YẾU |
| US19 | Đảo Nợ Là Stonks | Phép normal | 500 | 690 | +38% | Xoá sạch nợ biến US13/US14/US21 thành miễn phí (+38%). 1 bản/bộ. Giữ hiệu ứng; +38% chấp nhận khi chỉ 1 bản. | 690 | +38% | RẤT MẠNH |
| US20 | Cho Tôi Gặp Quản Lý! | Bẫy counter | 500 | 210 | -58% | Bản đã áp giữ chi phí **3** Hoá Đơn theo dedup 118 → −58%: 3 Hoá Đơn ≈ −1800 LP trả dần, quá đắt cho 1 lần vô hiệu. Hạ xuống **2** Hoá Đơn (−22%; 1 Hoá Đơn là +14%). | 390 | -22% | yếu |
| US21 | Đừng Gọi Xe Cứu Thương! | Bẫy normal | 550 | -90 | -116% | Âm giá trị (−116%): 3 Hoá Đơn đắt hơn cả việc hồi sinh. 3 → 1 Hoá Đơn. Vẫn −51%; lá hồi sinh có chi phí, giữ. | 270 | -51% | RẤT YẾU |
| US22 | Bạn Muốn Tip Bao Nhiêu? | Bẫy continuous | 650 | 750 | +15% | — | 750 | +15% | ổn |
| US-E1 | Đại Bàng Tự Do | Synchro L8 | 4250 | 5705 | +34% | Synchro chung (1 Tuner + 1 quái) mà dọn sạch Duy trì/Sân + miễn khoá + vô hiệu Bẫy (+34%); là lá khắc Ai Hỏi quá mạnh. FREEDOM! tối đa 2 lá; bỏ vế miễn khoá; 3000/2500 → 2700/2200. Vẫn +17%: boss của hệ. | 4955 | +17% | mạnh |
| US-E2 | Touchdown! Super Bowl | Synchro L7 | 3740 | 4905 | +31% | Xuyên giáp + đốt 600 mỗi đòn + chặn Battle Phase đối thủ (+31%). ATK 2400; +600 → +300; vế kết thúc Battle Phase nhận **2** Hoá Đơn. | 4255 | +14% | ổn |
| US-E3 | Grimace Shake | Synchro L4 | 2210 | 2950 | +33% | Synchro 4 sao hai hiệu ứng (+33%). 1800/1000 → 1400/800. | 2450 | +11% | ổn |
| US-E4 | Họ Không Thể Cản Tất Cả Chúng Ta | Link-3 | 3300 | 3080 | -7% | — | 3080 | -7% | ổn |
| US-E5 | Đồng Hồ Nợ Quốc Gia | Synchro L10 (3 ng.liệu) | 5355 | 4875 | -9% | ATK = 2000 + 300 × Hoá Đơn, không trần (tính TB 3500 với ~5 HĐ; US13 + US14 là 6 HĐ → 3800, dễ lên 5000+). Trần: tối đa +3000 (10 Hoá Đơn); vế rời sân mất tối đa 3000 LP. −9% trên giấy; trần để chặn ATK vô hạn và cú tự sát LP khi bị gỡ. | 4875 | -9% | ổn |

<details><summary>Chi tiết giá Mở rộng 29 — Hệ Murica</summary>

- **US1** 1700/1000 · tìm 1 lá từ bộ +450; miễn bị chọn bởi Phép/Bẫy Duy trì +100
- **US2** 1200/600 · gọi thêm 1 quái từ tay +350; tên tính là "Diều Hâu Đuôi Đỏ" +50
- **US3** 800/1600 · +1600 ATK lâu dài ×0.5 (ATK gốc 2400 khi có US2) +560; +500 ATK lâu dài ×0.4 (Synchro Gió dùng lá này) +140
- **US4** 1600/1200 · Đổi Đơn Vị 1 quái (×1,6 hoặc ÷1,6 tới hết lượt) ×1.5 +450
- **US5** 300/300 · Tuner tính là 1–4 sao cho mọi Synchro +300; Đổi Đơn Vị 1 quái (×1,6 hoặc ÷1,6 tới hết lượt) +300
- **US6** 1500/1500 · xúc xắc mỗi Standby (trung bình 6 mặt) ×1.5 +356
- **US7** 1600/1300 · khoá 1 quái đối thủ ở thế thủ 2 lượt ×1.5 +450
- **US8** 1400/1400 · gọi 1 quái ≤4 sao từ mộ bất kỳ (vô hiệu, thế thủ) +450; 1 Hoá Đơn -180
- **US9** FREEDOM! (phá 1 Phép/Bẫy Duy trì hoặc Sân; đang khoá bạn thì bốc 1) +410; FREEDOM! (phá 1 Phép/Bẫy Duy trì hoặc Sân; đang khoá bạn thì bốc 1) ×0.3 (thêm 1 lần nếu có quái murica Gió) +123
- **US10** Đổi Đơn Vị 1 quái (×1,6 hoặc ÷1,6 tới hết lượt) +300; Đổi Đơn Vị 1 quái (×1,6 hoặc ÷1,6 tới hết lượt) +300
- **US11** +300 ATK cho cả hệ +240; đốt 300 ×1.5 +270; bốc 1 ×0.8999999999999999 (khi lá murica phá Phép/Bẫy đối thủ) +360
- **US12** +1 Level (đổi phép tính Synchro) +50; +450 ATK cho cả hệ +360
- **US13** hồi 3000 LP +750; 4 Hoá Đơn -720
- **US14** bốc 2 +800; 2 Hoá Đơn -360
- **US15** tìm 1 lá từ bộ +450; 1 Hoá Đơn -180
- **US16** +800 ATK tới hết lượt +240; cấm làm nguyên liệu / vật tế 2 lượt +300
- **US17** gọi 2 quái murica từ tay +700; hồi sinh 1 ×0.3 (có Naruto run) +135
- **US18** +500 ATK lâu dài +350; lấy 1 lá từ mộ/Extra ×0.5 (lấy lại lá "Kẻ Nhảy Múa") +175; 2 Hoá Đơn -360
- **US19** xoá mọi Hoá Đơn (~3) +540; Stonks +counter / hồi 200 mỗi Hoá Đơn +150
- **US20** vô hiệu 1 hiệu ứng bất kỳ +750; 3 Hoá Đơn -540
- **US21** hồi sinh 1 +450; 3 Hoá Đơn -540
- **US22** đối thủ trả 500 LP mỗi Phép (hoặc bị vô hiệu) ×6 (~2 Phép/lượt × 3 lượt) +750
- **US-E1** 3000/2500 · FREEDOM! mọi Duy trì/Sân đối thủ (~1.5) +825; miễn hiệu ứng "không thể tấn công/kích hoạt/triệu hồi" +300; 1 Hoá Đơn: vô hiệu 1 Bẫy ×1.5 +330
- **US-E2** 2600/2000 · xuyên thủ +200; đánh trúng: +600 (+xu 100) ×1.5 +585; Nhanh lượt đối thủ: kết thúc Battle Phase, hai bên bốc 1, 1 Hoá Đơn +520
- **US-E3** 1800/1000 · lấy 1 lá từ mộ/Extra +350; bị phá: úp 1 quái đối thủ +300
- **US-E4** 2300/LINK · quái được chỉ tới miễn mục tiêu đối thủ ×1.5 +450; +1000 và miễn phá bởi hiệu ứng (có Naruto run) ×0.3 +330
- **US-E5** 3500/2500 · Hoá Đơn không mất LP khi lá này ở sân (~5 HĐ × 2 lượt) +500; rời sân: mất 500/Hoá Đơn ×0.6 -375

</details>

## Tổng hợp

| Nhóm | Số lá | Lệch TB hiện tại | Ngoài ±15% (gốc → hiện tại) | Lá đã chỉnh |
|---|---|---|---|---|
| Brainrot | 32 | 0% | 10 → 6 | 6 |
| Mèo Meme | 25 | +9% | 14 → 3 | 12 |
| Sinh Viên | 25 | 0% | 7 → 5 | 3 |
| Tổng Tài | 25 | +2% | 12 → 4 | 11 |
| Bổ sung hệ cũ (expansion-01 §10) | 22 | -1% | 6 → 3 | 7 |
| Liên kết chéo mới (expansion-01 §10b) | 5 | +6% | 1 → 1 | 1 |
| Mở rộng 02 (PN) | 31 | -7% | 19 → 10 | 13 |
| Mở rộng 03 — nhân vật có bản quyền (CP) | 21 | +6% | 12 → 6 | 10 |
| Mở rộng 03 — người thật (RP) và concert (CQ) | 11 | -12% | 7 → 5 | 5 |
| Mở rộng 04 — Túi Thần Kỳ (Doraemon) | 13 | +3% | 5 → 3 | 4 |
| Mở rộng 04 — nhân vật có bản quyền đợt 2 (CP22–CP48) | 27 | -8% | 17 → 8 | 11 |
| Mở rộng 05 — trend cuối 11/2026 (TN) | 14 | -3% | 9 → 2 | 9 |
| Mở rộng 06 — Pinterest (PT) | 27 | -5% | 13 → 6 | 10 |
| Mở rộng 07 — Bộ Tộc Mixi | 25 | -7% | 11 → 5 | 6 |
| Mở rộng 07 — CKG (Chicken Gang) | 25 | -5% | 13 → 8 | 6 |
| Mở rộng 07 — PT28–PT29 | 2 | +3% | 0 → 0 | 0 |
| Mở rộng 09 — Vocaloid | 28 | +2% | 18 → 6 | 14 |
| Mở rộng 07 — Hệ Ngọt (NG, làm lại 87207a4) | 28 | -20% | 24 → 19 | 8 |
| Mở rộng 08 — Hệ F1 | 26 | -3% | 15 → 11 | 6 |
| Mở rộng 13 — Hệ JoJo | 28 | -5% | 10 → 7 | 6 |
| Mở rộng 10 — Hệ Chiikawa | 25 | +1% | 13 → 4 | 10 |
| Mở rộng 11 — Hệ Project Sekai | 36 | +1% | 11 → 2 | 12 |
| Mở rộng 12 — Hệ Đấu Đồ (DD) | 25 | 0% | 12 → 7 | 8 |
| Mở rộng 12 — lá lẻ meme Trung Quốc (CN) | 8 | -17% | 6 → 5 | 1 |
| Mở rộng 15 — Hệ One Piece | 28 | +7% | 11 → 5 | 10 |
| Mở rộng 17 — Hệ VTuber | 27 | -2% | 13 → 5 | 12 |
| Mở rộng 08 — Hệ F1 (bổ sung F1-22…30) | 9 | -22% | 6 → 5 | 3 |
| Mở rộng 14 — Hệ 500BRO | 27 | -11% | 17 → 13 | 7 |
| Mở rộng 16 — Hệ ACN | 27 | -2% | 13 → 6 | 9 |
| Mở rộng 18 — Hệ Genshin | 32 | -1% | 7 → 4 | 5 |
| Mở rộng 19 — Hệ HoYoverse | 27 | +1% | 6 → 4 | 7 |
| Mở rộng 20 — Hệ Lướt Reels | 27 | -5% | 12 → 10 | 3 |
| Mở rộng 21 — Hệ Bóng Đá Việt | 25 | -10% | 12 → 7 | 7 |
| Mở rộng 15 — Hệ One Piece (đợt 2: OP24–OP30) | 7 | -3% | 5 → 2 | 4 |
| Mở rộng 26 — Hệ Thỏ Bảy Màu | 27 | -4% | 11 → 6 | 9 |
| Mở rộng 22 — Hệ Pokémon | 26 | -6% | 11 → 8 | 8 |
| Mở rộng 09 — Vocaloid (đợt 2: VC24–VC32) | 9 | -8% | 5 → 2 | 4 |
| Mở rộng 10 — Chiikawa (đợt 2: CW21–CW26) | 6 | -9% | 5 → 3 | 3 |
| Mở rộng 19 — HoYoverse (đợt 2: HY23–HY29) | 7 | -5% | 2 → 1 | 1 |
| Mở rộng CE1 — lá vá cho các hệ | 54 | -6% | 23 → 12 | 13 |
| Mở rộng 27 — Hệ Minecraft & Roblox | 27 | -4% | 16 → 6 | 12 |
| Mở rộng 28 — Hệ AI & Công Nghệ | 26 | -6% | 11 → 7 | 8 |
| Mở rộng 16 — Hệ ACN (đợt 2: ACN23–30) | 8 | -5% | 2 → 3 | 1 |
| Mở rộng 20 — Hệ Lướt Reels (đợt 2: RL23–30) | 8 | -25% | 7 → 6 | 1 |
| Mở rộng 25 — Hệ Giới Streamer Việt | 25 | -14% | 12 → 10 | 11 |
| Mở rộng 14 — Hệ 500BRO (đợt 2: 5B23–5B29, 5B-E6) | 8 | -16% | 5 → 4 | 3 |
| Mở rộng 32 — Hệ Minecraft (MN) | 26 | -9% | 10 → 7 | 7 |
| Mở rộng 31 — Hệ CS | 25 | -9% | 12 → 7 | 8 |
| Mở rộng 23 — Hệ Hallyu | 25 | -3% | 12 → 9 | 5 |
| Mở rộng 12 — Hệ Đấu Đồ (đợt 2: DD21–DD28) | 8 | -11% | 4 → 4 | 2 |
| Mở rộng 24 — Hệ Naruto | 27 | -10% | 13 → 6 | 11 |
| Mở rộng 13 — Hệ JoJo (đợt 2: JJ24–JJ31, JJ-E6) | 9 | -9% | 4 → 4 | 0 |
| Mở rộng 30 — Hệ League of Legends | 27 | -10% | 14 → 11 | 7 |
| Mở rộng 29 — Hệ Murica | 27 | -3% | 16 → 9 | 14 |

Tổng: 1175 lá.
