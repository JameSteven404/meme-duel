// Đối chiếu lõi luật Rust với ocgcore. Mã T... là tình huống cùng tên trong docs/rust/LUAT-DAC-TA.md;
// phép thử Rust ở arena/core/src/duel/tests giữ cùng một kết quả.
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
  V8: [N, 8, 3000, 2500], TOKEN: [0x4011, 1, 0, 0],
  XYZ1: [XYZ, 1, 1000, 1000, `Rule.addTwoMaterialProcedure(c,Rule.xyz,function(m,s,p) return m:IsFaceup() and m:IsLevel(1) and m:IsCanBeXyzMaterial(s,p) end,
    function(s,m) Duel.Overlay(s,m) end)`],
  TOPLINK: [LINK, 3, 2300, 0, ' ', 0x80 | 0x5],
  // "Nếu đối thủ có quái còn mình thì không: gọi đặc biệt lá này từ tay." Không mở chuỗi.
  HANDSS: [E, 4, 1500, 1000, `fx(c,2,34,nil,{prop=0x40000,range=2,cond=function(e,h) if h==nil then return true end
    local p=h:GetControler() return Duel.GetFieldGroupCount(p,4,0)==0 and Duel.GetFieldGroupCount(p,0,4)>0 end})`],
  NOSPECIAL: [COUNTER, 0, 0, 0, fx(0x10, 1105, 'Duel.NegateSummon(eg) Duel.Destroy(eg,0x40)',
    'cond=function() return Duel.GetCurrentChain()==0 end')],
  UNLINK: [SPELL, 0, 0, 0, fx(0x10, 1002, 'Duel.Destroy(Duel.GetMatchingGroup(function(m) return m:IsType(0x4000000) end,tp,4,4,nil),0x40)')],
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

test('T043: bắt buộc trước, tuỳ chọn sau, người đang lượt trước', () => {
  const r = play(['0 hand WIPE', '0 unit GYMUST', '0 unit GYIF', '1 unit GYMUST', '1 unit GYIF'],
    ['0 use WIPE', '0 use GYIF', '1 use GYIF']);
  expect(r.chains).toEqual(['0WIPE', '0GYMUST 1GYMUST 0GYIF 1GYIF']);
});
test('T046, T047: hiến tế thì "khi" lỡ, "nếu" vẫn kịp', () => {
  const when = play(['0 unit GYWHEN', '0 hand V6'], ['0 summon V6', '0 use GYWHEN']);
  expect([when.units[0], when.refused]).toEqual([1, ['0 use GYWHEN']]);
  expect(play(['0 unit GYIF', '0 hand V6'], ['0 summon V6', '0 use GYIF']).chains).toEqual(['0GYIF']);
});
test('T048: việc xảy ra ở mắt xích 2 thì "khi" lỡ, "nếu" vẫn kịp', () => {
  for (const [name, chains] of [['GYWHEN', ['0IGN 1TD1 0KILLOWN']], ['GYIF', ['0IGN 1TD1 0KILLOWN', '0GYIF']]] as const) {
    const r = play(['0 unit IGN', `0 unit ${name}`, '1 set TD1', '0 set KILLOWN'], ['0 use IGN', '1 use TD1 @ IGN', '0 use KILLOWN @ TD1', `0 use ${name}`]);
    expect(r.chains).toEqual(chains);
  }
  const alone = play(['0 unit GYWHEN', '0 set KILLOWN'], ['0 use KILLOWN', '0 use GYWHEN']);
  expect(alone.chains).toEqual(['0KILLOWN', '0GYWHEN']);
});
test('Câu hỏi 9: mắt xích 1 không làm gì thì "khi" ở mắt xích 2 có lỡ không', () => {
  const r = play(['0 unit GYWHEN', '0 hand BLANK', '0 set KILLOWN'], ['0 use BLANK', '0 use KILLOWN @ BLANK', '0 use GYWHEN']);
  expect(r.chains).toEqual(['0BLANK 0KILLOWN']);
});
test('Câu hỏi 8: phép và bẫy rời sân sau cả chuỗi', () => {
  // COUNTGY là mắt xích 1, giải sau TD1. Nếu TD1 đã xuống mộ thì được cộng 100.
  const r = play(['0 hand COUNTGY', '0 set TD1'], ['0 use COUNTGY', '0 use TD1 @ COUNTGY']);
  expect([r.chains, r.lp[0], r.grave[0]]).toEqual([['0COUNTGY 0TD1'], 8000, 2]);
});
test('T049: lá đổi chỗ trước khi kịp kích thì thôi', () => {
  const r = play(['0 unit GYIF', '0 hand OUTGY', '0 set KILLOWN'], ['0 use OUTGY', '0 use KILLOWN @ OUTGY', '0 use GYIF']);
  expect([r.chains, r.out[0], r.refused]).toEqual([['0OUTGY 0KILLOWN'], 1, ['0 use GYIF']]);
});
test('T050: ba quái vỡ cùng lúc là một việc', () => {
  const r = play(['0 hand WIPE', '1 open WATCHST', '1 unit V3', '1 unit V3', '1 unit V3'], ['0 use WIPE']);
  expect([r.chains, r.lp[1]]).toEqual([['0WIPE', '1WATCHST'], 8100]);
});
test('T039: gọi rồi rút thì "khi được gọi" lỡ', () => {
  const r = play(['0 hand SUMMDRAW', '0 hand WHEN4', '1 set TORRENT'], ['0 use SUMMDRAW', '1 use TORRENT', '0 use WHEN4']);
  expect([r.chains, r.refused.length, r.units[0]]).toEqual([['0SUMMDRAW'], 2, 1]);
});
test('T024, T025, T026: đáp lại lần triệu hồi chỉ trong chuỗi đầu tiên', () => {
  const start: Put[] = ['0 hand V4', '0 set TD1', '1 set TORRENT'];
  expect(play(start, ['0 summon V4', '1 use TORRENT']).chains).toEqual(['1TORRENT']);
  expect(play(start, ['0 summon V4', '0 use TD1', '1 use TORRENT @ TD1']).chains).toEqual(['0TD1 1TORRENT']);
  const late = play(start, ['0 summon V4', '0 use TD1', '1 use TORRENT > TD1']);
  expect([late.chains, late.refused]).toEqual([['0TD1'], ['1 use TORRENT > TD1']]);
});
test('T040, T041: tốc độ 2 không đáp được tốc độ 3', () => {
  const a = play(['0 hand DRAW2', '1 set TD1', '1 set NOPE'], ['0 use DRAW2', '1 use TD1 @ DRAW2', '1 use NOPE @ TD1']);
  expect([a.chains, a.hand]).toEqual([['0DRAW2 1TD1 1NOPE'], [2, 0]]);
  const b = play(['0 hand DRAW2', '1 set NOPE', '0 set TD1', '0 set NOPE'], ['0 use DRAW2', '1 use NOPE', '0 use TD1 @ NOPE', '0 use NOPE @ NOPE']);
  expect([b.chains, b.hand[0], b.refused]).toEqual([['0DRAW2 1NOPE 0NOPE'], 2, ['0 use TD1 @ NOPE']]);
});
test('T033, T034: vô hiệu lần triệu hồi, trừ khi nó đến từ hiệu ứng', () => {
  const a = play(['0 hand V4', '0 hand V4', '1 set SOLEMN'], ['0 summon V4', '1 use SOLEMN', '0 summon V4']);
  expect([a.units[0], a.grave[0], a.refused]).toEqual([0, 1, ['0 summon V4']]);
  const b = play(['0 hand REVIVE', '0 grave V4', '1 set SOLEMN'], ['0 use REVIVE', '1 use SOLEMN']);
  expect([b.units[0], b.refused]).toEqual([1, ['1 use SOLEMN']]);
});
test('T044, T045: lá công khai kích trước lá trên tay', () => {
  const a = play(['0 hand IF4', '0 hand HANDWATCH'], ['0 summon IF4', '0 use HANDWATCH', '0 use IF4']);
  expect([a.chains, a.units[0]]).toEqual([['0IF4 0HANDWATCH'], 2]);
  const b = play(['0 hand V4', '0 hand HANDWATCH', '1 set TORRENT'], ['0 summon V4', '0 use HANDWATCH', '1 use TORRENT']);
  expect([b.chains, b.units[0], b.grave[0]]).toEqual([['0HANDWATCH 1TORRENT'], 1, 1]);
});
// T144 không so được: ocgcore để từng lá tự lo giới hạn "một chuỗi chỉ một lá tự gọi mình từ tay" (TRG-14), còn lõi Rust chặn chung.
test('T143: lá bỏ làm chi phí không vào chuỗi mà nó trả', () => {
  const r = play(['0 hand XPAY', '0 hand GYANY'], ['0 summon XPAY', '0 use XPAY', '0 use GYANY']);
  expect(r.chains).toEqual(['0XPAY', '0GYANY']);
});
test('T070, T145: bẫy mở trước khi hiệu ứng quái giải thì hiệu ứng đó mất', () => {
  const r = play(['0 unit IGN', '1 set DRAIN'], ['0 use IGN', '1 use DRAIN @ IGN']);
  expect([r.chains, r.lp[0]]).toEqual([['0IGN 1DRAIN'], 8000]);
});
test('T012, T004: hết điểm là thua ngay; lượt đầu không có giao tranh', () => {
  expect(play(['0 hand BURN'], ['0 use BURN'], [8000, 1000]).winner).toBe(0);
  expect(play(['0 unit V4'], ['0 battle']).refused).toEqual(['0 battle']);
});
test.each([
  ['T072', '1 unit V4B', '0 unit V4', [7700, 8000], [1, 0]],
  ['T073', '1 unit V4', '0 wall W4', [8000, 7500], [0, 0]],
  ['T075', '1 unit Z4', '0 unit Z4', [8000, 8000], [0, 0]],
  ['bằng điểm', '1 unit V4', '0 unit V4', [8000, 8000], [1, 1]],
] as [string, Put, Put, number[], number[]][])('%s: tính sát thương', (_, from, to, lp, grave) => {
  const r = play([from, to], ['0 end', '1 battle', `1 attack ${from.split(' ')[2]}`]);
  expect([r.lp, r.grave]).toEqual([lp, grave]);
});
test('T081, T086: lúc tuyên bố đánh thì được, trong Damage Step thì không', () => {
  const a = play(['1 unit V4', '1 unit V4B', '0 set MIRROR'], ['0 end', '1 battle', '1 attack V4', '0 use MIRROR']);
  expect([a.units[1], a.lp[0]]).toEqual([0, 8000]);
});
test('T088, T089: quái úp bị đánh thì lật, hiệu ứng lật giết kẻ đánh', () => {
  const r = play(['1 unit V4', '0 down FLIPKILL'], ['0 end', '1 battle', '1 attack V4', '0 use FLIPKILL']);
  expect([r.chains, r.units, r.lp]).toEqual([['0FLIPKILL'], [0, 0], [8000, 8000]]);
});
test('T092: quái úp bị phá thì không lật', () => {
  expect(play(['0 hand WIPE', '1 down FLIPKILL'], ['0 use WIPE', '1 use FLIPKILL']).chains).toEqual(['0WIPE']);
});
test('T101: làm nguyên liệu Xyz không phải là xuống mộ', () => {
  const r = play(['0 unit GYIF', '0 unit GYIF', '0 extra XYZ4'], ['0 special XYZ4', '0 use GYIF']);
  expect([r.units[0], r.grave[0], r.refused]).toEqual([1, 0, ['0 use GYIF']]);
});
test('T108, T109, T110: quái Link vào EMZ hoặc ô được chỉ, quái Xyz vào ô nào cũng được', () => {
  const at = (puts: Put[], boss: string) => play(puts, [`0 special ${boss}`]).zones[0];
  expect(at(['0 unit V4', '0 unit V4', '0 extra LINK2'], 'LINK2')).toEqual([5, 6]);
  const more: Put[] = ['0 unit LINK2 5', '0 unit V4 1', '0 unit V4 3'];
  const picks: Want[] = ['0 special LINK2', '0 pick V4', '0 pick V4'];
  expect(play([...more, '0 extra LINK2'], picks).zones[0]).toEqual([0, 2]);
  expect(at([...more, '0 extra XYZ4'], 'XYZ4')).toEqual([0, 1, 2, 3, 4]);
});
// T099, T103 đến T106, T113 không so: ocgcore để script của từng lá tự lo nguyên liệu Dung hợp, Nghi thức, Synchro và Link.
test('T097: cấp 5, 6 cần một lá hiến tế, cấp 7 trở lên cần hai', () => {
  const start: Put[] = ['0 hand V6', '0 hand V8', '0 unit V4'];
  expect(play(start, ['0 summon V6']).refused).toEqual([]);
  expect(play(start, ['0 summon V8']).refused).toEqual(['0 summon V8']);
  expect(play([...start, '0 unit V4'], ['0 summon V8']).units[0]).toBe(1);
});
test('T098: đủ năm quái vẫn hiến tế gọi được, vì lá hiến tế nhường ô', () => {
  const r = play([...Array<Put>(5).fill('0 unit V4'), '0 hand V6'], ['0 summon V6']);
  expect([r.refused, r.units[0], r.grave[0]]).toEqual([[], 5, 1]);
});
test('T100: Xyz không cần quái Link; nó vỡ thì nguyên liệu xuống mộ cùng', () => {
  const r = play(['0 unit V4', '0 unit V4', '0 extra XYZ4', '1 set KILLOWN', '0 hand WIPE'], ['0 special XYZ4', '0 use WIPE']);
  expect([r.zones[0], r.units[0], r.grave[0]]).toEqual([[0, 1, 2, 3, 4, 5, 6], 0, 4]);
});
test('T102: token không làm nguyên liệu Xyz được, làm nguyên liệu Link thì được', () => {
  const start: Put[] = ['0 unit TOKEN', '0 unit TOKEN'];
  expect(play([...start, '0 extra XYZ1'], ['0 special XYZ1']).refused).toEqual(['0 special XYZ1']);
  expect(play([...start, '0 extra LINK2'], ['0 special LINK2']).refused).toEqual([]);
});
test('T107: tự gọi từ tay không mở chuỗi, vẫn bị vô hiệu được, vẫn còn lượt gọi thường', () => {
  const start: Put[] = ['1 unit V4', '0 hand HANDSS', '0 hand V4', '0 hand BLANK', '1 set NOSPECIAL'];
  const free = play(start, ['0 special HANDSS', '0 use BLANK', '0 summon V4 > BLANK']);
  expect([free.chains, free.units[0], free.refused]).toEqual([['0BLANK'], 2, []]);
  const stopped = play(start, ['0 special HANDSS', '1 use NOSPECIAL', '0 summon V4 > NOSPECIAL']);
  expect([stopped.chains, stopped.units[0], stopped.refused]).toEqual([['1NOSPECIAL'], 1, []]);
});
test('T111: mũi tên của quái Link đối thủ mở ô cho mình', () => {
  const r = play(['1 unit TOPLINK 6', '0 unit XYZ4 6', '0 unit V4 0', '0 unit V4 2', '0 extra LINK2'],
    ['0 special LINK2', '0 pick V4', '0 pick V4']);
  expect(r.zones[0]).toEqual([1]);
});
test('T112: quái Link rời sân thì quái ở ô được chỉ vẫn ở lại', () => {
  const r = play(['0 unit LINK2 5', '0 unit XYZ4 0', '0 hand UNLINK'], ['0 use UNLINK']);
  expect([r.units[0], r.grave[0]]).toEqual([1, 2]);
});
