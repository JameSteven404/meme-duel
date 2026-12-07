import cards from '../../docs/balance/effects-expansion/damage-step.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { currentAtk } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const library=Object.values(CARD_DB);
type State=ReturnType<typeof scenario>;
const next=(s:State)=>passAll(act(s,s.turnPlayer,{type:'nextPhase'}));
const battle=next;
const weakerDefender:CardDef={id:'thu-yeu-test',name:'Thế thủ yếu',kind:'monster',monsterType:'normal',
  atk:0,def:1000,level:4,tags:[],effects:[]};

test('Một Phát Deagle phá quái thế thủ khi bắt đầu Damage Step', () => {
  let s=scenario({db:[...library,weakerDefender],turn:2,p0:{mmz:[{id:'mot-phat-deagle'}]},
    p1:{mmz:[{id:weakerDefender.id,faceDown:true}]}});
  const attacker=uid(s,0,'mmz'),defender=uid(s,1,'mmz');
  s=battle(s);
  s=passAll(act(s,0,{type:'attack',attacker,target:defender}));
  expect(s.cards[defender].zone).toBe('gy');
  expect(s.cards[defender].destroyedByBattleTurn).toBeUndefined();
  expect(s.players[1].lp).toBe(8000);
});

test('Zoro Ngủ Trưa chỉ đổi thế và tăng ATK khi Damage Step kết thúc', () => {
  let s=scenario({db:library,turn:2,p0:{mmz:[{id:'vo-tri'}]},
    p1:{mmz:[{id:'zoro-ngu-trua',pos:'def'}]}});
  const attacker=uid(s,0,'mmz'),zoro=uid(s,1,'mmz');
  s=battle(s);
  s=passAll(act(s,0,{type:'attack',attacker,target:zoro}));
  expect(s.cards[zoro].zone).toBe('mmz');
  expect(s.cards[zoro].position).toBe('atk');
  expect(currentAtk(s,zoro)).toBe(2100);
});

test('Khúc Gỗ Múa Ba Lê chỉ tung xu một lần dù đã nhận thêm một đòn đánh', () => {
  let s = scenario({ db: library, turn: 2, p0: { mmz: [{ id: 'khuc-go-mua-ba-le' }] } });
  // Seed 0 cho hai lần tung đầu đều ngửa.
  s.rng = 0;
  const strike = { type: 'attack', attacker: uid(s, 0, 'mmz'), target: null } as const;
  s = battle(s);
  s = passAll(act(s, 0, strike));
  expect(legalActions(s, 0)).toContainEqual(strike);
  s = passAll(act(s, 0, strike));
  expect(s.players[1].lp).toBe(3000);
  expect(s.log.filter(line => line.startsWith('Tung đồng xu:'))).toHaveLength(1);
  expect(legalActions(s, 0)).not.toContainEqual(strike);
});

test('Nhìn Gì chỉ mở một giao chiến bằng hiệu ứng trong cùng lượt', () => {
  let s = scenario({ db: [...library, weakerDefender], turn: 2, p0: { mmz: [{ id: 'nhin-gi-nhin-may-thi-sao',
    overlay: ['cau-co-ap-luc-toi-co-ap-luc', 'city-khong-city-city-city'],
  }] }, p1: { mmz: [{ id: weakerDefender.id, pos: 'def' }, { id: weakerDefender.id, pos: 'def' }] } });
  const xyz = uid(s, 0, 'mmz');
  const duel = { type: 'activate', uid: xyz, effectIndex: 0 } as const;
  expect(legalActions(s, 0)).toContainEqual(duel);
  s = act(s, 0, duel);
  for (let i = 0; i < 4 && s.prompt; i++) {
    s = s.prompt.kind === 'priority' ? passAll(s) : pick(s, s.prompt.player, s.prompt.options[0]);
  }
  expect(s.cards[xyz].overlay).toHaveLength(1);
  expect(s.players[1].mmz.filter(uid => uid !== null)).toHaveLength(1);
  expect(legalActions(s, 0)).not.toContainEqual(duel);
});

test('Xô Nước Thả cho phản hồi trước khi nhận sát thương rồi Đào đúng một lần', () => {
  let s=scenario({db:library,turn:2,p0:{mmz:[{id:'vo-tri'}]},
    p1:{field:'ban-che-tao',stz:[{id:'xo-nuoc-tha',set:true,setTurn:1}]}});
  const attacker=uid(s,0,'mmz'),trap=uid(s,1,'stz'),table=s.players[1].field!;
  s=battle(s);
  s=act(s,0,{type:'attack',attacker,target:null});
  expect(s.damageStep).toBe('beforeCalc');
  expect(legalActions(s,1)).toContainEqual({type:'activate',uid:trap,effectIndex:0});
  s=passAll(activate(s,1,trap));
  expect(s.players[1].lp).toBe(8000);
  expect(s.cards[table].namedCounters?.khoang).toBe(1);
});

test('Nah I’d Win tăng theo chênh lệch rồi giảm ATK tại End Phase', () => {
  const small:CardDef={id:'atk-1400-test',name:'Quái 1400 ATK',kind:'monster',monsterType:'normal',
    atk:1400,def:1000,level:4,tags:[],effects:[]};
  let s=scenario({db:[...library,small],turn:2,p0:{mmz:[{id:small.id}],hand:['nah-i-d-win']},
    p1:{mmz:[{id:'vo-tri'}]}});
  const attacker=uid(s,0,'mmz'),defender=uid(s,1,'mmz'),spell=uid(s,0,'hand');
  s=battle(s);
  s=act(s,0,{type:'attack',attacker,target:defender});
  for(let i=0;i<6&&s.damageStep!=='start'&&s.damageStep!=='beforeCalc'&&s.prompt?.kind==='priority';i++)
    s=act(s,s.prompt.player,{type:'pass'});
  s=passAll(pick(activate(s,0,spell),0,attacker));
  expect(s.cards[defender].zone).toBe('gy');
  expect(s.players[1].lp).toBe(7900);
  expect(currentAtk(s,attacker)).toBe(1400);
  for(let i=0;i<7&&s.phase!=='end';i++) s=next(s);
  expect(currentAtk(s,attacker)).toBe(700);
});

test('các lá dùng mốc Damage Step nạp đúng dữ liệu hợp lệ', () => {
  for(const card of cards){
    const validated=validateCard(card);
    expect(validated,card.id).toMatchObject({ok:true});
    if(validated.ok) expect(CARD_DB[card.id],card.id).toEqual(validated.card);
  }
});
