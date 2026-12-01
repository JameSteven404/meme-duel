# Meme Duel — Kế hoạch 3: Synchro + Xyz

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Engine chơi được triệu hồi Synchro và Xyz đúng Master Rule hiện hành, gồm triệu hồi bằng thủ tục gốc (inherent), nguyên liệu Xyz (overlay), tháo nguyên liệu làm cost, và trigger "khi được dùng làm nguyên liệu".

**Architecture:** Synchro/Xyz là thủ tục triệu hồi gốc, không đi qua chain. Thêm Action mới `extraSummon` cho người đang có lượt ở Main Phase khi trạng thái mở. Action này chạy chuỗi prompt (`materials` → `zone`) giống Dung hợp, rồi mở cửa sổ "summoning" (chỉ Tốc độ 3), dùng lại `pendingSummon` của kế hoạch 1. Nguyên liệu Xyz nằm trong zone mới `overlay`, gắn với quái Xyz qua `CardInst.overlay`.

**Tech Stack:** TypeScript strict, Vitest, không thêm dependency.

**Spec:** `docs/superpowers/specs/2026-12-01-meme-duel-design.md` (mục 6, 7). Danh sách bài: `docs/card-list-v1.md` (hệ Toang: Synchro; hệ Hội Anh Em: Xyz; trung lập "Tổng tài", "Hội người ổn"), `docs/cards/expansion-07.md` (CKG: Xyz, CK10 tính là 2 nguyên liệu).

**Đọc trước khi làm:** `src/engine/types.ts`, `src/cards/schema.ts`, `src/engine/zones.ts`, `src/engine/fusion.ts`, `src/engine/summon.ts` (`pendingSummon`, `finishSummon`), `src/engine/apply.ts`, `src/engine/legal.ts`, `src/engine/activate.ts` (cost), `tests/helpers/scenario.ts`, `tests/fixtures/cards.ts`.

## Global Constraints

- Mọi ràng buộc của kế hoạch 1 và 2 vẫn áp dụng: tất định theo seed, không DOM, không mạng, log bằng tiếng Việt. Quái từ Extra Deck vào MMZ hoặc EMZ (`freeSummonZones(s, p, true)`); mỗi người giữ tối đa 1 quái ở EMZ. Áp dụng luật Nomi qua `properlySummoned`.
- **Synchro:** 1 Tuner ngửa + 1 hoặc nhiều quái không phải Tuner ngửa trên sân của mình. Tổng số sao bằng **đúng** số sao của quái Synchro. Token dùng được làm nguyên liệu. Quái không có sao (Xyz, Link) không dùng được. Nguyên liệu vào mộ (`reason: 'material'`).
- **Xyz:** N quái ngửa trên sân của mình có **cùng số sao** bằng hạng (rank) của quái Xyz. Quái Xyz không có sao: mọi filter hay điều kiện theo sao bỏ qua quái Xyz. **Token không làm được nguyên liệu Xyz.** Nguyên liệu nằm dưới quái Xyz (zone `overlay`), không phải lá trên sân, không bị chọn làm mục tiêu bằng filter thông thường. Khi quái Xyz rời sân, mọi nguyên liệu của nó vào mộ.
- Triệu hồi Synchro/Xyz bằng thủ tục gốc là Special Summon không dùng chain. Đối thủ chỉ được phản hồi bằng Tốc độ 3 trong cửa sổ "summoning" (ví dụ `y-kien-hay`). Bị vô hiệu thì quái bị phá, còn nguyên liệu vẫn ở mộ.
- Chỉ người đang có lượt, ở `main1`/`main2`, trạng thái mở (không chain, không prompt), mới được dùng `extraSummon`. Không giới hạn số lần mỗi lượt.

## Review Focus

1. Token "Thằng bạn" cùng sao bị đưa vào tổ hợp nguyên liệu Xyz: không hợp lệ, không xuất hiện trong `legalActions`. Với Synchro thì token vẫn hợp lệ. *(Test ở Task 4.)*
2. Quái Xyz có 2 nguyên liệu bị bounce: quái về Extra Deck, cả 2 nguyên liệu vào mộ, không lá nào kẹt ở zone `overlay`. *(Test ở Task 2.)*
3. Triệu hồi Synchro bị `y-kien-hay` vô hiệu: quái Synchro bị phá (vào mộ, `properlySummoned` vẫn false), nguyên liệu nằm trong mộ, trigger "khi được dùng làm nguyên liệu" vẫn chạy. *(Test ở Task 3.)*
4. Tháo nguyên liệu làm cost khi quái Xyz không còn đủ nguyên liệu: hiệu ứng không kích hoạt được (`canActivate` false). *(Test ở Task 4.)*
5. Quái úp mặt hoặc quái Xyz (không có sao) không làm được nguyên liệu Synchro. *(Test ở Task 3.)*

---

### Task 1: Schema + validator + bộ lá test

**Files:**
- Modify: `src/cards/schema.ts`, `src/cards/validate.ts`, `src/engine/types.ts`, `src/engine/setup.ts` (khởi tạo `overlay: []`), `tests/fixtures/cards.ts`, `tests/helpers/scenario.ts` (thêm `overlay?: string[]` cho quái trong `mmz`/`emz`)
- Test: `tests/cards/validate.test.ts`

**Interfaces:**
- Produces (`schema.ts`):
  - `Zone` thêm `'overlay'`.
  - `CardDef.rank?: number`.
  - `CardDef.synchroMaterials?: { tuner?: Filter; nonTuner?: Filter; nonTunerMin?: number; nonTunerMax?: number }`: mặc định `nonTunerMin` = 1, `nonTunerMax` không giới hạn.
  - `CardDef.xyzMaterials?: { count: number; filter?: Filter; alt?: { onTopOf: Filter; condition?: Condition } }`: `alt` là cách triệu hồi thay thế, chồng lên một quái Xyz đang có trên sân khi `condition` đúng. Quái cũ cùng nguyên liệu của nó trở thành nguyên liệu của quái mới.
  - `CardDef.materialCountAs?: number`: khi làm nguyên liệu Xyz, lá này tính là N nguyên liệu (CK10).
  - `ActionType` thêm `'attachMaterial' | 'detachMaterial'`; `ActionDef` dùng `count` và `target` có sẵn.
  - `GameEventType` thêm `'synchroSummoned' | 'xyzSummoned' | 'usedAsMaterial' | 'detached'`. Event `usedAsMaterial` có `amount` = mã kiểu (1 = synchro, 2 = xyz, 3 = fusion, 4 = ritual) và `card` = nguyên liệu. Nếu tiện hơn, thêm trường `materialFor?: 'fusion' | 'ritual' | 'synchro' | 'xyz'` vào `GameEvent` thay cho `amount`.
- Produces (`types.ts`): `CardInst.overlay: number[]`; `Action` thêm `{ type: 'extraSummon'; uid: number; method: 'synchro' | 'xyz' | 'xyzAlt' }`; `Prompt.kind` dùng lại `'materials' | 'zone'`.
- Validator:
  - quái `synchro` phải có `level` và `synchroMaterials`;
  - quái `xyz` phải có `rank`, `xyzMaterials`, và **không** có `level`;
  - lá có `rank` mà không phải `xyz` là lỗi.

**Lá test mới** (theo danh sách bài):
- `toang-toan-tap`: Synchro L8 2800/2200, tag `toang`; trigger `synchroSummoned` (self) → `specialSummon` 1 quái Toang từ mộ.
- `on-ma`: Synchro L4 1800/1500, tag `mat-cuoi`; `synchroMaterials: { nonTuner: { tag: 'mat-cuoi' } }`; trigger `destroyed` → `draw 1`.
- `dong-nhu-kien`: Xyz R4 2200/1800, `xyzMaterials: { count: 2 }`; `modifiers` +300 ATK cho mỗi nguyên liệu (thêm `per: 'overlayCount'` vào `Amount`); ignition: cost `detachMaterial 1` → `destroy` 1 lá.
- `hoi-ae-cot-cheo`: Xyz R3 1800/1500, `xyzMaterials: { count: 2 }`; ignition: cost `detachMaterial 1` → `summonToken` 2 "Thằng bạn" (L3 0/0).
- `tong-tai`: Xyz R4 2400/2000, `xyzMaterials: { count: 2 }`, trung lập.
- `dai-dai-di`: Q L4 1600/800, tag `hoi-ae`; trigger `usedAsMaterial` (self, xyz) → quái Xyz đó +500 ATK.
- `thang-ban-than`: Q L3 1200/1200, tag `hoi-ae`; trigger `usedAsMaterial` (self, xyz) → `summonToken` 1 "Thằng bạn".
- `ck10`: Q L2 500/500, tag `ckg` + `toang`, `materialCountAs: 2` (chỉ khi làm nguyên liệu cho quái Xyz tag `ckg`; ghi điều kiện bằng `xyzMaterials.filter` phía quái nhận, đơn giản nhất là áp cho mọi Xyz và ghi chú điều này); trigger `detached` (self) → `draw 1`.
- `bd-e5`: Xyz R5 2600/2000, tag `bong-da`, `xyzMaterials: { count: 2, alt: { onTopOf: { tag: 'bong-da' }, condition: { control: { filter: { tag: 'bong-da' }, min: 1 } } } }` (thay cho điều kiện "3 Bàn Thắng" vì counter chưa có, ghi chú trong fixture).
- Dùng lại: `toang-roi` (Tuner L2), `chan-zn` (Tuner L3), `mat-cuoi` (Tuner L1), `vo-tri` (L4), `thu-hai` (L4 Toang), `y-kien-hay`.

- [ ] **Step 1: Viết test thất bại:** validator từ chối Xyz có `level`, từ chối Synchro thiếu `synchroMaterials`, chấp nhận mọi lá test mới.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): schema Synchro/Xyz`.

---

### Task 2: Nguyên liệu Xyz (overlay), quái không sao

**Files:**
- Create: `src/engine/overlay.ts`
- Modify: `src/engine/zones.ts` (quái Xyz rời sân thì nguyên liệu vào mộ), `src/engine/effects/actions.ts` (`attachMaterial`, `detachMaterial`), `src/engine/effects/filter.ts` (quái Xyz không khớp `levelMin`/`levelMax`; lá trong `overlay` chỉ khớp khi `filter.zone` chứa `'overlay'`), `src/engine/effects/amount.ts` (`overlayCount`), `src/engine/view.ts` (hiện nguyên liệu của quái ngửa)
- Test: `tests/engine/overlay.test.ts`

**Interfaces:**
- Produces:
  - `attach(s, xyzUid, uids: number[]): GameEvent[]`: chuyển các lá vào zone `overlay` và thêm vào `overlay` của quái Xyz. Nếu lá đang là quái Xyz có nguyên liệu, nguyên liệu của nó cũng chuyển theo (dùng cho `xyzAlt`).
  - `detach(s, xyzUid, uids: number[]): GameEvent[]`: chuyển các lá vào mộ, phát event `detached` (`card` = nguyên liệu, kèm uid quái Xyz) và `sentToGrave`.
  - `levelOf(def): number | null`: trả về null với quái Xyz và quái Link.
- `moveCard` đưa quái Xyz rời sân thì gửi mọi lá trong `overlay` vào mộ trước, theo cùng bước. Token có trong `overlay` thì biến mất (thực tế không xảy ra vì token không làm được nguyên liệu Xyz).

- [ ] **Step 1: Viết test thất bại:**
  - `attach` 2 lá vào `dong-nhu-kien` → `overlay.length === 2`, hai lá ở zone `overlay`, `currentAtk === 2800`;
  - `detachMaterial 1` → 1 lá vào mộ, có event `detached`, ATK giảm còn 2500;
  - **(Review Focus 2)** bounce `dong-nhu-kien` có 2 nguyên liệu → quái về Extra Deck, 2 lá vào mộ, không lá nào còn ở zone `overlay`;
  - filter `{ levelMax: 4 }` không chọn `dong-nhu-kien`; filter mặc định không chọn lá trong `overlay`;
  - `viewFor` của đối thủ thấy được số lượng và mặt ngửa của nguyên liệu.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy test. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): nguyên liệu Xyz (overlay)`.

---

### Task 3: Triệu hồi Synchro

**Files:**
- Create: `src/engine/synchro.ts`
- Modify: `src/engine/apply.ts` (action `extraSummon`, `respond` cho `materials`/`zone`), `src/engine/legal.ts`, `src/engine/summon.ts` (dùng chung cửa sổ summoning và `finishSummon` cho thủ tục gốc), `src/engine/triggers.ts` (event `usedAsMaterial`)
- Test: `tests/engine/synchro.test.ts`

**Interfaces:**
- Produces:
  - `synchroOptions(s, p): { monster: number; materialSets: number[][] }[]`: với mỗi quái Synchro trong Extra Deck, liệt kê tổ hợp gồm đúng 1 Tuner ngửa khớp `tuner` và từ `nonTunerMin` tới `nonTunerMax` quái không phải Tuner ngửa khớp `nonTuner`, tổng sao đúng bằng. Quái không có sao bị loại. Phải còn ô sau khi nguyên liệu rời sân (`freeSummonZones(s, p, true)` tính trên trạng thái giả định nguyên liệu đã rời). Tối đa 50 tổ hợp mỗi quái, giữ comment shortcut như kế hoạch trước.
  - `extraSummon` với `method: 'synchro'`: prompt `materials` → nguyên liệu vào mộ (event `sentToGrave` `reason: 'material'`, `usedAsMaterial`) → prompt `zone` (nếu có hơn 1 ô) → quái lên sân, ngửa, thế công → `pendingSummon` mở cửa sổ summoning cho đối thủ. Nếu đối thủ không vô hiệu: `properlySummoned = true`, phát `summoned`, `specialSummoned`, `synchroSummoned`, tăng `specialSummonsThisTurn`. Nếu bị vô hiệu: phá quái, không phát `synchroSummoned`, nguyên liệu vẫn ở mộ.
  - Trigger `usedAsMaterial` được xếp hàng sau khi việc triệu hồi kết thúc (thành công hay bị vô hiệu), như trigger thường.
- `legalActions`: ở trạng thái mở có thêm `extraSummon` cho mỗi quái Synchro có ít nhất 1 tổ hợp.

- [ ] **Step 1: Viết test thất bại:**
  - `toang-roi` (Tuner L2) và `thu-hai` (L4) cùng `chan-zn`... cụ thể: Tuner L2 + L4 + Tuner? Không: Tuner L3 `chan-zn` + `thu-hai` L4 + 1 quái L1 → tổng 8 → `toang-toan-tap` lên sân, có event `synchroSummoned`, trigger hồi sinh 1 quái Toang từ mộ;
  - tổng 7 hoặc 9 → không có trong `synchroOptions`;
  - 2 Tuner (không còn quái không phải Tuner) → không hợp lệ;
  - **(Review Focus 5)** quái úp mặt, hoặc `dong-nhu-kien` làm nguyên liệu → không hợp lệ;
  - token "Thằng bạn" L3 + Tuner L1 → hợp lệ cho Synchro L4 `on-ma`; không hợp lệ nếu `nonTuner` yêu cầu tag `mat-cuoi` mà token không có (kiểm cả hai trường hợp);
  - **(Review Focus 3)** P1 úp `y-kien-hay` → vô hiệu triệu hồi Synchro → quái vào mộ, `properlySummoned` false, nguyên liệu ở mộ. Dùng một fixture `mat-trigger` (Q L4, trigger `usedAsMaterial` với mọi kiểu → `draw 1`) làm nguyên liệu, để kiểm trigger của nó vẫn chạy dù việc triệu hồi bị vô hiệu;
  - `extraSummon` trong Battle Phase hoặc khi còn chain → `IllegalActionError`.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): triệu hồi Synchro`.

---

### Task 4: Triệu hồi Xyz + tháo nguyên liệu

**Files:**
- Create: `src/engine/xyz.ts`
- Modify: `src/engine/apply.ts`, `src/engine/legal.ts`, `src/engine/activate.ts` (cost `detachMaterial`: `canActivate` kiểm đủ nguyên liệu; khi trả cost thì hỏi chọn nguyên liệu nếu nhiều hơn số cần tháo)
- Test: `tests/engine/xyz.test.ts`

**Interfaces:**
- Produces:
  - `xyzOptions(s, p): { monster: number; method: 'xyz' | 'xyzAlt'; materialSets: number[][] }[]`.
    - `xyz`: các tổ hợp quái ngửa cùng sao bằng `rank`, không phải token, khớp `filter`, tổng "giá trị" (mỗi lá tính 1, trừ lá có `materialCountAs`) bằng đúng `count`. Một lá có `materialCountAs` lớn hơn phần còn thiếu thì không dùng.
    - `xyzAlt`: mỗi quái Xyz ngửa của mình khớp `alt.onTopOf`, khi `alt.condition` đúng, là một tổ hợp 1 lá.
  - `extraSummon` với `method: 'xyz'`/`'xyzAlt'`: prompt `materials` → quái Xyz lên ô (prompt `zone`). Với `xyzAlt` thì quái mới thay đúng ô của quái cũ. Các nguyên liệu được `attach` (event `usedAsMaterial` với kiểu xyz) → cửa sổ summoning → `xyzSummoned`, `properlySummoned`. Nếu bị vô hiệu: quái Xyz bị phá, nguyên liệu của nó vào mộ.
  - Cost `detachMaterial { count: n }`: `canActivate` false nếu `overlay.length < n`; nếu có hơn n thì prompt `cost` để chọn nguyên liệu cần tháo; phát event `detached`.

- [ ] **Step 1: Viết test thất bại:**
  - hai `vo-tri` L4 → `tong-tai` R4: 2 nguyên liệu, `xyzSummoned`, `properlySummoned`;
  - `dai-dai-di` làm nguyên liệu → quái Xyz +500 ATK; `thang-ban-than` làm nguyên liệu → tạo 1 token;
  - **(Review Focus 1)** token "Thằng bạn" L3 + `thang-ban-than` L3 → không có trong `xyzOptions` của `hoi-ae-cot-cheo`, và không xuất hiện trong `legalActions`;
  - `ck10` (L2, tính là 2) → không dùng được cho R4 (khác sao); thêm một fixture L4 có `materialCountAs: 2` → một mình nó đủ cho `tong-tai`;
  - `dong-nhu-kien` tháo 1 nguyên liệu để phá 1 lá → có event `detached`; tháo tới khi hết nguyên liệu thì **(Review Focus 4)** `canActivate` false;
  - `hoi-ae-cot-cheo` tháo 1 → tạo 2 token;
  - `bd-e5` `xyzAlt` chồng lên một Xyz Bóng Đá có 1 nguyên liệu → `bd-e5` có 2 nguyên liệu (quái cũ cùng nguyên liệu của nó), nằm ở đúng ô cũ;
  - bị `y-kien-hay` vô hiệu → quái Xyz vào mộ, nguyên liệu vào mộ.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): triệu hồi Xyz + tháo nguyên liệu`.

---

### Task 5: Fuzz Synchro/Xyz + tất định + export

**Files:**
- Modify: `tests/engine/fuzz.test.ts` (bộ bài fuzz có thêm Tuner, quái cùng sao và Extra Deck chứa Synchro/Xyz), `tests/engine/determinism.test.ts`, `src/engine/index.ts` (export `synchroOptions`, `xyzOptions`, `attach`, `detach`, `levelOf`)

- [ ] **Step 1: Viết test thất bại:** fuzz 300 ván. Giữ mọi bất biến cũ, thêm:
  - không lá nào ở zone `overlay` mà không thuộc `overlay` của một quái Xyz đang trên sân;
  - token không bao giờ ở `overlay`;
  - tổng có ít nhất 1 lần Synchro và 1 lần Xyz thành công.

  Seed 77 vẫn cho cùng trạng thái sau hai lần chạy.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL nếu thiếu export hoặc fuzz tìm ra lỗi.
- [ ] **Step 3:** Sửa mọi lỗi fuzz tìm ra tại module gây lỗi, kèm một test hồi quy ghi seed.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck && npm run build`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `test(engine): fuzz Synchro/Xyz + export`.
