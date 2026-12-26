// --- helpers copied from rules.test.ts ---
import { beforeAll, expect, test } from 'vitest';
import type { CardData, OcgCore, Placement, Scripts } from './core.ts';
import { basicAnswer, deckPlacements } from './demo.ts';
import { loadNodeCore, loadScripts } from './node-runtime.mjs';
import { command, integers, location, position, Reader, selectCards } from './wire.ts';
import type { Player } from './wire.ts';

const N = 0x11, E = 0x21, SPELL = 0x2, TRAP = 0x4, COUNTER = 0x100004, LASTING = 0x20004;
const XYZ = 0x800021, LINK = 0x4000021;
const lua = {
  wipe: 'Duel.Destroy(Duel.GetMatchingGroup(any,0,4,4,nil),0x40)',
  gain: (n: number) => `Duel.Recover(tp,${n},0x40)`,
};
/** Một hiệu ứng: kiểu, mã sự kiện, phần thêm, việc làm. */
const fx = (type: number, code: number, op: string, more = '') =>
  `fx(c,${type},${code},function(e,tp,eg,ep,ev,re,r,rp) ${op} end,{${more}})`;
const left = 'cond=function(e) return e:GetHandler():IsPreviousLocation(0xc) end';
const pool: Record<string, [type: number, level: number, atk: number, def: number, script?: string, arrows?: number]> = {
  V3: [N, 3, 1000, 1000], V4: [N, 4, 1500, 1200], V4B: [N, 4, 1800, 1000], W4: [N, 4, 1000, 2000],
  V6: [N, 6, 2200, 1000], Z4: [N, 4, 0, 0],
  WIPE: [SPELL, 0, 0, 0, fx(0x10, 1002, lua.wipe)],
  DRAW2: [SPELL, 0, 0, 0, fx(0x10, 1002, 'Duel.Draw(tp,2,0x40)')],
  BURN: [SPELL, 0, 0, 0, fx(0x10, 1002, 'Duel.Damage(1-tp,1000,0x40)')],
  BLANK: [SPELL, 0, 0, 0, fx(0x10, 1002, '')],
  COUNTGY: [SPELL, 0, 0, 0, fx(0x10, 1002, 'Duel.Recover(tp,100*Duel.GetFieldGroupCount(tp,0x10,0x10),0x40)')],
  OUTGY: [SPELL, 0, 0, 0, fx(0x10, 1002, 'Duel.Remove(Duel.GetMatchingGroup(any,0,0x10,0x10,nil),5,0x40)')],
  REVIVE: [SPELL, 0, 0, 0, fx(0x10, 1002, 'Duel.SpecialSummon(Duel.GetMatchingGroup(mon,tp,0x10,0,nil):GetFirst(),0,tp,tp,false,false,1)')],
  SUMMDRAW: [SPELL, 0, 0, 0, fx(0x10, 1002,
    'Duel.SpecialSummon(Duel.GetMatchingGroup(mon,tp,2,0,nil):GetFirst(),0,tp,tp,false,false,1) Duel.BreakEffect() Duel.Draw(tp,1,0x40)')],
  TD1: [TRAP, 0, 0, 0, fx(0x10, 1002, 'Duel.Draw(tp,1,0x40)')],
  KILLOWN: [TRAP, 0, 0, 0, fx(0x10, 1002, 'Duel.Destroy(Duel.GetMatchingGroup(any,tp,4,0,nil),0x40)')],
  TORRENT: [TRAP, 0, 0, 0, fx(0x10, 1100, lua.wipe) + fx(0x10, 1102, lua.wipe)],
  MIRROR: [TRAP, 0, 0, 0, fx(0x10, 1130, 'Duel.Destroy(Duel.GetMatchingGroup(any,tp,0,4,nil),0x40)')],
  NOPE: [COUNTER, 0, 0, 0, fx(0x10, 1027, 'if Duel.NegateActivation(ev) then Duel.Destroy(eg,0x40) end',
    'cond=function(e,tp,eg,ep,ev) return Duel.IsChainNegatable(ev) end')],
  SOLEMN: [COUNTER, 0, 0, 0, fx(0x10, 1103, 'Duel.NegateSummon(eg) Duel.Destroy(eg,0x40)',
    'cond=function() return Duel.GetCurrentChain()==0 end')],
  DRAIN: [LASTING, 0, 0, 0, fx(0x10, 1002, '') + 'fx(c,2,2,nil,{range=8,all=true})'],
  IGN: [E, 4, 1500, 1000, fx(0x40, 0, lua.gain(300), 'range=4')],
  IF4: [E, 4, 1500, 1000, fx(0x81, 1100, lua.gain(10), 'prop=0x10000')],
  WHEN4: [E, 4, 1500, 1000, fx(0x81, 1102, lua.gain(10))],
  HANDWATCH: [E, 4, 1000, 1000, fx(0x82, 1100, 'Duel.SpecialSummon(e:GetHandler(),0,tp,tp,false,false,1)', 'range=2,prop=0x10000')],
  GYMUST: [E, 4, 1000, 1000, fx(0x201, 1014, lua.gain(1), left)],
  GYIF: [E, 4, 1000, 1000, fx(0x81, 1014, lua.gain(10), left + ',prop=0x10000')],
  GYWHEN: [E, 4, 1000, 1000, fx(0x81, 1014, lua.gain(100), left)],
  SEEDIE: [E, 4, 1000, 9000, fx(0x202, 1029, lua.gain(100), 'range=4')],
  WATCHST: [0x20002, 0, 0, 0, fx(0x10, 1002, '') + fx(0x202, 1029, lua.gain(100), 'range=8')],
  FLIPKILL: [0x200021, 4, 300, 600, fx(0x21, 1001, 'Duel.Destroy(Duel.GetMatchingGroup(any,tp,0,4,nil),0x40)')],
  XPAY: [E, 4, 1000, 1000, fx(0x81, 1100, lua.gain(500), `prop=0x10000,cost=function(e,tp,eg,ep,ev,re,r,rp,chk)
    if chk==0 then return Duel.GetFieldGroupCount(tp,2,0)>0 end
    Duel.SendtoGrave(Duel.GetMatchingGroup(any,tp,2,0,nil),0x4080) end`)],
  GYANY: [E, 4, 1000, 1000, fx(0x81, 1014, lua.gain(10), 'prop=0x10000')],
  XYZ4: [XYZ, 4, 2000, 2000, `Rule.addTwoMaterialProcedure(c,Rule.xyz,function(m,s,p) return m:IsFaceup() and m:IsLevel(4) and m:IsCanBeXyzMaterial(s,p) end,
    function(s,m) Duel.Overlay(s,m) end)`],
  LINK2: [LINK, 2, 1700, 0, `Rule.addTwoMaterialProcedure(c,Rule.link,function(m,s,p) return m:IsFaceup() and m:IsCanBeLinkMaterial(s,p) end,
    function(_,m) Duel.SendtoGrave(m,Rule.material|Rule.linkMaterial) end)`, 0x5],
};
const helper = `
function any() return true end
function mon(c) return c:IsType(1) end
function fx(c,type,code,op,t)
  local e=Effect.CreateEffect(c) e:SetType(type) if code>0 then e:SetCode(code) end
  if t.prop then e:SetProperty(t.prop) end if t.range then e:SetRange(t.range) end
  if t.cond then e:SetCondition(t.cond) end if t.cost then e:SetCost(t.cost) end
  if t.all then e:SetTargetRange(4,4) end if op then e:SetOperation(op) end
  c:RegisterEffect(e)
end`;
const names = Object.keys(pool);
const code = (name: string) => 99020001 + names.indexOf(name);
const nameOf = (c: number) => names[c - 99020001];
const cards: CardData[] = names.map(name => {
  const [type, level, atk, def, , markers] = pool[name];
  return { code: code(name), type, level, atk, def: type === LINK ? 0 : def, markers };
});
const scripts: Scripts = Object.fromEntries(names.filter(n => pool[n][4]).map(n =>
  [`c${code(n)}.lua`, `local s=self_table function s.initial_effect(c) ${pool[n][4]} end`]));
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

function play(puts: Put[], wants: Want[], lp: [number, number] = [8000, 8000]) {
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
  const duel = core.duel({ seed: 5, cards, placements, lp, opening: 0, preload: { ...rules, 'helper.lua': helper }, scripts });
  const todo = [...wants];
  const chains: string[] = [];
  const solved: string[] = [];
  const zones: number[][] = [];
  let links: string[] = [];
  let winner: number | undefined;
  let main = false;
  /** Việc đầu tiên trong danh sách mà ghế này làm được ngay. */
  const wish = (p: Player, verb: string, codes: readonly number[]) => {
    for (const [i, want] of todo.entries()) {
      const [seat, v, name, when, other] = want.split(' ');
      if (Number(seat) !== p || v !== verb) continue;
      if (when === '>' && !solved.includes(other) || when === '@' && links.at(-1)?.slice(1) !== other) continue;
      const at = name ? codes.indexOf(code(name)) : 0;
      if (at < 0) continue;
      todo.splice(i, 1);
      return at;
    }
    return -1;
  };
  try {
    for (let i = 0; i < 400; i++) {
      const step = duel.step();
      for (const { kind, data } of step.events) {
        const read = new Reader(data);
        if (kind === 41) main ||= read.u16() === 4;
        if (kind === 5) winner = read.u8();
        if (kind === 70) { const n = nameOf(read.u32()); links.push(read.u8() + n); }
        if (kind === 73) solved.push(links[read.u8() - 1].slice(1));
        if (kind === 74) { chains.push(links.join(' ')); links = []; }
      }
      if (step.status === 'ended') break;
      const ask = step.prompt;
      if (!ask) continue;
      const p = ask.player;
      const codes = (list: readonly { code: number }[]) => list.map(c => c.code);
      if (ask.kind === 'idle') {
        let go: [number, number] | undefined;
        for (const [verb, n, list] of [['summon', 0, ask.summon], ['special', 1, ask.special], ['use', 5, ask.activate]] as const) {
          const at = go || !list.length ? -1 : wish(p, verb, codes(list));
          if (at >= 0) go = [n, at];
        }
        if (go) duel.respond(command(go[0], go[1]));
        else if (ask.battle && wish(p, 'battle', []) === 0) duel.respond(command(6));
        else if (wish(p, 'end', []) === 0) duel.respond(command(7));
        else break;
      } else if (ask.kind === 'battle') {
        const at = ask.attack.length ? wish(p, 'attack', codes(ask.attack)) : -1;
        if (at < 0) break;
        duel.respond(command(1, at));
      } else if (ask.kind === 'chain') {
        if (!main) { duel.respond(integers(ask.forced ? 0 : -1)); continue; } // Chưa tới chặng chính thì chưa làm gì.
        const at = ask.activate.length ? wish(p, 'use', codes(ask.activate)) : -1;
        duel.respond(integers(at < 0 && ask.forced ? 0 : at));
      } else if (ask.kind === 'yesNo') {
        duel.respond(integers(ask.code === undefined || wish(p, 'use', [ask.code]) === 0 ? 1 : 0));
      } else if (ask.kind === 'card') {
        const at = wish(p, 'pick', codes(ask.cards));
        duel.respond(at < 0 ? basicAnswer(ask) : selectCards(at));
      } else {
        if (ask.kind === 'place') zones.push(ask.places.filter(z => z.player === p && z.location === location.monster).map(z => z.slot));
        duel.respond(basicAnswer(ask));
      }
    }
    const field = duel.field();
    return {
      chains, zones, winner, refused: todo,
      lp: field.map(s => s.lp), hand: field.map(s => s.hand), grave: field.map(s => s.grave),
      units: field.map(s => s.monsters.filter(Boolean).length), out: field.map(s => s.banished),
    };
  } finally { duel.close(); }
}
// --- end of copied helpers ---

// Nhóm "Triggers": T043-T050 đã có trong rules.test.ts, tệp này thêm T051 và T052.
// Lá riêng viết theo API của lõi (libeffect.cpp, libduel.cpp ở commit đã ghim), không chép script lá thật.
const DRAW = 0x10000, TOHAND = 0x8, SEARCH = 0x20000, DECK = 1;
/** Phép thường khai báo điều nó chắc chắn làm lúc giải, như lá thật: SetCategory và Duel.SetOperationInfo. */
const spell = (category: number, ready: string, info: string, op: string) => `
  local e=Effect.CreateEffect(c) e:SetType(0x10) e:SetCode(1002) e:SetCategory(${category})
  e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return ${ready} end ${info} end)
  e:SetOperation(function(e,tp) ${op} end)
  c:RegisterEffect(e)`;
const mine: typeof pool = {
  // DRAW2 của pool không khai báo gì nên ASH không thấy nó là "hiệu ứng rút bài"; đây là DRAW2 viết đủ.
  DRAWTWO: [SPELL, 0, 0, 0, spell(DRAW, 'Duel.IsPlayerCanDraw(tp,2)', `Duel.SetOperationInfo(0,${DRAW},nil,0,tp,2)`, 'Duel.Draw(tp,2,0x40)')],
  SEARCHDRAW: [SPELL, 0, 0, 0, 'local function l4(c) return c:IsLevel(4) and c:IsAbleToHand() end' + spell(TOHAND | SEARCH | DRAW,
    `Duel.IsExistingMatchingCard(l4,tp,${DECK},0,1,nil) and Duel.IsPlayerCanDraw(tp,1)`,
    `Duel.SetOperationInfo(0,${TOHAND},nil,1,tp,${DECK}) Duel.SetOperationInfo(0,${DRAW},nil,0,tp,1)`,
    `local g=Duel.SelectMatchingCard(tp,l4,tp,${DECK},0,1,1,nil)
    if #g>0 and Duel.SendtoHand(g,nil,0x40)>0 then Duel.ConfirmCards(1-tp,g) Duel.BreakEffect() Duel.Draw(tp,1,0x40) end`)],
  // Nhanh, từ tay (0x100, range 2), đáp một lần kích hoạt (1027). Chỉ nhận hiệu ứng chắc chắn rút hoặc thêm từ bộ bài (NEG-12).
  // SetCountLimit(1, mã lá) là "chỉ dùng hiệu ứng này của ASH 1 lần mỗi lượt"; 0x4080 là bỏ bài làm chi phí.
  ASH: [E, 3, 0, 1800, `local e=Effect.CreateEffect(c) e:SetType(0x100) e:SetCode(1027) e:SetRange(2)
    e:SetCountLimit(1,c:GetOriginalCode())
    e:SetCondition(function(e,tp,eg,ep,ev)
      local add,_,_,_,from=Duel.GetOperationInfo(ev,${TOHAND})
      return Duel.IsChainDisablable(ev) and (Duel.GetOperationInfo(ev,${DRAW}) or add and from&${DECK}~=0) end)
    e:SetCost(function(e,tp,eg,ep,ev,re,r,rp,chk)
      if chk==0 then return e:GetHandler():IsDiscardable() end
      Duel.SendtoGrave(e:GetHandler(),0x4080) end)
    e:SetOperation(function(e,tp,eg,ep,ev) Duel.NegateEffect(ev) end)
    c:RegisterEffect(e)`],
};
// play() đọc ba bảng names, cards, scripts: thêm lá riêng vào đó.
for (const [name, [type, level, atk, def, script]] of Object.entries(mine)) {
  names.push(name);
  cards.push({ code: code(name), type, level, atk, def });
  Object.assign(scripts, { [`c${code(name)}.lua`]: `local s=self_table function s.initial_effect(c) ${script} end` });
}
// play() chỉ đặt bài lên tay, sân, mộ; SEARCHDRAW cần một quái cấp 4 trong bộ bài.
Object.assign(spots, { deck: [location.deck, position.set] });
const l4InDeck = '0 deck V4' as string as Put;

test('T051: ASH vô hiệu cả hiệu ứng, không tìm và không rút', () => {
  const start: Put[] = ['0 hand SEARCHDRAW', l4InDeck, '1 hand ASH'];
  // Không ai chặn thì SEARCHDRAW thêm V4 rồi rút 1: phép thử cho chính lá mẫu.
  expect(play(start, ['0 use SEARCHDRAW']).hand).toEqual([2, 1]);
  const r = play(start, ['0 use SEARCHDRAW', '1 use ASH']);
  expect([r.chains, r.hand, r.grave]).toEqual([['0SEARCHDRAW 1ASH'], [0, 0], [1, 1]]);
});
test('T052: đã dùng ASH thì lá ASH thứ hai không dùng được trong lượt đó', () => {
  const start: Put[] = ['0 hand DRAWTWO', '0 hand DRAWTWO', '1 hand ASH', '1 hand ASH'];
  // Chưa dùng lần nào thì ASH đáp được lá DRAWTWO thứ hai: bên dưới nó bị chặn chỉ vì giới hạn mỗi lượt.
  const late = play(start, ['0 use DRAWTWO', '0 use DRAWTWO', '1 use ASH > DRAWTWO']);
  expect([late.chains, late.hand]).toEqual([['0DRAWTWO', '0DRAWTWO 1ASH'], [2, 1]]);
  const r = play(start, ['0 use DRAWTWO', '1 use ASH', '0 use DRAWTWO', '1 use ASH']);
  expect([r.chains, r.hand, r.grave, r.refused]).toEqual([['0DRAWTWO 1ASH', '0DRAWTWO'], [2, 1], [2, 1], ['1 use ASH']]);
});
