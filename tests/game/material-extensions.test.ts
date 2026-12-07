import cards from '../../docs/balance/effects-expansion/material-extensions.json';
import { validateCard } from '../../src/cards/validate';
import { currentAtk } from '../../src/engine/continuous';
import { contactFusionOptions } from '../../src/engine/fusion';
import { attach } from '../../src/engine/overlay';
import { banishForReturn, returnDueBanished } from '../../src/engine/temporaryBanish';
import { moveCard } from '../../src/engine/zones';
import { viewFor } from '../../src/engine/view';
import { linkOptions } from '../../src/engine/linkSummon';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const library = Object.values(CARD_DB);
const kimera = 'kimera';
const hachiware = 'hachiware-hoa-kimera';
const contagion = 'brainrot-lay-lan';
const fusion = 'meo-brainrot-lai';

test('Kimera sang sân đối thủ và Hachiware có thể dùng đúng lá đó làm nguyên liệu', () => {
  let s = scenario({ db: library, turn: 2,
    p0: { hand: [kimera], mmz: [{ id: 'vo-tri' }], extra: [hachiware] },
    p1: { deck: ['vo-tri'] },
  });
  const k = uid(s, 0, 'hand'), m = uid(s, 0, 'extra'), partner = uid(s, 0, 'mmz');
  s = passAll(activate(s, 0, k));
  expect(s.cards[k]).toMatchObject({ zone: 'mmz', controller: 1, owner: 0, position: 'atk' });
  const legal = linkOptions(s, 0).find(option => option.monster === m);
  expect(legal?.materialSets).toEqual([[partner, k]]);
});

test('Brainrot Lây Lan dùng quái đối thủ đã ràng vào Fusion và trả nó vào bộ của chủ', () => {
  const cat = library.find(c => c.kind === 'monster' && c.tags.includes('meo') && c.monsterType === 'effect')!;
  let s = scenario({ db: library, turn: 2, p0: {
    mmz: [{ id: cat.id }], stz: [{ id: contagion, set: true, setTurn: 1 }], extra: [fusion],
  }, p1: { mmz: [{ id: 'vo-tri' }] } });
  const mine = uid(s, 0, 'mmz'), theirs = uid(s, 1, 'mmz'), host = uid(s, 0, 'extra');
  s = passAll(pick(activate(s, 0, uid(s, 0, 'stz')), 0, theirs));
  expect(contactFusionOptions(s, 0).find(e => e.monster === host)?.materialSets).toEqual([[mine, theirs]]);
  s = pick(act(s, 0, { type: 'extraSummon', method: 'contactFusion', uid: host }), 0, mine, theirs);
  if (s.prompt?.kind === 'zone') s = pick(s, 0, s.prompt.options[0]);
  s = passAll(s);
  expect(s.cards[theirs]).toMatchObject({ zone: 'deck', owner: 1 });
  expect(s.players[1].deck).toContain(theirs);
  expect(s.cards[host].summonMaterials).toEqual([mine, theirs]);
});

test('Chiikawa Nổi Giận giữ số Dũng Cảm của các nguyên liệu qua lúc rời sân', () => {
  let s = scenario({ db: library, turn: 2, p0: {
    mmz: [{ id: 'chiikawa-khoc' }, { id: 'momonga-doi-duoc-khen' }], extra: ['chiikawa-noi-gian'],
  } });
  const first = uid(s, 0, 'mmz'), second = uid(s, 0, 'mmz', 1), link = uid(s, 0, 'extra');
  s.cards[first].namedCounters = { 'dung-cam': 2 };
  s.cards[second].namedCounters = { 'dung-cam': 1 };
  s = pick(act(s, 0, { type: 'extraSummon', method: 'link', uid: link }), 0, first, second);
  if (s.prompt?.kind === 'zone') s = pick(s, 0, s.prompt.options[0]);
  s = passAll(s);
  expect(currentAtk(s, link)).toBe(2600);
});


test('Cá Rô chỉ mở thêm nguyên liệu trên tay sau khi tự loại khỏi mộ', () => {
  const cat = library.find(c => c.kind === 'monster' && c.tags.includes('meo') && c.monsterType === 'effect')!;
  let s = scenario({ db: library, turn: 2, p0: {
    mmz: [{ id: cat.id }], hand: ['brainrot-ban-phim'], gy: ['ca-ro-cam-dep-lao'], extra: [fusion],
  } });
  expect(contactFusionOptions(s, 0)).toEqual([]);
  const fish = uid(s, 0, 'gy'), material = uid(s, 0, 'hand');
  s = passAll(activate(s, 0, fish));
  expect(s.cards[fish].zone).toBe('banished');
  expect(contactFusionOptions(s, 0)[0].materialSets).toEqual([[material, uid(s, 0, 'mmz')]]);
});

test('Đổi đơn vị nhớ chiều nhân và chia riêng trước khi cộng một hoá đơn', () => {
  const c = library.find(x => x.id === 'kimera')!;
  const twoTargets = structuredClone(CARD_DB['don-vi-tu-do']);
  twoTargets.id = 'doi-don-vi-hai-muc-tieu-test';
  twoTargets.effects[0].actions![0].target!.count = 2;
  let s = scenario({ db: [...library, twoTargets], turn: 2, p0: {
    hand: [twoTargets.id], mmz: [{ id: c.id }],
  }, p1: { mmz: [{ id: c.id }] } });
  const x = uid(s, 0, 'mmz'), y = uid(s, 1, 'mmz');
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, x, y));
  expect(s.prompt).toMatchObject({ kind: 'mode', context: { unitChoice: x } });
  s = pick(s, 0, 0);
  expect(s.prompt).toMatchObject({ kind: 'mode', context: { unitChoice: y } });
  s = passAll(pick(s, 0, 1));
  expect(currentAtk(s, x)).toBe(Math.floor(c.atk! * 1.6 / 100) * 100);
  expect(currentAtk(s, y)).toBe(Math.floor(c.atk! / 1.6 / 100) * 100);
  expect(s.players[0].playerCounters?.['hoa-don']?.count).toBe(1);
});

test('Nhìn Gì chiến đấu bằng Damage Step ở Main 1 và giữ nguyên số đòn thường', () => {
  const xyz = cards.find(x => x.id.startsWith('nhin-gi-'))!.id;
  let s = scenario({ db: library, turn: 2, p0: {
    mmz: [{ id: xyz }], gy: ['vo-tri'],
  }, p1: { mmz: [{ id: 'vo-tri' }] } });
  const host = uid(s, 0, 'mmz'), target = uid(s, 1, 'mmz'), material = uid(s, 0, 'gy');
  attach(s, host, [material]);
  s = passAll(pick(activate(s, 0, host), 0, target));
  expect(s.phase).toBe('main1');
  expect(s.battleStep).toBeNull();
  expect(s.cards[host].attacksThisTurn).toBe(0);
  expect(s.cards[host].overlay).toEqual([]);
  expect(s.cards[target].zone).toBe('gy');
});

test('cắm mắt cho đúng người điều khiển thấy quái úp đối thủ', () => {
  const s = scenario({ db: library, turn: 2, p0: { stz: [{ id: 'mua-mat-di' }], mmz: [{ id: 'vo-tri', faceDown: true }] },
    p1: { mmz: [{ id: 'vo-tri', faceDown: true }] } });
  const own = uid(s, 0, 'mmz'), enemy = uid(s, 1, 'mmz');
  const viewer = viewFor(s, 0);
  expect(viewer.cards[enemy]).toMatchObject({ defId: 'vo-tri', faceUp: false });
  expect(viewer.choiceCards?.[enemy]).toBe('vo-tri');
  expect(viewFor(s, 1).cards[own]).toEqual({ uid: own, hidden: true });
});


test('lá Pendulum bị loại tạm chỉ trở về một Vùng Pendulum hợp lệ', () => {
  const scales = library.filter(c => c.pendulum && c.monsterType === 'effect').slice(0, 3);
  const s = scenario({ db: library, turn: 2, p0: {
    stz: [{ id: scales[0].id }], hand: [scales[1].id, scales[2].id],
  } });
  const prior = uid(s, 0, 'stz'), occupy = uid(s, 0, 'hand'), other = uid(s, 0, 'hand', 1);
  banishForReturn(s, prior, 0, 'endPhase', undefined, true);
  moveCard(s, occupy, 'stz', { index: 0, faceUp: true });
  const blocked = structuredClone(s);
  moveCard(blocked, other, 'stz', { index: 4, faceUp: true });
  returnDueBanished(s, 'end');
  returnDueBanished(blocked, 'end');
  expect(s.players[0].stz[4]).toBe(prior);
  expect(blocked.cards[prior].zone).toBe('gy');
  expect(blocked.players[0].stz.slice(1, 4)).toEqual([null, null, null]);
});

test('mọi lá từ đợt nguyên liệu và phản ứng trận đấu đều nạp đúng định nghĩa', () => {
  for (const c of cards) {
    const valid = validateCard(c);
    expect(valid.ok, valid.ok ? c.id : c.id + ': ' + valid.errors.join(', ')).toBe(true);
    if (valid.ok) expect(CARD_DB[c.id]).toEqual(valid.card);
  }
});
