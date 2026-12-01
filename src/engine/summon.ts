import { IllegalActionError } from './apply';
import type { CardInst, GameEvent, GameState, PlayerId } from './types';
import { moveCard } from './zones';

export function tributesNeeded(level: number): 0 | 1 | 2 {
  return level >= 7 ? 2 : level >= 5 ? 1 : 0;
}

const fail = (msg: string): never => { throw new IllegalActionError(msg); };
const name = (s: GameState, uid: number) => s.db[s.cards[uid].defId].name;

function ownFieldMonster(s: GameState, p: PlayerId, uid: number): CardInst {
  const c = s.cards[uid];
  if (!c || c.zone !== 'mmz' || c.controller !== p) fail('Phải chọn quái trên sân của bạn.');
  return c;
}

function mainPhaseOpen(s: GameState, p: PlayerId): void {
  if (p !== s.turnPlayer) fail('Chỉ người chơi lượt này mới được làm việc này.');
  if (s.phase !== 'main1' && s.phase !== 'main2') fail('Chỉ làm được trong Pha Chính.');
  if (s.chain.length) fail('Không làm được khi đang có chuỗi.');
}

/** Normal Summon (ngửa, thế công) hoặc Set (úp, thế thủ). Dùng chung lượt Normal Summon. */
export function normalSummon(s: GameState, p: PlayerId, uid: number, tributes: number[], set: boolean): GameEvent[] {
  mainPhaseOpen(s, p);
  const pl = s.players[p];
  if (pl.normalSummonUsed) fail('Lượt này đã Triệu hồi thường hoặc úp quái rồi.');
  const c = s.cards[uid];
  if (!c || c.zone !== 'hand' || c.owner !== p) fail('Lá này không nằm trên tay bạn.');
  const def = s.db[c.defId];
  if (def.kind !== 'monster' || def.monsterType === 'ritual') fail(`${def.name} không thể Triệu hồi thường.`);
  if (new Set(tributes).size !== tributes.length) fail('Lá tế bị trùng.');
  if (tributes.length !== tributesNeeded(def.level ?? 0)) fail(`${def.name} cần tế ${tributesNeeded(def.level ?? 0)} quái.`);
  tributes.forEach(t => ownFieldMonster(s, p, t));
  if (pl.mmz.filter(x => x === null).length + tributes.length === 0) fail('Không còn ô quái trống.');

  const events = tributes.flatMap(t => moveCard(s, t, 'gy'));
  if (tributes.length) s.log.push(`Người chơi ${p + 1} tế ${tributes.length} quái.`);
  pl.normalSummonUsed = true;
  events.push(...moveCard(s, uid, 'mmz', { faceUp: !set, position: set ? 'def' : 'atk' }));
  if (set) {
    s.log.push(`Người chơi ${p + 1} úp một quái.`);
    return events;
  }
  c.summonedTurn = s.turn;
  s.log.push(`Người chơi ${p + 1} Triệu hồi thường ${def.name}.`);
  return [...events, { type: 'summoned', player: p, card: uid, from: 'hand' }, { type: 'normalSummoned', player: p, card: uid, from: 'hand' }];
}

export function flipSummon(s: GameState, p: PlayerId, uid: number): GameEvent[] {
  mainPhaseOpen(s, p);
  const c = ownFieldMonster(s, p, uid);
  if (c.faceUp) fail('Quái này đang ngửa.');
  if (c.setTurn === null || c.setTurn >= s.turn) fail('Quái úp trong lượt này chưa lật được.');
  if (c.positionChangedTurn === s.turn) fail('Quái này đã đổi thế trong lượt.');
  Object.assign(c, { faceUp: true, position: 'atk', positionChangedTurn: s.turn, summonedTurn: s.turn });
  s.log.push(`Người chơi ${p + 1} Triệu hồi lật ${name(s, uid)}.`);
  return [{ type: 'flipped', player: p, card: uid, from: 'mmz' }, { type: 'summoned', player: p, card: uid, from: 'mmz' }];
}

export function changePosition(s: GameState, p: PlayerId, uid: number): GameEvent[] {
  mainPhaseOpen(s, p);
  const c = ownFieldMonster(s, p, uid);
  if (!c.faceUp) fail('Quái úp chỉ đổi thế bằng Triệu hồi lật.');
  if (c.summonedTurn === s.turn) fail('Quái vừa triệu hồi lượt này chưa đổi thế được.');
  if (c.positionChangedTurn === s.turn) fail('Quái này đã đổi thế trong lượt.');
  if (c.attacksThisTurn > 0) fail('Quái đã tấn công lượt này không đổi thế được.');
  c.position = c.position === 'atk' ? 'def' : 'atk';
  c.positionChangedTurn = s.turn;
  s.log.push(`Người chơi ${p + 1} đổi ${name(s, uid)} sang thế ${c.position === 'atk' ? 'công' : 'thủ'}.`);
  return [];
}

/** Úp Phép/Bẫy từ tay: Phép Sân vào Field Zone, còn lại vào ô Phép/Bẫy trống. Bẫy/Phép Nhanh úp lượt này chưa kích hoạt được (setTurn). */
export function setSpellTrap(s: GameState, p: PlayerId, uid: number): GameEvent[] {
  mainPhaseOpen(s, p);
  const c = s.cards[uid];
  if (!c || c.zone !== 'hand' || c.owner !== p) fail('Lá này không nằm trên tay bạn.');
  const def = s.db[c.defId];
  if (def.kind === 'monster') fail('Chỉ úp được lá Phép/Bẫy.');
  const field = def.subtype === 'field';
  if (!field && !s.players[p].stz.includes(null)) fail('Không còn ô Phép/Bẫy trống.');
  s.log.push(`Người chơi ${p + 1} úp một lá Phép/Bẫy.`);
  return moveCard(s, uid, field ? 'field' : 'stz', { faceUp: false });
}
