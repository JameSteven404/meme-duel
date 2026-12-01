# Meme Duel — Kế hoạch 4: Pendulum + Link

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Engine chơi được triệu hồi Pendulum và Link đúng Master Rule hiện hành (bản 2020): ô Pendulum, Scale, hiệu ứng Pendulum tách riêng, quái Pendulum ngửa rời sân thì về Extra Deck ngửa; Link Rating, mũi tên Link, ô được trỏ tới, co-link, và static khoá ô `lockOppZonesInArrowColumns`.

**Architecture:** Ô Pendulum là `stz[0]` và `stz[4]`; lá Pendulum nằm ở đó được tính là Phép. Hiệu ứng Pendulum nằm trong `CardDef.pendulumEffects` và có `effectIndex` từ `PENDULUM_BASE` (100) trở lên, để link trên chain và khoá "1 lần/lượt" không lẫn với hiệu ứng quái. Hình học mũi tên dùng một lưới chung 3 hàng × 5 cột (MMZ đối thủ / EMZ / MMZ của P0). Ô cho quái từ Extra Deck tính qua một hàm duy nhất `extraZones`, nhận cờ `arrowsOnly` cho Link và Pendulum từ Extra Deck. Triệu hồi Link là `extraSummon` với `method: 'link'`, đi cùng đường prompt `materials` → `zone` → cửa sổ summoning như Synchro. Triệu hồi Pendulum là action mới `pendulumSummon`, chọn từng quái một (prompt `pendulumMonster` rồi `zone`), sau đó mở một cửa sổ summoning chung cho cả nhóm.

**Tech Stack:** TypeScript strict, Vitest, không thêm dependency.

**Spec:** `docs/superpowers/specs/2026-12-01-meme-duel-design.md` (mục 6, 7). Danh sách bài: `docs/card-list-v1.md` (hệ Lật Kèo: Pendulum; hệ Ai Hỏi: Link; trung lập "6-7", "Bạn bè xã giao"). Khoảng trống cần lấp: `docs/balance/engine-gaps.md`. Dữ liệu tham khảo: `docs/balance/effects-v1.json` (trường `materials.link` ở đó tương ứng với `linkMaterials` ở đây; phiên balance sẽ chuyển đổi).

**Đọc trước khi làm:** `src/cards/schema.ts`, `src/engine/types.ts`, `src/engine/zones.ts`, `src/engine/synchro.ts` (`zonesAfter`, `synchroStep`), `src/engine/summon.ts` (`summonWindow`, `finishSummon`, `pendingSummon`), `src/engine/activate.ts`, `src/engine/chain.ts`, `src/engine/triggers.ts`, `src/engine/continuous.ts`, `src/engine/effects/filter.ts`, `src/engine/legal.ts`, `src/engine/apply.ts`, `tests/helpers/scenario.ts`, `tests/fixtures/cards.ts`.

## Global Constraints

- Mọi ràng buộc của kế hoạch 1–3 vẫn áp dụng: tất định theo seed, không DOM, không mạng, log bằng tiếng Việt. Chỉ sửa `src/engine/`, `src/cards/schema.ts`, `src/cards/validate.ts`, `tests/engine/`, `tests/cards/`, `tests/fixtures/`, `tests/helpers/`.
- **Ô Pendulum** là ô Phép/Bẫy ngoài cùng `stz[0]` (trái) và `stz[4]` (phải), nhìn từ phía người điều khiển. Phép/Bẫy thường vẫn được đặt vào hai ô này. Lá Pendulum ngửa trong ô Pendulum được tính là **lá Phép**: filter `kind: 'spell'` khớp, filter `kind: 'monster'` không khớp.
- **Đặt lá Pendulum từ tay vào ô Pendulum** là kích hoạt lá Phép (Tốc độ 1, Pha Chính, trạng thái mở). Việc này mở chain, phát `activated` + `activateSpell`, và đối thủ phản hồi được (ví dụ "Ai hỏi" vô hiệu). Không úp lá Pendulum vào ô Phép/Bẫy. Đặt lá vào ô Pendulum bằng hiệu ứng (`placeInPendulumZone`) thì không phải kích hoạt.
- **Scale:** chỉ có hiệu lực khi cả hai ô Pendulum của mình có lá Pendulum ngửa. Quái gọi được có sao nằm **giữa hai Scale, không tính hai đầu** (Scale 2 và 7 → gọi được 3–6 sao). Hai Scale bằng nhau hoặc chênh nhau 1 thì không gọi được quái nào.
- **Triệu hồi Pendulum:** mỗi lượt 1 lần, cộng 1 lần nếu có static `extraPendulumSummon` đang hiệu lực. Gọi từ tay (mọi quái có sao trong khoảng, trừ quái Ritual) và từ Extra Deck (chỉ quái Pendulum **ngửa**). Đây là triệu hồi đặc biệt bằng thủ tục gốc, không dùng chain, có cửa sổ summoning (chỉ Tốc độ 3). Bị vô hiệu thì mọi quái trong lần triệu hồi đó bị phá.
- **Quái Pendulum ngửa trên sân** (MMZ, EMZ hoặc ô Pendulum) mà sắp vào mộ (bị phá, bị tế, làm nguyên liệu, bị gửi vào mộ) thì vào **Extra Deck ngửa**, không vào mộ và không phát `sentToGrave`. Event `destroyed` vẫn phát như thường. Quái Pendulum úp, hoặc lá Pendulum đi tới vùng khác (tay, bộ, loại bỏ), thì đi theo luật thường. Nguyên liệu Xyz không nằm trên sân nên khi tháo vẫn vào mộ.
- **Hiệu ứng Pendulum** chỉ có hiệu lực khi lá ở ô Pendulum. Ở đó hiệu ứng quái của lá không có hiệu lực. Ở mọi vùng khác thì ngược lại. Kích hoạt hiệu ứng Pendulum được tính là kích hoạt hiệu ứng lá Phép (event `activateSpell`).
- **Quái Link:** không có sao, không có DEF, luôn ở thế công. Không đổi thế, không úp, mọi hiệu ứng đổi thế bỏ qua nó. Link Rating từ 1 tới 6, số mũi tên đúng bằng Link Rating.
- **Nguyên liệu Link:** quái ngửa trên sân của mình, token dùng được. Mỗi lá tính 1, riêng quái Link được chọn tính 1 **hoặc** bằng Link Rating của nó. Tổng phải đúng bằng Link Rating, số lá nằm trong `min`..`max`. Nguyên liệu vào mộ (`reason: 'material'`), hoặc vào Extra Deck ngửa nếu là quái Pendulum ngửa.
- **Ô cho quái từ Extra Deck (Master Rule 2020):** Fusion/Synchro/Xyz vào bất kỳ MMZ trống hoặc EMZ (giữ nguyên như hiện tại). **Chỉ Link và Pendulum từ Extra Deck** mới bị giới hạn: được vào EMZ (nếu mình chưa giữ EMZ nào) hoặc MMZ trống của mình mà **ít nhất một mũi tên Link** (của quái Link ngửa bất kỳ trên sân, của cả hai bên) trỏ tới. Mũi tên tính trên trạng thái **sau khi** nguyên liệu đã rời sân.
- Luật Nomi áp dụng cho quái Link (`properlySummoned`).
- Ô bị `lockOppZonesInArrowColumns` khoá thì không dùng được cho mọi cách đưa quái vào MMZ (triệu hồi thường, đặc biệt, từ Extra Deck, chiếm quyền điều khiển). Quái đã ở sẵn trong ô đó vẫn ở lại.

## Review Focus

1. Triệu hồi Pendulum khi mình đã giữ EMZ và không có MMZ trống nào được mũi tên trỏ tới: quái Pendulum ngửa trong Extra Deck **không** được đưa vào lựa chọn, quái trên tay (có sao trong khoảng) vẫn gọi được vào MMZ trống. *(Test ở Task 5.)*
2. Quái Link rời sân thì mũi tên của nó mất: ô nó từng trỏ tới không còn là ô gọi Link/Pendulum từ Extra Deck. Quái Link dùng làm nguyên liệu cho quái Link mới cũng không cho mượn mũi tên. *(Test ở Task 3 và Task 4.)*
3. Quái Pendulum ngửa bị phá trong chiến đấu, bị phá bằng hiệu ứng, bị dùng làm nguyên liệu Synchro, hoặc lá trong ô Pendulum bị phá: đều vào Extra Deck ngửa, không vào mộ, không có `sentToGrave`. Quái Pendulum úp bị phá thì vào mộ. Bị loại bỏ thì vào vùng loại bỏ. *(Test ở Task 2.)*
4. Việc kích hoạt lá Pendulum bị "Ai hỏi" vô hiệu: lá rời ô Pendulum, vào Extra Deck ngửa, và không tạo Scale. *(Test ở Task 2.)*
5. Đang có "Không Ai Hỏi": đối thủ không đưa được quái vào các ô bị khoá bằng triệu hồi thường, triệu hồi đặc biệt hay từ Extra Deck. Khi "Không Ai Hỏi" rời sân hoặc bị vô hiệu thì hết khoá. Quái đã ở sẵn trong ô bị khoá vẫn ở lại. *(Test ở Task 3.)*

---

### Task 1: Schema + validator + bộ lá test

**Files:**
- Modify: `src/cards/schema.ts`, `src/cards/validate.ts`, `src/engine/types.ts`, `src/engine/setup.ts`, `src/engine/phases.ts` (reset bộ đếm mỗi lượt), `tests/fixtures/cards.ts`, `tests/helpers/scenario.ts`
- Test: `tests/cards/validate.test.ts`

**Interfaces:**
- Produces (`schema.ts`):
  - `export type LinkArrow = 'topLeft' | 'top' | 'topRight' | 'left' | 'right' | 'bottomLeft' | 'bottom' | 'bottomRight'`.
  - `CardDef.pendulumScale?: number` (0–13), `CardDef.pendulumEffects?: EffectDef[]`.
  - `CardDef.linkRating?: number`, `CardDef.linkArrows?: LinkArrow[]`.
  - `CardDef.linkMaterials?: { min: number; max?: number; filter?: Filter; include?: Filter; distinctTags?: boolean }`. `include`: ít nhất 1 nguyên liệu khớp. `distinctTags`: không có hai nguyên liệu nào chung tag.
  - `Filter` thêm `pendulum?: boolean`, `linkRatingMin?: number`, `monsterType?: MonsterType` (`'effect'` khớp mọi quái có `effects.length > 0`, các giá trị khác so khớp đúng), `pendulumSummonedThisTurn?: boolean`.
  - `GameEventType` thêm `'linkSummoned' | 'pendulumSummoned'`. `MaterialFor` thêm `'link'`.
  - `ActionType` thêm `'placeInPendulumZone'`.
  - `Condition.materialsInclude?: Filter`: đúng khi một trong các nguyên liệu đã dùng để triệu hồi lá mang hiệu ứng khớp filter.
  - `StaticDef` thêm `'extraPendulumSummon' | 'rightScaleIs7' | 'lockOppZonesInArrowColumns'`.
- Produces (`types.ts`):
  - `CardInst.pendulumSummonedTurn: number | null` (reset khi rời sân), `CardInst.summonMaterials: number[]` (uid nguyên liệu của lần triệu hồi Link/Synchro/Xyz/Fusion gần nhất; reset khi rời sân).
  - `PlayerState.pendulumSummonsThisTurn: number`, reset về 0 đầu mỗi lượt.
  - `Action` thêm `{ type: 'placePendulum'; uid: number; index: 0 | 4 }` và `{ type: 'pendulumSummon' }`. `extraSummon.method` thêm `'link'`.
  - `Prompt.kind` thêm `'pendulumMonster'`.
  - `GameState.pendingPendulum?: { player: PlayerId; picks: { uid: number; zone: number }[]; current?: number }`.
  - `pendingSummon` thêm `group?: { uid: number; seq: number }[]`: các quái khác được triệu hồi cùng lúc (Pendulum). Vô hiệu thì phá cả nhóm.
- Validator:
  - lá có `pendulumScale` hoặc `pendulumEffects` mà không có `pendulum: true` là lỗi; quái `pendulum: true` phải có `pendulumScale`;
  - quái `link` phải có `linkRating` 1–6, `linkArrows` không trùng, số mũi tên bằng `linkRating`, có `linkMaterials` với `min ≥ 1`, và **không** có `level`, `rank`, `def`;
  - lá có `linkRating`/`linkArrows` mà không phải `link` là lỗi.
- `scenario.ts`: `SideSpec.extraFaceUp?: string[]` (Extra Deck ngửa, thêm sau `extra`); `stz` chấp nhận lá Pendulum ngửa ở ô 0/4.

**Lá test mới** (theo danh sách bài; lá nào có id trong `effects-v1.json` thì dùng id đó):
- `quay-xe`: P[S2] Q L4 1500/1500, tag `lat-keo`. Pendulum: ignition 1 lần/lượt, condition `lpLowerThanOpponent`, target 1 quái ngửa → `swapStats` hết lượt. Quái: trigger `destroyed` (self), tuỳ chọn → `placeInPendulumZone` self.
- `toi-cong-chuyen`: P[S7] Q L6 2400/1200; trigger `pendulumSummoned` (self) → quái Lật Kèo ngửa của mình +500 ATK hết lượt.
- `chon-sai-nen-van-minh`: P[S6] Q L1 300/300; trigger `pendulumSummoned` (self) → đổi thế 1 quái ngửa của đối thủ.
- `toi-biet`: P[S5] **Normal** L4 1400/1600, không có hiệu ứng quái; Pendulum: ignition 1 lần/lượt → `draw 1` (thay cho "xem lá trên cùng", action đó chưa có; ghi chú trong fixture).
- `mission-failed`: P[S3] Q L4 1300/1500; trigger `destroyed` (self) → `draw 1` (thay cho tìm bài, ghi chú).
- `6-7`: P[S6] Q L7 2500/2000, tag `trung-lap`; Pendulum: continuous static `rightScaleIs7`.
- `seen-9-gio`: Link-1 800 ↓, `linkMaterials { min: 1, max: 1, filter: { tag: 'ai-hoi', levelMax: 4 } }`; trigger `linkSummoned` (self) → `draw 1`.
- `rep-tin-nhan`: Link-2 1700 ↙↘, `{ min: 2, max: 2 }`; trigger `linkSummoned` (self), condition `materialsInclude: { tag: 'ai-hoi' }` → `draw 1`.
- `khong-ai-hoi`: Link-3 2400 ←↓→, `{ min: 2, filter: { monsterType: 'effect' } }`; continuous static `lockOppZonesInArrowColumns`.
- `hoi-dong`: Link-4 3000 ↖↗↙↘, `{ min: 3, include: { monsterType: 'link', tag: 'ai-hoi' } }`.
- `cu-lua`: Link-2 1500 ↙↘, `{ min: 2, max: 2, include: { pendulum: true } }`; trigger `linkSummoned` (self) → `placeInPendulumZone` 1 quái Pendulum Lật Kèo chọn từ bộ.
- `ban-be-xa-giao`: Link-2 1800 ↓→, `{ min: 2, max: 2, distinctTags: true }`; trigger `linkSummoned` (self) → đổi thế 1 quái ngửa của đối thủ.
- `link-top`: Link-1 1000 ↑, `{ min: 1, max: 1 }`, không hiệu ứng (dùng cho test mũi tên).
- `san-khau`: Phép Sân, tag `lat-keo`: continuous static `cannotBeDestroyedByBattle` với `target.filter: { tag: 'lat-keo', pendulumSummonedThisTurn: true }`; continuous static `extraPendulumSummon` với condition `lpLowerThanOpponent`.
- `ai-hoi-q`: Q L4 1700/1000 tag `ai-hoi`, có 1 hiệu ứng trigger vô hại (để là "quái hiệu ứng").
- Dùng lại: `vo-tri` (L4 Normal), `y-kien-hay`, `ai-hoi-trap` (Bẫy Phản vô hiệu kích hoạt Phép), token "Thằng bạn", `chan-zn` (Tuner L3), một Synchro L7 nếu đã có (không thì thêm `synchro-l7`).

- [ ] **Step 1: Viết test thất bại:** validator từ chối Link có `def` hoặc `level`, từ chối Link có 2 mũi tên mà `linkRating: 3`, từ chối `pendulumScale` khi thiếu `pendulum: true`, chấp nhận mọi lá test mới.
- [ ] **Step 2:** Chạy `npx vitest run tests/cards/validate.test.ts`. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code (schema, types, khởi tạo trường mới ở `setup.ts`/`newCard`, reset ở `phases.ts`, validator, fixture, scenario).
- [ ] **Step 4:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): schema Pendulum/Link`.

---

### Task 2: Ô Pendulum, Scale, hiệu ứng Pendulum, về Extra Deck ngửa

**Files:**
- Create: `src/engine/pendulum.ts`
- Modify: `src/engine/zones.ts` (chuyển hướng vào Extra Deck ngửa; bỏ comment shortcut "ép úp"), `src/engine/activate.ts`, `src/engine/chain.ts`, `src/engine/triggers.ts`, `src/engine/continuous.ts`, `src/engine/legal.ts`, `src/engine/apply.ts`, `src/engine/effects/filter.ts` (`kind` trong ô Pendulum, `pendulum`), `src/engine/effects/actions.ts` (`placeInPendulumZone`), `src/engine/view.ts` (Extra Deck ngửa ai cũng thấy)
- Test: `tests/engine/pendulum.test.ts`

**Interfaces:**
- Produces (`pendulum.ts`):
  - `export const PENDULUM_BASE = 100`.
  - `effectAt(def: CardDef, i: number): EffectDef | undefined`: `i < 100` → `def.effects[i]`, ngược lại `def.pendulumEffects?.[i - 100]`.
  - `liveEffectIndices(s, uid): number[]`: lá Pendulum ngửa ở ô Pendulum → chỉ số hiệu ứng Pendulum; còn lại → chỉ số `effects`.
  - `inPendulumZone(s, uid): boolean`: lá có `pendulum`, ngửa, ở `stz[0]` hoặc `stz[4]` của người điều khiển.
  - `scaleOf(s, uid): number`: `pendulumScale`, trừ khi lá ở `stz[4]` và có static `rightScaleIs7` thì là 7.
  - `pendulumRange(s, p): { low: number; high: number } | null`: null nếu thiếu một trong hai ô.
  - `placePendulum(s, p, uid, index: 0 | 4): GameEvent[]`: chuyển lá lên ô ngửa, đẩy link `effectIndex: -1` (không hiệu ứng) lên chain, phát `activated`, `activateSpell`, trao priority cho đối thủ.
- Mọi chỗ đang dùng `def.effects[i]` hoặc duyệt `def.effects` (activate, chain, triggers, continuous, legal, `hasResponse`) chuyển sang `effectAt` / `liveEffectIndices`. Khoá 1 lần/lượt giữ dạng `${def.id}:${effectIndex}`, nên tự tách hiệu ứng Pendulum (≥ 100) khỏi hiệu ứng quái.
- `canActivate` với hiệu ứng Pendulum (chỉ số ≥ 100): lá phải ở ô Pendulum, không bị vô hiệu, kiểu `ignition` (Tốc độ 1) hoặc `quick` (Tốc độ 2). Event kích hoạt là `activateSpell`.
- `resolveChain` với link `effectIndex: -1`: không chạy action; lá ở lại ô (không dọn vào mộ). Nếu link bị vô hiệu thì lá bị phá (theo luật về Extra Deck ngửa).
- `moveCard`: `to === 'gy'`, lá đi từ vùng trên sân, đang ngửa, `def.pendulum`, không phải token → đổi thành `extra`, `faceUp: true`, không phát `sentToGrave`. Lá về Extra Deck theo đường khác thì úp như cũ.
- `placeInPendulumZone`: đưa mục tiêu vào ô Pendulum trống đầu tiên theo thứ tự `[0, 4]` của người điều khiển hiệu ứng, ngửa, không kích hoạt. Không còn ô thì không làm gì. Giữ comment `shortcut: luôn chọn ô trái trước, nâng thành prompt khi lá nào cần chọn bên`.
- `legalActions`: ở trạng thái mở trong Pha Chính, với mỗi lá Pendulum trên tay và mỗi ô `0`/`4` đang trống, thêm `placePendulum`. Lá Pendulum không có action `setSpellTrap`.

- [ ] **Step 1: Viết test thất bại:**
  - đặt `quay-xe` vào ô 0 và `toi-cong-chuyen` vào ô 4: hai lần chain riêng, có event `activateSpell`, `pendulumRange` = `{ low: 2, high: 7 }`;
  - lá trong ô Pendulum khớp `{ kind: 'spell' }`, không khớp `{ kind: 'monster' }`;
  - `6-7` ở ô 4 → `scaleOf` = 7; ở ô 0 → 6;
  - hiệu ứng Pendulum của `toi-biet` kích hoạt được khi ở ô Pendulum (`effectIndex` 100) và không có action đó khi lá ở MMZ; dùng xong thì không kích hoạt lại trong lượt;
  - **(Review Focus 3)** `quay-xe` ngửa ở MMZ bị phá trong chiến đấu → ở `extra`, `faceUp: true`, không có `sentToGrave`, có `destroyed`; trigger của nó đặt lại chính nó vào ô Pendulum. `mission-failed` úp bị phá → vào mộ. Lá trong ô Pendulum bị `destroy` → Extra Deck ngửa. `banish` → vùng loại bỏ;
  - **(Review Focus 4)** P1 úp `ai-hoi-trap`; P0 đặt `quay-xe` vào ô 0 → P1 vô hiệu → `quay-xe` ở Extra Deck ngửa, `stz[0]` trống, `pendulumRange` null;
  - `viewFor` của đối thủ thấy lá Pendulum ngửa trong Extra Deck, không thấy lá úp.
- [ ] **Step 2:** Chạy `npx vitest run tests/engine/pendulum.test.ts`. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): ô Pendulum, Scale, hiệu ứng Pendulum`.

---

### Task 3: Mũi tên Link, ô được trỏ tới, co-link, khoá ô

**Files:**
- Create: `src/engine/link.ts`
- Modify: `src/engine/zones.ts` (`freeSummonZones` và chọn ô MMZ mặc định trong `moveCard` bỏ ô bị khoá), `src/engine/synchro.ts` (`zonesAfter` chuyển sang gọi `extraZones`), `src/engine/summon.ts` (triệu hồi thường bỏ ô bị khoá), `src/engine/legal.ts` (quái Link không có `changePosition`), `src/engine/effects/actions.ts` (`changePosition` bỏ qua quái Link)
- Test: `tests/engine/link.test.ts`

**Interfaces:**
- Hệ toạ độ (ghi thành comment đầu `link.ts`): lưới nhìn từ phía P0. Hàng 0 là MMZ của P1, hàng 1 là EMZ (EMZ 0 ở cột 1, EMZ 1 ở cột 3), hàng 2 là MMZ của P0. MMZ i của P0 ở cột i; MMZ i của P1 ở cột `4 - i`. Mũi tên nhìn từ phía người điều khiển lá: với lá của P0, `top` = hàng − 1; với lá của P1, `top` = hàng + 1 và trái/phải đảo dấu. Ô ngoài lưới, hoặc ô hàng 1 ở cột 0/2/4, không phải là ô.
- Produces (`link.ts`):
  - `cellOf(s, uid): { row: number; col: number } | null` (null nếu lá không ở MMZ/EMZ).
  - `pointedCells(s, uid): { row: number; col: number }[]`: các ô mũi tên của quái Link ngửa trên sân trỏ tới. Lá không phải Link, hoặc không ở trên sân, trả về `[]`.
  - `linkedMmz(s, p, gone?: number[]): number[]`: chỉ số MMZ của p được ít nhất một quái Link (không nằm trong `gone`) trỏ tới.
  - `extraZones(s, p, opts: { gone?: number[]; arrowsOnly: boolean }): number[]`: mã ô (`zoneCode`) cho quái từ Extra Deck, tính như các lá trong `gone` đã rời sân. `arrowsOnly` (Link, Pendulum từ Extra Deck): MMZ trống, không bị khoá, nằm trong `linkedMmz`; cộng EMZ trống nếu p chưa giữ EMZ. Không có `arrowsOnly`: như `zonesAfter` hiện tại, trừ ô bị khoá.
  - `isLinked(s, uid): boolean`: quái nằm ở ô mà một quái Link trỏ tới.
  - `coLinked(s, a, b): boolean`: hai quái Link trỏ vào nhau.
  - `lockedMmz(s, p): number[]`: chỉ số MMZ của p bị khoá bởi `lockOppZonesInArrowColumns` của quái đối thủ (qua `hasStatic`, nên lá úp hoặc bị vô hiệu thì không khoá). Cột bị khoá là cột `c − 1` (nếu lá có mũi tên `left`) và `c + 1` (nếu có `right`), với `c` là cột của lá, chỉ lấy cột trong 0..4, kể cả khi vị trí đó ở hàng EMZ không phải là ô (lá ở EMZ cột 1 khoá cột 0 và 2). Khoá MMZ của p nằm ở các cột đó.
- `freeSummonZones(s, p, fromExtra)` giữ chữ ký, bỏ ô bị khoá. `moveCard` vào `mmz` mà không có `index` thì lấy ô trống đầu tiên không bị khoá. Có `index` mà ô đó bị khoá thì báo lỗi như ô đã có lá.

- [ ] **Step 1: Viết test thất bại:**
  - `link-top` của P0 ở MMZ 1 → `linkedMmz(s, 0)` rỗng; `pointedCells` là ô EMZ 0. Ở EMZ 0 → trỏ tới MMZ 3 của P1 (cột 1), nên `linkedMmz(s, 1)` = `[3]`;
  - `rep-tin-nhan` (↙↘) của P0 ở EMZ 1 → `linkedMmz(s, 0)` = `[2, 4]`; một `rep-tin-nhan` của P1 ở EMZ 0 (cột 1 nhìn từ P0) → ↙↘ của P1 trỏ xuống hàng 0, tức MMZ của P1 ở cột 0 và 2, `linkedMmz(s, 1)` = `[4, 2]` (so sánh không theo thứ tự);
  - `coLinked`: `link-top` (↑) của P0 ở MMZ 1 và `seen-9-gio` (↓) của P0 ở EMZ 0 → true, `isLinked` của cả hai là true; bounce `link-top` → `coLinked` false;
  - **(Review Focus 2)** bounce quái Link vừa trỏ tới MMZ 2 → `linkedMmz` không còn 2; `extraZones(s, 0, { arrowsOnly: true, gone: [uid quái Link] })` không chứa 2;
  - `extraZones` với `arrowsOnly: false` vẫn cho mọi MMZ trống (Fusion/Synchro/Xyz không bị ràng buộc);
  - **(Review Focus 5)** `khong-ai-hoi` của P0 ở EMZ 0 (cột 1; ← trỏ cột 0, → trỏ cột 2) → `lockedMmz(s, 1)` = MMZ của P1 ở cột 0 và 2 = `[4, 2]`. P1 triệu hồi thường chỉ được vào ô khác; `freeSummonZones(s, 1, true)` không có 2 và 4; quái đã ở MMZ 2 của P1 vẫn ở đó. `khong-ai-hoi` bị bounce, hoặc bị vô hiệu (`negatedUntilTurn`) → hết khoá;
  - quái Link không có action `changePosition`; hiệu ứng `changePosition` lên quái Link không đổi gì.
- [ ] **Step 2:** Chạy `npx vitest run tests/engine/link.test.ts`. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): mũi tên Link, ô được trỏ tới, khoá ô`.

---

### Task 4: Triệu hồi Link

**Files:**
- Create: `src/engine/linkSummon.ts`
- Modify: `src/engine/apply.ts` (`extraSummon` method `link`; `respond` cho `materials`/`zone` khi `pendingExtra.method === 'link'`), `src/engine/legal.ts`, `src/engine/effects/filter.ts` (`linkRatingMin`, `monsterType`, `nomiLocked` thêm `link`), `src/engine/effects/condition.ts` (`materialsInclude`), `src/engine/synchro.ts` và `src/engine/xyz.ts` (ghi `summonMaterials`)
- Test: `tests/engine/link-summon.test.ts`

**Interfaces:**
- Consumes: `extraZones` (Task 3), `summonWindow` (kế hoạch 3).
- Produces:
  - `linkOptions(s, p): { monster: number; materialSets: number[][] }[]`: với mỗi quái Link trong Extra Deck, các tổ hợp quái ngửa của p khớp `filter`, có ít nhất một lá khớp `include` (nếu có), thoả `distinctTags`, số lá trong `min..max` (mặc định `max` = `linkRating`). Tổng phải bằng đúng `linkRating`, với mỗi quái Link trong tổ hợp tính 1 hoặc bằng Link Rating của nó. Tổ hợp chỉ hợp lệ khi `extraZones(s, p, { gone: set, arrowsOnly: true })` khác rỗng. Tối đa 50 tổ hợp mỗi quái, giữ comment shortcut như `synchro.ts`.
  - `linkStep(s)` / `startLink(s, p, uid)`: cùng khuôn với `synchroStep`: prompt `materials` → nguyên liệu rời sân (event `sentToGrave` có `reason: 'material'` nếu vào mộ; event `usedAsMaterial` với `materialFor: 'link'`, `host`) → prompt `zone` chỉ gồm `extraZones(..., { arrowsOnly: true })` (bỏ qua prompt khi chỉ có 1 ô) → quái lên ô, ngửa, thế công → `summonWindow` với event `summoned`, `specialSummoned`, `linkSummoned`, `special: true`. Ghi `summonMaterials`.
- `legalActions`: thêm `extraSummon` `method: 'link'` cho mỗi quái có trong `linkOptions`.

- [ ] **Step 1: Viết test thất bại:**
  - 2 quái `vo-tri` → `rep-tin-nhan` lên EMZ, có `linkSummoned`, `properlySummoned`; vì không dùng quái Ai Hỏi nên không bốc (`materialsInclude` sai); dùng `ai-hoi-q` + `vo-tri` thì bốc 1 lá;
  - `seen-9-gio` (Link-1) + 1 quái → Link-2 khác: tính `seen-9-gio` là 1 → hợp lệ cho Link-2 cần 2 lá; Link-2 `rep-tin-nhan` + 1 quái → `khong-ai-hoi` (Link-3, `min: 2`) hợp lệ vì Link-2 tính là 2 (khi cả hai đều là quái hiệu ứng);
  - `hoi-dong` (Link-4, `min 3`, include quái Link Ai Hỏi): 3 quái thường không có quái Link → không hợp lệ; `seen-9-gio` + 3 quái → hợp lệ;
  - token "Thằng bạn" + `vo-tri` → `rep-tin-nhan` hợp lệ; `ban-be-xa-giao` với 2 lá chung tag → không hợp lệ;
  - quái úp không làm được nguyên liệu Link;
  - **(Review Focus 2)** P0 giữ EMZ bằng `rep-tin-nhan` (↙↘ trỏ MMZ 2 và 4), MMZ 2 và 4 có lá: dùng chính `rep-tin-nhan` + 1 quái để triệu hồi Link khác → EMZ của P0 trống sau khi nguyên liệu rời, nên tổ hợp hợp lệ và quái mới vào EMZ; nếu chỉ dùng hai quái MMZ khác mà giữ `rep-tin-nhan` ở EMZ và không có MMZ trống được trỏ tới thì không có tổ hợp;
  - quái Link vào MMZ chỉ khi ô đó được trỏ tới: P0 giữ EMZ 0 bằng `seen-9-gio` (↓ trỏ MMZ 1 đang trống), `vo-tri` ở MMZ 3 → triệu hồi Link `link-top` bằng `vo-tri` → không có prompt `zone`, `link-top` vào MMZ 1;
  - P1 úp `y-kien-hay` → vô hiệu triệu hồi Link → quái Link vào mộ (không về Extra Deck vì không phải Pendulum), `properlySummoned` false, nguyên liệu ở mộ, không có `linkSummoned`;
  - quái Link bị bounce → về Extra Deck; hồi sinh nó bằng hiệu ứng khi `properlySummoned` false → bị luật Nomi chặn;
  - `cu-lua` (include Pendulum): `quay-xe` ngửa làm nguyên liệu → vào Extra Deck ngửa, không vào mộ; trigger `linkSummoned` đặt 1 quái Pendulum Lật Kèo từ bộ vào ô Pendulum.
- [ ] **Step 2:** Chạy `npx vitest run tests/engine/link-summon.test.ts`. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): triệu hồi Link`.

---

### Task 5: Triệu hồi Pendulum

**Files:**
- Modify: `src/engine/pendulum.ts`, `src/engine/apply.ts` (action `pendulumSummon`, `respond` cho `pendulumMonster`/`zone` khi `pendingPendulum`), `src/engine/legal.ts`, `src/engine/summon.ts` (`pendingSummon.group`: vô hiệu thì phá cả nhóm, thành công thì phát event cho từng quái), `src/engine/effects/actions.ts` (`negate` lên lần triệu hồi đang chờ áp cho cả nhóm), `src/engine/effects/filter.ts` (`pendulumSummonedThisTurn`)
- Test: `tests/engine/pendulum-summon.test.ts`

**Interfaces:**
- Consumes: `pendulumRange`, `extraZones` (`arrowsOnly: true`), `summonWindow`.
- Produces (`pendulum.ts`):
  - `pendulumSummonsAllowed(s, p): number`: 1, cộng 1 nếu một lá p điều khiển có static `extraPendulumSummon` đang hiệu lực.
  - `pendulumCandidates(s, p, picks: { uid: number; zone: number }[]): number[]`: quái trên tay (không phải Ritual, có sao trong khoảng) còn MMZ trống không bị khoá ngoài các ô đã chọn; quái Pendulum ngửa trong Extra Deck có sao trong khoảng và còn ô trong `extraZones(..., { arrowsOnly: true })` ngoài các ô đã chọn (mỗi người chỉ 1 EMZ, tính cả EMZ vừa được chọn trong `picks`). Bỏ các lá đã chọn.
  - `startPendulumSummon(s, p)` / `pendulumStep(s)`: prompt `pendulumMonster` với `options` = `pendulumCandidates`, `min` = 1 nếu chưa chọn lá nào, ngược lại 0, `max` = 1. Trả lời rỗng nghĩa là xong. Chọn một lá thì hỏi prompt `zone` cho lá đó (bỏ qua nếu chỉ có 1 ô), rồi hỏi lá tiếp theo; hết ứng viên thì tự kết thúc. Khi xong: đưa tất cả lên ô đã chọn cùng lúc (ngửa; thế công), tăng `pendulumSummonsThisTurn` và `specialSummonsThisTurn`, đặt `pendulumSummonedTurn`, rồi `summonWindow` cho cả nhóm (`group`), với event `summoned`, `specialSummoned`, `pendulumSummoned` cho từng quái.
- `legalActions`: có `{ type: 'pendulumSummon' }` khi ở Pha Chính trạng thái mở, `pendulumRange` khác null, `pendulumSummonsThisTurn < pendulumSummonsAllowed`, và `pendulumCandidates(s, p, [])` khác rỗng.

- [ ] **Step 1: Viết test thất bại:**
  - Scale 2 (`quay-xe`) và 7 (`toi-cong-chuyen`): tay có `vo-tri` (L4), `chon-sai-nen-van-minh` (L1), một quái L7 → chỉ `vo-tri` là ứng viên; gọi được `vo-tri` cùng `mission-failed` ngửa từ Extra Deck vào EMZ trong một lần, cả hai có `pendulumSummoned`; lần thứ hai trong lượt không có action;
  - Scale 1 và 2 → không có `pendulumSummon`;
  - **(Review Focus 1)** P0 giữ EMZ 0 bằng `link-top` (↑ chỉ trỏ sang MMZ của P1), không quái Link nào trỏ vào MMZ của P0 → quái Pendulum ngửa trong Extra Deck không thuộc `pendulumCandidates`; quái L4 trên tay vẫn có. Thay `link-top` bằng `seen-9-gio` (↓ trỏ MMZ 1 trống) → lá Pendulum từ Extra Deck vào được MMZ 1, và chỉ ô đó;
  - `toi-cong-chuyen` được triệu hồi Pendulum → quái Lật Kèo +500 ATK; `chon-sai-nen-van-minh` → hỏi chọn quái đối thủ để đổi thế;
  - `san-khau` khi LP thấp hơn đối thủ → triệu hồi Pendulum được 2 lần trong lượt; quái Lật Kèo được triệu hồi Pendulum lượt này không bị phá trong chiến đấu, sang lượt sau thì bị phá bình thường;
  - P1 úp `y-kien-hay` → vô hiệu lần triệu hồi Pendulum 2 quái → cả hai bị phá; quái Pendulum (ngửa lúc bị phá) vào Extra Deck ngửa, quái thường vào mộ; vẫn tính là đã dùng lượt triệu hồi Pendulum;
  - trả lời prompt `pendulumMonster` bằng lá không có trong `options` → `IllegalActionError`; `pendulumSummon` ở Battle Phase hoặc khi chain chưa xong → `IllegalActionError`.
- [ ] **Step 2:** Chạy `npx vitest run tests/engine/pendulum-summon.test.ts`. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): triệu hồi Pendulum`.

---

### Task 6: Fuzz Pendulum/Link + tất định + export

**Files:**
- Modify: `tests/engine/fuzz.test.ts` (bộ bài fuzz có thêm quái Pendulum với Scale khác nhau và Extra Deck chứa quái Link), `tests/engine/determinism.test.ts`, `src/engine/index.ts` (export `PENDULUM_BASE`, `effectAt`, `liveEffectIndices`, `scaleOf`, `pendulumRange`, `pendulumCandidates`, `linkOptions`, `pointedCells`, `linkedMmz`, `extraZones`, `isLinked`, `coLinked`, `lockedMmz`)

- [ ] **Step 1: Viết test thất bại:** fuzz 300 ván. Giữ mọi bất biến cũ, thêm:
  - không quái Link nào ở thế thủ hoặc úp;
  - mỗi quái Link ở MMZ, tại thời điểm vừa được triệu hồi Link, nằm ở ô được trỏ tới (ghi lại qua event `linkSummoned`);
  - không có lá Pendulum úp trong Extra Deck mà trước đó đã ngửa trên sân rồi bị phá (kiểm qua event `destroyed`);
  - không lượt nào có số lần triệu hồi Pendulum vượt `pendulumSummonsAllowed`;
  - tổng có ít nhất 1 lần triệu hồi Link và 1 lần triệu hồi Pendulum thành công.

  Seed 77 vẫn cho cùng trạng thái sau hai lần chạy.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL nếu thiếu export hoặc fuzz tìm ra lỗi.
- [ ] **Step 3:** Sửa mọi lỗi fuzz tìm ra tại module gây lỗi, kèm một test hồi quy ghi seed.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck && npm run build`. Kỳ vọng: PASS (lỗi ở file của phiên khác thì ghi vào report, không sửa).
- [ ] **Step 5:** Commit `test(engine): fuzz Pendulum/Link + export`.

---

## Ngoài phạm vi (ghi lại để phiên balance biết)

- `linkedZonesAllowPendulumFromExtra` ("Thánh lật kèo"): theo Master Rule 2020, ô được mũi tên trỏ tới vốn đã nhận Pendulum từ Extra Deck, nên static này thừa. Phiên balance nên bỏ nó khỏi lá.
- "Sân khấu lật kèo": viết lại bằng static `cannotBeDestroyedByBattle` kèm `target.filter.pendulumSummonedThisTurn`, thay cho `pendulumSummonedBattleIndestructibleThisTurn`.
- `materials.link` trong `effects-v1.json` → `linkMaterials`; `distinctArchetypeTags` → `distinctTags`.
- Dung hợp tiếp xúc của "Lật Kèo Vương", `lookTopDeck`, `reflectFirstEffectDamage` không thuộc kế hoạch này.
