import cards from '../../docs/balance/effects-expansion/zone-control.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { currentAtk, graveEffectsBlocked, hasStatic } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { canUseMaterial } from '../../src/engine/materials';
import { canSpecialSummon } from '../../src/engine/summonLimits';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const library=Object.values(CARD_DB);
const regular=(uid:number)=>({type:'normalSummon' as const,uid,tributes:[]});
const advance=(s:ReturnType<typeof scenario>)=>passAll(act(s,s.turnPlayer,{type:'nextPhase'}));

test('Trà Xanh trả quái ở End Phase và giới hạn tấn công, nguyên liệu khi chiếm quyền', () => {
  let s=scenario({db:library,turn:2,p0:{hand:['tra-xanh']},p1:{mmz:[{id:'vo-tri'}]}});
  const victim=uid(s,1,'mmz');
  s=act(s,0,regular(uid(s,0,'hand')));
  expect(s.prompt).toMatchObject({kind:'target',player:0,options:[victim]});
  s=passAll(pick(s,0,victim));
  expect(s.cards[victim].controller).toBe(0);
  expect(hasStatic(s,victim,'cannotAttack')).toBe(true);
  for(const use of ['fusion','ritual','synchro','xyz','link'] as const)
    expect(canUseMaterial(s,victim,use)).toBe(false);
  s=passAll(act(s,0,{type:'nextPhase',to:'end'}));
  expect(s.phase).toBe('end');
  expect(s.cards[victim].controller).toBe(1);
  expect(hasStatic(s,victim,'cannotAttack')).toBe(false);
  expect(canUseMaterial(s,victim,'xyz')).toBe(true);
});

test('Phòng Trọ giữ mộ chủ sân trước hiệu ứng đối thủ và tăng ATK cho quái Toang', () => {
  const banish:CardDef={id:'loai-bo-test',name:'Loại bỏ',kind:'spell',subtype:'normal',tags:[],
    effects:[{type:'activate',target:{select:'chosen',filter:{side:'opponent',zone:'gy'}},actions:[{type:'banish'}]}]};
  const toang:CardDef={id:'toang-test',name:'Toang',kind:'monster',monsterType:'effect',
    level:4,atk:1400,def:500,tags:['toang'],effects:[]};
  const state=scenario({db:[...library,banish,toang],turn:2,p0:{hand:[banish.id]},
    p1:{field:'phong-tro-8-met-vuong',mmz:[{id:toang.id}],gy:['vo-tri']}});
  const action={type:'activate',uid:uid(state,0,'hand'),effectIndex:0};
  expect(legalActions(state,0)).not.toContainEqual(action);
  expect(currentAtk(state,uid(state,1,'mmz'))).toBe(1700);
});

test('Oda Nghỉ Tuần khóa cả hiệu ứng lẫn triệu hồi từ mộ qua hết lượt đối thủ', () => {
  let s=scenario({db:library,turn:2,p0:{stz:[{id:'oda-nghi-tuan',set:true,setTurn:1}]}});
  s=passAll(activate(s,0,uid(s,0,'stz')));
  for(const p of [0,1] as const) {
    expect(graveEffectsBlocked(s,p)).toBe(true);
    expect(canSpecialSummon(s,p,CARD_DB['vo-tri'],'effect','gy')).toBe(false);
    expect(canSpecialSummon(s,p,CARD_DB['vo-tri'],'effect','hand')).toBe(true);
  }
  expect(graveEffectsBlocked({...s,turn:3},0)).toBe(true);
  expect(graveEffectsBlocked({...s,turn:4},0)).toBe(false);
});

test('Box Box giữ Level trước khi trả bài và chỉ chọn một lá F1 khác từ tay', () => {
  const f1=(id:string,level:number):CardDef=>({id,name:id,kind:'monster',monsterType:'normal',
    level,atk:1500,def:1000,tags:['f1'],effects:[]});
  const four=f1('f1-bon-sao-test',4),five=f1('f1-nam-sao-test',5);
  let s=scenario({db:[...library,four,five],turn:2,p0:{mmz:[{id:four.id}],hand:['box-box',five.id,four.id]}});
  const [spell,eligible]=s.players[0].hand, field=uid(s,0,'mmz');
  s.cards[field].mods.push({stat:'level',value:1,mode:'add',untilTurn:2,source:field});
  s=passAll(pick(activate(s,0,spell),0,field));
  expect(s.prompt).toMatchObject({kind:'target',player:0,options:[eligible]});
  s=passAll(pick(s,0,eligible));
  expect(s.cards[eligible].zone).toBe('mmz');
  expect(s.cards[field].zone).toBe('hand');
});

test('Đây Là Nether chỉ Đào khi quái trở lại đúng Standby của chủ hiệu ứng', () => {
  const stone:CardDef={id:'khoi-test',name:'Khối',kind:'monster',monsterType:'normal',level:4,
    atk:1500,def:700,tags:['khoi'],effects:[]};
  let s=scenario({db:[...library,stone],turn:2,p0:{field:'ban-che-tao',hand:['day-la-nether'],
    mmz:[{id:stone.id}],deck:['vo-tri']},p1:{deck:['vo-tri']}});
  const source=s.players[0].field!, victim=uid(s,0,'mmz');
  s=passAll(pick(activate(s,0,uid(s,0,'hand')),0,victim));
  expect(s.cards[victim]).toMatchObject({zone:'banished',temporaryBanish:{turn:4,phase:'standby'}});
  expect(s.cards[source].namedCounters?.khoang ?? 0).toBe(0);
  s=passAll(act(s,0,{type:'nextPhase',to:'end'}));
  s=advance(s);
  s=advance(s);
  expect([s.turn,s.phase,s.cards[victim].zone]).toEqual([3,'standby','banished']);
  for(let i=0;i<9 && !(s.turn===4&&s.phase==='standby');i++) s=advance(s);
  expect([s.turn,s.phase,s.cards[victim].zone]).toEqual([4,'standby','mmz']);
  expect(s.cards[source].namedCounters?.khoang).toBe(1);
});

test('lá khóa nguyên liệu Reels đánh dấu cả nhóm triệu hồi cùng lúc', () => {
  let s=scenario({db:library,turn:2,p0:{hand:['goi-sen']},
    p1:{stz:[{id:'meme-ma-se-khien-cho-kenh-ban-bay-mau-dung-theo-nghia-den',set:true,setTurn:1}]}});
  s=activate(s,0,uid(s,0,'hand'));
  for(let i=0;i<5 && s.chain.length && s.prompt?.kind==='priority';i++) s=act(s,s.prompt.player,{type:'pass'});
  s=passAll(activate(s,1,uid(s,1,'stz')));
  for(const token of s.players[0].mmz.filter(u=>u!==null)) {
    expect(canUseMaterial(s,token,'synchro')).toBe(false);
    expect(canUseMaterial({...s,turn:3},token,'synchro')).toBe(false);
    expect(canUseMaterial({...s,turn:4},token,'synchro')).toBe(true);
  }
});

test('lô điều khiển và vùng bài nạp đủ định nghĩa hợp lệ', () => {
  for(const card of cards){
    const validated=validateCard(card);
    expect(validated,card.id).toMatchObject({ok:true});
    if(validated.ok) expect(CARD_DB[card.id],card.id).toEqual(validated.card);
  }
});



test('Bóng Rung Ba Lần Rồi Vỡ lấy lại quái và trừ LP tại End Phase', () => {
  let s=scenario({db:library,turn:2,p0:{hand:['tra-xanh']},
    p1:{mmz:[{id:'vo-tri'}],stz:[{id:'bong-rung-ba-lan-roi-vo',set:true,setTurn:1}]}});
  const victim=uid(s,1,'mmz'), trap=uid(s,1,'stz');
  s=act(s,0,regular(uid(s,0,'hand')));
  s=pick(s,0,victim);
  for(let i=0;i<6&&s.chain.length&&s.prompt?.kind==='priority';i++) s=act(s,s.prompt.player,{type:'pass'});
  expect(s.cards[victim].controller).toBe(0);
  s=passAll(activate(s,1,trap));
  s=passAll(act(s,0,{type:'nextPhase',to:'end'}));
  expect(s.cards[victim].controller).toBe(1);
  expect(s.players[0].lp).toBe(7000);
});
