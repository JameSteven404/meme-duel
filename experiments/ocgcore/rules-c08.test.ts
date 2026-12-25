// Nhóm "Battle and Damage Step, nửa sau": T082 tới T091 của docs/rust/LUAT-DAC-TA.md, chơi lại trong ocgcore.
// Mỗi phép thử mong đợi đúng kết quả ghi trong hợp đồng; phép thử nào hỏng là chỗ ocgcore làm khác.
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

// Lá của riêng nhóm này, viết từ API của lõi theo đúng chữ ở mục 21.1 hoặc ở dòng tình huống.
// MIRROR, WHEN4 và FLIPKILL ở khối chép trên giản lược hơn 21.1 (FLIPKILL ở đó phá cả sân đối phương mà không chọn mục tiêu),
// nên bản đúng chữ ở đây mang tên MIRROR+, WHEN4+ và FLIPKILL+.
const QUICK = 0x10002;
const helper8 = `
function fx2(c,type,code,t)
  local e=Effect.CreateEffect(c) e:SetType(type) e:SetCode(code)
  if t.prop then e:SetProperty(t.prop) end if t.cond then e:SetCondition(t.cond) end
  if t.tg then e:SetTarget(t.tg) end e:SetOperation(t.op) c:RegisterEffect(e)
end
-- "Target 1 ...": chọn lúc kích hoạt, trừ chính lá đang kích.
function aim(f,loc)
  return function(e,tp,eg,ep,ev,re,r,rp,chk)
    if chk==0 then return Duel.IsExistingTarget(f,tp,loc,loc,1,e:GetHandler()) end
    Duel.SelectTarget(tp,f,tp,loc,loc,1,1,e:GetHandler())
  end
end
function aimed(e) local c=Duel.GetFirstTarget() return c and c:IsRelateToEffect(e) and c end
function l4(c,e,tp) return c:IsLevel(4) and c:IsCanBeSpecialSummoned(e,0,tp,false,false) end
function turnable(c) return c:IsFaceup() and c:IsCanTurnSet() end
function spelltrap(c) return c:IsType(6) end
-- Điều kiện mà lá đổi ATK nào của EDOPro cũng mang (aux.StatChangeDamageStepCondition): không dùng sau khi đã tính sát thương.
function beforeSums() return not (Duel.GetCurrentPhase()==0x20 and Duel.IsDamageCalculated()) end
function gain(n)
  return function(e) local c=aimed(e) if not c or c:IsFacedown() then return end
    local b=Effect.CreateEffect(e:GetHandler()) b:SetType(1) b:SetCode(100) b:SetValue(n) b:SetReset(0x41fe1200) c:RegisterEffect(b) end
end`;
const draw = 'Duel.Draw(tp,1,0x40)';
const mine: typeof pool = {
  // 0x4010 = chọn mục tiêu + dùng được trong Damage Step; 0x10 = chỉ chọn mục tiêu.
  UP: [QUICK, 0, 0, 0, 'fx2(c,0x10,1002,{prop=0x4010,cond=beforeSums,tg=aim(Card.IsFaceup,4),op=gain(1000)})'],
  BOOK: [QUICK, 0, 0, 0, 'fx2(c,0x10,1002,{prop=0x10,tg=aim(turnable,4),op=function(e) local c=aimed(e) if c and c:IsFaceup() then Duel.ChangePosition(c,8) end end})'],
  BLINK: [QUICK, 0, 0, 0, `fx2(c,0x10,1002,{prop=0x10,tg=aim(Card.IsAbleToRemove,4),op=function(e) local c=aimed(e)
    if c and Duel.Remove(c,0,0x44)>0 then Duel.BreakEffect() Duel.ReturnToField(c) end end})`],
  SHOT: [QUICK, 0, 0, 0, 'fx2(c,0x10,1002,{prop=0x10,tg=aim(spelltrap,0xc),op=function(e) local c=aimed(e) if c then Duel.Destroy(c,0x40) end end})'],
  'MIRROR+': [TRAP, 0, 0, 0, `fx2(c,0x10,1130,{cond=function(e,tp) return Duel.IsTurnPlayer(1-tp) end,
    tg=function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return Duel.IsExistingMatchingCard(Card.IsAttackPos,tp,0,4,1,nil) end end,
    op=function(e,tp) Duel.Destroy(Duel.GetMatchingGroup(Card.IsAttackPos,tp,0,4,nil),0x40) end})`],
  'WHEN4+': [E, 4, 1200, 1200, fx(0x81, 1100, draw) + fx(0x81, 1102, draw)],
  FLOAT: [E, 4, 1400, 1000, `fx2(c,0x81,1140,{prop=0x10000,cond=function(e) return e:GetHandler():IsLocation(0x10) and e:GetHandler():IsReason(0x20) end,
    tg=function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return Duel.GetLocationCount(tp,4)>0 and Duel.IsExistingMatchingCard(l4,tp,1,0,1,nil,e,tp) end end,
    op=function(e,tp) if Duel.GetLocationCount(tp,4)<=0 then return end
      local g=Duel.SelectMatchingCard(tp,l4,tp,1,0,1,1,nil,e,tp) if #g>0 then Duel.SpecialSummon(g,0,tp,tp,false,false,5) end end})`],
  // Hiệu ứng lật bắt buộc, chọn 1 quái bất kỳ trên sân, kể cả chính nó: chỉ lõi mới loại nó ra khi nó đã thua trận.
  'FLIPKILL+': [0x200021, 2, 400, 600, `fx2(c,0x21,1001,{prop=0x10,
    tg=function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return true end Duel.SelectTarget(tp,any,tp,4,4,1,1,nil) end,
    op=function(e) local c=aimed(e) if c then Duel.Destroy(c,0x40) end end})`],
  // T090: "after damage calculation: draw 1", bắt buộc. Một bản mang chỉ số của V4, một bản của V3.
  XAFTER: [E, 4, 1500, 1200, fx(0x201, 1138, draw)],
  XAFTER3: [E, 3, 1000, 1000, fx(0x201, 1138, draw)],
  // T091: "start of the Damage Step: destroy that monster", bắt buộc, chỉ số của V4B.
  XSTART: [E, 4, 1800, 1000, fx(0x201, 1132, 'local b=e:GetHandler():GetBattleTarget() if b and b:IsRelateToBattle() then Duel.Destroy(b,0x40) end',
    'cond=function(e) return e:GetHandler():GetBattleTarget()~=nil end')],
};
for (const [name, [type, level, atk, def, script]] of Object.entries(mine)) {
  names.push(name);
  cards.push({ code: code(name), type, level, atk, def });
  (scripts as Record<string, string>)[`c${code(name)}.lua`] = `local s=self_table function s.initial_effect(c) ${script} end`;
}

/** Cửa sổ của một trận đánh, theo gợi ý ocgcore phát ra: 0 lúc tuyên bố đánh, 1 lúc chọn lại mục tiêu, 24 Battle Step, 40 tới 44 là năm nhịp của Damage Step. */
type Asked = [seat: Player, at: number, answering: string, offered: string[]];
/** Như play() của rules.test.ts, nhưng bắt đầu ở lượt 3 của ghế 0 như mục 21.2 và ghi lại từng cửa sổ của trận đánh. "1 use UP # 41" là chỉ dùng ở cửa sổ 41. */
function fight(puts: (Put | `${Player} deck ${string}`)[], wants: Want[]) {
  const used: Record<string, number> = {};
  const placements: Placement[] = [0, 1].flatMap(p => deckPlacements(p as Player, Array(20).fill(code('V3'))));
  for (const put of puts) {
    const [p, spot, name, at] = put.split(' ');
    const [loc, pos] = spot === 'deck' ? [location.deck, position.set] : spots[spot as Spot];
    const key = p + loc;
    const slot = spot === 'deck' ? 1 : at ? Number(at) : used[key] ?? 0; // ô 1 của bộ bài là đáy bộ
    used[key] = slot + 1;
    placements.push({ code: code(name), player: Number(p) as Player, location: loc, slot, position: pos });
  }
  const duel = core.duel({ seed: 5, cards, placements, opening: 0, preload: { ...rules, 'helper.lua': helper, 'c08.lua': helper8 }, scripts });
  const todo = [...wants];
  const chains: string[] = [];
  const solved: string[] = [];
  const asked: Asked[] = [];
  const story: (number | string)[] = [];
  const picks: string[][] = [];
  let links: string[] = [];
  let turn = 0, at = -1, attacks = 0;
  let base: number[] | undefined;
  let canAttack: string[] = [];
  /** Ghi cửa sổ đang mở vào dòng kể: lúc nó mở, và lần hỏi đầu tiên sau mỗi việc vừa xảy ra. */
  const mark = () => { if (at >= 0 && story.at(-1) !== at) story.push(at); };
  const wish = (p: Player, verb: string, codes: readonly number[]) => {
    for (const [i, want] of todo.entries()) {
      const [seat, v, name, when, other] = want.split(' ');
      if (Number(seat) !== p || v !== verb) continue;
      if (when === '>' && !solved.includes(other) || when === '#' && Number(other) !== at) continue;
      const found = name ? codes.indexOf(code(name)) : 0;
      if (found < 0) continue;
      todo.splice(i, 1);
      return found;
    }
    return -1;
  };
  try {
    for (let i = 0; i < 600; i++) {
      const step = duel.step();
      for (const { kind, data } of step.events) {
        const read = new Reader(data);
        if (kind === 40) turn++;
        if (kind === 2 && read.u8() === 1) { // HINT_EVENT, phát cho cả hai ghế
          read.skip(1);
          const n = read.u32();
          if (n === 24 || n >= 40 && n <= 44) { at = n; mark(); }
        }
        if (kind === 110) { at = attacks++ ? 1 : 0; mark(); }
        if (kind === 111) story.push('sums');
        if (kind === 114) at = -1;
        if (kind === 50) { // MSG_MOVE: mã lá, chỗ cũ, chỗ mới; mỗi chỗ là ghế, vùng, ô (u32), tư thế (u32)
          const name = nameOf(read.u32());
          read.skip(1);
          const from = read.u8();
          read.skip(9);
          if (from === location.monster && read.u8() === location.grave) story.push(`grave ${name}`);
        }
        if (kind === 53) { // MSG_POS_CHANGE: mã lá, ghế, vùng, ô, tư thế cũ, tư thế mới
          const name = nameOf(read.u32());
          read.skip(1);
          if (read.u8() === location.monster) { read.skip(2); story.push(`pos ${name} ${read.u8()}`); }
        }
        if (kind === 70) { const n = nameOf(read.u32()); links.push(read.u8() + n); story.push(`link ${links.at(-1)}`); }
        if (kind === 73) solved.push(links[read.u8() - 1].slice(1));
        if (kind === 74) { chains.push(links.join(' ')); links = []; }
      }
      if (step.status === 'ended') break;
      const ask = step.prompt;
      if (!ask) continue;
      const p = ask.player;
      const codes = (list: readonly { code: number }[]) => list.map(c => c.code);
      mark();
      if (turn < 3) { // hai lượt đầu không ai làm gì
        duel.respond(ask.kind === 'idle' ? command(7) : basicAnswer(ask));
      } else if (ask.kind === 'idle') {
        base ??= duel.field().map(s => s.hand);
        const found = ask.activate.length ? wish(p, 'use', codes(ask.activate)) : -1;
        if (found >= 0) duel.respond(command(5, found));
        else if (ask.battle && wish(p, 'battle', []) === 0) duel.respond(command(6));
        else break;
      } else if (ask.kind === 'battle') {
        canAttack = codes(ask.attack).map(nameOf);
        const found = ask.attack.length ? wish(p, 'attack', codes(ask.attack)) : -1;
        if (found < 0) break;
        duel.respond(command(1, found));
      } else if (ask.kind === 'chain') {
        if (at >= 0) asked.push([p, at, links.at(-1) ?? '', codes(ask.activate).map(nameOf)]);
        const found = ask.activate.length ? wish(p, 'use', codes(ask.activate)) : -1;
        duel.respond(integers(found < 0 && ask.forced ? 0 : found));
      } else if (ask.kind === 'yesNo') {
        duel.respond(integers(ask.code === undefined || wish(p, 'use', [ask.code]) === 0 ? 1 : 0));
      } else if (ask.kind === 'card') {
        if (at >= 0) picks.push(codes(ask.cards).map(nameOf).sort());
        const found = wish(p, 'pick', codes(ask.cards));
        duel.respond(found < 0 ? basicAnswer(ask) : selectCards(found));
      } else {
        duel.respond(basicAnswer(ask));
      }
    }
    const field = duel.field();
    return {
      chains, asked, story, picks, canAttack, refused: todo,
      lp: field.map(s => s.lp),
      drew: field.map((s, p) => s.hand - (base?.[p] ?? 0)),
      /** Quái trên sân của từng ghế: tên, tư thế (1 công, 4 thủ ngửa, 8 thủ úp), ATK hiện tại. */
      mons: field.map((s, p) => s.monsters.flatMap((m, slot) => {
        const c = m && duel.card(p as Player, location.monster, slot);
        return c ? [[nameOf(c.code), c.position, c.attack]] : [];
      })),
    };
  } finally { duel.close(); }
}
type Fight = ReturnType<typeof fight>;
/** Những cửa sổ mà lá này được mời dùng. */
const seen = (r: Fight, name: string) => [...new Set(r.asked.filter(a => a[3].includes(name)).map(a => a[1]))];
/** Những cửa sổ mà ghế này được hỏi. */
const open = (r: Fight, p: Player) => [...new Set(r.asked.filter(a => a[0] === p).map(a => a[1]))];

// Dòng kể (story) đọc như bảng năm nhịp ở mục 12 của hợp đồng: số là cửa sổ, chữ là việc xảy ra giữa các cửa sổ.
// "sums" là lúc tính sát thương, "grave X" là quái X rời sân xuống mộ, "pos X 4" là X thành thủ ngửa, "link 1X" là ghế 1 kích X.
const hit: Want[] = ['0 battle', '0 attack V4'];

test('T082: chọn lại mục tiêu không phải là tuyên bố đánh mới', () => {
  const r = fight(['0 unit V4', '1 unit V3', '1 set MIRROR+', '1 set BLINK'], [...hit, '1 use BLINK # 24', '1 pick V3', '1 use MIRROR+ > BLINK']);
  // MIRROR+ được mời lúc tuyên bố đánh (cửa sổ 0); sau khi chọn lại mục tiêu (cửa sổ 1) ghế 1 vẫn được hỏi nhưng không còn được mời.
  expect([seen(r, 'MIRROR+'), open(r, 1).includes(1), r.refused]).toEqual([[0], true, ['1 use MIRROR+ > BLINK']]);
});
test.each([0, 24])('T083: kẻ đánh bị úp xuống ở cửa sổ %i của Battle Step thì đòn đánh dừng', at => {
  const r = fight(['0 unit V4', '1 unit V3', '1 set BOOK'], [...hit, `1 use BOOK # ${at}`, '1 pick V4']);
  expect([r.chains, r.story.filter(x => x === 'sums' || +x >= 40), r.mons, r.lp, r.canAttack])
    .toEqual([['1BOOK'], [], [[['V4', 8, 1500]], [['V3', 1, 1000]]], [8000, 8000], []]);
});
test('T084: UP ở nhịp 2 thì kịp tính sát thương', () => {
  const r = fight(['0 unit V4', '1 unit V3', '1 set UP'], [...hit, '1 use UP # 41', '1 pick V3']);
  expect(r.story).toEqual([0, 24, 40, 41, 'link 1UP', 41, 42, 'sums', 43, 'grave V4', 44]);
  expect([r.mons, r.lp]).toEqual([[[], [['V3', 1, 2000]]], [7500, 8000]]);
});
test('T085: tới nhịp 3 thì UP không còn dùng được', () => {
  const r = fight(['0 unit V4', '1 unit V3', '1 set UP'], [...hit, '1 use UP # 42', '1 pick V3']);
  expect([seen(r, 'UP'), open(r, 1).includes(42), r.refused[0], r.lp]).toEqual([[0, 24, 40, 41], true, '1 use UP # 42', [8000, 7500]]);
});
test('T086: SHOT, TD1 và TORRENT đều không dùng được trong Damage Step', () => {
  const r = fight(['0 unit V4', '1 unit V3', '1 set SHOT', '1 set TD1', '1 set TORRENT'], hit);
  // SHOT và TD1 vẫn được mời ở Battle Step, nên chỗ vắng trong cả năm nhịp là do Damage Step. TORRENT kèm một lần Triệu hồi: xem T087.
  expect([seen(r, 'SHOT'), seen(r, 'TD1'), seen(r, 'TORRENT'), open(r, 1)]).toEqual([[0, 24], [0, 24], [], [0, 24, 40, 41, 42, 43, 44]]);
});
test('T087: Triệu hồi ở nhịp 5 thì TORRENT không đáp được, còn WHEN4 vẫn rút', () => {
  const r = fight(['0 unit V4', '1 unit FLOAT', '1 deck WHEN4+', '0 set TORRENT'], [...hit, '1 use FLOAT', '1 use WHEN4+', '0 use TORRENT']);
  expect(r.story).toEqual([0, 24, 40, 41, 42, 'sums', 43, 'grave FLOAT', 44, 'link 1FLOAT', 44, 'link 1WHEN4+', 44]);
  // Ghế 0 được hỏi ngay khi WHEN4+ vừa lên sân và kích hiệu ứng, mà TORRENT không có trong lời mời.
  expect([r.asked.filter(a => a[0] === 0 && a[2] === '1WHEN4+').map(a => a[3]), seen(r, 'TORRENT'), r.refused, r.drew, r.mons[1]])
    .toEqual([[[]], [], ['0 use TORRENT'], [0, 1], [['WHEN4+', 1, 1200]]]);
  // Đối chứng: ngoài Damage Step thì chính lá TORRENT này đáp được vào một lần Triệu hồi Đặc biệt.
  expect(fight(['0 hand REVIVE', '0 grave V4', '0 set TORRENT'], ['0 use REVIVE', '0 use TORRENT']).chains).toEqual(['0REVIVE', '0TORRENT']);
});
test('T088, T089: quái úp bị đánh lật ở nhịp 2, hiệu ứng lật đợi nhịp 4 và không chọn được chính nó', () => {
  const r = fight(['0 unit V4', '1 down FLIPKILL+'], hit);
  expect(r.story).toEqual([0, 24, 40, 'pos FLIPKILL+ 4', 41, 42, 'sums', 43, 'link 1FLIPKILL+', 43, 'grave V4', 43, 'grave FLIPKILL+', 44]);
  expect([r.picks, r.lp]).toEqual([[['V4']], [8000, 8000]]);
  // Đối chứng: không thua trận thì FLIPKILL+ chọn được cả chính nó, nên ở trên nó bị loại là vì đã bị đánh dấu thua trận.
  expect(fight(['0 unit Z4', '1 down FLIPKILL+'], ['0 battle', '0 attack Z4']).picks).toEqual([['FLIPKILL+', 'Z4']]);
});
test('T090: hai hiệu ứng bắt buộc của hai bên ở nhịp 4 vào chung một chuỗi', () => {
  const r = fight(['0 unit XAFTER', '1 unit XAFTER3'], ['0 battle', '0 attack XAFTER']);
  expect(r.story).toEqual([0, 24, 40, 41, 42, 'sums', 43, 'link 0XAFTER', 'link 1XAFTER3', 43, 'grave XAFTER3', 44]);
  expect([r.chains, r.drew]).toEqual([['0XAFTER 1XAFTER3'], [1, 1]]);
});
test('T091: quái bị đánh mất ở nhịp 1 thì trận dừng: không tính, không đánh lại, không mở nhịp 2, 3, 4', () => {
  // V3 và UP của ghế 1 ở đó để nhịp 2 có thứ mà mời, và để XSTART còn mục tiêu nếu được đánh lại.
  const r = fight(['0 unit XSTART', '1 unit V4', '1 unit V3', '1 set UP'], ['0 battle', '0 attack XSTART', '0 pick V4']);
  expect([[...new Set(r.story.filter(x => typeof x === 'number'))], r.story.filter(x => typeof x === 'string'), seen(r, 'UP')])
    .toEqual([[0, 24, 40, 44], ['link 0XSTART', 'grave V4'], [0, 24, 40]]);
  expect([r.lp, r.canAttack, r.mons]).toEqual([[8000, 8000], [], [[['XSTART', 1, 1800]], [['V3', 1, 1000]]]]);
});
