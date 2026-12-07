import cards from '../../docs/balance/effects-expansion/counter-effects.json';
import { validateCard } from '../../src/cards/validate';
import type { CardDef } from '../../src/cards/schema';
import { currentAtk } from '../../src/engine/continuous';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

test('Stonks đọc số counter trước khi rời sân và bốc tối đa hai lá', () => {
  const destroy: CardDef = { id:'pha-phep-test', name:'Phá Phép', kind:'spell', subtype:'normal', tags:[],
    effects:[{type:'activate',target:{select:'chosen',filter:{kind:'spell',zone:'stz',side:'opponent'}},actions:[{type:'destroy'}]}] };
  let s = scenario({ db:[...Object.values(CARD_DB),destroy], turn:2, turnPlayer:1,
    p0:{stz:[{id:'stonks'}],deck:['vo-tri','khau-nghiep','phan-dame']},p1:{hand:[destroy.id]} });
  const holder=uid(s,0,'stz');
  s.cards[holder].namedCounters={stonks:6};
  s = passAll(pick(activate(s,1,uid(s,1,'hand')),1,holder));
  expect(s.players[0].hand).toHaveLength(2);
  expect(s.players[0].gy).toContain(holder);
  expect(s.cards[holder].namedCounters).toBeUndefined();
});

test('Ván này tui gánh chụp counter trước khi gửi chính nó làm chi phí', () => {
  let s = scenario({ db:Object.values(CARD_DB), turn:2, p0:{stz:[{id:'van-nay-tui-ganh'}]} });
  const source=uid(s,0,'stz');
  s.cards[source].namedCounters={ganh:4};
  s = passAll(activate(s,0,source,3));
  expect(s.players[0].gy).toContain(source);
  expect(s.players[1].lp).toBe(6800);
});

test('Ném Dép cho chọn bỏ qua hoặc chi đúng ba Donate khi giải quyết', () => {
  let s = scenario({ db:Object.values(CARD_DB), turn:2,
    p0:{hand:['nem-dep'],field:'phong-stream-cua-toc-truong'},p1:{mmz:[{id:'vo-tri'}]} });
  const opponent=uid(s,1,'mmz'), holder=uid(s,0,'field');
  const atk=currentAtk(s,opponent);
  s.cards[holder].namedCounters={donate:3};
  s = passAll(pick(activate(s,0,uid(s,0,'hand')),0,opponent));
  expect(s.prompt).toMatchObject({kind:'mode',player:0,options:[0,3]});
  const declined=passAll(pick(s,0,0));
  expect(currentAtk(declined,opponent)).toBe(atk-1000);
  expect(declined.cards[opponent].zone).toBe('mmz');
  expect(declined.cards[holder].namedCounters?.donate).toBe(3);
  const paid=passAll(pick(s,0,3));
  expect(paid.cards[opponent].zone).toBe('banished');
  expect(paid.cards[holder].namedCounters?.donate).toBe(0);
});

test('Tôi Bị Ngu giữ bài trên tay trước hiệu ứng bỏ bài của đối thủ', () => {
  let s = scenario({ db:Object.values(CARD_DB), turn:2, phase:'battle',
    p0:{mmz:[{id:'con-cai-nit'}]}, p1:{mmz:[{id:'toi-bi-ngu-dung-bat-toi-lam-gi'}],hand:['vo-tri']} });
  s.battleStep = 'start';
  const attacker=uid(s,0,'mmz'), defender=uid(s,1,'mmz'), protectedCard=uid(s,1,'hand');
  s = passAll(act(s,0,{type:'attack',attacker,target:defender}));
  expect(s.players[1].hand).toContain(protectedCard);
  expect(s.players[1].lp).toBe(6500);
});

test('Các lá của đợt counter có định nghĩa hợp lệ trong game', () => {
  for (const entry of cards) {
    const validated = validateCard(entry);
    if (!validated.ok) throw new Error(entry.id + ' ' + validated.errors.join(', '));
    expect(CARD_DB[entry.id]).toEqual(validated.card);
  }
});
