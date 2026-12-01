# Phân tích cân bằng theo hệ — v1 → v1.1

Ngày: 2026-12-01 · Số liệu: `scores-v1.md` · Lý do từng thay đổi: `changelog.md`.
Đây là phân tích bằng tay (chưa có mô phỏng). Ước lượng "tốc độ" giả định tay mở 5 lá, đối thủ không tương tác, bộ 40 lá xây quanh hệ.

## Tổng quan

| Hệ | Lệch TB (gốc → mới) | Lá ngoài ±15% | Tốc độ (lượt của mình để hạ 8000 LP) | Độ bền | Tương tác | Kết luận |
|---|---|---|---|---|---|---|
| Ai Hỏi | −5% → −4% | 10 → 2 | 5–6 (sát thương thấp) | Trung bình: bẫy, Link | **Cao nhất**: 6 lá vô hiệu, khoá mộ, khoá ô | Ổn. Buff nhẹ các bẫy yếu, nerf vô hiệu miễn phí |
| Lật Kèo | **+19%** → +6% | 17 → 4 | 4–5; nhưng có đường thắng đột ngột (đổi LP) | **Cao**: Pendulum quay lại, phản sát thương | Trung bình: phản ứng theo đòn của đối thủ | **Hệ mạnh nhất bản gốc → nerf nhiều nhất** |
| Cà Khịa | +2% → −9% | 11 → 6 | **2–3 (gốc)** → 4 (mới) | Thấp | Thấp (chỉ chặn tấn công) | Điểm từng lá "ổn" nhưng **cộng lại quá nhanh** → nerf đốt máu |
| Toang | −1% → +1% | 12 → 6 | 4–5 | **Cao**: hồi sinh, bốc khi chết | Thấp–trung bình (1 lá vô hiệu) | Ổn; nerf vòng bốc bài, buff lá yếu |
| Hội Anh Em | −2% → −2% | 9 → 6 | 3–4 (nhiều quái, Xyz lớn) | Trung bình | Thấp | Ổn; nerf lặp Xyz trong 1 lượt |
| Trung lập | +4% → +1% | 8 → 2 | — | — | — | Nerf "Thì? :)", Trà xanh, Tôi hỏi |
| Quốc tế | **+15%** → +2% | 10 → 4 | — | — | — | Nhiều lá "bản quốc tế" mạnh hơn lá Việt cùng vai → kéo về |

"Lá ngoài ±15%" còn lại đều có ghi chú giữ (lá trụ, lá tech, lá 1–2 sao có ngân sách nhỏ) trong `scores-v1.md`.

## 1. Ai Hỏi — khoá

- **Tốc độ:** chậm. Sát thương chủ yếu từ quái 1700–2400 ATK và Link-4 3000. Thắng bằng việc đối thủ không làm gì được.
- **Độ bền:** trung bình. "Khum quan tâm" né mục tiêu, "Ai Hỏi – Bộ Trưởng" bảo vệ lá chọn mục tiêu.
- **Tương tác:** mạnh nhất bộ: Bơ đẹp (vô hiệu Phép), Ý kiến hay đấy (vô hiệu triệu hồi), Skill issue (vô hiệu hiệu ứng quái), Tắt thông báo (khoá mộ), Seen không rep, Bộ trưởng, Ratio, Block, Không Ai Hỏi (khoá ô).
- **Vấn đề tìm thấy:**
  - **Không Ai Hỏi bị lỗi luật:** mũi tên ←↓→ chỉ vào ô của chính mình, nên câu "ô đối thủ bị mũi tên chỉ vào" không bao giờ đúng — lá cũ thực chất là quái thường. Đã viết lại: khoá tối đa 2 ô đối thủ cùng cột với ô mà ← → chỉ tới.
  - Vô hiệu không tốn gì: Skill issue (trước là Nobody asked) +64% → thêm chi phí 1000 LP. Ngược lại "Ý kiến hay đấy" trả 1500 LP quá đắt (−35%) → giảm còn 1000.
  - "Đã đọc" + "Seen 9 giờ trước" tìm 2 Bẫy từ 1 lần Link-1 → "Đang soạn tin…" bốc 1 thay vì tìm.
  - Phép Sân bốc bài mỗi lượt kể cả bằng Link-1 rẻ → chỉ tính Link-2 trở lên.
- **Khắc chế:** Toang (khoá mộ) và Hội AE (vô hiệu triệu hồi/hiệu ứng). Bị khắc chế bởi "Tôi hỏi" (đúng ý đồ của lá này) và bởi đốt máu (Ai Hỏi không có hồi máu).

## 2. Lật Kèo — phản đòn (hệ lệch nhiều nhất)

- **Tốc độ:** chậm ở đầu, nhưng có **đường thắng đột ngột**: để LP tụt xuống, "Đổi trắng thay đen" lật thành 8000 vs 1000, rồi đánh/đốt nốt 1000 trong cùng lượt.
- **Độ bền:** cao nhất bộ. Quái Pendulum bị phá thì về Extra Deck rồi gọi lại hàng loạt; Sân khấu lật kèo cho Pendulum Summon 2 lần/lượt; Plot armor, Hú hồn chim én.
- **Vấn đề tìm thấy (bản gốc +19% trung bình, 17/25 lá ngoài ±15%):**
  - **Lật Kèo Vương** chuyển *mọi* sát thương sang đối thủ = không thể thua bằng LP; gặp Cà Khịa thì bên kia tự đốt mình. Ngoài ra **không phép Dung hợp nào gọi được nó** (phép "Cà khịa" chỉ gọi quái Cà Khịa). → chỉ chuyển lần sát thương đầu tiên mỗi lượt; đổi sang Dung hợp tiếp xúc.
  - **Đổi trắng thay đen** (+178%): → 1 bản/bộ; lượt sau mất Battle Phase và đối thủ miễn sát thương hiệu ứng tới hết lượt đó, nên đổi LP xong không thắng ngay được. Vẫn +69%: giữ vì là lá tuyệt chiêu 1 lần/trận, cần mô phỏng.
  - Ván này tui gánh không giới hạn counter (gặp đốt máu nhiều lần nhỏ → 3000+) → tối đa 5.
  - Uno Reverse (2 vế phản sát thương + chỉ số cao), Plot twist, Gậy ông: hạ chỉ số.
  - "Uno Reverse Card" vô hiệu + trả về tay miễn phí (+74%) → "Gáy sớm": trả 800 LP, chỉ trả về tay nếu là quái.
  - Sân khấu lật kèo: Pendulum Summon thêm chỉ khi đang thua.
- **Buff** các lá yếu: Tưởng ngon, Plot armor, Quay đầu là bờ, Đừng tưởng bở, Bị lừa rồi, Thánh lật kèo.
- **Khắc chế:** khắc chế đốt máu (phản sát thương) — giữ quan hệ này nhưng ở mức 1 lần/lượt. Bị khắc chế bởi Ai Hỏi (khoá) và loại bỏ (Pendulum bị loại bỏ thì không quay về Extra).

## 3. Cà Khịa — đốt máu (nhanh quá mức)

- **Tốc độ (gốc):** lượt 1 với 5 lá: Emotional damage ×2 (đối thủ cầm 5–6 lá → 3000–3600) + Khẩu nghiệp ×2 (1600) + Nói ít hiểu nhiều (+300 × 4 lần = 1200) ≈ **5800–6400**, gần như không tương tác được (Phép Thường, đối thủ chỉ chặn được bằng vô hiệu Phép). Lượt 2 xong trận. Thêm "It's over 9000" + "Đỉnh nóc kịch trần" (xuyên thủ) đánh vào quái thủ = 9000+ sát thương từ 2 lá.
- Từng lá đốt riêng lẻ chỉ lệch +30–75%, nhưng điểm từng lá không thấy được việc **cộng dồn**. Đây là lý do chính phải nerf.
- **Đã làm:** Emotional damage 200/lá, tối đa 1000, 1 lá/lượt; Khẩu nghiệp 600/1200, 1 lá/lượt; Nói ít hiểu nhiều +200 cho tối đa 3 lần; Ét ô ét đốt cố định 500; Làm gì khó coi 1000; Hóng drama chỉ đếm quái; phép "Cà khịa" đốt tối đa 600; Trùm khẩu nghiệp 300/lần; It's over 9000 không gây sát thương chiến đấu (thành lá "thắng chắc 1 trận chiến").
- **Tốc độ (mới):** đốt ~2000–2500 mỗi lượt cộng đòn đánh → 3–4 lượt của mình; vẫn là hệ nhanh nhất nhưng đối thủ có 2–3 lượt để phản ứng.
- **Buff** Extra Deck yếu: Còn cái nịt Tối Thượng, Anti-fan cứng (điểm Fusion 3 nguyên liệu vẫn thấp trên giấy, xem ghi chú ở `budget.md`).
- **Khắc chế:** Lật Kèo (phản sát thương), Ai Hỏi (vô hiệu Phép). Mạnh với Toang/Hội AE (Livestream, Làm gì khó coi đánh vào triệu hồi đặc biệt).

## 4. Toang — mộ, hồi sinh

- **Tốc độ:** 4–5 lượt; quái Synchro/Nghi lễ 2800–3300.
- **Độ bền:** rất cao: Tôi ổn :) bị phá gọi lại quái khác, Chằm Zn hồi sinh từ mộ, Cột sống hồi sinh mỗi lượt, Cứu/Press F.
- **Vấn đề tìm thấy:** vòng bốc bài. "Toang rồi" bốc mỗi khi vào mộ (kể cả bị gửi từ bộ), "Thôi xong" gửi 3 + bốc 1 vô điều kiện, "Nghỉ việc" gửi 1 quái bốc 2 → bốc 3–5 lá/lượt, đồng thời là bộ máy đào bài cho bộ Phong Ấn. → Toang rồi 1 lần/lượt; Thôi xong chỉ bốc khi có lá Toang; Nghỉ việc 1 lá/lượt.
- Chằm Zn Cuối Tuần vô hiệu *mọi* hiệu ứng mỗi lượt, chi phí là mộ (thừa) → chỉ hiệu ứng quái, hạ chỉ số. Deadline Vô Tận không có trần ATK → tối đa +1500. Ổn mà :) và Đi làm như đi đày hạ chỉ số.
- **Buff:** Vô tri, Cuối tháng hết tiền, Quá là mệt mỏi (trước: Cười trong đau khổ), Phòng trọ 8 mét vuông, Mất ngủ.
- **Khắc chế:** bị Ai Hỏi (Tắt thông báo, Thuê bao quý khách…) và loại bỏ khắc chế; mạnh với Hội AE (trao đổi 1-1 lâu dài).

## 5. Hội Anh Em — gọi đông, Xyz

- **Tốc độ:** 3–4 lượt: ra 2–3 Xyz R3/R4 ngay lượt 1–2, Tới luôn bác tài cho đánh 2 lần.
- **Độ bền:** trung bình: token, Ae đâu hết rồi, Chill guy.
- **Vấn đề tìm thấy:** hiệu ứng tháo nguyên liệu không giới hạn lượt — Đông như kiến phá 2 lá ngay lượt ra sân; Cột Chèo ra 4 token. → 1 lần/lượt. Gọi hội tạo token "khi được triệu hồi" (mọi kiểu) → chỉ khi triệu hồi thường, tránh vòng hồi sinh ra token. Tập hợp anh em: lượt đó Extra Deck chỉ ra Xyz (khoá đường sang Link của hệ khác).
- **Combo chéo:** Phiên chợ đông (Trung lập) cho thêm 1 lần triệu hồi thường — với Hội AE mỗi lần là 2–3 quái → giới hạn quái ≤4 sao, 1 bản/bộ.
- **Buff:** Quẩy lên, Đại ca khu phố, Tiệc tất niên, Cheems.
- **Khắc chế:** bị Cà Khịa (đốt theo triệu hồi đặc biệt) và Ai Hỏi (vô hiệu triệu hồi) khắc chế; mạnh với Lật Kèo nhờ số đông.

## 6. Bộ Phong Ấn (Exodia)

- **Rủi ro:** thắng "ngay khi" đủ 5 lá. Các lá đào bài trong pool chung (Tuyệt đối điện ảnh, Thôi xong, Còn thở là còn gỡ, Nghỉ việc + Toang rồi, Stonks tối đa 3, Sao kê, Im lặng là vàng, Đen thôi đỏ quên đi) cho phép một bộ "chỉ đào bài" bốc 8–10 lá/lượt từ lượt 3, rồi thắng giữa lượt, đối thủ không có cơ hội dùng lá khắc chế.
- **Đã làm:** điều kiện thắng chỉ kiểm tra ở **Standby Phase** của bạn (công khai 5 lá) → đối thủ có 1 lượt để phá tay (Còn cái nịt, Not stonks, Hỏi lắm thế, Còn cái nịt Tối Thượng). Tuyệt đối điện ảnh 1 bản; Stonks tối đa 2; Còn thở là còn gỡ, Nghỉ việc 1 lá/lượt; Thôi xong bốc có điều kiện; Not stonks thành Bẫy Duy trì (trước −65%, quá yếu cho lá khắc chế chính).
- Mỗi mảnh vẫn 1 bản, quái thường 200/300 (cố ý yếu).

## 7. Combo chéo hệ đã rà

| Combo | Trước | Sau |
|---|---|---|
| Lật Kèo × Cà Khịa: phản sát thương + đốt máu ("OTK bằng sát thương") | Đổi trắng thay đen → đốt nốt = thắng trong lượt; Lật Kèo Vương làm bộ đốt đối diện tự sát | Đổi LP xong đối thủ miễn sát thương hiệu ứng 1 lượt; Vương chỉ chuyển 1 lần/lượt; đốt máu có trần |
| Cà Khịa × Toang × Trung lập: Mặt cười → Thì? → Thì? :) | 3000/3000 khiêu khích, không bị phá bởi hiệu ứng ngay lượt 1 (+65%); thực ra không gọi được (không phép Dung hợp nào nhận) | Thêm tag `ca-khia` để phép "Cà khịa" gọi được; 2500/2000, miễn phá 1 lần/lượt; Mặt cười 1 lần/lượt |
| Cà Khịa: It's over 9000 + Đỉnh nóc (xuyên thủ) | 9000+ sát thương từ 2 lá | Over 9000 không gây sát thương chiến đấu |
| Hội AE × Trung lập: Phiên chợ đông | Hội AE hưởng gấp đôi; cho triệu hồi thường quái 5+ sao không tế | ≤4 sao, 1 bản |
| Mọi hệ: Trà xanh → dùng quái cướp làm nguyên liệu | Xoá vĩnh viễn quái đối thủ từ 1 lá 3 sao | Quái bị cướp không làm nguyên liệu được |
| Toang × Phong Ấn: vòng bốc bài | 3–5 lá/lượt | xem mục 4, 6 |
| Hội AE × Ai Hỏi: token làm nguyên liệu Link | Giữ (combo có chủ đích); Phòng chat bị khoá chỉ bốc với Link-2+ | |

## 8. Việc còn lại cho mô phỏng

1. Đổi trắng thay đen (+69%) và Lật Kèo nói chung: tỉ lệ thắng khi đang thua.
2. Cà Khịa sau nerf: số lượt trung bình để thắng; nếu > 5 thì nới Emotional damage / Khẩu nghiệp.
3. Các Extra Deck 3 nguyên liệu (Đại ca khu phố, Còn cái nịt Tối Thượng, Trùm khẩu nghiệp) điểm thấp trên giấy: xem có ai gọi được không.
4. Bộ Phong Ấn: tỉ lệ thắng của bộ "chỉ đào bài" theo lượt.
5. Ai Hỏi: bot chơi bẫy kém (spec mục 9) nên tỉ lệ thắng của hệ này sẽ thấp hơn thật.

## 9. Lá mở rộng (expansion-01, expansion-02) — tóm tắt

Chi tiết: `scores-expansion.md` (158 lá, 53 đề xuất; phiên balance không sửa file expansion).

| Nhóm | Lệch TB | Ngoài ±15% (nay → nếu áp đề xuất) | Nhận xét |
|---|---|---|---|
| Mèo Meme | **+23%** | 14 → 3 | Hệ mới mạnh nhất: né hiệu ứng + counter Mạng + Synchro phá lặp. Đề xuất nerf Pate Thưởng, Mèo Chín Mạng (1 counter/lượt, bỏ +ATK), Hoàng Thượng, Mèo Xoay Vô Cực, Sen Hầu Hạ, Bạc Hà Mèo |
| Tổng Tài | +15% | 13 → 5 | "Mua quái" quá rẻ (Hợp Đồng Hôn Nhân +120%, Thu Mua Công Ty +65%, Cái Tát +109%). **Cặp Đôi Ngôn Tình không gọi được** (hệ không có phép Dung hợp) |
| Brainrot | +4% | 7 → 4 | Ổn trung bình nhưng đồng xu + "Thuật Toán Đề Xuất" biến may rủi thành chắc ăn; Hội Đồng Brainrot khoá trọn lượt đối thủ |
| Sinh Viên | +5% | 7 → 5 | Ổn; Nộp Bài Lúc 23:59 và 24 Giờ Trước Khi Thi cần giới hạn |
| Bổ sung hệ cũ | +13% | 6 → 3 | **Đi Bão** (+254%): 4+ quái đánh thẳng = thắng ngay; **Ngươi Đã Chết Rồi** (+118%) |
| PN (expansion-02) | −4% | 19 → 10 | Nhiều lá tech cố ý yếu; Gạch VN (+100%), Chiến Tranh Meme (+80%, đã 1 bản) |

Combo chéo mới đáng chú ý: Brainrot Bàn Phím × đồng xu (máy đốt), "Rơi Não" lấy lại "Chiến Tranh Meme" 1 bản, Clanker đánh cả token Hội AE/Con Sen, 100 Người Đấu 1 Khỉ Đột ra 5 nguyên liệu Link từ 1 lá.

### expansion-03 (thêm 2026-12-01)

- **Brainrot** (32 lá, +3%): đổi về tên gốc không đổi điểm. Thêm 7 lá làm hệ có nhiều lá phá bài bằng đồng xu hơn: chuỗi Bombardiro → Bombombini → Anh Em Ném Bom dọn ~4 lá/lượt. Vì vậy hai đề xuất cũ (Đọc Tên Ba Lần tối đa phá 2; Thuật Toán Đề Xuất chỉ cho lần tung 1 đồng xu) càng cần. Brainrot Hợp Thể được tính lại ATK trung bình 4000 vì bộ có nhiều tên hơn.
- **Nhân vật có bản quyền (CP, 21 lá, +13%):** hai lá có hiệu ứng **không chạy**: Big Chungus (không có Xyz hạng 8) và Mực Đẹp Trai (quái 6 sao vốn chỉ cần 1 vật tế). Mạnh: Cân Bằng Hoàn Hảo (+120%, xoá sạch sân khi bạn có 0 quái), Trí Tưởng Tượng (chép nguyên chỉ số), BọT bIểN (dội lại không trần), Mèo Tom (khoá Battle Phase).
- **Người thật / concert (4 lá):** Bánh Mì Kẹp Phô Mai gần như "bốc 2" trong bộ Toang → bốc 1. "Concert quốc gia" ra token 1 sao trong khi lượt đó chỉ được ra Xyz (không có hạng 1) → đổi token 3 sao, cấm làm nguyên liệu Link.

### Chấm lại sau khi áp đề xuất (commit d056f37/5f8bfbc của phiên card-expansion)

Mọi nhóm mở rộng về trong ±10% trung bình (Mèo Meme +23% → +9%, Tổng Tài +15% → +2%). Ba lá phiên dedup sửa sau khi chấm:
- **Pikachu Ngạc Nhiên** (−1000 ATK quái thắng + bốc 1): +14%, ổn.
- **Anh Em Ném Bom** (3 xu × 800 sát thương): −30% trên giấy, giữ; chuỗi Bombardiro không còn dọn 4 lá.
- **Cân Bằng Hoàn Hảo** (cân bằng số lá trên tay): **+170%** — bạn còn 1 lá thì đối thủ cầm 5 lá phải bỏ 4. Đề xuất mới: bên nhiều lá hơn bỏ tối đa 2 lá (chờ áp).

### RP4–RP10 và expansion-04 (47 lá, đề xuất chưa áp)

- **Điệu Nhảy Hợp Thể (CP27):** điểm thấp nhưng là phép Dung hợp cho mọi hệ. Ràng buộc "nguyên liệu cùng sao" đã chặn sẵn 2 Fusion nguy hiểm nhất (Thì? :) 4+1 sao, Lật Kèo Vương 5+7 sao), nên không cần "cùng hệ". Đề xuất: lượt dùng chỉ được ra Fusion từ Extra Deck, 1 lá/lượt.
- **Bán Cho Tôi Cây Bút Này (+60%):** cả hai lựa chọn của đối thủ đều là +1 lá sạch → vế 2 thành "bốc 2 bỏ 1".
- **Ôi Không… (+55%):** bị đánh trực tiếp thì thường không có quái, nên vế tự phá quái không tốn gì → bạn nhận 1000 sát thương.
- **Kẹo Đường Dalgona** trùng hiệu ứng bản gốc của "Đen thôi đỏ quên đi"; **Tập Hợp!** gần trùng "Tập hợp anh em" (nên để phiên dedup xét tên).
- Doraemon (+3% sau đề xuất): ổn; Nobita Ngủ là tường bất tử 1 sao → chỉ 1 lần/lượt.

### Bộ Phong Ấn: 6 mảnh (cập nhật 2026-12-01)

Bộ meme gốc "Ricardo the Forbidden One" có 6 lá, nên thêm X6 "Phần Giữa của Kẻ Nhảy Múa" và điều kiện thắng cần đủ 6 lá. Với bộ 40 lá, xác suất đã thấy đủ các mảnh sau 25 lá đầu bộ là ≈ 4,6% (6 mảnh) so với ≈ 8% (5 mảnh): chậm gần gấp đôi. **Không nới** các lá tìm/bốc bài (Tuyệt đối điện ảnh, Stonks, Còn thở là còn gỡ…), vì đó là lá chung, nới thì mọi hệ đều mạnh lên; bộ Phong Ấn được giữ là bộ vui, hiếm khi thắng. Các lá chặn tìm mảnh (Khoe Profile TN14, Thơm Thật! DD12, Rơi Não…) vẫn giữ.
