// Nhóm "Chi phí, mục tiêu, giải hiệu ứng; mỗi lượt một lần": T053-T065 của docs/rust/LUAT-DAC-TA.md chơi lại trong ocgcore.
// Mỗi phép thử mong đúng kết quả ghi trong hợp đồng luật; phép thử đạt nghĩa là ocgcore đồng ý.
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

// Lá thử riêng của nhóm, viết đúng lời ở mục 21.1 của LUAT-DAC-TA.md và theo cách một lá thật được viết cho ocgcore:
// mục tiêu chọn lúc kích hoạt và soát lại lúc giải (IsRelateToEffect), chi phí nằm ở SetCost, giới hạn lượt ở SetCountLimit.
// Lá trùng tên với pool chép ở trên thì thay bản ở trên, vì bản đó lược chi phí, mục tiêu hoặc giới hạn lượt.
const QUICK = 0x10002, TUNER = 0x1011, SYNCHRO = 0x2021;
/** Lua của nhóm: fy là fx thêm mục tiêu (tg) và giới hạn lượt (limit), aim chọn 1 mục tiêu, syn là thủ tục Synchro. */
const mine = `
function fy(c,type,code,op,t)
  local e=Effect.CreateEffect(c) e:SetType(type) if code>0 then e:SetCode(code) end
  if t.prop then e:SetProperty(t.prop) end if t.range then e:SetRange(t.range) end
  if t.limit then e:SetCountLimit(table.unpack(t.limit)) end
  if t.cond then e:SetCondition(t.cond) end if t.cost then e:SetCost(t.cost) end
  if t.tg then e:SetTarget(t.tg) end e:SetOperation(op)
  c:RegisterEffect(e)
end
function aim(ok,where)
  return function(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
    if chkc then return chkc:IsLocation(where) and ok(chkc,e,tp) end
    if chk==0 then return Duel.IsExistingTarget(ok,tp,where,where,1,nil,e,tp) end
    Duel.SelectTarget(tp,ok,tp,where,where,1,1,nil,e,tp)
  end
end
-- shortcut: đúng 1 Tuner + 1 quái không phải Tuner, vì harness chưa trả lời được câu hỏi chọn theo tổng cấp; cần "1 hoặc nhiều" thì viết lại bằng SelectWithSumEqual.
function syn(c)
  c:EnableReviveLimit()
  local function fit(m,s) return m:IsFaceup() and m:IsCanBeSynchroMaterial(s) end
  local function mate(m,t,s,tp)
    return fit(m,s) and not m:IsType(0x1000) and t:GetSynchroLevel(s)+m:GetSynchroLevel(s)==s:GetLevel()
      and Duel.GetLocationCountFromEx(tp,tp,Group.FromCards(t,m),s)>0
  end
  local function tuner(t,s,tp) return fit(t,s) and t:IsType(0x1000) and Duel.IsExistingMatchingCard(mate,tp,4,0,1,t,t,s,tp) end
  local e=Effect.CreateEffect(c) e:SetType(2) e:SetCode(34) e:SetProperty(0x40400) e:SetRange(0x40) e:SetValue(0x46000000)
  e:SetCondition(function(e,s,must,only)
    if s==nil then return true end
    if must or only then return false end
    return Duel.IsExistingMatchingCard(tuner,s:GetControler(),4,0,1,nil,s,s:GetControler())
  end)
  e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk,s)
    local g=Duel.SelectMatchingCard(tp,tuner,tp,4,0,1,1,nil,s,tp)
    g:Merge(Duel.SelectMatchingCard(tp,mate,tp,4,0,1,1,g,g:GetFirst(),s,tp))
    g:KeepAlive() e:SetLabelObject(g) return #g==2
  end)
  e:SetOperation(function(e,tp,eg,ep,ev,re,r,rp,s)
    local g=e:GetLabelObject() s:SetMaterial(g) Duel.SendtoGrave(g,0x80008) g:DeleteGroup()
  end)
  c:RegisterEffect(e)
end`;
const fy = (type: number, code: number, op: string, more = '') =>
  `fy(c,${type},${code},function(e,tp,eg,ep,ev,re,r,rp) ${op} end,{${more}})`;
/** Việc làm lên mục tiêu tc; mục tiêu đã rời chỗ thì thôi. */
const hit = (what: string) => `local tc=Duel.GetFirstTarget() if tc and tc:IsRelateToEffect(e) then ${what} end`;
const pay = (can: string, how: string) => `cost=function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return ${can} end ${how} end`;
const own: typeof pool = {
  T2: [TUNER, 2, 500, 500],
  IGN: [E, 4, 1400, 1000, fy(0x40, 0, lua.gain(500), 'range=4,limit={1}')],
  HARD: [E, 4, 1400, 1000, fy(0x40, 0, lua.gain(500), 'range=4,limit={1,c:GetOriginalCode()}')],
  XONCE: [SYNCHRO, 6, 2300, 1600, 'syn(c) c:SetSPSummonOnce(c:GetOriginalCode())'],
  // ocgcore chỉ tự xáo bộ bài khi hiệu ứng đã giải xong, nên lá "tìm rồi rút" phải tự gọi ShuffleDeck trước khi rút.
  SEARCHDRAW: [SPELL, 0, 0, 0, 'local function l4(m) return m:IsType(1) and m:IsLevel(4) and m:IsAbleToHand() end ' + fy(0x10, 1002,
    `local g=Duel.SelectMatchingCard(tp,l4,tp,1,0,1,1,nil)
    if #g>0 and Duel.SendtoHand(g,nil,0x40)>0 then Duel.ConfirmCards(1-tp,g) Duel.ShuffleDeck(tp) Duel.BreakEffect() Duel.Draw(tp,1,0x40) end`,
    'tg=function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return Duel.IsExistingMatchingCard(l4,tp,1,0,1,nil) and Duel.IsPlayerCanDraw(tp,1) end end')],
  REVIVE: [SPELL, 0, 0, 0, fy(0x10, 1002, hit('Duel.SpecialSummon(tc,0,tp,tp,false,false,5)'),
    'prop=0x10,tg=aim(function(m,e,tp) return m:IsType(1) and m:IsCanBeSpecialSummoned(e,0,tp,false,false) and Duel.GetLocationCount(tp,4)>0 end,0x10)')],
  UP: [QUICK, 0, 0, 0, fy(0x10, 1002, hit(`if tc:IsFaceup() then local b=Effect.CreateEffect(e:GetHandler())
    b:SetType(1) b:SetCode(100) b:SetValue(1000) b:SetReset(0x41fe1200) tc:RegisterEffect(b) end`), 'prop=0x4010,tg=aim(Card.IsFaceup,4)')],
  BLINK: [QUICK, 0, 0, 0, fy(0x10, 1002, hit('if Duel.Remove(tc,5,0x44)>0 then Duel.BreakEffect() Duel.ReturnToField(tc) end'),
    'prop=0x10,tg=aim(function(m) return m:IsAbleToRemove() end,4)')],
  HIT: [TRAP, 0, 0, 0, fy(0x10, 1002, hit('Duel.Destroy(tc,0x40)'), 'prop=0x10,tg=aim(any,4)')],
  LIM: [TRAP, 0, 0, 0, fy(0x10, 1002, lua.gain(400), 'limit={1,c:GetOriginalCode(),1}')],
  DRAIN: [LASTING, 0, 0, 0, fx(0x10, 1002, '', pay('Duel.CheckLPCost(tp,1000)', 'Duel.PayLPCost(tp,1000)')) + 'fx(c,2,2,nil,{range=8,all=true})'],
  NOPE: [COUNTER, 0, 0, 0, fx(0x10, 1027, 'if Duel.NegateActivation(ev) and re:GetHandler():IsRelateToEffect(re) then Duel.Destroy(eg,0x40) end',
    'cond=function(e,tp,eg,ep,ev,re) return (re:IsActiveType(1) or re:IsHasType(0x10)) and Duel.IsChainNegatable(ev) end')],
  XMUTE: [COUNTER, 0, 0, 0, fx(0x10, 1027, 'Duel.NegateEffect(ev)',
    'cond=function(e,tp,eg,ep,ev,re) return re:IsHasType(0x10) and re:IsActiveType(4) and Duel.IsChainDisablable(ev) end')],
  SOLEMN: [COUNTER, 0, 0, 0, [1103, 1104, 1105].map(when => fx(0x10, when, 'Duel.NegateSummon(eg) Duel.Destroy(eg,0x40)',
    'cond=function() return Duel.GetCurrentChain()==0 end,' + pay('true', 'Duel.PayLPCost(tp,Duel.GetLP(tp)//2)'))).join(' ')],
};
for (const [name, [type, level, atk, def, script]] of Object.entries(own)) {
  if (!names.includes(name)) names.push(name);
  const data: CardData = { code: code(name), type, level, atk, def };
  const at = cards.findIndex(c => c.code === data.code);
  cards.splice(at < 0 ? cards.length : at, 1, data);
  if (script) (scripts as Record<string, string>)[`c${data.code}.lua`] = `local s=self_table function s.initial_effect(c) ${script} end`;
}

/** play() chép nguyên nên không đổi được bộ bài, hạt giống, cũng không đọc được chỉ số; phép thử làm các việc đó qua chỗ nối này. */
type Tune = { lp?: [number, number]; deck?: string[]; seed?: number; shuffle?: boolean };
type Duel = ReturnType<OcgCore['duel']>;
let tune: Tune = {};
let seen: { log: string[]; cards: ReturnType<typeof look> };
/** Tên lá ở từng nơi của hai bên. Bộ bài kể từ đáy lên; quái trên sân kèm ATK hiện tại. */
function look(duel: Duel) {
  const list = (p: number, where: number, n: number) => Array.from({ length: n }, (_, i) => nameOf(duel.card(p as Player, where, i)!.code));
  return duel.field().map((side, p) => ({
    deck: list(p, location.deck, side.deck), hand: list(p, location.hand, side.hand), grave: list(p, location.grave, side.grave),
    units: side.monsters.flatMap((zone, i) => zone ? [duel.card(p as Player, location.monster, i)!].map(c => `${nameOf(c.code)} ${c.attack}`) : []),
  }));
}
beforeAll(() => {
  const open = core.duel.bind(core);
  core.duel = setup => {
    const [lp0, lp1] = setup.lp ?? [8000, 8000];
    // bridge.cpp bật DUEL_PSEUDO_SHUFFLE nên bộ bài không xáo thật. Debug.ReloadFieldBegin(0,5) dựng lại ván trống theo Master Rule 5, không có cờ đó.
    const real = tune.shuffle ? `Debug.ReloadFieldBegin(0,5) Debug.SetPlayerInfo(0,${lp0},0,1) Debug.SetPlayerInfo(1,${lp1},0,1)` : '';
    const duel = open({
      ...setup, seed: tune.seed ?? setup.seed, preload: { ...setup.preload, 'mine.lua': mine + '\n' + real },
      placements: tune.deck
        ? [...deckPlacements(0, tune.deck.map(code)), ...setup.placements.filter(c => c.player || c.location !== location.deck)]
        : setup.placements,
    });
    const [step, close] = [duel.step.bind(duel), duel.close.bind(duel)];
    const log: string[] = [];
    duel.step = () => {
      const result = step();
      for (const { kind, data } of result.events) {
        const read = new Reader(data);
        if (kind === 32) log.push('shuffle');
        if (kind === 90) { read.skip(5); log.push('draw ' + nameOf(read.u32())); }
        if (kind === 50) { const name = nameOf(read.u32()); read.skip(1); const from = read.u8(); read.skip(9); log.push(`${name} ${from}>${read.u8()}`); }
      }
      return result;
    };
    duel.close = () => { seen = { log, cards: look(duel) }; close(); };
    return duel;
  };
});
/** play() với các tuỳ chỉnh ở trên; trả thêm log (lá đổi chỗ "tên từ>đến" theo mã nơi của ocgcore, xáo bộ bài, rút) và cards. */
function run(puts: Put[], wants: Want[], set: Tune = {}) {
  tune = set;
  try { return { ...play(puts, wants, set.lp), ...seen }; } finally { tune = {}; }
}
const moves = (log: string[], name: string) => log.filter(line => line.startsWith(name + ' '));

test('T053: chi phí đã trả thì không hoàn, dù lần kích hoạt bị vô hiệu', () => {
  const r = run(['0 set DRAIN', '1 set NOPE'], ['0 use DRAIN', '1 use NOPE'], { lp: [3000, 8000] });
  expect([r.chains, r.lp, r.cards[0].grave]).toEqual([['0DRAIN 1NOPE'], [2000, 8000], ['DRAIN']]);
});
test('T054: mục tiêu bị phá trước thì UP không làm gì và xuống mộ', () => {
  const r = run(['0 hand UP', '0 unit V4', '1 set HIT'], ['0 use UP', '1 use HIT @ UP']);
  expect([r.chains, r.units, r.cards[0].grave]).toEqual([['0UP 1HIT'], [0, 0], ['V4', 'UP']]);
});
test('T055: mục tiêu rời sân rồi quay lại là lá mới, UP mất mục tiêu', () => {
  const start: Put[] = ['0 hand UP', '0 unit V4', '1 set BLINK'];
  expect(run(start, ['0 use UP']).cards[0].units).toEqual(['V4 2500']); // Đối chứng: mục tiêu còn nguyên thì UP có tác dụng.
  const r = run(start, ['0 use UP', '1 use BLINK @ UP']);
  expect([r.chains, moves(r.log, 'V4'), r.cards[0].units]).toEqual([['0UP 1BLINK'], ['V4 4>32', 'V4 32>4'], ['V4 1500']]);
});
test('T056: WIPE không chọn mục tiêu nên vẫn phá quái vừa quay lại sân', () => {
  const r = run(['0 hand WIPE', '1 unit V4', '1 set BLINK'], ['0 use WIPE', '1 use BLINK @ WIPE']);
  expect([r.chains, moves(r.log, 'V4'), r.units, r.cards[1].grave]).toEqual([['0WIPE 1BLINK'], ['V4 4>32', 'V4 32>4', 'V4 4>16'], [0, 0], ['V4', 'BLINK']]);
});
test('T057: bộ bài không có quái cấp 4 thì không kích hoạt được lá tìm bài', () => {
  const r = run(['0 hand SEARCHDRAW', '0 hand V4'], ['0 use SEARCHDRAW']);
  expect([r.refused, r.hand[0]]).toEqual([['0 use SEARCHDRAW'], 2]);
});
test('T058: thêm 1 lá, xáo bộ bài bằng bộ sinh số có hạt giống, rồi mới rút lá trên cùng', () => {
  const deck = ['V3', 'V6', 'WIPE', 'DRAW2', 'BURN', 'TD1', 'BLANK', 'MIRROR', 'V4', 'V4B']; // 10 lá, kể từ trên xuống, có 2 quái cấp 4
  const go = (seed: number) => {
    const r = run(['0 hand SEARCHDRAW'], ['0 use SEARCHDRAW', '0 pick V4B'], { deck, seed, shuffle: true });
    const drawn = r.cards[0].hand.find(name => name !== 'V4B');
    expect([r.refused, r.cards[0].hand.length, r.cards[0].deck.length]).toEqual([[], 2, 8]);
    expect(r.log).toEqual(['SEARCHDRAW 2>8', 'V4B 1>2', 'shuffle', 'draw ' + drawn, 'SEARCHDRAW 8>16']);
    return [drawn, ...r.cards[0].deck.reverse()]; // 9 lá còn lại sau khi xáo, kể từ trên xuống
  };
  const rest = deck.filter(name => name !== 'V4B');
  const after = go(1);
  expect([...after].sort()).toEqual([...rest].sort());
  expect(after[0]).not.toBe(rest[0]); // Lá rút được không phải lá nằm trên cùng trước khi xáo: xáo thật, và xáo trước khi rút.
  expect(go(1)).toEqual(after); // Cùng hạt giống, cùng lá.
  expect(go(5)).not.toEqual(after); // Hạt giống khác, thứ tự khác.
});
test('T059: hai lá HARD, dùng một lá thì lá kia hết lượt', () => {
  const r = run(['0 unit HARD', '0 unit HARD'], ['0 use HARD', '0 use HARD']);
  expect([r.chains, r.lp[0], r.refused]).toEqual([['0HARD'], 8500, ['0 use HARD']]);
  expect(run(['0 unit IGN', '0 unit IGN'], ['0 use IGN', '0 use IGN']).lp[0]).toBe(9000); // Đối chứng: giới hạn theo từng bản thì hai bản dùng được hai lần.
});
test('T060: HARD bị vô hiệu lần kích hoạt, bị phá rồi được hồi sinh thì vẫn hết lượt', () => {
  const go = (name: string) => run([`0 unit ${name}`, '1 set NOPE', '0 hand REVIVE'], [`0 use ${name}`, '1 use NOPE', '0 use REVIVE', `0 use ${name}`]);
  const r = go('HARD');
  expect([r.chains, r.cards[0].units, r.lp[0], r.refused]).toEqual([['0HARD 1NOPE', '0REVIVE'], ['HARD 1400'], 8000, ['0 use HARD']]);
  expect(go('IGN').chains).toEqual(['0IGN 1NOPE', '0REVIVE', '0IGN']); // Đối chứng: giới hạn theo từng bản (IGN) thì bản hồi sinh dùng lại được.
});
test('T061: lần kích hoạt LIM bị vô hiệu thì LIM thứ hai vẫn kích hoạt được', () => {
  const r = run(['0 set LIM', '0 set LIM', '1 set NOPE'], ['0 use LIM', '1 use NOPE', '0 use LIM']);
  expect([r.chains, r.lp[0], r.refused]).toEqual([['0LIM 1NOPE', '0LIM'], 8400, []]);
});
test('T062: chỉ hiệu ứng của LIM bị vô hiệu thì LIM thứ hai không kích hoạt được', () => {
  const r = run(['0 set LIM', '0 set LIM', '1 set XMUTE'], ['0 use LIM', '1 use XMUTE', '0 use LIM']);
  expect([r.chains, r.lp[0], r.refused]).toEqual([['0LIM 1XMUTE'], 8000, ['0 use LIM']]);
});
test('T063: IGN đã dùng, rời sân rồi quay lại thì dùng lại được', () => {
  expect(run(['0 unit IGN'], ['0 use IGN', '0 use IGN']).refused).toEqual(['0 use IGN']); // Đối chứng: ở yên trên sân thì mỗi lượt một lần.
  const r = run(['0 unit IGN', '0 hand BLINK'], ['0 use IGN', '0 use BLINK > IGN', '0 use IGN']);
  expect([r.chains, r.lp[0], r.refused]).toEqual([['0IGN', '0BLINK', '0IGN'], 9000, []]);
});
test('T064: phép không ghi giới hạn thì dùng cả ba lá trong một lượt', () => {
  const r = run(['0 hand DRAW2', '0 hand DRAW2', '0 hand DRAW2'], ['0 use DRAW2', '0 use DRAW2', '0 use DRAW2']);
  expect([r.refused, r.hand[0], r.cards[0].deck.length, r.grave[0]]).toEqual([[], 6, 14, 3]);
});
test('T065: lần triệu hồi bị vô hiệu không tính vào "mỗi lượt chỉ triệu hồi đặc biệt 1 lần"', () => {
  const start: Put[] = ['0 unit T2', '0 unit V4', '0 unit T2', '0 unit V4', '0 extra XONCE', '0 extra XONCE'];
  const twice = run(start, ['0 special XONCE', '0 special XONCE']); // Đối chứng: lần đầu thành công thì lần hai bị từ chối.
  expect([twice.cards[0].units, twice.refused]).toEqual([['XONCE 2300', 'T2 500', 'V4 1500'], ['0 special XONCE']]);
  const r = run([...start, '1 set SOLEMN'], ['0 special XONCE', '1 use SOLEMN', '0 special XONCE']);
  expect([r.cards[0].units, r.cards[0].grave.sort(), r.lp, r.refused]).toEqual([['XONCE 2300'], ['T2', 'T2', 'V4', 'V4', 'XONCE'], [8000, 4000], []]);
});
