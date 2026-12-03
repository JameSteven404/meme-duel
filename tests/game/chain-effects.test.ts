import cards from '../../docs/balance/effects-expansion/chain-effects.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { hasStatic } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { moveCard } from '../../src/engine/zones';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const basic:CardDef={id:'phep-khoi-chuoi-test',name:'Phép mở chuỗi',kind:'spell',subtype:'normal',tags:[],
  effects:[{type:'activate',actions:[{type:'heal',amount:100}]}]};
const quote:CardDef={id:'rep-dau-do-test',name:'Rep Đấu Đồ',kind:'spell',subtype:'quickplay',tags:['dau-do'],
  effects:[{type:'activate',actions:[{type:'heal',amount:200}]}]};
const sets=Object.values(CARD_DB);
const library=[...sets,basic,quote];
type State=ReturnType<typeof scenario>;

function closeLinks(s:State):State {
  for(let i=0;i<10&&s.chain.length&&s.prompt?.kind==='priority';i++) s=act(s,s.prompt.player,{type:'pass'});
  return s;
}

test('Rớt Combo đọc đúng số mắt xích phía đối thủ sau khi chuỗi giải quyết', () => {
  let s=scenario({db:library,turn:2,p0:{hand:[basic.id]},p1:{stz:[
    {id:quote.id,set:true,setTurn:1},{id:'rot-combo-o-not-cuoi',set:true,setTurn:1}]}});
  const caller=uid(s,0,'hand'),reply=uid(s,1,'stz'),trap=uid(s,1,'stz',1);
  s=activate(s,0,caller);
  s=closeLinks(activate(s,1,reply));
  expect(s.completedChain).toMatchObject({links:2,lastBy:1,byPlayer:[1,1]});
  expect(legalActions(s,1)).toContainEqual({type:'activate',uid:trap,effectIndex:0});
  s=passAll(activate(s,1,trap));
  expect(s.players[0].lp).toBe(7300);
});

test.each([
  { lp: 8000, finalLp: 7700, drawn: 1 },
  { lp: 200, finalLp: 400, drawn: 0 },
])('Nhóm Chat xử lý phí bốc bài khi chủ sân có $lp LP', ({ lp, finalLp, drawn }) => {
  let s = scenario({ db: library, turn: 2, p0: { hand: [basic.id] }, p1: { lp, field: 'nhom-chat-dau-do',
    stz: [{ id: quote.id, set: true, setTurn: 1 }], deck: ['vo-tri', 'khau-nghiep'] } });
  s = activate(s, 0, uid(s, 0, 'hand'));
  s = passAll(activate(s, 1, uid(s, 1, 'stz')));
  expect(s.players[1].lp).toBe(finalLp);
  expect(s.players[1].hand).toHaveLength(drawn);
  expect(s.players[1].deck).toHaveLength(2 - drawn);
});

test('Rất Mạn Diệu chỉ nhận đúng một mục tiêu và tự úp nếu là rep cuối', () => {
  const source=(id:string,count:number):CardDef=>({id,name:id,kind:'spell',subtype:'normal',tags:[],
    effects:[{type:'activate',target:{select:'chosen',count,filter:{kind:'monster',zone:'mmz'}},
      actions:[{type:'destroy',target:{select:'chosen'}}]}]});
  const single=source('chinh-xac-mot-test',1),dual=source('hai-muc-tieu-test',2);
  function build(card:CardDef){
    const s=scenario({db:[...library,card],turn:2,p0:{hand:[card.id],mmz:[{id:'vo-tri'}]},
      p1:{mmz:[{id:'vo-tri'}],stz:[{id:'rat-man-dieu',set:true,setTurn:1}]}});
    const ours=uid(s,0,'mmz'),opponent=uid(s,1,'mmz'),trap=uid(s,1,'stz');
    const choices=card.id===single.id?[opponent]:[ours,opponent];
    return {s:pick(activate(s,0,uid(s,0,'hand')),0,...choices),trap,opponent};
  }
  let {s,trap,opponent}=build(single);
  s=passAll(activate(s,1,trap));
  expect(s.cards[opponent].zone).toBe('mmz');
  expect(s.cards[trap]).toMatchObject({zone:'stz',faceUp:false,setTurn:2});
  const a=build(dual);
  expect(legalActions(a.s,1)).not.toContainEqual({type:'activate',uid:a.trap,effectIndex:0});
});

test('Mèo Ngồi Lên Laptop chặn bốc và để phần sát thương giải quyết', () => {
  const drawAndDamage:CardDef={id:'boc-va-damage-test',name:'Bốc rồi gây sát thương',kind:'spell',
    subtype:'normal',tags:[],effects:[{type:'activate',actions:[{type:'draw',amount:1},{type:'damage',amount:600}]}]};
  let s=scenario({db:[...library,drawAndDamage],turn:2,p0:{hand:[drawAndDamage.id],deck:['vo-tri']},
    p1:{hand:['meo-ngoi-len-laptop']}});
  const cat=uid(s,1,'hand');
  s=activate(s,0,uid(s,0,'hand'));
  s=passAll(activate(s,1,cat));
  expect(s.cards[cat].zone).toBe('gy');
  expect(s.players[0].deck).toHaveLength(1);
  expect(s.players[0].hand).toHaveLength(0);
  expect(s.players[1].lp).toBe(7400);
});

test('Máy điều nhiệt giữ mục tiêu khi còn cùng lần đứng trên sân', () => {
  const d:CardDef={id:'hai-sao-test',name:'Quái hai sao',kind:'monster',monsterType:'normal',level:2,
    atk:100,def:100,tags:[],effects:[]};
  let s=scenario({db:[...library,d],turn:2,p0:{mmz:[{id:d.id}],
    stz:[{id:'what-was-general-grant-doing-on-the-thermostat',set:true,setTurn:1}]}});
  const victim=uid(s,0,'mmz'),trap=uid(s,0,'stz');
  s=passAll(pick(activate(s,0,trap),0,victim));
  expect(hasStatic(s,victim,'cannotBeTargeted')).toBe(true);
  expect(hasStatic(s,victim,'cannotBeDestroyedByEffect')).toBe(true);
  moveCard(s,victim,'hand');
  moveCard(s,victim,'mmz');
  expect(hasStatic(s,victim,'cannotBeTargeted')).toBe(false);
});

test('lô hiệu ứng chuỗi nạp đúng mọi lá đã xác thực', () => {
  for(const card of cards){
    const validated=validateCard(card);
    expect(validated,card.id).toMatchObject({ok:true});
    if(validated.ok) expect(CARD_DB[card.id],card.id).toEqual(validated.card);
  }
});
