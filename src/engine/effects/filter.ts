import type { ActionDef, CardDef, CardKind, Filter, TargetSpec } from '../../cards/schema';
import { copyableSpell } from '../spellCopy';
import { counterKinds, hasDuration } from '../timedCards';
import { elementMarkOf, elementOf } from '../elements';
import { canBanish, currentAtk, currentDef, hasStatic, originalStat } from '../continuous';
import { cellOf, pointedCells } from '../link';
import { currentLevel } from '../continuous';
import { hostOf } from '../overlay';
import { equippedStand } from '../standUnion';
import { identityOf } from '../identity';
import { inPendulumZone } from '../pendulum';
import { pokemonHasAdvantage } from '../pokemon';
import { canSpecialSummon } from '../summonLimits';
import type { GameState, PlayerId } from '../types';
import { countersOn } from './counters';

export function defOf(s: GameState, uid: number): CardDef {
  const card = s.cards[uid];
  const printed = card.tokenDef ?? s.db[card.defId];
  if (!card.identityChanges?.length) return printed;
  const { name, attribute, race, level, effects } = identityOf(s, uid);
  return { ...printed, name: name?.display ?? printed.name, attribute: attribute ?? printed.attribute,
    race: race ?? printed.race, level: level ?? printed.level, effects: effects ?? printed.effects };
}
function activeAffiliation(s: GameState, uid: number) {
  const card = s.cards[uid];
  const rule = defOf(s, uid).affiliationWhileControlling;
  if (!rule || !card.faceUp || !['mmz', 'emz'].includes(card.zone)) return;
  return Object.values(s.cards).some(companion => companion.controller === card.controller && companion.faceUp
    && (companion.zone === 'mmz' || companion.zone === 'emz') && companion.defId === rule.id
    && !isNegated(s, companion.uid)) ? rule : undefined;
}

export function currentName(s: GameState, uid: number): string {
  const name = s.cards[uid].identityChanges?.length ? identityOf(s, uid).name : undefined;
  if (name) return name.key;
  const alias = s.cards[uid].nameAlias;
  if (alias && (alias.untilTurn === null || alias.untilTurn >= s.turn)) return alias.id;
  const def = defOf(s, uid);
  return activeAffiliation(s, uid)?.name ?? def.distinctName ?? def.id;
}

export function hasName(s: GameState, uid: number, id: string): boolean {
  const name = s.cards[uid].identityChanges?.length ? identityOf(s, uid).name : undefined;
  if (name) return name.key !== '' && name.key === id;
  const def = defOf(s, uid);
  const extraName = def.additionalNameWith;
  if (extraName?.name === id && Object.values(s.cards).some(card => card.controller === s.cards[uid].controller
    && card.faceUp && ['mmz', 'emz', 'stz', 'field'].includes(card.zone) && card.defId === extraName.controllerHas
    && !isNegated(s, card.uid))) return true;
  const alias = s.cards[uid].nameAlias;
  return def.id === id || currentName(s, uid) === id || !!def.aliases?.includes(id)
    || (alias?.id === id && (alias.untilTurn === null || alias.untilTurn >= s.turn));
}
export function contactLoanTag(s: GameState, uid: number, sourceUid: number): string | undefined {
  const source = s.cards[sourceUid], card = s.cards[uid];
  if (!source?.faceUp || source.zone !== 'stz' || isNegated(s, sourceUid) || source.boundTarget?.uid !== uid
    || source.boundTarget.seq !== card.moveSeq || !card.faceUp || !['mmz', 'emz'].includes(card.zone)) return;
  return defOf(s, sourceUid).effects.find(effect => effect.contactBorrowBound)?.contactBorrowBound;
}

export function hasTag(s: GameState, uid: number, tag: string): boolean {
  const def = defOf(s, uid);
  if (def.neverTags?.includes(tag)) return false;
  if (def.element === tag || s.cards[uid].elementOverride) {
    if (elementOf(s, uid) === tag) return true;
    if (def.element === tag) return false;
  }
  return def.tags.includes(tag) || !!def.linkedTags?.includes(tag) || !!s.cards[uid].gainedTags?.includes(tag) || !!activeAffiliation(s, uid)?.tags.includes(tag)
    || !!s.cards[uid].contactLoans?.some(source => {
      const loan = contactLoanTag(s, uid, source);
      return loan === tag || (loan === 'vat' && tag === 'brainrot');
    });
}

/** Loại lá lúc này: lá Pendulum ngửa trong ô Pendulum tính là Phép. */
export const kindOf = (s: GameState, uid: number): CardKind =>
  inPendulumZone(s, uid) || (s.cards[uid].zone === 'stz' && s.cards[uid].equippedTo !== null) ? 'spell' : defOf(s, uid).kind;

export function nameActivationBlocked(s: GameState, player: PlayerId, uid: number): boolean {
  return !!s.players[player].nameActivationLocks?.some(lock => lock.untilTurn >= s.turn && hasName(s, uid, lock.name))
    || s.players[1 - player].stz.some(source => source !== null && s.cards[source].faceUp && s.cards[source].sealedName !== undefined
      && !isNegated(s, source) && hasName(s, uid, s.cards[source].sealedName!));
}

export function faceUpGroupOpen(s: GameState, p: PlayerId, uid: number): boolean {
  const group = defOf(s, uid).faceUpGroup;
  return !group || !Object.values(s.cards).some(c => c.uid !== uid && c.controller === p && c.faceUp
    && (c.zone === 'stz' || c.zone === 'field') && defOf(s, c.uid).faceUpGroup === group);
}

export const countOptions = (s: GameState, options: number[], distinctNames?: true): number =>
  distinctNames ? new Set(options.map(u => currentName(s, u)).filter(Boolean)).size : options.length;

/** Cùng Level khác với hai lá cùng loại Xyz/Link: chúng không có Level. */
export function shareLevel(s: GameState, uids: number[]): boolean {
  const level = uids.length ? currentLevel(s, uids[0]) : null;
  return uids.length < 2 || (level !== null && uids.every(uid => currentLevel(s, uid) === level));
}

export function targetCapacity(s: GameState, options: number[], target: TargetSpec): number {
  if (target.differentControllers) return new Set(options.map(uid => s.cards[uid].controller)).size;
  if (!target.sameLevel || options.length < 2) return countOptions(s, options, target.distinctNames);
  const groups = new Map<number, number[]>();
  for (const uid of options) {
    const level = currentLevel(s, uid);
    if (level === null) continue;
    const group = groups.get(level) ?? [];
    group.push(uid);
    groups.set(level, group);
  }
  return Math.max(1, ...[...groups.values()].map(group => countOptions(s, group, target.distinctNames)));
}

export function materialGroups(s: GameState, uids: number[]): Set<string> {
  const groups = new Set<string>();
  for (const uid of uids) {
    const group = s.cards[uid] && defOf(s, uid).materialGroup;
    if (group) groups.add(group);
  }
  return groups;
}

export function isLive(s: GameState, uid: number): boolean {
  const c = s.cards[uid];
  return !!c?.faceUp && (c.zone === 'mmz' || c.zone === 'emz') && (c.normalUntilTurn ?? -1) < s.turn
    && !!(c.geminiLive || defOf(s, uid).alwaysLive);
}

export const monsterEffectsAvailable = (s: GameState, uid: number): boolean =>
  (s.cards[uid].normalUntilTurn ?? -1) < s.turn && (!defOf(s, uid).gemini || isLive(s, uid));

/** Lá có khớp filter không, nhìn từ phía viewer ("self" = viewer). Không xét luật chọn mục tiêu. */
export function matches(s: GameState, viewer: PlayerId, uid: number, f: Filter, sourceUid?: number): boolean {
  const c = s.cards[uid];
  if (!c) return false;
  const d = defOf(s, uid);
  if (f.side === 'self' && c.controller !== viewer) return false;
  if (f.side === 'opponent' && c.controller === viewer) return false;
  const zs: string[] = f.zone === undefined ? [] : Array.isArray(f.zone) ? f.zone : [f.zone];
  if (c.zone === 'overlay' && !zs.includes('overlay')) return false; // nguyên liệu Xyz không phải lá trên sân
  if (f.zone !== undefined) {
    // Dữ liệu lá dùng zone 'mmz' cho "quái trên sân"; quái trong EMZ cũng đang trên sân (Master Rule 2020).
    if (!zs.includes(c.zone) && !(c.zone === 'emz' && zs.includes('mmz'))) return false;
  }
  if (f.kind !== undefined && kindOf(s, uid) !== f.kind) return false;
  if (f.subtype !== undefined && d.subtype !== f.subtype) return false;
  if (f.live !== undefined && isLive(s, uid) !== f.live) return false;
  if (f.pendulum !== undefined && !!d.pendulum !== f.pendulum) return false;
  if (f.tag !== undefined && !hasTag(s, uid, f.tag)) return false;
  if (f.notTag !== undefined && hasTag(s, uid, f.notTag)) return false;
  if (f.controlledByEffect !== undefined && (c.controlledByEffect !== f.controlledByEffect || c.controlEffectPlayer !== c.controller)) return false;
  if (f.id !== undefined && !hasName(s, uid, f.id)) return false;
  if (f.notId !== undefined && hasName(s, uid, f.notId)) return false;
  if (f.anyOf && !f.anyOf.some(part => matches(s, viewer, uid, part, sourceUid))) return false;
  if (f.tuner !== undefined && !!d.tuner !== f.tuner) return false;
  if (f.tokenName && (!c.token || d.name !== f.tokenName)) return false;
  if (f.token !== undefined && c.token !== f.token) return false;
  if (f.limitAtLeast !== undefined && (d.limit ?? 3) < f.limitAtLeast) return false;
  if (f.activatedEffectThisTurn && c.effectActivatedTurn !== s.turn) return false;
  if (f.copyableNormalSpell && !copyableSpell(s, viewer, uid)) return false;
  if (f.hasCountersOrDuration && !hasDuration(s, uid) && !counterKinds(c).length) return false;
  if (f.hasDuration && !hasDuration(s, uid)) return false;
  if (f.hasAnyCounter && !counterKinds(c).length) return false;
  if (f.counterNotPlacedThisTurn && c.counterPlacements?.[f.counterNotPlacedThisTurn]?.turn === s.turn) return false;
  if (f.transferableSpell && (d.kind !== 'spell' || (d.subtype !== 'continuous' && d.subtype !== 'equip')
    || Object.values(s.cards).some(card => card.controlEffectSource === uid && ['mmz', 'emz'].includes(card.zone)))) return false;
  if (f.equippedWithSpell !== undefined && Object.values(s.cards).some(equip => equip.zone === 'stz'
    && equip.equippedTo === uid && defOf(s, equip.uid).subtype === 'equip') !== f.equippedWithSpell) return false;
  if (f.attachedTo) {
    const host = hostOf(s, uid);
    if (host === undefined || !matches(s, viewer, host, f.attachedTo, sourceUid)) return false;
  }
  if (f.materialUsedBySource && (sourceUid === undefined || !s.cards[sourceUid]?.summonMaterials.includes(uid))) return false;
  if (f.boundBySource) {
    const source = sourceUid === undefined ? undefined : s.cards[sourceUid];
    if (source?.boundTarget?.uid !== uid || source.boundTarget.seq !== c.moveSeq) return false;
  }
  if (f.equippedToSource && c.equippedTo !== sourceUid) return false;
  if (f.carryingStand !== undefined && (equippedStand(s, uid) !== undefined) !== f.carryingStand) return false;
  if (f.pointedToBy) {
    const cell = cellOf(s, uid);
    if (cell === null || !Object.values(s.cards).some(link => link.uid !== uid && link.faceUp
      && matches(s, viewer, link.uid, f.pointedToBy!, sourceUid)
      && pointedCells(s, link.uid).some(point => point.row === cell.row && point.col === cell.col))) return false;
  }
  if (f.equippedBySource !== undefined && (sourceUid !== undefined && s.cards[sourceUid]?.equippedTo === uid) !== f.equippedBySource) return false;
  if (f.attribute !== undefined && d.attribute !== f.attribute) return false;
  if (f.elementMark !== undefined) {
    const mark = elementMarkOf(s, uid);
    if (typeof f.elementMark === 'boolean' ? !!mark !== f.elementMark : mark !== f.elementMark) return false;
  }
  if (f.race !== undefined && d.race !== f.race) return false;
  if (f.levelMin !== undefined || f.levelMax !== undefined) {
    const lv = currentLevel(s, uid);
    if (lv === null || lv < (f.levelMin ?? 1) || lv > (f.levelMax ?? Infinity)) return false;
  }
  if (f.rank !== undefined && d.rank !== f.rank) return false;
  if (f.overlayAtLeast !== undefined && c.overlay.length < f.overlayAtLeast) return false;
  if (f.atkMin !== undefined && !(d.atk !== undefined && currentAtk(s, uid) >= f.atkMin)) return false;
  if (f.atkMax !== undefined && !(d.atk !== undefined && currentAtk(s, uid) <= f.atkMax)) return false;
  if (f.atkAboveSource && !(sourceUid !== undefined && s.cards[sourceUid] && d.kind === 'monster'
    && currentAtk(s, uid) > currentAtk(s, sourceUid))) return false;
  if (f.atkAtMostAny && !Object.values(s.cards).some(other => other.uid !== uid
    && matches(s, viewer, other.uid, f.atkAtMostAny!, sourceUid) && currentAtk(s, other.uid) >= currentAtk(s, uid))) return false;
  if (f.atkBelowAny && !Object.values(s.cards).some(other => other.uid !== uid
    && matches(s, viewer, other.uid, f.atkBelowAny!, sourceUid) && currentAtk(s, other.uid) > currentAtk(s, uid))) return false;
  if (f.atkBelowSource && !(sourceUid !== undefined && s.cards[sourceUid] && d.kind === 'monster'
    && currentAtk(s, uid) < currentAtk(s, sourceUid))) return false;
  if (f.defBelowAttackerAtk && (!s.attack || !s.cards[s.attack.attacker] || currentDef(s, uid) >= currentAtk(s, s.attack.attacker))) return false;
  if (f.carrying && !Object.values(s.cards).some(equip => equip.equippedTo === uid && matches(s, viewer, equip.uid, f.carrying!, sourceUid))) return false;
  if (f.atkAtMostSource && !(sourceUid !== undefined && s.cards[sourceUid] && d.kind === 'monster'
    && currentAtk(s, uid) <= currentAtk(s, sourceUid))) return false;
  if (f.highestAtkIn) {
    if (!matches(s, viewer, uid, f.highestAtkIn, sourceUid)) return false;
    const atk = currentAtk(s, uid);
    if (Object.values(s.cards).some(other => other.uid !== uid && matches(s, viewer, other.uid, f.highestAtkIn!, sourceUid)
      && currentAtk(s, other.uid) > atk)) return false;
  }
  if (f.atkAtMostHalfOriginal && !(d.kind === 'monster' && currentAtk(s, uid) * 2 <= originalStat(s, uid, 'atk'))) return false;
  if (f.linkRatingMin !== undefined && !((d.linkRating ?? 0) >= f.linkRatingMin)) return false;
  if (f.columnsFromSource !== undefined) {
    const mine = sourceUid === undefined ? null : cellOf(s, sourceUid);
    const theirs = cellOf(s, uid);
    if (!mine || !theirs || Math.abs(mine.col - theirs.col) > f.columnsFromSource) return false;
  }
  if (f.pointedToBySource) {
    const cell = cellOf(s, uid);
    if (!cell || sourceUid === undefined || !s.cards[sourceUid]
      || !pointedCells(s, sourceUid).some(p => p.row === cell.row && p.col === cell.col)) return false;
  }
  if (f.monsterType !== undefined || f.notMonsterType !== undefined) {
    const offline = (c.normalUntilTurn ?? -1) >= s.turn
      || (d.gemini && (c.zone === 'mmz' || c.zone === 'emz' || c.zone === 'gy'
        || (c.zone === 'hand' && d.geminiNormalInHand)) && !isLive(s, uid));
    const monsterType = offline ? 'normal' : d.monsterType;
    if (f.monsterType !== undefined && !(d.kind === 'monster' && (f.monsterType === 'effect'
      ? !offline && (d.effects.length > 0 || d.tunerFor || d.detachedToHand || d.noTributeWhen
        || d.synchroLevels || d.xyzLevel || d.materialCountAs || d.handSummon || d.banishAsSynchroMaterial || d.protectOverlayHostFromBattle)
      : monsterType === f.monsterType))) return false;
    if (f.notMonsterType !== undefined && monsterType === f.notMonsterType) return false;
  }
  if (f.owner && (f.owner === 'self') !== (c.owner === viewer)) return false;
  if (f.faceUp !== undefined && c.faceUp !== f.faceUp) return false;
  if (f.counters) {
    const n = countersOn(c, f.counters.name);
    if (n < f.counters.min || n > (f.counters.max ?? Infinity)) return false;
  }
  if (f.pendulumSummonedThisTurn !== undefined && (c.pendulumSummonedTurn === s.turn) !== f.pendulumSummonedThisTurn) return false;
  if (f.pendulumSummoned !== undefined && (c.pendulumSummonedTurn !== null) !== f.pendulumSummoned) return false;
  if (f.summonedThisTurn && c.summonedTurn !== s.turn) return false;
  if (f.specialSummonedThisTurn && c.specialSummonedTurn !== s.turn) return false;
  if (f.specialSummoned && c.specialSummonedTurn === undefined) return false;
  if (f.ritualSummonedThisTurn !== undefined && (c.ritualSummonedTurn === s.turn) !== f.ritualSummonedThisTurn) return false;
  if (f.position !== undefined && c.position !== f.position) return false;
  if (f.attacksThisTurnExactly !== undefined && c.attacksThisTurn !== f.attacksThisTurnExactly) return false;
  if (f.attackRole === 'attacker' && s.attack?.attacker !== uid) return false;
  if (f.exceptAttackTarget && s.attack?.target === uid) return false;
  if (f.attackedPreviousTurn && c.lastAttackTurn !== s.turn - 1) return false;
  if (f.destroyedThisTurn && c.destroyedTurn !== s.turn) return false;
  if (f.destroyedByBattleThisTurn && c.destroyedByBattleTurn !== s.turn) return false;
  if (f.attackRole === 'defender' && s.attack?.target !== uid) return false;
  if (f.battlePartner || f.advantageAgainstBattlePartner || f.battlePartnerAtkAbove) {
    const a = s.attack;
    const other = a?.attacker === uid ? a.target : a?.target === uid ? a.attacker : null;
    if (other === null || (f.battlePartner && !matches(s, viewer, other, f.battlePartner, sourceUid))
      || (f.battlePartnerAtkAbove && (!s.cards[other] || currentAtk(s, other) <= currentAtk(s, uid)))
      || (f.advantageAgainstBattlePartner && !pokemonHasAdvantage(s, uid, other))) return false;
  }
  if (f.self && uid !== sourceUid) return false;
  if (f.notSelf && uid === sourceUid) return false;
  if (f.nameMissingOnField && Object.values(s.cards).some(card => card.controller === viewer && card.faceUp
    && (card.zone === 'mmz' || card.zone === 'emz') && currentName(s, card.uid) === currentName(s, uid))) return false;
  return true;
}

/** Lá đang bị vô hiệu hiệu ứng? negatedUntilTurn là lượt cuối còn hiệu lực. hasStatic (continuous.ts) dùng chung hàm này. */
const checkingNegation = new Set<number>();

export function isNegated(s: GameState, uid: number): boolean {
  const card = s.cards[uid];
  if (!card) return false;
  if (card.negatedUntilTurn !== null && card.negatedUntilTurn >= s.turn) return true;
  if (!card.boundNegators?.length || checkingNegation.has(uid)) return false;
  checkingNegation.add(uid);
  try {
    return card.boundNegators.some(uidOfSource => {
      const source = s.cards[uidOfSource];
      const bound = source?.boundTarget;
      return source?.faceUp && (source.zone === 'mmz' || source.zone === 'emz') && bound?.uid === uid
        && bound.seq === card.moveSeq && !isNegated(s, uidOfSource);
    });
  } finally { checkingNegation.delete(uid); }
}

/** Luật Nomi: quái Fusion/Ritual/Synchro/Xyz/Link chưa từng được triệu hồi đúng cách thì hiệu ứng khác không triệu hồi đặc biệt được. */
export function nomiLocked(s: GameState, uid: number): boolean {
  const def = defOf(s, uid);
  if (def.xyzMaterials?.onlyAlt) return true;
  return (!!def.handSummon?.mustSummonFirst || ['fusion', 'ritual', 'synchro', 'xyz', 'link'].includes(def.monsterType ?? ''))
    && !s.cards[uid].properlySummoned;
}

function markedForBattleDestruction(s: GameState, uid: number): boolean {
  return s.attack?.destroyed?.some(m => m.uid === uid && m.seq === s.cards[uid].moveSeq) ?? false;
}

/** Lựa chọn khi giải quyết không bị giới hạn bởi miễn chọn làm mục tiêu. */
export function resolutionOptions(s: GameState, p: PlayerId, source: number, a: ActionDef, eventCards?: number[]): number[] {
  return Object.values(s.cards).filter(c => matches(s, p, c.uid, a.target?.filter ?? {}, source)
    && !markedForBattleDestruction(s, c.uid)
    && (!a.target?.fromEventCards || eventCards?.includes(c.uid))
    && (!a.sameNameAsEvent || eventCards?.some(uid => s.cards[uid] && defOf(s, uid).id === c.defId))
    && (a.type !== 'banish' || canBanish(s, p, c.uid))
    && (a.type !== 'specialSummon' || canSummonByEffect(s, c.uid, a, p))).map(c => c.uid);
}

/** Quái ở mộ hoặc bị loại bỏ vẫn phải từng được triệu hồi đúng cách. */
export function canSummonByEffect(s: GameState, uid: number, a: ActionDef, controller: PlayerId): boolean {
  if (!canSpecialSummon(s, controller, defOf(s, uid), 'effect', s.cards[uid].zone)) return false;
  if (a.summonSet && defOf(s, uid).monsterType === 'link') return false;
  return !nomiLocked(s, uid) || (!!a.ignoreSummoningConditions && ['hand', 'deck', 'extra'].includes(s.cards[uid].zone));
}

/** Các lá viewer có thể chọn làm mục tiêu: khớp filter, trừ lá đối thủ không cho chọn. Thứ tự theo uid.
 *  forSummon: mục tiêu để triệu hồi đặc biệt, nên bỏ quái bị luật Nomi khoá. */
export function candidates(s: GameState, viewer: PlayerId, f: Filter, sourceUid?: number, forSummon = false, forCost = false): number[] {
  const source = sourceUid !== undefined && s.cards[sourceUid] ? defOf(s, sourceUid) : undefined;
  return Object.values(s.cards)
    .filter(c => matches(s, viewer, c.uid, f, sourceUid)
      && !markedForBattleDestruction(s, c.uid)
      && (forCost || (!hasStatic(s, c.uid, 'cannotBeTargeted', sourceUid)
      && !(source?.subtype === 'continuous' && hasStatic(s, c.uid, 'cannotBeTargetedByContinuous'))
      && !(c.controller !== viewer && (hasStatic(s, c.uid, 'cannotBeTargetedByOpponent')
        || (source?.kind === 'trap' && hasStatic(s, c.uid, 'cannotBeTargetedByOpponentTraps'))))))
      && !(forSummon && (nomiLocked(s, c.uid) || !canSpecialSummon(s, viewer, defOf(s, c.uid), 'effect', c.zone))))
    .map(c => c.uid);
}
