# Meme Duel — Kế hoạch 2: Dung hợp + Nghi lễ

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Engine chơi được Dung hợp (Fusion) và Nghi lễ (Ritual) đúng Master Rule hiện hành. Muốn vậy cần thêm Extra Deck, Extra Monster Zone, khái niệm "triệu hồi đúng cách" (proper summon) và nguyên liệu thay thế. Đồng thời đóng lỗi còn treo từ kế hoạch 1: bắt buộc có `targetSeqs`.

**Architecture:** Mở rộng engine của kế hoạch 1, không đổi kiến trúc: vẫn dùng state JSON, hàng đợi event, prompt và `respond`. Hai action mới của bộ thông dịch là `fusionSummon` và `ritualSummon`. Mỗi action chạy một chuỗi prompt (chọn quái → chọn nguyên liệu → chọn ô) bên trong việc resolve một link, theo cùng cơ chế prompt mà `continueActivation` đang dùng.

**Tech Stack:** TypeScript strict, Vitest; không thêm dependency.

**Spec:** `docs/superpowers/specs/2026-12-01-meme-duel-design.md` (mục 6, 7). Danh sách bài: `docs/card-list-v1.md` (hệ Cà Khịa, Toang, các lá trung lập "Thì? :)").

**Đọc trước khi làm:** `src/engine/types.ts`, `src/cards/schema.ts`, `src/engine/zones.ts`, `src/engine/effects/actions.ts`, `src/engine/activate.ts`, `src/engine/chain.ts`, `src/engine/apply.ts`, `src/engine/legal.ts`, `tests/helpers/scenario.ts`, `tests/fixtures/cards.ts`.

## Global Constraints

- Tất cả ràng buộc của kế hoạch 1 vẫn áp dụng: tất định theo seed, không DOM, không mạng, log bằng tiếng Việt; Main 40–60, Extra 0–15, tối đa 3 bản mỗi lá; LP 8000.
- Quái `monsterType` là `fusion`, `synchro`, `xyz` hoặc `link` chỉ được nằm trong Extra Deck. Quái `ritual` nằm trong Main Deck.
- Master Rule 2020: quái từ Extra Deck (Fusion, Synchro, Xyz) được triệu hồi vào Main Monster Zone **hoặc** vào Extra Monster Zone; quái Ritual (nằm trong Main Deck) **chỉ vào Main Monster Zone**. Hàm thực tế: `freeSummonZones(s, p, fromExtra: boolean)`; kế hoạch 3–4 gọi với `fromExtra = true`. (Sửa sau review cuối kế hoạch 2.) Mỗi người chỉ được điều khiển tối đa 1 quái trong EMZ. Người chơi tự chọn ô qua prompt `zone`.
- Quái Extra Deck rời sân mà đích là tay hoặc bộ bài thì quay về Extra Deck (úp mặt).
- **Proper summon (luật Nomi):** quái Fusion/Ritual chỉ được hồi sinh hoặc triệu hồi đặc biệt bằng hiệu ứng khác nếu trước đó đã từng được triệu hồi đúng cách. Ghi nhận bằng cờ `properlySummoned` trên `CardInst`; cờ này giữ nguyên khi lá vào mộ hay bị loại bỏ, và reset khi lá về Extra Deck, tay hoặc bộ bài. Quái Fusion/Ritual không được Normal Summon hay Set.
- Nguyên liệu Dung hợp và vật tế Nghi lễ được gửi vào mộ (`sentToGrave` kèm `reason: 'material'`), trừ khi lá nói là loại bỏ. Khi đó event là `banished` kèm `reason: 'material'`.

## Review Focus

1. Lá Dung hợp được kích hoạt, nhưng tới lúc resolve thì không còn tổ hợp nguyên liệu hợp lệ nào (đối thủ đã phá nguyên liệu bằng chain): link resolve mà không làm gì, phép vẫn vào mộ, engine không crash. *(Test ở Task 3.)*
2. Phép Nghi lễ được kích hoạt khi tổng số sao của vật tế đủ, nhưng vật tế bị bounce trong chain: không triệu hồi, vật tế còn lại không bị gửi vào mộ. *(Test ở Task 4.)*
3. Quái Fusion bị bounce về tay → nó về Extra Deck, không nằm trên tay. *(Test ở Task 2.)*
4. Hồi sinh một quái Fusion đã bị gửi thẳng từ Extra Deck vào mộ (chưa từng triệu hồi đúng cách): không được hồi sinh, và không có trong `candidates`. *(Test ở Task 2.)*
5. Cả hai EMZ đều đã có quái và mọi MMZ đều đầy: không kích hoạt được Dung hợp hay Nghi lễ, `canActivate` trả về false. *(Test ở Task 3.)*

---

### Task 1: Schema + validator + bắt buộc `targetSeqs`

**Files:**
- Modify: `src/cards/schema.ts`, `src/cards/validate.ts`, `src/engine/types.ts`, `src/engine/setup.ts`, `src/engine/effects/actions.ts`, mọi chỗ tạo `EffectCtx` hoặc `ChainLink`
- Modify: `tests/fixtures/cards.ts` (thêm lá ở dưới)
- Test: `tests/cards/validate.test.ts`, `tests/engine/setup.test.ts`, `tests/engine/effects.test.ts`

**Interfaces:**
- Produces (`schema.ts`):
  - `CardDef.fusionMaterials?: MaterialSpec[]`, với `MaterialSpec = { id?: string; filter?: Filter; count?: number }` (`count` mặc định 1; `id` là tên lá cụ thể, `filter` là "1 quái Cà Khịa" hay "1 quái bất kỳ").
  - `CardDef.ritualSpell?: string`: id của phép Nghi lễ dùng để gọi quái Ritual này.
  - `ActionType` thêm `'fusionSummon' | 'ritualSummon'`.
  - `ActionDef` thêm:
    - `fusion?: { filter?: Filter; materialZones?: Zone[]; afterDamagePerMaterial?: number }` (`materialZones` mặc định `['hand','mmz','emz']`);
    - `ritual?: { filter?: Filter; levelMode: 'atLeast' | 'exact'; tributeZones?: Zone[]; banishFromGy?: boolean }` (`tributeZones` mặc định `['hand','mmz','emz']`; `banishFromGy` cho phép loại bỏ quái trong mộ thay vật tế).
  - `StaticDef` thêm `'fusionSubstitute'`: lá có static này thay được 1 nguyên liệu có `id` cụ thể; không thay được nguyên liệu dạng `filter`.
  - `GameEventType` thêm `'fusionSummoned' | 'ritualSummoned' | 'banished'`. `GameEvent` thêm trường `reason?: 'material' | 'cost' | 'effect' | 'battle'`.
- Produces (`types.ts`): `CardInst.properlySummoned: boolean`; `ChainLink.targetSeqs: number[]` và `EffectCtx.targetSeqs: number[]` **bắt buộc**, bỏ nhánh fallback "thiếu targetSeqs" trong `actions.ts`.
- `validateCard` báo lỗi khi: lá `fusion` thiếu `fusionMaterials`; lá `ritual` thiếu `ritualSpell`; lá có `fusionMaterials` mà không phải `fusion`.
- `createGame`: lá Extra Deck nằm trong `main`, hoặc lá Main Deck nằm trong `extra`, thì ném `DeckError`.

**Lá test mới** (theo `docs/card-list-v1.md`):
- `ca-khia-fusion`: Phép Dung hợp "Cà khịa", `fusionSummon { filter: { tag: 'ca-khia' }, afterDamagePerMaterial: 300 }`.
- `ga`: L1 300/300, tag `ca-khia`, static `fusionSubstitute`.
- `thi-max`: Fusion L7 2500/2000, nguyên liệu `[{ id: 'thi' }, { filter: { tag: 'ca-khia' } }]`, static `taunt`.
- `thi-mat-cuoi`: Fusion L8 3000/3000, nguyên liệu `[{ id: 'thi' }, { id: 'mat-cuoi' }]`, static `taunt` và `cannotBeDestroyedByEffect`. Nếu static này chưa có thì thêm vào `StaticDef` và `continuous.ts`/`actions.ts`.
- `bao-thu-vo-doi`: Fusion L6, nguyên liệu `[{ id: 'bao-thu' }, { filter: { attribute: 'Lửa' } }]`, trigger `destroyed` → `damage 1500`.
- `le-cung-deadline`: Phép Nghi lễ, `ritualSummon { filter: { tag: 'toang' }, levelMode: 'atLeast', banishFromGy: true }`.
- `cot-song`: Ritual L8 2800/2600, tag `toang`, `ritualSpell: 'le-cung-deadline'`, ignition 1 lần/lượt `specialSummon` 1 quái Toang từ mộ.
- `hoi-sinh-sau-deadline`: Ritual L6 2400/2000, `ritualSpell: 'le-cung-deadline'`, trigger `ritualSummoned` (self) → `search` 1 quái Toang từ mộ.
- `hoi-sinh`: Bẫy thường, `specialSummon` 1 quái từ mộ của bạn (để test luật Nomi).

- [ ] **Step 1: Viết test thất bại:**
  - validator từ chối `fusion` không có `fusionMaterials` và `ritual` không có `ritualSpell`;
  - `createGame` với `thi-max` nằm trong `main` thì ném `DeckError`;
  - một test trong `effects.test.ts` đổi sang dùng `targetSeqs` bắt buộc, và kiểm tra lá `luong-ve` (mục tiêu ở mộ, action `{select:'chosen'}`) thêm đúng lá từ mộ lên tay.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code. Sửa mọi lỗi typecheck phát sinh do `targetSeqs` bắt buộc.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): schema Dung hợp/Nghi lễ, targetSeqs bắt buộc`.

---

### Task 2: Extra Deck, EMZ, proper summon trong `moveCard`

**Files:**
- Modify: `src/engine/zones.ts`, `src/engine/setup.ts`, `src/engine/effects/actions.ts` (`specialSummon`), `src/engine/effects/filter.ts`, `src/engine/view.ts`
- Test: `tests/engine/extra-deck.test.ts`

**Interfaces:**
- Produces:
  - `isExtraDeckMonster(def: CardDef): boolean` trong `zones.ts`.
  - `moveCard`: quái Extra Deck có đích là `hand` hoặc `deck` thì vào `extra`, úp mặt. `properlySummoned` reset khi vào `extra`, `hand` hoặc `deck`.
  - `freeSummonZones(s, p): { zone: 'mmz' | 'emz'; index: number }[]`: các ô hợp lệ cho quái từ Extra Deck và quái Ritual. Gồm mọi MMZ trống; cộng EMZ trống nếu `p` chưa điều khiển quái nào trong EMZ.
  - `specialSummon` từ mộ hoặc loại bỏ bỏ qua quái Fusion/Ritual có `properlySummoned === false`, và `candidates` cũng không trả về chúng.
  - `viewFor` hiện Extra Deck của mình đầy đủ, của đối thủ chỉ hiện số lá. Riêng quái Pendulum ngửa trong Extra (kế hoạch 4) thì sẽ hiện, nên ghi sẵn một dòng comment ở chỗ đó.

- [ ] **Step 1: Viết test thất bại:**
  - **(Review Focus 3)** quái Fusion trên sân bị `bounce` → nằm trong `extra`, úp mặt, `properlySummoned` thành false;
  - **(Review Focus 4)** một quái Fusion được `sendToGrave` thẳng từ Extra Deck → `hoi-sinh` không chọn được nó, không có trong `candidates`;
  - một quái Fusion đã được triệu hồi đúng cách (`properlySummoned = true`) rồi bị phá → `hoi-sinh` hồi sinh được;
  - `freeSummonZones` khi P0 đang giữ một EMZ → không còn EMZ nào trong danh sách; khi chưa giữ → có cả 2 EMZ (nếu cả hai đều trống);
  - `viewFor(s, 1)` không lộ `defId` của các lá trong Extra Deck của P0.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy test. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): Extra Deck, EMZ, proper summon`.

---

### Task 3: Dung hợp (`fusionSummon`)

**Files:**
- Create: `src/engine/fusion.ts`
- Modify: `src/engine/effects/actions.ts` (gọi sang `fusion.ts`), `src/engine/apply.ts` (xử lý `respond` cho các prompt mới), `src/engine/activate.ts` (`canActivate` kiểm tra có ít nhất 1 Dung hợp làm được), `src/engine/legal.ts`
- Test: `tests/engine/fusion.test.ts`

**Interfaces:**
- Produces:
  - `fusionOptions(s, p, spec): { monster: number; materialSets: number[][] }[]`: với từng quái Fusion trong Extra Deck của `p` khớp `spec.filter`, liệt kê các tổ hợp nguyên liệu hợp lệ lấy từ `spec.materialZones`, có tính `fusionSubstitute`. Nếu `freeSummonZones` rỗng thì trả về rỗng, có xét tới việc chính các nguyên liệu trên sân sẽ rời đi và làm trống ô.
  - Prompt mới `kind`: `'fusionMonster' | 'materials' | 'zone'`; thêm vào union `Prompt.kind`.
  - Lúc resolve: prompt `fusionMonster` (chọn quái) → prompt `materials` (chọn đúng một tổ hợp; `options` là uid các lá ứng viên, còn tổ hợp hợp lệ được kiểm khi `respond`) → nguyên liệu vào mộ (`reason: 'material'`) → prompt `zone` nếu có hơn 1 ô → quái lên sân ngửa ở thế công, `properlySummoned = true`, `summonedTurn = turn`. Event phát ra: `summoned`, `specialSummoned`, `fusionSummoned`. Sau đó chạy `afterDamagePerMaterial` nếu có.
  - Nếu tới lúc resolve không còn lựa chọn nào thì không làm gì và ghi log "Không còn nguyên liệu".
- Ràng buộc với `legalActions`: mọi prompt mới đều có `respond` hợp lệ. Prompt `materials` liệt kê tối đa 50 tổ hợp (giữ comment shortcut như kế hoạch 1).

- [ ] **Step 1: Viết test thất bại:**
  - có `thi` + `oi-doi-oi` (Cà Khịa) trên tay, kích hoạt `ca-khia-fusion` → chọn `thi-max` → hai nguyên liệu vào mộ → `thi-max` lên sân, `properlySummoned`, có event `fusionSummoned`, LP đối thủ −600;
  - `ga` thay cho `thi` khi Dung hợp `thi-max` → hợp lệ; `ga` không thay được nguyên liệu dạng `filter` → tổ hợp `ga + ga` cho `thi-max` không hợp lệ;
  - Dung hợp bằng nguyên liệu trên sân khi MMZ đầy → nguyên liệu rời sân làm trống ô, nên vẫn hợp lệ;
  - **(Review Focus 5)** MMZ đầy, không nguyên liệu nào nằm trên sân, cả 2 EMZ đã có quái → `canActivate` của `ca-khia-fusion` là false;
  - **(Review Focus 1)** P1 phản hồi bằng `block`/bounce lấy đi nguyên liệu trên sân → khi resolve không còn tổ hợp nào → không triệu hồi, `ca-khia-fusion` vào mộ, không crash;
  - `thi-mat-cuoi` có `taunt`, nên đối thủ phải tấn công nó (dùng lại luật taunt ở `battle.ts`).
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): Dung hợp`.

---

### Task 4: Nghi lễ (`ritualSummon`)

**Files:**
- Create: `src/engine/ritual.ts`
- Modify: `src/engine/effects/actions.ts`, `src/engine/apply.ts`, `src/engine/activate.ts`, `src/engine/legal.ts`, `src/engine/summon.ts` (cấm Normal Summon/Set quái Ritual)
- Test: `tests/engine/ritual.test.ts`

**Interfaces:**
- Produces:
  - `ritualOptions(s, p, spec, spellId): { monster: number; tributeSets: number[][] }[]`: quái Ritual trên tay của `p` có `ritualSpell === spellId` và khớp `spec.filter`. Vật tế lấy từ `tributeZones` (cộng quái trong mộ nếu `banishFromGy`). Tổng số sao `≥` (khi `atLeast`) hoặc `=` (khi `exact`) sao của quái Ritual. Chính quái Ritual không được làm vật tế cho nó. Có xét `freeSummonZones` sau khi vật tế rời sân.
  - Lúc resolve: prompt `ritualMonster` → prompt `materials` → vật tế trên tay/sân vào mộ (`reason: 'material'`), vật tế trong mộ bị loại bỏ (`banished`, `reason: 'material'`) → prompt `zone` → quái Ritual lên sân, `properlySummoned`. Event phát ra: `summoned`, `specialSummoned`, `ritualSummoned`.
  - `atLeast`: một tổ hợp mà vẫn đủ sao khi bỏ bớt một vật tế thì **không hợp lệ**, đúng luật gốc: không được tế thừa.
  - `normalSummon` hoặc `set` quái `monsterType === 'ritual'` ném `IllegalActionError`.

- [ ] **Step 1: Viết test thất bại:**
  - `cot-song` (8 sao) trên tay, có `vo-tri` (4 sao) + `thu-hai` (4 sao, Toang) trên sân, kích hoạt `le-cung-deadline` → chọn hai vật tế → cả hai vào mộ → `cot-song` lên sân, có event `ritualSummoned`;
  - `banishFromGy`: chỉ có 1 quái 4 sao trên sân và 1 quái Toang 4 sao trong mộ → hợp lệ, quái trong mộ bị loại bỏ;
  - tổ hợp 4 + 4 + 2 cho quái 8 sao → không hợp lệ (tế thừa); 4 + 4 → hợp lệ;
  - Normal Summon `cot-song` → ném lỗi;
  - **(Review Focus 2)** P1 bounce một vật tế trong chain → tới lúc resolve thiếu sao, không có tổ hợp nào → không triệu hồi, vật tế còn lại vẫn ở chỗ cũ, phép vào mộ;
  - `hoi-sinh-sau-deadline` được Nghi lễ triệu hồi → trigger lấy 1 quái Toang từ mộ lên tay;
  - `cot-song` ignition hồi sinh 1 quái Toang từ mộ; lần thứ 2 trong cùng lượt thì không hợp lệ.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): Nghi lễ`.

---

### Task 5: Fuzz có Extra Deck + tất định + export

**Files:**
- Modify: `tests/engine/fuzz.test.ts` (bộ bài fuzz có thêm lá Dung hợp, Nghi lễ và Extra Deck 4–8 lá), `tests/engine/determinism.test.ts`, `src/engine/index.ts` (export `fusionOptions`, `ritualOptions`, `freeSummonZones`, `isExtraDeckMonster`)
- Test: các file trên

- [ ] **Step 1: Viết test thất bại:** fuzz 300 ván với bộ bài mới, giữ đủ các bất biến của kế hoạch 1 (không ném lỗi; với mọi state thì đúng một người có action). Thêm hai bất biến:
  - không bao giờ có hai quái của cùng một người nằm trong EMZ;
  - quái Extra Deck không bao giờ nằm trên tay hoặc trong Main Deck.

  Kiểm tra tổng cộng có ít nhất 1 lần Dung hợp và 1 lần Nghi lễ thành công qua 300 ván, để chắc fuzz có chạm tới tính năng mới. Test tất định với seed 77 vẫn giống hệt sau hai lần chạy.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL nếu còn thiếu export hoặc fuzz tìm ra lỗi.
- [ ] **Step 3:** Sửa mọi lỗi mà fuzz tìm ra ngay tại module gây lỗi, kèm một test hồi quy ghi seed đó.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck && npm run build`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `test(engine): fuzz Extra Deck + export Dung hợp/Nghi lễ`.
