import type { CardDef } from '../../src/cards/schema';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll, pick, RULE_CARDS } from '../rules/_util';

test('scroll can move every revealed card to the bottom in the chosen order', () => {
  const spell: CardDef = { id: 'scroll-test', name: 'Scroll', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'scrollDeck', count: 2, scrollTag: 'scroll-deck' }] }] };
  const state = scenario({ db: [spell, ...RULE_CARDS], p0: { hand: [spell.id], deck: ['r-l5', 'r-l7', 'r-zero'] } });
  const [first, second, third] = state.players[0].deck;
  const asked = passAll(activate(state, 0, uid(state, 0, 'hand')));
  expect(asked.prompt).toMatchObject({ kind: 'target', options: [first, second], min: 2, max: 2 });
  const resolved = passAll(pick(asked, 0, second, first));
  expect(resolved.players[0].deck).toEqual([third, second, first]);
  expect(resolved.eventsThisStep.filter(e => e.type === 'deckScrolled')).toEqual([
    expect.objectContaining({ cards: [first, second], player: 0 }),
  ]);
});
