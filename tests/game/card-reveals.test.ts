import cards from '../../docs/balance/effects-expansion/card-reveals.json';
import { validateCard } from '../../src/cards/validate';
import { legalActions } from '../../src/engine/legal';
import { viewFor } from '../../src/engine/view';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, next, pass, passAll, pick } from '../rules/_util';

test('Trung Tự cho người triệu hồi xem ba lá đầu của bộ và chọn đúng lá Sinh Viên', () => {
  const student = Object.values(CARD_DB).find(c => c.kind === 'spell' && c.tags.includes('sinh-vien'))!;
  let s = scenario({ db: Object.values(CARD_DB), turn: 2,
    p0: { hand: ['trung-tu'], deck: ['vo-tri', student.id, 'khau-nghiep', 'bo-dep'] } });
  const [first, eligible, third] = s.players[0].deck;
  const monster = uid(s, 0, 'hand');
  s = passAll(act(s, 0, { type: 'normalSummon', uid: monster, tributes: [] }));
  expect(s.prompt?.options).toEqual([eligible]);
  expect(viewFor(s, 0).choiceCards).toEqual({ [first]: 'vo-tri', [eligible]: student.id, [third]: 'khau-nghiep' });
  const opponent = viewFor(s, 1);
  expect(opponent.choiceCards).toBeUndefined();
  expect(opponent.prompt?.options).toEqual([]);
  expect(opponent.log.join(' ')).not.toContain(student.name);
  s = passAll(pick(s, 0, eligible));
  expect(s.players[0].hand).toContain(eligible);
  expect(s.players[0].deck).toHaveLength(3);
});

test('Chân Lý Chỉ Có Một giữ kín tên Phép úp đã xem và phá Bẫy hợp lệ', () => {
  const base = scenario({ db: Object.values(CARD_DB), turn: 2,
    p0: { hand: ['chan-ly-chi-co-mot'] },
    p1: { stz: [{ id: 'khau-nghiep', set: true, setTurn: 1 }, { id: 'phan-dame', set: true, setTurn: 1 }] } });
  const source = uid(base, 0, 'hand'), spell = uid(base, 1, 'stz'), trap = uid(base, 1, 'stz', 1);
  const observed = passAll(pick(activate(base, 0, source), 0, spell));
  expect(observed.cards[spell]).toMatchObject({ zone: 'stz', faceUp: false });
  expect(viewFor(observed, 0).choiceCards?.[spell]).toBe('khau-nghiep');
  expect(observed.log.join(' ')).not.toContain(CARD_DB['khau-nghiep'].name);
  const destroyed = passAll(pick(activate(base, 0, source), 0, trap));
  expect(destroyed.players[1].gy).toContain(trap);
});

test('Tôi Không Phải Là Người Máy để đối thủ đoán và phá đúng quái vừa được gọi nếu họ đoán sai', () => {
  let s = scenario({ db:Object.values(CARD_DB), turn:2,
    p0:{hand:['di-dau-cung-co-nhau'],gy:['anh-em-oi'],deck:['khau-nghiep']},
    p1:{stz:[{id:'toi-khong-phai-la-nguoi-may',set:true,setTurn:1}]} });
  const m = uid(s,0,'gy'), trap = uid(s,1,'stz');
  s = pass(pick(activate(s,0,uid(s,0,'hand')),0,m),1);
  expect(s.prompt?.player).toBe(1);
  s = activate(s,1,trap);
  expect(s.prompt).toMatchObject({ kind:'mode', player:0, options:[0,1,2] });
  s = pick(s,0,0);
  expect(s.prompt).toMatchObject({ kind:'target', player:1, options:[m] });
  s = passAll(pick(s,1,m));
  expect(s.players[0].gy).toContain(m);
});

test('Khoe Profile chỉ tìm quái có cùng Level với lá được công khai', () => {
  const eligible = { ...CARD_DB['vo-tri'], id:'quai-cung-sao-test', level:4 };
  const higher = { ...eligible, id:'quai-nhieu-sao-test', level:5 };
  let s = scenario({ db:[...Object.values(CARD_DB),eligible,higher], turn:2,
    p0:{ hand:['khoe-profile-trong-mot-buc-anh','vo-tri'],deck:[eligible.id,higher.id] } });
  const source = uid(s,0,'hand'), shown = uid(s,0,'hand',1), found = uid(s,0,'deck');
  s = passAll(pick(activate(s,0,source),0,shown));
  expect(s.prompt?.options).toEqual([found]);
  s = passAll(pick(s,0,found));
  expect(s.players[0].hand).toEqual([shown,found]);
});

test('Mọi lá của đợt xem và lật bài có định nghĩa hợp lệ trong game', () => {
  for (const entry of cards) {
    const validated = validateCard(entry);
    if (!validated.ok) throw new Error(entry.id + ' ' + validated.errors.join(', '));
    expect(CARD_DB[entry.id]).toEqual(validated.card);
  }
});

test('Lá Phép bị RL13 nhìn thấy mất quyền kích hoạt tới hết lượt đối thủ kế tiếp', () => {
  const reel = 'nhung-ngon-ngu-instagram-de-hieu-ma-khong-can-noi-ra';
  let s = scenario({ db:Object.values(CARD_DB), turn:2, p0:{hand:[reel]},
    p1:{hand:['khau-nghiep'],deck:['vo-tri']} });
  const source = uid(s,0,'hand'), locked = uid(s,1,'hand');
  s = passAll(act(s,0,{type:'normalSummon',uid:source,tributes:[]}));
  expect(s.cards[locked].activationLockedUntil).toBe(3);
  expect(viewFor(s,0).choiceCards?.[locked]).toBe('khau-nghiep');
  s = passAll(act(s,0,{type:'nextPhase',to:'end'}));
  for (let i=0; i<4 && !(s.turn === 3 && s.phase === 'main1'); i++) s = passAll(next(s));
  expect([s.turn,s.phase]).toEqual([3,'main1']);
  expect(legalActions(s,1)).not.toContainEqual({type:'activate',uid:locked,effectIndex:0});
  expect(legalActions(s,1)).toContainEqual({type:'setSpellTrap',uid:locked});
});
