import { currentAtk } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB).filter(c => c.tags.includes('wrapped'));

test.each(['grit-collective', 'cosmic-stereo-club'])('Wrapped: %s cần đủ ba quái 4 sao', (boss) => {
  const materials = ['the-specialist', 'the-jukeboxer', 'the-early-adopter'];
  const canSummon = (count: number) => {
    const s = scenario({ db, p0: { mmz: materials.slice(0, count).map(id => ({ id })), extra: [boss] } });
    return legalActions(s, 0).some(action => action.type === 'extraSummon' && action.uid === uid(s, 0, 'extra'));
  };
  expect(canSummon(2)).toBe(false);
  expect(canSummon(3)).toBe(true);
});

test('Wrapped: triệu hồi Xyz, tháo The Deep Diver và gọi lại The Nomad ở thế thủ', () => {
  let s = scenario({ db, p0: { mmz: [{ id: 'the-deep-diver' }, { id: 'the-replayer' }],
    extra: ['club-serotonin'], gy: ['the-nomad'], deck: ['the-adventurer'],
  } });
  const diver = uid(s, 0, 'mmz'), replayer = uid(s, 0, 'mmz', 1);
  const club = uid(s, 0, 'extra'), nomad = uid(s, 0, 'gy');
  s = act(s, 0, { type: 'extraSummon', uid: club, method: 'xyz' });
  s = passAll(pick(pick(s, 0, diver, replayer), 0, 0));
  expect(s.cards[club].overlay).toEqual([diver, replayer]);
  s = passAll(pick(activate(s, 0, club), 0, diver));
  expect(s.prompt?.kind).toBe('optionalTrigger');
  s = passAll(pick(s, 0, s.prompt!.options[0]));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [nomad] });
  s = passAll(pick(s, 0, nomad));
  expect(s.cards[nomad]).toMatchObject({ zone: 'mmz', position: 'def' });
  expect(s.cards[club].overlay).toEqual([replayer]);
  expect(s.players[0].hand.map(u => s.cards[u].defId)).toEqual(['the-adventurer']);
});

test('Wrapped: Alchemist hồi 600 LP và Shapeshifter tăng 1000 ATK theo cân bằng cuối', () => {
  let s = scenario({ db, p0: { mmz: [{ id: 'the-deep-diver' }], gy: ['the-adventurer'],
    hand: ['alchemist', 'shapeshifter'], deck: ['collector'],
  } });
  const [alchemist, shifter] = s.players[0].hand;
  const diver = uid(s, 0, 'mmz'), adventurer = uid(s, 0, 'gy'), collector = uid(s, 0, 'deck');
  s = passAll(pick(activate(s, 0, alchemist), 0, adventurer));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [collector] });
  s = passAll(pick(s, 0, collector));
  expect(s.players[0].lp).toBe(8600);
  expect(s.cards[adventurer].zone).toBe('deck');
  s = passAll(pick(activate(s, 0, shifter), 0, diver));
  expect(s.cards[diver].position).toBe('def');
  s = passAll(pick(s, 0, diver));
  expect(currentAtk(s, diver)).toBe(2000);
});

test('The Nomad chỉ tự triệu hồi khi đối thủ có quái và sân mình trống', () => {
  const choices = (own: boolean, enemy: boolean) => {
    const s = scenario({ db, p0: { hand: ['the-nomad'], mmz: own ? [{ id: 'the-adventurer' }] : [] },
      p1: { mmz: enemy ? [{ id: 'the-adventurer', faceDown: true }] : [] } });
    return legalActions(s, 0).some(a => a.type === 'activate' && a.uid === uid(s, 0, 'hand'));
  };
  expect([choices(false, true), choices(false, false), choices(true, true)]).toEqual([true, false, false]);
});
