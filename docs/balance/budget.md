# Ngân sách và bảng giá hiệu ứng

Ngày: 2026-12-01 · Dùng cho: chấm điểm lá (`scores-v1.md`), thanh "độ mạnh" của Trình tạo bài, và script CI kiểm tra ±15% (spec mục 9).
Mọi con số ở đây nằm trong `build.mjs` (hằng `BM`, `K`, `SPELL_TRAP`, `LINK`, bảng `P`). Sửa số ở đó rồi chạy `node docs/balance/build.mjs` là bảng điểm cập nhật. Khi có `src/cards/budget.ts`, chép nguyên các bảng này sang.

## 1. Độ mạnh của một lá

```
Độ mạnh = Giá trị chỉ số + Σ giá hiệu ứng
Giá trị chỉ số = ATK + DEF/2        (quái Link: chỉ ATK; Phép/Bẫy: 0)
Lệch = (Độ mạnh − Ngân sách) / Ngân sách
```

- **Mục tiêu:** lệch trong **±15%**. Ngoài khoảng đó thì chỉnh, hoặc ghi lý do giữ (lá trụ của hệ, lá tech, lá tuyệt chiêu).
- **Mức đánh giá:** > +30% "RẤT MẠNH", +15…+30% "mạnh", −15…+15% "ổn", −30…−15% "yếu", < −30% "RẤT YẾU".
- **Đơn vị** là "điểm ATK". Mốc quy đổi: **1 lá bài ≈ 400 điểm** (= giá của "bốc 1").

### Vì sao DEF chỉ tính một nửa, và vì sao không dùng đúng "450 × sao"

Spec gợi ý ATK+DEF ≈ 450 × sao, tức quái 4 sao không hiệu ứng ≈ 1800 tổng chỉ số. Trong bộ v1 gần như mọi quái 4 sao đều vượt mức đó (ví dụ "Hỏi gì nói nấy" 1900/1200 = 3100), nên mốc 450×sao làm cả bộ "quá mạnh" và không phân biệt được lá nào thật sự lệch. Bảng dưới giữ tinh thần của spec (ngân sách tăng tuyến tính theo sao, ~600 điểm/sao ở 1–4 sao) nhưng hiệu chỉnh theo chuẩn Yu-Gi-Oh: quái thường 4 sao ≈ 1900/1200. DEF tính một nửa vì DEF chỉ có tác dụng khi bị đánh ở thế thủ.

## 2. Ngân sách theo loại lá

### Quái Main Deck (gồm Pendulum, Tuner)

| Sao | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Ngân sách `BM` | 700 | 1300 | 1900 | 2500 | 3000 | 3400 | 3800 | 4200 | 4500 | 4800 |

Từ 5 sao, ngân sách tăng chậm lại vì giá đã trừ chi phí tế (5–6 sao tế 1 quái, 7+ sao tế 2). Lá có cách tự triệu hồi đặc biệt (bỏ qua tế) phải trả giá đó trong phần hiệu ứng (`ssSelf`).

### Hệ số cho kiểu triệu hồi khó

Quái Extra Deck và Nghi lễ được quy đổi từ **những gì người chơi bỏ ra** (nguyên liệu, phép), nhân hiệu suất `K = 0.85` (ra 1 quái từ nhiều lá luôn mất một ít giá trị, đổi lại quái Extra Deck không chiếm chỗ trên tay).

| Kiểu | Công thức ngân sách | Ví dụ |
|---|---|---|
| **Synchro** sao L | `K × Σ BM(phần sao)`, chia L đều cho số nguyên liệu tối thiểu (2; "1 Tuner + 2+" là 3) | L8: 0.85 × (2500+2500) = 4250 |
| **Xyz** hạng R, n nguyên liệu | `K × n × BM(R)` | R4 ×2: 4250 · R4 ×3: 6375 |
| **Dung hợp** | `K × (Σ BM(nguyên liệu) + 700 phép Dung hợp)`; nguyên liệu "bất kỳ" tính 3 sao, "quái Cà Khịa" tính 4 sao | "Thì?" + 1 Cà Khịa: 0.85 × (2500+2500+700) = 4845 |
| Dung hợp tiếp xúc (không cần phép) | bỏ phần 700 | Lật Kèo Vương |
| Nguyên liệu chỉ định **đích danh tên lá** | × 1.15 (khó gom đủ) | Thì? :) |
| **Nghi lễ** sao L | `K × (BM(L) + 700 phép + 400 chính lá Nghi lễ)` | L8: 0.85 × (4200+700+400) = 4505 |
| **Link**-n | bảng cố định: Link-1 1100, Link-2 2200, Link-3 3300, Link-4 4400, Link-5 5500 | Link nhận nguyên liệu bất kỳ (cả token) và không có DEF nên rẻ hơn Xyz/Synchro cùng số nguyên liệu |
| **Pendulum** | ngân sách như quái thường cùng sao; tính thêm `+200` cho cơ chế quay về Extra Deck và giá hiệu ứng Scale riêng | |

> Ghi chú: Dung hợp/Xyz cần **3 nguyên liệu** có ngân sách cao (≈6000–7000) vì công thức coi mỗi nguyên liệu là 1 quái 4 sao đầy đủ. Với hệ gọi đông/token, nguyên liệu thật rẻ hơn thế; các lá 3 nguyên liệu (Đại ca khu phố, Còn cái nịt Tối Thượng, Trùm khẩu nghiệp) vì vậy hiện "yếu" trên giấy. Để mô phỏng quyết định trước khi buff thêm.

### Phép / Bẫy

Ngân sách = giá trị của chính lá bài (≈ 1 lá) cộng phần lợi hợp lý.

| Loại | Ngân sách | Lý do |
|---|---|---|
| Phép Thường | 500 | "tìm 1 lá" (450) là đúng chuẩn |
| Phép Nhanh | 450 | linh hoạt hơn (dùng lượt đối thủ khi úp) |
| Phép Duy trì / Sân | 650 | ở lại nhiều lượt; giá hiệu ứng lặp tính theo ~3 lượt |
| Phép Dung hợp / Nghi lễ | 700 | giá trị chính đã nằm trong ngân sách quái được gọi; phần thưởng thêm ≤ 300 |
| Bẫy Thường | 550 | chậm 1 lượt nhưng đánh úp được |
| Bẫy Duy trì | 650 | |
| Bẫy Phản | 500 | Spell Speed 3 nhưng thường hẹp |

### Lá không chấm

Bộ Phong Ấn (thắng đặc biệt) không có ngân sách; cân bằng bằng giới hạn bản và điều kiện kiểm tra (xem `changelog.md`).

## 3. Bảng giá hiệu ứng

Giá là cho **một lần** hiệu ứng xảy ra. Hiệu ứng lặp lại nhân với số lần dự kiến (`×k`): "1 lần/lượt" trên quái thường ×1.5 (quái sống ~2 lượt, không phải lượt nào cũng dùng), lá Duy trì ×2–3. Hiệu ứng có điều kiện nhân với khả năng điều kiện xảy ra (0.4–0.8). Số nhân ghi ngay trong cột chi tiết của `scores-v1.md`.

### Action (spec mục 7)

| Action | Giá | Ghi chú |
|---|---|---|
| `draw` | 400 / lá | mốc quy đổi 1 lá |
| `search` (bộ → tay) | 450 / lá | hơn bốc vì được chọn |
| `search` từ mộ / Extra Deck | 350 / lá | |
| `specialSummon` từ tay (quái khác) | 350 | thêm 1 thân quái nhưng tốn 1 lá trên tay |
| `specialSummon` từ bộ | 600 | +1 thân quái, không tốn lá |
| `specialSummon` từ mộ | 450 | |
| Tự triệu hồi đặc biệt từ tay | 500 × khả năng điều kiện | Ủa alo 0.7, Deadline 0.6, Plot twist 0.4 |
| `summonToken` | 300 / token | token 3 sao là nguyên liệu Xyz/Link đầy đủ |
| `destroy` | 550 / lá | |
| `banish` 1 lá trong mộ | 150 | |
| `bounce` lá đối thủ | 450 / lá | |
| `negate` Phép | 450 | |
| `negate` hiệu ứng quái | 600 | |
| `negate` triệu hồi | 700 | |
| `negate` bất kỳ | 750 | |
| `negateAttack` | 300 | |
| `negateEffect` 1 quái tới hết lượt | 350 | |
| `damage` N | 0.6 × N | 8000 LP ≈ 20 lá ⇒ 400 điểm/lá; đốt không đổi được thành lợi thế bàn cờ nên ×0.6 |
| `heal` N / `payLP` N | ±0.25 × N | |
| `changeStat` +N tới hết lượt | 0.3 × N | |
| +N ATK lâu dài cho chính nó | 0.7 × N | |
| +N ATK cho cả hệ (lâu dài) | 0.8 × N | ~2 quái hưởng, có điều kiện |
| `changePosition` 1 quái | 200 | |
| `takeControl` tới hết lượt | 500 | |
| `discard` đối thủ | 450 / lá | ngẫu nhiên hay tự chọn tính như nhau ở v1 |
| `revealHand` | 150 | |
| `mill` bản thân | 150 / lá | chỉ có nghĩa với hệ dùng mộ (Toang); hệ khác ≈ 0 |
| `mill` đối thủ | 100 / lá | |
| `discard` bản thân (chi phí) | −300 / lá | |
| `swapLP` | ~1500 × khả năng | xem "Đổi trắng thay đen" |
| `winGame` | không chấm | |

### Static (luật đứng)

| Static | Giá |
|---|---|
| `taunt` | 300 |
| `cannotBeTargetedByOpponent` | 300 |
| `unaffectedByTraps` | 250 |
| `unaffectedByOpponent` | 500 (1 lượt) |
| `unaffectedByOtherMonsters` | 300 |
| `cannotBeDestroyedByBattleOncePerTurn` | 250 |
| không bị phá bởi hiệu ứng | 400 (1 lần/lượt: 250) |
| `noBattleDamageInDef` | 100 |
| `piercing` | 200 |
| `oppCannotActivateFromGY` (lá Duy trì) | 600 |
| Khoá ô (Không Ai Hỏi, tối đa 2 ô) | 600 |

### Trigger / Condition / Cost

- **Trigger** tự nó không có giá; giá nằm ở action, nhân với khả năng sự kiện xảy ra. Ví dụ "khi bị phá trong chiến đấu: …" ×0.6; "khi đối thủ kích hoạt lá thứ 3 trong lượt" ×0.5/lượt.
- **"Khi" (có thể lỡ thời điểm)** so với **"nếu"**: "khi" tuỳ chọn ×0.9. v1 chưa phân biệt trong bảng điểm vì hầu hết trigger là bắt buộc.
- **Condition** dạng "nếu bạn điều khiển X" nhân với tỉ lệ có X trong bộ của hệ (0.4–0.8); dạng "LP bạn thấp hơn" ×0.5–0.7.
- **Cost** trừ thẳng: `payLP` −0.25×N, `discard` −300, gửi quái trên sân xuống mộ −300 (Toang: thường hồi lại được), `detachMaterial` 0 (đã nằm trong ngân sách Xyz: mỗi nguyên liệu ≈ 1 lần dùng).
- **Giới hạn** `oncePerTurn` không đổi giá một lần dùng; nó giảm số lần dự kiến (×k). `limit: 1` (1 bản/bộ) và "1 lần/trận" là công cụ cho lá vượt ngân sách mà muốn giữ (tuyệt chiêu).

## 4. Cách chấm một lá (ví dụ)

**Seen không rep** (sau chỉnh): Q 3 sao 1000/1000.
- Chỉ số: 1000 + 1000/2 = 1500.
- Vô hiệu hiệu ứng quái trên tay (hẹp) 400; tự về tay (né phá) 100.
- Độ mạnh 2000; ngân sách 3 sao 1900; lệch **+5%** → ổn.

**Đông như kiến** (Xyz R4, 2 nguyên liệu): ngân sách 0.85 × 2 × 2500 = 4250.
- Chỉ số 2200 + 900 = 3100; +300/nguyên liệu (~2) lâu dài 0.7×600 = 420; phá 1 lá 550 × 1.5 (1 lần/lượt) = 825.
- Độ mạnh 4345; lệch **+2%**.

## 5. Giới hạn của mô hình

- Không thấy combo: hai lá "ổn" riêng lẻ có thể thành thắng ngay khi ghép (It's over 9000 + Đỉnh nóc…). Các combo đã biết được rà tay trong `analysis.md`.
- Giá đốt máu tính theo tuyến tính, nhưng giá trị thật tăng mạnh khi đối thủ gần 0 LP.
- Lá 1–2 sao có ngân sách nhỏ nên % lệch dễ phóng to (Mặt cười :), Chọn sai nền văn minh).
- Mô phỏng bot (spec mục 9) là trọng tài cuối cùng; bảng này chỉ để lọc lá lệch rõ.
