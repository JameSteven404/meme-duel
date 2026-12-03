import cards from '../../docs/balance/effects-expansion/token-substitution.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { runAction } from '../../src/engine/effects/actions';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const target={select:'chosen' as const,filter:{zone:'mmz' as const,side:'opponent' as const}};
const attackSpell:CardDef={id:'test-pha-ae',name:'Phá Hội AE',kind:'spell',subtype:'normal',tags:[],
  effects:[{type:'activate',target,actions:[{type:'destroy',target:{select:'chosen'}}]}]};
const c4:CardDef={id:'test-c4-ae',name:'C4 kiểm tra',kind:'spell',subtype:'normal',tags:[],
  effects:[{type:'activate',target,actions:[{type:'addCounter',counter:'c4',count:1,target:{select:'chosen'}}]}]};
const endDestruction: CardDef = {
  ...attackSpell, id: 'test-pha-cuoi', name: 'Phá Hội AE cuối lượt',
  effects: [{ type: 'activate', target, actions: [{ type: 'destroy', delay: 'end', target: { select: 'chosen' } }] }],
};
const library=[...Object.values(CARD_DB),attackSpell,c4,endDestruction];
const buddy='thang-ban-than';
function board(spell:string,turnPlayer:0|1=1) {
  const s=scenario({db:library,turn:2,turnPlayer,p0:{mmz:[{id:'ae-minh-cu-the-thoi',overlay:['vo-tri']},{id:buddy}]},
    p1:{hand:[spell],mmz:[{id:'vo-tri'}]}});
  const host=uid(s,0,'mmz'),victim=uid(s,0,'mmz',1);
  runAction(s,{source:victim,controller:0,targets:[],targetSeqs:[]},
    {type:'summonToken',count:1,token:{name:'Thằng bạn',level:3,atk:0,def:0,tags:['hoi-ae']}});
  return {s,host,victim,token:uid(s,0,'mmz',2)};
}

test('Ae mình cứ thế thôi cho dùng đúng Token hoặc bỏ qua khi quái sắp bị phá bằng hiệu ứng', () => {
  const {s,host,victim,token}=board(attackSpell.id);
  let stage=pick(activate(s,1,uid(s,1,'hand')),1,victim);
  stage=passAll(activate(stage,0,host));
  expect(stage.prompt).toMatchObject({kind:'target',player:0,min:0,max:1,options:[token]});
  const saved=passAll(pick(stage,0,token));
  expect(saved.cards[victim].zone).toBe('mmz');
  expect(saved.cards[token]).toBeUndefined();
  expect(saved.cards[host].overlay).toHaveLength(0);
  const declined=passAll(pick(stage,0));
  expect(declined.cards[victim].zone).toBe('gy');
  expect(declined.cards[token].zone).toBe('mmz');
});

test('thay bằng Token sau tính sát thương mà không tính sát thương thêm lần nữa', () => {
  const {s,host,victim,token}=board(attackSpell.id,0);
  let stage=passAll(activate(s,0,host));
  stage=passAll(act(stage,0,{type:'nextPhase'}));
  stage=passAll(act(stage,0,{type:'attack',attacker:victim,target:uid(stage,1,'mmz')}));
  expect(stage.prompt).toMatchObject({kind:'target',player:0,options:[token]});
  const before=stage.players[0].lp;
  expect(before).toBeLessThan(8000);
  stage=passAll(pick(stage,0,token));
  expect(stage.players[0].lp).toBe(before);
  expect(stage.cards[victim].zone).toBe('mmz');
  expect(stage.cards[token]).toBeUndefined();
});

test('thay phá do C4 mà không đặt thêm counter khi tiếp tục giải quyết', () => {
  const {s,host,victim,token}=board(c4.id);
  s.cards[victim].namedCounters={c4:2};
  let stage=pick(activate(s,1,uid(s,1,'hand')),1,victim);
  stage=passAll(activate(stage,0,host));
  expect(stage.prompt).toMatchObject({kind:'target',player:0,options:[token]});
  stage=passAll(pick(stage,0,token));
  expect(stage.cards[victim]).toMatchObject({zone:'mmz',namedCounters:{c4:3}});
  expect(stage.cards[token]).toBeUndefined();
});

test('bộ thủ tục thế thân nạp lá V1 hợp lệ', () => {
  const card=cards[0];
  const result=validateCard(card);
  expect(result).toMatchObject({ok:true});
  if(result.ok) expect(CARD_DB[card.id]).toEqual(result.card);
});

test('dừng việc hẹn cuối lượt để hỏi thế thân, rồi hoàn tất đúng một lần', () => {
  const { s, host, victim, token } = board(endDestruction.id);
  let stage = pick(activate(s, 1, uid(s, 1, 'hand')), 1, victim);
  stage = passAll(activate(stage, 0, host));
  expect(stage.cards[victim].zone).toBe('mmz');
  stage = passAll(act(stage, 1, { type: 'nextPhase', to: 'end' }));
  expect(stage.phase).toBe('end');
  expect(stage.prompt).toMatchObject({ kind: 'target', player: 0, min: 0, max: 1, options: [token] });
  expect(stage.eventsThisStep.some(event => event.type === 'endPhase')).toBe(false);
  for (const [choice, saved] of [[[token], true], [[], false]] as const) {
    const resolved = passAll(pick(stage, 0, ...choice));
    expect(resolved.cards[victim].zone).toBe(saved ? 'mmz' : 'gy');
    expect(resolved.cards[token]?.zone).toBe(saved ? undefined : 'mmz');
    expect(resolved.eventsThisStep.filter(event => event.type === 'endPhase')).toHaveLength(1);
    expect(resolved.delayedActions).toBeUndefined();
  }
});
