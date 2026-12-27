// Đối chiếu nhóm "Setup and turn; Winning and losing" (T001 đến T020) trong docs/rust/LUAT-DAC-TA.md với ocgcore.
// Kỳ vọng của mỗi phép thử là kết quả ghi trong bản đặc tả: phép thử đạt là ocgcore đồng ý, hỏng là hai bên lệch nhau.
// T001, T002 không dựng được: ocgcore không kiểm danh sách bộ bài. T004, T012 đã có trong rules.test.ts.
import { beforeAll, expect, test } from 'vitest';
import type { CardData, OcgCore, Placement, Scripts } from './core.ts';
import { basicAnswer, deckPlacements } from './demo.ts';
import { loadNodeCore, loadScripts } from './node-runtime.mjs';
import { command, integers, location, position, Reader, selectCards } from './wire.ts';
import type { Player } from './wire.ts';

// --- helpers copied from rules.test.ts ---
const N = 0x11, E = 0x21, SPELL = 0x2, TRAP = 0x4, COUNTER = 0x100004, LASTING = 0x20004;
let core: OcgCore;
let rules: Scripts;
beforeAll(async () => {
  [core, rules] = await Promise.all([loadNodeCore(), loadScripts('rules.lua')]);
});

const spots = {
  hand: [location.hand, position.attack], unit: [location.monster, position.attack], wall: [location.monster, position.defense],
  down: [location.monster, position.set], set: [location.spell, position.set], open: [location.spell, position.attack],
  grave: [location.grave, position.attack], extra: [location.extra, position.set],
} as const;
type Spot = keyof typeof spots;
/** Bài đặt sẵn: "0 hand V4", ô thứ mấy thì thêm số: "0 unit V4 3". */
type Put = `${Player} ${Spot} ${string}`;
/** Việc muốn làm: "0 summon V4", "1 use TD1", "1 use TORRENT > TD1" là chỉ sau khi TD1 đã giải, "1 use NOPE @ TD1" là đáp ngay vào TD1, "1 battle", "1 attack V4", "0 end". */
type Want = `${Player} ${string}`;
// --- end of copied helpers ---

// Lá mẫu của nhóm này, viết theo mục 21.1 của bản đặc tả bằng API của lõi đã ghim; không chép script lá thật.
// Tên hằng và giá trị lấy từ ocgapi_constants.h và effect_constants.h của lõi.
const helper = `
LOCATION_HAND,LOCATION_MZONE,LOCATION_SZONE=0x2,0x4,0x8
EFFECT_TYPE_SINGLE,EFFECT_TYPE_FIELD,EFFECT_TYPE_ACTIVATE,EFFECT_TYPE_TRIGGER_O,EFFECT_TYPE_QUICK_O=0x1,0x2,0x10,0x80,0x100
EFFECT_FLAG_CARD_TARGET,EFFECT_FLAG_CANNOT_DISABLE,EFFECT_FLAG_DELAY=0x10,0x400,0x10000
EFFECT_DISABLE,EFFECT_DISABLE_EFFECT=2,8
EVENT_FREE_CHAIN,EVENT_TO_GRAVE,EVENT_SUMMON_SUCCESS,EVENT_SPSUMMON_SUCCESS=1002,1014,1100,1102
REASON_EFFECT,REASON_COST,RESET_TURN_SET=0x40,0x80,0x20000
-- RESET_EVENT + các RESET_* chuẩn + RESET_PHASE + PHASE_END: "cho tới hết lượt này".
UNTIL_END=0x1000|0x1fe0000|0x40000000|0x200
function eff(c,t,on)
  local e=Effect.CreateEffect(c)
  e:SetType(t.type) e:SetCode(t.code)
  if t.prop then e:SetProperty(t.prop) end
  if t.range then e:SetRange(t.range) end
  if t.zones then e:SetTargetRange(t.zones,t.zones) end
  if t.cond then e:SetCondition(t.cond) end
  if t.cost then e:SetCost(t.cost) end
  if t.tg then e:SetTarget(t.tg) end
  if t.op then e:SetOperation(t.op) end
  if t.val then e:SetValue(t.val) end
  if t.reset then e:SetReset(t.reset) end
  local to=on or c
  to:RegisterEffect(e)
end
-- Rút cố định n lá: lúc kích hoạt bộ bài phải còn đủ n lá, cách mọi lá "rút n" kiểm tra trong ocgcore.
function draw(n)
  return function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return Duel.IsPlayerCanDraw(tp,n) end end,
    function(e,tp) Duel.Draw(tp,n,REASON_EFFECT) end
end`;
const activate = 'type=EFFECT_TYPE_ACTIVATE,code=EVENT_FREE_CHAIN';
const trigger = (event: string) => `eff(c,{type=EFFECT_TYPE_SINGLE|EFFECT_TYPE_TRIGGER_O,code=${event},prop=EFFECT_FLAG_DELAY,tg=tg,op=op})`;
const pool: Record<string, [type: number, level: number, atk: number, def: number, script?: string]> = {
  V3: [N, 3, 1000, 1000], V4: [N, 4, 1500, 1200], V4B: [N, 4, 1800, 1000], V6: [N, 6, 2400, 1000], V8: [N, 8, 3000, 2500],
  W4: [N, 4, 0, 2000], Z4: [N, 4, 0, 0], T2: [N | 0x1000, 2, 500, 500],
  M21: [N, 5, 2100, 1600], // "a P1 monster with 2100 ATK" của T020
  S1: [SPELL, 0, 0, 0], S2: [SPELL, 0, 0, 0], S3: [SPELL, 0, 0, 0], S4: [SPELL, 0, 0, 0], S5: [SPELL, 0, 0, 0],
  IF4: [E, 4, 1200, 1200, `local tg,op=draw(1) ${trigger('EVENT_SUMMON_SUCCESS')} ${trigger('EVENT_SPSUMMON_SUCCESS')}`],
  GYIF: [E, 4, 1000, 1000, `local tg,op=draw(1) ${trigger('EVENT_TO_GRAVE')}`],
  VEIL: [E, 1, 0, 0, `eff(c,{type=EFFECT_TYPE_QUICK_O,code=EVENT_FREE_CHAIN,prop=EFFECT_FLAG_CARD_TARGET,range=LOCATION_HAND,
    cond=function(e,tp) return Duel.IsTurnPlayer(1-tp) and Duel.IsMainPhase() end,
    cost=function(e,tp,eg,ep,ev,re,r,rp,chk)
      if chk==0 then return e:GetHandler():IsAbleToGraveAsCost() end
      Duel.SendtoGrave(e:GetHandler(),REASON_COST) end,
    tg=function(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
      if chkc then return chkc:IsLocation(LOCATION_MZONE) and chkc:IsControler(1-tp) and chkc:IsFaceup() end
      if chk==0 then return Duel.IsExistingTarget(Card.IsFaceup,tp,0,LOCATION_MZONE,1,nil) end
      Duel.SelectTarget(tp,Card.IsFaceup,tp,0,LOCATION_MZONE,1,1,nil) end,
    op=function(e,tp)
      local tc=Duel.GetFirstTarget()
      if not (tc:IsFaceup() and tc:IsRelateToEffect(e)) then return end
      Duel.NegateRelatedChain(tc,RESET_TURN_SET)
      local lock={type=EFFECT_TYPE_SINGLE,code=EFFECT_DISABLE,prop=EFFECT_FLAG_CANNOT_DISABLE,reset=UNTIL_END}
      eff(e:GetHandler(),lock,tc)
      lock.code,lock.val=EFFECT_DISABLE_EFFECT,RESET_TURN_SET
      eff(e:GetHandler(),lock,tc) end})`],
  DRAW2: [SPELL, 0, 0, 0, `local tg,op=draw(2) eff(c,{${activate},tg=tg,op=op})`],
  TD1: [TRAP, 0, 0, 0, `local tg,op=draw(1) eff(c,{${activate},tg=tg,op=op})`],
  // Hai bên nhận sát thương cùng lúc: từng bước rồi Duel.RDComplete().
  BOTHBURN: [TRAP, 0, 0, 0, `eff(c,{${activate},op=function(e,tp)
    Duel.Damage(tp,1000,REASON_EFFECT,true) Duel.Damage(1-tp,1000,REASON_EFFECT,true) Duel.RDComplete() end})`],
  DRAIN: [LASTING, 0, 0, 0, `eff(c,{${activate},cost=function(e,tp,eg,ep,ev,re,r,rp,chk)
      if chk==0 then return Duel.CheckLPCost(tp,1000) end
      Duel.PayLPCost(tp,1000) end})
    eff(c,{type=EFFECT_TYPE_FIELD,code=EFFECT_DISABLE,range=LOCATION_SZONE,zones=LOCATION_MZONE})`],
};
const names = Object.keys(pool);
const code = (name: string) => 99021001 + names.indexOf(name);
const nameOf = (c: number) => names[c - 99021001];
const cards: CardData[] = names.map(name => {
  const [type, level, atk, def] = pool[name];
  return { code: code(name), type, level, atk, def };
});
// Quái thường không cần script; lá khác phải có initial_effect, kể cả khi rỗng.
const scripts: Scripts = Object.fromEntries(names.filter(n => pool[n][0] !== N).map(n =>
  [`c${code(n)}.lua`, `local s=self_table function s.initial_effect(c) ${pool[n][4] ?? ''} end`]));

const stage: Record<number, string> = { 1: 'draw', 2: 'standby', 4: 'main1', 8: 'battle', 0x100: 'main2', 0x200: 'end' };
interface Table {
  /** Bộ bài của hai ghế, lá trên cùng đứng trước. Mặc định 20 lá V3. */
  decks?: [string[], string[]];
  /** Số lá rút lúc mở ván. */
  opening?: number;
  lp?: [number, number];
  /** Từ lượt này, câu hỏi chuỗi nào cũng làm theo danh sách việc. Mặc định: chờ tới Main Phase 1 của lượt 1. */
  early?: number;
}

/**
 * Như play() của rules.test.ts, thêm bộ bài tự chọn, tay đầu, việc làm trước Main Phase 1 và nhật ký.
 * Việc có thêm "# 3" ở cuối thì chỉ làm từ lượt 3.
 * asked ghi từng câu hỏi của lõi: "lượt chặng ghế loại lựa-chọn"; dòng "= ..." là một chuỗi vừa giải xong.
 */
function run(puts: Put[], wants: Want[], { decks, opening = 0, lp = [8000, 8000], early }: Table = {}) {
  const used: Record<string, number> = {};
  const placements: Placement[] = ([0, 1] as const).flatMap(p =>
    deckPlacements(p, (decks?.[p] ?? Array<string>(20).fill('V3')).map(code)));
  for (const put of puts) {
    const [p, spot, name, at] = put.split(' ');
    const [loc, pos] = spots[spot as Spot];
    const key = p + loc;
    const slot = at ? Number(at) : used[key] ?? 0;
    used[key] = slot + 1;
    placements.push({ code: code(name), player: Number(p) as Player, location: loc, slot, position: pos });
  }
  const duel = core.duel({ seed: 5, cards, placements, lp, opening, preload: { ...rules, 'helper.lua': helper }, scripts });
  const todo = [...wants];
  const chains: string[] = [], solved: string[] = [], lost: string[] = [], asked: string[] = [], draws: string[] = [];
  const phases: string[][] = [];
  const kinds: number[] = [];
  let links: string[] = [];
  let win: { winner: number; reason: number; turn: number; phase: string } | undefined;
  let turn = 0, phase = '';
  /** Việc đầu tiên trong danh sách mà ghế này làm được ngay. */
  const wish = (p: Player, verb: string, codes: readonly number[]) => {
    for (const [i, want] of todo.entries()) {
      const [seat, v, name, when, other] = want.split(' ');
      if (Number(seat) !== p || v !== verb) continue;
      if (when === '>' && !solved.includes(other) || when === '@' && links.at(-1)?.slice(1) !== other) continue;
      if (when === '#' && turn < Number(other)) continue;
      const at = name ? codes.indexOf(code(name)) : 0;
      if (at < 0) continue;
      todo.splice(i, 1);
      return at;
    }
    return -1;
  };
  const list = (p: Player, loc: number, n: number) => Array.from({ length: n }, (_, i) => nameOf(duel.card(p, loc, i)!.code));
  try {
    for (let i = 0; i < 4000; i++) {
      const step = duel.step();
      for (const { kind, data } of step.events) {
        const read = new Reader(data);
        kinds.push(kind);
        if (kind === 40) phases[++turn] = [];
        if (kind === 41) phases[turn].push(phase = stage[read.u16()]);
        if (kind === 5) win = { winner: read.u8(), reason: read.u8(), turn, phase };
        if (kind === 90) draws.push(`${read.u8()}:${read.u32()}`);
        if (kind === 70) { const n = nameOf(read.u32()); links.push(read.u8() + n); }
        if (kind === 73) solved.push(links[read.u8() - 1].slice(1));
        if (kind === 76) lost.push(links[read.u8() - 1].slice(1));
        if (kind === 74) { chains.push(links.join(' ')); asked.push('= ' + links.join(' ')); links = []; }
      }
      if (step.status === 'ended') break;
      const ask = step.prompt;
      if (!ask) continue;
      const p = ask.player;
      const codes = (cs: readonly { code: number }[]) => cs.map(c => c.code);
      const offer = (cs: readonly { code: number }[]) => cs.map(c => nameOf(c.code)).join('+');
      const note = (...more: (string | number | false)[]) => asked.push([turn, phase, p, ask.kind, ...more.filter(m => m !== false && m !== '')].join(' '));
      if (ask.kind === 'idle') {
        note(ask.battle && 'battle', ask.end && 'end', offer(ask.activate));
        let go: [number, number] | undefined;
        for (const [verb, n, cs] of [['summon', 0, ask.summon], ['special', 1, ask.special], ['use', 5, ask.activate]] as const) {
          const at = go || !cs.length ? -1 : wish(p, verb, codes(cs));
          if (at >= 0) go = [n, at];
        }
        if (go) duel.respond(command(go[0], go[1]));
        else if (ask.battle && wish(p, 'battle', []) === 0) duel.respond(command(6));
        else if (wish(p, 'end', []) === 0) duel.respond(command(7));
        else break;
      } else if (ask.kind === 'battle') {
        note(offer(ask.attack));
        const at = ask.attack.length ? wish(p, 'attack', codes(ask.attack)) : -1;
        if (at < 0) break;
        duel.respond(command(1, at));
      } else if (ask.kind === 'chain') {
        note(offer(ask.activate));
        const ready = early ? turn >= early : phases[1].includes('main1');
        const at = ready && ask.activate.length ? wish(p, 'use', codes(ask.activate)) : -1;
        duel.respond(integers(at < 0 && ask.forced ? 0 : at));
      } else if (ask.kind === 'yesNo') {
        note(ask.code === undefined ? '' : nameOf(ask.code));
        duel.respond(integers(ask.code === undefined || wish(p, 'use', [ask.code]) === 0 ? 1 : 0));
      } else if (ask.kind === 'card') {
        note(`${ask.min}-${ask.max}`, offer(ask.cards));
        // Mỗi việc "pick" chọn một lá; câu hỏi cần nhiều lá thì dùng nhiều việc liền nhau.
        const picks: number[] = [];
        while (picks.length < ask.max) {
          const at = wish(p, 'pick', codes(ask.cards).map((c, j) => picks.includes(j) ? -1 : c));
          if (at < 0) break;
          picks.push(at);
        }
        duel.respond(picks.length < ask.min ? basicAnswer(ask) : selectCards(...picks));
      } else {
        duel.respond(basicAnswer(ask));
      }
    }
    const field = duel.field();
    return {
      chains, solved, lost, asked, draws, phases, kinds, win, turn, open: links.join(' '), refused: todo,
      lp: field.map(s => s.lp), deck: field.map(s => s.deck), units: field.map(s => s.monsters.filter(Boolean).length),
      hand: field.map((s, p) => list(p as Player, location.hand, s.hand)),
      grave: field.map((s, p) => list(p as Player, location.grave, s.grave)),
    };
  } finally { duel.close(); }
}

const twenty = Array<string>(20).fill('V3');

test('T003: tay đầu là đúng 5 lá trên cùng của bộ bài, không đổi lá', () => {
  // Lõi không xáo bộ bài lúc mở ván (việc của chương trình chủ): thứ tự đưa vào chính là bộ bài đã xáo.
  const tops = [['S1', 'S2', 'S3', 'S4', 'S5'], ['V4', 'V3', 'V6', 'V8', 'W4']];
  const r = run([], [], { opening: 5, decks: [[...tops[0], ...Array<string>(35).fill('V4')], [...tops[1], ...Array<string>(35).fill('Z4')]] });
  expect([r.hand, r.deck]).toEqual([tops, [35, 35]]);
});
test('T004 (phần rules.test.ts chưa soát): lượt 1 không rút, Draw Phase vẫn mở cho cả hai', () => {
  const r = run(['0 set TD1', '1 set TD1'], [], { opening: 5 });
  expect([r.draws, r.hand[0].length]).toEqual([['0:5', '1:5'], 5]);
  expect(r.asked.filter(a => a.startsWith('1 draw'))).toEqual(['1 draw 0 chain TD1', '1 draw 1 chain TD1']);
  expect(r.asked.at(-1)).toBe('1 main1 0 idle end TD1'); // không có "battle"
});
test('T005: người đi sau rút 1 lá và được vào Battle Phase', () => {
  const r = run([], ['0 end'], { opening: 5 });
  expect([r.draws, r.hand.map(h => h.length), r.asked.at(-1)]).toEqual([['0:5', '1:5', '1:1'], [5, 6], '2 main1 1 idle battle end']);
});
test('T006: lá trên tay dùng được ngay lượt 1 của đối thủ, IF4 không rút được', () => {
  // Đối chứng: không bị chặn thì IF4 rút 1 lá.
  expect(run(['0 hand IF4'], ['0 summon IF4', '0 use IF4']).draws).toEqual(['0:1']);
  const r = run(['0 hand IF4', '1 hand VEIL'], ['0 summon IF4', '0 use IF4', '1 use VEIL @ IF4']);
  expect([r.turn, r.chains, r.lost, r.draws, r.grave[1]]).toEqual([1, ['0IF4 1VEIL'], ['IF4'], [], ['VEIL']]);
});
test('T007: không vào Battle Phase thì không có Main Phase 2', () => {
  const r = run([], ['0 end', '1 end', '0 end']);
  // Lượt 3 được mời vào Battle Phase nhưng ghế 0 chọn kết thúc.
  expect(r.asked).toContain('3 main1 0 idle battle end');
  expect(r.phases[3]).toEqual(['draw', 'standby', 'main1', 'end']);
});
test('T008: chỉ người đang lượt bỏ bài cho còn 6 lá, tự chọn lá bỏ', () => {
  const mine = ['V3', 'V4', 'V4B', 'V6', 'V8', 'W4', 'Z4', 'T2'];
  const r = run([...mine.map(n => `0 hand ${n}` as Put), ...Array<Put>(9).fill('1 hand V3')], ['0 end', '0 pick V6', '0 pick Z4']);
  // Chỉ một câu hỏi: ghế 0, cuối End Phase, đúng 2 trong 8 lá. Ghế 1 cầm 9 lá, sang lượt 2 rút thêm 1, không bị hỏi.
  const discards = r.asked.filter(a => a.includes(' card '));
  expect(discards).toEqual([expect.stringMatching(/^1 end 0 card 2-2 (\w+\+){7}\w+$/)]);
  expect([r.grave, r.hand.map(h => h.length)]).toEqual([[['V6', 'Z4'], []], [6, 10]]);
});
// LỆCH, cố ý để hỏng: ocgcore mời GYIF thứ hai kích hoạt, thành chuỗi thứ hai, rút thêm 1 lá và bỏ bài lần thứ ba.
// Lõi quay lại bước bỏ bài (PhaseEvent bước 20 đến 22) sau mỗi chuỗi mà không chặn hiệu ứng kích của lần bỏ sau.
// Bản đặc tả theo Konami DB 24089: chỉ chuỗi ngay sau lần bỏ bài đầu được kích hoạt.
// Konami (hỏi đáp 24089) không cho kích ở lần bỏ thứ hai, ocgcore cho. Lõi theo Konami.
test.fails('T009: bỏ bài cuối lượt cho đúng một chuỗi, lần bỏ thứ hai không kích gì', () => {
  const r = run([...Array<Put>(5).fill('0 hand V6'), '0 hand GYIF', '0 hand GYIF'],
    ['0 end', '0 pick GYIF', '0 use GYIF', '0 pick GYIF', '0 use GYIF']);
  expect([r.chains, r.refused, r.grave[0], r.hand[0].length]).toEqual([['0GYIF'], ['0 use GYIF'], ['GYIF', 'GYIF'], 6]);
});
test('T010: bẫy mở trong Draw Phase, giải xong thì người đang lượt lại được hỏi trong Draw Phase', () => {
  // Ghế 0 cũng úp một TD1, như phép thử Rust: lõi chỉ hỏi ghế nào có lá dùng được, nhờ vậy mới thấy lượt hỏi của ghế 0.
  const start: Put[] = ['0 set TD1', '1 set TD1'];
  // Lượt 1 không có rút thường: ghế 0 bỏ qua (muốn rời Draw Phase), ghế 1 mở TD1 trước khi chặng khép lại.
  const r = run(start, ['1 use TD1'], { early: 1 });
  expect(r.asked.slice(0, 2)).toEqual(['1 draw 0 chain TD1', '1 draw 1 chain TD1']);
  expect([r.chains, r.draws]).toEqual([['1TD1'], ['1:1']]);
  expect(r.asked[r.asked.indexOf('= 1TD1') + 1]).toBe('1 draw 0 chain TD1');
  // Lượt 3 như vị trí mặc định của bản đặc tả: ghế 0 rút thường, ghế 1 mở TD1 ở lượt đáp ngay sau đó.
  const later = run(start, ['0 end', '1 end', '1 use TD1 # 3'], { early: 3 });
  expect([later.chains, later.draws]).toEqual([['1TD1'], ['1:1', '0:1', '1:1']]);
  expect(later.asked[later.asked.indexOf('= 1TD1') + 1]).toBe('3 draw 0 chain TD1');
});
test('T011: không có giới hạn số lượt', () => {
  const deck = Array<string>(40).fill('V3');
  const r = run([], Array.from({ length: 61 }, (_, i) => `${i % 2} end` as Want), { decks: [deck, deck] });
  expect([r.turn, r.win, r.deck]).toEqual([62, undefined, [10, 9]]);
});
test('T013: hai bên cùng về 0 điểm là hoà', () => {
  const r = run(['0 set BOTHBURN'], ['0 use BOTHBURN'], { lp: [1000, 1000] });
  expect([r.lp, r.win?.winner]).toEqual([[0, 0], 2]); // 2 là PLAYER_NONE: không ai thắng
});
test('T014, T015: hết bài chưa thua, tới lượt rút mà không rút được mới thua', () => {
  const r = run([], ['0 end', '1 end'], { decks: [[], twenty] });
  // Ghế 0 chơi hết lượt 1 với bộ bài rỗng, rồi thua vì hết bài (lý do 2) ở Draw Phase lượt 3.
  // Sau lần rút hụt, lõi còn hỏi hai ghế một lượt đáp rồi mới báo thua; không lá nào kịp giải trong lúc đó.
  expect(r.asked).toContain('1 main1 0 idle end');
  expect(r.win).toEqual({ winner: 1, reason: 2, turn: 3, phase: 'draw' });
});
test('T016: bộ bài còn 1 lá thì DRAW2 không kích hoạt được', () => {
  expect(run(['0 hand DRAW2'], ['0 use DRAW2'], { decks: [['V3'], twenty] }).refused).toEqual(['0 use DRAW2']);
});
test('T017: đủ bài lúc kích hoạt, thiếu lúc giải thì thua', () => {
  const r = run(['0 hand DRAW2', '0 set TD1'], ['0 use DRAW2', '0 use TD1 @ DRAW2'], { decks: [['V3', 'V3'], twenty] });
  // DRAW2 hợp lệ khi còn 2 lá. Ghế 1 được hỏi trước và bỏ qua, rồi ghế 0 mới đáp vào mắt xích của chính mình.
  const at = r.asked.indexOf('1 main1 0 idle end DRAW2+TD1');
  expect(r.asked.slice(at, at + 3)).toEqual(['1 main1 0 idle end DRAW2+TD1', '1 main1 1 chain', '1 main1 0 chain TD1']);
  // TD1 rút 1, DRAW2 giải khi bộ bài còn 1 lá: ghế 0 thua vì hết bài (lý do 2) ngay trong chuỗi.
  // ocgcore rút nốt lá cuối rồi mới báo thua; bản đặc tả không nói lá đó có được rút hay không, nên không soát số lá trên tay.
  expect([r.open, r.solved, r.draws[0], r.win?.winner, r.win?.reason]).toEqual(['0DRAW2 0TD1', ['TD1', 'DRAW2'], '0:1', 1, 2]);
});
test('T018, T019: trả điểm gốc phải đủ điểm; trả hết thì thua trước khi lá kịp giải', () => {
  const start: Put[] = ['0 set DRAIN', '1 unit IF4'];
  const all = run(start, ['0 use DRAIN'], { lp: [1000, 8000] });
  expect([all.lp[0], all.win?.winner, all.open, all.solved]).toEqual([0, 1, '0DRAIN', []]);
  expect(run(start, ['0 use DRAIN'], { lp: [900, 8000] }).refused).toEqual(['0 use DRAIN']);
});
test('T020: sát thương chiến đấu kết thúc ván trước khi quái bị phá', () => {
  const r = run(['0 unit V4', '1 unit M21'], ['0 end', '1 end', '0 battle', '0 attack V4'], { lp: [500, 8000] });
  expect([r.win, r.units, r.grave]).toEqual([{ winner: 1, reason: 1, turn: 3, phase: 'battle' }, [1, 1], [[], []]]);
  expect(r.kinds.slice(r.kinds.lastIndexOf(91))).toEqual([91, 5]); // sau sát thương (91) chỉ còn tin thắng thua (5)
});
