# Lỗi luật so với Master Duel

Cập nhật: 2026-12-01 (đợt kiểm tra đầu). Checklist đầy đủ: [AUDIT.md](AUDIT.md). Test: `npx vitest run tests/rules`
(52 xanh, 10 `it.fails` = lỗi đã biết; khi sửa xong một lỗi, test `it.fails` tương ứng sẽ báo "Expect test to fail" → đổi thành `test`).

Nguồn viết tắt như AUDIT.md: [PR] Official Rulebook v10 (Master Rule 2020), [YP] Yugipedia, [MD] Master Duel.

| Mức | Nghĩa |
|---|---|
| **Cao** | Người chơi gặp thường xuyên, ra kết quả sai hoặc chơi sai cách |
| **Trung bình** | Sai luật rõ, gặp trong tình huống cụ thể |
| **Thấp** | Sai ít khi thấy, hoặc chưa có lá nào trong dữ liệu dính |

Tổng: **12 lỗi engine** (1 cao, 4 trung bình, 7 thấp) + **6 lỗi giao diện** (`design/play.ts`, `src/game`). Đã sửa: 0.

## Engine (`src/engine/`) — gửi phiên engine

### B-01 · Cao · Lựa chọn không nhắm mục tiêu bị hỏi lúc kích hoạt như mục tiêu
- **Tái hiện:** tay "Tuyệt đối điện ảnh" (dữ liệu thật: bốc 2, rồi bỏ 1 lá tự chọn) + 1 lá khác. Kích hoạt → engine hỏi ngay prompt `target`
  chọn lá bỏ trong số lá đang có trên tay, trước khi bốc; hai lá vừa bốc không bỏ được.
- **Luật đúng:** chỉ hiệu ứng ghi "chọn làm mục tiêu" mới chọn lúc kích hoạt. Bỏ bài, thêm bài từ bộ, triệu hồi từ tay… chọn lúc resolve,
  không phải mục tiêu (không bị `cannotBeTargetedByOpponent` chặn, không "mất mục tiêu"). [PR] mục Chain/Targeting; [YP] *Target*.
- **Test:** `tests/rules/chain.test.ts` §6.5.
- **Code nghi ngờ:** `src/engine/activate.ts` `targetSpec()` lấy action đầu tiên có `select: 'chosen'` kèm filter làm mục tiêu kích hoạt.
  Cần tách: `effect.target` = mục tiêu (chọn khi kích hoạt); `select: 'chosen'` trong action = chọn khi resolve (prompt giữa chain như Dung hợp).
  Dữ liệu `effects-v1.json` hiện dùng action-level `chosen` cho cả hai nghĩa (vd. "Hồi sinh" là nhắm mục tiêu thật), nên phiên balance cần
  đánh dấu lại; ảnh hưởng ít nhất 9 lá có `discard` (tuyet-doi-dien-anh, mai-dinh, city-boy, den-thoi-do-quen-di, hoi-lam-the …) và các lá `search` từ bộ.

### B-02 · Trung bình · Damage Step chặn lá đổi ATK có kèm việc khác
- **Tái hiện:** đối thủ đang tấn công, ở Damage Step (trước tính sát thương), úp sẵn "Đỉnh nóc" (+1000 ATK, rồi trao xuyên thủ): không kích hoạt được.
- **Luật đúng:** lá/hiệu ứng có đổi trực tiếp ATK/DEF được dùng ở Damage Step, kể cả khi còn làm thêm việc khác (vd. *Forbidden Lance*). [YP] *Damage Step*.
- **Test:** `tests/rules/battle.test.ts` §4.7b. Lá thật dính: `dinh-noc-kich-tran-bay-phap-phoi`, `plot-armor`.
- **Code nghi ngờ:** `src/engine/activate.ts` khối `DAMAGE_STEP_OK`: đòi `acts.every(...)`; nên là `some` action đổi chỉ số, hoặc mọi action là vô hiệu kích hoạt.

### B-03 · Trung bình · Hiệu ứng đổi ATK dùng được sau khi tính sát thương
- **Tái hiện:** Damage Step, bước After Damage Calculation, quái có quick effect +1000 ATK: engine vẫn cho kích hoạt.
- **Luật đúng:** hiệu ứng đổi ATK/DEF chỉ từ đầu Damage Step tới **trước** tính sát thương; sau đó chỉ Bẫy Phản / vô hiệu kích hoạt / hiệu ứng ghi rõ thời điểm. [YP] *Damage Step*.
- **Test:** `battle.test.ts` §4.8.
- **Code nghi ngờ:** `activate.ts` cùng khối trên: không xét `s.damageStep`.

### B-04 · Trung bình · Quái bị phá trong chiến đấu vào mộ ngay lúc tính sát thương; thiếu Start/End of Damage Step
- **Tái hiện:** tấn công quái 0 ATK, đối thủ có bẫy úp → cửa sổ After Damage Calculation mở ra lúc quái bị phá đã nằm trong mộ.
- **Luật đúng:** Damage Step có 5 bước con; quái bị phá trong chiến đấu ở lại sân tới End of Damage Step rồi mới vào mộ (trigger "bị phá và
  gửi vào mộ" kích hoạt ở End of Damage Step; hiệu ứng "sau tính sát thương" còn thấy quái trên sân). Không có chỗ cho hiệu ứng "đầu Damage Step". [PR] Damage Step; [YP] *Damage Step*.
- **Test:** `battle.test.ts` §4.9.
- **Code nghi ngờ:** `src/engine/battle.ts` `advanceBattle()` chỉ có `beforeCalc` → `afterCalc`; `damageCalc()` gọi `moveCard(..., 'gy')` ngay.

### B-05 · Trung bình · Không bỏ qua được Battle Phase (Main 1 → End)
- **Tái hiện:** lượt ≥ 2, Main Phase 1, muốn kết thúc lượt: chỉ có `nextPhase` (→ Battle), phải đi qua Battle Phase và Main Phase 2.
  Mỗi lần đối thủ lại được hỏi priority ở Battle Phase; hiệu ứng "khi vào Battle Phase" sẽ chạy sai; log trận luôn có "Pha Chiến đấu. Pha Chính 2.".
- **Luật đúng:** không tiến hành Battle Phase thì bỏ luôn Main Phase 2 ([PR] Main Phase 2); [MD] có nút End Phase ngay từ Main 1.
- **Test:** `tests/rules/turn.test.ts` §1.4.
- **Code nghi ngờ:** `src/engine/types.ts` Action `nextPhase` không có pha đích; `src/engine/phases.ts` `advancePhase()`. Gợi ý: `nextPhase { to?: 'end' | 'battle' | 'main2' }`.

### B-06 · Thấp · Lượt 1 vào Main Phase 2
- **Tái hiện:** lượt 1, `nextPhase` ở Main 1 → Main 2 (giao diện còn ghi "Sang pha Chiến đấu", xem U-01).
- **Luật đúng:** lượt 1 không có Battle Phase nên cũng không có Main Phase 2: Main 1 → End. [PR] Battle Phase, Main Phase 2.
- **Test:** `turn.test.ts` §1.3. **Code:** `phases.ts` `advancePhase()`: `if (next === 'battle' && s.turn === 1) next = 'main2'` → `'end'`.

### B-07 · Thấp · Lượt 1 bỏ qua Draw Phase và Standby Phase
- **Tái hiện:** `createGame` trả state ở `main1` lượt 1; giao diện mở ván là "Chính 1".
- **Luật đúng:** lượt 1 vẫn có Draw Phase (không bốc) và Standby Phase. [PR] Turn Structure; [MD].
- **Test:** `turn.test.ts` §1.2. **Code:** `src/engine/setup.ts` `emptyGame()`/`createGame()` đặt `phase: 'main1'`.
  Ảnh hưởng thật nhỏ (đầu ván chưa có lá trên sân), nhưng hand trap "trong Standby Phase" sau này sẽ cần.

### B-08 · Thấp · Battle Phase không có End Step
- **Luật đúng:** Start Step → Battle Step → Damage Step → End Step. [PR] Battle Phase.
- **Test:** `turn.test.ts` §1.5. **Code:** `phases.ts` (battle → main2 thẳng); `types.ts` `BattleStep` có `'end'` nhưng chỉ `endBattlePhase` dùng.

### B-09 · Thấp · `discard` không có target bỏ lá cuối tay thay vì cho chọn
- **Test:** `chain.test.ts` §6.3. **Code:** `src/engine/effects/actions.ts` case `'discard'` (shortcut ghi sẵn). Dữ liệu thật hiện luôn có target nên chưa dính, nhưng nối với B-01.

### B-10 · Thấp · Phép Trang bị chưa có cơ chế trang bị
- **Luật đúng:** chọn 1 quái ngửa lúc kích hoạt, gắn với nó; quái rời sân hoặc bị úp thì Phép Trang bị bị phá. [PR] Equip Spell.
- **Test:** `chain.test.ts` §7.6. **Code:** `equippedTo` có trong `types.ts` nhưng không action nào gán; `chain.ts` `STAYS` giữ lá lại sân vô thời hạn.
  Chưa có lá `equip` trong `effects-v1.json`.

### B-11 · Thấp · `negateEffect` được dùng ở Damage Step
- **Luật đúng:** ở Damage Step chỉ hiệu ứng **vô hiệu việc kích hoạt** mới dùng được; vô hiệu hiệu ứng của quái ngửa (kiểu Effect Veiler / "Block") thì không. [YP] *Damage Step*.
- **Code:** `activate.ts` `DAMAGE_STEP_OK` có `'negateEffect'`. Lá thật: `block`, `press-f`. Chưa viết test.

### B-12 · Thấp · Vòng import: nạp `src/engine/index.ts` trước `apply.ts` thì `legalActions` ném `own is not a function`
- **Tái hiện:** file test chỉ `import { createGame } from 'src/engine'` rồi gọi `legalActions` → TypeError.
- **Code:** `src/engine/legal.ts` `const own = monstersOf;` chạy lúc nạp module, khi `zones.ts` chưa xong vì vòng import. Dùng thẳng `monstersOf` (hoặc hàm bọc) là hết.
  Không phải lỗi luật; `tests/rules/turn.test.ts` đang tránh bằng cách import từ `setup.ts`.

### Ghi nhận, không tính lỗi
- Sau khi chain resolve / triệu hồi thành công, engine hỏi đối thủ trước; [PR] cho người có lượt ưu tiên trước. Cách engine làm giống cách MD hiển thị
  (đối thủ được hỏi "phản hồi?" ngay), nên giữ.
- Phép/Bẫy úp lấp ô 1, 2, 3 rồi mới tới ô Pendulum 0, 4: giống MD, đúng luật.
- Pendulum, Link: kế hoạch 4 đang làm, chưa kiểm.

## Giao diện / bộ điều khiển (`design/play.ts`, `src/game/`) — gửi phiên demo-bot

Ghi từ một ván chơi thử trên https://jamesteven404.github.io/meme-duel/play.html (bộ Cà Khịa vs bot Toang).

### U-01 · Trung bình · Lượt 1 menu pha ghi "Sang pha Chiến đấu" nhưng vào "Chính 2"
- Tái hiện: mở ván, bấm vòng pha ở Chính 1 lượt 1 → nút "Sang pha Chiến đấu" → vào Chính 2. Nhãn nên lấy theo pha engine sẽ vào (sau khi sửa B-06 là End Phase).

### U-02 · Thấp · "Kết thúc lượt" đi qua Battle Phase và Main Phase 2
- Mỗi lượt log có "Pha Chiến đấu. Pha Chính 2.", đối thủ bị hỏi priority thêm ở các pha đó. Phụ thuộc B-05; khi engine có `nextPhase { to: 'end' }` thì nút này gửi thẳng.

### U-03 · Thấp · Hộp "Xâu chuỗi?" hiện mặt sau của chính lá úp của mình
- Trong lượt bot, có Phép Nhanh úp: hộp hiện lá úp (mặt sau "MEME DUEL"), người chơi không biết là lá nào trước khi bấm. Lá của mình nên hiện mặt trước.
- Tiêu đề "Xâu chuỗi?" và câu "phản hồi việc vừa xảy ra" hiện cả ở cửa sổ chuyển pha (chain trống). Nên ghi "Kích hoạt trước khi sang pha …?".
- Hỏi ở mọi pha của đối thủ (Rút bài, Chờ, Chính 1…) là đúng luật, nhưng MD có tuỳ chọn tự bỏ qua; nên có nút "Không hỏi tới khi có việc".

### U-04 · Thấp · Nhật ký ghi "Pha Rút bài." hai lần ở đầu lượt người chơi
- Lượt 3, 5, 7 đều có hai dòng liền nhau; lượt của bot thì một. Engine (bot đấu bot qua `createMatch`) chỉ ghi một lần, nên nghi phần ghép log ở `design/play.ts` (khoảng dòng 346–366) hoặc nhánh người chơi local trong `src/game/match.ts`.

### U-05 · Thấp · Số bay "+500" màu xanh khi bot **nhận** 500 sát thương
- Lúc "Ối dồi ôi" gây 500 cho bot, cạnh LP bot hiện "+500" xanh lá như hồi máu. Sát thương nên là "−500" màu đỏ.

### U-06 · Thấp · Ván mở ở "Chính 1" lượt 1 (hệ quả của B-07)
