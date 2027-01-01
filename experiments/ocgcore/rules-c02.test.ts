// --- helpers copied from rules.test.ts ---
import { beforeAll, expect, test } from 'vitest';
import type { CardData, OcgCore, Placement, Scripts } from './core.ts';
import { basicAnswer, deckPlacements } from './demo.ts';
import { loadNodeCore, loadScripts } from './node-runtime.mjs';
import { command, integers, location, position, Reader, selectCards } from './wire.ts';
import type { Player } from './wire.ts';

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
// --- end of copied helpers ---

// Nhóm "Fast Effect Timing", T021 đến T032 của docs/rust/LUAT-DAC-TA.md, chơi lại trong ocgcore.
// Kết quả mong đợi của mỗi phép thử là cột "Expected result" của bảng 21.3, không phải điều ocgcore làm.
// T024, T025, T026 đã có trong rules.test.ts.

const QUICK = 0x10002;
// Giá trị lấy từ effect_constants.h, ocgapi_constants.h và field.h của ocgcore; CATEGORY_* là quy ước của kịch bản EDOPro (constant.lua).
const helper = `
EFFECT_TYPE_SINGLE,EFFECT_TYPE_ACTIVATE,EFFECT_TYPE_IGNITION,EFFECT_TYPE_TRIGGER_O,EFFECT_TYPE_QUICK_O=0x1,0x10,0x40,0x80,0x100
EFFECT_FLAG_CARD_TARGET,EFFECT_FLAG_PLAYER_TARGET,EFFECT_FLAG_DAMAGE_STEP,EFFECT_FLAG_DELAY=0x10,0x800,0x4000,0x10000
EVENT_FREE_CHAIN,EVENT_CHAINING,EVENT_SUMMON_SUCCESS,EVENT_FLIP_SUMMON_SUCCESS,EVENT_SPSUMMON_SUCCESS=1002,1027,1100,1101,1102
CATEGORY_DESTROY,CATEGORY_TOHAND,CATEGORY_DISABLE,CATEGORY_DRAW,CATEGORY_SEARCH,CATEGORY_RECOVER,CATEGORY_ATKCHANGE=0x1,0x8,0x4000,0x10000,0x20000,0x100000,0x200000
LOCATION_DECK,LOCATION_HAND,LOCATION_MZONE,LOCATION_ONFIELD=0x1,0x2,0x4,0xc
REASON_EFFECT,REASON_COST,REASON_DISCARD=0x40,0x80,0x4000
CHAININFO_TARGET_PLAYER,CHAININFO_TARGET_PARAM=9,10
EFFECT_UPDATE_ATTACK,RESETS_STANDARD_PHASE_END,PHASE_DAMAGE,TIMING_DAMAGE_STEP=100,0x41fe1200,0x20,0x2000
TYPE_SPELL,TYPE_TRAP=0x2,0x4
function mk(c,t)
  local e=Effect.CreateEffect(c) e:SetType(t.type)
  if t.code then e:SetCode(t.code) end if t.cat then e:SetCategory(t.cat) end if t.prop then e:SetProperty(t.prop) end
  if t.range then e:SetRange(t.range) end if t.limit then e:SetCountLimit(table.unpack(t.limit)) end
  if t.timing then e:SetHintTiming(t.timing) end if t.cond then e:SetCondition(t.cond) end if t.cost then e:SetCost(t.cost) end
  if t.tg then e:SetTarget(t.tg) end if t.op then e:SetOperation(t.op) end
  c:RegisterEffect(e) return e
end
-- "Rút n", "hồi n": người nhận và con số được chốt lúc kích hoạt, như mọi lá có câu chữ đó.
function forPlayer(cat,n,legal) return function(e,tp,eg,ep,ev,re,r,rp,chk)
  if chk==0 then return not legal or legal(tp,n) end
  Duel.SetTargetPlayer(tp) Duel.SetTargetParam(n) Duel.SetOperationInfo(0,cat,nil,0,tp,n) end end
function draw() local p,d=Duel.GetChainInfo(0,CHAININFO_TARGET_PLAYER,CHAININFO_TARGET_PARAM) Duel.Draw(p,d,REASON_EFFECT) end
function gain() local p,d=Duel.GetChainInfo(0,CHAININFO_TARGET_PLAYER,CHAININFO_TARGET_PARAM) Duel.Recover(p,d,REASON_EFFECT) end
function spellTrap(c) return c:IsType(TYPE_SPELL+TYPE_TRAP) end
function monsters(tp) return Duel.GetMatchingGroup(function() return true end,tp,LOCATION_MZONE,LOCATION_MZONE,nil) end`;
const drawN = (n: number) => `cat=CATEGORY_DRAW,prop=EFFECT_FLAG_PLAYER_TARGET,tg=forPlayer(CATEGORY_DRAW,${n},Duel.IsPlayerCanDraw),op=draw`;
/** Lá thử theo mục 21.1: loại, cấp, công, thủ, thân hàm initial_effect. */
const pool: Record<string, [type: number, level: number, atk: number, def: number, script?: string]> = {
  V3: [N, 3, 1000, 1000], V4: [N, 4, 1500, 1200], V8: [N, 8, 3000, 2500],
  // If Normal or Special Summoned: you can draw 1
  IF4: [E, 4, 1200, 1200, `local e=mk(c,{type=EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_O,code=EVENT_SUMMON_SUCCESS,${drawN(1)}})
    e:SetProperty(EFFECT_FLAG_DELAY+EFFECT_FLAG_PLAYER_TARGET)
    local s=e:Clone() s:SetCode(EVENT_SPSUMMON_SUCCESS) c:RegisterEffect(s)`],
  // Once per turn: you can gain 500 LP (Ignition)
  IGN: [E, 4, 1400, 1000, `mk(c,{type=EFFECT_TYPE_IGNITION,range=LOCATION_MZONE,limit={1},cat=CATEGORY_RECOVER,
    prop=EFFECT_FLAG_PLAYER_TARGET,tg=forPlayer(CATEGORY_RECOVER,500),op=gain})`],
  // Hand, Quick: when an effect that draws, or adds from the Deck, is activated: discard this; negate that effect. Only once per turn
  ASH: [E, 3, 0, 1800, `mk(c,{type=EFFECT_TYPE_QUICK_O,code=EVENT_CHAINING,range=LOCATION_HAND,limit={1,c:GetOriginalCode()},cat=CATEGORY_DISABLE,
    cond=function(e,tp,eg,ep,ev,re)
      local add,_,_,_,from=Duel.GetOperationInfo(ev,CATEGORY_TOHAND)
      return Duel.IsChainDisablable(ev) and (re:IsHasCategory(CATEGORY_DRAW+CATEGORY_SEARCH) or (add and (from&LOCATION_DECK)~=0)) end,
    cost=function(e,tp,eg,ep,ev,re,r,rp,chk) local c=e:GetHandler()
      if chk==0 then return c:IsDiscardable() end Duel.SendtoGrave(c,REASON_COST+REASON_DISCARD) end,
    tg=function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return true end Duel.SetOperationInfo(0,CATEGORY_DISABLE,eg,1,0,0) end,
    op=function(e,tp,eg,ep,ev) Duel.NegateEffect(ev) end})`],
  DRAW2: [SPELL, 0, 0, 0, `mk(c,{type=EFFECT_TYPE_ACTIVATE,code=EVENT_FREE_CHAIN,${drawN(2)}})`],
  TD1: [TRAP, 0, 0, 0, `mk(c,{type=EFFECT_TYPE_ACTIVATE,code=EVENT_FREE_CHAIN,${drawN(1)}})`],
  // Target 1 face-up monster; +1000 ATK until the end of this turn. DS
  UP: [QUICK, 0, 0, 0, `mk(c,{type=EFFECT_TYPE_ACTIVATE,code=EVENT_FREE_CHAIN,cat=CATEGORY_ATKCHANGE,timing=TIMING_DAMAGE_STEP,
    prop=EFFECT_FLAG_CARD_TARGET+EFFECT_FLAG_DAMAGE_STEP,
    cond=function() return Duel.GetCurrentPhase()~=PHASE_DAMAGE or not Duel.IsDamageCalculated() end,
    tg=function(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
      if chkc then return chkc:IsLocation(LOCATION_MZONE) and chkc:IsFaceup() end
      if chk==0 then return Duel.IsExistingTarget(Card.IsFaceup,tp,LOCATION_MZONE,LOCATION_MZONE,1,nil) end
      Duel.SelectTarget(tp,Card.IsFaceup,tp,LOCATION_MZONE,LOCATION_MZONE,1,1,nil) end,
    op=function(e) local tc=Duel.GetFirstTarget()
      if not (tc:IsRelateToEffect(e) and tc:IsFaceup()) then return end
      local a=Effect.CreateEffect(e:GetHandler()) a:SetType(EFFECT_TYPE_SINGLE) a:SetCode(EFFECT_UPDATE_ATTACK) a:SetValue(1000)
      a:SetReset(RESETS_STANDARD_PHASE_END) tc:RegisterEffect(a) end})`],
  // Target 1 Spell/Trap on the field; destroy it
  SHOT: [QUICK, 0, 0, 0, `mk(c,{type=EFFECT_TYPE_ACTIVATE,code=EVENT_FREE_CHAIN,cat=CATEGORY_DESTROY,prop=EFFECT_FLAG_CARD_TARGET,
    tg=function(e,tp,eg,ep,ev,re,r,rp,chk,chkc) local c=e:GetHandler()
      if chkc then return chkc:IsOnField() and spellTrap(chkc) and chkc~=c end
      if chk==0 then return Duel.IsExistingTarget(spellTrap,tp,LOCATION_ONFIELD,LOCATION_ONFIELD,1,c) end
      Duel.SetOperationInfo(0,CATEGORY_DESTROY,Duel.SelectTarget(tp,spellTrap,tp,LOCATION_ONFIELD,LOCATION_ONFIELD,1,1,c),1,0,0) end,
    op=function(e) local tc=Duel.GetFirstTarget() if tc:IsRelateToEffect(e) then Duel.Destroy(tc,REASON_EFFECT) end end})`],
  // When a monster is Summoned: destroy all monsters on the field
  TORRENT: [TRAP, 0, 0, 0, `local e=mk(c,{type=EFFECT_TYPE_ACTIVATE,code=EVENT_SUMMON_SUCCESS,cat=CATEGORY_DESTROY,
    tg=function(e,tp,eg,ep,ev,re,r,rp,chk) local g=monsters(tp)
      if chk==0 then return g:GetCount()>0 end Duel.SetOperationInfo(0,CATEGORY_DESTROY,g,g:GetCount(),0,0) end,
    op=function(e,tp) Duel.Destroy(monsters(tp),REASON_EFFECT) end})
    for _,code in ipairs{EVENT_FLIP_SUMMON_SUCCESS,EVENT_SPSUMMON_SUCCESS} do local s=e:Clone() s:SetCode(code) c:RegisterEffect(s) end`],
};
const names = Object.keys(pool);
const code = (name: string) => 99120001 + names.indexOf(name);
const nameOf = (c: number) => names[c - 99120001];
const cards: CardData[] = names.map(name => {
  const [type, level, atk, def] = pool[name];
  return { code: code(name), type, level, atk, def };
});
const scripts: Scripts = Object.fromEntries(names.filter(n => pool[n][4]).map(n =>
  [`c${code(n)}.lua`, `local s=self_table function s.initial_effect(c) ${pool[n][4]} end`]));
const phases: Record<number, string> = { 1: 'draw', 2: 'standby', 4: 'main1', 8: 'battleStart', 0x100: 'main2', 0x200: 'end' };

/** Việc muốn làm, theo đúng thứ tự: "0 summon V4", "0 use UP", "0 battle", "0 end". Việc đứng đầu chưa làm được thì ai cũng bỏ qua. */
type Want = `${Player} ${string}`;

/**
 * Chơi từ Main Phase 1 của lượt `turn`; trước đó hai bên chỉ bỏ qua. `log` ghi theo thứ tự mọi câu ocgcore hỏi và mọi việc nó báo.
 * Bảng 21.2 lấy lượt 3 để được giao tranh. ocgcore không dựng thẳng được lượt 3, nên tình huống không cần giao tranh chạy ở lượt 1;
 * tình huống cần thì chơi qua hai lượt đầu, và mỗi bên cầm thêm một V3 vừa rút.
 */
function run(puts: Put[], wants: Want[], turn = 1) {
  const used: Record<string, number> = {};
  const placements: Placement[] = [0, 1].flatMap(p => deckPlacements(p as Player, Array(20).fill(code('V3'))));
  for (const put of puts) {
    const [p, spot, name, at] = put.split(' ');
    const [loc, pos] = spots[spot as Spot];
    const key = p + loc;
    const slot = at ? Number(at) : used[key] ?? 0;
    used[key] = slot + 1;
    placements.push({ code: code(name), player: Number(p) as Player, location: loc, slot, position: pos });
  }
  const duel = core.duel({ seed: 5, cards, placements, opening: 0, preload: { ...rules, 'c02.lua': helper }, scripts });
  const todo = [...wants];
  const log: string[] = [];
  const seen: string[] = [];
  let links: string[] = [];
  let now = 0;
  let live = false;
  /** Việc đứng đầu danh sách, nếu là của ghế này, đúng loại này và lá đó đang được mời. */
  const next = (p: Player, verb: string, list?: readonly { code: number }[]) => {
    const [seat, v, name] = (todo[0] ?? '').split(' ');
    if (!live || Number(seat) !== p || v !== verb) return -1;
    const at = list ? list.findIndex(c => c.code === code(name)) : 0;
    if (at >= 0) todo.shift();
    return at;
  };
  const list = (cards: readonly { code: number }[]) => cards.map(c => nameOf(c.code)).join(',');
  try {
    play: for (let i = 0; i < 600; i++) {
      const step = duel.step();
      for (const [at, { kind, data }] of step.events.entries()) {
        const read = new Reader(data);
        // Thứ ghế 0 được thấy: mọi thông báo, trừ nội dung câu hỏi gửi riêng ghế 1 và mã lá trên tay ghế 1 (MSG_SHUFFLE_HAND).
        const asks = step.prompt && at === step.events.length - 1 ? step.prompt.player : undefined;
        seen.push(asks === 1 ? 'ghế 1 được hỏi' : kind === 33 && data[0] === 1 ? 'ghế 1 xáo tay' : `${kind}:${data}`);
        if (kind === 40 && live) break play;
        if (kind === 40) now++;
        if (kind === 41) { const phase = read.u16(); live ||= now === turn && phase === 4; if (live) log.push(phases[phase] ?? `phase ${phase}`); }
        if (!live) continue;
        if (kind === 60) log.push(`summoning ${nameOf(read.u32())}`);
        if (kind === 61) log.push('summoned');
        if (kind === 70) { const n = nameOf(read.u32()); links.push(n); log.push(`CL${links.length} ${read.u8()}${n}`); }
        if (kind === 72) log.push(`resolve ${links[read.u8() - 1]}`);
        if (kind === 74) { log.push('chain end'); links = []; }
        if (kind === 90) log.push(`${read.u8()} draws ${read.u32()}`);
        if (kind === 50) { // MSG_MOVE: mã, chỗ cũ (10 byte), chỗ mới (ghế, vùng, ô, tư thế), lý do; bit 1 của lý do là bị phá
          const n = nameOf(read.u32());
          read.skip(11);
          const to = read.u8();
          read.skip(8);
          if (to === location.grave && read.u32() & 1) log.push(`${n} destroyed`);
        }
      }
      if (step.status === 'ended') break;
      const ask = step.prompt;
      if (!ask) continue;
      const p = ask.player;
      if (ask.kind === 'idle') {
        if (!live) { duel.respond(command(7)); continue; }
        log.push(`${p} idle summon[${list(ask.summon)}] use[${list(ask.activate)}] set[${list(ask.setSpell)}]`);
        let at: number;
        if ((at = next(p, 'summon', ask.summon)) >= 0) duel.respond(command(0, at));
        else if ((at = next(p, 'use', ask.activate)) >= 0) duel.respond(command(5, at));
        else if (ask.battle && next(p, 'battle') === 0) duel.respond(command(6));
        else if (ask.end && next(p, 'end') === 0) duel.respond(command(7));
        else break;
      } else if (ask.kind === 'battle') {
        log.push(`${p} battle`);
        break;
      } else if (ask.kind === 'chain') {
        if (live) log.push(`${p} chain[${list(ask.activate)}]`);
        const at = next(p, 'use', ask.activate);
        duel.respond(integers(at < 0 && ask.forced ? 0 : at));
      } else if (ask.kind === 'yesNo') {
        if (live) log.push(`${p} trigger ${ask.code === undefined ? '' : nameOf(ask.code)}`);
        duel.respond(integers(ask.code === undefined || next(p, 'use', [{ code: ask.code }]) === 0 ? 1 : 0));
      } else if (ask.kind === 'card') {
        if (live) log.push(`${p} pick[${list(ask.cards)}]`);
        duel.respond(basicAnswer(ask));
      } else duel.respond(basicAnswer(ask));
    }
    const field = duel.field();
    return {
      log, seen, refused: todo,
      lp: field.map(s => s.lp), hand: field.map(s => s.hand), grave: field.map(s => s.grave),
      units: field.map((s, p) => s.monsters.flatMap((m, slot) => {
        const c = m && duel.card(p as Player, location.monster, slot);
        return c ? [`${nameOf(c.code)} ${c.attack}`] : [];
      })),
    };
  } finally { duel.close(); }
}
/** Phần nhật ký sau lần đầu gặp `mark`. */
const after = (log: string[], mark: string) => log.slice(log.indexOf(mark) + 1);

test('T021: sau lần gọi thường là cửa sổ vô hiệu, kiểm hiệu ứng kích, người đang lượt, đối thủ, rồi lượt tự do', () => {
  const windows = (puts: Put[], card = 'V4') => after(run(puts, [`0 summon ${card}`]).log, `summoning ${card}`);
  expect(windows(['0 hand V4'])).toEqual(['0 chain[]', '1 chain[]', 'summoned', '0 chain[]', '1 chain[]', '0 idle summon[] use[] set[]']);
  // Hai câu hỏi đầu là cửa sổ vô hiệu: bẫy tự do TD1 chưa dùng được ở đó, gọi xong mới dùng được.
  expect(windows(['0 hand V4', '0 set TD1', '1 set TD1'])).toEqual(
    ['0 chain[]', '1 chain[]', 'summoned', '0 chain[TD1]', '1 chain[TD1]', '0 idle summon[] use[TD1] set[]']);
  // Hiệu ứng kích được hỏi sau khi gọi xong và trước lượt đáp nhanh của người đang lượt.
  expect(windows(['0 hand IF4'], 'IF4')).toEqual(
    ['0 chain[]', '1 chain[]', 'summoned', '0 trigger IF4', '0 chain[]', '1 chain[]', '0 idle summon[] use[] set[]']);
});
test('T022, T025: người đang lượt đáp trước bằng UP, rồi đối thủ mới được nối vào chuỗi đó', () => {
  const a = run(['0 hand V4', '0 hand UP'], ['0 summon V4', '0 use UP']);
  expect(after(a.log, 'summoned')).toEqual(['0 chain[UP]', 'CL1 0UP', '0 pick[V4]', '1 chain[]', '0 chain[]', 'resolve UP', 'chain end',
    '0 chain[]', '1 chain[]', '0 idle summon[] use[] set[]']);
  expect(a.units[0]).toEqual(['V4 2500']);
  // T025 với đúng thế bài của bảng (rules.test.ts thay UP bằng TD1): TORRENT nối vào UP vẫn là đáp lại lần gọi.
  const b = run(['0 hand V4', '0 hand UP', '1 set TORRENT'], ['0 summon V4', '0 use UP', '1 use TORRENT']);
  expect(after(b.log, 'summoned').slice(0, 9)).toEqual(['0 chain[UP]', 'CL1 0UP', '0 pick[V4]', '1 chain[TORRENT]', 'CL2 1TORRENT',
    '0 chain[]', '1 chain[]', 'resolve TORRENT', 'V4 destroyed']);
  expect(b.units).toEqual([[], []]);
});
test('T023, T024: TORRENT đáp được ngay sau lần gọi, không đáp được vào IGN dùng sau đó', () => {
  const start: Put[] = ['0 hand V4', '0 unit IGN', '1 set TORRENT'];
  const late = run(start, ['0 summon V4', '0 use IGN', '1 use TORRENT']);
  expect(after(late.log, 'summoned')).toEqual(['0 chain[]', '1 chain[TORRENT]', '0 idle summon[] use[IGN] set[]', 'CL1 0IGN', '1 chain[]',
    '0 chain[]', 'resolve IGN', 'chain end', '0 chain[]', '1 chain[]', '0 idle summon[] use[] set[]']);
  expect([late.refused, late.lp[0], late.units[0]]).toEqual([['1 use TORRENT'], 8500, ['IGN 1400', 'V4 1500']]);
  // T024 với đúng thế bài của bảng (rules.test.ts không có IGN): người đang lượt không chen được IGN vào trước khi đối thủ đáp.
  const now = run(start, ['0 summon V4', '1 use TORRENT']);
  expect(after(now.log, 'summoned').slice(0, 3)).toEqual(['0 chain[]', '1 chain[TORRENT]', 'CL1 1TORRENT']);
  expect([now.units, now.lp[0]]).toEqual([[[], []], 8000]);
});
test('T027: nối vào mắt xích của chính mình sau khi đối thủ bỏ qua; TD1 bị SHOT phá vẫn rút 1', () => {
  const r = run(['0 hand SHOT', '0 set TD1'], ['0 use TD1', '0 use SHOT']);
  expect(after(r.log, 'CL1 0TD1')).toEqual(['1 chain[]', '0 chain[SHOT]', 'CL2 0SHOT', '0 pick[TD1]', '1 chain[]', '0 chain[]',
    'resolve SHOT', 'TD1 destroyed', 'resolve TD1', '0 draws 1', 'chain end', '0 chain[]', '1 chain[]', '0 idle summon[V3] use[] set[]']);
  expect([r.hand[0], r.grave[0]]).toEqual([1, 2]);
});
test('T028: ngay sau lần gọi chỉ dùng được hiệu ứng nhanh; DRAW2 và việc úp bài phải chờ lượt tự do', () => {
  const r = run(['0 hand V4', '0 hand V3', '0 hand DRAW2'], ['0 summon V4', '0 use DRAW2']);
  // Câu hỏi "chain" chỉ mời kích hoạt, không có lựa chọn úp bài, và DRAW2 không nằm trong đó.
  expect(after(r.log, 'summoned').slice(0, 5)).toEqual(
    ['0 chain[]', '1 chain[]', '0 idle summon[] use[DRAW2] set[DRAW2]', 'CL1 0DRAW2', '1 chain[]']);
  expect(r.hand[0]).toBe(3);
});
test('T029: đối thủ dùng TD1 lúc người đang lượt xin rời Main Phase 1 thì vẫn là Main Phase 1', () => {
  const r = run(['0 hand V4', '1 set TD1'], ['0 end', '1 use TD1', '0 summon V4']);
  expect(r.log).toEqual(['main1', '0 idle summon[V4] use[] set[]', '1 chain[TD1]', 'CL1 1TD1', '0 chain[]', '1 chain[]', 'resolve TD1',
    '1 draws 1', 'chain end', '0 chain[]', '1 chain[]', '0 idle summon[V4] use[] set[]', 'summoning V4', '0 chain[]', '1 chain[]', 'summoned',
    '0 chain[]', '1 chain[]', '0 idle summon[] use[] set[]']);
  // Xin sang Battle Phase ở lượt 3 cũng vậy: không vào Battle Phase, V4 vẫn gọi được.
  const toBattle = run(['0 hand V4', '1 set TD1'], ['0 battle', '1 use TD1', '0 summon V4'], 3);
  expect([toBattle.log.includes('battleStart'), toBattle.units[0]]).toEqual([false, ['V4 1500']]);
});
test('T030: chặng kế tiếp mở ra với người đang lượt, đối thủ không được hỏi trước', () => {
  const start: Put[] = ['0 set TD1', '1 set TD1'];
  expect(run(start, ['0 battle'], 3).log.slice(2)).toEqual(['1 chain[TD1]', 'battleStart', '0 chain[TD1]', '1 chain[TD1]', '0 battle']);
  expect(run(start, ['0 end']).log.slice(2)).toEqual(['1 chain[TD1]', 'end', '0 chain[TD1]', '1 chain[TD1]']);
  // Bàn trống như bảng ghi: câu hỏi đầu tiên của chặng mới cũng là của người đang lượt.
  expect(run([], ['0 battle'], 3).log.slice(2)).toEqual(['1 chain[]', 'battleStart', '0 battle']);
});
// T031 nói về màn hình gửi cho ghế 0. ocgcore không dựng màn hình cho từng ghế: nó phát một luồng thông báo, máy chủ tự che và chia.
// Phần ocgcore quyết định thì thử được: ghế 1 được hỏi dù có lá đáp hay không, và ngoài câu hỏi đó hai ván không khác nhau chỗ nào.
test('T031 (chỉ phần ocgcore quyết định): ghế 1 được hỏi dù có ASH hay không, ghế 0 không thấy gì khác', () => {
  const see = (card: string) => run(['0 hand DRAW2', '0 hand V3', `1 hand ${card}`], ['0 use DRAW2']);
  const [ash, none] = [see('ASH'), see('V8')];
  expect([after(ash.log, 'CL1 0DRAW2')[0], after(none.log, 'CL1 0DRAW2')[0]]).toEqual(['1 chain[ASH]', '1 chain[]']);
  expect(ash.seen).toEqual(none.seen);
});
test('T032: phép nhanh kích từ tay ở bước mở đầu Battle Phase của chính mình và mở một chuỗi', () => {
  const r = run(['0 hand SHOT', '1 set TD1'], ['0 battle', '0 use SHOT'], 3);
  expect(after(r.log, 'battleStart')).toEqual(['0 chain[SHOT]', 'CL1 0SHOT', '0 pick[TD1]', '1 chain[TD1]', '0 chain[]', 'resolve SHOT',
    'TD1 destroyed', 'chain end', '0 chain[]', '1 chain[]', '0 battle']);
  expect(r.grave).toEqual([1, 1]);
});
