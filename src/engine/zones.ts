import { searchRecipient } from './responseLinks';
import { resolveDamage } from './damage';
import type { CardDef } from '../cards/schema';
import { lockedMmz } from './link';
import type { GameEvent, GameState, PlayerId, Zone } from './types';

/** monsterType chỉ được nằm trong Extra Deck. */
export const EXTRA_TYPES = ['fusion', 'synchro', 'xyz', 'link'];
export const isExtraDeckMonster = (def: CardDef): boolean => EXTRA_TYPES.includes(def.monsterType ?? '');

/** Chỉ số MMZ của p trống (hoặc có lá trong `gone`) và không bị lockOppZonesInArrowColumns khoá. */
export function openMmz(s: GameState, p: PlayerId, gone: number[] = []): number[] {
  const locked = lockedMmz(s, p);
  return s.players[p].mmz.flatMap((u, i) => ((u === null || gone.includes(u)) && !locked.includes(i) ? [i] : []));
}

/** Ô hợp lệ khi triệu hồi (Master Rule 2020): MMZ trống, không bị khoá; EMZ trống chỉ khi quái đến từ Extra Deck và p chưa giữ EMZ nào. Ritual (từ tay) truyền fromExtra = false. */
export function freeSummonZones(s: GameState, p: PlayerId, fromExtra: boolean): { zone: 'mmz' | 'emz'; index: number }[] {
  const out: { zone: 'mmz' | 'emz'; index: number }[] = [];
  for (const index of openMmz(s, p)) out.push({ zone: 'mmz', index });
  if (fromExtra && !s.emz.some(u => u !== null && s.cards[u].controller === p))
    s.emz.forEach((u, index) => { if (u === null) out.push({ zone: 'emz', index }); });
  return out;
}

/** Quái p đang điều khiển trong MMZ và EMZ. */
export const monstersOf = (s: GameState, p: PlayerId): number[] =>
  [...s.players[p].mmz, ...s.emz].filter((u): u is number => u !== null && s.cards[u].controller === p);

/** Mã ô cho prompt 'zone': MMZ i → i, EMZ i → 5 + i. */
export const zoneCode = (z: { zone: 'mmz' | 'emz'; index: number }): number => (z.zone === 'mmz' ? z.index : 5 + z.index);

type FieldZone = 'mmz' | 'emz' | 'stz' | 'field';
const isField = (z: Zone): z is FieldZone => z === 'mmz' || z === 'emz' || z === 'stz' || z === 'field';

/** Pendulum giữ chỗ trong lúc chờ phản hồi. Nếu bị vô hiệu khi vào sân, lá không có vùng đi cho event. */
export function eventOrigin(s: GameState, uid: number): Zone | undefined {
  const c = s.cards[uid];
  if (c.zone === 'stz' && s.chain.some(l => l.uid === uid && l.effectIndex === -1 && l.negated
    && (l.placementSeq ?? c.moveSeq) === c.moveSeq)) return undefined;
  const summon = s.pendingSummon;
  if (summon?.negated && (summon.countSpecial || summon.special) && (c.zone === 'mmz' || c.zone === 'emz')
    && ((summon.uid === uid && summon.seq === c.moveSeq)
      || summon.group?.some(m => m.uid === uid && m.seq === c.moveSeq))) return undefined;
  return c.zone;
}

/** Gỡ uid khỏi vùng hiện tại của nó. */
function detach(s: GameState, uid: number): void {
  const c = s.cards[uid];
  if (c.zone === 'emz') { s.emz = s.emz.map(x => (x === uid ? null : x)) as GameState['emz']; return; }
  if (c.zone === 'overlay') { for (const h of Object.values(s.cards)) h.overlay = h.overlay.filter(x => x !== uid); return; }
  const pl = s.players[c.controller];
  if (c.zone === 'field') { if (pl.field === uid) pl.field = null; return; }
  if (c.zone === 'mmz' || c.zone === 'stz') { pl[c.zone] = pl[c.zone].map(x => (x === uid ? null : x)); return; }
  const arr = s.players[c.zone === 'hand' ? c.controller : c.owner][c.zone];
  const i = arr.indexOf(uid);
  if (i >= 0) arr.splice(i, 1);
}

// shortcut: Phép/Bẫy không chỉ định ô tự lấp ô giữa trước, ô Pendulum (0, 4) sau cùng; nâng thành prompt chọn ô khi UI cần.
const STZ_ORDER = [1, 2, 3, 0, 4];

/** locked: ô MMZ bị khoá, coi như đã có lá. */
function slot(arr: (number | null)[], index: number | undefined, zone: Zone, locked: number[] = []): number {
  const i = index ?? (zone === 'stz' ? STZ_ORDER.find(j => arr[j] === null) ?? -1 : arr.findIndex((x, j) => x === null && !locked.includes(j)));
  if (i < 0 || arr[i] !== null || locked.includes(i)) throw new Error(`Ô ${zone}${index === undefined ? '' : ' ' + index} không còn chỗ trống.`);
  return i;
}

function clearEquips(s: GameState, uid: number, hostLeftField: boolean): GameEvent[] {
  return Object.values(s.cards).filter(card => card.equippedTo === uid).flatMap(equip => {
    if (hostLeftField && s.db[equip.defId].equipReturnsToHand) return moveCard(s, equip.uid, 'hand');
    return [{ type: 'destroyed', card: equip.uid, from: equip.zone, player: equip.controller }, ...moveCard(s, equip.uid, 'gy')];
  });
}

export function turnFaceDown(s: GameState, uid: number): GameEvent[] {
  const card = s.cards[uid];
  const events = clearEquips(s, uid, false);
  card.faceUp = false;
  card.position = 'def';
  card.setTurn = s.turn;
  card.mods = card.mods.filter(mod => mod.stat !== 'level');
  card.moveSeq++;
  delete card.geminiLive;
  return events;
}

export function moveCard(
  s: GameState, uid: number, to: Zone,
  opts: { index?: number; faceUp?: boolean; position?: 'atk' | 'def'; controller?: PlayerId; negatedPlacement?: true; resetFieldState?: boolean; handRecipient?: PlayerId } = {},
): GameEvent[] {
  const c = s.cards[uid];
  const events: GameEvent[] = [];
  const from = c.zone;
  const origin = opts.negatedPlacement ? undefined : eventOrigin(s, uid);
  const equipHost = c.equippedTo;
  const countersBefore = to === 'gy' && c.namedCounters ? { ...c.namedCounters } : undefined;
  const def = c.tokenDef ?? s.db[c.defId];
  if ((to === 'hand' || to === 'deck') && isExtraDeckMonster(def)) to = 'extra';
  // Pendulum trên sân sắp vào mộ thì vào Extra Deck ngửa, kể cả khi đang úp.
  const pendulumUp = to === 'gy' && origin !== undefined && isField(origin) && !!def.pendulum && !c.token;
  if (pendulumUp) to = 'extra';
  // Ô bị khoá tính trước khi gỡ lá (lá khoá đang rời sân vẫn giữ khoá cho chính lần di chuyển này).
  const locked = to === 'mmz' ? lockedMmz(s, opts.controller ?? c.controller) : [];
  if (isField(to)) {
    // Kiểm tra ô đích trước khi gỡ lá, để lỗi không làm mất lá.
    const p = opts.controller ?? c.controller;
    if (to === 'emz') slot(s.emz, opts.index, to);
    else if (to !== 'field') slot(s.players[p][to], opts.index, to, locked);
  }
  if ((from === 'mmz' || from === 'emz') && (!(to === 'mmz' || to === 'emz') || opts.faceUp === false)) {
    events.push(...clearEquips(s, uid, to !== 'mmz' && to !== 'emz'));
  }
  if (c.equippedTo !== null && (to !== 'stz' || opts.faceUp === false)) {
    const host = s.cards[c.equippedTo];
    if (host) host.mods = host.mods.filter(m => m.source !== uid);
    c.equippedTo = null;
  }
  detach(s, uid);
  if (from === 'stz' && (to !== 'stz' || opts.faceUp !== false)) delete c.activateSetThisTurn;
  if (from === 'overlay' && c.token && to !== 'overlay') { delete s.cards[uid]; return events; }
  if (from === 'gy' && to !== 'gy') delete c.revivalTurn;
  delete c.destroyedByBattleTurn;
  delete c.destroyedTurn;
  if (!isField(to) || opts.faceUp === false) delete c.geminiLive;
  if (from === 'banished' && to !== 'banished') delete c.temporaryBanish;
  if (isField(from) && (!isField(to) || opts.resetFieldState)) {
    // Quái Xyz rời sân: nguyên liệu vào mộ trước, cùng bước (attach đã gỡ overlay nếu quái thành nguyên liệu).
    for (const m of [...c.overlay]) if (s.cards[m].token) delete s.cards[m]; else events.push(...moveCard(s, m, 'gy'));
    c.overlay = [];
    if (origin !== undefined && !isField(to)) events.push({ type: 'leftField', player: c.controller, card: uid, from: origin, previousMoveSeq: c.moveSeq, ...(!c.faceUp && { leftFaceDown: true }), ...(equipHost !== null && { host: equipHost }) });
    Object.assign(c, {
      mods: [], counters: 0, equippedTo: null, negatedUntilTurn: null, controlUntil: null, attacksThisTurn: 0, battleIndestructibleUsedTurn: null, grants: [], controller: c.owner,
      position: 'atk', setTurn: null, summonedTurn: null, positionChangedTurn: null, pendulumSummonedTurn: null, summonMaterials: [],
    });
    delete c.namedCounters;
    delete c.c4LockedTurn;
    delete c.activatedTurn;
    delete c.gainedTags;
    delete c.controlledByEffect;
    delete c.controlEffectPlayer;
    delete c.boundTarget;
    delete c.sealedName;
    delete c.controlEffectSource;
    delete c.counterPlacements;
    delete c.nextFlipReward;
    delete c.boundNegators;
    delete c.declaredActivationKind;
    delete c.materialLocks;
    delete c.destructionCounterTurn;
    delete c.destructionShield;
    delete c.destructionPreventedTurn;
    delete c.elementMark;
    delete c.elementOverride;
    delete c.ritualSummonedTurn;
    delete c.normalUntilTurn;
    delete c.gankedTurn;
    delete c.bonusAttacks;
    delete c.lastAttackTurn;
    delete c.attackedTargets;
    delete c.specialSummonedTurn;
    delete c.attackRules;
    delete c.mustAttackTurn;
    delete c.ignoresWaterTurn;
    delete c.printedStatsUntil;
    delete c.atkCaps;
    delete c.attackChooser;
    delete c.blockedAttackPairs;
    delete c.atkReductionLockedUntil;
    delete c.identityChanges;
    delete c.nameAlias;
    delete c.cappedDamage;
    delete c.blockBattleDamageUntil;
    delete c.battleDamageMultiplier;
    if (c.token && (to !== 'overlay' || !def.xyzMaterialOnlyFor)) {
      if (def.leavesFieldDamage) {
        events.push(...resolveDamage(s, c.owner, def.leavesFieldDamage, 'effect', c.owner));
      }
      delete s.cards[uid];
      return events;
    }
  }
  if (isField(to)) {
    const p = opts.controller ?? c.controller;
    const pl = s.players[p];
    if (to === 'field') {
      if (pl.field !== null) events.push(...moveCard(s, pl.field, 'gy')); // Phép Môi Trường mới thay lá cũ
      pl.field = uid;
    } else if (to === 'emz') {
      s.emz[slot(s.emz, opts.index, to)] = uid;
    } else {
      pl[to][slot(pl[to], opts.index, to, locked)] = uid;
    }
    c.controller = p;
    c.faceUp = opts.faceUp ?? true;
    c.position = opts.position ?? c.position;
    if (!c.faceUp && !isField(from)) c.setTurn = s.turn;
  } else if (to === 'overlay') {
    c.faceUp = true; // người gọi tự thêm uid vào overlay của quái Xyz
  } else {
    c.controller = to === 'hand' ? opts.handRecipient ?? (from === 'deck' && s.resolving ? searchRecipient(s, uid) : c.owner) : c.owner;
    const arr = s.players[c.controller][to];
    if (to === 'deck') arr.splice(opts.index ?? 0, 0, uid); // deck[0] là đỉnh bộ
    else arr.push(uid);
    c.faceUp = to === 'extra' ? pendulumUp || (!!def.pendulum && opts.faceUp === true) : opts.faceUp ?? to !== 'deck';
    if (to !== 'gy' && to !== 'banished') c.properlySummoned = false; // về Extra Deck, tay hoặc bộ bài
  }
  if (from !== to) {
    if (!['hand', 'stz', 'field'].includes(to)) {
      delete c.activationLockedUntil;
      delete c.settingLockedUntil;
    }
    c.moveSeq++;
    delete c.contactMaterialTurn;
    delete c.contactLoans;
    delete c.synchroLoan;
    delete c.battleFlippedTurn;
    delete c.effectActivatedTurn;
    delete c.directHitCounter;
    delete c.extraAttackAgainst;
    if (!(isField(from) && isField(to))) {
      delete c.fieldStandbys;
      delete c.summonMaterialStandbys;
      delete c.summonMaterialCounters;
    }
  }
  c.zone = to;
  if ((to === 'mmz' || to === 'emz') && from !== 'mmz' && from !== 'emz') c.monsterEntrySeq = c.moveSeq;
  if (to === 'gy') events.push({ type: 'sentToGrave', player: c.owner, card: uid, from: origin, cardSeq: c.moveSeq,
    ...(countersBefore && { countersBefore }) });
  if (to === 'hand') {
    const player = s.players[c.controller];
    const addition: GameEvent = { type: 'addedToHand', player: c.controller, card: uid, from };
    if (from === 'deck') {
      player.deckAdditionsThisTurn = (player.deckAdditionsThisTurn ?? 0) + 1;
      addition.deckAdditionNumber = player.deckAdditionsThisTurn;
      if (s.phase !== 'draw') {
        player.outsideDrawAdditionsThisTurn = (player.outsideDrawAdditionsThisTurn ?? 0) + 1;
        addition.outsideDrawAdditionNumber = player.outsideDrawAdditionsThisTurn;
      }
    }
    events.push(addition);
  }
  return events;
}

/** Đổi LP, đồng thời ghi lượt gần nhất đã mất LP. */
export function setPlayerLp(s: GameState, p: PlayerId, lp: number): void {
  const pl = s.players[p];
  if (lp < pl.lp) {
    pl.lastLpLossTurn = s.turn;
    pl.lpLostThisTurn = (pl.lpLostThisTurn ?? 0) + pl.lp - lp;
  }
  pl.lp = lp;
}

/** Bốc từ đỉnh bộ (deck[0]). Bộ không đủ thì đánh dấu drewFromEmpty; checkWin xử lý thua. */
export function drawCards(s: GameState, p: PlayerId, n: number, source?: number): GameEvent[] {
  const events: GameEvent[] = [];
  const player = s.players[p];
  for (let i = 0; i < n; i++) {
    const top = s.players[p].deck[0];
    if (top === undefined) { s.drewFromEmpty[p] = true; break; }
    const add = moveCard(s, top, 'hand').find(event => event.type === 'addedToHand');
    if (source !== undefined) player.effectDrawsThisTurn = (player.effectDrawsThisTurn ?? 0) + 1;
    events.push({ type: 'drew', player: p, card: top, from: 'deck',
      ...(add?.deckAdditionNumber !== undefined && { deckAdditionNumber: add.deckAdditionNumber }),
      ...(add?.outsideDrawAdditionNumber !== undefined && { outsideDrawAdditionNumber: add.outsideDrawAdditionNumber }),
      ...(source !== undefined && { source, reason: 'effect' as const, amount: player.effectDrawsThisTurn }) });
  }
  return events;
}
