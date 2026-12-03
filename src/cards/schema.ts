// Lá bài là dữ liệu: chỉ có type ở đây, kiểm tra nằm ở validate.ts.

/** Vùng chứa lá. Khai báo ở đây vì Filter cần; engine (Task 3) dùng lại type này. */
/** overlay: nguyên liệu nằm dưới quái Xyz, không phải lá trên sân. */
export type Zone = 'deck' | 'hand' | 'mmz' | 'emz' | 'stz' | 'field' | 'gy' | 'banished' | 'extra' | 'overlay';

export type CardKind = 'monster' | 'spell' | 'trap';
export type SpellSub = 'normal' | 'continuous' | 'equip' | 'field' | 'quickplay' | 'ritual';
export type TrapSub = 'normal' | 'continuous' | 'counter';
export type MonsterType = 'normal' | 'effect' | 'fusion' | 'ritual' | 'synchro' | 'xyz' | 'link';
export const ELEMENTS = ['pyro', 'hydro', 'anemo', 'electro', 'dendro', 'cryo', 'geo'] as const;
export type Element = typeof ELEMENTS[number];
export const ELEMENT_REACTIONS = ['vaporize', 'melt', 'overload', 'superconduct', 'freeze',
  'electro-charged', 'burning', 'bloom', 'quicken', 'swirl', 'crystallize'] as const;
export type ElementReaction = typeof ELEMENT_REACTIONS[number];
/** Hướng mũi tên Link nhìn từ phía người điều khiển. */
export type LinkArrow = 'topLeft' | 'top' | 'topRight' | 'left' | 'right' | 'bottomLeft' | 'bottom' | 'bottomRight';

export interface CardDef {
  /** Gemini được triệu hồi thường lần nữa để bật hiệu ứng. */
  gemini?: true;
  /** Quy tắc riêng của bộ bài: Gemini cũng được coi là quái Thường trên tay. */
  geminiNormalInHand?: true;
  /** Lá có trạng thái live liên tục khi ngửa trên sân. */
  alwaysLive?: true;
  parallelStandReplacement?: true;
  /** Có thể Triệu hồi thường mà không tế nếu thỏa điều kiện. */
  noTributeWhen?: Condition;
  oneTributeWhen?: Condition;
  /** Triệu hồi từ tay bằng thủ tục gốc trong Pha Chính, có cửa sổ vô hiệu triệu hồi. */
  handSummon?: { condition?: Condition; counterCost?: { name: string; count: number; filter?: Filter }; mustSummonFirst?: true };
  cannotNormalSummon?: true;
  banishAsSynchroMaterial?: true;
  protectOverlayHostFromBattle?: Filter;
  normalSummonLpInsteadOfTribute?: number;
  normalSummonCountersInsteadOfTribute?: { name: string; count: number; filter?: Filter };
  element?: Element;
  /** Token gây sát thương cho chủ nó khi rời sân. */
  leavesFieldDamage?: number;
  counterCaps?: Record<string, number>;
  /** Mỗi người chỉ được điều khiển một lá ngửa trong nhóm này. */
  faceUpGroup?: string;
  /** Fanpage hoặc nhóm nguyên liệu của lá. */
  materialGroup?: string;
  /** Tên đích danh khác được tính khi hiệu ứng lọc lá theo tên. */
  aliases?: string[];
  distinctName?: string;
  linkedTags?: string[];
  neverTags?: string[];
  destructionOffer?: { target: Filter; send?: Filter; draw?: number; heal?: number; deckTop?: true };
  additionalNameWith?: { name: string; controllerHas: string };
  affiliationWhileControlling?: { id: string; tags: string[]; name?: string };
  cannotBeLinkMaterialFor?: Filter;
  canLinkWhen?: Condition;
  opponentFieldMaterialOnlyFor?: Filter;
  doubleFusionFor?: Filter;
  tracksFieldStandbys?: true;
  baseAtkWhen?: { value: number; condition: Condition };
  synchroLevels?: { values: number[]; filter?: Filter };
  xyzLevel?: { value: number; alternative?: number; replace?: true; filter?: Filter };
  /** Mức sao đang có của lá không đổi bởi hiệu ứng. */
  ignoresLevelChanges?: true;
  /** Quái chỉ có thể làm nguyên liệu cho Xyz khớp bộ lọc. */
  xyzMaterialOnlyFor?: Filter;
  cannotUseFusionCounters?: true;
  /** Có thể thay một nguyên liệu Dung hợp đích danh có thuộc tính này. */
  fusionSubstituteForAttribute?: string;
  /** Thay một nguyên liệu đích danh trong Dung hợp tiếp xúc cùng hệ. */
  contactSubstituteTag?: string;
  id: string;
  name: string;
  kind: CardKind;
  subtype?: SpellSub | TrapSub;
  monsterType?: MonsterType;
  tuner?: boolean;
  /** Chỉ được tính là Tuner khi quái Synchro sắp gọi khớp bộ lọc. */
  tunerFor?: Filter;
  pendulum?: boolean;
  attribute?: string;
  race?: string;
  level?: number;
  /** Ngoại lệ số vật tế khi Triệu hồi thường hoặc Úp. */
  tributeRequirement?: 1 | 2;
  normalSetWithoutTribute?: true;
  /** Lá này có thể thay hai vật tế khi quái được gọi khớp bộ lọc. */
  doubleTributeFor?: Filter;
  atk?: number;
  def?: number;
  tags: string[];
  limit?: 1 | 2 | 3;
  image?: string;
  flavor?: string;
  /** Chữ đã duyệt in trên lá, nếu có. Hiệu ứng vẫn chạy theo effects. */
  text?: string;
  pendulumText?: string;
  effects: EffectDef[];
  /** Quái Fusion: nguyên liệu Dung hợp. */
  fusionMaterials?: MaterialSpec[];
  inheritMaterialStandbys?: Filter;
  /** Chỉ Dung hợp bằng hiệu ứng của lá có id này. */
  fusionSpell?: string;
  /** Thủ tục triệu hồi từ Extra Deck không mở chuỗi. Mặc định xáo nguyên liệu trên sân vào bộ. */
  contactFusion?: { materialZones?: Zone[]; pendulumZones?: true; destination?: 'deck' | 'gy'; oncePerTurn?: string; distinctNames?: boolean; only?: true };
  /** Tiêu một counter thuộc loại này thay cho lần lá bị phá. */
  destructionCounter?: { name: string; oncePerTurn?: true };
  effectDestructionOnly?: true;
  /** Quái Ritual: id của phép Nghi lễ dùng để gọi lá này. */
  ritualSpell?: string;
  /** Nghi lễ phải dùng đúng một quái khớp bộ lọc, đủ toàn bộ số sao cần tế. */
  ritualMaterial?: Filter;
  ritualAlternativeSpells?: string[];
  /** Chỉ dùng counter, hoặc đổi số sao của vật tế khi quái được gọi khớp bộ lọc. */
  ritualCreditsOnly?: true;
  ritualTributeValue?: { level: number; filter?: Filter };
  /** Quái Xyz: hạng. Quái Xyz không có level. */
  rank?: number;
  /** Quái Synchro: 1 Tuner (khớp tuner) + nonTunerMin..nonTunerMax quái không phải Tuner (khớp nonTuner). Mặc định min 1, max không giới hạn. */
  synchroMaterials?: { tuner?: Filter; nonTuner?: Filter; nonTunerMin?: number; nonTunerMax?: number };
  /** Quái Xyz: count quái cùng sao bằng rank (khớp filter). alt: triệu hồi chồng lên 1 quái Xyz khớp onTopOf khi condition đúng;
   *  quái cũ cùng nguyên liệu của nó thành nguyên liệu của quái mới. onlyAlt: chỉ được triệu hồi bằng thủ tục alt. */
  xyzMaterials?: { count?: number; max?: number; filter?: Filter; include?: Filter[]; onlyAlt?: true; alt?: { onTopOf: Filter; condition?: Condition; spell?: string } };
  /** Khi làm nguyên liệu Xyz, lá này tính là N nguyên liệu. */
  materialCountAs?: number;
  materialCountForTag?: string;
  /** Lá này về tay nếu được tháo khỏi Xyz khớp bộ lọc. */
  detachedToHand?: Filter;
  /** Lá Pendulum: Thang (0–13) và hiệu ứng Pendulum (chỉ sống khi lá nằm ở Vùng Pendulum). */
  pendulumScale?: number;
  pendulumEffects?: EffectDef[];
  cannotBeLinkMaterial?: true;
  cannotBeTributed?: true;
  cannotBeMaterial?: MaterialFor[];
  tributeSummonFor?: Filter;
  noDirectAttackByDefault?: true;
  equipReturnsToHand?: true;
  /** Quái Link: không có level/def, số mũi tên bằng linkRating. */
  linkRating?: number;
  linkArrows?: LinkArrow[];
  /** Nguyên liệu Link: min..max quái khớp filter. include: ít nhất 1 nguyên liệu khớp. distinctTags: không có hai nguyên liệu nào chung tag. */
  linkMaterials?: { min: number; max?: number; filter?: Filter; include?: Filter; includeEach?: Filter[]; includeOpponent?: Filter; inheritCounter?: string; equippedStandPair?: true; upgrade?: { id: string; counter: string; min: number }; distinctTags?: boolean; distinctNames?: boolean; distinctGroups?: true };
}

/** Một nguyên liệu Dung hợp: `id` là lá cụ thể, `filter` là "1 quái Cà Khịa"/"1 quái bất kỳ". count mặc định 1. */
export interface MaterialSpec { id?: string; filter?: Filter; count?: number }

export type EffectType = 'activate' | 'ignition' | 'trigger' | 'quick' | 'continuous' | 'flip';

export interface EffectDef {
  type: EffectType;
  speed?: 1 | 2 | 3;
  when?: EventPattern;
  timing?: 'when' | 'if';
  optional?: boolean;
  condition?: Condition;
  cost?: ActionDef[];
  target?: TargetSpec;
  actions?: ActionDef[];
  modes?: { label: string; actions: ActionDef[]; condition?: Condition }[];
  modeChooser?: 'opponent';
  modeAfterTarget?: true;
  /** true: theo tên lá. card: tính riêng từng lá trên sân. */
  oncePerTurn?: boolean | 'card';
  /** Các hiệu ứng có cùng nhóm dùng chung giới hạn oncePerTurn. */
  useGroup?: string;
  playerUseGroup?: true;
  faceDownOnly?: true;
  unavailableNormally?: true;
  /** Một hiệu ứng duy trì có hiệu lực ở thế úp (ngoại lệ được ghi trên lá). */
  whileFaceDown?: true;
  whileOffline?: true;
  standProcedure?: 'equip' | 'unequip';
  banishBattleVictim?: true;
  chooseAttackTargetByOpponent?: true;
  afterOwnAtkGain?: true;
  staticSourceFilter?: Filter;
  /** Số đòn tấn công thêm theo tình trạng sân hiện tại. */
  additionalAttacks?: Amount;
  attackRule?: AttackRule;
  attackProtectionFrom?: Filter;
  /** Cho cả hai người dùng thêm một lượt Triệu hồi thường với quái khớp bộ lọc. */
  extraNormalSummon?: Filter;
  /** Thay đổi Level liên tục của lá khớp target.filter. */
  levelModifier?: number;
  /** Dấu được coi là đang có khi quái khớp bộ lọc chưa mang Dấu thật. */
  suppliesElementMark?: Element;
  oncePerDuel?: true;
  /** Giới hạn Triệu hồi Đặc biệt trên cả lượt có dùng hiệu ứng này. */
  summonLimit?: SummonLimit;
  activationCounterAmount?: string;
  damageRule?: DamageRule;
  protectHandFromDiscard?: true;
  protectGraveFromBanish?: true;
  blockOpponentFieldSpells?: true;
  destructionReplacement?: DestructionReplacement;
  destructionSubstitute?: DestructionSubstitute;
  damageStepTrigger?: DamageStepTrigger;
  afterChain?: ResolvedChainCondition;
  activationRule?: ActivationRule;
  afterCoinHeads?: true;
  afterOwnAtkZero?: true;
  revealsOpponentSetMonsters?: true;
  stopNewlyFlippedOpponentAtkGains?: true;
  afterOpponentLpLoss?: { causedBy: 'self' | 'opponent'; includeCosts?: true; maxPerTurn: number };
  rememberActivationKind?: true;
  predictOpponentKind?: true;
  cannotBeNegatedWhen?: Condition;
  blockDeclaredActivationKind?: true;
  setAgainAtLastResponse?: true;
  bindTargetOnResolution?: true;
  contactBorrowBound?: string;
  declareTargetName?: true;
  ignoresNamedEffects?: string;
  afterResolvedDamageByOpponent?: true;
  forbidEquippedTargets?: Filter;
  reflectScoredAttacks?: string;
  handResponseOnActivation?: { kind: 'trap' | 'spell'; tag: string };
  negateBoundTarget?: true;
  protectedFromOpponentActions?: ActionType[];
  immuneToSources?: Filter;
  protectedFromTrapDestruction?: true;
  blockOpponentManualPosition?: true;
  pendulumFromGrave?: Filter;
  stopOpponentMonsterEffectsThisTurn?: true;
  stopOpponentHandMonsterEffects?: true;
  mayPreventBattleDamage?: true;
  lockMaterialsOfRecentSummons?: MaterialRestriction;
  lockGraveUntilNextOpponentEnd?: true;
  static?: StaticDef[];
  modifiers?: StatModifier[];
  checkAlways?: boolean;
  /** Vùng lá phải đang ở để kích hoạt hiệu ứng (ví dụ 'hand' cho hand trap). Bỏ trống: quái dùng trên sân như cũ. */
  from?: Zone | Zone[];
}

// summoning: cửa sổ "đang triệu hồi" trước khi triệu hồi thành công; chỉ Tốc độ 3 được phản ứng,
// vô hiệu ở đây thì quái không lên sân và hiệu ứng "khi được triệu hồi" của nó không xảy ra.
export type GameEventType =
  | 'elementReacted'
  | 'deckScrolled' | 'scrolledTo'
  | 'targetedByEffect' | 'repeatSummonEffects'
  | 'controlChanged'
  | 'summoning' | 'summoned' | 'normalSummoned' | 'specialSummoned' | 'flipped' | 'destroyed' | 'destroyedByBattle'
  | 'sentToGrave' | 'activated' | 'activateSpell' | 'activateTrap' | 'activateMonsterEffect'
  | 'attackDeclared' | 'attackTargeted' | 'attackNegated' | 'battleDamage' | 'effectDamage' | 'lpGained'
  | 'addedToHand' | 'drew' | 'standby' | 'endPhase' | 'leftField' | 'fusionSummoned' | 'ritualSummoned' | 'banished'
  /** usedAsMaterial: card = nguyên liệu, materialFor = kiểu triệu hồi. detached: card = nguyên liệu vừa tháo khỏi quái Xyz. */
  | 'synchroSummoned' | 'xyzSummoned' | 'usedAsMaterial' | 'detached' | 'linkSummoned' | 'pendulumSummoned'
  | 'contactFusionSummoned' | 'usedAsContactMaterial' | 'returnedFromBanish' | 'positionChanged' | 'counterPlaced'
  | 'returnedToDeck' | 'movedToExtraFaceUp' | 'counterSpent' | 'tributeSummoned' | 'usedAsTribute' | 'revived'
  | 'trapResolved' | 'effectNegated';

export type MaterialFor = 'fusion' | 'ritual' | 'synchro' | 'xyz' | 'link';
export type MaterialUse = MaterialFor | 'tribute';
export interface MaterialRestriction { use: MaterialUse[]; throughNextTurn?: true }
export type SpecialSummonMethod = MaterialFor | 'pendulum' | 'effect' | 'procedure';

export interface SummonLimit {
  from?: Zone;
  method?: SpecialSummonMethod;
  except?: { monsterType?: MonsterType; tag?: string };
}

export interface EventPattern {
  event: GameEventType;
  by?: 'self' | 'opponent' | 'any';
  card?: 'self' | Filter;
  nameInGrave?: 'self' | 'opponent';
  linkUpgrade?: true;
  deckAdditionNumber?: number;
  outsideDraw?: true;
  countDrawAsAddition?: true;
  leftFaceDown?: true;
  cardOwner?: 'self' | 'opponent';
  causedByOpponent?: true;
  source?: Filter;
  reactions?: ElementReaction[];
  activation?: 'card' | 'effect';
  flipMethod?: 'summon' | 'battle' | 'effect';
  /** Kiểm tra các hành động đã khai báo trong mắt xích đang được đáp. */
  linkAction?: { types: readonly ActionType[]; from?: 'cost' | 'effect'; counter?: string; damageToResponder?: true; statChangeOnly?: true; affectsResponder?: true; opponentLock?: true; destruction?: { min: number; filter?: Filter } };
  /** Gộp các sự kiện khớp và đưa số sự kiện vào eventAmount. */
  countMatches?: true;
  /** Gộp tổng amount của các sự kiện khớp vào eventAmount. */
  sumAmounts?: true;
  counterAmountBefore?: string;
  respondingToSelf?: true;
  /** Chỉ sự kiện phát sinh khi trả chi phí. */
  asCost?: true;
  asEffect?: true;
  formerController?: 'self' | 'opponent';
  /** attackDeclared, battleDamage: chỉ đòn đánh trực tiếp hoặc sát thương do đòn đó. */
  direct?: true;
  /** destroyedByBattle: lọc quái đứng phía bên kia của đòn đánh. */
  battleOpponent?: Filter;
  winnerBelowLoser?: 'level' | 'originalAtk';
  cry?: true;
  counterReachedZero?: true;
  firstDamageActivation?: true;
  activationOrdinal?: number;
  repeatedActivationName?: true;
  destructionReplacement?: true;
  /** counterPlaced, counterSpent: chỉ counter loại này. */
  counter?: string;
  tokenDestroyed?: true;
  /** Chỉ cho usedAsMaterial: chỉ khớp khi làm nguyên liệu cho kiểu này. */
  materialFor?: MaterialFor;
  host?: Filter;
  cardCount?: { min: number; max?: number };
  amount?: { min: number; max?: number };
  minCountersBefore?: { name: string; min: number };
  from?: Zone | Zone[];
  boundTargetLeft?: true;
  /** 'activated': hiệu ứng được phản ứng đang chọn ít nhất một mục tiêu khớp. */
  targets?: Filter;
  targetCount?: { min: number; max: number };
  totalTargets?: number;
}

export interface Filter {
  side?: 'self' | 'opponent' | 'any';
  zone?: Zone | Zone[];
  kind?: CardKind;
  subtype?: SpellSub | TrapSub;
  tag?: string;
  notTag?: string;
  id?: string;
  notId?: string;
  anyOf?: Filter[];
  tuner?: boolean;
  token?: boolean;
  tokenName?: string;
  limitAtLeast?: number;
  /** Lá được trang bị bởi lá mang hiệu ứng. */
  equippedBySource?: boolean;
  equippedToSource?: true;
  carryingStand?: boolean;
  pointedToBy?: Filter;
  destroyedThisTurn?: true;
  boundBySource?: true;
  materialUsedBySource?: true;
  nameMissingOnField?: true;
  attachedTo?: Filter;
  attribute?: string;
  elementMark?: Element | boolean;
  race?: string;
  levelMin?: number;
  levelMax?: number;
  rank?: number;
  overlayAtLeast?: number;
  atkMin?: number;
  atkMax?: number;
  atkAboveSource?: true;
  atkBelowSource?: true;
  atkBelowAny?: Filter;
  atkAtMostAny?: Filter;
  atkAtMostSource?: true;
  defBelowAttackerAtk?: true;
  carrying?: Filter;
  highestAtkIn?: Filter;
  atkAtMostHalfOriginal?: true;
  controlledByEffect?: string;
  faceUp?: boolean;
  live?: boolean;
  position?: 'atk' | 'def';
  owner?: 'self' | 'opponent';
  attackRole?: 'attacker' | 'defender';
  attacksThisTurnExactly?: number;
  activatedEffectThisTurn?: true;
  transferableSpell?: true;
  copyableNormalSpell?: true;
  hasCountersOrDuration?: true;
  hasDuration?: true;
  hasAnyCounter?: true;
  counterNotPlacedThisTurn?: string;
  equippedWithSpell?: boolean;
  battlePartner?: Filter;
  battlePartnerAtkAbove?: true;
  advantageAgainstBattlePartner?: true;
  exceptAttackTarget?: true;
  attackedPreviousTurn?: true;
  destroyedByBattleThisTurn?: true;
  /** Chỉ chính lá mang hiệu ứng (vd. "lá này +2000 ATK"); ngược với notSelf. */
  self?: boolean;
  notSelf?: boolean;
  pendulum?: boolean;
  linkRatingMin?: number;
  pointedToBySource?: boolean;
  columnsFromSource?: number;
  /** 'effect' khớp quái có hiệu ứng hoặc có quy tắc Tuner riêng; các giá trị khác so khớp đúng monsterType. */
  monsterType?: MonsterType;
  notMonsterType?: MonsterType;
  /** Được Triệu hồi Pendulum trong lượt này. */
  pendulumSummonedThisTurn?: boolean;
  pendulumSummoned?: boolean;
  summonedThisTurn?: true;
  specialSummonedThisTurn?: true;
  specialSummoned?: true;
  ritualSummonedThisTurn?: boolean;
  /** Số counter tên này trên riêng lá đang được xét. */
  counters?: { name: string; min: number; max?: number };
}

export interface TargetSpec {
  /** summonedWithMaterial: quái được triệu hồi bằng lá này làm nguyên liệu (trigger usedAsMaterial). */
  select: 'self' | 'eventCard' | 'chainLink' | 'chainLinkTargets' | 'chosen' | 'all' | 'random' | 'summonedWithMaterial' | 'attacker' | 'battleOpponent';
  filter?: Filter;
  count?: number;
  min?: number;
  /** Chỉ được chọn lá trong nhóm của sự kiện đã kích hoạt hiệu ứng. */
  fromEventCards?: true;
  /** Chọn đủ số còn lại khi resolve, tối đa count. */
  asManyAsPossible?: true;
  distinctNames?: true;
  sameLevel?: true;
  differentControllers?: true;
}

export type Amount =
  | number
  | {
      /** overlayCount: số nguyên liệu dưới lá mang hiệu ứng. */
      chosenAtk?: 'lowest' | 'highest';
      battleAtkGap?: true;
      per: 'cardsInHand' | 'monstersOnMyField' | 'cardsInMyGY' | 'counters' | 'countersOnMyField' | 'playerCounters' | 'targetAtk' | 'printedTargetAtk' | 'attackerAtk' | 'overlayCount' | 'targetOverlayCount' | 'matchingCards' | 'eventCards' | 'summonMaterials' | 'previousCounterSpend' | 'eventAmount' | 'previousEventCards';
      side?: 'self' | 'opponent';
      value: number;
      half?: boolean;
      counter?: string;
      groupSize?: number;
      max?: number;
      min?: number;
      filter?: Filter;
      distinctNames?: boolean;
      distinctGroups?: true;
      distinctTagsFrom?: string[];
      battleDeclarations?: true;
      previousEventTotal?: true;
      materialCounter?: string;
      materialStandbys?: true;
      anyPriorCounterSpend?: true;
      offset?: number;
      event?: GameEventType;
    };

export type ActionType =
  | 'damage' | 'heal' | 'payLP' | 'loseLP' | 'draw' | 'discard' | 'destroy' | 'banish' | 'sendToGrave' | 'bounce' | 'blockAttacks' | 'blockTraps' | 'scheduleRevival'
  | 'returnToDeck' | 'negate' | 'negateEffect' | 'negateAttack' | 'endBattlePhase' | 'changeStat'
  | 'setStat' | 'swapStats' | 'changePosition' | 'specialSummon' | 'summonToken' | 'search' | 'mill'
  | 'takeControl' | 'swapLP' | 'reflectDamage' | 'revealHand' | 'addCounter' | 'removeCounter' | 'coinFlip' | 'dieRoll'
  | 'winGame' | 'grantStatic' | 'fusionSummon' | 'ritualSummon' | 'xyzSummon' | 'setLive' | 'gank' | 'gainAttack' | 'equipMonster'
  /** Gắn target làm nguyên liệu / tháo count nguyên liệu khỏi lá mang hiệu ứng. */
  | 'attachMaterial' | 'detachMaterial' | 'placeSpellTrap' | 'banishTemporary' | 'returnBanishedNow'
  | 'sortTopCard' | 'putOnTop' | 'clearCounters' | 'flipUp' | 'placeFaceUpExtra'
  | 'reorderTop' | 'markElement' | 'setElement' | 'doubleNextBattleDamage'
  | 'scrollDeck' | 'lockScroll'
  | 'grantContactMaterial' | 'repeatSummonEffects' | 'redirectAttack' | 'addNameAlias'
  /** Đặt target (lá Pendulum) vào Vùng Pendulum trống; không phải kích hoạt. */
  | 'placeInPendulumZone';

export interface AttackRule {
  forbiddenTargets?: Filter;
  monsterAttacks?: number;
  oncePerMonster?: true;
  extraDirect?: true;
  maximum?: number;
  forbidDirect?: true;
}

export interface ResolvedChainCondition {
  minLinks?: number;
  lastBy?: 'self' | 'opponent';
  lastTag?: string;
  noOwnLinks?: true;
  countOpponentLinks?: true;
}

export type DamageTiming = 'start' | 'beforeCalc' | 'afterCalc' | 'end';
export interface DamageStepTrigger {
  at: DamageTiming;
  checkAtStart?: true;
  sourceRole?: 'attacker' | 'defender';
  sourceMustFight?: true;
  attacker?: Filter;
  defender?: Filter;
}
export interface DestructionSubstitute { target: Filter; token: Filter }

export interface DestructionReplacement {
  mode: 'prevent' | 'hand' | 'deck' | 'banished' | 'pendulum';
  cause?: 'effect' | 'battle';
  oncePerTurn?: true;
  battleOpponent?: Filter;
  fromHand?: true;
  destroySourceInstead?: true;
  actions?: ActionDef[];
}

export interface DamageRule {
  kind?: 'battle' | 'effect';
  mode: 'prevent' | 'redirect' | 'split' | 'healHalf' | 'increase' | 'half';
  /** Mặc định sửa sát thương nhận. Quy tắc cộng sát thương áp cho người gây. */
  outgoing?: true;
  opponentOnly?: true;
  bothPlayersOnly?: true;
  totalCap?: number;
  value?: number;
  count?: number;
  splitCap?: number;
  preventIfDefenderFavored?: true;
}

export type PhaseDelay = 'end' | 'nextEnd' | 'nextOwnStandby' | 'opponentEnd' | 'standby';

export interface ActivationRule {
  operation: 'negate' | 'coinNegate' | 'loseLP' | 'payOrNegate';
  opponentOnly?: true;
  opponentsTurn?: true;
  kind?: CardKind;
  declaredKind?: true;
  ordinal?: number;
  countBy?: 'kind' | 'damage';
  twiceWith?: string;
  cardActivationsOnly?: true;
  targetedSelf?: true;
  negateOnHeads?: true;
  activatorFilter?: Filter;
  targetFilter?: Filter;
  amount?: number;
}

export interface TopInspection {
  take?: Filter;
  rest: 'shuffle' | 'bottom';
  public?: true;
}

export type ActionDef = {
  type: ActionType;
  /** Phá quái khi vô hiệu lần triệu hồi đang chờ. */
  destroyNegatedSummon?: true;
  suppressChainDraw?: true;
  deferMonsterLink?: true;
  healFromChainDamage?: true;
  lockActivationKinds?: CardKind[];
  lockUntilBattleEnds?: true;
  skipNextOwnBattle?: true;
  sameNameAsEvent?: true;
  differentKindFromPreviousEvent?: GameEventType;
  equipStand?: 'targetHost' | 'targetStand' | 'previousSummon';
  afterEquipping?: ActionDef;
  mustAttack?: true;
  summonFromEquippedStand?: true;
  bounceWithEquippedStand?: true;
  banishFaceDown?: true;
  ignoreWaterForTurn?: true;
  summonAtEventLinkArrow?: true;
  summonToOpponent?: true;
  allowHandContact?: true;
  borrowForSynchro?: Filter;
  temporaryTrapSpell?: true;
  chooseDieWhen?: Condition;
  cry?: true;
  floorAtk?: true;
  extraBattleTag?: string;
  damageStepDuel?: true;
  directHitCounter?: string;
  extraAttackAgainstTarget?: true;
  destroyEquipment?: true;
  chooseUnitPerTarget?: true;
  drawIfRestricting?: true;
  respondedLink?: 'draw' | 'bottom' | 'return' | 'mirror' | 'echo' | 'interceptSearch' | 'redirectTarget';
  returnLinkedSource?: true;
  copyNormalSpell?: true;
  forceExpiration?: true;
  addCountersOfExistingType?: true;
  lockAttacksToTarget?: true;
  tributeSummon?: Filter;
  grantTributeSummon?: Filter;
  lockMonsterBelowAtk?: true;
  returnBorrowedControl?: true;
  takeToHand?: true;
  protectSurvivingPair?: true;
  exchangeLpThisTurn?: true;
  distributeCounters?: true;
  counterPlacedCap?: number;
  recalculateCounter?: { cap?: number; complement?: number; minimum?: number; maximum?: number };
  levelAsCounterCount?: true;
  rewardNextFlip?: number;
  payOrDestroySelf?: true;
  toDeckBottom?: true;
  transferSpell?: true;
  chooseAtkUpToDouble?: true;
  lockName?: true;
  banishHandUntilEnd?: true;
  skipNextDraw?: true;
  balanceHandSizes?: true;
  halfRandomPerSide?: true;
  sameLevelAsOpponentHand?: true;
  restorePrintedStats?: true;
  stopAtkReduction?: true;
  drawOnDestruction?: true;
  secretPair?: true;
  lockManualPosition?: true;
  oneTributeOnSearch?: true;
  capAtkToHighestOther?: Filter;
  chooseAttacksAgainstOwner?: true;
  forbidChosenPairAttacks?: true;
  requiresHigherOpponentChosen?: true;
  lowerLevelThanPriorCard?: true;
  usePriorMovedCard?: GameEventType;
  choosePriorCardOptionally?: true;
  useOnlyPrintedStats?: true;
  swapOriginalStats?: true;
  identity?: { copy?: ('name' | 'level' | 'stats' | 'effects')[]; to?: 'self' | 'activationTarget';
    swap?: true; nameless?: true; fromOther?: true; attribute?: string; race?: string; whileSourceRemains?: true };
  guessPreviousAttribute?: true;
  levelAtMostEvent?: true;
  conditionCostEvent?: { event: GameEventType; filter: Filter };
  tokenCopiesHalf?: true;
  onNextMonster?: Filter;
  skipOwnBattleTurn?: true;
  eventGroupOnly?: true;
  damageRule?: DamageRule;
  redirectDamageLink?: true;
  freezeEffectLp?: true;
  preventBattleDamageFromTarget?: true;
  /** Hẹn một vế không cần hỏi thêm, giữ lần di chuyển của các lá được chọn. */
  delay?: PhaseDelay;
  delayOccurrence?: number;
  whileSourceRemains?: true;
  dueCondition?: Condition;
  /** Hẹn một action cho chính lá đã vào mộ hoặc Extra Deck ngửa. */
  afterSendStandby?: ActionDef;
  forbidSpecialSummons?: true;
  snapshotAmount?: true;
  amountWhen?: { condition: Condition; amount: Amount };
  sameLevelAsChosen?: true;
  reveal?: { audience: 'self' | 'both'; filter?: Filter; onMatch?: ActionDef; lock?: 'setting' | 'activation' };
  inspectTop?: TopInspection;
  compareTopLevels?: true;
  afterTopMatch?: ActionDef;
  afterTopMiss?: ActionDef;
  shuffleOnTopMiss?: true;
  millAndReturnOnMatch?: true;
  amount?: Amount;
  to?: Zone;
  target?: TargetSpec;
  /** Hỏi lựa chọn của action này khi resolve. Dùng với target.select = 'chosen'. */
  chooseOnResolve?: true;
  chooser?: 'self' | 'opponent';
  stat?: 'atk' | 'def';
  /** changeStat/setStat changes Level when this option is true. */
  changeLevel?: true;
  combatAtkMultiplier?: number;
  /** changeStat/setStat: thay đổi chỉ số gốc, áp trước các mức setStat hiện tại. */
  base?: true;
  duration?: 'turn' | 'battle' | 'attack' | 'nextTurn' | 'nextOpponentTurn' | 'nextOwnTurn' | 'permanent';
  side?: 'self' | 'opponent' | 'both';
  /** changePosition: đặt quái về thế thủ úp. */
  faceDown?: true;
  /** Triệu hồi Đặc biệt một quái hợp lệ vào thế thủ úp. */
  summonSet?: true;
  /** Đổi hướng đòn sang quái vừa được chính hiệu ứng này gọi. */
  redirectToSummoned?: true;
  activateSetThisTurn?: true;
  token?: { name: string; level: number | 'roll'; atk: number; def: number; tuner?: boolean; tags?: string[];
    id?: string; attribute?: string; race?: string; effects?: EffectDef[]; limitOnField?: number; cannotBeLinkMaterial?: true;
    tributeSummonFor?: Filter; cannotBeTributed?: true; cannotBeMaterial?: MaterialFor[]; expires?: PhaseDelay;
    requiresFullCount?: true; initialStatics?: StaticDef[]; cannotBeLinkMaterialFor?: Filter;
    noDirectAttackByDefault?: true; leavesFieldDamage?: number; xyzMaterialOnlyFor?: Filter };
  topFilter?: Filter;
  topMatch?: TopCardResult;
  /** Khớp tên nguyên liệu của Xyz để gắn lá đỉnh vào Xyz đó thay cho topMatch. */
  topDuplicateHost?: Filter;
  scrollTag?: string;
  scrollAlternative?: 'hand' | 'summon';
  alias?: string;
  /** clearCounters trên Trang bị gắn vào các quái đã chọn. */
  equipsOfTargets?: Filter;
  element?: Element;
  keepElementMark?: true;
  forceElementReaction?: ElementReaction;
  /** putOnTop: công khai lá đã chọn, xáo bộ, rồi đặt lá đó lên đỉnh. */
  revealAndShuffle?: true;
  topMiss?: TopCardResult;
  /** setLive: bật/tắt live. Khi tắt, có thể cấm bật thêm quái trong lượt này. */
  live?: boolean;
  lockLiveAfter?: true;
  /** negateEffect: trong hạn này quái cũng được coi là quái Thường. */
  asNormal?: true;
  /** changeStat: thiết lập trần cộng dồn của nguồn cho cùng chỉ số và thời hạn. */
  statGainCap?: number;
  /** addCounter: giới hạn tổng counter này trên sân người điều khiển lá nhận. */
  fieldCounterCap?: number;
  allCounters?: true;
  counterChoices?: number[];
  blockTrapsWhileAttacking?: true;
  attackRule?: AttackRule;
  attackRuleAura?: Filter;
  onlyAttacker?: true;
  chooseSummonZone?: true;
  summonDamageMultiplier?: number;
  allowFaceDownRedirect?: true;
  negatedBattleTargets?: true;
  swapAtkWithSource?: true;
  temporaryStaticAura?: true;
  privateTopPlacement?: true;
  pickByAtk?: 'lower' | 'higher';
  /** specialSummon: Hồi sinh từ mộ ở thế thủ, ATK gốc thành 0. */
  revive?: true;
  ignoreSummoningConditions?: true;
  /** specialSummon: áp lên quái vừa được gọi, trước khi xếp trigger. */
  summonBonus?: { atk?: number; negate?: true; negateThisTurn?: true; cannotAttack?: true };
  summonedStatics?: { values: StaticDef[]; condition?: Condition };
  /** addCounter/clearCounters: đếm trên người chơi. Có thể phát sinh mất LP định kỳ. */
  playerCounter?: { endLpPerCounter?: number };
  /** setStat: nhân chỉ số hiện tại và làm tròn xuống bội số đã chọn. */
  scaleStat?: { multiplier: number; roundDownTo: number; fromOriginal?: true };
  /** sendToGrave: gửi quái khỏi sân như vật tế. */
  tribute?: true;
  position?: 'atk' | 'def';
  count?: number;
  returnAt?: 'endPhase' | 'nextStandbyOpponent';
  returnStandbySide?: 'self' | 'opponent';
  onReturn?: ActionDef;
  returnPriorBanished?: true;
  summonFromPendulumZone?: true;
  matchReturnedLevel?: true;
  /** Loại counter. Bỏ trống để dùng counter cũ của lá. max áp cho số counter trên từng lá nhận. */
  counter?: string;
  max?: number;
  /** C4 đặt thành công bằng vế này không thể được gỡ trong lượt. */
  lockDefuse?: true;
  damageCapFromSource?: number;
  lpLossCapFromSource?: number;
  /** destroy: gây sát thương theo ATK ngay trước khi phá, nhân với hệ số này. */
  damageOnDestroy?: number;
  xyz?: { mode: 'rankUp' | 'hand' | 'field'; filter: Filter; materialFilter?: Filter; higherRank?: true; cannotAttack?: true };
  /** attachMaterial: gắn vào Xyz đã chọn, Xyz của action trước hoặc Xyz chọn khi giải quyết. */
  attachment?: { topDeck?: true; host?: Filter; fromSummoned?: true; fromTargetOverlay?: true };
  /** detachMaterial: tháo toàn bộ nguyên liệu của Xyz được chọn. */
  detachAllFromTargets?: true;
  /** takeControl: lưu nguồn và tag mới; đối thủ có thể gửi một lá trên tay để quái thoát. */
  control?: { grantTag?: string; allowEscape?: true; returnAtEnd?: true; cannotAttack?: true; materialUses?: MaterialUse[]; loseOpponentLpFromAtk?: number };
  materialRestriction?: MaterialRestriction;
  /** grantStatic: static trao cho mục tiêu (khớp target.filter nếu có), theo duration. */
  static?: StaticDef;
  /** Giới hạn nguồn bị miễn nhiễm khi trao unaffectedByOpponent. */
  staticSourceFilter?: Filter;
  /** Chỉ chạy action này khi đúng; dùng với coinFlip/dieRoll qua condition.roll. */
  condition?: Condition;
  /** Vế sau chỉ thực hiện nếu action ngay trước đó tạo sự kiện này. */
  requiresPreviousEvent?: GameEventType;
  /** Chỉ giải quyết action nếu mục tiêu gốc vẫn hợp lệ và khớp bộ lọc này. */
  requiresTarget?: { select: 'chosen' | 'eventCard'; filter: Filter };
  /** Chỉ xử lý nếu vẫn còn đúng lá được chọn lúc kích hoạt. */
  requiresChosen?: true;
  /** Mục tiêu của action này bỏ qua các lá đã được chọn lúc kích hoạt. */
  excludeChosen?: true;
  /** fusionSummon. materialZones mặc định ['hand','mmz','emz']. */
  fusion?: { filter?: Filter; materialZones?: Zone[]; materialFilter?: Filter; requiredMaterial?: Filter; afterDamagePerMaterial?: number; contact?: true; sameLevelPair?: true;
    counterAsMaterial?: { name: string; count: number; filter: Filter } };
  /** ritualSummon. tributeZones mặc định ['hand','mmz','emz']; banishFromGy: được loại bỏ quái trong mộ thay vật tế. */
  ritual?: { fromGrave?: true; filter?: Filter; levelMode: 'atLeast' | 'exact'; tributeZones?: Zone[]; banishFromGy?: boolean;
    credits?: { name: string; filter?: Filter; side?: 'self' | 'opponent'; perLevel?: number; maxHalf?: true };
    creditOnly?: true };
};

export type TopCardResult = 'hand' | 'gy' | 'bottom' | 'keep' | 'millAndDraw' | 'keepAndDraw';

export interface Condition {
  lpLowerThanOpponent?: boolean;
  lpHigherThanOpponent?: true;
  lpAtLeastOpponent?: true;
  lpAtMost?: number;
  opponentLpAtMost?: number;
  opponentCanPayLp?: number;
  lpAtMostHalfOpponent?: boolean;
  lpDiffAtLeast?: number;
  control?: { filter: Filter; min: number; max?: number; distinctNames?: true };
  controlNone?: Filter;
  allOf?: Condition[];
  anyOf?: Condition[];
  countersSpent?: { name: string; min?: number; max?: number };
  turnsSinceSummon?: number;
  turnsSinceActivation?: number;
  ownTurnsSinceSet?: number;
  overlayAtLeast?: number;
  distinctOverlayNamesAtLeast?: number;
  gyCount?: { filter: Filter; min: number };
  handHasAll?: string[];
  oppActivationsThisTurnAtLeast?: number;
  oppActivationsThisTurnExactly?: number;
  opponentHasMoreMonsters?: true;
  normalSummonedThisTurn?: true;
  previousTurnLostLp?: boolean;
  lpLostThisTurn?: { side: 'self' | 'opponent'; min: number };
  previousDamageTakenAtLeast?: number;
  noAttackLastOwnTurn?: true;
  opponentDealtBattleDamageThisTurn?: boolean;
  battleDamageTaken?: { side: 'self' | 'opponent'; min: number };
  lethalDirectAttack?: true;
  attackNumber?: number;
  revivalDue?: true;
  freeMonsterZones?: number;
  freeSpellTrapZones?: number;
  deckCountAtLeast?: number;
  usedOwnEffectThisTurn?: number;
  initialTarget?: Filter;
  previousEventCard?: { event: GameEventType; filter: Filter };
  previousFusionGroups?: number;
  trapTagResolvedThisTurn?: string;
  activatedTagThisTurn?: string;
  activatedCardThisDuel?: { id: string; value?: boolean };
  activatedCardThisTurn?: string;
  lowerAtkThanOtherMonster?: true;
  ownAtkAboveDef?: true;
  battleKills?: { tag: string; min: number; max?: number };
  attackedAfterGank?: true;
  gankedThisTurn?: true;
  battleOpen?: true;
  noAttacksThisTurn?: true;
  opponentNoAttacksThisTurn?: true;
  opponentAttackNumber?: number;
  enteredBattlePhaseThisTurn?: boolean;
  sourceAttackedThisTurn?: boolean;
  inDamageCalculation?: true;
  inDamageStep?: true;
  chainLinksAtLeast?: number;
  lastChainLink?: true;
  respondedTarget?: Filter;
  takingBattleDamage?: true;
  summonsThisTurnAtLeast?: { side: 'opponent' | 'self'; kind: 'special'; n: number; monsters?: true };
  /** Đúng khi kết quả coinFlip (1 ngửa, 0 sấp) hoặc dieRoll (1–6) vừa rồi nằm trong danh sách. */
  roll?: number[];
  turnPlayer?: 'self' | 'opponent';
  phase?: 'draw' | 'standby' | 'main1' | 'battle' | 'main2' | 'end';
  minCounters?: { name: string; min: number; max?: number; filter?: Filter };
  eventCardCount?: { min: number; max?: number };
  /** Đúng khi một trong các nguyên liệu đã dùng để triệu hồi lá mang hiệu ứng khớp filter. */
  materialsInclude?: Filter;
  sourceEquipped?: true;
  fieldSinceBeforeTurn?: true;
  battleStart?: true;
}

export type StaticDef =
  | 'taunt' | 'cannotBeTargetedByOpponent' | 'cannotBeTargetedByOpponentTraps' | 'unaffectedByTraps' | 'unaffectedByOpponent'
  | 'cannotActivateEffects'
  | 'cannotChangeControl' | 'noBattleDamageAgainstSameName'
  | 'unaffectedByOtherMonsters' | 'cannotBeDestroyedByBattle' | 'cannotBeDestroyedByBattleOncePerTurn'
  | 'piercing' | 'noBattleDamageInDef' | 'oppCannotActivateFromGY' | 'cannotAttack' | 'cannotBeDestroyedByEffect'
  /** Thay được 1 nguyên liệu Dung hợp có `id` cụ thể; không thay nguyên liệu dạng `filter`. */
  | 'fusionSubstitute'
  /** extraPendulumSummon: thêm 1 lần Triệu hồi Pendulum mỗi lượt. rightScaleIs7: Thang của lá này tính là 7 khi ở Vùng Pendulum phải.
   *  lockOppZonesInArrowColumns: khoá MMZ đối thủ ở các cột mũi tên trái/phải của lá này chỉ tới. */
  | 'extraPendulumSummon' | 'rightScaleIs7' | 'lockOppZonesInArrowColumns' | 'cannotBeAttackTarget'
  | 'cannotBeDestroyedByOpponentEffect' | 'cannotBeTargeted' | 'cannotChangePosition' | 'cannotAttackDirectly'
  | 'canAttackTwice' | 'attackPreventsOpponentTraps' | 'cannotBeDestroyedBySpells'
  | 'canAttackDirectly' | 'unaffectedByContinuousSpells' | 'cannotBeTargetedByContinuous'
  | 'ignorePlayerCounterInterest' | 'limitOpponentAttacksToTwo'
  | 'cannotApplyElementMark' | 'alsoCrystallize' | 'cannotBeDestroyedOncePerTurn'
  | 'preventOwnLpCosts' | 'unaffectedByOpponentEquips' | 'freezeKeepsHydroMark'
  | 'attackPreventsOpponentResponses' | 'unaffectedByTokens' | 'cannotReturnToExtraByOpponent' | 'activateTrapFromHand';

export interface StatModifier {
  stat: 'atk' | 'def';
  amount: Amount;
  filter: Filter;
  condition?: Condition;
  amountFromLpGap?: { multiplier: number; max: number };
}
