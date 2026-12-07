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

## Playtest bot ngẫu nhiên 2026-12-03

`tests/game/mass-playtest.test.ts` gọi trực tiếp `legalActions` và `applyAction`. Hai bot lấy nước ngẫu nhiên từ RNG tất định. Nếu engine từ chối nước đã liệt kê, trình kiểm tra ghi lỗi ngay. Mỗi nước kiểm uid qua mọi vùng (kể cả nguyên liệu Xyz và token), LP, bên có quyền đi và khả năng trả lời prompt. Mỗi ván có giới hạn 2.000 nước.

Lượt xác nhận chạy năm lô 400 ván với các seed `120001–122000`. Cả **2.000 ván** kết thúc sau **692.321 nước** ở **41 nhóm bộ bài**. Ván dài nhất có **803 nước**. Cả năm lô đều qua mọi kiểm tra.

| Sự kiện triệu hồi | Số lần phát |
|---|---:|
| Dung hợp | 584 |
| Nghi lễ | 452 |
| Synchro | 943 |
| Xyz | 2.993 |
| Link | 4.988 |
| Pendulum (đếm theo từng quái) | 2.787 |

Trong đó có **1.030** lần triệu hồi Xyz Wrapped và **1.246** sự kiện tháo nguyên liệu Wrapped. Đã sửa ba lỗi do ván ngẫu nhiên phát hiện và một lỗi tìm thấy khi soát trường hợp Pendulum bị vô hiệu. Seed của mỗi lỗi bên dưới lấy từ lượt tái hiện trước bản sửa tương ứng.

Chạy đủ 2.000 ván hoặc phát lại một seed trong PowerShell:

```powershell
$env:PLAYTEST = '1'
npm test -- --pool=threads --reporter=verbose --silent=false tests/game/mass-playtest.test.ts
$env:PLAYTEST_SEED = '120069'
$env:PLAYTEST_GAMES = '1'
npm test -- --pool=threads --reporter=verbose --silent=false tests/game/mass-playtest.test.ts
```

Các bộ trong `CARD_DB` dùng dữ liệu engine. Những hệ mở rộng chỉ có mô tả Markdown dùng quái Main Deck theo chỉ số, kiểu quái và Scale ở catalog. Bộ thử Wrapped có cả 25 lá và hai lá nối Ngọt, Vocaloid. WR8 và WR-E1 chưa chạy hiệu ứng vì DSL thiếu điều kiện kiểm sân trống hoặc so với ATK hiện tại của nguồn. WR17 thử phản hồi một quái vừa được gọi. Phần chọn một mục tiêu trong nhóm triệu hồi đồng thời cần bổ sung dữ liệu nhóm vào engine.

### B-13 · Cao · Kích hoạt hiệu ứng quái từ tay chiếm ô Phép/Bẫy

- **Tái hiện.** Seed `120002`, nước 41, The Early Adopter bị đưa vào ô Phép/Bẫy. Seed `120008`, nước 393, `legalActions` cho Plot twist tự triệu hồi nhưng `applyAction` ném lỗi vì cả năm ô Phép/Bẫy đã kín.
- **Đã sửa.** Chỉ đưa Phép/Bẫy từ tay vào vùng kích hoạt. Quái vẫn ở tay cho tới khi trả chi phí hoặc đến bước giải quyết thực sự di chuyển lá. Test kiểm cả khi ô Phép/Bẫy còn trống và khi đã đầy. [Konami, Effect Veiler](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=8933&ope=2)
- **Test.** `tests/engine/effect-from.test.ts`.

### B-14 · Trung bình · Quái Pendulum úp trên sân đi vào mộ

- **Tái hiện.** Seed `120001`, nước 167, dùng một Pendulum úp làm vật tế để triệu hồi Tôi có công chuyện.
- **Đã sửa.** Khi Pendulum trên sân sắp vào mộ, đưa nó về Extra Deck ngửa, kể cả lá đang úp. Test kiểm vật tế và quái úp bị hiệu ứng phá. [Konami, Pendulum úp bị phá](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?fid=13227&ope=5&request_locale=ja)
- **Test.** `tests/engine/pendulum.test.ts`.

### B-15 · Trung bình · Replay mở lại thời điểm tuyên bố tấn công

- **Tái hiện.** Seed `120069`, nước 457, Roboticist hồi sinh Soft Hearts Club trong Battle Step. Khi chọn lại mục tiêu, engine phát thêm `attackDeclared`, cho Bẫy chỉ dùng lúc tuyên bố tấn công một cơ hội kích hoạt nữa.
- **Đã sửa.** Replay tiếp tục đòn đã tuyên bố và phát sự kiện chọn mục tiêu mới. Bẫy theo `attackDeclared` không được kích hoạt lại. [Konami, Official Rulebook v10, Replay](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=22)
- **Test.** `tests/engine/review-fixes.test.ts`.

### B-16 · Trung bình · Pendulum chưa vào sân bị vô hiệu nhưng quay về Extra Deck

- **Tái hiện.** Các tình huống kiểm tra phụ của B-14 dùng seed `1`. Vô hiệu việc kích hoạt một Scale từ tay hoặc vô hiệu cả nhóm được triệu hồi Pendulum. Các lá đang giữ chỗ bị xử lý như đã lên sân.
- **Đã sửa.** Đưa lá bị vô hiệu vào mộ và không phát `leftField` cho chỗ giữ tạm. Việc vô hiệu kích hoạt Scale chỉ phát sự kiện phá nếu hiệu ứng phản hồi thực sự phá lá. Kiểm quái trong nhóm đến từ cả tay lẫn Extra Deck. [Konami, vô hiệu kích hoạt Scale](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?fid=15450&ope=5&request_locale=ja), [Konami, vô hiệu triệu hồi Pendulum](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?fid=13150&ope=5&request_locale=ja)
- **Test.** `tests/engine/pendulum.test.ts` và `tests/engine/pendulum-summon.test.ts`.

### B-17 · Cao · Hachune Miku rời mộ trước khi kích hoạt hiệu ứng tìm bài

- **Tái hiện.** Gửi Hachune Miku từ tay xuống mộ, thu trigger rồi loại lá trước khi xếp chuỗi. Một sự kiện gửi cũ cũng kích hoạt sai nếu lá đã rời mộ và được gửi vào lại trước lúc thu trigger.
- **Đã sửa.** Hiệu ứng tìm bài kích hoạt ở mộ. Engine ghi `moveSeq` của lần gửi và đối chiếu khi thu lẫn khi xếp trigger. Khi lá còn ở mộ, hiệu ứng vẫn tìm một lá Miku khác tên. [Konami, Quy tắc cập nhật 2021, mục 2](https://www.yugioh-card.com/en/play/2021_rules_update/), [Konami, hỏi đáp về hiệu ứng khi đã rời mộ](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?fid=24070&ope=5&request_locale=ja&tag=-1)
- **Test.** `tests/engine/triggers.test.ts`.

### B-18 · Trung bình · Hiệu ứng Lật cho chọn quái đã thua chiến đấu

- **Tái hiện.** Lượt 3, Vô Tri đánh `test-flip` đang úp. Khi mở prompt Lật, `test-flip` đã nằm trong `attack.destroyed` và vẫn còn trên sân đến cuối Damage Step. Trước bản sửa, prompt đưa cả hai quái vào danh sách.
- **Đã sửa trong `bcddc86`.** Bộ lọc bỏ quái đã bị xác định phá. Test task 34 đòi đúng danh sách `[Vô Tri]` và kiểm engine từ chối chọn `test-flip`. [Konami, Official Rulebook v10, Activation of a Flip Effect](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23)
- **Test.** `tests/engine/battle.test.ts`.

### B-19 · Thấp · Thiếu bài kiểm hiệu ứng Standby lượt đầu

- **Đã bổ sung test.** Từ Draw Phase lượt 1, đặt sẵn Phép Duy trì `r-standby` ngửa trong tình huống kiểm thử. Khi vào Standby, hiệu ứng vào chuỗi. Sau lượt phản hồi, người chơi hồi 100 LP rồi có thể sang Main 1.
- **Test.** `tests/rules/turn.test.ts`, mục §1.2.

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
