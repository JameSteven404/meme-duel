import cards from '../../docs/balance/effects-expansion/destruction-rules.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { currentAtk } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { moveCard } from '../../src/engine/zones';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const library=Object.values(CARD_DB);
const destroy:CardDef={
  id:'pha-muc-tieu-test',name:'Phá mục tiêu',kind:'spell',subtype:'normal',tags:[],
  effects:[{type:'activate',target:{select:'chosen',filter:{zone:['mmz','emz'],side:'opponent'}},actions:[{type:'destroy'}]}],
};
const libraryWithDestroy=[...library,destroy];
type State=ReturnType<typeof scenario>;

function destroyBy(s:State,p:0|1,victim:number):State {
  return passAll(pick(activate(s,p,uid(s,p,'hand')),p,victim));
}
const next=(s:State)=>passAll(act(s,s.turnPlayer,{type:'nextPhase'}));

test('Chằn Tinh dùng một vật tế khi có Đầm Lầy và chỉ bóc một lớp mỗi lượt', () => {
  const swamp=cards.find(c=>c.id.includes('dam-lay'))!.id;
  const board=scenario({db:libraryWithDestroy,turn:2,p0:{field:swamp,hand:['chan-tinh-co-nhieu-lop'],mmz:[{id:'vo-tri'}]}});
  expect(legalActions(board,0)).toContainEqual({type:'normalSummon',uid:uid(board,0,'hand'),tributes:[uid(board,0,'mmz')]});
  let s=scenario({db:libraryWithDestroy,turn:2,turnPlayer:1,
    p0:{mmz:[{id:'chan-tinh-co-nhieu-lop'}]},p1:{hand:[destroy.id,destroy.id]}});
  const target=uid(s,0,'mmz');
  s=destroyBy(s,1,target);
  expect(s.cards[target].zone).toBe('mmz');
  expect(currentAtk(s,target)).toBe(1800);
  s=destroyBy(s,1,target);
  expect(s.cards[target].zone).toBe('gy');
});

test('Patapim bị phá về bộ rồi cho bốc một lá', () => {
  let s=scenario({db:libraryWithDestroy,turn:2,turnPlayer:1,
    p0:{mmz:[{id:'brr-brr-patapim'}],deck:['vo-tri']},p1:{hand:[destroy.id]}});
  const target=uid(s,0,'mmz');
  s=destroyBy(s,1,target);
  expect(['deck','hand']).toContain(s.cards[target].zone);
  expect(s.players[0].hand).toHaveLength(1);
  expect(s.players[0].deck).toHaveLength(1);
  expect(s.players[0].gy).toHaveLength(0);
});

test('Fan Cứng gửi chính mình từ tay để thay cho Xyz Hallyu bị phá', () => {
  const fanHost:CardDef={id:'idol-test',name:'Idol',kind:'monster',monsterType:'xyz',
    rank:4,atk:2000,def:2000,tags:['hallyu'],xyzMaterials:{count:2},effects:[]};
  let s=scenario({db:[...libraryWithDestroy,fanHost],turn:2,turnPlayer:1,p0:{
    hand:['fan-cung-cam-que-co-vu'],mmz:[{id:fanHost.id}]},p1:{hand:[destroy.id]}});
  const target=uid(s,0,'mmz'), fan=uid(s,0,'hand');
  s=destroyBy(s,1,target);
  expect(s.cards[target].zone).toBe('mmz');
  expect(s.cards[fan].zone).toBe('gy');
});

test('Rolling Girl sang ô Pendulum khi bị phá và trở lại tại Standby của mình', () => {
  let s=scenario({db:libraryWithDestroy,turn:2,turnPlayer:1,
    p0:{mmz:[{id:'rolling-girl'}],deck:['vo-tri']},p1:{hand:[destroy.id]}});
  const girl=uid(s,0,'mmz');
  s.cards[girl].mods.push({stat:'atk',mode:'add',value:1000,untilTurn:null,source:girl});
  s=destroyBy(s,1,girl);
  expect(s.players[0].stz[0]).toBe(girl);
  expect(s.cards[girl].mods).toHaveLength(0);
  s=passAll(act(s,1,{type:'nextPhase',to:'end'}));
  s=next(s);
  s=next(s);
  expect([s.turn,s.phase,s.cards[girl].zone]).toEqual([3,'standby','mmz']);
  expect(s.cards[girl].specialSummonedTurn).toBe(3);
});

test.each(['toi-kho-qua-roi', 'rolling-girl'])('%s về Extra Deck khi bị phá dưới quyền đối thủ', id => {
  let s = scenario({ db: libraryWithDestroy, turn: 2, p0: {
    mmz: [{ id: 'vo-tri' }, { id }], stz: [{ id: destroy.id, set: true }],
  } });
  const attacker = uid(s, 0, 'mmz'), target = uid(s, 0, 'mmz', 1), occupied = uid(s, 0, 'stz');
  moveCard(s, target, 'mmz', { controller: 1 });
  expect(s.players[1].stz[0]).toBeNull();
  s = next(s);
  s = passAll(act(s, 0, { type: 'attack', attacker, target }));
  expect(s.cards[target]).toMatchObject({ zone: 'extra', controller: 0, faceUp: true });
  expect(s.players[0].extra).toContain(target);
  expect(s.players[0].stz[0]).toBe(occupied);
  expect(s.players[1].stz[0]).toBeNull();
});

test('Mafuyu tích Gánh Nặng rồi gọi Synchro niigo mà không ghi triệu hồi đúng cách', () => {
  const niigo:CardDef={id:'niigo-test',name:'Niigo',kind:'monster',monsterType:'synchro',level:6,atk:2000,
    def:1000,tags:['niigo'],synchroMaterials:{nonTunerMin:1},effects:[]};
  let s=scenario({db:[...libraryWithDestroy,niigo],turn:2,turnPlayer:1,
    p0:{mmz:[{id:'mafuyu-mat-vo-hon'}],extra:[niigo.id]},p1:{hand:[destroy.id,destroy.id,destroy.id]}});
  const mf=uid(s,0,'mmz'),n=s.players[0].extra[0];
  for(let i=1;i<=2;i++){
    s=destroyBy(s,1,mf);
    expect(s.cards[mf].namedCounters?.['ganh-nang']).toBe(i);
  }
  s=destroyBy(s,1,mf);
  if(s.prompt?.kind==='target') s=passAll(pick(s,0,n));
  expect(s.cards[mf].zone).toBe('gy');
  expect(s.cards[n]).toMatchObject({zone:'mmz',properlySummoned:false});
});

test('Thi Online miễn phá đúng một trận đánh rồi hết hiệu lực', () => {
  let s=scenario({db:library,turn:2,
    p0:{mmz:[{id:'vo-tri'},{id:'vo-tri'}]},p1:{mmz:[{id:'thi-online-treo-thoi-khoa-bieu',faceDown:true}]}});
  const a=uid(s,0,'mmz'),b=uid(s,0,'mmz',1),target=uid(s,1,'mmz');
  s=next(s);
  s=passAll(act(s,0,{type:'attack',attacker:a,target}));
  expect(s.cards[target]).toMatchObject({zone:'mmz',faceUp:true,namedCounters:{'tin-chi':1}});
  s=passAll(act(s,0,{type:'attack',attacker:b,target}));
  expect(s.cards[target].zone).toBe('gy');
});

test('lô thay thế phá hủy nạp đúng mọi lá đã xác thực', () => {
  for(const card of cards){
    const validated=validateCard(card);
    expect(validated,card.id).toMatchObject({ok:true});
    if(validated.ok) expect(CARD_DB[card.id],card.id).toEqual(validated.card);
  }
});
