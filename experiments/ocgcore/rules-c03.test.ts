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
/** Việc muốn làm: "0 summon V4", "1 use TD1", "1 use TORRENT > TD1" là chỉ sau khi TD1 đã giải, "1 use NOPE @ TD1" là đáp ngay vào TD1, "1 battle", "1 attack V4", "0 end". */
type Want = `${Player} ${string}`;
// --- end of copied helpers ---

// Nhóm "Summon windows; Chains and Spell Speed": T035, T036, T037, T038, T042 của docs/rust/LUAT-DAC-TA.md chơi lại trong ocgcore.
// Mỗi expect là kết quả mà bản luật ghi; phép thử đỏ nghĩa là ocgcore làm khác bản luật.

// Lá mẫu của nhóm này, viết theo đúng chữ ở mục 21.1. Hằng số lấy từ ocgapi_constants.h, effect_constants.h và card.h của lõi đã ghim.
const lib3 = `
local LOCATION_MZONE,LOCATION_GRAVE,LOCATION_EXTRA,POS_FACEUP=0x4,0x10,0x40,0x5
local TYPE_MONSTER,TYPE_TUNER=0x1,0x1000
local REASON_MATERIAL,REASON_EFFECT,REASON_SYNCHRO,SUMMON_TYPE_SYNCHRO=0x8,0x40,0x80000,0x46000000
local EFFECT_TYPE_SINGLE,EFFECT_TYPE_FIELD,EFFECT_TYPE_ACTIVATE,EFFECT_TYPE_TRIGGER_O=0x1,0x2,0x10,0x80
local EFFECT_FLAG_CARD_TARGET,EFFECT_FLAG_CANNOT_DISABLE,EFFECT_FLAG_DELAY,EFFECT_FLAG_UNCOPYABLE=0x10,0x400,0x10000,0x40000
local EFFECT_SPSUMMON_PROC,EVENT_FREE_CHAIN,EVENT_TO_GRAVE,EVENT_CHAINING=34,1002,1014,1027
local SUMMONED={1100,1101,1102} -- EVENT_SUMMON_SUCCESS, EVENT_FLIP_SUMMON_SUCCESS, EVENT_SPSUMMON_SUCCESS
local SUMMONING={1103,1104,1105} -- EVENT_SUMMON, EVENT_FLIP_SUMMON, EVENT_SPSUMMON: the monster is not on the field yet

local function monsters() return Duel.GetMatchingGroup(function() return true end,0,LOCATION_MZONE,LOCATION_MZONE,nil) end
-- One effect per event code. t holds the parts a card text has: prop, cond, cost, tg, op.
local function fx3(c,type,codes,t)
  for _,code in ipairs(codes) do
    local e=Effect.CreateEffect(c) e:SetType(type) e:SetCode(code)
    if t.prop then e:SetProperty(t.prop) end if t.cond then e:SetCondition(t.cond) end
    if t.cost then e:SetCost(t.cost) end if t.tg then e:SetTarget(t.tg) end
    e:SetOperation(t.op) c:RegisterEffect(e)
  end
end
local wipe={
  tg=function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return #monsters()>0 end end,
  op=function() Duel.Destroy(monsters(),REASON_EFFECT) end}

C03={}
-- GYIF: If sent to the GY: you can draw 1
function C03.GYIF(c)
  fx3(c,EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_O,{EVENT_TO_GRAVE},{prop=EFFECT_FLAG_DELAY,
    tg=function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return Duel.IsPlayerCanDraw(tp,1) end end,
    op=function(e,tp) Duel.Draw(tp,1,REASON_EFFECT) end})
end
-- WIPE: Normal Spell. Destroy all monsters on the field
function C03.WIPE(c) fx3(c,EFFECT_TYPE_ACTIVATE,{EVENT_FREE_CHAIN},wipe) end
-- TORRENT: Normal Trap. When a monster is Summoned: destroy all monsters on the field
function C03.TORRENT(c) fx3(c,EFFECT_TYPE_ACTIVATE,SUMMONED,wipe) end
-- REVIVE: Normal Spell. Target 1 monster in either GY; Special Summon it to your field
function C03.REVIVE(c)
  local function ok(m,e,tp) return m:IsType(TYPE_MONSTER) and m:IsCanBeSpecialSummoned(e,0,tp,false,false) end
  fx3(c,EFFECT_TYPE_ACTIVATE,{EVENT_FREE_CHAIN},{prop=EFFECT_FLAG_CARD_TARGET,
    tg=function(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
      if chkc then return chkc:IsLocation(LOCATION_GRAVE) and ok(chkc,e,tp) end
      if chk==0 then return Duel.GetLocationCount(tp,LOCATION_MZONE)>0 and Duel.IsExistingTarget(ok,tp,LOCATION_GRAVE,LOCATION_GRAVE,1,nil,e,tp) end
      Duel.SelectTarget(tp,ok,tp,LOCATION_GRAVE,LOCATION_GRAVE,1,1,nil,e,tp)
    end,
    op=function(e,tp)
      local m=Duel.GetFirstTarget()
      if m and m:IsRelateToEffect(e) then Duel.SpecialSummon(m,0,tp,tp,false,false,POS_FACEUP) end
    end})
end
-- TRAPHOLE: Normal Trap. When the opponent Normal or Flip Summons a monster with 1000 or more ATK: target it; destroy it
function C03.TRAPHOLE(c)
  fx3(c,EFFECT_TYPE_ACTIVATE,{SUMMONED[1],SUMMONED[2]},{prop=EFFECT_FLAG_CARD_TARGET,
    tg=function(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
      local m=eg:GetFirst()
      if chkc then return chkc==m end
      if chk==0 then return ep~=tp and m:IsLocation(LOCATION_MZONE) and m:IsFaceup() and m:IsAttackAbove(1000) and m:IsCanBeEffectTarget(e) end
      Duel.SetTargetCard(m)
    end,
    op=function(e)
      local m=Duel.GetFirstTarget()
      if m and m:IsRelateToEffect(e) then Duel.Destroy(m,REASON_EFFECT) end
    end})
end
-- NOPE: Counter Trap. When a Spell/Trap Card or monster effect is activated: negate the activation, and if you do, destroy it
function C03.NOPE(c)
  fx3(c,EFFECT_TYPE_ACTIVATE,{EVENT_CHAINING},{
    cond=function(e,tp,eg,ep,ev,re) return (re:IsHasType(EFFECT_TYPE_ACTIVATE) or re:IsActiveType(TYPE_MONSTER)) and Duel.IsChainNegatable(ev) end,
    op=function(e,tp,eg,ep,ev,re)
      if Duel.NegateActivation(ev) and re:GetHandler():IsRelateToEffect(re) then Duel.Destroy(eg,REASON_EFFECT) end
    end})
end
-- SOLEMN: Counter Trap. When a monster would be Summoned: pay half your LP; negate the Summon, and if you do, destroy it
function C03.SOLEMN(c)
  fx3(c,EFFECT_TYPE_ACTIVATE,SUMMONING,{
    cond=function() return Duel.GetCurrentChain()==0 end,
    cost=function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return true end Duel.PayLPCost(tp,Duel.GetLP(tp)//2) end,
    op=function(e,tp,eg) Duel.NegateSummon(eg) Duel.Destroy(eg,REASON_EFFECT) end})
end
-- SYN6: Synchro. 1 Tuner + 1 or more non-Tuners. Their Levels add up to its own.
function C03.SYN6(c)
  c:EnableReviveLimit()
  local function level(m,sc) return m:GetSynchroLevel(sc) end
  local function pool(sc,tp)
    return Duel.GetMatchingGroup(function(m) return m:IsFaceup() and m:IsCanBeSynchroMaterial(sc) end,tp,LOCATION_MZONE,0,nil)
  end
  -- Can the non-Tuners of g, without the cards in skip, add exactly "need" Levels?
  local function reach(g,skip,need,sc)
    return need>0 and g:Filter(function(m) return not m:IsType(TYPE_TUNER) end,skip):CheckWithSumEqual(level,need,1,99,sc)
  end
  local function tuner(t,g,sc,tp)
    return t:IsType(TYPE_TUNER) and Duel.GetLocationCountFromEx(tp,tp,t,sc)>0 and reach(g,t,sc:GetLevel()-level(t,sc),sc)
  end
  local e=Effect.CreateEffect(c)
  e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_SPSUMMON_PROC) e:SetRange(LOCATION_EXTRA)
  e:SetProperty(EFFECT_FLAG_UNCOPYABLE+EFFECT_FLAG_CANNOT_DISABLE) e:SetValue(SUMMON_TYPE_SYNCHRO)
  e:SetCondition(function(e,sc,must,only)
    if sc==nil then return true end
    if must or only then return false end
    local tp=sc:GetControler()
    local g=pool(sc,tp)
    return g:IsExists(tuner,1,nil,g,sc,tp)
  end)
  e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk,sc)
    local g=pool(sc,tp)
    local mats=g:FilterSelect(tp,tuner,1,1,nil,g,sc,tp)
    if #mats==0 then return false end
    local need=sc:GetLevel()-level(mats:GetFirst(),sc)
    while need>0 do
      -- one non-Tuner at a time, only those that still let the rest reach the Level
      local m=g:FilterSelect(tp,function(m)
        local left=need-level(m,sc)
        return not m:IsType(TYPE_TUNER) and (left==0 or reach(g,mats+m,left,sc))
      end,1,1,mats):GetFirst()
      if not m then return false end
      mats:AddCard(m) need=need-level(m,sc)
    end
    e:SetLabelObject(mats)
    return true
  end)
  e:SetOperation(function(e,tp,eg,ep,ev,re,r,rp,sc)
    local mats=e:GetLabelObject()
    sc:SetMaterial(mats)
    Duel.SendtoGrave(mats,REASON_MATERIAL+REASON_SYNCHRO)
  end)
  c:RegisterEffect(e)
end`;
const pool3: Record<string, [type: number, level: number, atk: number, def: number]> = {
  V3: [N, 3, 1000, 1000], V4: [N, 4, 1500, 1200], T2: [N | 0x1000, 2, 500, 500],
  SYN6: [0x2001, 6, 2300, 1600], GYIF: [E, 4, 1000, 1000],
  REVIVE: [SPELL, 0, 0, 0], WIPE: [SPELL, 0, 0, 0], TORRENT: [TRAP, 0, 0, 0], TRAPHOLE: [TRAP, 0, 0, 0],
  NOPE: [COUNTER, 0, 0, 0], SOLEMN: [COUNTER, 0, 0, 0],
};
const names3 = Object.keys(pool3);
const code3 = (name: string) => 99030301 + names3.indexOf(name);
const name3 = (c: number) => names3[c - 99030301];
const cards3: CardData[] = names3.map(name => {
  const [type, level, atk, def] = pool3[name];
  return { code: code3(name), type, level, atk, def };
});
// Quái thường (0x10) không có script; lá nào khác thì gọi hàm cùng tên trong lib3.
const scripts3: Scripts = Object.fromEntries(names3.filter(n => !(pool3[n][0] & 0x10)).map(n =>
  [`c${code3(n)}.lua`, `local s=self_table function s.initial_effect(c) C03.${n}(c) end`]));

const idle3: Record<string, number> = { summon: 0, special: 1, flip: 2, set: 3, use: 5, end: 7 };
const said3: Record<number, string> = { 54: 'set', 60: 'summon', 61: 'summoned', 62: 'special', 63: 'special-summoned', 64: 'flip', 65: 'flip-summoned' };
/** Hai danh sách của câu hỏi lúc rảnh mà wire.ts bỏ qua: quái đổi thế được (quái úp thì là Flip Summon) và quái úp xuống được. */
function idleLists3(data: Uint8Array) {
  const read = new Reader(data);
  read.skip(1);
  const list = (rest: number) => read.list(4 + rest, () => { const c = read.u32(); read.skip(rest); return c; });
  list(6); list(6);
  return [list(3), list(6)] as const;
}

/**
 * Như play() của rules.test.ts, cho các lá của pool3. Biết thêm "0 set V4" (Normal Set), "0 flip V4" (Flip Summon) và "0 pick V4".
 * Mỗi lần lõi hỏi một ghế, ghế đó làm việc đầu tiên trong danh sách mà nó làm được ngay; không còn việc nào làm được lúc rảnh thì dừng.
 * Kể lại nhiều hơn play(): mắt xích bị vô hiệu, tin úp và triệu hồi, ai rút trước, lá từng được mời kích, và các lá từng được đưa ra để chọn.
 */
function play3(puts: Put[], wants: Want[]) {
  for (const word of wants.flatMap(w => w.split(' ').slice(2))) {
    if (/^[A-Z]/.test(word) && !(word in pool3)) throw new Error('Không có lá mẫu ' + word);
  }
  const used: Record<string, number> = {};
  const placements: Placement[] = [0, 1].flatMap(p => deckPlacements(p as Player, Array(20).fill(code3('V3'))));
  for (const put of puts) {
    const [p, spot, name, at] = put.split(' ');
    const [loc, pos] = spots[spot as Spot];
    const key = p + loc;
    const slot = at ? Number(at) : used[key] ?? 0;
    used[key] = slot + 1;
    placements.push({ code: code3(name), player: Number(p) as Player, location: loc, slot, position: pos });
  }
  const duel = core.duel({ seed: 5, cards: cards3, placements, opening: 0, preload: { ...rules, 'c03.lua': lib3 }, scripts: scripts3 });
  const todo = [...wants];
  const chains: string[] = [], solved: string[] = [], negated: string[] = [], events: string[] = [], draws: number[] = [];
  const asked: string[][] = [];
  const offered = [new Set<string>(), new Set<string>()];
  let links: string[] = [];
  let main = false;
  /** Việc đầu tiên trong danh sách mà ghế này làm được ngay: động từ và vị trí của lá trong danh sách lõi đưa. */
  const wish = (p: Player, can: Record<string, readonly number[]>): [string, number] | undefined => {
    for (const [i, want] of todo.entries()) {
      const [seat, verb, name, when, other] = want.split(' ');
      if (Number(seat) !== p || !can[verb]) continue;
      if (when === '>' && !solved.includes(other) || when === '@' && links.at(-1)?.slice(1) !== other) continue;
      const at = name ? can[verb].indexOf(code3(name)) : 0;
      if (at < 0) continue;
      todo.splice(i, 1);
      return [verb, at];
    }
  };
  try {
    for (let i = 0; i < 400; i++) {
      const step = duel.step();
      for (const { kind, data } of step.events) {
        const read = new Reader(data);
        if (kind === 41) main ||= read.u16() === 4;
        if (kind === 70) { const n = name3(read.u32()); links.push(read.u8() + n); }
        if (kind === 73) solved.push(links[read.u8() - 1].slice(1));
        if (kind === 74) { chains.push(links.join(' ')); links = []; }
        if (kind === 75) negated.push(links[read.u8() - 1].slice(1));
        if (kind === 90) draws.push(read.u8());
        if (said3[kind]) events.push(said3[kind] + (data.length ? ' ' + name3(read.u32()) : ''));
      }
      if (step.status === 'ended') break;
      const ask = step.prompt;
      if (!ask) continue;
      const p = ask.player;
      const codes = (list: readonly { code: number }[]) => list.map(c => c.code);
      if (ask.kind === 'idle' || ask.kind === 'chain') for (const c of ask.activate) offered[p].add(name3(c.code));
      if (ask.kind === 'yesNo' && ask.code !== undefined) offered[p].add(name3(ask.code));
      if (ask.kind === 'idle') {
        const [flip, set] = idleLists3(step.events.at(-1)!.data);
        const got = wish(p, { summon: codes(ask.summon), special: codes(ask.special), flip, set, use: codes(ask.activate), end: [] });
        if (!got) break;
        duel.respond(command(idle3[got[0]], got[1]));
      } else if (ask.kind === 'chain') {
        const got = main ? wish(p, { use: codes(ask.activate) }) : undefined; // Chưa tới chặng chính thì chưa làm gì.
        duel.respond(integers(got ? got[1] : ask.forced ? 0 : -1));
      } else if (ask.kind === 'yesNo') {
        duel.respond(integers(ask.code === undefined || wish(p, { use: [ask.code] }) ? 1 : 0));
      } else if (ask.kind === 'card') {
        asked.push(codes(ask.cards).map(name3));
        const got = wish(p, { pick: codes(ask.cards) });
        duel.respond(got ? selectCards(got[1]) : basicAnswer(ask));
      } else if (ask.kind === 'battle') break;
      else duel.respond(basicAnswer(ask));
    }
    const field = duel.field();
    const seats = [0, 1] as const;
    const at = (p: Player, loc: number, n: number) =>
      Array.from({ length: n }, (_, i) => duel.card(p, loc, i)).flatMap(c => c ? [name3(c.code)] : []).sort();
    return {
      chains, negated, events, draws, asked, refused: todo, offered: offered.map(s => [...s].sort()),
      lp: field.map(s => s.lp), hand: field.map(s => s.hand),
      units: seats.map(p => at(p, location.monster, 7)), grave: seats.map(p => at(p, location.grave, field[p].grave)),
    };
  } finally { duel.close(); }
}

test('T035: lá phép gọi quái bị vô hiệu thì quái nằm yên dưới mộ', () => {
  const r = play3(['0 hand REVIVE', '0 grave V4', '1 set NOPE'], ['0 use REVIVE', '1 use NOPE @ REVIVE']);
  expect([r.chains, r.negated, r.grave[0], r.units[0], r.events, r.refused]).toEqual([['0REVIVE 1NOPE'], ['REVIVE'], ['REVIVE', 'V4'], [], [], []]);
});
test('T036: úp quái không phải là triệu hồi, không bẫy nào đáp được', () => {
  const start: Put[] = ['0 hand V4', '1 set TORRENT', '1 set TRAPHOLE'];
  // Chơi tiếp tới hết lượt: suốt lượt đó hai bẫy không lần nào được mời.
  const r = play3(start, ['0 set V4', '1 use TORRENT', '1 use TRAPHOLE', '0 end']);
  expect([r.events, r.chains, r.offered[1], r.refused]).toEqual([['set V4'], [], [], ['1 use TORRENT', '1 use TRAPHOLE']]);
  // Đối chứng: cũng thế bài ấy mà gọi thường thì cả hai bẫy đều được mời.
  expect(play3(start, ['0 summon V4']).offered[1]).toEqual(['TORRENT', 'TRAPHOLE']);
});
test('T037: lật gọi vẫn sập bẫy, và không tốn lượt gọi thường', () => {
  const r = play3(['0 hand V3', '0 down V4', '1 set TRAPHOLE'], ['0 flip V4', '1 use TRAPHOLE', '0 summon V3']);
  expect([r.events, r.chains, r.grave[0], r.units[0], r.refused])
    .toEqual([['flip V4', 'flip-summoned', 'summon V3', 'summoned'], ['1TRAPHOLE'], ['V4'], ['V3'], []]);
  // Đối chứng cho FLIP-4: quái vừa úp trong lượt này thì lõi chưa cho lật gọi.
  expect(play3(['0 hand V4'], ['0 set V4', '0 flip V4']).refused).toEqual(['0 flip V4']);
});
test('T038: lần gọi Synchro bị vô hiệu thì quái đó không hồi sinh được', () => {
  const start: Put[] = ['0 unit T2', '0 unit V4', '0 extra SYN6', '0 hand REVIVE', '1 set SOLEMN'];
  const a = play3(start, ['0 special SYN6', '1 use SOLEMN']);
  expect([a.chains, a.events, a.lp[1], a.grave[0], a.units[0]]).toEqual([['1SOLEMN'], ['special SYN6'], 4000, ['SYN6', 'T2', 'V4'], []]);
  // Lõi chỉ đưa ra các lá chọn được làm mục tiêu: SYN6 không có trong đó.
  const b = play3(start, ['0 special SYN6', '1 use SOLEMN', '0 use REVIVE', '0 pick SYN6']);
  expect([b.chains, [...b.asked.at(-1)!].sort(), b.refused]).toEqual([['1SOLEMN', '0REVIVE'], ['T2', 'V4'], ['0 pick SYN6']]);
  // Đối chứng: gọi trót lọt rồi mới bị phá thì REVIVE chọn được SYN6.
  const c = play3([...start, '0 hand WIPE'], ['0 special SYN6', '0 use WIPE', '0 use REVIVE', '0 pick SYN6']);
  expect([c.chains, c.units[0], c.refused]).toEqual([['0WIPE', '0REVIVE'], ['SYN6'], []]);
});
test('T042: hai hiệu ứng "nếu" cùng lúc vào một chuỗi mới, người đang lượt là mắt xích 1', () => {
  const r = play3(['0 unit GYIF', '1 unit GYIF', '0 hand WIPE'], ['0 use WIPE', '0 use GYIF', '1 use GYIF']);
  expect([r.chains, r.draws, r.hand]).toEqual([['0WIPE', '0GYIF 1GYIF'], [1, 0], [1, 1]]);
  // Đối chứng: sang lượt của P1 thì thứ tự đảo lại, tức là theo người đang lượt chứ không theo ghế. Lá rút đầu tiên là lá rút đầu lượt của P1.
  const next = play3(['0 unit GYIF', '1 unit GYIF', '1 hand WIPE'], ['0 end', '1 use WIPE', '1 use GYIF', '0 use GYIF']);
  expect([next.chains, next.draws]).toEqual([['1WIPE', '1GYIF 0GYIF'], [1, 0, 1]]);
});
// rules.test.ts đã soi T033 và T034, nhưng SOLEMN ở đó không tốn điểm và REVIVE ở đó không chọn mục tiêu. Đây là phần còn thiếu, với lá đúng chữ.
test('T033, T034: SOLEMN trả nửa điểm, không có tin "đã gọi"; gọi bằng hiệu ứng thì SOLEMN không được mời', () => {
  const a = play3(['0 hand V4', '0 hand V3', '1 set SOLEMN'], ['0 summon V4', '1 use SOLEMN', '0 summon V3']);
  expect([a.lp[1], a.grave[0], a.events, a.refused]).toEqual([4000, ['V4'], ['summon V4'], ['0 summon V3']]);
  const b = play3(['0 hand REVIVE', '0 grave V4', '1 set SOLEMN'], ['0 use REVIVE', '1 use SOLEMN']);
  expect([b.units[0], b.events, b.offered[1], b.refused]).toEqual([['V4'], ['special V4', 'special-summoned'], [], ['1 use SOLEMN']]);
});
test('probe', () => {
  console.log(JSON.stringify(play3(['0 hand REVIVE', '0 grave V4', '1 set TORRENT', '1 set SOLEMN'], ['0 use REVIVE', '1 use SOLEMN', '1 use TORRENT'])));
  console.log(JSON.stringify(play3(['0 down V4', '1 set SOLEMN'], ['0 flip V4', '1 use SOLEMN'])));
});
