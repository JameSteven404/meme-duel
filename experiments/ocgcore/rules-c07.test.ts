// --- helpers copied from rules.test.ts ---
import { beforeAll, expect, test } from 'vitest';
import type { CardData, OcgCore, Placement, Scripts } from './core.ts';
import { basicAnswer, deckPlacements } from './demo.ts';
import { loadNodeCore, loadScripts } from './node-runtime.mjs';
import { command, integers, location, position, Reader, selectCards } from './wire.ts';
import type { Player } from './wire.ts';

const N = 0x11, E = 0x21, SPELL = 0x2, TRAP = 0x4, COUNTER = 0x100004, LASTING = 0x20004;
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
import { describe } from 'vitest';

// Nhóm c07 ("Battle and Damage Step", nửa đầu): T072 đến T081 trong docs/rust/LUAT-DAC-TA.md.
// rules.test.ts đã có T072, T073, T075, T081; tệp này dựng T074, T076, T077, T078, T079, T080.
describe('c07: giao tranh và chọn lại mục tiêu', () => {
  const QUICK = 0x10002, PLAIN_LINK = 0x4000001;
  /** Lá kích hoạt có chọn mục tiêu: tìm ở vùng nào bên mình và bên kia, lá nào hợp lệ, làm gì với mục tiêu tc. */
  const aim = (own: number, theirs: number, ok: string, op: string) =>
    `aim(c,${own},${theirs},function(tc,e,tp) return ${ok} end,function(tc,e,tp) ${op} end)`;
  const lib = `
function aim(c,s,o,ok,op)
  local e=Effect.CreateEffect(c) e:SetType(0x10) e:SetCode(1002) e:SetProperty(0x10)
  e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
    if chkc then return chkc:IsLocation(s|o) and (o~=0 or chkc:IsControler(tp)) and ok(chkc,e,tp) end
    if chk==0 then return Duel.IsExistingTarget(ok,tp,s,o,1,nil,e,tp) end
    Duel.SelectTarget(tp,ok,tp,s,o,1,1,nil,e,tp)
  end)
  e:SetOperation(function(e,tp)
    local tc=Duel.GetFirstTarget()
    if tc and tc:IsRelateToEffect(e) then op(tc,e,tp) end
  end)
  c:RegisterEffect(e)
end`;
  // Lá mẫu ở mục 21.1, đúng chỉ số trong bảng. HIT là lá phụ của T079: bẫy thường, chọn 1 quái trên sân rồi phá nó.
  // BLINK loại bỏ tạm (0x44 = hiệu ứng + tạm thời) vì lõi chỉ cho Duel.ReturnToField đưa về sân lá bị loại bỏ kiểu đó.
  // shortcut: LINK1 không có thủ tục triệu hồi Link vì dòng duy nhất dùng nó đặt nó sẵn trên sân; viết thêm khi có dòng cần triệu hồi nó.
  const pool: Record<string, [type: number, level: number, atk: number, def: number, script?: string, arrows?: number]> = {
    V3: [N, 3, 1000, 1000], V4: [N, 4, 1500, 1200], V4B: [N, 4, 1800, 1000], W4: [N, 4, 0, 2000],
    PIERCE: [E, 4, 2000, 0, 'fx(c,1,203,nil,{})'],
    LINK1: [PLAIN_LINK, 1, 800, 0, 'c:EnableReviveLimit()', 0x2],
    BLINK: [QUICK, 0, 0, 0, aim(4, 4, 'tc:IsAbleToRemove()',
      'if Duel.Remove(tc,5,0x44)~=0 then Duel.BreakEffect() Duel.ReturnToField(tc) end')],
    CALL: [LASTING, 0, 0, 0, aim(0x10, 0, 'Duel.GetLocationCount(tp,4)>0 and tc:IsCanBeSpecialSummoned(e,0,tp,false,false,1)',
      'Duel.SpecialSummon(tc,0,tp,tp,false,false,1)')],
    HIT: [TRAP, 0, 0, 0, aim(4, 4, 'true', 'Duel.Destroy(tc,0x40)')],
  };
  const names = Object.keys(pool);
  const id = (name: string) => 99027001 + names.indexOf(name);
  const nameOf = (c: number) => names[c - 99027001] ?? '?';
  const cards: CardData[] = names.map(name => {
    const [type, level, atk, def, , markers] = pool[name];
    return { code: id(name), type, level, atk, def, markers };
  });
  const scripts: Scripts = Object.fromEntries(names.filter(n => pool[n][4]).map(n =>
    [`c${id(n)}.lua`, `local s=self_table function s.initial_effect(c) ${pool[n][4]} end`]));

  /** Một nước, làm đúng thứ tự: "0 battle", "0 attack V4", "0 pick V3", "1 use BLINK", "0 replay yes", "0 cancel", "0 main2". */
  type Move = `${Player} ${string}`;

  /**
   * Bàn chuẩn ở mục 21.2: lượt 3 của ghế 0, Main Phase 1. Ai không có nước thì bỏ qua mọi cửa sổ.
   * log ghi mọi điều lõi hỏi hoặc báo: quái nào được đổi tư thế, quái nào được đánh và đánh vào đâu, danh sách để chọn, câu hỏi chọn lại.
   */
  function run(puts: Put[], moves: Move[]) {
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
    const duel = core.duel({ seed: 5, cards, placements, opening: 0, preload: { ...rules, 'helper.lua': helper, 'c07.lua': lib }, scripts });
    const todo = [...moves];
    const log: string[] = [];
    let turn = 0;
    let phase = 0;
    const at = (p: number, loc: number, slot: number) => nameOf(duel.card(p as Player, loc, slot)?.code ?? 0);
    /** Nước kế tiếp, nếu nó là của ghế này và đúng loại việc đang được hỏi; lấy nó ra khỏi kịch bản. */
    const next = (p: Player, ...verbs: string[]) => {
      const [seat, verb, what = ''] = todo[0]?.split(' ') ?? [];
      if (seat !== String(p) || !verbs.includes(verb)) return undefined;
      todo.shift();
      return [verb, what] as const;
    };
    const lost = (why: string) => new Error(`${why}; còn lại ${JSON.stringify(todo)}; đã thấy ${JSON.stringify(log)}`);
    try {
      for (let i = 0; ; i++) {
        if (i > 600) throw lost('ván không dừng');
        const step = duel.step();
        for (const { kind, data } of step.events) {
          const read = new Reader(data);
          if (kind === 40) turn++;
          if (kind === 41) phase = read.u16();
          if (kind === 110) { // MSG_ATTACK: chỗ đứng của quái đánh rồi của mục tiêu; toàn số 0 là đánh thẳng
            const from = at(read.u8(), read.u8(), read.u32());
            read.skip(4);
            const [p, loc, slot] = [read.u8(), read.u8(), read.u32()];
            log.push(`attack ${from} > ${loc ? at(p, loc, slot) : 'direct'}`);
          }
        }
        if (step.status === 'ended') break;
        const ask = step.prompt;
        if (!ask) continue;
        const p = ask.player;
        const raw = new Reader(step.events.at(-1)!.data);
        if (ask.kind === 'idle') {
          if (turn < 3) { duel.respond(command(7)); continue; }
          // wire.ts bỏ qua danh sách quái được đổi tư thế; nó nằm sau hai danh sách triệu hồi (playerop.cpp).
          raw.skip(1);
          raw.list(10, () => raw.skip(10));
          raw.list(10, () => raw.skip(10));
          const free = raw.list(7, () => { const c = raw.u32(); raw.skip(3); return nameOf(c); });
          log.push(`${p} main${phase === 0x100 ? 2 : 1}: reposition [${free.join(' ')}]${ask.battle ? ', battle' : ''}`);
          if (!todo.length) break;
          if (!next(p, 'battle') || !ask.battle) throw lost('lạc nhịp ở Main Phase');
          duel.respond(command(6));
        } else if (ask.kind === 'battle') {
          log.push(`${p} attack? [${ask.attack.map(c => nameOf(c.code) + (c.direct ? '>direct' : '>monster')).join(' ')}]`);
          if (!todo.length) break;
          const move = next(p, 'attack', 'main2');
          const from = move?.[0] === 'attack' ? ask.attack.findIndex(c => c.code === id(move[1])) : -1;
          if (!move || move[0] === 'attack' && from < 0 || move[0] === 'main2' && !ask.main2) throw lost('lạc nhịp ở Battle Step');
          duel.respond(move[0] === 'attack' ? command(1, from) : command(2));
        } else if (ask.kind === 'chain') {
          const use = todo[0]?.startsWith(`${p} use `) ? ask.activate.findIndex(c => c.code === id(todo[0].split(' ')[2])) : -1;
          if (use >= 0) todo.shift();
          duel.respond(integers(use < 0 && ask.forced ? 0 : use));
        } else if (ask.kind === 'yesNo') {
          raw.skip(1);
          // Câu hỏi 30 của lõi: mục tiêu đã đổi, có đánh tiếp không. Câu 31 (có đánh thẳng không) không được phép xuất hiện ở đây.
          if (ask.code !== undefined || raw.u32() !== 30) throw lost('câu hỏi có/không ngoài kịch bản');
          log.push(`${p} replay?`);
          const move = next(p, 'replay');
          if (!move) throw lost('chưa trả lời câu hỏi chọn lại');
          duel.respond(integers(move[1] === 'yes' ? 1 : 0));
        } else if (ask.kind === 'card') {
          log.push(`${p} choose [${ask.cards.map(c => nameOf(c.code)).join(' ')}]${ask.cancelable ? ' or cancel' : ''}`);
          const move = next(p, 'pick', 'cancel');
          const pick = move?.[0] === 'pick' ? ask.cards.findIndex(c => c.code === id(move[1])) : -1;
          if (!move || (move[0] === 'pick' ? pick < 0 : !ask.cancelable)) throw lost('lạc nhịp lúc chọn lá');
          duel.respond(pick < 0 ? integers(-1) : selectCards(pick));
        } else {
          duel.respond(basicAnswer(ask));
        }
      }
      if (todo.length) throw lost('ván dừng trước khi hết kịch bản');
      const field = duel.field();
      return {
        log, lp: field.map(s => s.lp),
        grave: field.map((s, p) => Array.from({ length: s.grave }, (_, i) => at(p, location.grave, i))),
      };
    } finally { duel.close(); }
  }

  test('T074: xuyên thủ gây phần chênh lệch khi đánh quái thủ', () => {
    const fight = (unit: string) => run([`0 unit ${unit}`, '1 wall V4'], ['0 battle', `0 attack ${unit}`, '0 pick V4']);
    const r = fight('PIERCE');
    expect([r.lp, r.grave]).toEqual([[8000, 7200], [[], ['V4']]]);
    // Đối chứng (BAT-22): quái không có chữ xuyên thủ thì chỉ phá quái thủ, không gây sát thương.
    const plain = fight('V4B');
    expect([plain.lp, plain.grave]).toEqual([[8000, 8000], [[], ['V4']]]);
  });
  test('T076: quái ở EMZ chặn đòn đánh thẳng', () => {
    const r = run(['0 unit V4', '1 unit LINK1 5'], ['0 battle', '0 attack V4', '0 pick LINK1']);
    expect(r.log).toEqual(['0 main1: reposition [V4], battle', '0 attack? [V4>monster]', '0 choose [LINK1] or cancel', 'attack V4 > LINK1', '0 attack? []']);
    expect([r.lp, r.grave]).toEqual([[8000, 7300], [[], ['LINK1']]]);
    // Đối chứng (BAT-4): sân đối phương trống thì chính V4 đó được đánh thẳng.
    expect(run(['0 unit V4'], ['0 battle', '0 attack V4']).log.slice(1, 3)).toEqual(['0 attack? [V4>direct]', 'attack V4 > direct']);
  });
  test('T077: mục tiêu bị loại bỏ rồi trở lại sân thì chọn lại mục tiêu', () => {
    const puts: Put[] = ['0 unit V4', '1 unit V3', '1 set BLINK'];
    const moves: Move[] = ['0 battle', '0 attack V4', '0 pick V3', '1 use BLINK', '1 pick V3'];
    const before = ['0 main1: reposition [V4], battle', '0 attack? [V4>monster]', '0 choose [V3] or cancel', 'attack V4 > V3', '1 choose [V4 V3]', '0 replay?'];
    // Đánh tiếp: chỉ có V3 để chọn, không có đánh thẳng.
    const again = run(puts, [...moves, '0 replay yes', '0 pick V3']);
    expect(again.log).toEqual([...before, '0 choose [V3] or cancel', 'attack V4 > V3', '0 attack? []']);
    expect([again.lp, again.grave]).toEqual([[8000, 7500], [[], ['BLINK', 'V3']]]);
    // Thôi đánh, bằng câu trả lời "không" hoặc bằng nút huỷ lúc chọn mục tiêu: V4 vẫn tính là đã tuyên bố đánh (BAT-9).
    for (const stop of [['0 replay no'], ['0 replay yes', '0 cancel']] as Move[][]) {
      const r = run(puts, [...moves, ...stop, '0 main2']);
      expect([r.log.slice(-2), r.lp]).toEqual([['0 attack? []', '0 main2: reposition []'], [8000, 8000]]);
    }
  });
  test('T078: quái mới xuất hiện giữa đòn đánh thẳng thì chọn lại mục tiêu', () => {
    const puts: Put[] = ['0 unit V4', '1 grave W4', '1 set CALL'];
    const moves: Move[] = ['0 battle', '0 attack V4', '1 use CALL', '1 pick W4'];
    const before = ['0 main1: reposition [V4], battle', '0 attack? [V4>direct]', 'attack V4 > direct', '1 choose [W4]', '0 replay?'];
    // Đánh tiếp: chỉ còn W4 (thế công, 0 ATK) để chọn, không còn đánh thẳng.
    const again = run(puts, [...moves, '0 replay yes', '0 pick W4']);
    expect(again.log).toEqual([...before, '0 choose [W4] or cancel', 'attack V4 > W4', '0 attack? []']);
    expect([again.lp, again.grave]).toEqual([[8000, 6500], [[], ['W4']]]);
    const stop = run(puts, [...moves, '0 replay no']);
    expect([stop.log, stop.lp]).toEqual([[...before, '0 attack? []'], [8000, 8000]]);
  });
  const lone: Put[] = ['0 unit V4', '0 unit V4B', '1 unit V3', '1 set HIT'];
  const shot: Move[] = ['0 battle', '0 attack V4', '0 pick V3', '1 use HIT', '1 pick V3'];
  test('T079: mục tiêu duy nhất bị phá thì được đánh thẳng, hoặc thôi để quái khác đánh', () => {
    const before = ['0 main1: reposition [V4 V4B], battle', '0 attack? [V4>monster V4B>monster]', '0 choose [V3] or cancel', 'attack V4 > V3', '1 choose [V4 V4B V3]', '0 replay?'];
    const direct = run(lone, [...shot, '0 replay yes']);
    expect([direct.log, direct.lp]).toEqual([[...before, 'attack V4 > direct', '0 attack? [V4B>direct]'], [8000, 6500]]);
    const other = run(lone, [...shot, '0 replay no', '0 attack V4B']);
    expect([other.log, other.lp]).toEqual([[...before, '0 attack? [V4B>direct]', 'attack V4B > direct', '0 attack? []'], [8000, 6200]]);
    // Đối chứng (BAT-7): HIT phá V4B của bên đang đánh thì bên bị đánh không đổi, không có chọn lại, V4 vẫn đánh V3.
    const same = run(lone, [...shot.slice(0, 4), '1 pick V4B']);
    expect([same.log.includes('0 replay?'), same.lp]).toEqual([false, [8000, 7500]]);
  });
  test('T080: thôi đánh sau khi chọn lại thì không đánh lại và không đổi tư thế ở Main Phase 2', () => {
    const r = run(lone, [...shot, '0 replay no', '0 main2']);
    // Đối chứng ngay trong cùng câu hỏi: V4B chưa đánh nên vẫn được đánh và được đổi tư thế, V4 thì không; Main Phase 2 không còn lối vào giao tranh.
    expect([r.log[0], ...r.log.slice(-2)]).toEqual(['0 main1: reposition [V4 V4B], battle', '0 attack? [V4B>direct]', '0 main2: reposition [V4B]']);
  });
});
