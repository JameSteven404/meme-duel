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

// Nhóm C06 "Negation; Spells and Traps": T066-T071 và T119-T126 của docs/rust/LUAT-DAC-TA.md, chơi lại trong ocgcore.
// Kết quả mong đợi của mỗi phép thử là cột "Expected result" của bản đặc tả. T070 đã có trong rules.test.ts.
{
  /** Tên hằng theo constant.lua của EDOPro, giá trị theo effect_constants.h, ocgapi_constants.h và field.h của lõi đã ghim. */
  const prelude = `
EFFECT_TYPE_SINGLE,EFFECT_TYPE_FIELD,EFFECT_TYPE_EQUIP,EFFECT_TYPE_ACTIVATE=0x1,0x2,0x4,0x10
EFFECT_TYPE_IGNITION,EFFECT_TYPE_TRIGGER_O,EFFECT_TYPE_QUICK_O=0x40,0x80,0x100
EFFECT_FLAG_CARD_TARGET,EFFECT_FLAG_CANNOT_DISABLE,EFFECT_FLAG_PLAYER_TARGET=0x10,0x400,0x800
EFFECT_FLAG_DAMAGE_STEP,EFFECT_FLAG_DAMAGE_CAL,EFFECT_FLAG_DELAY,EFFECT_FLAG_CONTINUOUS_TARGET=0x4000,0x8000,0x10000,0x8000000
EFFECT_EQUIP_LIMIT,EFFECT_UPDATE_ATTACK=76,100
EVENT_FREE_CHAIN,EVENT_TO_GRAVE,EVENT_CHAINING=1002,1014,1027
CATEGORY_DESTROY,CATEGORY_TOHAND,CATEGORY_SPECIAL_SUMMON,CATEGORY_CONTROL=0x1,0x8,0x200,0x2000
CATEGORY_DRAW,CATEGORY_EQUIP,CATEGORY_DAMAGE,CATEGORY_RECOVER,CATEGORY_NEGATE=0x10000,0x40000,0x80000,0x100000,0x10000000
CHAININFO_TARGET_PLAYER,CHAININFO_TARGET_PARAM=9,10
LOCATION_MZONE,LOCATION_SZONE,LOCATION_ONFIELD,LOCATION_GRAVE,LOCATION_FZONE=0x4,0x8,0xc,0x10,0x100
TYPE_MONSTER,TYPE_SPELL,TYPE_TRAP=0x1,0x2,0x4
POS_FACEUP_ATTACK,REASON_EFFECT,PHASE_END,STATUS_BATTLE_DESTROYED=0x1,0x40,0x200,0x4000
-- Mỗi khoá là đúng một lệnh Set của Effect, không giấu gì thêm.
function fx(c,t)
  local e=Effect.CreateEffect(c)
  e:SetType(t.type)
  if t.code then e:SetCode(t.code) end
  if t.cat then e:SetCategory(t.cat) end
  if t.prop then e:SetProperty(t.prop) end
  if t.range then e:SetRange(t.range) end
  if t.on then e:SetTargetRange(t.on[1],t.on[2]) end
  if t.limit then e:SetCountLimit(t.limit) end
  if t.cond then e:SetCondition(t.cond) end
  if t.tg then e:SetTarget(t.tg) end
  if t.op then e:SetOperation(t.op) end
  if t.val then e:SetValue(t.val) end
  c:RegisterEffect(e)
end
-- Kích hoạt chính lá phép, bẫy.
function act(c,t) t.type=EFFECT_TYPE_ACTIVATE t.code=t.code or EVENT_FREE_CHAIN fx(c,t) end
-- Cặp quen thuộc "chốt người chịu và con số lúc kích hoạt, đọc lại lúc giải". who: 0 là mình, 1 là đối thủ.
function toPlayer(cat,who,n,can)
  return function(e,tp,eg,ep,ev,re,r,rp,chk)
    local p=who==0 and tp or 1-tp
    if chk==0 then return not can or can(p,n) end
    Duel.SetTargetPlayer(p) Duel.SetTargetParam(n) Duel.SetOperationInfo(0,cat,nil,0,p,n)
  end
end
function onPlayer(apply)
  return function() local p,d=Duel.GetChainInfo(0,CHAININFO_TARGET_PLAYER,CHAININFO_TARGET_PARAM) apply(p,d,REASON_EFFECT) end
end
-- Cặp quen thuộc "chọn 1 mục tiêu lúc kích hoạt, lúc giải chỉ làm khi mục tiêu còn dính với hiệu ứng".
function pick(cat,f,s,o,notself)
  return function(e,tp,eg,ep,ev,re,r,rp,chk)
    local ex=notself and e:GetHandler() or nil
    if chk==0 then return Duel.IsExistingTarget(f,tp,s,o,1,ex) end
    Duel.SetOperationInfo(0,cat,Duel.SelectTarget(tp,f,tp,s,o,1,1,ex),1,0,0)
  end
end
function onTarget(apply)
  return function(e,tp) local tc=Duel.GetFirstTarget() if tc:IsRelateToEffect(e) then apply(tc,e,tp) end end
end
function spellTrap(c) return c:IsType(TYPE_SPELL+TYPE_TRAP) end
-- "Negate the activation, and if you do, destroy it."
function negTarget(e,tp,eg,ep,ev,re,r,rp,chk)
  if chk==0 then return true end
  Duel.SetOperationInfo(0,CATEGORY_NEGATE,eg,1,0,0)
  if re:GetHandler():IsDestructable() and re:GetHandler():IsRelateToEffect(re) then Duel.SetOperationInfo(0,CATEGORY_DESTROY,eg,1,0,0) end
end
function negOp(e,tp,eg,ep,ev,re)
  if Duel.NegateActivation(ev) and re:GetHandler():IsRelateToEffect(re) then Duel.Destroy(eg,REASON_EFFECT) end
end`;
  const draw = (n: number) => `act(c,{cat=CATEGORY_DRAW,prop=EFFECT_FLAG_PLAYER_TARGET,tg=toPlayer(CATEGORY_DRAW,0,${n},Duel.IsPlayerCanDraw),op=onPlayer(Duel.Draw)})`;
  const gain = (n: number) => `cat=CATEGORY_RECOVER,prop=EFFECT_FLAG_PLAYER_TARGET,tg=toPlayer(CATEGORY_RECOVER,0,${n}),op=onPlayer(Duel.Recover)`;
  /** Lá mẫu của mục 21.1; chữ trong ngoặc kép là nguyên văn bản đặc tả. */
  const pool: Record<string, [type: number, level: number, atk: number, def: number, script?: string]> = {
    V3: [N, 3, 1000, 1000], V4: [N, 4, 1500, 1200],
    // "If sent to the GY: you can draw 1"
    GYIF: [E, 4, 1000, 1000, `fx(c,{type=EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_O,code=EVENT_TO_GRAVE,cat=CATEGORY_DRAW,
      prop=EFFECT_FLAG_DELAY+EFFECT_FLAG_PLAYER_TARGET,tg=toPlayer(CATEGORY_DRAW,0,1,Duel.IsPlayerCanDraw),op=onPlayer(Duel.Draw)})`],
    // "Once per turn: you can gain 500 LP (Ignition)"
    IGN: [E, 4, 1400, 1000, `fx(c,{type=EFFECT_TYPE_IGNITION,range=LOCATION_MZONE,limit=1,${gain(500)}})`],
    // "Quick, once per turn: when a card or effect is activated: negate the activation, and if you do, destroy it. DS"
    GUARD: [E, 7, 2500, 2000, `fx(c,{type=EFFECT_TYPE_QUICK_O,code=EVENT_CHAINING,cat=CATEGORY_NEGATE+CATEGORY_DESTROY,
      prop=EFFECT_FLAG_DAMAGE_STEP+EFFECT_FLAG_DAMAGE_CAL,range=LOCATION_MZONE,limit=1,
      cond=function(e,tp,eg,ep,ev) return not e:GetHandler():IsStatus(STATUS_BATTLE_DESTROYED) and Duel.IsChainNegatable(ev) end,
      tg=negTarget,op=negOp})`],
    // "Normal Spell. Draw 2"
    DRAW2: [SPELL, 0, 0, 0, draw(2)],
    // "Normal Spell. Opponent takes 1000"
    BURN: [SPELL, 0, 0, 0, `act(c,{cat=CATEGORY_DAMAGE,prop=EFFECT_FLAG_PLAYER_TARGET,tg=toPlayer(CATEGORY_DAMAGE,1,1000),op=onPlayer(Duel.Damage)})`],
    // "Normal Spell. Target 1 monster the opponent controls; take control until the End Phase"
    TAKE: [SPELL, 0, 0, 0, `act(c,{cat=CATEGORY_CONTROL,prop=EFFECT_FLAG_CARD_TARGET,tg=pick(CATEGORY_CONTROL,Card.IsControlerCanBeChanged,0,LOCATION_MZONE),
      op=onTarget(function(tc,e,tp) Duel.GetControl(tc,tp,PHASE_END,1) end)})`],
    // "Quick-Play. Target 1 Spell/Trap on the field; destroy it"
    SHOT: [0x10002, 0, 0, 0, `act(c,{cat=CATEGORY_DESTROY,prop=EFFECT_FLAG_CARD_TARGET,tg=pick(CATEGORY_DESTROY,spellTrap,LOCATION_ONFIELD,LOCATION_ONFIELD,true),
      op=onTarget(function(tc) Duel.Destroy(tc,REASON_EFFECT) end)})`],
    // Lá riêng của T071, "a Quick effect that returns IGN to the hand": Quick-Play. Target 1 monster you control; return it to the hand
    BOUNCE: [0x10002, 0, 0, 0, `act(c,{cat=CATEGORY_TOHAND,prop=EFFECT_FLAG_CARD_TARGET,tg=pick(CATEGORY_TOHAND,Card.IsAbleToHand,LOCATION_MZONE,0),
      op=onTarget(function(tc) Duel.SendtoHand(tc,nil,REASON_EFFECT) end)})`],
    // "Equip Spell. +700 ATK"
    EQ: [0x40002, 0, 0, 0, `act(c,{cat=CATEGORY_EQUIP,prop=EFFECT_FLAG_CARD_TARGET+EFFECT_FLAG_CONTINUOUS_TARGET,
      tg=pick(CATEGORY_EQUIP,Card.IsFaceup,LOCATION_MZONE,LOCATION_MZONE),
      op=function(e,tp) local tc=Duel.GetFirstTarget() if tc:IsRelateToEffect(e) and tc:IsFaceup() then Duel.Equip(tp,e:GetHandler(),tc) end end})
      fx(c,{type=EFFECT_TYPE_SINGLE,code=EFFECT_EQUIP_LIMIT,prop=EFFECT_FLAG_CANNOT_DISABLE,val=function() return true end})
      fx(c,{type=EFFECT_TYPE_EQUIP,code=EFFECT_UPDATE_ATTACK,val=700})`],
    // "Field Spell. All monsters on the field gain 300 ATK"
    FIELD: [0x80002, 0, 0, 0, `act(c,{}) fx(c,{type=EFFECT_TYPE_FIELD,code=EFFECT_UPDATE_ATTACK,range=LOCATION_FZONE,on={LOCATION_MZONE,LOCATION_MZONE},val=300})`],
    // "Continuous Spell. When this card is activated: gain 1000 LP. While face-up: your monsters gain 200 ATK"
    ENTRY: [0x20002, 0, 0, 0, `act(c,{${gain(1000)}}) fx(c,{type=EFFECT_TYPE_FIELD,code=EFFECT_UPDATE_ATTACK,range=LOCATION_SZONE,on={LOCATION_MZONE,0},val=200})`],
    // "Normal Trap. Draw 1"
    TD1: [TRAP, 0, 0, 0, draw(1)],
    // "Continuous Trap. Target 1 monster in your GY; Special Summon it in Attack Position"
    CALL: [LASTING, 0, 0, 0, `local function f(c,e,tp) return c:IsType(TYPE_MONSTER) and c:IsCanBeSpecialSummoned(e,0,tp,false,false,POS_FACEUP_ATTACK) end
      act(c,{cat=CATEGORY_SPECIAL_SUMMON,prop=EFFECT_FLAG_CARD_TARGET,
      tg=function(e,tp,eg,ep,ev,re,r,rp,chk)
        if chk==0 then return Duel.GetLocationCount(tp,LOCATION_MZONE)>0 and Duel.IsExistingTarget(f,tp,LOCATION_GRAVE,0,1,nil,e,tp) end
        Duel.SetOperationInfo(0,CATEGORY_SPECIAL_SUMMON,Duel.SelectTarget(tp,f,tp,LOCATION_GRAVE,0,1,1,nil,e,tp),1,0,0) end,
      op=onTarget(function(tc,e,tp) Duel.SpecialSummon(tc,0,tp,tp,false,false,POS_FACEUP_ATTACK) end)})`],
    // "Counter Trap. When a Spell/Trap Card or monster effect is activated: negate the activation, and if you do, destroy it"
    NOPE: [COUNTER, 0, 0, 0, `act(c,{code=EVENT_CHAINING,cat=CATEGORY_NEGATE+CATEGORY_DESTROY,
      cond=function(e,tp,eg,ep,ev,re) return (re:IsActiveType(TYPE_MONSTER) or re:IsHasType(EFFECT_TYPE_ACTIVATE)) and Duel.IsChainNegatable(ev) end,
      tg=negTarget,op=negOp})`],
  };
  const names = Object.keys(pool);
  const code = (name: string) => 99060001 + names.indexOf(name);
  const nameOf = (c: number) => names[c - 99060001];
  const cards: CardData[] = names.map(name => {
    const [type, level, atk, def] = pool[name];
    return { code: code(name), type, level, atk, def };
  });
  const scripts: Scripts = Object.fromEntries(names.filter(n => pool[n][4]).map(n =>
    [`c${code(n)}.lua`, `local s=self_table function s.initial_effect(c) ${pool[n][4]} end`]));
  const places: Record<number, string> = { 1: 'deck', 2: 'hand', 4: 'mzone', 8: 'szone', 16: 'grave' };
  const reasons = [[0x1, 'destroy'], [0x40, 'effect'], [0x400, 'rule']] as const;

  /** Như play của rules.test.ts, bỏ phần giao tranh; thêm "0 set SHOT" là úp phép, bẫy, "0 use SHOT # 2" là chỉ trong lượt 2, và ghi lại mỗi lần được hỏi thì lõi mời những lá nào. */
  function run(puts: Put[], wants: Want[] = []) {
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
    const duel = core.duel({ seed: 5, cards, placements, opening: 0, preload: { 'c06.lua': prelude }, scripts });
    const todo = [...wants];
    const chains: string[] = [], negated: string[] = [], moves: string[] = [];
    const asked: { turn: number; seat: Player; cards: string[] }[] = [];
    let links: string[] = [];
    let turn = 0;
    let main = false;
    const wish = (p: Player, verb: string, codes: readonly number[]) => {
      for (const [i, want] of todo.entries()) {
        const [seat, v, name, when, other] = want.split(' ');
        if (Number(seat) !== p || v !== verb) continue;
        if (when === '@' && links.at(-1)?.slice(1) !== other || when === '#' && turn !== Number(other)) continue;
        const at = name ? codes.indexOf(code(name)) : 0;
        if (at < 0) continue;
        todo.splice(i, 1);
        return at;
      }
      return -1;
    };
    try {
      for (let i = 0; i < 600; i++) {
        const step = duel.step();
        for (const { kind, data } of step.events) {
          const read = new Reader(data);
          const place = () => { const at = read.u8() + places[read.u8()]; read.skip(8); return at; };
          if (kind === 40) turn++;
          if (kind === 41) main ||= read.u16() === 4;
          if (kind === 50) {
            const name = nameOf(read.u32()), from = place(), to = place(), why = read.u32();
            moves.push([name, `${from}>${to}`, ...reasons.filter(([bit]) => why & bit).map(([, word]) => word)].join(' '));
          }
          if (kind === 70) { const n = nameOf(read.u32()); links.push(read.u8() + n); }
          if (kind === 74) { chains.push(links.join(' ')); links = []; }
          if (kind === 75) negated.push(links[read.u8() - 1].slice(1));
        }
        if (step.status === 'ended') break;
        const ask = step.prompt;
        if (!ask) continue;
        const p = ask.player;
        const codes = (list: readonly { code: number }[]) => list.map(c => c.code);
        if (ask.kind === 'idle' || ask.kind === 'chain') asked.push({ turn, seat: p, cards: ask.activate.map(c => `${nameOf(c.code)}@${places[c.location]}`) });
        if (ask.kind === 'idle') {
          const set = ask.setSpell.length ? wish(p, 'set', codes(ask.setSpell)) : -1;
          const use = set < 0 && ask.activate.length ? wish(p, 'use', codes(ask.activate)) : -1;
          if (set >= 0) duel.respond(command(4, set));
          else if (use >= 0) duel.respond(command(5, use));
          else if (wish(p, 'end', []) === 0) duel.respond(command(7));
          else break;
        } else if (ask.kind === 'chain') {
          // Chưa tới chặng chính thì chưa làm gì.
          const at = main && ask.activate.length ? wish(p, 'use', codes(ask.activate)) : -1;
          duel.respond(integers(at < 0 && ask.forced ? 0 : at));
        } else duel.respond(basicAnswer(ask)); // Chọn ô, chọn mục tiêu: các ván ở đây chỉ có một lựa chọn.
      }
      const field = duel.field();
      /** Mỗi ghế một danh sách các lá ở các ô đó, bỏ ô trống. Phép, bẫy úp thì viết (tên). */
      const zone = (loc: number, slots: (p: Player) => number[], show = (c: { code: number; position: number; attack: number }) => nameOf(c.code)) =>
        ([0, 1] as const).map(p => slots(p).flatMap(i => { const c = duel.card(p, loc, i); return c ? [show(c)] : []; }));
      const count = (n: number) => Array.from({ length: n }, (_, i) => i);
      const faced = (c: { code: number; position: number }) => c.position & 5 ? nameOf(c.code) : `(${nameOf(c.code)})`;
      const seat = (t: number, p: Player) => asked.filter(a => a.turn === t && a.seat === p);
      return {
        chains, negated, moves, refused: todo,
        lp: field.map(s => s.lp),
        hand: zone(location.hand, p => count(field[p].hand)),
        grave: zone(location.grave, p => count(field[p].grave)),
        /** Quái trên sân: "tên ATK". */
        units: zone(location.monster, () => count(7), c => `${nameOf(c.code)} ${c.attack}`),
        /** Năm ô phép, bẫy; rồi ô phép sân. */
        back: zone(location.spell, () => count(5), faced),
        ground: zone(location.spell, () => [5], faced),
        /** Những lá lõi từng mời ghế này kích hoạt trong lượt đó, kèm chỗ lá đang nằm. */
        offered: (t: number, p: Player) => [...new Set(seat(t, p).flatMap(a => a.cards))].sort(),
        /** Số lần ghế này được hỏi trong lượt đó. */
        asks: (t: number, p: Player) => seat(t, p).length,
      };
    } finally { duel.close(); }
  }

  test('T066: phép duy trì bị phá trước khi giải thì không làm gì', () => {
    const alone = run(['0 hand ENTRY'], ['0 use ENTRY']);
    expect([alone.lp[0], alone.back[0]]).toEqual([9000, ['ENTRY']]);
    const r = run(['0 hand ENTRY', '1 set SHOT'], ['0 use ENTRY', '1 use SHOT @ ENTRY']);
    expect([r.chains, r.lp[0], r.back[0]]).toEqual([['0ENTRY 1SHOT'], 8000, []]);
    expect(r.moves).toContain('ENTRY 0szone>0grave destroy effect');
  });
  test('T067: kích hoạt bị vô hiệu thì lá xuống mộ, không ở lại sân', () => {
    const r = run(['0 hand ENTRY', '1 set NOPE'], ['0 use ENTRY', '1 use NOPE @ ENTRY']);
    expect([r.chains, r.negated, r.lp[0], r.grave[0], r.back[0]]).toEqual([['0ENTRY 1NOPE'], ['ENTRY'], 8000, ['ENTRY'], []]);
  });
  test('T068: phép thường bị phá trong chuỗi vẫn giải', () => {
    const r = run(['0 hand DRAW2', '1 set SHOT'], ['0 use DRAW2', '1 use SHOT @ DRAW2']);
    expect([r.chains, r.hand[0].length]).toEqual([['0DRAW2 1SHOT'], 2]);
    expect(r.moves).toContain('DRAW2 0szone>0grave destroy effect');
  });
  test('T069: GUARD vô hiệu và phá lá đầu, lá thứ hai trong lượt thì không đáp được nữa', () => {
    // Đối chứng: lượt đó chưa dùng thì GUARD đáp được BURN.
    expect(run(['0 unit GUARD', '1 hand BURN'], ['0 end', '1 use BURN', '0 use GUARD @ BURN']).lp[0]).toBe(8000);
    const r = run(['0 unit GUARD', '1 hand DRAW2', '1 hand BURN'],
      ['0 end', '1 use DRAW2', '0 use GUARD @ DRAW2', '1 use BURN', '0 use GUARD @ BURN']);
    // Tay ghế 1 còn đúng lá rút đầu lượt 2: DRAW2 không rút được gì.
    expect([r.chains, r.negated, r.hand[1], r.lp[0], r.refused]).toEqual([['1DRAW2 0GUARD', '1BURN'], ['DRAW2'], ['V3'], 7000, ['0 use GUARD @ BURN']]);
    expect(r.moves).toContain('DRAW2 1szone>1grave destroy effect');
  });
  test('T071: lá đã về tay thì chỉ bị vô hiệu, không bị phá', () => {
    expect(run(['0 unit IGN'], ['0 use IGN']).lp[0]).toBe(8500);
    const r = run(['0 unit GUARD', '1 unit IGN', '1 set BOUNCE'], ['0 end', '1 use IGN', '0 use GUARD @ IGN', '1 use BOUNCE @ GUARD']);
    expect([r.chains, r.negated, r.lp[1], r.hand[1], r.grave[1]]).toEqual([['1IGN 0GUARD 1BOUNCE'], ['IGN'], 8000, ['V3', 'IGN'], ['BOUNCE']]);
  });
  test('T119: bẫy úp lượt này chưa dùng được, sang lượt sau thì được', () => {
    const r = run(['0 hand TD1'], ['0 set TD1', '0 use TD1', '0 end']);
    expect([r.offered(1, 0), r.offered(2, 0), r.chains, r.hand[0].length]).toEqual([[], ['TD1@szone'], ['0TD1'], 1]);
  });
  test('T120: phép nhanh úp lượt này chưa dùng được, sang lượt đối thủ thì được', () => {
    const r = run(['0 hand SHOT', '1 set TD1'], ['0 set SHOT', '0 use SHOT', '0 end']);
    // Trong lượt 1 lõi chỉ mời SHOT lúc nó còn trên tay, trước khi úp.
    expect([r.offered(1, 0), r.offered(2, 0), r.chains, r.grave[1]]).toEqual([['SHOT@hand'], ['SHOT@szone'], ['0SHOT'], ['TD1']]);
  });
  test('T121: phép thường úp xong dùng được ngay, nhưng không dùng được trong lượt đối thủ', () => {
    const now = run(['0 hand DRAW2'], ['0 set DRAW2', '0 use DRAW2']);
    expect([now.chains, now.hand[0].length]).toEqual([['0DRAW2'], 2]);
    const later = run(['0 hand DRAW2'], ['0 set DRAW2', '0 end', '0 use DRAW2 # 2', '1 end']);
    expect([later.asks(2, 0) > 0, later.offered(2, 0), later.back[0], later.refused]).toEqual([true, [], ['(DRAW2)'], ['0 use DRAW2 # 2']]);
  });
  test('T122: phép nhanh trên tay không dùng được trong lượt đối thủ', () => {
    const r = run(['0 hand SHOT', '1 set TD1'], ['0 end', '0 use SHOT # 2', '1 end']);
    expect([r.offered(1, 0), r.asks(2, 0) > 0, r.offered(2, 0), r.refused]).toEqual([['SHOT@hand'], true, [], ['0 use SHOT # 2']]);
  });
  test('T123: hết ô phép, bẫy thì không kích hoạt được phép thường từ tay, phép sân vẫn được', () => {
    const r = run(['0 set TD1', '0 set TD1', '0 set TD1', '0 set TD1', '0 set TD1', '0 hand DRAW2', '0 hand FIELD'], ['0 use DRAW2', '0 use FIELD']);
    expect([r.offered(1, 0), r.refused, r.ground[0]]).toEqual([['FIELD@hand', 'TD1@szone'], ['0 use DRAW2'], ['FIELD']]);
  });
  test('T124: phép sân cộng cho cả hai bên; phép sân mới đẩy lá cũ xuống mộ, không phải phá; mỗi bên một lá', () => {
    const start: Put[] = ['0 open FIELD 5', '0 unit V4', '1 unit V4', '0 hand FIELD', '1 set FIELD 5'];
    expect(run(start).units).toEqual([['V4 1800'], ['V4 1800']]);
    const r = run(start, ['0 use FIELD']);
    expect([r.ground, r.grave[0], r.units]).toEqual([[['FIELD'], ['(FIELD)']], ['FIELD'], [['V4 1800'], ['V4 1800']]]);
    expect(r.moves).toContain('FIELD 0szone>0grave rule');
    // Sang lượt, ghế 1 mở phép sân của mình: hai phép sân ngửa cùng lúc.
    const both = run(start, ['0 use FIELD', '0 end', '1 use FIELD']);
    expect([both.ground, both.units]).toEqual([[['FIELD'], ['FIELD']], [['V4 2100'], ['V4 2100']]]);
  });
  test('T125: quái bị đoạt vẫn mang trang bị, lá trang bị ở lại ô của chủ', () => {
    const r = run(['0 unit V4', '0 hand EQ', '1 hand TAKE'], ['0 use EQ', '0 end', '1 use TAKE']);
    expect([r.units, r.back[0]]).toEqual([[[], ['V4 2200']], ['EQ']]);
  });
  test('T126: bẫy duy trì bị phá trước khi giải thì không gọi được quái', () => {
    expect(run(['0 set CALL', '0 grave GYIF'], ['0 use CALL']).units[0]).toEqual(['GYIF 1000']);
    const r = run(['0 set CALL', '0 grave GYIF', '1 set SHOT'], ['0 use CALL', '1 use SHOT @ CALL']);
    expect([r.chains, r.units[0], r.grave[0]]).toEqual([['0CALL 1SHOT'], [], ['GYIF', 'CALL']]);
  });
}
