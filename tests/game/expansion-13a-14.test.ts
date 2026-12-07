import { hasStatic } from '../../src/engine/continuous';
import { setCounters } from '../../src/engine/effects/counters';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

test('IGL lật Caster ở thế thủ để tìm đồng đội mà không cho Caster tấn công', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 3, p0: {
    mmz: [{ id: 'igl-bomman-call-team', faceDown: true }, { id: 'caster-giai-ao-lang', faceDown: true }],
    deck: ['alo-vu-ha-vu', 'vo-tri'],
  } });
  const [igl, caster, teammate] = [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1), uid(s, 0, 'deck')];
  s.cards[igl].setTurn = 1;
  s = act(s, 0, { type: 'flipSummon', uid: igl });
  s = passAll(pick(s, 0, caster));
  expect(s.cards[caster]).toMatchObject({ faceUp: true, position: 'def' });
  expect(hasStatic(s, caster, 'cannotAttack')).toBe(true);
  expect(s.prompt?.options).toEqual([teammate]);
  s = pick(s, 0, teammate);
  expect(s.players[0].hand).toContain(teammate);
});

test('Bomman gài đủ C4 lên lá úp và Studio 500Bros cho bốc bài', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 3,
    p0: { field: 'studio-500bros', mmz: [{ id: 'bomman-nguoi-min', faceDown: true }], deck: ['vo-tri'] },
    p1: { mmz: [{ id: 'cam-goc', faceDown: true }] },
  });
  const bomman = uid(s, 0, 'mmz'), target = uid(s, 1, 'mmz'), draw = uid(s, 0, 'deck');
  s.cards[bomman].setTurn = 1;
  setCounters(s.cards[target], 1, 'c4');
  s = act(s, 0, { type: 'flipSummon', uid: bomman });
  expect(s.prompt?.options).toEqual([target]);
  s = passAll(pick(s, 0, target));
  expect(s.players[1].gy).toContain(target);
  expect(s.players[0].hand).toContain(draw);
});

test('Vào Đội Hình dùng hai quái úp và không kích hoạt hiệu ứng Lật của nguyên liệu', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    hand: ['vao-doi-hinh'], extra: ['hai-caster-mot-tran'],
    mmz: [{ id: 'bomman-nguoi-min', faceDown: true }, { id: 'kip-no', faceDown: true }, { id: 'bomman-nguoi-min' }],
  }, p1: { mmz: [{ id: 'vo-tri' }] } });
  const spell = uid(s, 0, 'hand'), fusion = uid(s, 0, 'extra');
  const material = [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1)];
  s = passAll(activate(s, 0, spell));
  s = pick(s, 0, fusion);
  expect(s.prompt?.options).toEqual(material);
  s = act(s, 0, { type: 'respond', promptId: s.prompt!.id, choice: material });
  s = passAll(pick(s, 0, 0));
  expect(s.players[0].mmz[0]).toBe(fusion);
  expect(s.cards[fusion].summonMaterials).toEqual(material);
  expect(s.pendingTriggers).toHaveLength(0);
  expect(s.log.some(line => line.includes('kích hoạt') && line.includes('Bomman — Người Mìn'))).toBe(false);
});

test('Giữ Site chuyển đòn trực tiếp sang quái vừa úp và cho quái lật trong chiến đấu', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2, turnPlayer: 1, phase: 'battle', p0: {
    hand: ['bomman-nguoi-min'], stz: [{ id: 'giu-site', set: true, setTurn: 1 }],
  }, p1: { mmz: [{ id: 'vo-tri' }] } });
  s.battleStep = 'start';
  const source = uid(s, 0, 'stz'), defender = uid(s, 0, 'hand'), attacker = uid(s, 1, 'mmz');
  s = act(s, 1, { type: 'attack', attacker, target: null });
  expect(legalActions(s, 0)).toContainEqual({ type: 'activate', uid: source, effectIndex: 0 });
  s = passAll(activate(s, 0, source));
  s = pick(s, 0, defender);
  expect(s.players[0].lp).toBe(8000);
  expect(s.cards[defender].faceUp).toBe(true);
  expect(s.log.some(line => line.includes('chọn lại mục tiêu'))).toBe(false);
});
