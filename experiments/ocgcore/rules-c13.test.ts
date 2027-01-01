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

// Đối chiếu nhóm T153–T163 của docs/rust/LUAT-DAC-TA.md với ocgcore.
// Mỗi phép thử mong đợi đúng kết quả mà bản đặc tả ghi; ocgcore làm khác thì phép thử hỏng.
const QUICK = 0x10002, FLIPPER = 0x200021;
// Lá thử viết từ API của lõi, không chép kịch bản của lá thật nào. Hằng số theo effect_constants.h và ocgapi_constants.h của ocgcore đã ghim.
const lua13 = `
SINGLE,FIELD,ACTIVATE,FLIP,IGNITION,TRIGGER_O,QUICK_O,TRIGGER_F=0x1,0x2,0x10,0x20,0x40,0x80,0x100,0x200
TARGETS,IN_DAMAGE,DELAY,SINGLE_RANGE=0x10,0x4000,0x10000,0x20000
DISABLE,DISABLE_EFFECT,IGNORE_BATTLE_TARGET,DIRECT_ATTACK,UPDATE_ATTACK=2,8,72,74,100
FREE_CHAIN,LEAVE_FIELD,SUMMON_SUCCESS,SPSUMMON_SUCCESS,SUMMON=1002,1015,1100,1102,1103
HAND,MZONE,GRAVE=0x2,0x4,0x10
ATTACK,DEFENSE,SET=0x1,0x4,0x8
BY_EFFECT,BY_COST,DISCARD=0x40,0x80,0x4000
PHASE_DAMAGE,PHASE_END,TURN_SET=0x20,0x200,0x20000
UNTIL_END=0x41fe1200 -- RESET_EVENT+RESETS_STANDARD+RESET_PHASE+PHASE_END
function any() return true end
function up(c) return c:IsFaceup() end
function eff(c,t)
  local e=Effect.CreateEffect(c) e:SetType(t.type)
  if t.code then e:SetCode(t.code) end if t.prop then e:SetProperty(t.prop) end
  if t.range then e:SetRange(t.range) end if t.limit then e:SetCountLimit(t.limit) end
  if t.val then e:SetValue(t.val) end if t.cond then e:SetCondition(t.cond) end
  if t.cost then e:SetCost(t.cost) end if t.tg then e:SetTarget(t.tg) end
  if t.op then e:SetOperation(t.op) end
  c:RegisterEffect(e)
end
-- "Chọn 1 lá làm mục tiêu" ở vùng s phía mình và o phía kia. must: hiệu ứng bắt buộc, thiếu mục tiêu vẫn kích.
function aim(f,s,o,must)
  return function(e,tp,eg,ep,ev,re,r,rp,chk)
    if chk==0 then return must or Duel.IsExistingTarget(f,tp,s,o,1,nil,e,tp) end
    Duel.SelectTarget(tp,f,tp,s,o,1,1,nil,e,tp)
  end
end
-- Lúc giải, lá đích còn dính với hiệu ứng thì mới làm.
function onTarget(act)
  return function(e,tp)
    local tc=Duel.GetFirstTarget()
    if tc and tc:IsRelateToEffect(e) then act(tc,e,tp) end
  end
end
-- Gắn một hiệu ứng lên lá đích tới hết lượt.
function lend(e,tc,code,val)
  local x=Effect.CreateEffect(e:GetHandler()) x:SetType(SINGLE) x:SetCode(code) x:SetReset(UNTIL_END)
  if val then x:SetValue(val) end
  tc:RegisterEffect(x)
end
-- Phép tức thời "chọn 1 quái ngửa; +n ATK tới hết lượt", dùng được trong Damage Step trước khi tính. negate: vô hiệu luôn hiệu ứng của nó.
function boost(c,n,negate)
  eff(c,{type=ACTIVATE,code=FREE_CHAIN,prop=TARGETS+IN_DAMAGE,tg=aim(up,MZONE,MZONE),
    cond=function() return Duel.GetCurrentPhase()~=PHASE_DAMAGE or not Duel.IsDamageCalculated() end,
    op=onTarget(function(tc,e)
      if tc:IsFacedown() then return end
      lend(e,tc,UPDATE_ATTACK,n)
      if negate then lend(e,tc,DISABLE) lend(e,tc,DISABLE_EFFECT,TURN_SET) end
    end)})
end
-- Phép hay bẫy thường: chọn 1 quái hợp bộ lọc rồi làm một việc với nó.
function touch(c,f,s,o,act,prop)
  eff(c,{type=ACTIVATE,code=FREE_CHAIN,prop=TARGETS+(prop or 0),tg=aim(f,s,o),op=onTarget(act)})
end
function canDraw(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return Duel.IsPlayerCanDraw(tp,1) end end
function draw1(e,tp) Duel.Draw(tp,1,BY_EFFECT) end
-- "Mỗi người bỏ 1 lá bài trên tay": người thứ nhất chọn trước, rồi tới người kia, cả hai lá xuống mộ cùng lúc.
function eachDiscards(c,first)
  eff(c,{type=ACTIVATE,code=FREE_CHAIN,
    tg=function(e,tp,eg,ep,ev,re,r,rp,chk)
      if chk==0 then return Duel.GetFieldGroupCount(tp,HAND,0)>1 and Duel.GetFieldGroupCount(tp,0,HAND)>0 end
    end,
    op=function(e,tp)
      local p=first(tp)
      local g=Duel.SelectMatchingCard(p,any,p,HAND,0,1,1,nil)
      g:Merge(Duel.SelectMatchingCard(1-p,any,1-p,HAND,0,1,1,nil))
      Duel.SendtoGrave(g,BY_EFFECT+DISCARD)
    end})
end`;
const pool13: Record<string, [type: number, level: number, atk: number, def: number, script?: string]> = {
  V3: [N, 3, 1000, 1000], V4: [N, 4, 1500, 1200],
  // "Nếu được Triệu hồi Thường hoặc Đặc biệt: có thể rút 1."
  IF4: [E, 4, 1200, 1200, `for _,code in ipairs({SUMMON_SUCCESS,SPSUMMON_SUCCESS}) do
    eff(c,{type=SINGLE+TRIGGER_O,code=code,prop=DELAY,tg=canDraw,op=draw1}) end`],
  // "Mỗi lượt một lần: có thể hồi 500 LP."
  IGN: [E, 4, 1400, 1000, 'eff(c,{type=IGNITION,range=MZONE,limit=1,op=function(e,tp) Duel.Recover(tp,500,BY_EFFECT) end})'],
  // "LẬT: chọn 1 quái trên sân; phá nó." Bắt buộc.
  FLIPKILL: [FLIPPER, 2, 400, 600, `eff(c,{type=SINGLE+FLIP,prop=TARGETS,tg=aim(any,MZONE,MZONE,true),
    op=onTarget(function(tc) Duel.Destroy(tc,BY_EFFECT) end)})`],
  // Không thể bị chọn làm đích đánh và không cản đòn đánh thẳng.
  XHIDE: [E, 4, 1500, 1000, 'eff(c,{type=SINGLE,code=IGNORE_BATTLE_TARGET,prop=SINGLE_RANGE,range=MZONE,val=1})'],
  // Có thể đánh thẳng.
  XDIRECT: [E, 4, 1500, 1000, 'eff(c,{type=SINGLE,code=DIRECT_ATTACK})'],
  // Hiệu ứng Nhanh, mỗi lượt một lần: khi đối thủ sắp Triệu hồi, vô hiệu lần triệu hồi đó.
  XWARD: [E, 4, 1500, 1000, `eff(c,{type=QUICK_O,code=SUMMON,range=MZONE,limit=1,
    cond=function(e,tp,eg,ep) return ep~=tp and Duel.GetCurrentChain()==0 end,
    op=function(e,tp,eg) Duel.NegateSummon(eg) end})`],
  // "Nếu lá này rời sân: có thể rút 1."
  XLEFT: [E, 4, 1500, 1000, 'eff(c,{type=SINGLE+TRIGGER_O,code=LEAVE_FIELD,prop=DELAY,tg=canDraw,op=draw1})'],
  // "Nếu một quái rời sân: hồi 300." Bắt buộc.
  XSEE: [E, 4, 1500, 1000, `eff(c,{type=FIELD+TRIGGER_F,code=LEAVE_FIELD,prop=DELAY,range=MZONE,
    cond=function(e,tp,eg) return eg:IsExists(function(x) return x:IsPreviousLocation(MZONE) end,1,nil) end,
    op=function(e,tp) Duel.Recover(tp,300,BY_EFFECT) end})`],
  // Bẫy tay cho T162: bỏ 1 lá khác trên tay làm chi phí, chọn 1 quái ngửa; nó mất 500 ATK tới hết lượt.
  HT: [E, 1, 0, 0, `eff(c,{type=QUICK_O,code=FREE_CHAIN,range=HAND,prop=TARGETS,tg=aim(up,MZONE,MZONE),
    cost=function(e,tp,eg,ep,ev,re,r,rp,chk)
      if chk==0 then return Duel.IsExistingMatchingCard(Card.IsDiscardable,tp,HAND,0,1,e:GetHandler()) end
      Duel.DiscardHand(tp,Card.IsDiscardable,1,1,BY_COST+DISCARD,e:GetHandler())
    end,
    op=onTarget(function(tc,e) lend(e,tc,UPDATE_ATTACK,-500) end)})`],
  UP: [QUICK, 0, 0, 0, 'boost(c,1000)'],
  CHALICE: [QUICK, 0, 0, 0, 'boost(c,400,true)'],
  BOOK: [QUICK, 0, 0, 0, `touch(c,function(x) return x:IsFaceup() and x:IsCanTurnSet() end,MZONE,MZONE,
    function(tc) Duel.ChangePosition(tc,SET) end)`],
  XRISE: [QUICK, 0, 0, 0, `touch(c,function(x) return x:IsFacedown() end,MZONE,MZONE,
    function(tc) Duel.ChangePosition(tc,ATTACK) end)`],
  // Đổi thế của 1 quái ngửa: công sang thủ, thủ sang công.
  XSPIN: [QUICK, 0, 0, 0, 'touch(c,up,MZONE,MZONE,function(tc) Duel.ChangePosition(tc,DEFENSE,0,ATTACK,0) end)'],
  // Quyền điều khiển 1 quái ngửa sang người kia, không thời hạn.
  XSWAP: [QUICK, 0, 0, 0, `touch(c,function(x) return x:IsFaceup() and x:IsControlerCanBeChanged() end,MZONE,MZONE,
    function(tc) Duel.GetControl(tc,1-tc:GetControler()) end)`],
  XTUCK: [QUICK, 0, 0, 0, `touch(c,function(x) return x:IsAbleToDeck() end,MZONE,MZONE,
    function(tc) Duel.SendtoDeck(tc,nil,2,BY_EFFECT) end)`],
  // Bẫy dùng được trong Damage Step: chọn 1 quái của đối thủ; phá nó.
  SNIPE: [TRAP, 0, 0, 0, 'touch(c,any,0,MZONE,function(tc) Duel.Destroy(tc,BY_EFFECT) end,IN_DAMAGE)'],
  // "Chọn 1 quái trong mộ của mình; Triệu hồi Đặc biệt nó ở thế công."
  CALL: [LASTING, 0, 0, 0, `local function back(x,e,tp) return x:IsType(1) and x:IsCanBeSpecialSummoned(e,0,tp,false,false,ATTACK) end
    eff(c,{type=ACTIVATE,code=FREE_CHAIN,prop=TARGETS,
      tg=function(e,tp,eg,ep,ev,re,r,rp,chk)
        if chk==0 then return Duel.GetLocationCount(tp,MZONE)>0 and Duel.IsExistingTarget(back,tp,GRAVE,0,1,nil,e,tp) end
        Duel.SelectTarget(tp,back,tp,GRAVE,0,1,1,nil,e,tp)
      end,
      op=onTarget(function(tc,e,tp) Duel.SpecialSummon(tc,0,tp,tp,false,false,ATTACK) end)})`],
  // "Giành quyền điều khiển 1 quái ngửa của đối thủ tới End Phase." Không chọn mục tiêu, chọn lúc giải.
  XGRAB: [TRAP, 0, 0, 0, `local function take(x) return x:IsFaceup() and x:IsControlerCanBeChanged() end
    eff(c,{type=ACTIVATE,code=FREE_CHAIN,
      tg=function(e,tp,eg,ep,ev,re,r,rp,chk) if chk==0 then return Duel.IsExistingMatchingCard(take,tp,0,MZONE,1,nil) end end,
      op=function(e,tp)
        local tc=Duel.SelectMatchingCard(tp,take,tp,0,MZONE,1,1,nil):GetFirst()
        if tc then Duel.GetControl(tc,tp,PHASE_END,1) end
      end})`],
  XEACH: [SPELL, 0, 0, 0, 'eachDiscards(c,function(tp) return tp end)'],
  XEACHR: [SPELL, 0, 0, 0, 'eachDiscards(c,function(tp) return 1-tp end)'],
};
const names13 = Object.keys(pool13);
const id = (name: string) => 99130001 + names13.indexOf(name);
const nameOf = (c: number) => names13[c - 99130001];
const cards13: CardData[] = names13.map(name => {
  const [type, level, atk, def] = pool13[name];
  return { code: id(name), type, level, atk, def };
});
const scripts13: Scripts = Object.fromEntries(names13.filter(n => pool13[n][4]).map(n =>
  [`c${id(n)}.lua`, `local s=self_table function s.initial_effect(c) ${pool13[n][4]} end`]));

/**
 * Việc làm theo đúng thứ tự, chỉ việc đầu danh sách được xét:
 * "0 summon V4", "0 use X" (mở chuỗi mới), "0 chain X" (đáp vào chuỗi đang mở; không được mời thì ghi vào refused),
 * "0 battle", "0 attack V4", "0 end", "0 pick V4", "0 yes", "0 no", và "* hint40" là chờ tới khi nhật ký có dòng đó.
 */
type Do = `${Player | '*'} ${string}`;
const stance: Record<number, string> = { 1: 'công', 2: 'úp công', 4: 'thủ', 8: 'úp' };
const questions: Record<number, string> = { 30: 'replay?', 31: 'direct?' };

/** Chạy tới lượt `turn` (không ai làm gì), rồi làm lần lượt các việc. Câu hỏi nào không có việc thì bỏ qua. */
function run(puts: Put[], steps: Do[], turn = 1) {
  const used: Record<string, number> = {};
  const placements: Placement[] = [0, 1].flatMap(p => deckPlacements(p as Player, Array(20).fill(id('V3'))));
  for (const put of puts) {
    const [p, spot, name, at] = put.split(' ');
    const [loc, pos] = spots[spot as Spot];
    const key = p + loc;
    const slot = at ? Number(at) : used[key] ?? 0;
    used[key] = slot + 1;
    placements.push({ code: id(name), player: Number(p) as Player, location: loc, slot, position: pos });
  }
  const duel = core.duel({ seed: 5, cards: cards13, placements, opening: 0, preload: { ...rules, 'c13.lua': lua13 }, scripts: scripts13 });
  const todo: string[] = [...steps];
  const log: string[] = [], chains: string[] = [], refused: string[] = [];
  const raw: { kind: number; data: Uint8Array }[] = [];
  let links: string[] = [];
  let now = 0, live = false;
  const say = (line: string) => {
    if (!live) return;
    log.push(line);
    if (todo[0] === '* ' + line) todo.shift();
  };
  try {
    for (let i = 0; i < 900; i++) {
      const step = duel.step();
      for (const event of step.events) {
        const read = new Reader(event.data);
        if (live) raw.push(event);
        if (event.kind === 40) now++;
        if (event.kind === 2 && read.u8() === 1) { // gợi ý thời điểm, gửi cho cả hai ghế nên chỉ ghi một lần
          read.skip(1);
          const line = 'hint' + read.u32();
          if (log.at(-1) !== line) say(line);
        }
        if (event.kind === 70) { const n = nameOf(read.u32()), p = read.u8(); links.push(p + n); say(`${p}+${n}`); }
        if (event.kind === 74) { chains.push(links.join(' ')); links = []; }
        if (event.kind === 110) {
          read.skip(10);
          const p = read.player(), loc = read.u8(), slot = read.u32();
          say('attack ' + (loc ? nameOf(duel.card(p, loc, slot)!.code) : 'direct'));
        }
        if (event.kind === 113) say('ds');
        if (event.kind === 111) say('calc');
        if (event.kind === 90) say(`draw ${read.u8()} ${read.u32()}`);
        if (event.kind === 91) say(`dmg ${read.u8()} ${read.u32()}`);
        if (event.kind === 92) say(`gain ${read.u8()} ${read.u32()}`);
      }
      if (step.status === 'ended') break;
      const ask = step.prompt;
      if (!ask) continue;
      const p = ask.player;
      const [seat, verb, name] = (todo[0] ?? '').split(' ');
      const names = (list: readonly { code: number; player: Player }[], whose = false) =>
        list.map(c => (whose ? c.player + ':' : '') + nameOf(c.code));
      const done = (answer: Uint8Array) => { todo.shift(); duel.respond(answer); };
      if (ask.kind === 'idle' || ask.kind === 'battle') {
        if (now < turn) { duel.respond(command(ask.kind === 'idle' ? 7 : 3)); continue; }
        live = true;
        say(`${p} ${ask.kind}?`);
        const mine = Number(seat) === p;
        const at = (list: readonly { code: number; player: Player }[]) => mine ? names(list).indexOf(name) : -1;
        if (ask.kind === 'battle') {
          if (verb === 'attack' && at(ask.attack) >= 0) done(command(1, at(ask.attack)));
          else break;
        } else if (verb === 'summon' && at(ask.summon) >= 0) done(command(0, at(ask.summon)));
        else if (verb === 'use' && at(ask.activate) >= 0) done(command(5, at(ask.activate)));
        else if (mine && verb === 'battle' && ask.battle) done(command(6));
        else if (mine && verb === 'end' && ask.end) done(command(7));
        else break;
        continue;
      }
      const mine = live && Number(seat) === p;
      if (ask.kind === 'chain') {
        const offered = names(ask.activate);
        const open = links.length > 0;
        if (open || offered.length) say(`${p}?${offered.join(',')}`);
        const wanted = mine && (verb === 'chain' ? open : verb === 'use' && !open);
        const at = wanted ? offered.indexOf(name) : -1;
        if (at >= 0) todo.shift();
        else if (wanted && verb === 'chain') refused.push(todo.shift()!);
        duel.respond(integers(at < 0 && ask.forced ? 0 : at));
      } else if (ask.kind === 'yesNo') {
        // Câu hỏi thường mang mã mô tả: 30 là "đánh lại?", 31 là "đánh thẳng?". Câu có mã lá là "kích hiệu ứng tuỳ chọn này?".
        const desc = new Reader(step.events.at(-1)!.data.subarray(1)).u32();
        say(`${p} ${ask.code !== undefined ? 'trigger? ' + nameOf(ask.code) : questions[desc] ?? 'yesno' + desc}`);
        let yes = ask.code === undefined;
        if (mine && (verb === 'yes' || verb === 'no')) { yes = verb === 'yes'; todo.shift(); }
        duel.respond(integers(yes ? 1 : 0));
      } else if (ask.kind === 'card') {
        const offered = names(ask.cards);
        say(`${p} pick? ${names(ask.cards, true).join(',')}${ask.cancelable ? ' (bỏ được)' : ''}`);
        const at = mine && verb === 'pick' ? offered.indexOf(name) : -1;
        if (at >= 0) done(selectCards(at));
        else duel.respond(basicAnswer(ask));
      } else duel.respond(basicAnswer(ask));
    }
    const field = duel.field();
    return {
      log, chains, refused, left: todo, raw,
      lp: field.map(s => s.lp), hand: field.map(s => s.hand), grave: field.map(s => s.grave), deck: field.map(s => s.deck),
      mons: ([0, 1] as const).map(p => field[p].monsters.flatMap((m, slot) =>
        m ? [`${nameOf(duel.card(p, location.monster, slot)!.code)} ${stance[m.position]}`] : [])),
    };
  } finally { duel.close(); }
}
/** Các dòng nhật ký bắt đầu bằng một trong các tiền tố. */
const only = (log: string[], ...heads: string[]) => log.filter(line => heads.some(head => line.startsWith(head)));

test('T153: quái thành đánh được hoặc mất quyền đánh thẳng thì chọn lại, dù không quái nào đến hay đi', () => {
  // (a) Quái duy nhất của P1 không thể bị đánh và không cản đòn đánh thẳng; CHALICE lên chính nó.
  const a: Put[] = ['0 unit V4', '1 unit XHIDE', '1 set CHALICE'];
  const hitA: Do[] = ['0 battle', '0 attack V4', '1 use CHALICE', '1 pick XHIDE'];
  const goA = run(a, [...hitA, '0 yes', '0 pick XHIDE'], 3);
  expect(only(goA.log, 'attack', '1+', '0 replay', '0 direct', '0 pick')).toEqual(
    ['attack direct', '1+CHALICE', '0 replay?', '0 pick? 1:XHIDE (bỏ được)', 'attack XHIDE']);
  expect([goA.left, goA.lp]).toEqual([[], [7600, 8000]]); // V4 1500 đánh vào XHIDE 1900
  const stopA = run(a, [...hitA, '0 no'], 3);
  expect([only(stopA.log, 'attack', '0 replay', 'ds', 'dmg'), stopA.left, stopA.lp]).toEqual([['attack direct', '0 replay?'], [], [8000, 8000]]);
  // Đối chứng: CHALICE lên V4 thì các lựa chọn không đổi, không ai bị hỏi lại và đòn đánh thẳng trúng 1900.
  const same = run(a, ['0 battle', '0 attack V4', '1 use CHALICE', '1 pick V4'], 3);
  expect([only(same.log, 'attack', '0 replay', 'dmg'), same.left]).toEqual([['attack direct', 'dmg 1 1900'], []]);
  // (b) P1 có V3; quái được đánh thẳng của P0 đánh thẳng; CHALICE lên nó.
  const b: Put[] = ['0 unit XDIRECT', '1 unit V3', '1 set CHALICE'];
  const hitB: Do[] = ['0 battle', '0 attack XDIRECT', '0 yes', '1 use CHALICE', '1 pick XDIRECT'];
  const goB = run(b, [...hitB, '0 yes', '0 pick V3'], 3);
  expect(only(goB.log, 'attack', '1+', '0 replay', '0 direct', '0 pick')).toEqual(
    ['0 direct?', 'attack direct', '1+CHALICE', '0 replay?', '0 pick? 1:V3 (bỏ được)', 'attack V3']);
  expect([goB.left, goB.lp]).toEqual([[], [8000, 7100]]); // XDIRECT 1900 đánh vào V3 1000
  const stopB = run(b, [...hitB, '0 no'], 3);
  expect([only(stopB.log, 'attack', '0 replay', 'ds', 'dmg'), stopB.left, stopB.lp]).toEqual([['attack direct', '0 replay?'], [], [8000, 8000]]);
});
test('T154: cũng thế nhưng ở bước 1 của Damage Step thì không chọn lại, đòn đánh thẳng đi tiếp', () => {
  const r = run(['0 unit XDIRECT', '1 unit V3', '1 set CHALICE'],
    ['0 battle', '0 attack XDIRECT', '0 yes', '* hint40', '1 use CHALICE', '1 pick XDIRECT'], 3);
  expect(only(r.log, 'attack', 'hint40', 'hint41', '1+', '0 replay', 'dmg')).toEqual(
    ['attack direct', 'hint40', '1+CHALICE', 'hint41', 'dmg 1 1900']);
  expect([r.left, r.lp, r.mons[1]]).toEqual([[], [8000, 6100], ['V3 công']]);
});
test('T155: quái đang đánh bị xoay sang thủ là hết đòn đánh, xoay lại cũng không đánh tiếp', () => {
  const r = run(['0 unit V4', '1 unit V3', '1 set XSPIN', '0 hand XSPIN'],
    ['0 battle', '0 attack V4', '0 pick V3', '1 use XSPIN', '1 pick V4', '0 use XSPIN', '0 pick V4', '0 attack V4'], 3);
  // Hai chuỗi nối nhau trong cùng Battle Step, chưa quay về lệnh đánh; rồi V4 không còn trong danh sách được đánh.
  expect(only(r.log, 'attack', '1+', '0+', '0 battle', 'ds', '0 replay')).toEqual(
    ['0 battle?', 'attack V3', '1+XSPIN', '0+XSPIN', '0 battle?']);
  expect([r.chains, r.left, r.lp, r.mons]).toEqual([['1XSPIN', '0XSPIN'], ['0 attack V4'], [8000, 8000], [['V4 công'], ['V3 công']]]);
});
test('T155 (cùng một chuỗi, theo câu chữ của BAT-12): xoay sang thủ rồi xoay lại ngay trong chuỗi cũng hết đòn đánh', () => {
  // Mắt xích 2 của P0 giải trước, đưa V4 sang thủ; mắt xích 1 của P1 đưa nó về thế công.
  const r = run(['0 unit V4', '1 unit V3', '1 set XSPIN', '0 hand XSPIN'],
    ['0 battle', '0 attack V4', '0 pick V3', '1 use XSPIN', '1 pick V4', '0 chain XSPIN', '0 pick V4', '0 attack V4'], 3);
  expect([r.chains, only(r.log, 'ds', '0 replay'), r.left, r.lp, r.mons]).toEqual(
    [['1XSPIN 0XSPIN'], [], ['0 attack V4'], [8000, 8000], [['V4 công'], ['V3 công']]]);
});
test('T156: quái đang đánh vỡ ở bước 2 thì không tính, FLIPKILL vẫn ngửa và kích ở bước 5', () => {
  const r = run(['0 unit V4', '0 unit V3', '1 down FLIPKILL', '1 set SNIPE'],
    ['0 battle', '0 attack V4', '0 pick FLIPKILL', '* hint41', '1 use SNIPE', '1 pick V4', '* 1+FLIPKILL', '1 pick V3'], 3);
  // Gợi ý 40 tới 44 của ocgcore là năm bước con của Damage Step: không có 42, 43 và không có phép tính.
  expect(only(r.log, 'attack', 'hint4', 'calc', 'dmg', '1+')).toEqual(
    ['attack FLIPKILL', 'hint40', 'hint41', '1+SNIPE', 'hint44', '1+FLIPKILL']);
  expect([r.left, r.lp, r.mons]).toEqual([[], [8000, 8000], [[], ['FLIPKILL thủ']]]);
});
test('T157: ô cuối đang giữ cho lượt gọi còn treo nên CALL không chen vào được', () => {
  const start = (filled: number): Put[] =>
    [...Array<Put>(filled).fill('0 unit V3'), '0 set CALL', '0 grave V4', '0 hand IGN', '1 unit XWARD'];
  const full = run(start(4), ['0 summon IGN', '1 use XWARD', '0 chain CALL']);
  // Ngay sau mắt xích của XWARD, P0 được hỏi và không có gì để đáp. Chuỗi giải xong, IGN xuống mộ thì ô mới trống lại.
  expect([full.chains, full.refused, full.log.slice(full.log.indexOf('1+XWARD'), full.log.indexOf('1+XWARD') + 2), full.mons[0].length, full.grave[0]]).toEqual(
    [['1XWARD'], ['0 chain CALL'], ['1+XWARD', '0?'], 4, 2]);
  // Đối chứng: còn dư một ô thì chính cửa sổ đó mời CALL.
  const spare = run(start(3), ['0 summon IGN', '1 use XWARD', '0 chain CALL', '0 pick V4']);
  expect([spare.chains, spare.refused, spare.left, spare.mons[0], spare.grave[0]]).toEqual(
    [['1XWARD 0CALL'], [], [], ['V3 công', 'V3 công', 'V3 công', 'V4 công'], 1]);
});
test('T158: úp rồi lật lại thì dùng lại được, đổi chủ rồi về thì không', () => {
  const a = run(['0 unit IGN', '0 hand BOOK', '0 hand XRISE'],
    ['0 use IGN', '0 use BOOK', '0 pick IGN', '0 use XRISE', '0 pick IGN', '0 use IGN']);
  expect([a.left, a.lp[0], a.mons[0]]).toEqual([[], 9000, ['IGN công']]);
  const b = run(['0 unit IGN', '0 hand XSWAP', '0 hand XSWAP'],
    ['0 use IGN', '0 use XSWAP', '0 pick IGN', '0 use XSWAP', '0 pick IGN', '0 use IGN']);
  // Lần chọn thứ hai thấy IGN đang ở bên P1, sau đó nó về lại P0.
  expect([only(b.log, '0 pick'), b.left, b.lp[0], b.mons[0]]).toEqual(
    [['0 pick? 0:IGN', '0 pick? 1:IGN'], ['0 use IGN'], 8500, ['IGN công']]);
  // Đối chứng: chưa dùng mà đổi chủ rồi về thì vẫn dùng được, nên lần từ chối ở trên là do lượt dùng đã tính.
  const fresh = run(['0 unit IGN', '0 hand XSWAP', '0 hand XSWAP'],
    ['0 use XSWAP', '0 pick IGN', '0 use XSWAP', '0 pick IGN', '0 use IGN']);
  expect([fresh.left, fresh.lp[0]]).toEqual([[], 8500]);
});
test('T159: về Deck vẫn là rời sân với lá khác, còn hiệu ứng của chính lá đó thì không kích', () => {
  const r = run(['0 unit XLEFT', '1 unit XSEE', '0 hand XTUCK'], ['0 use XTUCK', '0 pick XLEFT', '* 1+XSEE', '0 chain XLEFT']);
  expect([r.chains, r.refused, r.log.filter(line => /^0(\?| trigger).*XLEFT/.test(line)), r.lp, r.hand[0], r.deck[0]]).toEqual(
    [['0XTUCK', '1XSEE'], ['0 chain XLEFT'], [], [8000, 8300], 0, 21]);
  // Đối chứng: bị phá xuống mộ thì chính XLEFT kích được, nên chỗ im lặng ở trên là do nó về Deck.
  const broken = run(['0 unit XLEFT', '1 unit XSEE', '1 set SNIPE'], ['0 end', '1 use SNIPE', '1 pick XLEFT', '* 1+XSEE', '0 chain XLEFT']);
  expect([broken.chains, broken.left, broken.lp, broken.hand[0]]).toEqual([['1SNIPE', '1XSEE 0XLEFT'], [], [8000, 8300], 1]);
});
test('T160 (chỉ ghi nhận, không so được): ocgcore hỏi theo đúng thứ tự mà kịch bản của lá viết', () => {
  const hands: Put[] = ['0 hand V4', '0 hand V3', '1 hand IGN', '1 hand XWARD'];
  const own = run(['0 hand XEACH', ...hands], ['0 use XEACH']);
  expect([only(own.log, '0 pick', '1 pick'), own.hand, own.grave]).toEqual([['0 pick? 0:V4,0:V3', '1 pick? 1:IGN,1:XWARD'], [1, 1], [2, 1]]);
  const other = run(['0 hand XEACHR', ...hands], ['0 use XEACHR']);
  expect(only(other.log, '0 pick', '1 pick')).toEqual(['1 pick? 1:IGN,1:XWARD', '0 pick? 0:V4,0:V3']);
});
/**
 * Thứ một máy chủ chuyển cho một ghế: gói công khai giữ nguyên, câu hỏi của ghế kia thành "wait", gợi ý riêng của ghế kia thì bỏ.
 * shortcut: không che mã lá ẩn nằm trong gói công khai (rút bài, xáo tay), T161 không có gói nào như vậy; tình huống có thì phải che thêm.
 */
function seen(raw: { kind: number; data: Uint8Array }[], seat: Player) {
  const to = ({ kind, data }: { kind: number; data: Uint8Array }) => kind === 2 ? data[1] : kind >= 10 && kind <= 26 ? data[0] : seat;
  return raw.filter(e => e.kind !== 2 || to(e) === seat).map(e => to(e) === seat ? `${e.kind}:${e.data.join('.')}` : 'wait');
}
test('T161: P0 cầm UP hay V3 thì ocgcore vẫn hỏi ở đúng các cửa sổ đó, phần P1 nhận được giống nhau từng byte', () => {
  const film = (other: string) => run(['0 hand V4', `0 hand ${other}` as Put, '1 hand V3'], ['0 summon V4']);
  const [withUp, plain] = [film('UP'), film('V3')];
  expect(withUp.log).toContain('0?UP'); // có UP thì P0 thật sự có câu trả lời, nên hai ván khác nhau ở phía P0
  expect(seen(withUp.raw, 0)).not.toEqual(seen(plain.raw, 0));
  expect(seen(withUp.raw, 1)).toEqual(seen(plain.raw, 1));
  expect(seen(plain.raw, 1).filter(line => line === 'wait').length).toBeGreaterThan(2);
});
test('T162 (chỉ ghi nhận, không so được): ocgcore báo mắt xích cho cả bàn trước khi hỏi chi phí, và không có đường quay lại', () => {
  const r = run(['0 hand V4', '1 hand HT', '1 hand V3'], ['0 summon V4', '1 use HT', '1 pick V3', '1 pick V4']);
  expect([only(r.log, '1+', '1 pick'), r.left]).toEqual([['1+HT', '1 pick? 1:V3', '1 pick? 0:V4'], []]);
});
test('T163: quái đổi chủ trước khi kịp kích thì người đang điều khiển nó mới được hỏi', () => {
  const r = run(['0 unit V4', '0 grave IF4', '0 set CALL', '1 set XGRAB'],
    ['0 end', '1 use XGRAB', '0 chain CALL', '0 pick IF4', '1 pick IF4', '1 yes']);
  // P0 không được hỏi về IF4 dưới dạng nào: không câu "kích không?" và không có IF4 trong danh sách đáp chuỗi.
  expect([r.chains, r.log.filter(line => line.includes('IF4') && !line.includes('pick')).concat(only(r.log, 'draw')), r.left]).toEqual(
    [['1XGRAB 0CALL', '1IF4'], ['1 trigger? IF4', '1+IF4', 'draw 1 1'], []]);
  expect([r.hand, r.mons]).toEqual([[0, 1], [['V4 công'], ['IF4 công']]]);
});
