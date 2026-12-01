# Meme Duel — Kế hoạch 1: Lõi engine luật

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Một engine luật Yu-Gi-Oh (Master Rule) viết bằng TypeScript thuần, tất định, có test. Gồm: pha, triệu hồi thường/úp/lật/tế, chiến đấu với Damage Step, phép/bẫy, chain/spell speed/SEGOC, trigger "khi/nếu", hiệu ứng duy trì, thắng đặc biệt (kiểu Exodia). **Chưa có** 6 kiểu triệu hồi Extra Deck (kế hoạch 2–4), UI, mạng.

**Architecture:** State là object JSON thuần, bất biến theo quy ước: `applyAction` clone bằng `structuredClone`, rồi sửa bản clone. Engine hỏi người chơi qua `state.prompt`. Mọi lựa chọn giữa chừng (mục tiêu, chế độ, có kích hoạt trigger tuỳ chọn hay không, có phản hồi chain hay không) đều là một prompt, được trả lời bằng action `respond`. Hiệu ứng lá bài là dữ liệu (`CardDef`), do một bộ thông dịch chạy.

**Tech Stack:** Node 26, TypeScript 5 (strict), Vite 6, Vitest 3. Không thêm dependency runtime nào.

**Spec:** `docs/superpowers/specs/2026-12-01-meme-duel-design.md` (mục 5, 6, 7). Danh sách bài: `docs/card-list-v1.md`.

**Các kế hoạch tiếp theo:**
- 2: Dung hợp + Nghi lễ
- 3: Synchro + Xyz
- 4: Pendulum + Link (Extra Monster Zone)
- 5: Dữ liệu 165 lá + budget + bot + sim
- 6: UI máy tính
- 7: PeerJS + TURN + deploy
- 8: Trình tạo bài
- 9: Tối ưu điện thoại

## Global Constraints

- Bộ bài: Main 40–60 lá, Extra 0–15 lá, tối đa 3 bản mỗi lá (lá có `limit: 1` thì chỉ 1 bản). LP 8000. Bốc 5 lá đầu ván. Người đi trước không bốc ở lượt 1 và không có Battle Phase ở lượt 1.
- Sân mỗi người: 5 Main Monster Zone (index 0–4), 5 ô Phép/Bẫy (index 0–4), 1 Field Zone. Hai Extra Monster Zone dùng chung để sẵn trong state (`emz: [uid|null, uid|null]`) nhưng kế hoạch này chưa dùng.
- Pha: `draw → standby → main1 → battle → main2 → end`. Battle gồm các step `start | battle | damage | end`. Damage gồm các substep `start | beforeCalc | calc | afterCalc | end`.
- Cuối End Phase: nếu trên tay có hơn 6 lá thì bỏ cho tới khi còn 6.
- Engine tất định: RNG duy nhất là `mulberry32(seed)`, trạng thái RNG lưu trong `state.rng`. Engine không gọi `Math.random` ở đâu cả.
- Engine không dùng DOM và không gọi mạng. Mọi file trong `src/engine` chạy được dưới Node.
- Chữ hiển thị (log) viết bằng tiếng Việt.

## Review Focus

1. Hiệu ứng có mục tiêu đã rời sân trước khi resolve: hiệu ứng không làm gì với mục tiêu đó, engine không crash. *(Test ở Task 7.)*
2. Bốc nhiều hơn số lá còn trong bộ (ví dụ "Bốc 2" khi bộ chỉ còn 1): người đó thua ngay khi trạng thái được kiểm tra. *(Test ở Task 3.)*
3. Hai bên cùng về 0 LP trong một lần resolve: ván hoà (`winner: 'draw'`). *(Test ở Task 3.)*
4. Lá bị vô hiệu sau khi đã trả cost: cost không được hoàn lại, và lá vẫn vào mộ. *(Test ở Task 7.)*
5. Mục tiêu tấn công rời sân trước Damage Step (replay): người tấn công được chọn mục tiêu mới, đánh trực tiếp hoặc huỷ đòn. *(Test ở Task 10.)*

---

### Task 1: Khởi tạo dự án + RNG

**Files:**
- Create: `meme-duel/package.json`, `meme-duel/tsconfig.json`, `meme-duel/vite.config.ts`, `meme-duel/.gitignore`, `meme-duel/index.html` (trang trống "Meme Duel")
- Create: `meme-duel/src/engine/rng.ts`
- Test: `meme-duel/tests/engine/rng.test.ts`

**Interfaces:**
- Produces: `nextRandom(rng: number): [value: number, nextRng: number]` (value nằm trong [0,1)); `shuffle<T>(arr: T[], rng: number): [T[], number]`.

- [ ] **Step 1:** `git init` trong `meme-duel/`. Tạo `package.json` với các script `dev` (vite), `build` (tsc --noEmit && vite build), `test` (vitest run), `typecheck` (tsc --noEmit). devDependencies: `typescript`, `vite`, `vitest`. Bật `tsconfig` ở chế độ strict, target ES2022, moduleResolution bundler. Cài đặt: `npm install`.
- [ ] **Step 2: Viết test thất bại**

```ts
test('mulberry32 tất định', () => {
  const [a, r1] = nextRandom(42); const [b] = nextRandom(42);
  expect(a).toBe(b); expect(a).toBeGreaterThanOrEqual(0); expect(a).toBeLessThan(1);
  expect(nextRandom(r1)[0]).not.toBe(a);
});
test('shuffle tất định và giữ đủ phần tử', () => {
  const [x] = shuffle([1,2,3,4,5,6,7,8], 7); const [y] = shuffle([1,2,3,4,5,6,7,8], 7);
  expect(x).toEqual(y); expect([...x].sort()).toEqual([1,2,3,4,5,6,7,8]);
});
```

- [ ] **Step 3:** Chạy `npx vitest run tests/engine/rng.test.ts`. Kỳ vọng: FAIL (module chưa tồn tại).
- [ ] **Step 4:** Viết `rng.ts`: mulberry32 và Fisher–Yates dựa trên `nextRandom`.
- [ ] **Step 5:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 6:** Commit `chore: khởi tạo dự án + rng`.

---

### Task 2: Schema lá bài + validator + bộ lá test

**Files:**
- Create: `src/cards/schema.ts`, `src/cards/validate.ts`
- Create: `tests/fixtures/cards.ts` (khoảng 20 lá lấy từ `card-list-v1.md`, xem danh sách ở dưới)
- Test: `tests/cards/validate.test.ts`

**Interfaces:**
- Produces (trong `schema.ts`):
  - `type CardKind = 'monster'|'spell'|'trap'`
  - `type SpellSub = 'normal'|'continuous'|'equip'|'field'|'quickplay'|'ritual'`
  - `type TrapSub = 'normal'|'continuous'|'counter'`
  - `type MonsterType = 'normal'|'effect'|'fusion'|'ritual'|'synchro'|'xyz'|'link'`
  - `interface CardDef { id: string; name: string; kind: CardKind; subtype?: SpellSub|TrapSub; monsterType?: MonsterType; tuner?: boolean; pendulum?: boolean; attribute?: string; race?: string; level?: number; atk?: number; def?: number; tags: string[]; limit?: 1|2|3; image?: string; flavor?: string; effects: EffectDef[] }`
  - `type EffectType = 'activate'|'ignition'|'trigger'|'quick'|'continuous'|'flip'`
  - `interface EffectDef { type: EffectType; speed?: 1|2|3; when?: EventPattern; timing?: 'when'|'if'; optional?: boolean; condition?: Condition; cost?: ActionDef[]; target?: TargetSpec; actions?: ActionDef[]; modes?: { label: string; actions: ActionDef[] }[]; oncePerTurn?: boolean; static?: StaticDef[]; modifiers?: StatModifier[]; checkAlways?: boolean }`
  - `interface EventPattern { event: GameEventType; by?: 'self'|'opponent'|'any'; card?: 'self'|Filter }`
  - `interface Filter { side?: 'self'|'opponent'|'any'; zone?: Zone|Zone[]; kind?: CardKind; tag?: string; id?: string; attribute?: string; race?: string; levelMin?: number; levelMax?: number; atkMin?: number; atkMax?: number; faceUp?: boolean; position?: 'atk'|'def'; notSelf?: boolean }`
  - `interface TargetSpec { select: 'self'|'eventCard'|'chainLink'|'chosen'|'all'|'random'; filter?: Filter; count?: number; min?: number }`
  - `type Amount = number | { per: 'cardsInHand'|'monstersOnMyField'|'cardsInMyGY'|'counters'|'targetAtk'; side?: 'self'|'opponent'; value: number; half?: boolean }`
  - `type ActionDef = { type: ActionType; amount?: Amount; to?: Zone; target?: TargetSpec; stat?: 'atk'|'def'; duration?: 'turn'|'permanent'; side?: 'self'|'opponent'|'both'; token?: { name: string; level: number; atk: number; def: number }; position?: 'atk'|'def'; count?: number }`
  - `ActionType`: `damage|heal|payLP|draw|discard|destroy|banish|sendToGrave|bounce|returnToDeck|negate|negateEffect|negateAttack|endBattlePhase|changeStat|setStat|swapStats|changePosition|specialSummon|summonToken|search|mill|takeControl|swapLP|reflectDamage|revealHand|addCounter|coinFlip|dieRoll|winGame`
  - `Condition`: `{ lpLowerThanOpponent?: boolean; lpAtMostHalfOpponent?: boolean; lpDiffAtLeast?: number; control?: { filter: Filter; min: number }; gyCount?: { filter: Filter; min: number }; handHasAll?: string[]; oppActivationsThisTurnAtLeast?: number; summonsThisTurnAtLeast?: { side: 'opponent'|'self'; kind: 'special'; n: number } }`
  - `StaticDef`: `'taunt'|'cannotBeTargetedByOpponent'|'unaffectedByTraps'|'unaffectedByOpponent'|'unaffectedByOtherMonsters'|'cannotBeDestroyedByBattle'|'cannotBeDestroyedByBattleOncePerTurn'|'piercing'|'noBattleDamageInDef'|'oppCannotActivateFromGY'|'cannotAttack'`
  - `StatModifier`: `{ stat: 'atk'|'def'; amount: Amount; filter: Filter; condition?: Condition }`
  - `GameEventType`: `summoned|normalSummoned|specialSummoned|flipped|destroyed|destroyedByBattle|sentToGrave|activated|activateSpell|activateTrap|activateMonsterEffect|attackDeclared|attackTargeted|battleDamage|effectDamage|lpGained|addedToHand|drew|standby|endPhase|leftField`.
- Produces (trong `validate.ts`): `validateCard(c: unknown): { ok: true; card: CardDef } | { ok: false; errors: string[] }`.

**Lá trong bộ test** (id theo kebab-case tên lá): `vo-tri`, `hoi-gi-noi-nay` (quái thường), `oi-doi-oi`, `bao-thu`, `toang-roi`, `thi`, `mat-cuoi`, `khum-quan-tam`, `chan-luon` (5 sao, cần tế), `seen-khong-rep`, `ai-hoi-trap`, `ai-muon`, `et-o-et`, `khau-nghiep`, `tuyet-doi-dien-anh`, `dinh-noc` (Phép Nhanh), `block` (Phép Nhanh), `group-anti-fan` (Field), `luong-ve`, `cuoi-trong-dau-kho` (Phép Duy trì), `doi-trang-thay-den`, `to-be-continued`, các mảnh `phong-an-dau|tay-phai|tay-trai|chan-phai|chan-trai`, và `test-flip` (Q L3 1000/1000, flip: phá 1 quái).

- [ ] **Step 1: Viết test thất bại**: `validateCard` chấp nhận mọi lá trong `tests/fixtures/cards.ts`; từ chối lá quái thiếu `level`, lá có `type` hiệu ứng lạ, lá phép có `atk`. Kiểm tra `errors` có chứa đúng tên trường lỗi (ví dụ `'level'`).
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết `schema.ts` (chỉ type) và `validate.ts` (kiểm tra bằng tay, không dùng thư viện). Viết các lá test dưới dạng `CardDef[]` theo đúng hiệu ứng trong `card-list-v1.md`.
- [ ] **Step 4:** Chạy test. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(cards): schema + validator + bộ lá test`.

---

### Task 3: State, khởi tạo ván, di chuyển lá, kiểm tra thắng thua, góc nhìn

**Files:**
- Create: `src/engine/types.ts`, `src/engine/setup.ts`, `src/engine/zones.ts`, `src/engine/win.ts`, `src/engine/view.ts`, `src/engine/index.ts`
- Create: `tests/helpers/scenario.ts`
- Test: `tests/engine/setup.test.ts`, `tests/engine/win.test.ts`, `tests/engine/view.test.ts`

**Interfaces:**
- Produces (`types.ts`):
  - `type PlayerId = 0|1`
  - `type Zone = 'deck'|'hand'|'mmz'|'emz'|'stz'|'field'|'gy'|'banished'|'extra'`
  - `interface CardInst { uid: number; defId: string; owner: PlayerId; controller: PlayerId; zone: Zone; faceUp: boolean; position: 'atk'|'def'; setTurn: number|null; summonedTurn: number|null; positionChangedTurn: number|null; counters: number; mods: { stat: 'atk'|'def'; value: number; mode: 'add'|'set'; untilTurn: number|null; source: number }[]; equippedTo: number|null; token: boolean; tokenDef?: CardDef; negatedUntilTurn: number|null; attacksThisTurn: number; battleIndestructibleUsedTurn: number|null }`
  - `interface PlayerState { lp: number; deck: number[]; hand: number[]; mmz: (number|null)[]; stz: (number|null)[]; field: number|null; gy: number[]; banished: number[]; extra: number[]; normalSummonUsed: boolean; activationsThisTurn: number; specialSummonsThisTurn: number; usedOnce: string[] }`
  - `interface GameState { seed: number; rng: number; db: Record<string, CardDef>; turn: number; turnPlayer: PlayerId; phase: Phase; battleStep: BattleStep|null; damageStep: DamageSubstep|null; players: [PlayerState, PlayerState]; cards: Record<number, CardInst>; nextUid: number; chain: ChainLink[]; priority: PlayerId|null; passes: number; pendingTriggers: PendingTrigger[]; prompt: Prompt|null; attack: { attacker: number; target: number|null; replay?: boolean }|null; winner: PlayerId|'draw'|null; drewFromEmpty: [boolean, boolean]; log: string[]; eventsThisStep: GameEvent[] }`
  - `ChainLink`, `PendingTrigger`, `Prompt`, `GameEvent`: định nghĩa ở Task 7 và Task 8, nhưng khai báo type ngay ở đây.
  - `type Action = { type: 'normalSummon'|'set'; uid: number; tributes: number[] } | { type: 'flipSummon'|'changePosition'; uid: number } | { type: 'activate'; uid: number; effectIndex: number } | { type: 'setSpellTrap'; uid: number } | { type: 'attack'; attacker: number; target: number|null } | { type: 'nextPhase' } | { type: 'pass' } | { type: 'respond'; promptId: number; choice: number[] }`
- Produces (`setup.ts`): `createGame(input: { decks: [DeckList, DeckList]; seed: number; db: Record<string, CardDef>; firstPlayer?: PlayerId }): GameState`, trong đó `DeckList = { main: string[]; extra: string[] }`. Hàm trộn bài, bốc 5 lá, bắt đầu ở `main1` lượt 1 (lượt 1 bỏ qua Draw). Kiểm tra số lượng bộ bài theo Global Constraints; sai thì throw `DeckError`.
- Produces (`zones.ts`): `moveCard(s: GameState, uid: number, to: Zone, opts?: { index?: number; faceUp?: boolean; position?: 'atk'|'def'; controller?: PlayerId }): GameEvent[]`. Khi lá rời sân, hàm reset `mods/counters/equippedTo/negated` và sinh event `leftField` cùng event của zone đích. Token rời sân thì biến mất. `drawCards(s, p, n): GameEvent[]`: nếu bộ không đủ thì đặt `drewFromEmpty[p] = true`.
- Produces (`win.ts`): `checkWin(s: GameState): void`. Thứ tự: LP ≤ 0 → thua; `drewFromEmpty` → thua; cả hai bên cùng thua → `'draw'`. Đã có `winner` thì không ghi đè.
- Produces (`view.ts`): `viewFor(s: GameState, p: PlayerId): PlayerView`. Lá trên tay và lá úp của đối thủ, cùng thứ tự bộ bài của cả hai bên, bị thay bằng `{ uid, hidden: true }`. Không có `db` và `rng`.
- Produces (`tests/helpers/scenario.ts`): `scenario(spec: { db?: CardDef[]; turn?: number; turnPlayer?: PlayerId; phase?: Phase; p0?: SideSpec; p1?: SideSpec }): GameState`, với `SideSpec = { lp?: number; deck?: string[]; hand?: string[]; mmz?: ({ id: string; pos?: 'atk'|'def'; faceDown?: boolean; summonedTurn?: number }|null)[]; stz?: ({ id: string; set?: boolean; setTurn?: number }|null)[]; field?: string; gy?: string[]; extra?: string[] }`. Kèm `uid(s, p, zone, index): number`. Hàm này dựng state trực tiếp, bỏ qua kiểm tra số lượng bộ bài.

- [ ] **Step 1: Viết test thất bại:**
  - `createGame` với 2 bộ 40 lá: mỗi bên 5 lá trên tay và 35 lá trong bộ, `turn===1`, `phase==='main1'`, LP 8000; cùng seed cho ra cùng thứ tự tay bài.
  - Bộ 39 lá ném lỗi `DeckError`; 4 bản cùng một lá cũng ném lỗi.
  - **(Review Focus 2)** `drawCards` 2 lá khi bộ còn 1 → `checkWin` → `winner` là đối thủ.
  - **(Review Focus 3)** cả hai bên LP 0 → `winner==='draw'`.
  - `moveCard` một quái có `mods` từ sân xuống mộ → `mods` rỗng và có event `leftField`.
  - `viewFor(s,0)` không lộ `defId` của lá trên tay P1 hay lá úp của P1, nhưng vẫn lộ lá ngửa của P1.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết các file theo Interfaces.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): state, setup, zones, win, view`.

---

### Task 4: Pha và lượt

**Files:**
- Create: `src/engine/phases.ts`, `src/engine/apply.ts`
- Test: `tests/engine/phases.test.ts`

**Interfaces:**
- Produces (`apply.ts`): `applyAction(s: GameState, p: PlayerId, a: Action): { state: GameState; events: GameEvent[] }`. Hàm clone state, gọi tới handler theo `a.type`, xử lý trigger, rồi gọi `checkWin`. Hành động không hợp lệ (dựa trên `legalActions` ở Task 11; trước Task 11 thì kiểm tra cục bộ trong handler) ném `IllegalActionError`. Đã có `winner` thì mọi action đều ném lỗi.
- Produces (`phases.ts`): `advancePhase(s: GameState): GameEvent[]`. Thứ tự theo Global Constraints. Lượt 1 bỏ qua `battle`. Khi sang lượt mới: đổi `turnPlayer`, tăng `turn`, reset `normalSummonUsed`, `activationsThisTurn`, `specialSummonsThisTurn`, `usedOnce`, `attacksThisTurn`, xoá các `mods` có `untilTurn < turn`, bốc 1 lá ở Draw. Event `standby` và `endPhase` được phát ra. End Phase có hơn 6 lá trên tay thì tạo prompt `discard`.
- Chi tiết thời điểm: trước khi rời một pha, nếu đối thủ còn hiệu ứng nhanh hợp lệ thì engine tạo prompt `priority` cho đối thủ. Trong kế hoạch này, phần đó được nối vào ở Task 7.

- [ ] **Step 1: Viết test thất bại:**
  - Lượt 1 `nextPhase` từ `main1` → sang `main2` (bỏ qua battle). Lượt 2 có `battle`.
  - Sang lượt 2: P1 bốc 1 lá, `normalSummonUsed` reset.
  - End Phase với 8 lá trên tay → prompt `discard` (chọn 2 lá); `respond` xong thì tay còn 6.
  - Mod `+1000 untilTurn = turn` hết hiệu lực khi sang lượt sau.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy test. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): pha và lượt`.

---

### Task 5: Triệu hồi thường / úp / tế / lật / đổi thế

**Files:**
- Create: `src/engine/summon.ts`
- Test: `tests/engine/summon.test.ts`

**Interfaces:**
- Produces: handler cho `normalSummon`, `set`, `flipSummon`, `changePosition`. Hàm `tributesNeeded(level: number): 0|1|2` (1–4 sao: 0; 5–6 sao: 1; từ 7 sao: 2). Event phát ra: `summoned`, `normalSummoned`, `flipped`. Lật một lá có hiệu ứng `flip` thì đẩy trigger vào `pendingTriggers` (xử lý ở Task 8).
- Luật:
  - Mỗi lượt 1 lần Normal Summon hoặc Set (dùng chung `normalSummonUsed`), chỉ trong `main1` hoặc `main2`.
  - Flip Summon được nếu lá úp từ trước lượt này và chưa đổi thế trong lượt.
  - `changePosition` được nếu không triệu hồi trong lượt này, chưa đổi thế trong lượt và chưa tấn công trong lượt.
  - Không còn ô MMZ trống (sau khi đã tế) thì không hợp lệ.

- [ ] **Step 1: Viết test thất bại:**
  - `vo-tri` Normal Summon ra thế công: nằm ở MMZ, ngửa, có event `normalSummoned`; Normal Summon lần thứ 2 trong lượt ném lỗi.
  - `chan-luon` (5 sao) không tế thì ném lỗi; tế 1 quái thì lá tế vào mộ và `chan-luon` lên sân.
  - Lá Set nằm úp ở thế thủ; Flip Summon ngay trong lượt đó ném lỗi; lượt sau Flip Summon được và phát event `flipped`.
  - Đổi thế ngay lượt triệu hồi ném lỗi.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy test. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): triệu hồi thường/úp/tế/lật`.

---

### Task 6: Bộ thông dịch hiệu ứng (target, filter, condition, amount, action)

**Files:**
- Create: `src/engine/effects/filter.ts`, `src/engine/effects/condition.ts`, `src/engine/effects/amount.ts`, `src/engine/effects/actions.ts`
- Test: `tests/engine/effects.test.ts`

**Interfaces:**
- Produces:
  - `matches(s: GameState, viewer: PlayerId, uid: number, f: Filter, sourceUid?: number): boolean`
  - `candidates(s, viewer, f, sourceUid?): number[]`. Hàm tự loại các lá có static `cannotBeTargetedByOpponent` khi `viewer` là đối thủ của controller lá đó.
  - `evalCondition(s, p, c: Condition|undefined, sourceUid): boolean`
  - `evalAmount(s, p, a: Amount, ctx: EffectCtx): number`
  - `runAction(s: GameState, ctx: EffectCtx, a: ActionDef): GameEvent[]`, trong đó `EffectCtx = { source: number; controller: PlayerId; targets: number[]; eventCard?: number; chainIndex?: number; isCost?: boolean }`.
- Mỗi `ActionType` trong `schema.ts` có 1 nhánh xử lý:
  - `damage` gây sát thương lên đối thủ của controller, trừ khi `side` chỉ định khác.
  - `winGame` đặt `winner = controller`.
  - `coinFlip` và `dieRoll` dùng `state.rng`; kết quả ghi vào `ctx.roll`, các action sau trong cùng danh sách đọc `ctx.roll` qua `condition`.
  - `mods` của `changeStat` với `duration: 'turn'` có `untilTurn = turn`.
  - Mục tiêu nào không còn ở zone nó được chọn thì bị bỏ qua.
- `negate`, `negateEffect` chỉ đánh dấu, phần thực thi nằm ở Task 7.

- [ ] **Step 1: Viết test thất bại** (mỗi test gọi `runAction` trực tiếp trên `scenario`):
  - `damage 800` → LP đối thủ còn 7200.
  - `draw` 2 lá → tay +2.
  - `destroy` quái của đối thủ → quái vào mộ, có event `destroyed`.
  - `changeStat +1000 turn` → ATK hiện tại +1000 (đọc qua `currentAtk` ở Task 9; ở bước này kiểm tra `mods`).
  - `swapLP` → hai LP đổi chỗ cho nhau.
  - `winGame` → `winner` là controller.
  - Filter `{ side: 'opponent', zone: 'mmz', faceUp: true }` không chọn lá úp.
  - `candidates` không trả về `khum-quan-tam` khi viewer là đối thủ.
  - `evalCondition({ handHasAll: [5 id phong ấn] })` đúng khi có đủ 5 lá trên tay, sai khi thiếu 1 lá.
  - `evalAmount({ per: 'cardsInHand', side: 'opponent', value: 300 })` với 4 lá trên tay → 1200.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy test. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): thông dịch hiệu ứng`.

---

### Task 7: Kích hoạt, cost, chain, spell speed, priority, vô hiệu

**Files:**
- Create: `src/engine/chain.ts`, `src/engine/activate.ts`
- Test: `tests/engine/chain.test.ts`

**Interfaces:**
- Produces:
  - `interface ChainLink { uid: number; effectIndex: number; controller: PlayerId; speed: 1|2|3; targets: number[]; negated: boolean; eventCard?: number; mode?: number }`
  - `type Prompt = { id: number; player: PlayerId; kind: 'priority'|'target'|'mode'|'optionalTrigger'|'triggerOrder'|'discard'|'attackTarget'|'replay'|'tributes'; options: number[]; min: number; max: number; context?: unknown }`
  - `canActivate(s, p, uid, effectIndex): boolean`
  - `activate(s, p, uid, effectIndex): GameEvent[]`
  - `resolveChain(s): GameEvent[]`
- Luật:
  - Phép thường, Phép Sân, Phép Duy trì và hiệu ứng ignition là Speed 1, chỉ dùng ở Main Phase của mình khi chain đang trống.
  - Phép Nhanh và bẫy là Speed 2; bẫy Phản là Speed 3. Hiệu ứng `quick` của quái là Speed 2.
  - Phép Nhanh úp xuống và bẫy chỉ kích hoạt được từ lượt sau lượt úp (`setTurn < turn`). Phép Nhanh trên tay chỉ dùng được trong lượt của mình.
  - Phản hồi một link có speed X thì phải dùng speed ≥ X, và không thấp hơn 2. Sau một link Speed 3, chỉ Speed 3 được phản hồi.
  - Cost được trả lúc kích hoạt. Mục tiêu được chọn lúc kích hoạt qua prompt `target`.
  - Sau mỗi lần kích hoạt, priority chuyển sang đối thủ. Hai bên pass liên tiếp thì chain resolve ngược.
  - Link bị `negate` thì không resolve, và lá phép/bẫy đó vào mộ.
  - Sau khi resolve, lá Phép/Bẫy thường và Phép Nhanh vào mộ; lá Duy trì, Sân, Trang bị ở lại sân.
  - Mỗi lần kích hoạt tăng `activationsThisTurn` và phát event `activated` cùng `activateSpell`, `activateTrap` hoặc `activateMonsterEffect`.
  - `oncePerTurn` ghi `defId:effectIndex` vào `usedOnce`.
- Đường nối với Task 4: `nextPhase` chỉ hợp lệ khi chain trống. Trước khi đổi pha, nếu đối thủ có hiệu ứng Speed ≥ 2 hợp lệ thì engine tạo prompt `priority` cho đối thủ.

- [ ] **Step 1: Viết test thất bại:**
  - `khau-nghiep` (phép thường) → prompt priority cho P1 → P1 pass → LP P1 còn 7200 và lá vào mộ.
  - P0 dùng `khau-nghiep`, P1 phản hồi bằng `ai-hoi-trap` (đã úp từ lượt trước) → `khau-nghiep` bị vô hiệu, không gây sát thương, cả hai lá vào mộ.
  - `ai-hoi-trap` úp trong chính lượt này thì không kích hoạt được.
  - Phản hồi một bẫy Phản bằng Phép Nhanh (Speed 2) ném `IllegalActionError`.
  - **(Review Focus 1)** P0 dùng `block` chọn quái A của P1; P1 phản hồi bằng hiệu ứng bounce A về tay; chain resolve → `block` không làm gì và không crash.
  - **(Review Focus 4)** lá có cost `payLP 1500` bị vô hiệu → LP vẫn bị trừ 1500.
  - Phép thường không dùng được trong lượt của đối thủ.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy test. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): chain, spell speed, priority`.

---

### Task 8: Trigger: SEGOC, bắt buộc/tuỳ chọn, "khi" và "nếu", flip, thắng đặc biệt

**Files:**
- Create: `src/engine/triggers.ts`
- Modify: `src/engine/apply.ts` (sau mỗi action và sau mỗi lần resolve chain thì gọi `collectTriggers` rồi `buildTriggerChain`)
- Test: `tests/engine/triggers.test.ts`

**Interfaces:**
- Produces:
  - `interface PendingTrigger { uid: number; effectIndex: number; controller: PlayerId; optional: boolean; eventCard?: number }`
  - `collectTriggers(s, events: GameEvent[], lastEventIndex: number): void`
  - `buildTriggerChain(s): void`
- Luật:
  - Trigger khớp `when.event`, `by` và `card` thì được đưa vào hàng chờ.
  - `timing: 'when'` kèm `optional: true` chỉ được xếp vào hàng chờ nếu event đó là event cuối cùng của bước vừa xảy ra. Nếu không thì trigger **lỡ thời điểm**.
  - SEGOC, theo thứ tự xếp lên chain: trigger bắt buộc của người đang có lượt, trigger bắt buộc của đối thủ, trigger tuỳ chọn của người đang có lượt, trigger tuỳ chọn của đối thủ. Nếu một người có từ 2 trigger trong cùng nhóm thì engine tạo prompt `triggerOrder`. Trigger tuỳ chọn thì hỏi bằng prompt `optionalTrigger`.
  - Hiệu ứng `flip` là trigger bắt buộc khi lá được lật lên.
  - **Thắng đặc biệt:** sau mỗi action, với mỗi người chơi, engine kiểm tra các lá trên tay có hiệu ứng `continuous` kèm `checkAlways: true`; nếu `condition` đúng thì chạy `actions` ngay (`winGame`), không qua chain.

- [ ] **Step 1: Viết test thất bại:**
  - `oi-doi-oi` được Normal Summon → trigger bắt buộc → LP đối thủ còn 7500.
  - `bao-thu` bị phá trong chiến đấu → đối thủ mất 800.
  - `toang-roi` bị tế làm nguyên liệu → bốc 1 lá.
  - Hai trigger bắt buộc, một của P0 và một của P1, xảy ra cùng lúc → link 1 thuộc P0, link 2 thuộc P1, và link của P1 resolve trước.
  - Trigger "khi" tuỳ chọn bắt nguồn từ event không phải event cuối của một chain resolve → không được hỏi (lỡ thời điểm). Cùng tình huống đó nhưng `timing: 'if'` thì được hỏi.
  - Lật `test-flip` → hiệu ứng phá quái được kích hoạt.
  - P0 bốc lá thứ 5 của bộ phong ấn → `winner === 0` ngay sau action đó.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy test. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): trigger, SEGOC, khi/nếu, thắng đặc biệt`.

---

### Task 9: Hiệu ứng duy trì và static

**Files:**
- Create: `src/engine/continuous.ts`
- Test: `tests/engine/continuous.test.ts`

**Interfaces:**
- Produces:
  - `currentAtk(s, uid): number` và `currentDef(s, uid): number`. Thứ tự tính: chỉ số gốc → các `set` theo thứ tự áp dụng → cộng các `add` → cộng `modifiers` của mọi lá ngửa trên sân có `continuous` với `condition` đang đúng → kẹp tối thiểu ở 0.
  - `hasStatic(s, uid, k: StaticDef): boolean`. Lấy từ hiệu ứng của chính lá (nếu không bị vô hiệu) và từ các lá trao static cho lá khác.
  - `isUnaffected(s, uid, byUid): boolean`.
- Phép Duy trì và Phép Sân có hiệu lực khi đang ngửa trên sân và không bị vô hiệu.

- [ ] **Step 1: Viết test thất bại:**
  - `thi` (1000 ATK) cùng `mat-cuoi` ngửa trên sân → `currentAtk === 3000`; `mat-cuoi` rời sân → 1000.
  - `group-anti-fan` → quái Cà Khịa +200.
  - Hiệu ứng `negateEffect` lên `thi` → mất phần +2000.
  - `khum-quan-tam` không xuất hiện trong `candidates` của đối thủ.
  - Lá có `unaffectedByTraps` không bị `destroy` từ một bẫy.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code. Thay mọi chỗ trước đó đọc ATK/DEF thẳng sang dùng `currentAtk` và `currentDef`.
- [ ] **Step 4:** Chạy test. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): hiệu ứng duy trì và static`.

---

### Task 10: Chiến đấu và Damage Step

**Files:**
- Create: `src/engine/battle.ts`
- Test: `tests/engine/battle.test.ts`

**Interfaces:**
- Produces: handler `attack`, kèm `damageCalc(s): GameEvent[]`.
- Luật:
  - Chỉ tấn công ở step `battle` của Battle Phase, bằng quái thế công ngửa chưa tấn công trong lượt. Lượt 1 không có Battle Phase.
  - Được tấn công trực tiếp khi đối thủ không có quái.
  - Nếu đối thủ có quái `taunt` ngửa và quái đó tấn công được thì mục tiêu bắt buộc là một quái `taunt`.
  - Tuyên bố tấn công phát event `attackDeclared` và `attackTargeted`, rồi mở cửa sổ priority.
  - **Replay:** nếu số quái bên phía bị tấn công thay đổi trước khi vào Damage Step, engine tạo prompt `replay` (chọn mục tiêu mới / tấn công trực tiếp nếu được / huỷ).
  - Damage Step: khi một quái úp bị tấn công thì lật nó lên ở substep `start`, và hiệu ứng flip của nó resolve sau damage calc. Trong Damage Step chỉ kích hoạt được bẫy Phản và các hiệu ứng có mọi action thuộc `changeStat|setStat|negate|negateEffect`.
  - Damage calc: công đấu công thì bên thấp hơn bị phá và chịu phần chênh lệch; bằng nhau thì cả hai bị phá, không ai mất LP. Công đấu thủ: ATK > DEF thì phá quái thủ, chỉ gây sát thương nếu có `piercing`; ATK < DEF thì người tấn công chịu phần chênh lệch; bằng nhau thì không có gì xảy ra.
  - `cannotBeDestroyedByBattle` và biến thể `OncePerTurn` (ghi vào `battleIndestructibleUsedTurn`), cùng `noBattleDamageInDef`, được áp dụng.
  - Event phát ra: `battleDamage`, `destroyedByBattle`.
  - `negateAttack` huỷ đòn tấn công; `endBattlePhase` chuyển ngay sang step `end`.

- [ ] **Step 1: Viết test thất bại:**
  - `vo-tri` 1900 đánh `hoi-gi-noi-nay` 1900 thế công → cả hai bị phá, LP không đổi.
  - 1900 đánh quái thủ 1200 DEF → quái thủ bị phá, không sát thương; thêm `dinh-noc` lên quái Cà Khịa thì gây sát thương xuyên thủ bằng phần chênh lệch.
  - Đánh trực tiếp 1900 → LP đối thủ 6100.
  - Đối thủ có `thi` ngửa → chọn mục tiêu khác ném lỗi.
  - `et-o-et` → đòn tấn công bị huỷ, và người tấn công nhận sát thương bằng ATK/2.
  - **(Review Focus 5)** P1 phản hồi lúc tuyên bố tấn công bằng một hiệu ứng bounce mục tiêu → có prompt `replay`; chọn tấn công trực tiếp → LP P1 giảm.
  - Quái úp bị tấn công → được lật lên ở Damage Step, flip resolve sau damage calc.
  - `to-be-continued`: đòn tấn công trực tiếp sẽ làm LP về 0 → bẫy kích hoạt và Battle Phase kết thúc.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code.
- [ ] **Step 4:** Chạy test. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): chiến đấu và damage step`.

---

### Task 11: `legalActions` + fuzz test bằng nước đi ngẫu nhiên

**Files:**
- Create: `src/engine/legal.ts`
- Modify: `src/engine/apply.ts` (dùng `legalActions` để kiểm tra mọi action trước khi áp dụng)
- Test: `tests/engine/legal.test.ts`, `tests/engine/fuzz.test.ts`

**Interfaces:**
- Produces: `legalActions(s: GameState, p: PlayerId): Action[]`.
  - Khi có `prompt` thì chỉ trả về các `respond` hợp lệ của người được hỏi; đối với người kia, hàm trả về mảng rỗng.
  - Khi có priority thì trả về `pass` cộng với mọi `activate` hợp lệ.
  - Ở trạng thái mở (open game state), người đang có lượt có mọi hành động của pha hiện tại cùng `nextPhase`.
  - Prompt chọn nhiều lá (`min..max`) được liệt kê bằng các tổ hợp, nhưng nếu quá 50 tổ hợp thì chỉ trả về 50 tổ hợp đầu theo thứ tự uid. Ghi comment: `shortcut: cắt 50 tổ hợp, bot ở kế hoạch 5 cần duyệt đủ`.
- Ràng buộc: với mọi state không có `winner`, đúng một người có `legalActions` khác rỗng.

- [ ] **Step 1: Viết test thất bại:**
  - Ở `main1` có `vo-tri` trên tay → có action `normalSummon`; ở `battle` thì không có.
  - Có prompt → người không được hỏi nhận mảng rỗng.
  - **Fuzz:** 300 ván, seed từ 1 đến 300, hai bộ 40 lá lấy từ bộ lá test. Mỗi nước chọn ngẫu nhiên một action trong `legalActions` bằng RNG có seed riêng; mỗi ván tối đa 3000 nước. Kiểm tra: không ném lỗi; mọi ván đều có `winner` hoặc chạm giới hạn; tổng LP không tăng ngoài các lần `heal` hoặc `swapLP` được ghi vào log; với mọi state thì đúng một người có action.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết code. Sửa mọi lỗi mà fuzz tìm ra ngay tại module gây lỗi, kèm một test hồi quy ghi seed đó.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): legalActions + fuzz`.

---

### Task 12: Test tất định + export công khai

**Files:**
- Modify: `src/engine/index.ts` (export `createGame`, `applyAction`, `legalActions`, `viewFor`, `currentAtk`, `currentDef`, và các type)
- Test: `tests/engine/determinism.test.ts`

- [ ] **Step 1: Viết test thất bại:** chạy một ván fuzz với seed 77 hai lần → `JSON.stringify` của state cuối giống hệt nhau. Thêm một test chỉ import từ `src/engine/index.ts`.
- [ ] **Step 2:** Chạy test. Kỳ vọng: FAIL nếu còn thiếu export.
- [ ] **Step 3:** Bổ sung export.
- [ ] **Step 4:** Chạy `npm test && npm run typecheck && npm run build`. Kỳ vọng: PASS.
- [ ] **Step 5:** Commit `feat(engine): API công khai + test tất định`.
