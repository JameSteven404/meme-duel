import cards from '../../docs/balance/effects-expansion/summon-procedures.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { currentAtk } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { HAND_SUMMON } from '../../src/engine/summon';
import { buildTriggerChain, collectTriggers } from '../../src/engine/triggers';
import { viewFor } from '../../src/engine/view';
import { moveCard } from '../../src/engine/zones';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const library = Object.values(CARD_DB);
const normal = (uid: number) => ({ type:'normalSummon' as const, uid, tributes:[] });
const activateCard = (uid: number) => ({ type:'activate' as const, uid, effectIndex:0 });

test('Một Con Khỉ Đột triệu hồi từ tay bằng thủ tục gốc khi có năm quái đối thủ', () => {
  const monkeys = Array.from({length:5}, () => ({ id:'vo-tri' }));
  const s = scenario({db:library,turn:2,p0:{hand:['mot-con-khi-dot']},p1:{mmz:monkeys}});
  const monkey = uid(s,0,'hand');
  const summon = {type:'activate' as const,uid:monkey,effectIndex:HAND_SUMMON};
  expect(legalActions(s,0)).toContainEqual(summon);
  const result = act(s,0,summon);
  expect(result.chain).toHaveLength(0);
  expect(result.cards[monkey]).toMatchObject({zone:'mmz',properlySummoned:true,specialSummonedTurn:2});
  expect(result.players[0]).toMatchObject({normalSummonUsed:false,specialSummonsThisTurn:1});
  const four = scenario({db:library,turn:2,p0:{hand:['mot-con-khi-dot']},p1:{mmz:monkeys.slice(0,4)}});
  expect(legalActions(four,0)).not.toContainEqual({...summon,uid:uid(four,0,'hand')});
});

test('Herobrine tiêu Khoáng và không thể úp hoặc Triệu hồi thường', () => {
  const s = scenario({db:library,turn:2,p0:{hand:['da-xoa-herobrine'],field:'ban-che-tao',
    mmz:[{id:'vo-tri'}]}});
  const hero = uid(s,0,'hand'), field = s.players[0].field!;
  s.cards[field].namedCounters={khoang:4};
  expect(legalActions(s,0)).not.toContainEqual({type:'normalSummon',uid:hero,tributes:[uid(s,0,'mmz')]});
  expect(legalActions(s,0)).not.toContainEqual({type:'set',uid:hero,tributes:[uid(s,0,'mmz')]});
  const result=passAll(activate(s,0,hero,HAND_SUMMON));
  expect(result.cards[hero].zone).toBe('mmz');
  expect(result.cards[field].namedCounters?.khoang ?? 0).toBe(0);
});

test('một lần gọi hai Token kích hoạt nhóm đếm quái và không kích hoạt nhóm đếm lần', () => {
  let s=scenario({db:library,turn:2,p0:{hand:['goi-sen'],mmz:[{id:'vo-tri'}]},
    p1:{stz:[{id:'lui-lui-lui',set:true,setTurn:1},{id:'dung-tuong-bo',set:true,setTurn:1},
      {id:'miku-cam-binh-xit-muoi',set:true,setTurn:1}]}});
  const started = activate(s,0,uid(s,0,'hand'));
  s=started;
  for(let i=0;i<5 && s.chain.length && s.prompt?.kind==='priority';i++) s=act(s,s.prompt.player,{type:'pass'});
  expect(s.players[0].specialSummonsThisTurn).toBe(1);
  expect(s.players[0].specialSummonFacts).toHaveLength(2);
  const list=legalActions(s,1);
  expect(list).toContainEqual(activateCard(uid(s,1,'stz',0)));
  expect(list).not.toContainEqual(activateCard(uid(s,1,'stz',1)));
  expect(list).toContainEqual(activateCard(uid(s,1,'stz',2)));
  const unaffected=uid(s,0,'mmz');
  const oldAtk=currentAtk(s,unaffected);
  s=passAll(activate(s,1,uid(s,1,'stz',2)));
  expect(s.players[0].lp).toBe(7500);
  expect(currentAtk(s,unaffected)).toBe(oldAtk);
  expect(s.cards[uid(s,0,'mmz',1)].mods).toContainEqual(expect.objectContaining({stat:'atk',value:-800}));
});

test('Not Stonks tính hai lá bốc bởi hiệu ứng qua hai lần riêng', () => {
  const draw: CardDef={id:'bo-test',name:'Bốc bài',kind:'spell',subtype:'normal',tags:[],
    effects:[{type:'activate',actions:[{type:'draw',amount:1}]}]};
  let s=scenario({db:[...library,draw],turn:2,p0:{stz:[{id:'not-stonks'}]},
    p1:{hand:[draw.id,draw.id],deck:['vo-tri','vo-tri','vo-tri']},turnPlayer:1});
  s=passAll(activate(s,1,uid(s,1,'hand')));
  expect(s.players[1].effectDrawsThisTurn).toBe(1);
  expect(s.players[1].hand).toHaveLength(2);
  s=passAll(activate(s,1,uid(s,1,'hand')));
  expect(s.players[1].effectDrawsThisTurn).toBe(2);
  expect(s.players[1].hand).toHaveLength(1);
  expect(s.players[1].gy).toHaveLength(3);
});

test('Phiên Chợ Đông cho thêm đúng một lần Triệu hồi thường quái tối đa bốn sao', () => {
  let s=scenario({db:library,turn:2,p0:{stz:[{id:'phien-cho-dong'}],
    hand:['vo-tri','vo-tri','vo-tri','ong-noi-welt']}});
  const [first,second,third,welt]=s.players[0].hand;
  s=passAll(act(s,0,{type:'set',uid:first,tributes:[]}));
  expect(legalActions(s,0)).toContainEqual(normal(second));
  expect(legalActions(s,0)).not.toContainEqual({type:'set',uid:second,tributes:[]});
  expect(legalActions(s,0)).not.toContainEqual({type:'normalSummon',uid:welt,tributes:[first]});
  s=passAll(act(s,0,normal(second)));
  expect(legalActions(s,0)).not.toContainEqual(normal(third));
});

test('Lật Kèo Vương lấy Uno Reverse từ ô Pendulum và Plot twist từ sân', () => {
  let s=scenario({db:library,turn:2,p0:{stz:[{id:'uno-reverse'}],
    mmz:[{id:'plot-twist'}],extra:['lat-keo-vuong']}});
  const ruler=s.players[0].extra[0],scale=uid(s,0,'stz'),monster=uid(s,0,'mmz');
  s=act(s,0,{type:'extraSummon',uid:ruler,method:'contactFusion'});
  s=pick(s,0,scale,monster);
  s=passAll(pick(s,0,s.prompt!.options[0]));
  expect(s.cards[ruler].properlySummoned).toBe(true);
  for(const uid of [scale,monster]) expect(s.cards[uid]).toMatchObject({zone:'extra',faceUp:true});
});

test('À Ra Thế giữ lá úp và chỉ cho người xem nhận danh tính trong lượt thao tác', () => {
  let s=scenario({db:library,turn:2,p0:{hand:['a-ra-the']},p1:{stz:[{id:'khau-nghiep',set:true,setTurn:1}]}});
  const hidden=uid(s,1,'stz');
  s=passAll(act(s,0,normal(uid(s,0,'hand'))));
  expect(s.cards[hidden].faceUp).toBe(false);
  expect(viewFor(s,0).choiceCards).toMatchObject({[hidden]:'khau-nghiep'});
  expect(viewFor(s,1).choiceCards).toBeUndefined();
  s=passAll(act(s,0,{type:'nextPhase'}));
  expect(viewFor(s,0).choiceCards).toBeUndefined();
});

test('Hachune Miku đã rời mộ trước khi xếp trigger không mở chuỗi tìm bài', () => {
  const s=scenario({db:library,turn:2,p0:{hand:['hachune-miku'],deck:['miku-xoay-hanh-la']}});
  const hachune=uid(s,0,'hand'),sent=moveCard(s,hachune,'gy');
  const events=[...sent,...moveCard(s,hachune,'banished')];
  collectTriggers(s,events,0);
  buildTriggerChain(s);
  expect(s.cards[hachune].zone).toBe('banished');
  expect(s.chain).toHaveLength(0);
});

test('lô thủ tục triệu hồi nạp đủ định nghĩa hợp lệ', () => {
  for(const card of cards){
    const validated=validateCard(card);
    expect(validated,card.id).toMatchObject({ok:true});
    if(validated.ok) expect(CARD_DB[card.id],card.id).toEqual(validated.card);
  }
});



test('Quạ vỗ đạo chọn nguyên liệu của Xyz CKG làm phí để vô hiệu triệu hồi Extra', () => {
  const testXyz: CardDef={id:'xyz-kiem-tra',name:'Xyz kiểm tra',kind:'monster',monsterType:'xyz',rank:4,
    atk:2100,def:1700,tags:[],xyzMaterials:{count:2},effects:[]};
  let s=scenario({db:[...library,testXyz],turn:2,p0:{mmz:[{id:'vo-tri'},{id:'vo-tri'}],extra:[testXyz.id]},
    p1:{mmz:[{id:'chien-thang-bua-toi-ga',overlay:['vo-tri','vo-tri']}],
      stz:[{id:'qua-vo-dao-bat-luong-dung-lai-di-qua-khung-khiep',set:true,setTurn:1}]}});
  const xyz=s.players[0].extra[0],host=uid(s,1,'mmz'),[first,second]=s.cards[host].overlay;
  s=act(s,0,{type:'extraSummon',uid:xyz,method:'xyz'});
  s=pick(s,0,...s.prompt!.options);
  s=pick(s,0,s.prompt!.options[0]);
  expect(s.eventsThisStep).toContainEqual(expect.objectContaining({type:'summoning',from:'extra',card:xyz}));
  expect(s.prompt).toMatchObject({kind:'priority',player:1});
  s=activate(s,1,uid(s,1,'stz'));
  expect(s.prompt).toMatchObject({kind:'cost',options:[first,second]});
  s=passAll(pick(s,1,second));
  expect(s.cards[host].overlay).toEqual([first]);
  expect(s.cards[second].zone).toBe('gy');
  expect(s.cards[xyz]).toMatchObject({zone:'gy',properlySummoned:false});
  expect(s.players[0].specialSummonsThisTurn).toBe(0);
});


test('Cơm nước gì chưa để đối thủ chọn cách giải quyết', () => {
  let s=scenario({db:library,p0:{hand:['com-nuoc-gi-chua-nguoi-dep']},p1:{mmz:[{id:'vo-tri'}]}});
  s=act(s,0,normal(uid(s,0,'hand')));
  expect(s.prompt).toMatchObject({kind:'mode',player:1,options:[0,1]});
  s=passAll(pick(s,1,1));
  if(s.prompt?.kind==='target') s=passAll(pick(s,1,uid(s,1,'mmz')));
  expect(s.cards[uid(s,1,'mmz')].position).toBe('def');
  expect(s.players[1].lp).toBe(8000);
});

test('Standby đầu tiên giải quyết hiệu ứng của lá ngửa đã ở trên sân', () => {
  let s=scenario({db:library,phase:'draw',p0:{stz:[{id:'stonks'}]}});
  const source=uid(s,0,'stz');
  s=passAll(act(s,0,{type:'nextPhase'}));
  expect(s.phase).toBe('standby');
  expect(s.cards[source].namedCounters?.stonks).toBe(1);
});
