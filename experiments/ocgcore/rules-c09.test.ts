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
// --- end of copied helpers ---

// Nhóm "Lật và tư thế; Giới hạn hồi sinh; Token và quyền điều khiển": T093-T096, T114-T118, T127-T130 chạy trong ocgcore.
// Kết quả mong đợi của mỗi phép thử là cột "Expected result" của docs/rust/LUAT-DAC-TA.md. T092 đã có trong rules.test.ts.

// Lá riêng của nhóm này. Mỗi lá làm đúng điều mục 21.1 hoặc dòng tình huống ghi, viết bằng API của lõi
// theo cách một lá thật có cùng dòng chữ được viết cho ocgcore. Lá trùng tên ở trên được thay bằng lá ở đây.
const SYNCHRO = 0x2001, TUNER = 0x1011, OWNWAY = 0x2000021, QUICK = 0x10002, EQUIP = 0x40002, TOK = 0x4011;
/** Hiệu ứng có hàm mục tiêu hoặc có giá trị, là hai thứ fx() ở trên không nhận. */
const eff = (type: number, event: number, t: string) => `eff(c,${type},${event},{${t}})`;
/** Phép chọn đúng 1 mục tiêu theo bộ lọc, trong vùng bên mình và vùng bên kia; lúc giải chỉ làm khi mục tiêu còn đó. */
const aimed = (filter: string, own: number, other: number, op: string) => eff(0x10, 1002,
  `prop=0x10,tg=one(function(tc,e,tp) return ${filter} end,${own},${other}),op=function(e,tp) local tc=aim(e) if tc then ${op} end end`);
/** Phép không chọn mục tiêu, chỉ kích được khi còn việc để làm. */
const gated = (when: string, op: string) => eff(0x10, 1002,
  `tg=function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return ${when} end end,op=function(e,tp) ${op} end`);
const more: typeof pool = {
  T2: [TUNER, 2, 500, 500],
  // shortcut: bộ lọc xét từng lá (Tuner Cấp 2 hoặc quái thường Cấp 4), đủ cho T2 + V4; luật nguyên liệu là việc của T099.
  SYN6: [SYNCHRO, 6, 2300, 1600, `Rule.addTwoMaterialProcedure(c,0x46000000,
    function(m,s) return m:IsFaceup() and m:IsCanBeSynchroMaterial(s) and m:IsLevel(m:IsType(0x1000) and 2 or 4) end,
    function(_,m) Duel.SendtoGrave(m,Rule.material|0x80000) end)`],
  BOSS: [OWNWAY, 8, 2800, 2000, 'c:EnableReviveLimit() ' + eff(2, 34, `prop=0x40000,range=2,
    cond=function(e,c) if c==nil then return true end local tp=c:GetControler()
      return Duel.GetLocationCount(tp,4)>0 and Duel.IsExistingMatchingCard(fuel,tp,0x10,0,1,nil) end,
    op=function(e,tp) Duel.Remove(Duel.SelectMatchingCard(tp,fuel,tp,0x10,0,1,1,nil),5,0x80) end`)],
  LINK2: [LINK, 2, 1500, 0, pool.LINK2[4], 0x5],
  REVIVE: [SPELL, 0, 0, 0, aimed('Duel.GetLocationCount(tp,4)>0 and fresh(tc,e,tp)', 0x10, 0x10, 'Duel.SpecialSummon(tc,0,tp,tp,false,false,5)')],
  TAKE: [SPELL, 0, 0, 0, aimed('tc:IsControlerCanBeChanged()', 0, 4, 'Duel.GetControl(tc,tp,0x200,1)')],
  BOOK: [QUICK, 0, 0, 0, aimed('down(tc)', 4, 4, 'if tc:IsFaceup() then Duel.ChangePosition(tc,8) end')],
  EQ: [EQUIP, 0, 0, 0, aimed('tc:IsFaceup()', 4, 4, 'if tc:IsFaceup() and e:GetHandler():IsRelateToEffect(e) then Duel.Equip(tp,e:GetHandler(),tc) end')
    + eff(4, 100, 'val=700') + eff(1, 76, 'prop=0x400,val=1')],
  TOKENS: [SPELL, 0, 0, 0, gated('twoTokens(tp)', `if not twoTokens(tp) then return end
    for i=1,2 do Duel.SpecialSummonStep(Duel.CreateToken(tp,TOKEN),0,tp,tp,false,false,5) end Duel.SpecialSummonComplete()`)],
  TOKEN: [TOK, 1, 0, 0],
  // Lá chỉ có trong dòng tình huống, hoặc chỉ để dựng thế bài và đọc kết quả.
  STRIP: [SPELL, 0, 0, 0, aimed('tc:IsAbleToHand()', 4, 4, 'Duel.SendtoHand(tc,nil,0x40)')],
  TOSS: [SPELL, 0, 0, 0, fx(0x10, 1002, 'Duel.SendtoGrave(Duel.GetMatchingGroup(mon,tp,0x40,0,nil),0x40)')],
  DISCARD: [SPELL, 0, 0, 0, fx(0x10, 1002, 'Duel.DiscardHand(tp,mon,1,1,0x4040)')],
  MARK: [SPELL, 0, 0, 0, aimed('tc:IsFaceup() and tc:IsCanAddCounter(0x1001,1)', 4, 4, 'if tc:IsFaceup() then tc:AddCounter(0x1001,1) end')],
  COUNT: [SPELL, 0, 0, 0, fx(0x10, 1002, 'Duel.Recover(tp,100*Duel.GetCounter(tp,1,1,0x1001),0x40)')],
  XDOWN: [SPELL, 0, 0, 0, gated('Duel.IsExistingMatchingCard(down,tp,4,4,1,nil)', 'Duel.ChangePosition(Duel.GetMatchingGroup(down,tp,4,4,nil),8)')],
  FORCEDOWN: [SPELL, 0, 0, 0, fx(0x10, 1002, 'Duel.ChangePosition(Duel.GetMatchingGroup(any,tp,4,4,nil),8)')],
  FILL: [TRAP, 0, 0, 0, gated('Duel.GetLocationCount(tp,4)>0 and Duel.IsExistingMatchingCard(fresh,tp,1,0,1,nil,e,tp)',
    'if Duel.GetLocationCount(tp,4)>0 then Duel.SpecialSummon(Duel.SelectMatchingCard(tp,fresh,tp,1,0,1,1,nil,e,tp),0,tp,tp,false,false,5) end')],
};
for (const [name, entry] of Object.entries(more)) {
  pool[name] = entry;
  if (!names.includes(name)) names.push(name);
  const [type, level, atk, def, script, markers] = entry;
  cards[names.indexOf(name)] = { code: code(name), type, level, atk, def: type === LINK ? 0 : def, markers };
  if (script) (scripts as Record<string, string>)[`c${code(name)}.lua`] = `local s=self_table function s.initial_effect(c) ${script} end`;
}
const mine = `
TOKEN=${code('TOKEN')}
function down(c) return c:IsFaceup() and c:IsCanTurnSet() end
function fuel(c) return c:IsType(1) and c:IsAbleToRemoveAsCost() end
function fresh(c,e,tp) return c:IsCanBeSpecialSummoned(e,0,tp,false,false) end
function twoTokens(tp) return Duel.GetLocationCount(tp,4)>1 and Duel.IsPlayerCanSpecialSummonMonster(tp,TOKEN) end
function eff(c,type,code,t)
  local e=Effect.CreateEffect(c) e:SetType(type) if code>0 then e:SetCode(code) end
  if t.prop then e:SetProperty(t.prop) end if t.range then e:SetRange(t.range) end
  if t.cond then e:SetCondition(t.cond) end if t.tg then e:SetTarget(t.tg) end
  if t.val then e:SetValue(t.val) end if t.op then e:SetOperation(t.op) end
  c:RegisterEffect(e)
end
function one(f,s,o)
  return function(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
    if chkc then return chkc:IsLocation(s|o) and (s>0 or chkc:IsControler(1-tp)) and f(chkc,e,tp) end
    if chk==0 then return Duel.IsExistingTarget(f,tp,s,o,1,nil,e,tp) end
    Duel.SelectTarget(tp,f,tp,s,o,1,1,nil,e,tp)
  end
end
function aim(e) local tc=Duel.GetFirstTarget() if tc and tc:IsRelateToEffect(e) then return tc end end`;

/** Hai danh sách của câu hỏi lúc rảnh mà wire.ts bỏ qua: quái đổi được tư thế (kể cả lật lên) và quái úp được từ tay. */
function idleExtras(data: Uint8Array) {
  const read = new Reader(data);
  read.skip(1);
  for (let i = 0; i < 2; i++) read.list(10, () => read.skip(10));
  const codes = (size: number) => read.list(size, () => { const c = read.u32(); read.skip(size - 4); return c; });
  return { turn: codes(7), set: codes(10) };
}
const commands: Record<string, number> = { summon: 0, special: 1, turn: 2, set: 3, use: 5, battle: 6, end: 7 };
const stance: Record<number, string> = { 1: 'atk', 4: 'def', 8: 'set' };

/** Như play() của rules.test.ts, thêm "0 set V4" là úp quái và "0 turn V4" là đổi tư thế hoặc lật lên. Việc được làm theo đúng thứ tự viết.
 *  Kết quả ghi lượt của từng việc đã làm, các lá được mời ở mỗi câu hỏi chọn lá, các ô quái được mời, và từng quái trên sân. */
function run(puts: Put[], wants: Want[]) {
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
  const duel = core.duel({ seed: 5, cards, placements, opening: 0, preload: { ...rules, 'helper.lua': helper, 'c09.lua': mine }, scripts });
  const todo = [...wants];
  const done: string[] = [], solved: string[] = [], asked: string[][] = [], zones: string[] = [];
  let links: string[] = [];
  let turn = 0, phase = 0, main = false;
  const codes = (list: readonly { code: number }[]) => list.map(c => c.code);
  /** Việc đầu tiên, theo thứ tự viết, mà ghế này làm được ngay với những gì đang được mời. */
  const wish = (p: Player, offer: Record<string, readonly number[] | boolean>) => {
    for (const [i, want] of todo.entries()) {
      const [seat, verb, name, when, other] = want.split(' ');
      const list = offer[verb];
      if (Number(seat) !== p || !list) continue;
      if (when === '>' && !solved.includes(other) || when === '@' && links.at(-1)?.slice(1) !== other) continue;
      const at = list === true ? 0 : list.indexOf(code(name));
      if (at < 0) continue;
      todo.splice(i, 1);
      done.push(`${turn} ${want}`);
      return { verb, at };
    }
  };
  try {
    for (let i = 0; i < 600; i++) {
      const step = duel.step();
      for (const { kind, data } of step.events) {
        const read = new Reader(data);
        if (kind === 40) turn++;
        if (kind === 41) { phase = read.u16(); main ||= phase === 4; }
        if (kind === 70) { const n = nameOf(read.u32()); links.push(read.u8() + n); }
        if (kind === 73) solved.push(links[read.u8() - 1].slice(1));
        if (kind === 74) links = [];
      }
      if (step.status === 'ended') break;
      const ask = step.prompt;
      if (!ask) continue;
      const p = ask.player;
      if (ask.kind === 'idle') {
        const extras = idleExtras(step.events.at(-1)!.data);
        const go = wish(p, { summon: codes(ask.summon), special: codes(ask.special), ...extras, use: codes(ask.activate), battle: ask.battle, end: ask.end });
        if (!go) break;
        duel.respond(command(commands[go.verb], go.at));
      } else if (ask.kind === 'battle') {
        const go = wish(p, { attack: codes(ask.attack) });
        if (!go) break;
        duel.respond(command(1, go.at));
      } else if (ask.kind === 'chain') {
        const at = main ? wish(p, { use: codes(ask.activate) })?.at ?? -1 : -1; // Chưa tới chặng chính thì chưa làm gì.
        duel.respond(integers(at < 0 && ask.forced ? 0 : at));
      } else if (ask.kind === 'yesNo') {
        duel.respond(integers(ask.code === undefined || wish(p, { use: [ask.code] }) ? 1 : 0));
      } else if (ask.kind === 'card') {
        asked.push(codes(ask.cards).map(nameOf).sort());
        const go = wish(p, { pick: codes(ask.cards) });
        duel.respond(go ? selectCards(go.at) : basicAnswer(ask));
      } else {
        const slots = ask.kind === 'place' ? ask.places.filter(z => z.player === p && z.location === location.monster).map(z => z.slot).join('') : '';
        if (slots) zones.push(`${p}@${turn}.${phase}:${slots}`); // Câu hỏi đặt phép, bẫy thì không ghi.
        duel.respond(basicAnswer(ask));
      }
    }
    const field = duel.field();
    const at = (p: number, loc: number, slot: number) => duel.card(p as Player, loc, slot)!;
    return {
      done, refused: todo, asked, zones,
      lp: field.map(s => s.lp), hand: field.map(s => s.hand), extra: field.map(s => s.extra), out: field.map(s => s.banished),
      grave: field.map((s, p) => Array.from({ length: s.grave }, (_, i) => nameOf(at(p, location.grave, i).code)).sort()),
      spells: field.map((s, p) => s.spells.flatMap((c, slot) => c ? [nameOf(at(p, location.spell, slot).code)] : [])),
      /** Mỗi quái: "ô tên tư-thế ATK". */
      units: field.map((s, p) => s.monsters.flatMap((c, slot) => {
        if (!c) return [];
        const card = at(p, location.monster, slot);
        return [`${slot} ${nameOf(card.code)} ${stance[card.position]} ${card.attack}`];
      })),
    };
  } finally { duel.close(); }
}

test('T093: quái vừa úp thì lượt sau mới lật được, lật lên tư thế tấn công', () => {
  const r = run(['0 hand V4'], ['0 set V4', '0 turn V4', '0 end', '1 end']);
  expect([r.done, r.units[0]]).toEqual([['1 0 set V4', '1 0 end', '2 1 end', '3 0 turn V4'], ['0 V4 atk 1500']]);
});
test('T094: quái vừa Triệu hồi Thường thì lượt đó không đổi tư thế được', () => {
  const r = run(['0 hand V4'], ['0 summon V4', '0 turn V4', '0 end', '1 end']);
  expect([r.done, r.units[0]]).toEqual([['1 0 summon V4', '1 0 end', '2 1 end', '3 0 turn V4'], ['0 V4 def 1500']]);
});
test('T095: bị úp xuống thì mất trang bị, mất counter, lật lên lại còn ATK gốc', () => {
  const start: Put[] = ['0 unit V4', '0 hand EQ', '0 hand MARK', '0 hand BLANK', '0 hand COUNT', '1 set BOOK', '1 open WATCHST'];
  // COUNT hồi cho P0 100 LP mỗi counter đang có trên sân: trước khi bị úp, V4 có ATK 2200 và 1 counter.
  const before = run(start, ['0 use EQ', '0 use MARK', '0 use COUNT']);
  expect([before.units[0], before.spells[0], before.lp]).toEqual([['0 V4 atk 2200'], ['EQ'], [8100, 8000]]);
  // WATCHST cộng 100 cho P1 mỗi lần có lá bị phá: EQ "bị phá", không phải chỉ "bị gửi xuống Mộ".
  const wants: Want[] = ['0 use EQ', '0 use MARK', '0 use BLANK', '1 use BOOK @ BLANK'];
  const down = run(start, wants);
  expect([down.refused, down.units[0], down.spells[0], down.grave[0], down.lp])
    .toEqual([[], ['0 V4 set 1500'], [], ['BLANK', 'EQ', 'MARK'], [8000, 8100]]);
  // Lật lên lại rồi mới đếm: không còn counter nào, ATK về 1500.
  const up = run(start, [...wants, '0 turn V4', '0 use COUNT']);
  expect([up.refused, up.units[0], up.lp]).toEqual([[], ['0 V4 atk 1500'], [8000, 8100]]);
});
test('T096: quái Link không bị úp xuống được và không tự đổi tư thế được', () => {
  const only = run(['0 unit LINK2 5', '0 hand BLANK', '1 set BOOK'], ['0 use BLANK', '1 use BOOK @ BLANK']);
  expect([only.refused, only.units[0]]).toEqual([['1 use BOOK @ BLANK'], ['5 LINK2 atk 1500']]);
  // Đối chứng: có thêm V4 thì BOOK kích được, nhưng chỉ V4 được mời làm mục tiêu.
  const both = run(['0 unit V4', '0 unit LINK2 5', '0 hand BLANK', '1 set BOOK'], ['0 use BLANK', '1 use BOOK @ BLANK']);
  expect([both.refused, both.asked, both.units[0]]).toEqual([[], [['V4']], ['0 V4 set 1500', '5 LINK2 atk 1500']]);
  const byHand = run(['0 unit V4', '0 unit LINK2 5'], ['0 turn LINK2', '0 turn V4']);
  expect([byHand.refused, byHand.units[0]]).toEqual([['0 turn LINK2'], ['0 V4 def 1500', '5 LINK2 atk 1500']]);
  // Hiệu ứng ép cả sân úp xuống mà không hỏi lõi trước: quái Link vẫn đứng yên.
  expect(run(['0 unit V4', '0 unit LINK2 5', '0 hand FORCEDOWN'], ['0 use FORCEDOWN']).units[0]).toEqual(['0 V4 set 1500', '5 LINK2 atk 1500']);
});

test('T114: quái Synchro bị gửi thẳng từ Extra Deck xuống Mộ thì không hồi sinh được', () => {
  const r = run(['0 extra SYN6', '0 hand TOSS', '0 hand REVIVE'], ['0 use TOSS', '0 use REVIVE']);
  expect([r.grave[0], r.refused]).toEqual([['SYN6', 'TOSS'], ['0 use REVIVE']]);
  // Có thêm V4 trong Mộ thì REVIVE kích được, nhưng chỉ V4 được mời làm mục tiêu.
  const other = run(['0 extra SYN6', '0 grave V4', '0 hand TOSS', '0 hand REVIVE'], ['0 use TOSS', '0 use REVIVE']);
  expect([other.refused, other.asked, other.grave[0], other.units[0]]).toEqual([[], [['V4']], ['REVIVE', 'SYN6', 'TOSS'], ['0 V4 atk 1500']]);
});
test('T115: quái Synchro đã gọi đúng cách thì hồi sinh được, và vào ô quái chính', () => {
  const r = run(['0 unit T2', '0 unit V4', '0 extra SYN6', '0 hand WIPE', '0 hand REVIVE'],
    ['0 special SYN6', '0 use WIPE', '0 use REVIVE', '0 pick SYN6']);
  expect([r.refused, r.zones, r.units[0]]).toEqual([[], ['0@1.4:0123456', '0@1.4:01234'], ['0 SYN6 atk 2300']]);
});
test('T116: quay về Extra Deck là mất bằng chứng đã gọi đúng cách', () => {
  const start: Put[] = ['0 unit T2', '0 unit V4', '0 extra SYN6', '0 hand STRIP', '0 hand TOSS', '0 hand REVIVE'];
  const back = run(start, ['0 special SYN6', '0 use STRIP']);
  expect([back.units[0], back.extra[0]]).toEqual([[], 1]);
  const r = run(start, ['0 special SYN6', '0 use STRIP', '0 use TOSS', '0 use REVIVE']);
  expect([r.refused, r.asked.at(-1), r.grave[0].includes('SYN6')]).toEqual([[], ['T2', 'V4'], true]);
});
test('T117: BOSS bị bỏ từ tay xuống Mộ thì không hồi sinh được', () => {
  const r = run(['0 hand BOSS', '0 hand DISCARD', '0 hand REVIVE'], ['0 summon BOSS', '0 use DISCARD', '0 use REVIVE']);
  expect([r.grave[0], r.refused]).toEqual([['BOSS', 'DISCARD'], ['0 summon BOSS', '0 use REVIVE']]);
  // Có thêm V4 trong Mộ thì REVIVE kích được, nhưng chỉ V4 được mời làm mục tiêu.
  const other = run(['0 hand BOSS', '0 grave V4', '0 hand DISCARD', '0 hand REVIVE'], ['0 use DISCARD', '0 use REVIVE']);
  expect([other.refused, other.asked, other.grave[0]]).toEqual([[], [['BOSS'], ['V4']], ['BOSS', 'DISCARD', 'REVIVE']]);
  // Đối chứng: gọi theo cách riêng của nó rồi bị phá thì hồi sinh được.
  const proper = run(['0 hand BOSS', '0 grave V4', '0 hand WIPE', '0 hand REVIVE'], ['0 special BOSS', '0 use WIPE', '0 use REVIVE']);
  expect([proper.refused, proper.out[0], proper.units[0]]).toEqual([[], 1, ['0 BOSS atk 2800']]);
});
test('T118: hồi sinh quái Synchro của đối thủ về sân mình; bị phá thì nó về Mộ của chủ', () => {
  const start: Put[] = ['1 unit T2', '1 unit V4', '1 extra SYN6', '1 hand WIPE', '0 hand REVIVE', '0 hand WIPE'];
  const wants: Want[] = ['0 end', '1 special SYN6', '1 use WIPE', '1 end', '0 use REVIVE', '0 pick SYN6'];
  const held = run(start, wants);
  expect([held.refused, held.units, held.zones.at(-1)]).toEqual([[], [['0 SYN6 atk 2300'], []], '0@3.4:01234']);
  const dead = run(start, [...wants, '0 use WIPE']);
  expect([dead.units, dead.grave]).toEqual([[[], []], [['REVIVE', 'WIPE'], ['SYN6', 'T2', 'V4', 'WIPE']]]);
});

test('T127: Token rời sân thì biến mất, không vào Mộ và không lên tay', () => {
  const start: Put[] = ['0 hand TOKENS', '0 hand STRIP', '1 unit V4'];
  const wants: Want[] = ['0 use TOKENS', '0 use STRIP', '0 pick TOKEN'];
  expect(run(start, ['0 use TOKENS']).units[0]).toEqual(['0 TOKEN atk 0', '1 TOKEN atk 0']);
  const bounced = run(start, wants);
  expect([bounced.units[0].length, bounced.hand[0], bounced.grave[0], bounced.out[0]]).toEqual([1, 0, ['STRIP', 'TOKENS'], 0]);
  const r = run(start, [...wants, '0 end', '1 battle', '1 attack V4']);
  expect([r.refused, r.units[0], r.hand[0], r.grave[0], r.out[0], r.lp]).toEqual([[], [], 0, ['STRIP', 'TOKENS'], 0, [6500, 8000]]);
});
test('T128: úp cả sân thì bỏ qua Token; sân chỉ có Token thì không kích được', () => {
  const wants: Want[] = ['0 use TOKENS', '0 end', '1 use XDOWN'];
  const r = run(['0 unit V4', '0 hand TOKENS', '1 hand XDOWN'], wants);
  expect([r.refused, r.units[0]]).toEqual([[], ['0 V4 set 1500', '1 TOKEN atk 0', '2 TOKEN atk 0']]);
  const only = run(['0 hand TOKENS', '1 hand XDOWN'], wants);
  expect([only.refused, only.units[0]]).toEqual([['1 use XDOWN'], ['0 TOKEN atk 0', '1 TOKEN atk 0']]);
  // Phép ép thô, không lọc bằng IsCanTurnSet như lá thật: lõi vẫn không úp Token, nhưng xoay nó sang thế thủ ngửa.
  const raw = run(['0 unit V4', '0 hand TOKENS', '1 hand FORCEDOWN'], ['0 use TOKENS', '0 end', '1 use FORCEDOWN']);
  expect([raw.refused, raw.units[0].map(unit => unit.includes(' set '))]).toEqual([[], [true, false, false]]);
});
test('T129: mượn quái Link ở ô Extra thì nó sang ô quái chính, tới End Phase về ô quái chính của chủ', () => {
  const start: Put[] = ['1 unit LINK2 5', '0 hand TAKE'];
  expect(run(start, ['0 use TAKE']).units).toEqual([['0 LINK2 atk 1500'], []]);
  const back = run(start, ['0 use TAKE', '0 end']);
  expect([back.units, back.zones]).toEqual([[[], ['0 LINK2 atk 1500']], ['0@1.4:01234', '1@1.512:01234']]);
});
test('T130: tới End Phase mà chủ hết ô trống thì quái mượn bị phá và về Mộ của chủ', () => {
  const start: Put[] = ['1 unit V4', '1 unit V3', '1 unit V3', '1 unit V3', '1 unit V3', '1 set FILL', '1 open WATCHST', '0 hand TAKE'];
  // Sau khi TAKE giải xong, lõi mời P1 đáp: FILL gọi 1 quái từ Deck vào ô V4 vừa bỏ trống.
  const wants: Want[] = ['0 use TAKE', '0 pick V4', '1 use FILL'];
  const full = run(start, wants);
  expect([full.refused, full.units[0], full.units[1].length]).toEqual([[], ['0 V4 atk 1500'], 5]);
  // WATCHST cộng 100 cho P1 mỗi lần có lá bị phá: V4 "bị phá", không phải chỉ "bị gửi xuống Mộ".
  const r = run(start, [...wants, '0 end']);
  expect([r.refused, r.units[0], r.units[1].length, r.grave, r.lp]).toEqual([[], [], 5, [['TAKE'], ['FILL', 'V4']], [8000, 8100]]);
});
