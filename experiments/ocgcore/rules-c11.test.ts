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
// --- end of copied helpers ---
// Nhóm c11 đối chiếu T131-T140 (tính ATK; thông tin và tính lặp lại được) của docs/rust/LUAT-DAC-TA.md với ocgcore.
// Lá mẫu của nhóm. Lua viết từ API của lõi (effect_constants.h, libduel.cpp), theo lối các lá thật cùng lời văn:
// cộng trừ tới hết lượt = SINGLE + UPDATE_ATTACK (100); trang bị "công bằng 2 lần công gốc" = EQUIP + SET_ATTACK (101);
// "thành 2 lần công gốc" hay "giảm nửa" do hiệu ứng đã kích hoạt = SINGLE + SET_ATTACK_FINAL (102), tính số lúc giải;
// giảm nửa liên tục = FIELD + SET_ATTACK_FINAL với hàm đọc công hiện tại. Phép chia 2 để nguyên: lõi tự làm tròn.
const QUICK = 0x10002, GEAR = 0x40002;
const lib = `
-- Bùa nhắm 1 quái ngửa trên sân; lúc giải mà mục tiêu còn ngửa ở đó thì mới làm. more: cờ thêm, 0x4000 là dùng được trong Damage Step.
function aim(c,apply,more)
  local e=Effect.CreateEffect(c) e:SetType(0x10) e:SetCode(1002) e:SetProperty(0x10|more)
  if (more&0x4000)~=0 then e:SetCondition(function() return Duel.GetCurrentPhase()~=0x20 or not Duel.IsDamageCalculated() end) end
  e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
    if chkc then return chkc:IsLocation(4) and chkc:IsFaceup() end
    if chk==0 then return Duel.IsExistingTarget(Card.IsFaceup,tp,4,4,1,nil) end
    Duel.SelectTarget(tp,Card.IsFaceup,tp,4,4,1,1,nil)
  end)
  e:SetOperation(function(e,tp)
    local tc=Duel.GetFirstTarget()
    if tc and tc:IsRelateToEffect(e) and tc:IsFaceup() then apply(e,tc,tp) end
  end)
  c:RegisterEffect(e)
end
-- Thay đổi mà hiệu ứng đã kích hoạt để lại trên quái tới hết lượt (RESETS_STANDARD_PHASE_END).
function lasting(e,tc,code,value)
  local g=Effect.CreateEffect(e:GetHandler()) g:SetType(1) g:SetCode(code) g:SetValue(value)
  g:SetReset(0x1000|0x1fe0000|0x40000000|0x200) tc:RegisterEffect(g)
end
-- Bùa trang bị: gắn vào mục tiêu (0x8000000: giữ mục tiêu), chỉ gắn được vào quái (76), rồi áp code lên quái đang mang.
function gear(c,code,value)
  aim(c,function(e,tc,tp) if e:GetHandler():IsRelateToEffect(e) then Duel.Equip(tp,e:GetHandler(),tc) end end,0x8000000)
  local l=Effect.CreateEffect(c) l:SetType(1) l:SetCode(76) l:SetProperty(0x400) l:SetValue(1) c:RegisterEffect(l)
  local g=Effect.CreateEffect(c) g:SetType(4) g:SetCode(code) g:SetValue(value) c:RegisterEffect(g)
end
-- Hiệu ứng liên tục của một lá đang ngửa ở range lên quái phe mình (s) và phe kia (o).
function aura(c,code,range,s,o,value)
  local g=Effect.CreateEffect(c) g:SetType(2) g:SetCode(code) g:SetRange(range) g:SetTargetRange(s,o) g:SetValue(value) c:RegisterEffect(g)
end
function l4(c) return c:IsType(1) and c:IsLevel(4) and c:IsAbleToHand() end
-- Thêm 1 quái cấp 4 từ bộ bài lên tay và đưa cho đối thủ xem, rồi xáo bộ bài và rút 1: thứ tự của mọi lá "tìm rồi rút".
function search(c)
  local e=Effect.CreateEffect(c) e:SetType(0x10) e:SetCode(1002)
  e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk)
    if chk==0 then return Duel.IsExistingMatchingCard(l4,tp,1,0,1,nil) and Duel.IsPlayerCanDraw(tp,1) end
  end)
  e:SetOperation(function(e,tp)
    local g=Duel.SelectMatchingCard(tp,l4,tp,1,0,1,1,nil)
    if #g==0 or Duel.SendtoHand(g,nil,0x40)==0 then return end
    Duel.ConfirmCards(1-tp,g) Duel.BreakEffect() Duel.ShuffleDeck(tp) Duel.Draw(tp,1,0x40)
  end)
  c:RegisterEffect(e)
end`;
const own: typeof pool = {
  M2000: [N, 4, 2000, 0], M725: [N, 4, 725, 0],
  UP: [QUICK, 0, 0, 0, 'aim(c,function(e,tc) lasting(e,tc,100,1000) end,0x4000)'],
  DOWN: [QUICK, 0, 0, 0, 'aim(c,function(e,tc) lasting(e,tc,100,-800) end,0x4000)'],
  XTWICE: [QUICK, 0, 0, 0, 'aim(c,function(e,tc) lasting(e,tc,102,tc:GetBaseAttack()*2) end,0)'],
  XHALVE: [QUICK, 0, 0, 0, 'aim(c,function(e,tc) lasting(e,tc,102,tc:GetAttack()/2) end,0)'],
  EQ: [GEAR, 0, 0, 0, 'gear(c,100,700)'],
  DOUBLE: [GEAR, 0, 0, 0, 'gear(c,101,function(e,c) return c:GetBaseAttack()*2 end)'],
  FIELD: [0x80002, 0, 0, 0, fx(0x10, 1002, '') + 'aura(c,100,0x100,4,4,300)'],
  HALF: [0x20002, 0, 0, 0, fx(0x10, 1002, '') + 'aura(c,102,8,0,4,function(e,c) return c:GetAttack()/2 end)'],
  SEARCHDRAW: [SPELL, 0, 0, 0, 'search(c)'],
  // Không có trong bảng 21.1, chỉ để T140 có kết quả ngẫu nhiên: gieo 1 xúc xắc, hồi 100 lần số gieo được.
  DICE: [QUICK, 0, 0, 0, fx(0x10, 1002, 'Duel.Recover(tp,100*Duel.TossDice(tp,1),0x40)')],
};
const ownNames = Object.keys(own);
const id = (name: string) => name in own ? 99031001 + ownNames.indexOf(name) : code(name);
const label = (c: number) => ownNames[c - 99031001] ?? nameOf(c);
const allCards: CardData[] = [...cards, ...ownNames.map(n => ({ code: id(n), type: own[n][0], level: own[n][1], atk: own[n][2], def: own[n][3] }))];
const allScripts: Scripts = { ...scripts, ...Object.fromEntries(ownNames.filter(n => own[n][4]).map(n =>
  [`c${id(n)}.lua`, `local s=self_table function s.initial_effect(c) ${own[n][4]} end`])) };
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');

/**
 * Một ván làm đúng thứ tự trong wants: "0 use X" kích từ lúc rảnh, "1 chain X" đáp vào chuỗi đang mở, "0 summon X", "0 end",
 * "0 see" đọc công mọi quái lúc ghế đó rảnh (hoặc lúc phải bỏ bài thừa cuối lượt). Câu hỏi khác thì trả lời mặc định, chuỗi thì bỏ qua.
 * Có answers thì phát lại đúng dãy trả lời đó và dừng khi hết. tops: các lá trên cùng bộ bài, còn lại là V3.
 */
function sit(puts: Put[], wants: string[], more: { seed?: number; tops?: string[][]; answers?: Uint8Array[] } = {}) {
  const { seed = 5, tops = [[], []], answers } = more;
  const used: Record<string, number> = {};
  const placements: Placement[] = [0, 1].flatMap(p =>
    deckPlacements(p as Player, [...tops[p], ...Array(20 - tops[p].length).fill('V3')].map(id)));
  for (const put of puts) {
    const [p, spot, name, at] = put.split(' ');
    const [loc, pos] = spots[spot as Spot];
    const slot = at ? Number(at) : used[p + loc] ?? 0;
    used[p + loc] = slot + 1;
    placements.push({ code: id(name), player: Number(p) as Player, location: loc, slot, position: pos });
  }
  const duel = core.duel({
    seed, cards: allCards, placements, opening: 0, preload: { ...rules, 'helper.lua': helper, 'c11.lua': lib }, scripts: allScripts,
  });
  const todo = [...wants], seen: number[][] = [], tape: string[] = [], given: Uint8Array[] = [];
  const events: { kind: number; data: Uint8Array }[] = [];
  let phase = 0, open = false, inside = 0, cut = 0, last = 'null';
  // shortcut: đọc 30 ô mỗi chỗ, đủ cho bộ bài 20 lá ở đây; ván có chỗ nào hơn 30 lá thì nâng số này.
  const zone = (p: number, loc: number) => Array.from({ length: 30 }, (_, slot) => duel.card(p as Player, loc, slot)).filter(c => c !== null);
  /** Mọi thứ lõi cho hỏi: điểm, ô, số lá, và từng lá ở từng chỗ, kể cả thứ tự bộ bài. */
  const state = () => JSON.stringify([duel.field(), [0, 1].map(p => [1, 2, 4, 8, 16, 32, 64].map(loc => zone(p, loc)))]);
  try {
    for (let i = 0; i < 600; i++) {
      const step = duel.step();
      for (const event of step.events) {
        events.push(event);
        tape.push(event.kind + ':' + hex(event.data));
        if (event.kind === 41) phase = new Reader(event.data).u16();
        if (event.kind === 70) open = true;
        if (event.kind === 74) open = false;
      }
      if (step.status === 'ended') break;
      const ask = step.prompt;
      if (!ask) continue;
      tape.push(last = state());
      if (open && !inside++) cut = given.length; // Câu hỏi đầu tiên nằm giữa một chuỗi đang mở.
      const p = ask.player;
      let reply: Uint8Array | undefined;
      if (answers) reply = answers[given.length];
      else {
        if (ask.kind === 'idle' || ask.kind === 'card' && phase === 0x200) {
          while (todo[0] === `${p} see`) { seen.push([0, 1].flatMap(q => zone(q, location.monster).map(c => c.attack))); todo.shift(); }
        }
        const [seat, verb, name] = (todo[0] ?? '').split(' ');
        const at = (list: readonly { code: number }[], v: string) =>
          todo.length && Number(seat) === p && verb === v ? list.findIndex(c => c.code === id(name)) : -1;
        if (ask.kind === 'idle') {
          const use = at(ask.activate, 'use'), summon = at(ask.summon, 'summon');
          if (use >= 0) reply = command(5, use);
          else if (summon >= 0) reply = command(0, summon);
          else if (todo[0] === `${p} end`) reply = command(7);
          if (reply) todo.shift(); // Không thì dừng: hết việc, hoặc việc đầu danh sách không làm được ở đây.
        } else if (ask.kind === 'chain') {
          const link = at(ask.activate, 'chain');
          if (link >= 0) todo.shift();
          reply = integers(link < 0 && ask.forced ? 0 : link);
        } else reply = basicAnswer(ask);
      }
      if (!reply) break;
      given.push(reply);
      tape.push('>' + hex(reply));
      duel.respond(reply);
    }
    return { seen, tape, given, inside, cut, events, refused: todo, last: JSON.parse(last) };
  } finally { duel.close(); }
}

test('T131: trang bị, phép sân và bùa cộng dồn; hết lượt thì bùa hết', () => {
  const r = sit(['0 unit V4', '0 hand EQ', '0 hand FIELD', '0 hand UP'], ['0 use EQ', '0 use FIELD', '0 use UP', '0 see', '0 end', '1 see']);
  expect([r.seen, r.refused]).toEqual([[[3500], [2500]], []]);
});
test('TURN-15 (luật T131 dẫn): bùa "tới hết lượt" còn hiệu lực lúc bỏ bài thừa, tới khi End Phase đóng mới hết', () => {
  const r = sit(['0 unit V4', '0 hand UP', ...Array<Put>(7).fill('0 hand V3')], ['0 use UP', '0 end', '0 see', '1 see']);
  expect([r.seen, r.last[0][0].hand, r.refused]).toEqual([[[2500], [1500]], 6, []]);
});
test('T132: công không hiện dưới 0 nhưng phần âm vẫn được nhớ', () => {
  const r = sit(['0 unit V4', '0 hand DOWN', '0 hand DOWN', '0 hand UP'], ['0 use DOWN', '0 use DOWN', '0 see', '0 use UP', '0 see']);
  expect([r.seen, r.refused]).toEqual([[[0], [900]], []]);
});
test('T133: trang bị "công bằng 2 lần công gốc" tính trước, phần trừ sau đó vẫn trừ', () => {
  const r = sit(['0 unit M2000', '0 hand DOUBLE', '0 hand DOWN'], ['0 use DOUBLE', '0 use DOWN', '0 see']);
  expect([r.seen, r.refused]).toEqual([[[3200]], []]);
});
test('T134: đang bị trừ mà kích "thành 2 lần công gốc" thì phần trừ mất', () => {
  const r = sit(['0 unit M2000', '0 hand DOWN', '0 hand XTWICE'], ['0 use DOWN', '0 use XTWICE', '0 see']);
  expect([r.seen, r.refused]).toEqual([[[4000]], []]);
});
test('T135: giảm nửa liên tục tính sau cùng, lá nào ra sân trước cũng vậy', () => {
  const first = sit(['0 unit M2000', '0 hand EQ', '1 open HALF'], ['0 use EQ', '0 see']);
  const later = sit(['0 unit M2000', '0 hand EQ', '1 hand HALF'], ['0 use EQ', '0 end', '1 use HALF', '1 see']);
  expect([first.seen, later.seen, first.refused, later.refused]).toEqual([[[1350]], [[1350]], [], []]);
});
test('T136: 725 giảm nửa là 363, do hiệu ứng liên tục hay hiệu ứng đã kích hoạt cũng vậy', () => {
  const held = sit(['0 unit M725', '1 open HALF'], ['0 see']);
  const once = sit(['0 unit M725', '0 hand XHALVE'], ['0 use XHALVE', '0 see']);
  expect([held.seen, once.seen, once.refused]).toEqual([[[363]], [[363]], []]);
});
test('T137: "giảm nửa" đã giải thì chốt con số, cộng trừ sau đó chồng lên', () => {
  const r = sit(['0 unit V4', '0 hand UP', '0 hand XHALVE', '0 hand DOWN'],
    ['0 use UP', '0 see', '0 use XHALVE', '0 see', '0 use DOWN', '0 see']);
  expect([r.seen, r.refused]).toEqual([[[2500], [1250], [450]], []]);
});

// T138, T139 không so được: ocgcore không có "góc nhìn của một ghế". Lõi phát một dòng sự kiện và trả lời mọi câu hỏi kèm đủ mã lá;
// che gì với ghế nào là việc của máy chủ phòng. Hai phép thử dưới chỉ ghi lại lõi đưa ra những gì, đạt không có nghĩa là khớp bản đặc tả.
test('ocgcore không che bài của ghế kia (vì sao không so được T138)', () => {
  const r = sit(['0 hand V3', '0 hand V4', '0 hand UP', '0 hand TD1', '0 set TORRENT', '0 set NOPE', '0 down FLIPKILL'], []);
  const [[side], [[deck, hand, units, backs]]] = r.last;
  // OCG_DuelQueryField chỉ có số lá và thế của từng ô.
  expect([side.hand, side.deck, side.spells.filter(Boolean).length, side.monsters.filter(Boolean).length]).toEqual([4, 20, 2, 1]);
  // OCG_DuelQuery không hỏi "ai đang xem": lá trên tay, lá úp và cả thứ tự bộ bài đều trả kèm mã, chỉ đánh dấu là úp (thế 8 hoặc 10).
  const hidden = [...hand, ...units, ...backs].map((c: { code: number; position: number }) => label(c.code) + (c.position & 5 ? ' ngửa' : ''));
  expect([hidden.sort(), deck.length]).toEqual([['FLIPKILL', 'NOPE', 'TD1', 'TORRENT', 'UP', 'V3', 'V4'], 20]);
});
test('ocgcore: lá tìm được là do script đưa cho xem, lá rút thì phát kèm mã (vì sao không so được T139)', () => {
  const r = sit(['0 hand SEARCHDRAW'], ['0 use SEARCHDRAW'], { tops: [['V6', 'V4'], []] });
  const told = (kind: number, size: number, more: number) => r.events.filter(e => e.kind === kind).map(({ data }) => {
    const read = new Reader(data);
    return [read.u8(), ...read.list(size, () => { const name = label(read.u32()); read.skip(more); return name; })];
  });
  expect(r.refused).toEqual([]);
  expect(told(31, 10, 6)).toEqual([[1, 'V4']]); // MSG_CONFIRM_CARDS gửi ghế 1: do Duel.ConfirmCards(1-tp,g) trong script, lõi không tự làm.
  expect(told(90, 8, 4)).toEqual([[0, 'V6']]); // MSG_DRAW mang cả mã lá rút; giấu nó với ghế 1 là việc của máy chủ phòng.
});

test('T140: cùng hạt giống, cùng bộ bài, cùng nước đi thì ra cùng một ván, kể cả khi dựng lại giữa chuỗi', () => {
  const film = (seed: number, answers?: Uint8Array[]) => sit(
    ['0 hand DICE', '0 set DICE', '1 set DICE', '0 hand SEARCHDRAW', '1 hand DICE'],
    ['0 use DICE', '1 chain DICE', '0 chain DICE', '0 use SEARCHDRAW', '0 summon V4', '0 end', '1 use DICE', '1 end', '0 see'],
    { seed, tops: [['V6', 'V4', 'V4B'], []], answers });
  const dice = (r: ReturnType<typeof sit>) => r.events.filter(e => e.kind === 131).map(e => e.data[2]);
  const a = film(5);
  expect([a.refused, dice(a).length]).toEqual([[], 4]);
  expect(film(5).tape).toEqual(a.tape); // Chạy hai lần: cùng sự kiện, cùng câu hỏi, cùng trạng thái ở mỗi câu hỏi, cùng xúc xắc.
  // ocgcore không có lưu và nạp trạng thái; "lưu" là giữ hạt giống, bộ bài và dãy trả lời, "nạp" là phát lại, như băng của lõi Rust.
  const mid = film(5, a.given.slice(0, a.cut)); // Dừng ở câu hỏi đầu tiên nằm giữa một chuỗi đang mở.
  expect([mid.inside, mid.tape]).toEqual([1, a.tape.slice(0, mid.tape.length)]);
  expect(film(5, a.given).tape).toEqual(a.tape); // Rồi đi tiếp tới hết.
  // Xúc xắc lấy từ hạt giống. Hạt giống sát nhau cho 6 số đầu giống hệt (cầu nối chỉ gieo một từ, xoshiro chưa kịp trộn), nên lấy số xa.
  expect(dice(film(0xffffffff))).not.toEqual(dice(a));
});
