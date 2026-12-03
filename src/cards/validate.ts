import type {
  ActionDef, ActionType, CardDef, CardKind, EffectType, GameEventType, LinkArrow, MaterialFor, MonsterType, SpellSub, StaticDef, TargetSpec, TrapSub, Zone,
} from './schema';
import { ELEMENTS, ELEMENT_REACTIONS } from './schema';

// Record<Union, 1> bắt tsc báo lỗi nếu danh sách runtime lệch khỏi type trong schema.ts.
const KINDS: Record<CardKind, 1> = { monster: 1, spell: 1, trap: 1 };
const SPELL_SUBS: Record<SpellSub, 1> = { normal: 1, continuous: 1, equip: 1, field: 1, quickplay: 1, ritual: 1 };
const TRAP_SUBS: Record<TrapSub, 1> = { normal: 1, continuous: 1, counter: 1 };
const MONSTER_TYPES: Record<MonsterType, 1> = { normal: 1, effect: 1, fusion: 1, ritual: 1, synchro: 1, xyz: 1, link: 1 };
const EFFECT_TYPES: Record<EffectType, 1> = { activate: 1, ignition: 1, trigger: 1, quick: 1, continuous: 1, flip: 1 };
const ZONES: Record<Zone, 1> = { deck: 1, hand: 1, mmz: 1, emz: 1, stz: 1, field: 1, gy: 1, banished: 1, extra: 1, overlay: 1 };
const EVENTS: Record<GameEventType, 1> = {
  targetedByEffect: 1, repeatSummonEffects: 1,
  deckScrolled: 1, scrolledTo: 1,
  elementReacted: 1,
  trapResolved: 1, effectNegated: 1,
  revived: 1,
  counterSpent: 1,
  counterPlaced: 1,
  controlChanged: 1,
  summoning: 1, summoned: 1, normalSummoned: 1, specialSummoned: 1, flipped: 1, destroyed: 1, destroyedByBattle: 1, sentToGrave: 1,
  activated: 1, activateSpell: 1, activateTrap: 1, activateMonsterEffect: 1, attackDeclared: 1, attackTargeted: 1,
  attackNegated: 1,
  battleDamage: 1, effectDamage: 1, lpGained: 1, addedToHand: 1, drew: 1, standby: 1, endPhase: 1, leftField: 1,
  fusionSummoned: 1, ritualSummoned: 1, banished: 1, synchroSummoned: 1, xyzSummoned: 1, usedAsMaterial: 1, detached: 1,
  linkSummoned: 1, pendulumSummoned: 1, contactFusionSummoned: 1, usedAsContactMaterial: 1,
  returnedFromBanish: 1, positionChanged: 1,
  returnedToDeck: 1, movedToExtraFaceUp: 1, tributeSummoned: 1, usedAsTribute: 1,
};
const ACTIONS: Record<ActionType, 1> = {
  grantContactMaterial: 1, repeatSummonEffects: 1, redirectAttack: 1, addNameAlias: 1,
  scrollDeck: 1, lockScroll: 1,
  reorderTop: 1, markElement: 1, setElement: 1, doubleNextBattleDamage: 1,
  gank: 1, gainAttack: 1, equipMonster: 1,
  loseLP: 1,
  blockTraps: 1, scheduleRevival: 1,
  blockAttacks: 1,
  setLive: 1,
  damage: 1, heal: 1, payLP: 1, draw: 1, discard: 1, destroy: 1, banish: 1, sendToGrave: 1, bounce: 1, returnToDeck: 1,
  negate: 1, negateEffect: 1, negateAttack: 1, endBattlePhase: 1, changeStat: 1, setStat: 1, swapStats: 1,
  changePosition: 1, specialSummon: 1, summonToken: 1, search: 1, mill: 1, takeControl: 1, swapLP: 1, reflectDamage: 1,
  revealHand: 1, addCounter: 1, removeCounter: 1, coinFlip: 1, dieRoll: 1, winGame: 1, grantStatic: 1, fusionSummon: 1, ritualSummon: 1,
  attachMaterial: 1, detachMaterial: 1, placeInPendulumZone: 1, placeSpellTrap: 1, banishTemporary: 1, returnBanishedNow: 1, xyzSummon: 1,
  sortTopCard: 1, putOnTop: 1, clearCounters: 1, flipUp: 1, placeFaceUpExtra: 1,
};
const STATICS: Record<StaticDef, 1> = {
  cannotReturnToExtraByOpponent: 1, activateTrapFromHand: 1,
  attackPreventsOpponentResponses: 1, unaffectedByTokens: 1,
  cannotApplyElementMark: 1, alsoCrystallize: 1, cannotBeDestroyedOncePerTurn: 1,
  preventOwnLpCosts: 1, unaffectedByOpponentEquips: 1, freezeKeepsHydroMark: 1,
  limitOpponentAttacksToTwo: 1,
  cannotBeTargetedByContinuous: 1, ignorePlayerCounterInterest: 1,
  canAttackDirectly: 1, unaffectedByContinuousSpells: 1,
  cannotBeDestroyedBySpells: 1,
  canAttackTwice: 1, attackPreventsOpponentTraps: 1,
  cannotBeTargetedByOpponentTraps: 1,
  taunt: 1, cannotBeTargetedByOpponent: 1, unaffectedByTraps: 1, unaffectedByOpponent: 1, unaffectedByOtherMonsters: 1,
  cannotActivateEffects: 1,
  cannotChangeControl: 1, noBattleDamageAgainstSameName: 1,
  cannotBeDestroyedByBattle: 1, cannotBeDestroyedByBattleOncePerTurn: 1, piercing: 1, noBattleDamageInDef: 1,
  oppCannotActivateFromGY: 1, cannotAttack: 1, cannotBeDestroyedByEffect: 1, fusionSubstitute: 1,
  extraPendulumSummon: 1, rightScaleIs7: 1, lockOppZonesInArrowColumns: 1, cannotBeAttackTarget: 1,
  cannotBeDestroyedByOpponentEffect: 1, cannotBeTargeted: 1, cannotChangePosition: 1, cannotAttackDirectly: 1,
};
const SELECTS: Record<TargetSpec['select'], 1> = { self: 1, eventCard: 1, chainLink: 1, chosen: 1, all: 1, random: 1,
  chainLinkTargets: 1, summonedWithMaterial: 1, attacker: 1, battleOpponent: 1 };
const PERS = { cardsInHand: 1, monstersOnMyField: 1, cardsInMyGY: 1, counters: 1, countersOnMyField: 1, playerCounters: 1, targetAtk: 1, printedTargetAtk: 1, attackerAtk: 1, overlayCount: 1, targetOverlayCount: 1, matchingCards: 1, eventCards: 1, summonMaterials: 1, previousCounterSpend: 1, eventAmount: 1, previousEventCards: 1 };
const MATERIAL_FOR: Record<MaterialFor, 1> = { fusion: 1, ritual: 1, synchro: 1, xyz: 1, link: 1 };
const ARROWS: Record<LinkArrow, 1> = { topLeft: 1, top: 1, topRight: 1, left: 1, right: 1, bottomLeft: 1, bottom: 1, bottomRight: 1 };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const inSet = (set: object, v: unknown) => typeof v === 'string' && Object.hasOwn(set, v);
const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const isStat = (v: unknown) => isNum(v) && (v as number) >= 0 && Number.isInteger(v);

/** Kiểm tra một lá bài. Mỗi lỗi bắt đầu bằng đường dẫn trường, ví dụ "level: ..." hay "effects[0].type: ...". */
export function validateCard(c: unknown): { ok: true; card: CardDef } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const err = (path: string, msg: string) => errors.push(`${path}: ${msg}`);
  if (!isObj(c)) return { ok: false, errors: ['(lá): phải là object'] };

  if (typeof c.id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id)) err('id', 'phải là chuỗi kebab-case');
  if (typeof c.name !== 'string' || !c.name.trim()) err('name', 'thiếu tên');
  if (!inSet(KINDS, c.kind)) err('kind', `không hợp lệ: ${String(c.kind)}`);
  if (!Array.isArray(c.tags) || !c.tags.every((t) => typeof t === 'string')) err('tags', 'phải là mảng chuỗi');
  if (c.limit !== undefined && ![1, 2, 3].includes(c.limit as number)) err('limit', 'phải là 1, 2 hoặc 3');
  if (c.tributeRequirement !== undefined && (c.kind !== 'monster' || ![1, 2].includes(c.tributeRequirement as number)))
    err('tributeRequirement', 'chỉ quái mới có, phải là 1 hoặc 2');
  if (c.normalSetWithoutTribute !== undefined && (c.kind !== 'monster' || c.normalSetWithoutTribute !== true))
    err('normalSetWithoutTribute', 'chỉ nhận true trên quái');
  if (c.doubleTributeFor !== undefined) {
    if (c.kind !== 'monster') err('doubleTributeFor', 'chỉ quái mới có');
    else checkFilter(c.doubleTributeFor, 'doubleTributeFor', err);
  }
  for (const k of ['image', 'flavor', 'text', 'pendulumText', 'attribute', 'race'] as const)
    if (c[k] !== undefined && typeof c[k] !== 'string') err(k, 'phải là chuỗi');
  for (const k of ['tuner', 'pendulum'] as const)
    if (c[k] !== undefined && typeof c[k] !== 'boolean') err(k, 'phải là boolean');
  if (c.tunerFor !== undefined) {
    if (c.kind !== 'monster') err('tunerFor', 'chỉ quái mới có');
    else checkFilter(c.tunerFor, 'tunerFor', err);
  }

  if (c.kind === 'monster') {
    if (!inSet(MONSTER_TYPES, c.monsterType)) err('monsterType', 'quái phải có monsterType hợp lệ');
    if (c.subtype !== undefined) err('subtype', 'quái không có subtype');
    const isLink = c.monsterType === 'link';
    const isXyz = c.monsterType === 'xyz';
    if (isXyz) {
      if (c.level !== undefined) err('level', 'quái Xyz không có level (dùng rank)');
      if (!(isStat(c.rank) && (c.rank as number) >= 1 && (c.rank as number) <= 13)) err('rank', 'quái Xyz phải có rank 1–13');
      if (c.xyzMaterials === undefined) err('xyzMaterials', 'quái Xyz cần xyzMaterials');
    } else if (!isLink && !(isStat(c.level) && (c.level as number) >= 1 && (c.level as number) <= 12)) err('level', 'quái phải có level 1–12');
    if (!isStat(c.atk)) err('atk', 'quái phải có atk là số nguyên ≥ 0');
    if (!isLink && !isStat(c.def)) err('def', 'quái phải có def là số nguyên ≥ 0');
    if (isLink) {
      if (c.level !== undefined) err('level', 'quái Link không có level');
      if (c.def !== undefined) err('def', 'quái Link không có def');
      const r = c.linkRating as number;
      if (!(isStat(r) && r >= 1 && r <= 6)) err('linkRating', 'quái Link phải có linkRating 1–6');
      const a = c.linkArrows;
      if (!Array.isArray(a) || !a.every((x) => inSet(ARROWS, x)) || new Set(a).size !== a.length)
        err('linkArrows', 'phải là mảng mũi tên hợp lệ, không trùng');
      else if (a.length !== r) err('linkArrows', `số mũi tên (${a.length}) phải bằng linkRating`);
      const m = c.linkMaterials;
      if (!isObj(m)) err('linkMaterials', 'quái Link cần linkMaterials');
      else {
        if (!(isStat(m.min) && (m.min as number) >= 1)) err('linkMaterials.min', 'phải là số nguyên ≥ 1');
        if (m.max !== undefined && !(isStat(m.max) && (m.max as number) >= (m.min as number))) err('linkMaterials.max', 'phải là số nguyên ≥ min');
        for (const k of ['filter', 'include'] as const) if (m[k] !== undefined) checkFilter(m[k], `linkMaterials.${k}`, err);
        if (m.distinctTags !== undefined && typeof m.distinctTags !== 'boolean') err('linkMaterials.distinctTags', 'phải là boolean');
        if (m.distinctNames !== undefined && typeof m.distinctNames !== 'boolean') err('linkMaterials.distinctNames', 'phải là boolean');
        if (m.distinctGroups !== undefined && m.distinctGroups !== true) err('linkMaterials.distinctGroups', 'phải là true');
      }
    }
    if (c.pendulum === true && !(isStat(c.pendulumScale) && (c.pendulumScale as number) <= 13))
      err('pendulumScale', 'quái Pendulum phải có pendulumScale 0–13');
    if (c.monsterType === 'fusion' && c.fusionMaterials === undefined) err('fusionMaterials', 'quái Fusion cần fusionMaterials');
    if (c.monsterType === 'synchro' && c.synchroMaterials === undefined) err('synchroMaterials', 'quái Synchro cần synchroMaterials');
    if (c.monsterType === 'ritual' && (typeof c.ritualSpell !== 'string' || !c.ritualSpell)) err('ritualSpell', 'quái Ritual cần ritualSpell');
  } else if (c.kind === 'spell' || c.kind === 'trap') {
    if (!inSet(c.kind === 'spell' ? SPELL_SUBS : TRAP_SUBS, c.subtype)) err('subtype', `không hợp lệ cho ${c.kind}: ${String(c.subtype)}`);
    for (const k of ['monsterType', 'tuner', 'pendulum', 'level', 'atk', 'def'] as const)
      if (c[k] !== undefined) err(k, `lá ${c.kind === 'spell' ? 'phép' : 'bẫy'} không có trường này`);
  }

  if (c.fusionMaterials !== undefined) {
    if (c.monsterType !== 'fusion') err('fusionMaterials', 'chỉ quái Fusion mới có');
    else if (!Array.isArray(c.fusionMaterials) || !c.fusionMaterials.length) err('fusionMaterials', 'phải là mảng không rỗng');
    else c.fusionMaterials.forEach((m, i) => {
      const q = `fusionMaterials[${i}]`;
      if (!isObj(m) || (m.id === undefined) === (m.filter === undefined)) return err(q, 'cần đúng một trong id hoặc filter');
      if (m.id !== undefined && typeof m.id !== 'string') err(`${q}.id`, 'phải là chuỗi');
      if (m.filter !== undefined) checkFilter(m.filter, `${q}.filter`, err);
      if (m.count !== undefined && !(isStat(m.count) && (m.count as number) >= 1)) err(`${q}.count`, 'phải là số nguyên ≥ 1');
    });
  }
  if (c.contactFusion !== undefined) {
    const x = c.contactFusion;
    if (c.monsterType !== 'fusion' || !isObj(x)) err('contactFusion', 'chỉ quái Fusion mới có, phải là object');
    else {
      if (x.materialZones !== undefined && (!Array.isArray(x.materialZones) || !x.materialZones.length
        || !x.materialZones.every(z => z === 'mmz' || z === 'emz' || z === 'gy' || z === 'hand')))
        err('contactFusion.materialZones', 'chỉ nhận vùng quái, mộ và tay');
      if (x.destination !== undefined && x.destination !== 'deck' && x.destination !== 'gy') err('contactFusion.destination', 'chỉ nhận deck hoặc gy');
      if (x.only !== undefined && x.only !== true) err('contactFusion.only', 'phải là true');
      if (x.oncePerTurn !== undefined && (typeof x.oncePerTurn !== 'string' || !x.oncePerTurn)) err('contactFusion.oncePerTurn', 'cần tên nhóm giới hạn');
      if (x.distinctNames !== undefined && typeof x.distinctNames !== 'boolean') err('contactFusion.distinctNames', 'phải là boolean');
    }
  }
  if (c.ritualSpell !== undefined && c.monsterType !== 'ritual') err('ritualSpell', 'chỉ quái Ritual mới có');
  if (c.ritualMaterial !== undefined) {
    if (c.monsterType !== 'ritual') err('ritualMaterial', 'chỉ quái Ritual mới có');
    else checkFilter(c.ritualMaterial, 'ritualMaterial', err);
  }
  if (c.cannotBeLinkMaterial !== undefined && (c.kind !== 'monster' || c.cannotBeLinkMaterial !== true))
    err('cannotBeLinkMaterial', 'chỉ nhận true trên quái');
  if (c.contactSubstituteTag !== undefined && (c.kind !== 'monster' || !isCounter(c.contactSubstituteTag)))
    err('contactSubstituteTag', 'cần tag hợp hệ trên quái');
  if (c.element !== undefined && (c.kind !== 'monster' || !ELEMENTS.includes(c.element as never)))
    err('element', 'cần một nguyên tố hợp lệ trên quái');
  if (c.normalSummonLpInsteadOfTribute !== undefined && (c.kind !== 'monster' || !isStat(c.normalSummonLpInsteadOfTribute)
    || c.normalSummonLpInsteadOfTribute === 0)) err('normalSummonLpInsteadOfTribute', 'cần chi phí LP nguyên dương trên quái');
  if (c.xyzLevel !== undefined) {
    if (c.kind !== 'monster' || !isObj(c.xyzLevel) || !isStat(c.xyzLevel.value) || c.xyzLevel.value === 0)
      err('xyzLevel', 'cần cấp thay thế nguyên dương trên quái');
    else if (c.xyzLevel.filter !== undefined) checkFilter(c.xyzLevel.filter, 'xyzLevel.filter', err);
  }
  if (c.xyzMaterialOnlyFor !== undefined) checkFilter(c.xyzMaterialOnlyFor, 'xyzMaterialOnlyFor', err);
  if (c.normalSummonCountersInsteadOfTribute !== undefined) {
    const cost = c.normalSummonCountersInsteadOfTribute;
    if (c.kind !== 'monster' || !isObj(cost) || !isCounter(cost.name) || !isStat(cost.count) || cost.count === 0)
      err('normalSummonCountersInsteadOfTribute', 'cần tên và số counter nguyên dương trên quái');
    else if (cost.filter !== undefined) checkFilter(cost.filter, 'normalSummonCountersInsteadOfTribute.filter', err);
  }
  if (c.tributeSummonFor !== undefined) checkFilter(c.tributeSummonFor, 'tributeSummonFor', err);
  for (const k of ['noDirectAttackByDefault', 'equipReturnsToHand'] as const)
    if (c[k] !== undefined && (c[k] !== true || c.kind !== 'monster')) err(k, 'chỉ nhận true trên quái');
  if (c.ritualAlternativeSpells !== undefined && (c.monsterType !== 'ritual' || !Array.isArray(c.ritualAlternativeSpells)
    || !c.ritualAlternativeSpells.every(x => typeof x === 'string' && x))) err('ritualAlternativeSpells', 'cần các id Phép cho quái Ritual');
  if (c.ritualCreditsOnly !== undefined && (c.monsterType !== 'ritual' || c.ritualCreditsOnly !== true))
    err('ritualCreditsOnly', 'chỉ quái Ritual mới có và phải là true');
  if (c.ritualTributeValue !== undefined) {
    const x = c.ritualTributeValue;
    if (c.kind !== 'monster' || !isObj(x) || !isStat(x.level) || !x.level || Number(x.level) > 12)
      err('ritualTributeValue', 'cần quái và giá trị 1–12 sao');
    else if (x.filter !== undefined) checkFilter(x.filter, 'ritualTributeValue.filter', err);
  }
  if (c.destructionCounter !== undefined) {
    const rule = c.destructionCounter;
    if (!isObj(rule) || !isCounter(rule.name) || (rule.oncePerTurn !== undefined && rule.oncePerTurn !== true))
      err('destructionCounter', 'cần tên counter và oncePerTurn nếu có');
  }
  if (c.rank !== undefined && c.monsterType !== 'xyz') err('rank', 'chỉ quái Xyz mới có');
  for (const k of ['linkRating', 'linkArrows', 'linkMaterials'] as const)
    if (c[k] !== undefined && c.monsterType !== 'link') err(k, 'chỉ quái Link mới có');
  for (const k of ['pendulumScale', 'pendulumEffects'] as const)
    if (c[k] !== undefined && c.pendulum !== true) err(k, 'chỉ lá có pendulum: true mới có');
  if (c.pendulumEffects !== undefined) {
    if (!Array.isArray(c.pendulumEffects)) err('pendulumEffects', 'phải là mảng');
    else c.pendulumEffects.forEach((e, i) => checkEffect(e, `pendulumEffects[${i}]`, err));
  }
  if (c.materialCountAs !== undefined && !(isStat(c.materialCountAs) && (c.materialCountAs as number) >= 1))
    err('materialCountAs', 'phải là số nguyên ≥ 1');
  if (c.detachedToHand !== undefined) checkFilter(c.detachedToHand, 'detachedToHand', err);
  if (c.cannotUseFusionCounters !== undefined && (c.cannotUseFusionCounters !== true || c.monsterType !== 'fusion'))
    err('cannotUseFusionCounters', 'chỉ nhận true cho quái Dung hợp');
  if (c.fusionSubstituteForAttribute !== undefined && (c.kind !== 'monster'
    || typeof c.fusionSubstituteForAttribute !== 'string' || !c.fusionSubstituteForAttribute))
    err('fusionSubstituteForAttribute', 'cần tên thuộc tính và lá quái');
  if (c.counterCaps !== undefined && (!isObj(c.counterCaps)
    || !Object.entries(c.counterCaps).every(([name, max]) => isCounter(name) && isStat(max))))
    err('counterCaps', 'cần tên counter và giới hạn nguyên ≥ 0');
  if (c.faceUpGroup !== undefined && (c.kind === 'monster' || !isCounter(c.faceUpGroup)))
    err('faceUpGroup', 'cần nhóm kebab-case cho Phép/Bẫy');
  if (c.materialGroup !== undefined && !isCounter(c.materialGroup)) err('materialGroup', 'cần nhóm kebab-case');
  if (c.aliases !== undefined && (!Array.isArray(c.aliases) || !c.aliases.every(isCounter)))
    err('aliases', 'cần danh sách id tên khác');
  if (c.baseAtkWhen !== undefined) {
    if (c.kind !== 'monster' || !isObj(c.baseAtkWhen) || !isStat(c.baseAtkWhen.value)) err('baseAtkWhen', 'cần quái và ATK gốc hợp lệ');
    else checkCondition(c.baseAtkWhen.condition, 'baseAtkWhen.condition', err);
  }
  if (c.synchroLevels !== undefined) {
    const spec = c.synchroLevels;
    if (c.kind !== 'monster' || !isObj(spec) || !Array.isArray(spec.values) || !spec.values.length
      || !spec.values.every(v => isStat(v) && v > 0) || new Set(spec.values).size !== spec.values.length)
      err('synchroLevels', 'cần danh sách sao nguyên dương khác nhau cho quái');
    else if (spec.filter !== undefined) checkFilter(spec.filter, 'synchroLevels.filter', err);
  }
  if (c.gemini !== undefined && (c.gemini !== true || c.kind !== 'monster' || c.monsterType !== 'effect'))
    err('gemini', 'cần true và quái hiệu ứng');
  if (c.geminiNormalInHand !== undefined && (c.geminiNormalInHand !== true || !c.gemini))
    err('geminiNormalInHand', 'chỉ nhận true cho Gemini');
  if (c.alwaysLive !== undefined && (c.alwaysLive !== true || c.kind !== 'monster' || c.gemini))
    err('alwaysLive', 'cần true và quái không phải Gemini');
  if (c.noTributeWhen !== undefined) {
    if (c.kind !== 'monster' || !isStat(c.level) || Number(c.level) < 5) err('noTributeWhen', 'cần quái có từ 5 sao');
    checkCondition(c.noTributeWhen, 'noTributeWhen', err);
  }
  if (c.synchroMaterials !== undefined) {
    const m = c.synchroMaterials;
    if (c.monsterType !== 'synchro') err('synchroMaterials', 'chỉ quái Synchro mới có');
    else if (!isObj(m)) err('synchroMaterials', 'phải là object');
    else {
      for (const k of ['tuner', 'nonTuner'] as const) if (m[k] !== undefined) checkFilter(m[k], `synchroMaterials.${k}`, err);
      for (const k of ['nonTunerMin', 'nonTunerMax'] as const)
        if (m[k] !== undefined && !(isStat(m[k]) && (m[k] as number) >= 1)) err(`synchroMaterials.${k}`, 'phải là số nguyên ≥ 1');
    }
  }
  if (c.xyzMaterials !== undefined) {
    const m = c.xyzMaterials;
    if (c.monsterType !== 'xyz') err('xyzMaterials', 'chỉ quái Xyz mới có');
    else if (!isObj(m)) err('xyzMaterials', 'phải là object');
    else {
      if (m.onlyAlt !== undefined && (m.onlyAlt !== true || m.alt === undefined))
        err('xyzMaterials.onlyAlt', 'cần true và nguyên liệu chồng alt');
      if (m.onlyAlt !== true && (!isStat(m.count) || (m.count as number) < 1)) err('xyzMaterials.count', 'phải là số nguyên ≥ 1');
      if (m.max !== undefined && !(isStat(m.max) && (m.max as number) >= (m.count as number))) err('xyzMaterials.max', 'phải là số nguyên ≥ count');
      if (m.filter !== undefined) checkFilter(m.filter, 'xyzMaterials.filter', err);
      if (m.include !== undefined) {
        if (!Array.isArray(m.include) || !m.include.length) err('xyzMaterials.include', 'cần danh sách bộ lọc bắt buộc');
        else m.include.forEach((f, i) => checkFilter(f, `xyzMaterials.include[${i}]`, err));
      }
      if (m.alt !== undefined) {
        if (!isObj(m.alt)) err('xyzMaterials.alt', 'phải là object');
        else {
          checkFilter(m.alt.onTopOf, 'xyzMaterials.alt.onTopOf', err);
          if (m.alt.spell !== undefined && (typeof m.alt.spell !== 'string' || !m.alt.spell))
            err('xyzMaterials.alt.spell', 'cần id Phép dùng để chồng');
          if (m.alt.condition !== undefined) checkCondition(m.alt.condition, 'xyzMaterials.alt.condition', err);
        }
      }
    }
  }

  if (!Array.isArray(c.effects)) err('effects', 'phải là mảng');
  else {
    c.effects.forEach((e, i) => checkEffect(e, `effects[${i}]`, err));
    // Phép/Bẫy nào cũng được kích hoạt như một lá (mở chuỗi), kể cả Phép Sân/Duy trì không có hành động lúc kích hoạt.
    if ((c.kind === 'spell' || c.kind === 'trap') && !c.effects.some((e) => isObj(e) && e.type === 'activate'))
      err('effects', 'lá phép/bẫy cần một hiệu ứng activate');
  }

  return errors.length ? { ok: false, errors } : { ok: true, card: c as unknown as CardDef };
}

type Err = (path: string, msg: string) => void;

function checkEffect(e: unknown, p: string, err: Err) {
  if (!isObj(e)) return err(p, 'phải là object');
  if (!inSet(EFFECT_TYPES, e.type)) err(`${p}.type`, `loại hiệu ứng lạ: ${String(e.type)}`);
  if (e.speed !== undefined && ![1, 2, 3].includes(e.speed as number)) err(`${p}.speed`, 'phải là 1, 2 hoặc 3');
  if (e.timing !== undefined && e.timing !== 'when' && e.timing !== 'if') err(`${p}.timing`, 'phải là when hoặc if');
  if (e.oncePerTurn !== undefined && typeof e.oncePerTurn !== 'boolean' && e.oncePerTurn !== 'card')
    err(`${p}.oncePerTurn`, 'phải là boolean hoặc card');
  if (e.useGroup !== undefined && (!e.oncePerTurn || !isCounter(e.useGroup)))
    err(`${p}.useGroup`, 'cần nhóm kebab-case và oncePerTurn');
  if (e.playerUseGroup !== undefined && (e.playerUseGroup !== true || !e.useGroup))
    err(`${p}.playerUseGroup`, 'chỉ nhận true khi có nhóm oncePerTurn');
  if (e.faceDownOnly !== undefined && (e.faceDownOnly !== true || e.type !== 'quick'))
    err(`${p}.faceDownOnly`, 'chỉ nhận true cho quick');
  if (e.suppliesElementMark !== undefined && (!ELEMENTS.includes(e.suppliesElementMark as never) || e.type !== 'continuous'
    || !isObj(e.target) || e.target.filter === undefined))
    err(`${p}.suppliesElementMark`, 'cần Dấu hợp lệ và bộ lọc cho hiệu ứng liên tục');
  if (e.oncePerDuel !== undefined && e.oncePerDuel !== true) err(`${p}.oncePerDuel`, 'phải là true');
  for (const k of ['optional', 'checkAlways'] as const)
    if (e[k] !== undefined && typeof e[k] !== 'boolean') err(`${p}.${k}`, 'phải là boolean');
  if (e.from !== undefined) {
    const zones = Array.isArray(e.from) ? e.from : [e.from];
    if (!zones.length || !zones.every(z => inSet(ZONES, z))) err(`${p}.from`, `vùng lạ: ${String(e.from)}`);
  }
  if (e.when !== undefined) {
    const w = e.when;
    if (!isObj(w)) err(`${p}.when`, 'phải là object');
    else {
      if (!inSet(EVENTS, w.event)) err(`${p}.when.event`, `sự kiện lạ: ${String(w.event)}`);
      if (w.event === 'summoning' && e.speed !== 3) err(`${p}.speed`, 'sự kiện summoning chỉ cho Tốc độ 3');
      if (w.by !== undefined && !['self', 'opponent', 'any'].includes(w.by as string)) err(`${p}.when.by`, 'không hợp lệ');
      if (w.activation !== undefined && w.activation !== 'card' && w.activation !== 'effect') err(`${p}.when.activation`, 'chỉ nhận card hoặc effect');
      if (w.asCost !== undefined && w.asCost !== true) err(`${p}.when.asCost`, 'phải là true');
      if (w.asEffect !== undefined && (w.asEffect !== true || w.asCost))
        err(`${p}.when.asEffect`, 'chỉ nhận true khi sự kiện đến từ hiệu ứng');
      if (w.reactions !== undefined && (w.event !== 'elementReacted' || !Array.isArray(w.reactions)
        || !w.reactions.length || !w.reactions.every(r => ELEMENT_REACTIONS.includes(r))))
        err(`${p}.when.reactions`, 'cần danh sách phản ứng cho elementReacted');
      if (w.tokenDestroyed !== undefined && (w.tokenDestroyed !== true || !['destroyed', 'destroyedByBattle'].includes(String(w.event))))
        err(`${p}.when.tokenDestroyed`, 'chỉ nhận true cho sự kiện phá');
      if (w.direct !== undefined && (w.direct !== true || (w.event !== 'attackDeclared' && w.event !== 'battleDamage')))
        err(`${p}.when.direct`, 'chỉ nhận true cho attackDeclared hoặc battleDamage');
      if (w.battleOpponent !== undefined) checkFilter(w.battleOpponent, `${p}.when.battleOpponent`, err);
      if (w.counter !== undefined && ((w.event !== 'counterPlaced' && w.event !== 'counterSpent') || !isCounter(w.counter)))
        err(`${p}.when.counter`, 'cần tên counter cho counterPlaced hoặc counterSpent');
      if (w.card !== undefined && w.card !== 'self') checkFilter(w.card, `${p}.when.card`, err);
      if (w.source !== undefined) checkFilter(w.source, `${p}.when.source`, err);
      if (w.materialFor !== undefined && !inSet(MATERIAL_FOR, w.materialFor)) err(`${p}.when.materialFor`, 'không hợp lệ');
      if (w.host !== undefined) checkFilter(w.host, `${p}.when.host`, err);
      if (w.cardCount !== undefined) checkCountRange(w.cardCount, `${p}.when.cardCount`, err);
      if (w.amount !== undefined) checkCountRange(w.amount, `${p}.when.amount`, err);
      if (w.minCountersBefore !== undefined) {
        const x = w.minCountersBefore;
        if (!isObj(x) || !isCounter(x.name) || !isStat(x.min)) err(`${p}.when.minCountersBefore`, 'cần tên và số counter');
      }
      if (w.targets !== undefined) checkFilter(w.targets, `${p}.when.targets`, err);
      if (w.targetCount !== undefined) checkCountRange(w.targetCount, `${p}.when.targetCount`, err);
      if (w.from !== undefined && !(Array.isArray(w.from) ? w.from : [w.from]).every(z => inSet(ZONES, z)))
        err(`${p}.when.from`, 'vùng lạ');
    }
  }
  if (e.condition !== undefined) checkCondition(e.condition, `${p}.condition`, err);
  if (e.target !== undefined) checkTarget(e.target, `${p}.target`, err);
  for (const k of ['cost', 'actions'] as const) if (e[k] !== undefined) checkActions(e[k], `${p}.${k}`, err);
  if (e.modes !== undefined) {
    if (!Array.isArray(e.modes)) err(`${p}.modes`, 'phải là mảng');
    else e.modes.forEach((m, i) => {
      if (!isObj(m) || typeof m.label !== 'string') return err(`${p}.modes[${i}]`, 'cần label và actions');
      checkActions(m.actions, `${p}.modes[${i}].actions`, err);
      if (m.condition !== undefined) checkCondition(m.condition, `${p}.modes[${i}].condition`, err);
    });
  }
  if (e.static !== undefined) {
    if (!Array.isArray(e.static)) err(`${p}.static`, 'phải là mảng');
    else e.static.forEach((s, i) => { if (!inSet(STATICS, s)) err(`${p}.static[${i}]`, `static lạ: ${String(s)}`); });
  }
  if (e.modifiers !== undefined) {
    if (!Array.isArray(e.modifiers)) err(`${p}.modifiers`, 'phải là mảng');
    else e.modifiers.forEach((m, i) => {
      const q = `${p}.modifiers[${i}]`;
      if (!isObj(m)) return err(q, 'phải là object');
      if (m.stat !== 'atk' && m.stat !== 'def') err(`${q}.stat`, 'phải là atk hoặc def');
      checkAmount(m.amount, `${q}.amount`, err);
      checkFilter(m.filter, `${q}.filter`, err);
      if (m.condition !== undefined) checkCondition(m.condition, `${q}.condition`, err);
    });
  }
}

function checkActions(list: unknown, p: string, err: Err) {
  if (!Array.isArray(list)) return err(p, 'phải là mảng');
  list.forEach((a: unknown, i) => {
    const q = `${p}[${i}]`;
    if (!isObj(a)) return err(q, 'phải là object');
    const x = a as Partial<Record<keyof ActionDef, unknown>>;
    if (!inSet(ACTIONS, x.type)) err(`${q}.type`, `action lạ: ${String(x.type)}`);
    if (x.amount !== undefined) checkAmount(x.amount, `${q}.amount`, err);
    if (x.to !== undefined && !inSet(ZONES, x.to)) err(`${q}.to`, 'vùng lạ');
    if (x.target !== undefined) checkTarget(x.target, `${q}.target`, err);
    if (x.stat !== undefined && x.stat !== 'atk' && x.stat !== 'def') err(`${q}.stat`, 'phải là atk hoặc def');
    if (x.statGainCap !== undefined && (x.type !== 'changeStat' || !isStat(x.statGainCap)))
      err(`${q}.statGainCap`, 'cần số nguyên ≥ 0 cho changeStat');
    if (x.asNormal !== undefined && (x.type !== 'negateEffect' || x.asNormal !== true))
      err(`${q}.asNormal`, 'chỉ nhận true cho negateEffect');
    if (x.base !== undefined && (x.base !== true || (x.type !== 'changeStat' && x.type !== 'setStat')))
      err(`${q}.base`, 'chỉ nhận true cho changeStat hoặc setStat');
    if (x.damageOnDestroy !== undefined && (x.type !== 'destroy' || typeof x.damageOnDestroy !== 'number'
      || !Number.isFinite(x.damageOnDestroy) || x.damageOnDestroy < 0))
      err(`${q}.damageOnDestroy`, 'cần hệ số không âm cho destroy');
    if (x.control !== undefined) {
      const o = x.control;
      if (x.type !== 'takeControl' || !isObj(o)) err(`${q}.control`, 'chỉ nhận object cho takeControl');
      else {
        if (o.grantTag !== undefined && (typeof o.grantTag !== 'string' || !o.grantTag)) err(`${q}.control.grantTag`, 'cần tên tag');
        if (o.allowEscape !== undefined && o.allowEscape !== true) err(`${q}.control.allowEscape`, 'phải là true');
      }
    }
    if (x.duration !== undefined && !['turn', 'battle', 'attack', 'permanent', 'nextTurn', 'nextOpponentTurn', 'nextOwnTurn'].includes(x.duration as string))
      err(`${q}.duration`, 'không hợp lệ');
    if (x.damageCapFromSource !== undefined && (x.type !== 'damage' || !isStat(x.damageCapFromSource)))
      err(`${q}.damageCapFromSource`, 'cần số nguyên ≥ 0 cho damage');
    if (x.lpLossCapFromSource !== undefined && (x.type !== 'loseLP' || !isStat(x.lpLossCapFromSource)))
      err(`${q}.lpLossCapFromSource`, 'cần số nguyên ≥ 0 cho mất LP');
    if (x.side !== undefined && !['self', 'opponent', 'both'].includes(x.side as string)) err(`${q}.side`, 'không hợp lệ');
    if (x.position !== undefined && x.position !== 'atk' && x.position !== 'def') err(`${q}.position`, 'không hợp lệ');
    if (x.faceDown !== undefined && (x.faceDown !== true || !['placeSpellTrap', 'changePosition'].includes(String(x.type))
      || x.position === 'atk')) err(`${q}.faceDown`, 'chỉ nhận true khi đặt úp');
    if (x.activateSetThisTurn !== undefined && (x.activateSetThisTurn !== true || x.type !== 'placeSpellTrap' || !x.faceDown))
      err(`${q}.activateSetThisTurn`, 'cần đặt úp một Phép/Bẫy');
    if (['reorderTop', 'scrollDeck'].includes(String(x.type)) && (!isStat(x.count) || x.count === 0))
      err(`${q}.count`, 'cần số lá nguyên dương để xếp lại');
    if (x.scrollTag !== undefined && (x.type !== 'scrollDeck' || !isCounter(x.scrollTag)))
      err(`${q}.scrollTag`, 'cần tag kebab-case cho Lướt');
    if (x.scrollAlternative !== undefined && (x.type !== 'scrollDeck' || !['hand', 'summon'].includes(String(x.scrollAlternative))))
      err(`${q}.scrollAlternative`, 'chỉ chọn lên tay hoặc triệu hồi với Lướt');
    if (x.type === 'addNameAlias' && !isCounter(x.alias)) err(`${q}.alias`, 'cần id kebab-case');
    if (x.equipsOfTargets !== undefined) {
      if (x.type !== 'clearCounters') err(`${q}.equipsOfTargets`, 'chỉ dùng để bỏ counter trên Trang bị');
      checkFilter(x.equipsOfTargets, `${q}.equipsOfTargets`, err);
    }
    if (x.topDuplicateHost !== undefined) {
      if (x.type !== 'sortTopCard') err(`${q}.topDuplicateHost`, 'chỉ dùng với sortTopCard');
      checkFilter(x.topDuplicateHost, `${q}.topDuplicateHost`, err);
    }
    if ((x.type === 'setElement' || x.element !== undefined) && (!['markElement', 'setElement'].includes(String(x.type))
      || !ELEMENTS.includes(x.element as never))) err(`${q}.element`, 'cần nguyên tố hợp lệ');
    if (x.keepElementMark !== undefined && (x.keepElementMark !== true || x.type !== 'markElement'))
      err(`${q}.keepElementMark`, 'chỉ nhận true khi xử lý Dấu');
    if (x.forceElementReaction !== undefined && (x.type !== 'markElement' || !ELEMENT_REACTIONS.includes(x.forceElementReaction as never)))
      err(`${q}.forceElementReaction`, 'cần phản ứng hợp lệ');
    if (x.excludeChosen !== undefined && (x.excludeChosen !== true || !isObj(x.target) || x.target.select !== 'all'))
      err(`${q}.excludeChosen`, 'chỉ nhận true khi áp lên nhóm lá');
    if (x.static !== undefined && !inSet(STATICS, x.static)) err(`${q}.static`, `static lạ: ${String(x.static)}`);
    if (x.type === 'grantStatic' && x.static === undefined) err(`${q}.static`, 'grantStatic cần static');
    if (x.count !== undefined && !isStat(x.count)) err(`${q}.count`, 'phải là số nguyên ≥ 0');
    if (x.type === 'coinFlip' && x.count === 0) err(`${q}.count`, 'phải tung ít nhất một đồng xu');
    if (x.topFilter !== undefined || x.type === 'sortTopCard') checkFilter(x.topFilter, `${q}.topFilter`, err);
    if (x.revealAndShuffle !== undefined && (x.type !== 'putOnTop' || x.revealAndShuffle !== true))
      err(`${q}.revealAndShuffle`, 'chỉ nhận true cho putOnTop');
    for (const key of ['topMatch', 'topMiss'] as const) {
      if (x[key] !== undefined && (x.type !== 'sortTopCard'
        || !['hand', 'gy', 'bottom', 'keep', 'millAndDraw', 'keepAndDraw'].includes(String(x[key]))))
        err(`${q}.${key}`, 'cần cách xử lý lá đầu bộ hợp lệ');
    }
    if ((x.type === 'setLive' || x.live !== undefined) && (x.type !== 'setLive' || typeof x.live !== 'boolean'))
      err(`${q}.live`, 'cần boolean cho setLive');
    if (x.lockLiveAfter !== undefined && (x.type !== 'setLive' || x.live !== false || x.lockLiveAfter !== true))
      err(`${q}.lockLiveAfter`, 'chỉ nhận true khi tắt live');
    if ((x.type === 'banishTemporary' || x.returnAt !== undefined) && x.returnAt !== 'endPhase' && x.returnAt !== 'nextStandbyOpponent')
      err(`${q}.returnAt`, 'cần hạn trở về hợp lệ');
    if (x.counter !== undefined && !isCounter(x.counter)) err(`${q}.counter`, 'phải là tên counter kebab-case');
    if (x.type === 'addCounter' && x.max !== undefined && !isStat(x.max)) err(`${q}.max`, 'phải là số nguyên ≥ 0');
    if (x.fieldCounterCap !== undefined && (x.type !== 'addCounter' || !isStat(x.fieldCounterCap)))
      err(`${q}.fieldCounterCap`, 'cần số nguyên ≥ 0 cho addCounter');
    if (x.type === 'removeCounter') {
      if (x.amount !== undefined || (x.allCounters === true ? x.count !== undefined : !isStat(x.count) || x.count === 0))
        err(`${q}.count`, 'chọn số nguyên ≥ 1 hoặc tháo toàn bộ counter');
      if (isObj(x.target) && x.target.select !== 'all' && x.target.select !== 'self') err(`${q}.target`, 'chỉ hỗ trợ self và all');
    }
    if (x.allCounters !== undefined && (x.type !== 'removeCounter' || x.allCounters !== true))
      err(`${q}.allCounters`, 'chỉ nhận true cho removeCounter');
    if (x.revive !== undefined && (x.type !== 'specialSummon' || x.revive !== true)) err(`${q}.revive`, 'chỉ nhận true cho specialSummon');
    if (x.ignoreSummoningConditions !== undefined && (x.type !== 'specialSummon' || x.ignoreSummoningConditions !== true))
      err(`${q}.ignoreSummoningConditions`, 'chỉ nhận true cho specialSummon');
    if (x.summonBonus !== undefined && (x.type !== 'specialSummon' || !isObj(x.summonBonus)
      || (x.summonBonus.atk !== undefined && !isNum(x.summonBonus.atk))
      || (x.summonBonus.negate !== undefined && x.summonBonus.negate !== true)
      || (x.summonBonus.negateThisTurn !== undefined && x.summonBonus.negateThisTurn !== true)))
      err(`${q}.summonBonus`, 'cần hiệu ứng tăng ATK hoặc vô hiệu cho quái vừa triệu hồi');
    if (x.playerCounter !== undefined && ((x.type !== 'addCounter' && x.type !== 'clearCounters') || !isCounter(x.counter)
      || !isObj(x.playerCounter) || (x.playerCounter.endLpPerCounter !== undefined && !isStat(x.playerCounter.endLpPerCounter))))
      err(`${q}.playerCounter`, 'cần cấu hình cộng hoặc xóa counter trên người chơi');
    if (x.scaleStat !== undefined && (x.type !== 'setStat' || !isObj(x.scaleStat) || !isNum(x.scaleStat.multiplier)
      || Number(x.scaleStat.multiplier) <= 0 || !isStat(x.scaleStat.roundDownTo) || x.scaleStat.roundDownTo === 0))
      err(`${q}.scaleStat`, 'cần hệ số và bước làm tròn dương cho setStat');
    if (x.tribute !== undefined && (x.type !== 'sendToGrave' || x.tribute !== true)) err(`${q}.tribute`, 'chỉ nhận true cho sendToGrave');
    const zonesOk = (z: unknown) => z === undefined || (Array.isArray(z) && z.every((v) => inSet(ZONES, v)));
    if (x.fusion !== undefined) {
      const f = x.fusion;
      if (!isObj(f)) err(`${q}.fusion`, 'phải là object');
      else {
        if (f.filter !== undefined) checkFilter(f.filter, `${q}.fusion.filter`, err);
        if (f.requiredMaterial !== undefined) checkFilter(f.requiredMaterial, `${q}.fusion.requiredMaterial`, err);
        if (f.counterAsMaterial !== undefined) {
          const payment = f.counterAsMaterial;
          if (!isObj(payment) || !isCounter(payment.name) || !isStat(payment.count) || payment.count === 0 || f.contact)
            err(`${q}.fusion.counterAsMaterial`, 'cần counter và số nguyên dương cho Dung hợp bằng hiệu ứng');
          else checkFilter(payment.filter, `${q}.fusion.counterAsMaterial.filter`, err);
        }
        if (!zonesOk(f.materialZones)) err(`${q}.fusion.materialZones`, 'vùng lạ');
        if (f.contact !== undefined && f.contact !== true) err(`${q}.fusion.contact`, 'phải là true');
        if (f.afterDamagePerMaterial !== undefined && !isStat(f.afterDamagePerMaterial))
          err(`${q}.fusion.afterDamagePerMaterial`, 'phải là số nguyên ≥ 0');
      }
    }
    if (x.type === 'ritualSummon' && x.ritual === undefined) err(`${q}.ritual`, 'ritualSummon cần ritual');
    if (x.ritual !== undefined) {
      const r = x.ritual;
      if (!isObj(r)) err(`${q}.ritual`, 'phải là object');
      else {
        if (r.levelMode !== 'atLeast' && r.levelMode !== 'exact') err(`${q}.ritual.levelMode`, 'phải là atLeast hoặc exact');
        if (r.filter !== undefined) checkFilter(r.filter, `${q}.ritual.filter`, err);
        if (!zonesOk(r.tributeZones)) err(`${q}.ritual.tributeZones`, 'vùng lạ');
        if (r.banishFromGy !== undefined && typeof r.banishFromGy !== 'boolean') err(`${q}.ritual.banishFromGy`, 'phải là boolean');
        if (r.creditOnly !== undefined && (r.creditOnly !== true || r.credits === undefined))
          err(`${q}.ritual.creditOnly`, 'phải là true và có loại counter thay vật tế');
        if (r.credits !== undefined) {
          if (!isObj(r.credits) || !isCounter(r.credits.name)) err(`${q}.ritual.credits`, 'cần tên counter');
          else {
            const c = r.credits;
            if (c.filter !== undefined) checkFilter(c.filter, `${q}.ritual.credits.filter`, err);
            if (c.side !== undefined && c.side !== 'self' && c.side !== 'opponent')
              err(`${q}.ritual.credits.side`, 'phải là self hoặc opponent');
            if (c.perLevel !== undefined && (!isStat(c.perLevel) || c.perLevel === 0))
              err(`${q}.ritual.credits.perLevel`, 'cần số counter nguyên dương mỗi sao');
            if (c.maxHalf !== undefined && c.maxHalf !== true) err(`${q}.ritual.credits.maxHalf`, 'phải là true');
          }
        }
      }
    }
    if (x.condition !== undefined) checkCondition(x.condition, `${q}.condition`, err);
    if (x.requiresPreviousEvent !== undefined && !inSet(EVENTS, x.requiresPreviousEvent)) err(`${q}.requiresPreviousEvent`, 'sự kiện lạ');
    if (x.requiresTarget !== undefined) {
      const r = x.requiresTarget;
      if (!isObj(r) || (r.select !== 'chosen' && r.select !== 'eventCard'))
        err(`${q}.requiresTarget`, 'cần chọn chosen hoặc eventCard');
      else checkFilter(r.filter, `${q}.requiresTarget.filter`, err);
    }
    if (x.requiresChosen !== undefined && x.requiresChosen !== true) err(`${q}.requiresChosen`, 'phải là true');
    if (x.attachment !== undefined) {
      const spec = x.attachment;
      if (x.type !== 'attachMaterial' || !isObj(spec)) err(`${q}.attachment`, 'cần object cho attachMaterial');
      else {
        if (spec.host !== undefined) checkFilter(spec.host, `${q}.attachment.host`, err);
        for (const k of ['topDeck', 'fromSummoned', 'fromTargetOverlay'] as const)
          if (spec[k] !== undefined && spec[k] !== true) err(`${q}.attachment.${k}`, 'phải là true');
        if ((spec.host && spec.fromSummoned) || (spec.topDeck && spec.fromTargetOverlay))
          err(`${q}.attachment`, 'chọn đúng một nguồn và một cách chọn nơi nhận');
      }
    }
    if (x.detachAllFromTargets !== undefined && (x.type !== 'detachMaterial' || x.detachAllFromTargets !== true))
      err(`${q}.detachAllFromTargets`, 'chỉ nhận true cho detachMaterial');
    if (x.type === 'xyzSummon' || x.xyz !== undefined) {
      const spec = x.xyz;
      if (x.type !== 'xyzSummon' || !isObj(spec) || !['rankUp', 'hand', 'field'].includes(String(spec.mode)))
        err(`${q}.xyz`, 'cần kiểu rankUp, hand hoặc field cho xyzSummon');
      else {
        checkFilter(spec.filter, `${q}.xyz.filter`, err);
        if (spec.materialFilter !== undefined) checkFilter(spec.materialFilter, `${q}.xyz.materialFilter`, err);
        if (spec.cannotAttack !== undefined && spec.cannotAttack !== true) err(`${q}.xyz.cannotAttack`, 'phải là true');
        if (spec.higherRank !== undefined && (spec.mode !== 'rankUp' || spec.higherRank !== true))
          err(`${q}.xyz.higherRank`, 'chỉ nhận true cho rankUp');
      }
    }
    if (x.token !== undefined) {
      const t = x.token;
      if (!isObj(t) || typeof t.name !== 'string' || (t.level !== 'roll' && !isStat(t.level)) || !isStat(t.atk) || !isStat(t.def))
        err(`${q}.token`, 'cần name, level, atk, def');
      else {
        if (t.tuner !== undefined && typeof t.tuner !== 'boolean') err(`${q}.token.tuner`, 'phải là boolean');
        if (t.tags !== undefined && (!Array.isArray(t.tags) || !t.tags.every(v => typeof v === 'string'))) err(`${q}.token.tags`, 'phải là mảng chuỗi');
        if (t.id !== undefined && !isCounter(t.id)) err(`${q}.token.id`, 'phải là kebab-case');
        if (t.limitOnField !== undefined && (!isCounter(t.id) || !isStat(t.limitOnField) || t.limitOnField === 0))
          err(`${q}.token.limitOnField`, 'phải có id và giới hạn nguyên dương');
        if (t.cannotBeLinkMaterial !== undefined && t.cannotBeLinkMaterial !== true) err(`${q}.token.cannotBeLinkMaterial`, 'phải là true');
        if (t.noDirectAttackByDefault !== undefined && t.noDirectAttackByDefault !== true) err(`${q}.token.noDirectAttackByDefault`, 'phải là true');
        if (t.tributeSummonFor !== undefined) checkFilter(t.tributeSummonFor, `${q}.token.tributeSummonFor`, err);
        if (t.xyzMaterialOnlyFor !== undefined) checkFilter(t.xyzMaterialOnlyFor, `${q}.token.xyzMaterialOnlyFor`, err);
        if (t.leavesFieldDamage !== undefined && !isStat(t.leavesFieldDamage))
          err(`${q}.token.leavesFieldDamage`, 'cần sát thương nguyên không âm');
        for (const k of ['attribute', 'race'] as const)
          if (t[k] !== undefined && typeof t[k] !== 'string') err(`${q}.token.${k}`, 'phải là chuỗi');
        if (t.effects !== undefined) {
          if (!Array.isArray(t.effects)) err(`${q}.token.effects`, 'phải là mảng');
          else t.effects.forEach((e, j) => checkEffect(e, `${q}.token.effects[${j}]`, err));
        }
      }
    }
  });
}

function checkTarget(t: unknown, p: string, err: Err) {
  if (!isObj(t)) return err(p, 'phải là object');
  if (!inSet(SELECTS, t.select)) err(`${p}.select`, `không hợp lệ: ${String(t.select)}`);
  if (t.fromEventCards !== undefined && (t.fromEventCards !== true || t.select !== 'chosen')) err(`${p}.fromEventCards`, 'chỉ nhận true cho chosen');
  if (t.distinctNames !== undefined && (t.distinctNames !== true || t.select !== 'chosen')) err(`${p}.distinctNames`, 'chỉ nhận true cho chosen');
  if (t.filter !== undefined) checkFilter(t.filter, `${p}.filter`, err);
  for (const k of ['count', 'min'] as const) if (t[k] !== undefined && !isStat(t[k])) err(`${p}.${k}`, 'phải là số nguyên ≥ 0');
  if (t.asManyAsPossible !== undefined && (t.asManyAsPossible !== true || t.select !== 'chosen' || t.min !== undefined))
    err(`${p}.asManyAsPossible`, 'chỉ dùng cho chọn bắt buộc khi resolve');
}

const isCounter = (name: unknown) => typeof name === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(name);

function checkCountRange(x: unknown, p: string, err: Err): void {
  if (!isObj(x) || !isStat(x.min) || (x.max !== undefined && (!isStat(x.max) || Number(x.max) < Number(x.min))))
    err(p, 'cần số nguyên min và max ≥ min nếu có');
}

function checkAmount(a: unknown, p: string, err: Err) {
  if (isNum(a)) return;
  if (isObj(a) && a.per === 'previousEventCards' && !inSet(EVENTS, a.event))
    err(`${p}.event`, 'cần loại sự kiện của bước trước');
  if (!isObj(a) || !inSet(PERS, a.per) || !isNum(a.value)) return err(p, 'phải là số hoặc { per, value }');
  if (a.counter !== undefined && !isCounter(a.counter)) err(`${p}.counter`, 'phải là tên counter kebab-case');
  if (a.groupSize !== undefined && (!isStat(a.groupSize) || a.groupSize === 0)) err(`${p}.groupSize`, 'phải là số nguyên ≥ 1');
  if (a.max !== undefined && !isStat(a.max)) err(`${p}.max`, 'phải là số nguyên ≥ 0');
  if (a.min !== undefined && (!isNum(a.min) || (a.max !== undefined && Number(a.min) > Number(a.max))))
    err(`${p}.min`, 'phải là số ≤ max nếu có');
  if (a.filter !== undefined) checkFilter(a.filter, `${p}.filter`, err);
  if (a.per === 'matchingCards' && a.filter === undefined) err(`${p}.filter`, 'cần bộ lọc cho matchingCards');
  if (a.distinctNames !== undefined && typeof a.distinctNames !== 'boolean') err(`${p}.distinctNames`, 'phải là boolean');
  if (a.distinctGroups !== undefined && (a.distinctGroups !== true || a.per !== 'matchingCards'))
    err(`${p}.distinctGroups`, 'chỉ nhận true cho matchingCards');
  if (a.offset !== undefined && !isNum(a.offset)) err(`${p}.offset`, 'phải là số hữu hạn');
}

function checkFilter(f: unknown, p: string, err: Err) {
  if (!isObj(f)) return err(p, 'phải là object');
  if (f.attackedPreviousTurn !== undefined && f.attackedPreviousTurn !== true) err(`${p}.attackedPreviousTurn`, 'chỉ nhận true');
  if (f.elementMark !== undefined && typeof f.elementMark !== 'boolean' && !ELEMENTS.includes(f.elementMark as never))
    err(`${p}.elementMark`, 'cần một Dấu hoặc boolean');
  if (f.exceptAttackTarget !== undefined && f.exceptAttackTarget !== true) err(`${p}.exceptAttackTarget`, 'phải là true');
  if (f.limitAtLeast !== undefined && !isStat(f.limitAtLeast)) err(`${p}.limitAtLeast`, 'phải là số nguyên ≥ 0');
  if (f.columnsFromSource !== undefined && !isStat(f.columnsFromSource)) err(`${p}.columnsFromSource`, 'phải là số nguyên ≥ 0');
  if (f.attackRole !== undefined && f.attackRole !== 'attacker' && f.attackRole !== 'defender') err(`${p}.attackRole`, 'cần attacker hoặc defender');
  if (f.battlePartner !== undefined) checkFilter(f.battlePartner, `${p}.battlePartner`, err);
  if (f.overlayAtLeast !== undefined && !isStat(f.overlayAtLeast)) err(`${p}.overlayAtLeast`, 'phải là số nguyên ≥ 0');
  if (f.live !== undefined && typeof f.live !== 'boolean') err(`${p}.live`, 'phải là boolean');
  if (f.kind !== undefined && !inSet(KINDS, f.kind)) err(`${p}.kind`, 'không hợp lệ');
  if (f.ritualSummonedThisTurn !== undefined && typeof f.ritualSummonedThisTurn !== 'boolean') err(`${p}.ritualSummonedThisTurn`, 'phải là boolean');
  if (f.pendulumSummoned !== undefined && typeof f.pendulumSummoned !== 'boolean') err(`${p}.pendulumSummoned`, 'phải là boolean');
  if (f.counters !== undefined) {
    if (!isObj(f.counters) || !isCounter(f.counters.name)) err(`${p}.counters`, 'cần tên counter');
    else checkCountRange(f.counters, `${p}.counters`, err);
  }
  if (f.subtype !== undefined && !inSet(SPELL_SUBS, f.subtype) && !inSet(TRAP_SUBS, f.subtype)) err(`${p}.subtype`, 'không hợp lệ');
  if (f.anyOf !== undefined) {
    if (!Array.isArray(f.anyOf) || !f.anyOf.length) err(`${p}.anyOf`, 'cần ít nhất một bộ lọc');
    else f.anyOf.forEach((entry, i) => checkFilter(entry, `${p}.anyOf[${i}]`, err));
  }
  for (const k of ['notTag', 'notId'] as const)
    if (f[k] !== undefined && typeof f[k] !== 'string') err(`${p}.${k}`, 'phải là chuỗi');
  for (const k of ['tuner', 'token', 'equippedBySource'] as const)
    if (f[k] !== undefined && typeof f[k] !== 'boolean') err(`${p}.${k}`, 'phải là boolean');
  if (f.side !== undefined && !['self', 'opponent', 'any'].includes(f.side as string)) err(`${p}.side`, 'không hợp lệ');
  if (f.zone !== undefined) {
    const zs = Array.isArray(f.zone) ? f.zone : [f.zone];
    if (!zs.every((z) => inSet(ZONES, z))) err(`${p}.zone`, 'vùng lạ');
  }
  if (f.monsterType !== undefined && !inSet(MONSTER_TYPES, f.monsterType)) err(`${p}.monsterType`, 'không hợp lệ');
  if (f.notMonsterType !== undefined && !inSet(MONSTER_TYPES, f.notMonsterType)) err(`${p}.notMonsterType`, 'không hợp lệ');
  if (f.atkAboveSource !== undefined && f.atkAboveSource !== true) err(`${p}.atkAboveSource`, 'phải là true');
  for (const k of ['atkBelowSource', 'atkAtMostHalfOriginal'] as const)
    if (f[k] !== undefined && f[k] !== true) err(`${p}.${k}`, 'phải là true');
  if (f.controlledByEffect !== undefined && typeof f.controlledByEffect !== 'string') err(`${p}.controlledByEffect`, 'cần id lá nguồn');
  if (f.summonedThisTurn !== undefined && f.summonedThisTurn !== true) err(`${p}.summonedThisTurn`, 'phải là true');
  if (f.rank !== undefined && (!isStat(f.rank) || (f.rank as number) < 1 || (f.rank as number) > 13)) err(`${p}.rank`, 'phải là hạng 1–13');
}

function checkCondition(c: unknown, p: string, err: Err) {
  if (!isObj(c)) return err(p, 'phải là object');
  if (c.noAttacksThisTurn !== undefined && c.noAttacksThisTurn !== true) err(`${p}.noAttacksThisTurn`, 'chỉ nhận true');
  for (const k of ['attackedAfterGank', 'gankedThisTurn', 'battleOpen'] as const)
    if (c[k] !== undefined && c[k] !== true) err(`${p}.${k}`, 'phải là true');
  if (c.battleKills !== undefined) {
    checkCountRange(c.battleKills, `${p}.battleKills`, err);
    if (isObj(c.battleKills) && !isCounter(c.battleKills.tag)) err(`${p}.battleKills.tag`, 'cần tag kebab-case');
  }
  for (const k of ['freeMonsterZones', 'usedOwnEffectThisTurn'] as const)
    if (c[k] !== undefined && !isStat(c[k])) err(`${p}.${k}`, 'phải là số nguyên ≥ 0');
  if (c.previousEventCard !== undefined) {
    const previous = c.previousEventCard;
    if (!isObj(previous) || !inSet(EVENTS, previous.event)) err(`${p}.previousEventCard`, 'cần sự kiện hợp lệ');
    else checkFilter(previous.filter, `${p}.previousEventCard.filter`, err);
  }
  if (c.revivalDue !== undefined && c.revivalDue !== true) err(`${p}.revivalDue`, 'phải là true');
  if (c.ownAtkAboveDef !== undefined && c.ownAtkAboveDef !== true) err(`${p}.ownAtkAboveDef`, 'phải là true');
  if (c.previousFusionGroups !== undefined && !isStat(c.previousFusionGroups)) err(`${p}.previousFusionGroups`, 'phải là số nguyên ≥ 0');
  if (c.trapTagResolvedThisTurn !== undefined && !isCounter(c.trapTagResolvedThisTurn))
    err(`${p}.trapTagResolvedThisTurn`, 'cần tag kebab-case');
  for (const k of ['previousTurnLostLp', 'opponentDealtBattleDamageThisTurn'] as const)
    if (c[k] !== undefined && typeof c[k] !== 'boolean') err(`${p}.${k}`, 'phải là boolean');
  for (const k of ['oppActivationsThisTurnExactly', 'attackNumber'] as const)
    if (c[k] !== undefined && !isStat(c[k])) err(`${p}.${k}`, 'phải là số nguyên ≥ 0');
  if (c.opponentHasMoreMonsters !== undefined && c.opponentHasMoreMonsters !== true) err(`${p}.opponentHasMoreMonsters`, 'phải là true');
  if (c.lpAtLeastOpponent !== undefined && c.lpAtLeastOpponent !== true) err(`${p}.lpAtLeastOpponent`, 'phải là true');
  if (c.lpAtMost !== undefined && !isStat(c.lpAtMost)) err(`${p}.lpAtMost`, 'phải là số nguyên ≥ 0');
  for (const k of ['allOf', 'anyOf'] as const) {
    const parts = c[k];
    if (parts === undefined) continue;
    if (!Array.isArray(parts) || !parts.length) err(`${p}.${k}`, 'cần danh sách điều kiện');
    else parts.forEach((part, i) => checkCondition(part, `${p}.${k}[${i}]`, err));
  }
  if (c.countersSpent !== undefined) {
    const x = c.countersSpent;
    if (!isObj(x) || !isCounter(x.name)
      || (x.min !== undefined && !isStat(x.min)) || (x.max !== undefined && !isStat(x.max)))
      err(`${p}.countersSpent`, 'cần tên counter và số lượng hợp lệ');
  }
  if (c.controlNone !== undefined) checkFilter(c.controlNone, `${p}.controlNone`, err);
  if (c.turnsSinceSummon !== undefined && !isStat(c.turnsSinceSummon)) err(`${p}.turnsSinceSummon`, 'phải là số nguyên ≥ 0');
  if (c.ownTurnsSinceSet !== undefined && !isStat(c.ownTurnsSinceSet)) err(`${p}.ownTurnsSinceSet`, 'phải là số nguyên ≥ 0');
  if (c.overlayAtLeast !== undefined && !isStat(c.overlayAtLeast)) err(`${p}.overlayAtLeast`, 'phải là số nguyên ≥ 0');
  for (const k of ['control', 'gyCount'] as const) {
    const v = c[k];
    if (v === undefined) continue;
    if (!isObj(v) || !isStat(v.min)) err(`${p}.${k}`, 'cần filter và min');
    else checkFilter(v.filter, `${p}.${k}.filter`, err);
  }
  if (c.handHasAll !== undefined && !(Array.isArray(c.handHasAll) && c.handHasAll.every((s) => typeof s === 'string')))
    err(`${p}.handHasAll`, 'phải là mảng id');
  if (c.materialsInclude !== undefined) checkFilter(c.materialsInclude, `${p}.materialsInclude`, err);
  if (c.roll !== undefined && !(Array.isArray(c.roll) && c.roll.every(isStat))) err(`${p}.roll`, 'phải là mảng số');
  if (isObj(c.control) && c.control.max !== undefined && (!isStat(c.control.max) || Number(c.control.max) < Number(c.control.min)))
    err(`${p}.control.max`, 'phải là số nguyên ≥ min');
  if (isObj(c.control) && c.control.distinctNames !== undefined && c.control.distinctNames !== true)
    err(`${p}.control.distinctNames`, 'phải là true');
  if (c.lpHigherThanOpponent !== undefined && c.lpHigherThanOpponent !== true) err(`${p}.lpHigherThanOpponent`, 'phải là true');
  if (c.turnPlayer !== undefined && c.turnPlayer !== 'self' && c.turnPlayer !== 'opponent') err(`${p}.turnPlayer`, 'không hợp lệ');
  if (c.phase !== undefined && !['draw', 'standby', 'main1', 'battle', 'main2', 'end'].includes(c.phase as string)) err(`${p}.phase`, 'không hợp lệ');
  if (c.minCounters !== undefined) {
    const x = c.minCounters;
    if (!isObj(x) || !isCounter(x.name) || !isStat(x.min)) err(`${p}.minCounters`, 'cần tên counter và số nguyên ≥ 0');
    else {
      checkCountRange(x, `${p}.minCounters`, err);
      if (x.filter !== undefined) checkFilter(x.filter, `${p}.minCounters.filter`, err);
    }
  }
  if (c.eventCardCount !== undefined) checkCountRange(c.eventCardCount, `${p}.eventCardCount`, err);
}
