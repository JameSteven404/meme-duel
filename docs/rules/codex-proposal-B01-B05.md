# Đề xuất vá B-01…B-05 của Codex (qua cầu nối `codex-local`), đã đối chiếu

Ngày 2026-12-02. Codex chỉ đọc repo, trả lời sau ~4,5 phút (13:25:29 → 13:30:16). Base: `a377075`.
Claude áp thử vào bản sao `git archive HEAD` ngoài repo. Repo này **chưa sửa gì**; file này chưa commit, để phiên engine dùng.

## Kết quả đối chiếu

| Lỗi | Nguyên nhân Codex nêu | Diff | Chạy thử |
|---|---|---|---|
| B-01 | Đúng (`activate.ts` `targetSpec` lấy action `chosen` đầu tiên) | Cờ `chooseOnResolve` trên action, prompt `target` lúc resolve (`s.resolving.pick.targets`), đánh dấu `tuyet-doi-dien-anh` | §6.5 xanh. **Thiếu:** `src/cards/describe.ts` chưa biết khoá mới → `tests/cards/describe.test.ts` đỏ (`⟨action…`). Mới đánh dấu 1 lá; 8+ lá `discard`/`search` còn lại phải đối chiếu văn bản. `pick.targets` dùng chung cho cả link: hai action `chooseOnResolve` trong một hiệu ứng sẽ dùng lại lựa chọn đầu. |
| B-02/B-03 | Đúng (`every` + không xét `damageStep`) | **Lỗi:** dời kiểm tra vào `modeOptions()`, mà `triggers.ts:50` cũng gọi → trigger trong Damage Step (hiệu ứng Lật, SEGOC) bị chặn: `rules/battle §4.5`, `rules/chain §5.6` đỏ | Sửa lại (bản dưới, mục "Sửa của Claude"): giữ kiểm tra ở `canActivate`, đổi sang `some` theo từng mode → §4.7b, §4.8 xanh, §4.5/§5.6 xanh lại. |
| B-02 kèm | Bỏ `negateEffect` khỏi danh sách Damage Step (thực chất là B-11) | Đổi kỳ vọng `tests/engine/battle.test.ts:180` | Đúng luật nhưng ngoài phạm vi; test lật quái úp ở `tests/engine/battle.test.ts` (dùng Block trong Damage Step) đỏ, Codex chỉ sửa nó trong diff B-04. |
| B-05 | Đúng | `nextPhase { to: 'end' }`, mang `to` qua prompt priority, `protocol.ts` | §1.4 xanh, không làm đỏ test nào. |
| B-04 | Hợp lý (`damageCalc` gửi mộ ngay) | Thêm `start`/`calc`/`end`, chốt `destroyed` kèm `moveSeq` | **Chưa chạy thử** (diff dài, đổi nhiều test). Codex tự nêu rủi ro: `negateAttack`/`endBattlePhase` sau tính sát thương xoá `s.attack` → mất danh sách chờ gửi mộ. Kiểm `types.ts` `damageStep` đã có `'start' | 'calc' | 'end'` chưa trước khi dùng. |

Tổng sau khi áp B-01/02/03/05 + sửa của Claude: `tsc --noEmit` sạch; `tests/rules` 56 xanh / 6 `it.fails` (còn §4.9 và B-06…); cả bộ 633 xanh, 3 đỏ:
`tests/cards/describe.test.ts` (thiếu describe cho `chooseOnResolve`), `tests/engine/battle.test.ts` lật quái úp (do bỏ `negateEffect`),
`tests/net/net.test.ts` hết 5 s khi chạy cả bộ (chạy riêng xanh, có vẻ chỉ chậm).

## Sửa của Claude cho B-02/B-03 (thay hunk `activate.ts` của Codex)

```diff
-const DAMAGE_STEP_OK = ['changeStat', 'setStat', 'negate', 'negateEffect'];
+const STAT_CHANGES = ['changeStat', 'setStat', 'swapStats'];
@@ canActivate
-  if (s.battleStep === 'damage' && !(def.kind === 'trap' && def.subtype === 'counter')) {
-    // Damage Step: chỉ bẫy Phản, hoặc hiệu ứng mà mọi action đều là đổi chỉ số / vô hiệu.
-    const acts = eff.modes ? eff.modes.flatMap(m => m.actions) : eff.actions ?? [];
-    if (!acts.length || !acts.every(a => DAMAGE_STEP_OK.includes(a.type))) return false;
-  }
+  if (s.battleStep === 'damage' && !(def.kind === 'trap' && def.subtype === 'counter')) {
+    // Damage Step: vô hiệu kích hoạt; hoặc (tới trước tính sát thương) có action đổi ATK/DEF, kể cả khi làm thêm việc khác.
+    const beforeCalc = s.damageStep === 'start' || s.damageStep === 'beforeCalc';
+    const ok = (acts: { type: string }[]) => acts.some(a => a.type === 'negate') || (beforeCalc && acts.some(a => STAT_CHANGES.includes(a.type)));
+    if (!(eff.modes ? eff.modes.some(m => ok(m.actions)) : ok(eff.actions ?? []))) return false;
+  }
```
Hạn chế: prompt chọn mode vẫn liệt kê cả mode không hợp lệ ở Damage Step (Codex muốn lọc theo mode, nhưng phải làm ở chỗ không ảnh hưởng trigger).

## Diff của Codex (nguyên văn, đã áp được bằng `git apply --recount --unidiff-zero` sau khi đổi CRLF → LF)

Dữ liệu: thêm `"chooseOnResolve": true` vào action `discard` của `tuyet-doi-dien-anh` trong `docs/balance/effects-v1.json`.

```diff
diff --git a/src/cards/schema.ts b/src/cards/schema.ts
--- a/src/cards/schema.ts
+++ b/src/cards/schema.ts
@@ -156,3 +156,5 @@
   to?: Zone;
   target?: TargetSpec;
+  /** Hỏi lựa chọn của action này khi resolve. Dùng với target.select = 'chosen'. */
+  chooseOnResolve?: true;
   stat?: 'atk' | 'def';
diff --git a/src/engine/activate.ts b/src/engine/activate.ts
--- a/src/engine/activate.ts
+++ b/src/engine/activate.ts
@@ -43,3 +43,3 @@
   const acts = eff.modes ? eff.modes[mode ?? 0].actions : eff.actions ?? [];
-  const t = eff.target ?? acts.find(a => a.target?.select === 'chosen' && a.target.filter)?.target;
+  const t = eff.target ?? acts.find(a => !a.chooseOnResolve && a.target?.select === 'chosen' && a.target.filter)?.target;
   return t?.select === 'chosen' ? t : undefined;
diff --git a/src/engine/types.ts b/src/engine/types.ts
--- a/src/engine/types.ts
+++ b/src/engine/types.ts
@@ -101 +101 @@
-export interface ResolvePick { monster?: number; materials?: number[]; sent?: true; zone?: number }
+export interface ResolvePick { monster?: number; materials?: number[]; sent?: true; zone?: number; targets?: number[] }
diff --git a/src/engine/apply.ts b/src/engine/apply.ts
--- a/src/engine/apply.ts
+++ b/src/engine/apply.ts
@@ -128,2 +128,6 @@
     case 'target': {
+      if (s.resolving) {
+        (s.resolving.pick ??= {}).targets = choice;
+        return resumeChain(s);
+      }
       const link = s.chain[s.chain.length - 1];
diff --git a/src/engine/effects/actions.ts b/src/engine/effects/actions.ts
--- a/src/engine/effects/actions.ts
+++ b/src/engine/effects/actions.ts
@@ -75,3 +75,22 @@
 export function runAction(s: GameState, ctx: EffectCtx, a: ActionDef): GameEvent[] {
   if (a.condition && !evalCondition(s, ctx.controller, a.condition, ctx.source, ctx.roll)) return [];
+  const spec = a.target;
+  if (a.chooseOnResolve && spec?.select === 'chosen' && s.resolving && !ctx.isCost) {
+    const targets = s.resolving.pick?.targets;
+    if (targets === undefined) {
+      const options = Object.values(s.cards)
+        .filter(c => matches(s, ctx.controller, c.uid, spec.filter ?? {}, ctx.source)
+          && (a.type !== 'specialSummon' || !nomiLocked(s, c.uid)))
+        .map(c => c.uid);
+      const max = spec.count ?? 1;
+      const min = spec.min ?? max;
+      if (options.length && options.length >= min) {
+        s.prompt = {
+          id: s.nextUid++, player: ctx.controller, kind: 'target',
+          options, min, max: Math.min(max, options.length),
+        };
+      }
+      return [];
+    }
+    ctx = { ...ctx, targets, targetSeqs: seqsOf(s, targets) };
+  }
   const amount = () => evalAmount(s, ctx.controller, a.amount ?? a.count ?? 1, ctx);
diff --git a/src/engine/legal.ts b/src/engine/legal.ts
--- a/src/engine/legal.ts
+++ b/src/engine/legal.ts
@@ -84 +84,2 @@
   out.push({ type: 'nextPhase' });
+  if (s.phase === 'main1' && s.turn > 1) out.push({ type: 'nextPhase', to: 'end' });
diff --git a/tests/rules/chain.test.ts b/tests/rules/chain.test.ts
--- a/tests/rules/chain.test.ts
+++ b/tests/rules/chain.test.ts
@@ -168 +168 @@
-it.fails('§6.5 "Tuyệt đối điện ảnh" (dữ liệu thật): chọn lá bỏ sau khi bốc, được bỏ lá vừa bốc', () => {
+test('§6.5 "Tuyệt đối điện ảnh" (dữ liệu thật): chọn lá bỏ sau khi bốc, được bỏ lá vừa bốc', () => {
@@ -173,3 +173,6 @@
   const drawn = s.players[0].hand.filter(u => s.cards[u].defId === 'bao-thu');
+  expect(drawn).toHaveLength(1);
   expect(s.prompt?.options).toEqual(expect.arrayContaining(drawn));
+  s = pick(s, 0, drawn[0]);
+  expect([s.cards[drawn[0]].zone, s.chain.length]).toEqual(['gy', 0]);
 });
diff --git a/src/engine/types.ts b/src/engine/types.ts
--- a/src/engine/types.ts
+++ b/src/engine/types.ts
@@ -109 +109 @@
-  | { type: 'nextPhase' }
+  | { type: 'nextPhase'; to?: 'end' }
diff --git a/src/engine/apply.ts b/src/engine/apply.ts
--- a/src/engine/apply.ts
+++ b/src/engine/apply.ts
@@ -32 +32 @@
-      events = requestNextPhase(s);
+      events = requestNextPhase(s, a.to);
diff --git a/src/engine/chain.ts b/src/engine/chain.ts
--- a/src/engine/chain.ts
+++ b/src/engine/chain.ts
@@ -25 +25 @@
-export function requestNextPhase(s: GameState): GameEvent[] {
+export function requestNextPhase(s: GameState, to?: 'end'): GameEvent[] {
@@ -31 +31 @@
-    s.prompt = { id: s.nextUid++, player: opp, kind: 'priority', options: [], min: 0, max: 0, context: { nextPhase: true } };
+    s.prompt = { id: s.nextUid++, player: opp, kind: 'priority', options: [], min: 0, max: 0, context: { nextPhase: true, to } };
@@ -36 +36 @@
-  return advancePhase(s);
+  return advancePhase(s, to);
@@ -45 +45 @@
-  const responseWindow = (s.prompt.context as { response?: boolean } | undefined)?.response;
+  const window = s.prompt.context as { response?: boolean; to?: 'end' } | undefined;
@@ -51,2 +51,2 @@
-    if (responseWindow) return []; // cửa sổ phản hồi sau hành động của người có lượt: quay lại trạng thái mở
-    return s.attack ? passBattleWindow(s, p) : advancePhase(s);
+    if (window?.response) return []; // cửa sổ phản hồi sau hành động của người có lượt: quay lại trạng thái mở
+    return s.attack ? passBattleWindow(s, p) : advancePhase(s, window?.to);
diff --git a/src/engine/phases.ts b/src/engine/phases.ts
--- a/src/engine/phases.ts
+++ b/src/engine/phases.ts
@@ -10,2 +10,3 @@
-export function advancePhase(s: GameState): GameEvent[] {
+export function advancePhase(s: GameState, to?: 'end'): GameEvent[] {
+  if (s.phase === 'main1' && to === 'end') return enter(s, 'end');
   const tp = s.turnPlayer;
diff --git a/src/net/protocol.ts b/src/net/protocol.ts
--- a/src/net/protocol.ts
+++ b/src/net/protocol.ts
@@ -41 +41,2 @@
-    case 'nextPhase': case 'pass': return true;
+    case 'nextPhase': return a.to === undefined || a.to === 'end';
+    case 'pass': return true;
diff --git a/tests/rules/turn.test.ts b/tests/rules/turn.test.ts
--- a/tests/rules/turn.test.ts
+++ b/tests/rules/turn.test.ts
@@ -6 +6 @@
-import { DB, FILLERS, fillerDeck, next, pick } from './_util';
+import { act, DB, FILLERS, fillerDeck, next, pass, pick } from './_util';
@@ -33,5 +33,10 @@
-it.fails('§1.4 từ Main Phase 1 (lượt ≥ 2) có cách đi thẳng tới End Phase, không phải vào Battle Phase', () => {
-  const s = scenario({ db: DB, turn: 3, phase: 'main1', p0: { mmz: [{ id: 'vo-tri' }] } });
-  // Engine chỉ có một action 'nextPhase' (main1 → battle). Cần thêm cách chọn pha đích (vd. nextPhase { to: 'end' }).
-  const targets = legalActions(s, 0).filter(a => a.type === 'nextPhase').map(a => (a as { to?: string }).to);
-  expect(targets).toContain('end');
+test('§1.4 từ Main Phase 1 (lượt ≥ 2) có cách đi thẳng tới End Phase, không phải vào Battle Phase', () => {
+  const s = scenario({
+    db: DB, turn: 3, phase: 'main1', p0: { mmz: [{ id: 'vo-tri' }] },
+    p1: { stz: [{ id: 'r-destroy-trap', set: true, setTurn: 1 }] },
+  });
+  const end = { type: 'nextPhase', to: 'end' } as const;
+  expect(legalActions(s, 0)).toContainEqual(end);
+  const response = act(s, 0, end);
+  expect(response.prompt).toMatchObject({ kind: 'priority', player: 1 });
+  expect(pass(response, 1).phase).toBe('end');
diff --git a/src/engine/activate.ts b/src/engine/activate.ts
--- a/src/engine/activate.ts
+++ b/src/engine/activate.ts
@@ -13 +13 @@
-const DAMAGE_STEP_OK = ['changeStat', 'setStat', 'negate', 'negateEffect'];
+const STAT_CHANGES = ['changeStat', 'setStat', 'swapStats'];
@@ -79,2 +79,8 @@
     const t = targetSpec(eff, m);
     const acts = eff.modes ? eff.modes[m].actions : eff.actions ?? [];
+    const def = defOf(s, uid);
+    if (s.battleStep === 'damage' && !(def.kind === 'trap' && def.subtype === 'counter')) {
+      const beforeCalc = s.damageStep === 'start' || s.damageStep === 'beforeCalc';
+      if (!acts.some(a => a.type === 'negate')
+        && !(beforeCalc && acts.some(a => STAT_CHANGES.includes(a.type)))) return false;
+    }
@@ -106,5 +111,0 @@
-  if (s.battleStep === 'damage' && !(def.kind === 'trap' && def.subtype === 'counter')) {
-    // Damage Step: chỉ bẫy Phản, hoặc hiệu ứng mà mọi action đều là đổi chỉ số / vô hiệu.
-    const acts = eff.modes ? eff.modes.flatMap(m => m.actions) : eff.actions ?? [];
-    if (!acts.length || !acts.every(a => DAMAGE_STEP_OK.includes(a.type))) return false;
-  }
diff --git a/tests/rules/battle.test.ts b/tests/rules/battle.test.ts
--- a/tests/rules/battle.test.ts
+++ b/tests/rules/battle.test.ts
@@ -87 +87 @@
-it.fails('§4.7b Damage Step: Phép Nhanh +ATK kèm trao xuyên thủ (Đỉnh nóc) dùng được', () => {
+test('§4.7b Damage Step: Phép Nhanh +ATK kèm trao xuyên thủ (Đỉnh nóc) dùng được', () => {
@@ -94 +94 @@
-it.fails('§4.8 sau khi tính sát thương (After Damage Calculation) không dùng được hiệu ứng đổi ATK', () => {
+test('§4.8 sau khi tính sát thương (After Damage Calculation) không dùng được hiệu ứng đổi ATK', () => {
diff --git a/tests/engine/battle.test.ts b/tests/engine/battle.test.ts
--- a/tests/engine/battle.test.ts
+++ b/tests/engine/battle.test.ts
@@ -180 +180 @@
-  expect(canActivate(s, 0, uid(s, 0, 'hand'), 0)).toBe(true); // negateEffect được phép
+  expect(canActivate(s, 0, uid(s, 0, 'hand'), 0)).toBe(false); // Block chỉ vô hiệu hiệu ứng của quái
```

## Diff B-04 của Codex (nguyên văn, CHƯA chạy thử)

```diff
diff --git a/src/engine/types.ts b/src/engine/types.ts
--- a/src/engine/types.ts
+++ b/src/engine/types.ts
@@ -82 +82,4 @@
-  attack: { attacker: number; target: number | null; replay?: boolean; defenders: number; flipped?: boolean } | null;
+  attack: {
+    attacker: number; target: number | null; replay?: boolean; defenders: number; flipped?: boolean;
+    destroyed?: { uid: number; seq: number }[];
+  } | null;
diff --git a/src/engine/battle.ts b/src/engine/battle.ts
--- a/src/engine/battle.ts
+++ b/src/engine/battle.ts
@@ -79 +79 @@
- * battle → (replay nếu số quái bên bị tấn công đổi) → damage/beforeCalc (lật quái úp) → calc → afterCalc → hết đòn.
+ * battle → replay nếu cần → damage/start → beforeCalc (lật quái úp) → calc → afterCalc → end.
@@ -84,2 +84,17 @@
   const opp = (1 - tp) as PlayerId;
+  if (s.damageStep === 'end') return endAttack(s);
+  if (s.damageStep === 'afterCalc') {
+    s.damageStep = 'end';
+    const events: GameEvent[] = [];
+    for (const { uid, seq } of at.destroyed ?? []) {
+      const c = s.cards[uid];
+      if (c.moveSeq !== seq) continue;
+      events.push({ type: 'destroyed', player: c.controller, card: uid, from: c.zone },
+        { type: 'destroyedByBattle', player: c.controller, card: uid, from: c.zone });
+      s.log.push(`${name(s, uid)} bị phá huỷ trong chiến đấu.`);
+      events.push(...moveCard(s, uid, 'gy'));
+    }
+    if (events.length) events[0] = { ...events[0], stepStart: true };
+    return events;
+  }
   if (!onField(s, at.attacker, tp) || s.cards[at.attacker].position !== 'atk') return endAttack(s); // quái tấn công rời sân / đổi thế
@@ -94,3 +109,7 @@
     s.battleStep = 'damage';
+    s.damageStep = 'start';
+    return [];
+  }
+  if (s.damageStep === 'start') {
     s.damageStep = 'beforeCalc';
     const t = at.target !== null ? s.cards[at.target] : null;
@@ -104,4 +123,5 @@
   if (s.damageStep === 'beforeCalc') {
-    s.damageStep = 'afterCalc';
+    s.damageStep = 'calc';
     const events = damageCalc(s);
+    s.damageStep = 'afterCalc';
     if (at.flipped && at.target !== null) events.push({ type: 'flipped', player: opp, card: at.target, from: 'mmz' });
@@ -184,8 +204,5 @@
-  // Xét miễn phá trước rồi mới đưa vào mộ: hai quái bị phá cùng lúc.
-  for (const u of lose.filter(u => !survives(s, u))) {
-    const c = s.cards[u];
-    events.push({ type: 'destroyed', player: c.controller, card: u, from: c.zone }, { type: 'destroyedByBattle', player: c.controller, card: u, from: c.zone });
-    s.log.push(`${name(s, u)} bị phá huỷ trong chiến đấu.`);
-    events.push(...moveCard(s, u, 'gy'));
-  }
+  // Xét miễn phá lúc tính sát thương. Cuối Damage Step chỉ gửi lá còn cùng moveSeq.
+  at.destroyed = lose.filter(u => !survives(s, u))
+    .map(uid => ({ uid, seq: s.cards[uid].moveSeq }));
   return events;
```

Codex còn đổi test cho B-04 (§4.9 dùng fixture Bẫy Phản `r-after-calc` có `when: { event: 'battleDamage' }`; test lật quái úp ở
`tests/engine/battle.test.ts` thay Block bằng Phép Nhanh +1000 ATK và kỳ vọng quái vào mộ ở bước `end`; test bước Damage Step thêm một lần `pass` qua `start`).
Phiên engine nên nhờ viết lại phần test này khi áp B-04, vì Claude không chép đủ nguyên văn ở đây.

## Điểm lạ của cầu nối
- Codex báo Vitest bị `EPERM` (sandbox chặn nạp config / fork worker) nên không tự chạy test được; mọi diff đều "chưa chạy".
- Hunk của Codex dùng dòng không ngữ cảnh (`@@ -101 +101 @@`) và LF trong khi file repo là CRLF: `git apply` thường từ chối, cần `--recount --unidiff-zero` sau khi đổi CRLF → LF.
