import type { CardDef } from '../../src/cards/schema';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll } from '../rules/_util';

test('hiệu ứng Phép Duy trì vẫn giải quyết khi đã gửi chính nó xuống mộ để trả chi phí', () => {
  const spell: CardDef = { id: 'fund', name: 'Phép thử', kind: 'spell', subtype: 'continuous', tags: [],
    effects: [{ type: 'ignition', cost: [{ type: 'sendToGrave', target: { select: 'self' } }],
      actions: [{ type: 'heal', amount: 500 }] }] };
  let s = scenario({ db: [spell], p0: { stz: [{ id: spell.id }] } });
  const source = uid(s, 0, 'stz');
  s = passAll(activate(s, 0, source));
  expect(s.cards[source].zone).toBe('gy');
  expect(s.players[0].lp).toBe(8500);
});
