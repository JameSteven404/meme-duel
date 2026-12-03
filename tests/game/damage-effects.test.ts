import cards from '../../docs/balance/effects-expansion/damage-effects.json';
import { validateCard } from '../../src/cards/validate';
import type { CardDef } from '../../src/cards/schema';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll } from '../rules/_util';

test('Vui Vẻ Không Quạu Nha chỉ đổi lần sát thương hiệu ứng đầu tiên thành hồi LP', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2,
    p0: { hand: ['khau-nghiep', 'emotional-damage'] },
    p1: { hand: ['vo-tri', 'vo-tri'], stz: [{ id: 'vui-ve-khong-quau-nha' }] } });
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(s.players[1].lp).toBe(8300);
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(s.players[1].lp).toBe(7900);
});

test('Gậy Ông Đập Lưng Ông đổi người nhận sát thương trong đúng mắt xích', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2,
    p0: { hand: ['khau-nghiep'] }, p1: { mmz: [{ id: 'gay-ong-dap-lung-ong' }] } });
  const reflector = uid(s, 1, 'mmz');
  s = activate(s, 0, uid(s, 0, 'hand'));
  expect(legalActions(s, 1)).toContainEqual({ type: 'activate', uid: reflector, effectIndex: 0 });
  s = passAll(activate(s, 1, reflector));
  expect(s.players.map(p => p.lp)).toEqual([7400, 8000]);
  expect(s.players[0].gy.some(u => s.cards[u].defId === 'khau-nghiep')).toBe(true);
});

test('Phản Dame chia sát thương chiến đấu và cộng dồn giới hạn ở phía đối thủ', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2, phase: 'battle',
    p0: { mmz: [{ id: 'con-cai-nit' }, { id: 'con-cai-nit' }] },
    p1: { stz: [{ id: 'phan-dame', set: true, setTurn: 1 }] } });
  s.battleStep = 'start';
  const first = uid(s, 0, 'mmz'), second = uid(s, 0, 'mmz', 1), trap = uid(s, 1, 'stz');
  s = act(s, 0, { type: 'attack', attacker: first, target: null });
  s = passAll(activate(s, 1, trap));
  expect(s.players.map(p => p.lp)).toEqual([7250, 7250]);
  s = passAll(act(s, 0, { type: 'attack', attacker: second, target: null }));
  expect(s.players.map(p => p.lp)).toEqual([7000, 6500]);
});

test('Đùa tí làm gì căng ngăn mất LP khi đánh nhưng quái thua vẫn bị phá', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2, phase: 'battle',
    p0: { mmz: [{ id: 'con-cai-nit' }] },
    p1: { mmz: [{ id: 'vo-tri' }], stz: [{ id: 'dua-ti-lam-gi-cang', set: true, setTurn: 1 }] } });
  const attacker = uid(s, 0, 'mmz'), defender = uid(s, 1, 'mmz'), trap = uid(s, 1, 'stz');
  s.cards[defender].mods.push({ stat:'atk', value:300, mode:'set', source:defender, untilTurn:null });
  s.battleStep = 'start';
  s = passAll(activate(act(s, 0, { type: 'attack', attacker, target: defender }), 1, trap));
  expect(s.players[1].gy).toContain(defender);
  expect(s.players.map(p => p.lp)).toEqual([8000, 8000]);
});

test('Bing Chilling giữ LP trước hiệu ứng và vẫn thu chi phí kích hoạt', () => {
  const payer: CardDef = { id: 'pay-and-effect-test', name: 'Chi phí LP', kind: 'spell', subtype:'normal', tags:[],
    effects:[{type:'activate',cost:[{type:'payLP',amount:1000}],actions:[{type:'heal',amount:1200},{type:'damage',amount:600}]}] };
  let s = scenario({ db:[...Object.values(CARD_DB),payer], turn:2,
    p0:{hand:['bing-chilling',payer.id]} });
  s = passAll(activate(s,0,uid(s,0,'hand')));
  s = passAll(activate(s,0,uid(s,0,'hand')));
  expect(s.players.map(p=>p.lp)).toEqual([7000,8000]);
});

test('To Be Continued chỉ phản hồi đòn trực tiếp đủ để hạ LP về 0', () => {
  let s = scenario({ db:Object.values(CARD_DB), turn:2, phase:'battle',
    p0:{mmz:[{id:'con-cai-nit'}]}, p1:{lp:1500,stz:[{id:'to-be-continued',set:true,setTurn:1}]} });
  s.battleStep = 'start';
  const attacker = uid(s,0,'mmz'), trap = uid(s,1,'stz');
  s = act(s,0,{type:'attack',attacker,target:null});
  expect(legalActions(s,1)).toContainEqual({type:'activate',uid:trap,effectIndex:0});
  s = passAll(activate(s,1,trap));
  expect(s.battleStep).toBe('end');
  expect(s.players[1].lp).toBe(1500);
});

test('Mọi lá của đợt sát thương có định nghĩa hợp lệ và nạp được', () => {
  for (const entry of cards) {
    const validated = validateCard(entry);
    if (!validated.ok) throw new Error(entry.id + ' ' + validated.errors.join(', '));
    expect(CARD_DB[entry.id]).toEqual(validated.card);
  }
});
