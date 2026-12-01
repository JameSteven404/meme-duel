# Meta v1 — lượt cân bằng toàn kho

Ngày 2026-12-01. Kho bài **đã đóng băng**: 1341 lá, gồm 166 lá v1 (`docs/card-list-v1.md`) và 1175 lá mở rộng (`docs/cards/expansion-*.md`).

**Cách làm:**
- Mọi lá được chấm lại theo chữ hiện tại, dùng chung một bảng giá (`budget.md`).
- Ở 5 nhóm file mở rộng, 419 mục chấm đã cũ (đề xuất đã áp, phiên dedup sửa chữ). Các mục này đã được gộp lại cho khớp với lá.
- Tier dưới đây là **phân tích tĩnh**: tốc độ ra đòn, độ bền sau khi bị quét sân, khả năng tương tác ở lượt đối thủ. Mô phỏng bot đấu bot lần 1 ở mục 6 mới phủ 4 bộ v1 và chưa có Extra Deck, nên chỉ dùng để tham khảo.

Điểm từng lá: `scores-v1.md` và `scores-expansion.md`. Cột **Chờ áp** là các đề xuất của lượt này, đã gửi cho phiên sở hữu từng file theo `docs/cards/NUMBERS.md`.

## 1. Tier list

Thang 1–5 cho tốc độ / độ bền / tương tác. Không hệ nào lên **S** (đè mọi hệ); đây là dấu hiệu tốt.

| Tier | Hệ | Tốc độ | Độ bền | Tương tác | Vì sao |
|---|---|---|---|---|---|
| **A** | Brainrot | 4 | 3 | 3 | Dung hợp tiếp xúc mỗi lượt không tốn phép. "Thuật Toán Đề Xuất" biến Bombardiro thành phá 2 chắc chắn. |
| A | Mèo Meme | 3 | 4 | 4 | Tự loại bỏ tạm để né, có 3 lá vô hiệu ở lượt đối thủ, thêm Mèo Chín Mạng. |
| A | Vocaloid | 4 | 4 | 2 | Pendulum Summon đông, dùng Nhịp để gọi thêm hoặc phá bài. |
| A | Project Sekai | 4 | 3 | 3 | Virtual Singer làm Tuner, ra Synchro vô hiệu (PJ-E5) rất nhanh. |
| A | ACN | 3 | 3 | 4 | Có Điểm thay vật tế Nghi lễ, nhiều tương tác ở lượt đối thủ. ACN19 dọn sân (1 bản). |
| A | Hệ Khối (Minecraft 27 + 32) | 3 | 4 | 3 | Khoáng và Token tự sinh mỗi lượt, Dung hợp Khối mỗi lượt, có khoá dài 2b2t + MN-E4. |
| A | Naruto | 3 | 3 | 4 | Dung hợp tốc độ Quick ngay trong lượt đối thủ; Kurama phá 1 lá mỗi lượt. |
| A | Murica | 4 | 3 | 4 | Synchro nhanh, FREEDOM! phá khoá, dùng Hoá Đơn để mua trước trả sau. |
| A− | Lướt Reels | 4 | 3 | 2 | Lướt 2–3 lá mỗi lượt, quái tự nhảy ra sân; đổi lại bộ phải có ~50% lá Reels. |
| B+ | AI & Công Nghệ | 3 | 3 | 4 | Xyz nạp nguyên liệu từ mộ đối thủ; AT4 + Neuro-sama vô hiệu không tốn gì. |
| B+ | Toang (v1) | 3 | 4 | 2 | Synchro + hồi sinh, mộ là tài nguyên; sau v1.1 vẫn ổn định. |
| B+ | Hội Anh Em (v1) | 4 | 2 | 2 | Gọi đông ra Xyz; được nhiều lá ngoài hệ nuôi (CKG10, I Have Two Sides, Hilichurl, Token OP5). |
| **B** | Ai Hỏi (v1) | 2 | 3 | 4 | Khoá Phép, triệu hồi và mộ; chậm ra đòn. |
| B | Lật Kèo (v1) | 3 | 4 | 3 | Pendulum quay lại từ Extra Deck, phản sát thương; "Đổi trắng thay đen" chỉ 1 bản. |
| B | Sinh Viên | 2 | 3 | 3 | Bền, có Thạc Sĩ vô hiệu ở End Phase đối thủ; cần 2–3 lượt. |
| B | Tổng Tài | 3 | 2 | 2 | Cú swing lớn nhưng mỗi lượt chỉ ra 1–2 quái, ít tương tác. |
| B | Bộ Tộc Mixi | 3 | 3 | 3 | Ổn định nhưng Donate tích chậm. |
| B | CKG | 4 | 2 | 2 | Kết liễu nhanh, ít bảo vệ. |
| B | F1 | 3 | 3 | 3 | Lốp và DRS là trang bị, dễ bị gỡ. |
| B | JoJo | 3 | 3 | 4 | Dừng thời gian có trần 4000; JJ-E2 chỉ đánh 2 đòn. |
| B | Chiikawa | 3 | 4 | 2 | Bền, nhiều tài nguyên, sát thương thấp. |
| B | Đấu Đồ | 3 | 4 | 4 | Nhiều phản ứng, nhưng "rep cuối" khó kiểm soát. |
| B | One Piece | 3 | 3 | 2 | Lên Gear 5 mất 2–3 lượt, dễ bị cắt ở Gear Second. |
| B | VTuber | 3 | 4 | 2 | Sân rộng, ít tương tác. |
| B | Genshin | 3 | 3 | 2 | Archon mạnh nhưng [C4]/[C6] khó giữ. |
| B | HoYoverse | 3 | 3 | 3 | Synchro + Sức Bền, đều. |
| B | Thỏ Bảy Màu | 2 | 3 | 4 | Bẫy Phản nuôi Like; chậm, sát thương thấp. |
| B | Pokémon | 3 | 2 | 3 | Tiến hoá Nghi lễ nhanh, hồi phục kém. |
| B | CS | 3 | 2 | 3 | Phải tích Tiền, đòn kết liễu dễ đoán. |
| B | Hallyu | 2 | 3 | 3 | Comeback! leo hạng mất 3 lượt. |
| B | League of Legends | 3 | 3 | 2 | Sân ổn, gần như không phản ứng ở lượt đối thủ. |
| B− | Cà Khịa (v1) | 3 | 2 | 2 | Đốt máu đã có trần (v1.1); Dung hợp cần nhiều nguyên liệu. |
| **C+** | 500BRO | 2 | 3 | 3 | Lá Lật phải đợi 1 lượt, đối thủ gỡ C4 bằng 500 LP. Mạnh khi gặp CKG (~55%). |
| C | Ngọt | 2 | 3 | 2 | Trung bình −20%, yếu nhất kho; Album chủ yếu để đếm → **đề xuất buff Album**. |
| C | Giới Streamer Việt | 2 | 2 | 2 | Gemini tốn nhịp, Extra Deck khó gọi. |
| C | Bóng Đá Việt | 2 | 2 | 3 | Đường thắng chậm, ít tìm bài. |
| C | Doraemon, Triều Đình (gói nhỏ) | 2 | 2 | 1–2 | 13 lá và 5 lá: là gói phụ, cố ý không đủ thân quái cho bộ riêng. |
| C | Bộ Phong Ấn (6 mảnh) | — | — | — | Thắng ~4.6% khi thấy 25 lá; các lá đào bài đã bị giới hạn (`analysis.md`). |

**Khoảng cách A–C** lớn nhất ở Ngọt và Streamer Việt. Các hệ C khác (500BRO, Bóng Đá) có bài khắc rõ ràng (500BRO khắc CKG), nên giữ nguyên.

## 2. Banlist và giới hạn số bản

Với các lá dùng chung quá tốt, ưu tiên giới hạn số bản thay vì sửa hiệu ứng. Không cấm hẳn lá nào.

| Lá | Hệ / file | Giới hạn | Lý do |
|---|---|---|---|
| Ký Séc (TT-15) | Tổng Tài, exp-01 | **1** | Phép Nhanh trả 500 LP phá 1 lá, không cần quái Tổng Tài. Mọi bộ đều muốn có. |
| Mã Đề Thách Đố (SV-19) | Sinh Viên, exp-01 | **1** | Floodgate chung. Dùng cùng Tắt Bình Luận + Cấm Sủa Bậy là khoá cứng bộ combo. |
| Tắt Bình Luận (N3) | Trung lập, exp-01 | **1** | Như trên. |
| Cấm Sủa Bậy (PN6) | Trung lập, exp-02 | **1** | Như trên. |
| Giường Nổ Trong Nether (MN10) | Hệ Khối, exp-32 | **1** | Dọn sân bộ token/gọi đông. Trên lá đã ghi sẵn "1 bản" từ trước. |
| Mèo Ngồi Lên Laptop (MEO-10) | Mèo, exp-01 | **2** | Hand trap chặn bốc/tìm bài, không cần Mèo. |
| Comeback! (HL12) | Hallyu, exp-23 | **2** | +30%, lá không thể thiếu của hệ. |
| Live! (PJ18) | Project Sekai, exp-11 | **2** | +20%, gọi 2 quái, có 1 Tuner từ bộ. |
| Duang~ (DD13) | Đấu Đồ, exp-12 | **2** | +29%. |
| SV-12 | Sinh Viên, exp-01 | **2** | +22%, máy tạo Tín chỉ. |
| *(đã có)* Đổi trắng thay đen, Tuyệt đối điện ảnh, Gọi đồng bọn, Phiên chợ đông | v1 | 1 | Giữ nguyên từ v1.1. |
| *(đã có)* ACN19, US19, TT-12, Chiến Tranh Meme, Cân Bằng Hoàn Hảo | mở rộng | 1 | Giữ nguyên. |

## 3. Combo chéo hệ quá mạnh

| Combo | Vấn đề | Cách sửa (Chờ áp) |
|---|---|---|
| GS11 (ATK thành 0) + Poké Ball (PK11) | Bắt vĩnh viễn được bất kỳ boss nào trong lượt đó. | PK11: chỉ chọn quái từ 7 sao trở xuống, không phải Xyz/Link. |
| "Của Mày Là Của Tao" (DO4) + Hợp Đồng Hôn Nhân | Cướp luôn Phép đang mượn quái, nên giữ quái đó mãi. | DO4: không chọn được lá đang chiếm quyền điều khiển một quái. |
| Synchro chung US-E1 / US-E2 / US-E3, F1-E2 | Chỉ cần "1 Tuner + 1+ quái", nên mọi bộ có Tuner đều lấy được. | US-E1 hạ ATK còn 2500 (đã đề xuất). Phần còn lại ở mức ngân sách: theo dõi, không sửa. |
| 2b2t (MN16) + MN-E4 | Khoá dài: đối thủ trả bằng lá thật, hệ Khối trả bằng Token gần như miễn phí. | MN-E4 đã thành tế 2 Token, chỉ trong Main Phase. Theo dõi khi mô phỏng. |
| CKG10 / I Have Two Sides / Hilichurl (GI17) / Token OP5 → Xyz hạng 3–4 | Nuôi mọi bộ Xyz, nhất là Hội AE. | GI17 hạ chỉ số còn 500/400 (đã đề xuất); các lá còn lại theo dõi. |
| AT4 + Neuro-sama (VT18) | Vô hiệu 1 quái mỗi lượt không tốn gì. | Cần 2 lá của 2 hệ, chấp nhận. |

Đã kiểm tra lại và không còn lỗi kiểu "Trà xanh" (quái cướp được đem làm nguyên liệu/vật tế để xoá vĩnh viễn) trong kho hiện tại.

## 4. Lá yếu không ai dùng

Đa số là **lá tech có chủ đích**: điểm thấp trên giấy, mạnh khi gặp đúng đối thủ. Ví dụ VT22 Unicorn, CK-19 Cà khịa đến cùng, Q6 Rickroll, MN10, PK12, HL17/18, LL12/14. Giữ nguyên.

Lá yếu thật nên xem lại nếu có lượt sau: CE1-SV4 (−56%), CE1-CKG2 (−62%), GS6 (−38%), US13 (hoà vốn), NR20 (−63%, khoá có hạn, cố ý), các Dung hợp 3–5 nguyên liệu (GS-E1, BR-E4, NG-E5), vì công thức chấm làm chúng trông yếu nhưng thật ra chúng rất khó gọi.

## 5. Đề xuất của lượt này

**Trạng thái: 64/64 đã áp** (cùng ngày). Commit: 64ff42d (500BRO), 3c6e088 (ACN), 5e61a51 (Murica), f724c75 (Đấu Đồ + Hallyu), 3e4ea97 (One Piece), 18654c9 (card-expansion-2), 29fecfe (JoJo/Naruto), 3599b9f (card-expansion). Giới hạn bản được viết thống nhất trên lá là "Bộ bài chỉ được có 1 bản lá này." hoặc "Bộ bài chỉ được có tối đa 2 bản lá này." Sau khi áp, Hệ Ngọt lên trung bình −16%, nhưng vẫn ở tier C.

Danh sách đề xuất theo phiên:
- **card-expansion:** BR-16, N3, N9, N21, MEO-10, PN1, PN6, PN7, PN28, CP3, CP15, CP42, RP6, CQ1, DO3, DO4, DO7, PT9, PT11, PT19, NG11, NG12, NG13, NG16, NG19, F1-16, F1-28, F1-E2, SV-12, SV-19, TT-15, TT-16, TT-E3, MN10.
- **card-expansion-2:** VC4, VC6, VC25, CW12, CW22, PJ18, PJ21, GI17, PK2, PK11.
- **card-expansion-3:** DD2, DD4, DD13, DD14, DD23, HL12, HL20.
- **card-expansion-jojo:** JJ18, NR13, NR-E2.
- **card-expansion-onepiece:** OP14, OP15, OP16.
- **card-expansion-acn:** ACN15.
- **card-expansion-500bro:** GS-E3, GS-E5.
- **card-expansion-usa:** US5, US20, US21, US-E1.

Lá v1 không cần đổi số trong lượt này: mọi lá lệch quá ±20% đều đã có lý do ghi trong `scores-v1.md`. Chữ hiệu ứng v1 đã được đánh bóng: thống nhất thuật ngữ triệu hồi, vị trí "1 lần/lượt", và cách gọi tag.

## 6. Mô phỏng bot đấu bot (lần 1)

Chạy bằng `SIM=1 SIM_N=500 npx vitest run tests/balance/_sim.test.ts` (engine của phiên demo-bot, commit 136888a). 500 ván mỗi cặp, hai bên luân phiên đi trước, mất khoảng 10 phút. Kết quả thô ở `sim-v1.json`.

| Bộ mẫu | Tỉ lệ thắng |
|---|---|
| Ai Hỏi | 72.7% |
| Toang | 72.3% |
| Hội Anh Em | 35.2% |
| Cà Khịa | 19.9% |

Theo cặp (bên trái thắng): Ai Hỏi–Cà Khịa 82%, Ai Hỏi–Toang 60%, Ai Hỏi–Hội AE 76%, Toang–Cà Khịa 88%, Hội AE–Cà Khịa 70%, Toang–Hội AE 89%. Không có ván hoà hay kẹt. Trung bình 9–11 lượt mỗi ván.

**Vì sao chưa dùng số này để chỉnh lá:**
- Engine mới chạy được 69/166 lá v1, chưa có lá Pendulum, Link hay Xyz. Quái Fusion và Synchro chưa nạp, nên **Extra Deck của mọi bộ đang rỗng**.
- Cà Khịa (Dung hợp) và Hội AE (Xyz) mất hẳn lối thắng chính, nên đứng cuối là điều dễ đoán. Ai Hỏi và Toang chủ yếu dựa vào lá Main Deck nên ít bị ảnh hưởng.
- Bot tham lam một bước (spec §9 đã lường trước): nó tấn công vào bài úp mà không cân nhắc, và đánh giá quá cao quái chỉ số lớn.

**Lá lệch >10 điểm (thắng khi có trên tay so với khi không thấy):**
- Ai Mượn +43: Bẫy vô hiệu đòn tấn công rồi gọi quái. Bot tấn công vào bài úp nên dính liên tục.
- Vô tri +25.
- Thân chưa mà giỡn +23.
- Gét gô +19.
- Tôi ổn :) +16.
- Hồi sinh +12.
- Hỏi gì nói nấy +11.

Đa số là quái thường chỉ số cao, hoặc lá trừng phạt bot đánh liều. Đó là dấu hiệu của bot đơn giản, chưa phải lá quá mạnh. **Theo dõi Ai Mượn**: nếu bot tốt hơn mà vẫn lệch, giới hạn 2 bản.

Kết luận: chưa đổi lá nào theo mô phỏng. Chạy lại khi engine nạp được lá Extra Deck và lá mở rộng.

### Lần 2

Lần chạy này khác lần 1 ở ba chỗ:
- Bot cân nhắc Phép/Bẫy úp của đối thủ trước khi tấn công (commit 7d3732d).
- `effects-v1.json` dùng trường nguyên liệu của engine (a4f7530): Cà Khịa có 3/5 quái Dung hợp cùng phép "Cà khịa", Toang có 4/5 Synchro cùng Nghi lễ. Ai Hỏi (Link) và Hội AE (Xyz) vẫn chưa có Extra Deck.
- Đã sửa lỗi hand trap kích hoạt được cả khi đang trên sân (860f194).

500 ván mỗi cặp, mất khoảng 15 phút. `sim-v1.json` giờ chứa kết quả lần 2.

| Bộ mẫu | Lần 1 | **Lần 2** |
|---|---|---|
| Hội Anh Em | 35.2% | **66.8%** |
| Cà Khịa | 19.9% | **61.1%** |
| Toang | 72.3% | **42.6%** |
| Ai Hỏi | 72.7% | **29.5%** |

Theo cặp (bên trái thắng): Cà Khịa–Ai Hỏi 79%, Hội AE–Ai Hỏi 78%, Cà Khịa–Toang 69%, Hội AE–Cà Khịa 64%, Toang–Ai Hỏi 55%, Hội AE–Toang 58%. Cà Khịa gặp Ai Hỏi kéo dài trung bình 31 lượt (đốt máu từ từ), các cặp còn lại 12–18 lượt. Không có ván kẹt.

**Đọc kết quả:**
- **Thứ hạng đảo gần như hoàn toàn chỉ vì đổi bot và nạp Extra Deck.** Tỉ lệ thắng lệch tới ±40 điểm giữa hai lần chạy. Vì vậy số liệu này còn phụ thuộc vào bot hơn là vào lá, chưa đủ tin để sửa số.
- Ai Hỏi tụt mạnh: bot không còn tấn công liều vào bài úp, nên Bẫy của Ai Hỏi ít trúng hơn, và hệ vẫn thiếu toàn bộ quái Link. Cần chạy lại khi có Link (kế hoạch 4).
- Hội AE thắng 67% dù không có Xyz: Token và "Ae đâu hết rồi" (+55 điểm khi có trên tay) giữ sân rất tốt trước bot. Đây là lá đáng theo dõi đầu tiên khi có lần chạy có Xyz.
- Bẫy đốt của Cà Khịa ("Làm gì khó coi vậy trời" +46, "Ét ô ét" +38) mạnh vì bot triệu hồi đặc biệt và tấn công nhiều. Hai lá này đã có trần, nên theo dõi chứ chưa sửa.
- Gần như mọi lá Toang đều lệch âm (−12 đến −28) cùng một lúc. Đó là sai lệch do độ dài ván (ván dài thì thấy nhiều lá hơn, và Toang thua ở các ván dài), không phải 13 lá cùng yếu. Phép đo "thắng khi có trên tay" chỉ đáng tin với lá xuất hiện lệch hẳn so với cả bộ.

Kết luận lần 2: vẫn chưa đổi lá. Danh sách theo dõi: Ae đâu hết rồi, Làm gì khó coi vậy trời, Ét ô ét, Ai mượn? (+32, giảm từ +43). Chạy lại khi Ai Hỏi có Link và Hội AE có Xyz, để cả 4 bộ cùng đủ cơ chế.

## 7. Việc còn lại

- **Mô phỏng lần 2** (spec §9): chạy lại `tests/balance/_sim.test.ts` khi engine nạp được quái Extra Deck (Fusion, Synchro, Xyz, Link), Pendulum và lá mở rộng (119 mục còn thiếu ở `engine-gaps.md`).
- Sau khi các phiên áp đề xuất: chạy lại `node docs/balance/score-expansion.mjs`, rồi bỏ "Chờ áp" bằng cách đưa `p` của đề xuất vào thành điểm chính.
