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

// Nhóm "Rows added after the design review, first half": T141-T152 trong docs/rust/LUAT-DAC-TA.md.
// Kết quả mong đợi của mỗi phép thử là kết quả ghi trong hợp đồng; phép thử hỏng là chỗ ocgcore làm khác.
// T143 đã có ở rules.test.ts. T144 ở đó chỉ là một dòng chú thích và T145 mới so một vế, nên hai dòng này được so lại ở đây.

/** Tên hằng lấy từ effect_constants.h và ocgapi_constants.h của bản ocgcore đã ghim; RESETS_STANDARD và SUMMON_TYPE_SYNCHRO theo constant.lua của EDOPro. */
const luaMore = () => `
EFFECT_TYPE_SINGLE,EFFECT_TYPE_FIELD,EFFECT_TYPE_EQUIP,EFFECT_TYPE_ACTIVATE=0x1,0x2,0x4,0x10
EFFECT_TYPE_IGNITION,EFFECT_TYPE_TRIGGER_O,EFFECT_TYPE_QUICK_O,EFFECT_TYPE_TRIGGER_F,EFFECT_TYPE_CONTINUOUS=0x40,0x80,0x100,0x200,0x800
EFFECT_FLAG_CARD_TARGET,EFFECT_FLAG_CANNOT_DISABLE,EFFECT_FLAG_DAMAGE_STEP,EFFECT_FLAG_DELAY=0x10,0x400,0x4000,0x10000
EFFECT_FLAG_UNCOPYABLE,EFFECT_FLAG_CONTINUOUS_TARGET=0x40000,0x8000000
EFFECT_DISABLE,EFFECT_DISABLE_EFFECT,EFFECT_SPSUMMON_PROC,EFFECT_EQUIP_LIMIT,EFFECT_UPDATE_ATTACK,EFFECT_SET_ATTACK_FINAL=2,8,34,76,100,102
EVENT_FREE_CHAIN,EVENT_REMOVE,EVENT_TO_HAND,EVENT_DESTROYED,EVENT_SUMMON_SUCCESS,EVENT_SPSUMMON_SUCCESS,EVENT_PHASE=1002,1011,1012,1029,1100,1102,0x1000
LOCATION_HAND,LOCATION_MZONE,LOCATION_EXTRA=0x2,0x4,0x40
POS_FACEUP_ATTACK,POS_FACEUP,POS_FACEDOWN_DEFENSE=0x1,0x5,0x8
REASON_TEMPORARY,REASON_MATERIAL,REASON_EFFECT,REASON_COST,REASON_SYNCHRO=0x4,0x8,0x40,0x80,0x80000
PHASE_END,PLAYER_NONE,TYPE_TUNER,SUMMON_TYPE_SYNCHRO=0x200,2,0x1000,0x46000000
RESET_PHASE,RESET_EVENT,RESET_TURN_SET,RESETS_STANDARD=0x40000000,0x1000,0x20000,0x1fe0000
ID={${names.map(n => `${n}=${code(n)}`).join(',')}}

-- Một hiệu ứng từ bảng. draw=n là "rút n lá": chỉ kích hoạt được khi còn rút được.
function ef(c,t)
  local e=Effect.CreateEffect(c) e:SetType(t.type)
  if t.code then e:SetCode(t.code) end
  if t.prop then e:SetProperty(t.prop) end
  if t.range then e:SetRange(t.range) end
  if t.limit then e:SetCountLimit(t.limit) end
  if t.cond then e:SetCondition(t.cond) end
  if t.cost then e:SetCost(t.cost) end
  if t.tg then e:SetTarget(t.tg) end
  if t.op then e:SetOperation(t.op) end
  if t.value then e:SetValue(t.value) end
  if t.draw then
    e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return Duel.IsPlayerCanDraw(tp,t.draw) end end)
    e:SetOperation(function(e,tp) Duel.Draw(tp,t.draw,REASON_EFFECT) end)
  end
  c:RegisterEffect(e)
end
-- "Chọn 1 quái thoả f": s là khu của mình, o là khu của đối thủ.
function pick1(f,s,o)
  return function(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
    if chkc then return chkc:IsLocation(LOCATION_MZONE) and f(chkc) and (chkc:IsControler(tp) and s>0 or chkc:IsControler(1-tp) and o>0) end
    if chk==0 then return Duel.IsExistingTarget(f,tp,s,o,1,nil) end
    Duel.SelectTarget(tp,f,tp,s,o,1,1,nil)
  end
end
-- Mục tiêu của hiệu ứng đang giải, nếu nó còn đó (và còn ngửa khi chữ trên lá đòi "quái ngửa").
function target(e,faceup)
  local tc=Duel.GetFirstTarget()
  if tc and tc:IsRelateToEffect(e) and (not faceup or tc:IsFaceup()) then return tc end
end
-- Hiệu ứng bám vào tc "tới cuối lượt này".
function untilEnd(e,tc,code,value)
  local e1=Effect.CreateEffect(e:GetHandler()) e1:SetType(EFFECT_TYPE_SINGLE) e1:SetCode(code)
  if value then e1:SetValue(value) end
  e1:SetReset(RESET_EVENT+RESETS_STANDARD+RESET_PHASE+PHASE_END) tc:RegisterEffect(e1)
end
-- Triệu hồi Synchro. shortcut: chỉ nhận đúng 1 Tuner + 1 quái không phải Tuner và tự lấy cặp đầu tiên hợp lệ; thêm bước chọn khi phép thử cần nhiều nguyên liệu hơn.
function synchro(c)
  c:EnableReviveLimit()
  local function fits(b,a,sc,tp)
    return not b:IsType(TYPE_TUNER) and b:IsCanBeSynchroMaterial(sc,a) and a:GetSynchroLevel(sc)+b:GetSynchroLevel(sc)==sc:GetLevel()
      and Duel.GetLocationCountFromEx(tp,tp,Group.FromCards(a,b),sc)>0
  end
  local function tuner(a,g,sc,tp) return a:IsType(TYPE_TUNER) and a:IsCanBeSynchroMaterial(sc) and g:IsExists(fits,1,a,a,sc,tp) end
  local function pair(sc,tp)
    local g=Duel.GetMatchingGroup(Card.IsFaceup,tp,LOCATION_MZONE,0,nil)
    local a=g:Filter(tuner,nil,g,sc,tp):GetFirst()
    return a and Group.FromCards(a,g:Filter(fits,a,a,sc,tp):GetFirst())
  end
  ef(c,{type=EFFECT_TYPE_FIELD,code=EFFECT_SPSUMMON_PROC,prop=EFFECT_FLAG_UNCOPYABLE+EFFECT_FLAG_CANNOT_DISABLE,range=LOCATION_EXTRA,value=SUMMON_TYPE_SYNCHRO,
    cond=function(e,sc) return sc==nil or pair(sc,sc:GetControler())~=nil end,
    op=function(e,tp,eg,ep,ev,re,r,rp,sc) local m=pair(sc,tp) sc:SetMaterial(m) Duel.SendtoGrave(m,REASON_MATERIAL+REASON_SYNCHRO) end})
end`;
const QUICK = 0x10002, EQUIP = 0x40002;
const act = (more: string) => `ef(c,{type=EFFECT_TYPE_ACTIVATE,code=EVENT_FREE_CHAIN,${more}})`;
const more: typeof pool = {
  V2: [N, 2, 800, 800], T2: [0x1011, 2, 500, 500],
  // T141: "Nếu được gọi: loại bỏ lá này" và "Nếu bị loại bỏ: gọi đặc biệt lá này ở thế công", cả hai bắt buộc.
  XLOOP: [E, 4, 1500, 1000, `
    local out=function(e) local c=e:GetHandler() if c:IsRelateToEffect(e) then Duel.Remove(c,POS_FACEUP,REASON_EFFECT) end end
    ef(c,{type=EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_F,code=EVENT_SUMMON_SUCCESS,op=out})
    ef(c,{type=EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_F,code=EVENT_SPSUMMON_SUCCESS,op=out})
    ef(c,{type=EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_F,code=EVENT_REMOVE,op=function(e,tp) local c=e:GetHandler()
      if c:IsRelateToEffect(e) then Duel.SpecialSummon(c,0,tp,tp,false,false,POS_FACEUP_ATTACK) end end})`],
  // T142: "Trong End Phase: bạn có thể rút 1" và "Trong End Phase: hồi 300" (bắt buộc). Lá thật có hiệu ứng theo chặng đều kèm "mỗi lượt một lần" (limit=1), không thì ocgcore hỏi mãi.
  XENDMAY: [E, 4, 1500, 1000, `ef(c,{type=EFFECT_TYPE_FIELD+EFFECT_TYPE_TRIGGER_O,code=EVENT_PHASE+PHASE_END,range=LOCATION_MZONE,limit=1,draw=1})`],
  XENDMUST: [E, 4, 1500, 1000, `ef(c,{type=EFFECT_TYPE_FIELD+EFFECT_TYPE_TRIGGER_F,code=EVENT_PHASE+PHASE_END,range=LOCATION_MZONE,limit=1,
    op=function(e,tp) Duel.Recover(tp,300,REASON_EFFECT) end})`],
  // T144, T145: HANDWATCH, IGN và MUST4 của mục 21.1. HANDWATCH và IGN của rules.test.ts thiếu bước kiểm "gọi đặc biệt được không" và "một lần mỗi lượt".
  XHAND: [E, 4, 1000, 1000, `ef(c,{type=EFFECT_TYPE_FIELD+EFFECT_TYPE_TRIGGER_O,code=EVENT_SUMMON_SUCCESS,range=LOCATION_HAND,
    tg=function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return Duel.GetLocationCount(tp,LOCATION_MZONE)>0 and e:GetHandler():IsCanBeSpecialSummoned(e,0,tp,false,false) end end,
    op=function(e,tp) local c=e:GetHandler() if c:IsRelateToEffect(e) then Duel.SpecialSummon(c,0,tp,tp,false,false,POS_FACEUP) end end})`],
  XIGN: [E, 4, 1400, 1000, `ef(c,{type=EFFECT_TYPE_IGNITION,range=LOCATION_MZONE,limit=1,op=function(e,tp) Duel.Recover(tp,500,REASON_EFFECT) end})`],
  MUST4: [E, 4, 1200, 1200, `for _,code in ipairs({EVENT_SUMMON_SUCCESS,EVENT_SPSUMMON_SUCCESS}) do
    ef(c,{type=EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_F,code=code,op=function(e,tp) Duel.Recover(tp,300,REASON_EFFECT) end}) end`],
  // T146: "Hiến tế lá này; rút 2" và VEIL của mục 21.1. "Vô hiệu hiệu ứng của nó tới cuối lượt" ở lá thật là NegateRelatedChain cùng cặp EFFECT_DISABLE và EFFECT_DISABLE_EFFECT.
  XTRIB: [E, 4, 1500, 1000, `ef(c,{type=EFFECT_TYPE_IGNITION,range=LOCATION_MZONE,draw=2,
    cost=function(e,tp,eg,ep,ev,re,r,rp,chk) local c=e:GetHandler() if chk==0 then return c:IsReleasable() end Duel.Release(c,REASON_COST) end})`],
  VEIL: [E, 1, 0, 0, `ef(c,{type=EFFECT_TYPE_QUICK_O,code=EVENT_FREE_CHAIN,prop=EFFECT_FLAG_CARD_TARGET,range=LOCATION_HAND,
    cond=function(e,tp) return Duel.GetTurnPlayer()~=tp and Duel.IsMainPhase() end,
    cost=function(e,tp,eg,ep,ev,re,r,rp,chk) local c=e:GetHandler() if chk==0 then return c:IsAbleToGraveAsCost() end Duel.SendtoGrave(c,REASON_COST) end,
    tg=pick1(Card.IsFaceup,0,LOCATION_MZONE),
    op=function(e) local tc=target(e,true) if not tc then return end
      Duel.NegateRelatedChain(tc,RESET_TURN_SET) untilEnd(e,tc,EFFECT_DISABLE) untilEnd(e,tc,EFFECT_DISABLE_EFFECT,RESET_TURN_SET) end})`],
  // T147: UP và BOOK của mục 21.1.
  UP: [QUICK, 0, 0, 0, act(`prop=EFFECT_FLAG_CARD_TARGET+EFFECT_FLAG_DAMAGE_STEP,tg=pick1(Card.IsFaceup,LOCATION_MZONE,LOCATION_MZONE),
    op=function(e) local tc=target(e,true) if tc then untilEnd(e,tc,EFFECT_UPDATE_ATTACK,1000) end end`)],
  BOOK: [QUICK, 0, 0, 0, act(`prop=EFFECT_FLAG_CARD_TARGET,tg=pick1(function(c) return c:IsFaceup() and c:IsCanTurnSet() end,LOCATION_MZONE,LOCATION_MZONE),
    op=function(e) local tc=target(e,true) if tc then Duel.ChangePosition(tc,POS_FACEDOWN_DEFENSE) end end`)],
  // T148: TAKE của mục 21.1, HIT "chọn 1 quái trên sân; phá nó", hai lá của dòng T148.
  TAKE: [SPELL, 0, 0, 0, act(`prop=EFFECT_FLAG_CARD_TARGET,tg=pick1(Card.IsControlerCanBeChanged,0,LOCATION_MZONE),
    op=function(e,tp) local tc=target(e) if tc then Duel.GetControl(tc,tp,PHASE_END,1) end end`)],
  HIT: [TRAP, 0, 0, 0, act(`prop=EFFECT_FLAG_CARD_TARGET,tg=pick1(any,LOCATION_MZONE,LOCATION_MZONE),
    op=function(e) local tc=target(e) if tc then Duel.Destroy(tc,REASON_EFFECT) end end`)],
  XREV: [E, 4, 1500, 1000, `ef(c,{type=EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_O,code=EVENT_DESTROYED,prop=EFFECT_FLAG_DELAY,draw=1,
    cond=function(e,tp,eg,ep,ev,re,r,rp) return rp==1-tp and e:GetHandler():IsPreviousControler(tp) end})`],
  XMINE: [E, 4, 1500, 1000, `ef(c,{type=EFFECT_TYPE_FIELD+EFFECT_TYPE_TRIGGER_O,code=EVENT_DESTROYED,prop=EFFECT_FLAG_DELAY,range=LOCATION_MZONE,draw=1,
    cond=function(e,tp,eg) return eg:IsExists(function(c) return c:IsPreviousControler(tp) and c:IsPreviousLocation(LOCATION_MZONE) end,1,nil) end})`],
  // T149: quái Synchro cấp 4, 1 Tuner + quái không phải Tuner.
  SYN4: [0x2001, 4, 1000, 100, 'synchro(c)'],
  // T150: cầm cả XWIN1 và XWIN2 trên tay thì thắng; xét sau khi hiệu ứng đang giải làm xong (EFFECT_FLAG_DELAY).
  XWIN1: [E, 4, 1500, 1000, `ef(c,{type=EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS,code=EVENT_TO_HAND,range=LOCATION_HAND,
    prop=EFFECT_FLAG_UNCOPYABLE+EFFECT_FLAG_CANNOT_DISABLE+EFFECT_FLAG_DELAY,
    op=function(e,tp)
      local has=function(p) local g=Duel.GetFieldGroup(p,LOCATION_HAND,0) return g:IsExists(Card.IsCode,1,nil,ID.XWIN1) and g:IsExists(Card.IsCode,1,nil,ID.XWIN2) end
      local mine,theirs=has(tp),has(1-tp)
      if mine and theirs then Duel.Win(PLAYER_NONE,0x10) elseif mine then Duel.Win(tp,0x10) elseif theirs then Duel.Win(1-tp,0x10) end
    end})`],
  XWIN2: [N, 4, 1500, 1000],
  SHARE: [SPELL, 0, 0, 0, act(`op=function(e,tp) Duel.Draw(tp,1,REASON_EFFECT) Duel.Draw(1-tp,1,REASON_EFFECT) end`)],
  // T151, T152: EQ và BLINK của mục 21.1, XHALVE "chọn 1 quái ngửa; công của nó giảm một nửa tới cuối lượt này".
  EQ: [EQUIP, 0, 0, 0, act(`prop=EFFECT_FLAG_CARD_TARGET+EFFECT_FLAG_CONTINUOUS_TARGET,tg=pick1(Card.IsFaceup,LOCATION_MZONE,LOCATION_MZONE),
    op=function(e,tp) local c,tc=e:GetHandler(),target(e,true) if tc and c:IsRelateToEffect(e) then Duel.Equip(tp,c,tc) end end`) + `
    ef(c,{type=EFFECT_TYPE_EQUIP,code=EFFECT_UPDATE_ATTACK,value=700})
    ef(c,{type=EFFECT_TYPE_SINGLE,code=EFFECT_EQUIP_LIMIT,prop=EFFECT_FLAG_CANNOT_DISABLE,value=1})`],
  BLINK: [QUICK, 0, 0, 0, act(`prop=EFFECT_FLAG_CARD_TARGET,tg=pick1(Card.IsAbleToRemove,LOCATION_MZONE,LOCATION_MZONE),
    op=function(e) local tc=target(e)
      if tc and Duel.Remove(tc,POS_FACEUP,REASON_EFFECT+REASON_TEMPORARY)>0 then Duel.BreakEffect() Duel.ReturnToField(tc) end end`)],
  XHALVE: [QUICK, 0, 0, 0, act(`prop=EFFECT_FLAG_CARD_TARGET,tg=pick1(Card.IsFaceup,LOCATION_MZONE,LOCATION_MZONE),
    op=function(e) local tc=target(e,true) if tc then untilEnd(e,tc,EFFECT_SET_ATTACK_FINAL,math.ceil(tc:GetAttack()/2)) end end`)],
};
// Nối thẻ của nhóm này vào kho thẻ đã chép ở trên, cùng cách đánh mã.
for (const [name, [type, level, atk, def, script]] of Object.entries(more)) {
  if (name in pool) throw new Error('Trùng tên thẻ ' + name);
  names.push(name);
  cards.push({ code: code(name), type, level, atk, def });
  if (script) (scripts as Record<string, string>)[`c${code(name)}.lua`] = `local s=self_table function s.initial_effect(c) ${script} end`;
}

const spotsMore = { ...spots, deck: [location.deck, position.set] } as const;
/** Như Put, thêm "0 deck X": đặt X lên đầu bộ bài (lá đặt sau nằm trên). */
type PutMore = Put | `${Player} deck ${string}`;
/** Danh sách "đổi thế" của câu hỏi lúc rảnh, mà wire.ts bỏ qua: bố cục theo playerop.cpp của bản đã ghim. */
function flippable(data: Uint8Array): number[] {
  const r = new Reader(data);
  r.skip(1);
  for (let i = 0; i < 2; i++) r.list(10, () => r.skip(10));
  return r.list(7, () => { const c = r.u32(); r.skip(3); return c; });
}

/**
 * Như play() của rules.test.ts, thêm: bài đặt sẵn trên đầu bộ bài, số lá chia đầu ván, việc "0 flip V4" (lật gọi),
 * nhật ký mọi câu hỏi ("1? chain! X" là bắt buộc phải chọn, không được nhường) xen với lượt rút và kết quả ván,
 * mắt xích bị vô hiệu, lá bị phá, và công cùng thế của từng quái lúc dừng.
 */
function run(puts: PutMore[], wants: Want[], opening = 0, steps = 400) {
  const used: Record<string, number> = {};
  const placements: Placement[] = [0, 1].flatMap(p => deckPlacements(p as Player, Array(20).fill(code('V3'))));
  for (const put of puts) {
    const [p, spot, name, at] = put.split(' ');
    const [loc, pos] = spotsMore[spot as keyof typeof spotsMore];
    const key = p + loc;
    const slot = spot === 'deck' ? 0 : at ? Number(at) : used[key] ?? 0;
    used[key] = slot + 1;
    placements.push({ code: code(name), player: Number(p) as Player, location: loc, slot, position: pos });
  }
  const duel = core.duel({ seed: 5, cards, placements, opening, preload: { ...rules, 'helper.lua': helper, 'more.lua': luaMore() }, scripts });
  const todo = [...wants];
  const chains: string[] = [];
  const solved: string[] = [];
  const off: string[] = [];
  const destroyed: string[] = [];
  const log: string[] = [];
  let links: string[] = [];
  let winner: number | undefined;
  let main = false;
  let over = false;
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
    for (let i = 0; i < steps; i++) {
      const step = duel.step();
      for (const { kind, data } of step.events) {
        const read = new Reader(data);
        if (kind === 41) main ||= read.u16() === 4;
        if (kind === 5) log.push('win ' + (winner = read.u8()));
        if (kind === 90) log.push('draw ' + read.u8());
        if (kind === 70) { const n = nameOf(read.u32()); links.push(read.u8() + n); }
        if (kind === 73) solved.push(links[read.u8() - 1].slice(1));
        if (kind === 75 || kind === 76) off.push(links[read.u8() - 1]);
        if (kind === 74) { chains.push(links.join(' ')); links = []; }
        // MSG_MOVE: mã thẻ, nơi đi và nơi đến (mỗi nơi 10 byte), lý do; bit 1 của lý do là "bị phá".
        if (kind === 50) { const n = nameOf(read.u32()); read.skip(20); if (read.u32() & 1) destroyed.push(n); }
      }
      if (step.status === 'ended') { over = true; break; }
      const ask = step.prompt;
      if (!ask) continue;
      const p = ask.player;
      const codes = (list: readonly { code: number }[]) => list.map(c => c.code);
      const said = (what: string, list: readonly { code: number }[] = []) => log.push([p + '?', what, ...codes(list).map(nameOf)].join(' '));
      if (ask.kind === 'idle') {
        said('idle');
        let go: [number, number] | undefined;
        const flips = flippable(step.events.at(-1)!.data);
        for (const [verb, n, list] of [['summon', 0, codes(ask.summon)], ['special', 1, codes(ask.special)], ['flip', 2, flips], ['use', 5, codes(ask.activate)]] as const) {
          const at = go || !list.length ? -1 : wish(p, verb, list);
          if (at >= 0) go = [n, at];
        }
        if (go) duel.respond(command(go[0], go[1]));
        else if (ask.battle && wish(p, 'battle', []) === 0) duel.respond(command(6));
        else if (wish(p, 'end', []) === 0) duel.respond(command(7));
        else break;
      } else if (ask.kind === 'chain') {
        said(ask.forced ? 'chain!' : 'chain', ask.activate);
        if (!main) { duel.respond(integers(ask.forced ? 0 : -1)); continue; }
        const at = ask.activate.length ? wish(p, 'use', codes(ask.activate)) : -1;
        duel.respond(integers(at < 0 && ask.forced ? 0 : at));
      } else if (ask.kind === 'yesNo') {
        said('yesNo', ask.code === undefined ? [] : [{ code: ask.code }]);
        duel.respond(integers(ask.code === undefined || wish(p, 'use', [ask.code]) === 0 ? 1 : 0));
      } else if (ask.kind === 'card') {
        said('card', ask.cards);
        const at = wish(p, 'pick', codes(ask.cards));
        duel.respond(at < 0 ? basicAnswer(ask) : selectCards(at));
      } else {
        said(ask.kind);
        duel.respond(basicAnswer(ask));
      }
    }
    const field = duel.field();
    const seen: Record<string, { atk: number; pos: number }> = {};
    field.forEach((side, p) => side.monsters.forEach((m, slot) => {
      const c = m && duel.card(p as Player, location.monster, slot);
      if (c) seen[p + nameOf(c.code)] = { atk: c.attack, pos: c.position };
    }));
    return {
      chains, off, destroyed, log, winner, over, seen, refused: todo,
      lp: field.map(s => s.lp), hand: field.map(s => s.hand), grave: field.map(s => s.grave),
      units: field.map(s => s.monsters.filter(Boolean).length),
    };
  } finally { duel.close(); }
}

// T141 không so được: việc tự dừng ván là chốt kỹ thuật của lõi Rust (SET-7, quyết định của dự án); ocgcore không có chốt nào như vậy.
// Phép thử chỉ giữ phần so được: ở ocgcore thế này cũng là vòng lặp bắt buộc không ai thắng, và đi lại thì y hệt.
test('T141 (chỉ phần so được): vòng lặp bắt buộc chạy mãi, không ai thắng, đi lại vẫn y hệt', () => {
  const loop = () => run(['0 unit V4', '0 unit V4', '0 unit V4', '0 unit V4', '0 hand XLOOP'], ['0 summon XLOOP'], 0, 2000);
  const r = loop();
  expect([r.winner, r.over, r.refused, new Set(r.chains)]).toEqual([undefined, false, [], new Set(['0XLOOP'])]);
  expect(r.chains.length).toBeGreaterThan(100);
  expect(loop().log).toEqual(r.log);
});

const endPhase = (...p0: Want[]) => run(['0 unit XENDMAY', '1 unit XENDMUST'], ['0 end', ...p0]);
test('T142: XENDMUST mở chuỗi riêng; sau đó XENDMAY vẫn dùng được, một lần, ở chuỗi khác', () => {
  const r = endPhase('0 use XENDMAY > XENDMUST', '0 use XENDMAY > XENDMAY');
  expect([r.chains, r.lp[1], r.hand[0], r.refused]).toEqual([['1XENDMUST', '0XENDMAY'], 8300, 1, ['0 use XENDMAY > XENDMAY']]);
  // Không đáp được vào XENDMUST bằng XENDMAY: hiệu ứng theo chặng chỉ mở chuỗi (TURN-16).
  const reply = endPhase('0 use XENDMAY @ XENDMUST');
  expect([reply.chains, reply.refused]).toEqual([['1XENDMUST'], ['0 use XENDMAY @ XENDMUST']]);
});
// Chỗ ocgcore KHÁC hợp đồng, để hỏng. TURN-6 và câu trả lời chính thức DB 11533: P1 còn hiệu ứng bắt buộc vẫn được nhường quyền,
// P0 lại được quyết lần nữa, và chỉ khi cả hai đã nhường thì P1 mới bị buộc. ocgcore hỏi P1 bằng câu bắt buộc ngay sau lần nhường
// đầu của P0 (PhaseEvent trong processor.cpp); trả lời "nhường" (-1) cho câu đó thì bị từ chối bằng MSG_RETRY.
// ocgcore bắt dùng ngay hiệu ứng bắt buộc của End Phase, bản luật cho nhường một vòng.
test.fails('T142: P1 được nhường quyền, chỉ bị buộc dùng XENDMUST khi cả hai đã nhường', () => {
  const asked = endPhase('0 use XENDMAY > XENDMUST').log.filter(line => line.includes('XEND')).map(line => line.replace('yesNo', 'chain'));
  expect(asked).toEqual(['0? chain XENDMAY', '1? chain XENDMUST', '0? chain XENDMAY', '1? chain! XENDMUST', '0? chain XENDMAY']);
});

// rules.test.ts ghi T144 là không so được. Thật ra ocgcore tự giữ luật này (check_spself_from_hand_trigger trong field.cpp), miễn là
// hiệu ứng có bước kiểm IsCanBeSpecialSummoned cho chính lá của nó như mọi lá thật; HANDWATCH ở rules.test.ts thiếu bước ấy.
test('T144: mỗi chuỗi, mỗi người chỉ một hiệu ứng kích hoạt tự gọi mình từ tay', () => {
  const r = run(['0 hand V4', '0 hand XHAND', '0 hand XHAND'], ['0 summon V4', '0 use XHAND', '0 use XHAND']);
  expect([r.chains, r.refused, r.hand[0]]).toEqual([['0XHAND'], ['0 use XHAND'], 1]);
  // Giới hạn tính riêng từng người: XHAND của P1 vẫn vào được chuỗi ấy.
  const both = run(['0 hand V4', '0 hand XHAND', '0 hand XHAND', '1 hand XHAND'], ['0 summon V4', '0 use XHAND', '0 use XHAND', '1 use XHAND']);
  expect([both.chains, both.refused]).toEqual([['0XHAND 1XHAND'], ['0 use XHAND']]);
});

// rules.test.ts mới so vế đầu của T145 bằng IGN không có "một lần mỗi lượt". Đây là cả dòng, và cũng là đối chứng cho T146 (a): DRAIN đặt ngửa sẵn có tác dụng.
test('T145: quái bị vô hiệu vẫn kích hoạt, vẫn mất lượt dùng, và không được gì', () => {
  const play = (...puts: PutMore[]) => run([...puts, '0 unit XIGN', '0 hand MUST4'], ['0 use XIGN', '0 use XIGN > XIGN', '0 summon MUST4 > XIGN']);
  const r = play('1 open DRAIN');
  expect([r.chains, r.off, r.lp[0], r.refused]).toEqual([['0XIGN', '0MUST4'], ['0XIGN', '0MUST4'], 8000, ['0 use XIGN > XIGN']]);
  expect(play().lp[0]).toBe(8800);
});

test('T146: quái tự hiến tế làm chi phí thoát DRAIN nhưng không thoát VEIL; chi phí mất ở cả hai', () => {
  const a = run(['1 open DRAIN', '0 unit XTRIB'], ['0 use XTRIB']);
  expect([a.chains, a.off, a.hand[0], a.grave[0], a.units[0]]).toEqual([['0XTRIB'], [], 2, 1, 0]);
  const b = run(['0 unit XTRIB', '0 hand V4', '1 hand VEIL'], ['0 summon V4', '1 use VEIL', '1 pick XTRIB', '0 use XTRIB']);
  expect([b.chains, b.off, b.hand[0], b.grave[0], b.units[0]]).toEqual([['1VEIL', '0XTRIB'], ['0XTRIB'], 0, 1, 1]);
});

test('T147: mục tiêu bị úp trước khi UP giải thì không được cộng; lật lên vẫn là 1500', () => {
  const play = (...then: Want[]) => run(['0 unit V4', '0 hand UP', '1 set BOOK'], ['0 use UP', ...then]);
  expect(play().seen['0V4']).toEqual({ atk: 2500, pos: position.attack });
  const r = play('1 use BOOK @ UP');
  expect([r.chains, r.seen['0V4']]).toEqual([['0UP 1BOOK'], { atk: 1500, pos: position.set }]);
  expect(play('1 use BOOK @ UP', '0 flip V4 > BOOK').seen['0V4']).toEqual({ atk: 1500, pos: position.attack });
});

test('T148: quái đang bị đối thủ giữ mà bị chính chủ phá: XMINE của người giữ được rút, XREV không ai dùng được', () => {
  const r = run(['1 unit XREV', '0 unit XMINE', '0 hand TAKE', '1 set HIT'],
    ['0 use TAKE', '0 pick XREV', '1 use HIT > TAKE', '1 pick XREV', '0 use XMINE', '0 use XREV', '1 use XREV']);
  expect([r.chains, r.hand, r.grave, r.refused]).toEqual([['0TAKE', '1HIT', '0XMINE'], [1, 0], [1, 2], ['0 use XREV', '1 use XREV']]);
  // Đối chứng: XREV đang ở bên chủ mà bị bài đối thủ phá thì dùng được.
  const own = run(['0 unit XREV', '0 hand V4', '1 set HIT'], ['0 summon V4', '1 use HIT', '1 pick XREV', '0 use XREV']);
  expect([own.chains, own.hand[0]]).toEqual([['1HIT', '0XREV'], 1]);
});

test('T149: quái Xyz và quái Link không có cấp để làm nguyên liệu', () => {
  const offered = (name: string, ...puts: PutMore[]) => run(puts, [`0 special ${name}`]).refused.length === 0;
  expect(offered('XYZ4', '0 unit XYZ4', '0 unit V4', '0 extra XYZ4')).toBe(false);
  expect(offered('XYZ4', '0 unit V4', '0 unit V4', '0 extra XYZ4')).toBe(true);
  expect(offered('SYN4', '0 unit LINK2', '0 unit T2', '0 extra SYN4')).toBe(false);
  expect(offered('SYN4', '0 unit V2', '0 unit T2', '0 extra SYN4')).toBe(true);
});

test('T150: đủ bộ thắng thì thắng ngay, chưa ai kịp mở cửa sổ nào; cả hai cùng đủ thì hoà', () => {
  const a = run(['0 hand XWIN1', '0 deck XWIN2'], ['0 end', '1 end']);
  expect([a.winner, a.log.slice(a.log.lastIndexOf('draw 0'))]).toEqual([0, ['draw 0', 'win 0']]);
  // Chia 5 lá đầu ván: ocgcore chia cho P0 trước và xét ngay, lúc ấy P1 còn chưa được chia.
  const b = run(['0 deck V3', '0 deck V3', '0 deck V3', '0 deck XWIN1', '0 deck XWIN2'], [], 5);
  expect([b.winner, b.log]).toEqual([0, ['draw 0', 'win 0']]);
  const c = run(['0 hand XWIN1', '0 deck XWIN2', '1 hand XWIN1', '1 deck XWIN2', '0 hand SHARE'], ['0 use SHARE']);
  expect([c.winner, c.log.slice(-3)]).toEqual([2, ['draw 0', 'draw 1', 'win 2']]);
});

test('T151: quái rời sân rồi quay lại là vật mới: trang bị bị phá, công về 1500', () => {
  const play = (...then: Want[]) => run(['0 unit V4', '0 hand EQ', '1 set BLINK'], ['0 use EQ', ...then]);
  expect(play().seen['0V4'].atk).toBe(2200);
  const r = play('1 use BLINK > EQ');
  expect([r.seen['0V4'], r.destroyed, r.grave]).toEqual([{ atk: 1500, pos: position.attack }, ['EQ'], [1, 1]]);
});

test('T152: "giảm một nửa" chốt số đang có; phần cộng đến sau thì cộng thêm lên trên', () => {
  const atk = (...wants: Want[]) => run(['0 unit V4', '0 hand EQ', '0 hand XHALVE'], wants).seen['0V4'].atk;
  expect(atk('0 use XHALVE', '0 use EQ > XHALVE')).toBe(1450);
  expect(atk('0 use EQ', '0 use XHALVE > EQ')).toBe(1100);
});

// --- T142_v: người kiểm thứ hai. Giữ nguyên phép thử gốc ở trên; phần này tìm lỗi của chính bộ thử. ---
// XENDPROC_v: cùng lời "Trong End Phase: hồi 300" (bắt buộc) nhưng viết như một việc phải làm không mở chuỗi (kiểu ví dụ của DB 11533), để xem lối viết nào cho P1 nhường.
const moreV: typeof pool = {
  XENDPROC_v: [E, 4, 1500, 1000, `ef(c,{type=EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS,code=EVENT_PHASE+PHASE_END,range=LOCATION_MZONE,limit=1,
    op=function(e,tp) Duel.Recover(tp,300,REASON_EFFECT) end})`],
};
for (const [name, [type, level, atk, def, script]] of Object.entries(moreV)) {
  names.push(name);
  cards.push({ code: code(name), type, level, atk, def });
  (scripts as Record<string, string>)[`c${code(name)}.lua`] = `local s=self_table function s.initial_effect(c) ${script} end`;
}
/** End Phase của P0 với XENDMAY (P0) và `must` (P1). P0 luôn nhường; P1 trả lời câu bắt buộc bằng `forcedAnswer` (-1 là thử nhường). Trả về mọi câu hỏi và mắt xích có tên XEND. */
function endPhaseV(must: string, forcedAnswer: number) {
  const placements: Placement[] = [0, 1].flatMap(p => deckPlacements(p as Player, Array(20).fill(code('V3'))));
  placements.push({ code: code('XENDMAY'), player: 0, location: location.monster, slot: 0, position: position.attack });
  placements.push({ code: code(must), player: 1, location: location.monster, slot: 0, position: position.attack });
  const duel = core.duel({ seed: 5, cards, placements, opening: 0, preload: { ...rules, 'helper.lua': helper, 'more.lua': luaMore() }, scripts });
  const log: string[] = [];
  let idles = 0;
  try {
    for (let i = 0; i < 200; i++) {
      let step;
      try { step = duel.step(); } catch (e) { log.push((e as Error).message); break; }
      for (const { kind, data } of step.events) {
        const read = new Reader(data);
        if (kind === 70) { const n = nameOf(read.u32()); log.push('link ' + read.u8() + n); }
      }
      const ask = step.prompt;
      if (step.status === 'ended') break;
      if (!ask) continue;
      const p = ask.player;
      if (ask.kind === 'idle') { if (idles++) break; duel.respond(command(7)); }
      else if (ask.kind === 'chain') {
        log.push(`${p}? chain${ask.forced ? '!' : ''} ${ask.activate.map(c => nameOf(c.code)).join(' ')}`.trim());
        duel.respond(integers(ask.forced ? forcedAnswer : -1));
      } else if (ask.kind === 'yesNo') { log.push(`${p}? yesNo ${ask.code === undefined ? '' : nameOf(ask.code)}`.trim()); duel.respond(integers(0)); }
      else duel.respond(basicAnswer(ask));
    }
    return { log, lp: duel.field().map(s => s.lp) };
  } finally { duel.close(); }
}
// Kết quả: lối viết nào cũng không cho P1 nhường, và P0 không có lần nhường thứ hai trước việc bắt buộc. Khác hợp đồng (TURN-6, DB 11533) là thật, không phải lỗi bộ thử.
test('T142_v: ocgcore không cho P1 nhường khi còn việc bắt buộc của End Phase, viết kiểu nào cũng vậy', () => {
  const named = (r: { log: string[] }) => r.log.filter(line => /XEND|RETRY/.test(line));
  // Thử nhường (-1) ở câu bắt buộc: lõi từ chối.
  expect(named(endPhaseV('XENDMUST', -1))).toEqual(['0? yesNo XENDMAY', '1? chain! XENDMUST', 'ocgcore rejected a response (MSG_RETRY)']);
  // Chịu dùng: P1 bị buộc ngay sau lần nhường đầu của P0; P0 chỉ được hỏi lại sau khi XENDMUST đã giải.
  const comply = endPhaseV('XENDMUST', 0);
  expect([named(comply), comply.lp]).toEqual([['0? yesNo XENDMAY', '1? chain! XENDMUST', 'link 1XENDMUST', '0? yesNo XENDMAY'], [8000, 8300]]);
  // Viết như việc phải làm không mở chuỗi: lõi tự làm luôn, P1 không được hỏi câu nào về nó.
  const proc = endPhaseV('XENDPROC_v', -1);
  expect([named(proc), proc.lp]).toEqual([['0? yesNo XENDMAY', '0? yesNo XENDMAY'], [8000, 8300]]);
});
