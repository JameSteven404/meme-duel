import cards from '../../docs/balance/effects-expansion/attack-rules.json';
import { validateCard } from '../../src/cards/validate';
import { PENDULUM_BASE } from '../../src/engine/pendulum';
import { viewFor } from '../../src/engine/view';

import type { CardDef } from '../../src/cards/schema';
import { currentAtk } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const xyz: CardDef = { id:'hallyu-xyz-test', name:'Xyz Hallyu', kind:'monster', monsterType:'xyz',
  tags:['hallyu'], rank:3, atk:2000, def:2000, effects:[] };
const defender: CardDef = { id:'defender-test',name:'Quái thủ',kind:'monster',monsterType:'normal',
  tags:[],level:3,atk:0,def:3000,effects:[] };

test('Oppa Gangnam Style cho tấn công từng quái một lần và giữ giới hạn đòn trực tiếp', () => {
  let s=scenario({db:[...Object.values(CARD_DB),xyz,defender],turn:2,
    p0:{hand:['oppa-gangnam-style'],mmz:[{id:xyz.id}]},
    p1:{mmz:[{id:defender.id,pos:'def'},{id:defender.id,pos:'def'}]} });
  const dancer=uid(s,0,'mmz'),a=uid(s,1,'mmz'),b=uid(s,1,'mmz',1);
  s=passAll(pick(activate(s,0,uid(s,0,'hand')),0,dancer));
  s=passAll(act(s,0,{type:'nextPhase'}));
  s=passAll(act(s,0,{type:'attack',attacker:dancer,target:a}));
  const moves=legalActions(s,0);
  expect(moves).not.toContainEqual({type:'attack',attacker:dancer,target:a});
  expect(moves).not.toContainEqual({type:'attack',attacker:dancer,target:null});
  expect(moves).toContainEqual({type:'attack',attacker:dancer,target:b});
  expect(currentAtk(s,dancer)).toBe(2300);
});

test('Rock Lee chỉ dùng đòn thứ hai với quái và sang lượt sau phải giữ thế thủ', () => {
  let s=scenario({db:[...Object.values(CARD_DB),defender],turn:2,
    p0:{mmz:[{id:'rock-lee-thao-ta'}]},p1:{mmz:[{id:defender.id,pos:'def'}],deck:['vo-tri']} });
  const lee=uid(s,0,'mmz'),blocker=uid(s,1,'mmz');
  s=passAll(activate(s,0,lee));
  expect(s.players[0].lp).toBe(6500);
  expect(currentAtk(s,lee)).toBe(2800);
  s=passAll(act(s,0,{type:'nextPhase'}));
  s=passAll(act(s,0,{type:'attack',attacker:lee,target:blocker}));
  expect(legalActions(s,0)).toContainEqual({type:'attack',attacker:lee,target:blocker});
  expect(legalActions(s,0)).not.toContainEqual({type:'attack',attacker:lee,target:null});
  for(let i=0;i<4&&s.phase!=='end';i++) s=passAll(act(s,0,{type:'nextPhase'}));
  expect(s.phase).toBe('end');
  expect(s.cards[lee].position).toBe('def');
});

test('Sudowoodo giữ nguyên khi bị phá lúc úp, rồi tự lật và chặn đòn tấn công', () => {
  const destroy: CardDef = { id:'pha-quai-test',name:'Phá quái',kind:'spell',subtype:'normal',tags:[],
    effects:[{type:'activate',actions:[{type:'destroy',target:{select:'all',filter:{side:'opponent',zone:'mmz'}}}]}] };
  let s=scenario({db:[...Object.values(CARD_DB),destroy,xyz],turn:2,
    p0:{hand:[destroy.id],mmz:[{id:xyz.id}]},p1:{mmz:[{id:'sudowoodo-gia-lam-cay',faceDown:true,pos:'def'}]} });
  const tree=uid(s,1,'mmz');
  s=passAll(activate(s,0,uid(s,0,'hand')));
  expect(s.cards[tree].zone).toBe('mmz');
  expect(s.cards[tree].faceUp).toBe(false);
  s=passAll(act(s,0,{type:'nextPhase'}));
  s=passAll(act(s,0,{type:'attack',attacker:uid(s,0,'mmz'),target:tree}));
  expect(s.cards[tree].faceUp).toBe(true);
  expect(s.cards[tree].zone).toBe('mmz');
  expect(s.players.map(p=>p.lp)).toEqual([8000,8000]);
});

test('Tỏi Chim vô hiệu đòn rồi trả đúng hai quái, kể cả quái Extra Deck', () => {
  let s=scenario({db:[...Object.values(CARD_DB),xyz,defender],turn:2,
    p0:{mmz:[{id:xyz.id}]},p1:{mmz:[{id:defender.id,pos:'def'}],stz:[{id:'toi-chim-toi-chim',set:true,setTurn:1}]} });
  const a=uid(s,0,'mmz'),b=uid(s,1,'mmz');
  s=passAll(act(s,0,{type:'nextPhase'}));
  s=act(s,0,{type:'attack',attacker:a,target:b});
  s=passAll(activate(s,1,uid(s,1,'stz')));
  expect(s.cards[a].zone).toBe('extra');
  expect(s.cards[b].zone).toBe('hand');
  expect(s.players.map(p=>p.lp)).toEqual([8000,8000]);
});

test('lô đòn đánh nạp đúng mọi định nghĩa đã xác thực', () => {
  for (const card of cards) {
    const result=validateCard(card);
    expect(result,card.id).toMatchObject({ok:true});
    if (result.ok) expect(CARD_DB[card.id],card.id).toEqual(result.card);
  }
});

test.each([0,1])('Lật kèo chỉ cho người chọn xem lá ở đỉnh và đặt lại theo lựa chọn %s', choice => {
  let s=scenario({db:Object.values(CARD_DB),turn:2,
    p0:{stz:[{id:'toi-biet-nhung-khong-the-chung-minh'}]},p1:{deck:['vo-tri','phan-dame']} });
  const [top,next]=s.players[1].deck;
  s=passAll(activate(s,0,uid(s,0,'stz'),PENDULUM_BASE));
  expect(s.prompt).toMatchObject({player:0,kind:'mode',options:[0,1]});
  expect(viewFor(s,0).choiceCards).toMatchObject({[top]:'vo-tri'});
  expect(viewFor(s,1).choiceCards).toBeUndefined();
  expect(viewFor(s,1).log.join(' ')).not.toContain(CARD_DB['vo-tri'].name);
  s=passAll(pick(s,0,choice));
  expect(s.players[1].deck).toEqual(choice===0?[top,next]:[next,top]);
});

test('Tộc Trưởng Nhảy Dù trừ Donate, chọn ô và gây đúng nửa sát thương trực tiếp', () => {
  let s=scenario({db:[...Object.values(CARD_DB),defender],turn:2,
    p0:{hand:['toc-truong-nhay-du','toc-truong-ha-hoc-mom'],field:'phong-stream-cua-toc-truong'},
    p1:{mmz:[{id:defender.id,pos:'def'}]} });
  const stream=s.players[0].field!, mixi=uid(s,0,'hand',1);
  s.cards[stream].namedCounters={donate:1};
  s=passAll(activate(s,0,uid(s,0,'hand')));
  if(s.prompt?.kind==='target') s=passAll(pick(s,0,mixi));
  expect(s.prompt).toMatchObject({kind:'zone',options:[0,1,2,3,4]});
  s=passAll(pick(s,0,3));
  expect(s.players[0].mmz[3]).toBe(mixi);
  expect(s.cards[stream].namedCounters?.donate ?? 0).toBe(0);
  s=passAll(act(s,0,{type:'nextPhase'}));
  s=passAll(act(s,0,{type:'attack',attacker:mixi,target:null}));
  expect(s.players[1].lp).toBe(7450);
});
