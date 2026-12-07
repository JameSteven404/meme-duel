import type { SpecialSummonMethod, ActionDef, AttackRule, CardDef, DamageRule, DestructionSubstitute, Element, ElementReaction, Filter, GameEventType, MaterialFor, MaterialUse, StaticDef, SummonLimit, Zone } from '../cards/schema';

export type { Zone };
export type PlayerId = 0 | 1;
export type Phase = 'draw' | 'standby' | 'main1' | 'battle' | 'main2' | 'end';
export type BattleStep = 'start' | 'battle' | 'damage' | 'end';
export type DamageSubstep = 'start' | 'beforeCalc' | 'calc' | 'afterCalc' | 'end';

export interface StatMod { stat: 'atk' | 'def' | 'level'; value: number; mode: 'add' | 'set' | 'base' | 'baseSet'; untilTurn: number | null; source: number;
  untilBattle?: true; untilAttack?: true }

export interface CardInst {
  uid: number; defId: string; owner: PlayerId; controller: PlayerId; zone: Zone; faceUp: boolean;
  position: 'atk' | 'def'; setTurn: number | null; summonedTurn: number | null;
  specialSummonedTurn?: number; positionChangedTurn: number | null;
  counters: number; mods: StatMod[]; equippedTo: number | null; token: boolean; tokenDef?: CardDef;
  namedCounters?: Record<string, number>;
  gainedTags?: string[];
  controlledByEffect?: string;
  controlEffectPlayer?: PlayerId;
  destructionCounterTurn?: number;
  destructionShield?: true;
  destructionPreventedTurn?: number;
  elementMark?: Element;
  elementOverride?: { element: Element; untilTurn: number | null };
  geminiLive?: true;
  gankedTurn?: number;
  activateSetThisTurn?: true;
  settingLockedUntil?: number;
  activationLockedUntil?: number;
  bonusAttacks?: { turn: number; count: number };
  cappedDamage?: { turn: number; amount: number };
  blockBattleDamageUntil?: number;
  battleDamageMultiplier?: { value: number; untilTurn: number };
  contactMaterialTurn?: number;
  contactLoans?: number[];
  synchroLoan?: { player: PlayerId; turn: number; host: Filter };
  fieldStandbys?: number;
  battleFlippedTurn?: number;
  effectActivatedTurn?: number;
  counterPlacements?: Record<string, { turn: number; count: number }>;
  nextFlipReward?: { source: number; player: PlayerId; effect: number };
  directHitCounter?: { turn: number; name: string; player: PlayerId };
  extraAttackAgainst?: { turn: number; uid: number; seq: number; used?: true };
  lastAttackTurn?: number;
  monsterEntrySeq?: number;
  attackedTargets?: ({ uid: number; entry: number } | null)[];
  attackRules?: { rule: AttackRule; untilTurn: number | null }[];
  destroyedByBattleTurn?: number;
  nameAlias?: { id: string; untilTurn: number | null };
  c4LockedTurn?: number;
  activatedTurn?: number;
  revivalTurn?: number;
  normalUntilTurn?: number;
  temporaryBanish?: { turn: number; phase: 'end' | 'standby'; controller: PlayerId; position: 'atk' | 'def'; faceUp: boolean;
    spellTrap?: { zone: 'stz' | 'field'; slot: number; setTurn?: number | null; host?: { uid: number; seq: number } };
    reward?: { controller: PlayerId; source: number; action: ActionDef } };
  negatedUntilTurn: number | null; attacksThisTurn: number; battleIndestructibleUsedTurn: number | null;
  /** Tăng mỗi lần lá đổi vùng: lá rời vùng rồi quay lại là "lá mới", mục tiêu chọn trước đó mất hiệu lực. */
  moveSeq: number;
  /** takeControl tạm thời: trả quyền điều khiển cho `to` khi sang lượt sau `turn`. */
  controlUntil: { turn: number; to: PlayerId; endPhase?: true; cannotAttack?: true; materialUses?: MaterialUse[] } | null;
  materialLocks?: Partial<Record<MaterialUse, number>>;
  boundTarget?: { uid: number; seq: number };
  sealedName?: string;
  controlEffectSource?: number;
  boundNegators?: number[];
  declaredActivationKind?: import('../cards/schema').CardKind;
  standProcedureTurn?: number;
  standReplacementTurn?: number;
  ignoresWaterTurn?: number;
  printedStatsUntil?: number;
  singleTributeTurn?: number;
  attackChooser?: { player: PlayerId; untilTurn: number };
  blockedAttackPairs?: { uid: number; seq: number; untilTurn: number }[];
  atkCaps?: { filter: import('../cards/schema').Filter; untilTurn: number }[];
  atkReductionLockedUntil?: number;
  identityChanges?: import('./identity').IdentityChange[];
  mustAttackTurn?: number;
  destroyedTurn?: number;
  /** Static được hiệu ứng trao tạm (grantStatic); mất khi rời sân. untilTurn null = vĩnh viễn. */
  grants?: { k: StaticDef; untilTurn: number | null; sourceFilter?: Filter }[];
  /** Luật Nomi: Fusion/Ritual/Synchro/Xyz đã từng được triệu hồi đúng cách. Giữ khi vào mộ/bị loại bỏ; reset khi về Extra Deck, tay hoặc bộ bài. */
  properlySummoned: boolean;
  /** Nguyên liệu Xyz nằm dưới lá này (các lá ở zone 'overlay'), theo thứ tự gắn. */
  overlay: number[];
  /** Lượt được Triệu hồi Pendulum gần nhất; reset khi rời sân. */
  pendulumSummonedTurn: number | null;
  ritualSummonedTurn?: number;
  /** uid nguyên liệu của lần triệu hồi Link/Synchro/Xyz/Fusion gần nhất; reset khi rời sân. */
  summonMaterials: number[];
  summonMaterialCounters?: Record<string, number>;
  summonMaterialStandbys?: number;
}

export interface PlayerState {
  lp: number; deck: number[]; hand: number[]; mmz: (number | null)[]; stz: (number | null)[]; field: number | null;
  gy: number[]; banished: number[]; extra: number[]; normalSummonUsed: boolean; activationsThisTurn: number;
  activationsByKind?: Partial<Record<import('../cards/schema').CardKind, number>>;
  damageActivationsThisTurn?: number;
  activatedTagsThisTurn?: string[];
  activatedCardsThisDuel?: string[];
  activatedCardsThisTurn?: string[];
  nameActivationLocks?: { name: string; untilTurn: number }[];
  deckAdditionsThisTurn?: number;
  outsideDrawAdditionsThisTurn?: number;
  skipNextDraw?: true;
  gravePendulumTurn?: number;
  contactHandTurn?: number;
  extraBattle?: { turn: number; tag: string };
  attackTargetLock?: { target: number; seq: number; source: number; sourceSeq: number; turn: number; won?: true };
  manualPositionLockedTurn?: number;
  drawOnDestruction?: { turn: number; remaining: number; source: number };
  activationGuess?: { kind: import('../cards/schema').CardKind; untilTurn: number };
  battleActivationLocks?: import('../cards/schema').CardKind[];
  skippedBattleTurns?: number[];
  blockedActivationKinds?: import('../cards/schema').CardKind[];
  standFromHandTurn?: number;
  normalSummonedThisTurn?: true;
  extraNormalSummonUsed?: true;
  extraTributeSummon?: { turn: number; filter: Filter; used?: true };
  lowerAtkActivationLock?: { turn: number; source: number; seq: number; atk: number };
  activationNameCounts?: Record<string, number>;
  skipBattleTurn?: number;
  nextMonsterCounter?: { filter: import('../cards/schema').Filter; counter: string; count: number; source: number };
  effectDrawsThisTurn?: number;
  graveLockedUntil?: number;
  monsterEffectsLockedTurn?: number;
  lpLostThisTurn?: number;
  damageTakenThisTurn?: number;
  previousDamageTaken?: number;
  lastOwnTurnAttackCount?: number;
  destructionSubstitute?: { rule: DestructionSubstitute; turn: number; source: number };
  specialSummonsThisTurn: number; usedOnce: string[];
  summonLimits?: SummonLimit[];
  specialSummonFacts?: import('./summonLimits').SpecialSummonFact[];
  countersSpent?: Record<string, number>;
  usedOncePerDuel?: string[];
  geminiLockedTurn?: number;
  lastLpLossTurn?: number;
  lastBattleDamageDealtTurn?: number;
  battleDamageTakenThisTurn?: number;
  effectLpFrozenUntil?: number;
  damageRules?: { rule: DamageRule; untilTurn: number; used: number; transferred: number; damageApplied?: number }[];
  continuousDamageUses?: Record<string, number>;
  attacksLockedTurn?: number;
  trapsLockedTurn?: number;
  attackerTrapLockTurn?: number;
  onlyAttacker?: { uid: number; seq: number; turn: number };
  attackAuras?: { rule: AttackRule; filter: Filter; untilTurn: number }[];
  staticAuras?: { rule: StaticDef; filter: Filter; untilTurn: number }[];
  resolvedTrapTags?: string[];
  battleDeclarations?: number;
  battleKills?: Record<string, number>;
  doubleBattleDamageTurn?: number;
  scrollLockedTurn?: number;
  c4DefusedTurn?: number;
  burningEnds?: number[];
  playerCounters?: Record<string, { count: number; endLpPerCounter?: number }>;
  /** Số lần Triệu hồi Pendulum lượt này; reset 0 đầu mỗi lượt. */
  pendulumSummonsThisTurn: number;
}

/** Hình dạng tối thiểu; Task 8 có thể thêm trường. player = bên liên quan tới lá lúc xảy ra event. */
export interface GameEvent { type: GameEventType; player: PlayerId; card?: number; amount?: number; from?: Zone;
  source?: number;
  causedBy?: PlayerId;
  linkUpgrade?: true;
  deckAdditionNumber?: number;
  outsideDrawAdditionNumber?: number;
  formerController?: PlayerId;
  previousMoveSeq?: number;
  /** moveSeq của lá tại sự kiện sentToGrave. */
  cardSeq?: number;
  leftFaceDown?: true;
  cardOwner?: PlayerId;
  reaction?: ElementReaction;
  battleOpponent?: number;
  battleComparison?: { level?: boolean; originalAtk: boolean };
  tokenDestroyed?: true;
  counter?: string;
  cry?: true;
  destructionReplacement?: true;
  counterReachedZero?: true;
  countersBefore?: Record<string, number>;
  /** Các lá của cùng một lần triệu hồi, cho các hiệu ứng đếm cả nhóm. */
  cards?: number[];
  activation?: 'card' | 'effect';
  flipMethod?: 'summon' | 'battle' | 'effect';
  reason?: 'material' | 'cost' | 'effect' | 'battle';
  /** usedAsMaterial: kiểu triệu hồi lá này làm nguyên liệu; host = quái được triệu hồi (detached: quái Xyz bị tháo). */
  materialFor?: MaterialFor; host?: number;
  /** Phép/Bẫy vào mộ sau khi cả chain resolve: không tính là event cuối nên không làm trigger "khi" lỡ thời điểm. */
  cleanup?: true;
  /** Event đầu của một bước (một lần runAction, hoặc việc kích hoạt): các event tới mốc kế tiếp xảy ra cùng lúc. */
  stepStart?: true }

// Định nghĩa đầy đủ ở Task 7 / Task 8; khai báo sẵn ở đây.
export interface ChainLink { uid: number; effectIndex: number; controller: PlayerId; speed: 1 | 2 | 3; targets: number[];
  /** moveSeq của từng target lúc chọn (seqsOf); EffectCtx.targetSeqs lấy từ đây. */
  targetSeqs: number[];
  declaredTargetName?: string;
  resolutionFollowers?: { source: number; player: PlayerId; kind: 'draw' | 'bottom' | 'return' }[];
  mirrorLossesFor?: PlayerId;
  echoTarget?: { uid: number; seq: number };
  searchTaker?: PlayerId;
  handResponseUsed?: true;
  effectDamage?: [number, number];
  /** Đã trả lời prompt 'target': continueActivation không hỏi lại. */
  targetsChosen?: true;
  sourceSeq?: number;
  sentSourceAsCost?: true;
  equipSeq?: number;
  /** moveSeq khi kích hoạt lá Pendulum vào Vùng Pendulum. */
  placementSeq?: number;
  negated: boolean; suppressDraw?: true; redirectDamage?: { from: PlayerId; to: PlayerId };
  activationRecorded?: true;
  automaticResponses?: { source: number; seq: number; rule: import('../cards/schema').ActivationRule }[];
  automaticResponseIndex?: number;
  activationPayment?: boolean;
  activationGuessReward?: PlayerId;
  cannotBeNegated?: true;
  effectSnapshot?: import('../cards/schema').EffectDef;
  healDamageFor?: PlayerId;
  deferredUntilEnd?: true;
  activatedFromField?: true;
  eventCard?: number; eventCards?: number[]; eventHost?: number; eventAmount?: number; mode?: number;
  /** Link do trigger xếp lên (SEGOC): xếp xong cả nhóm mới trao priority. */
  trigger?: boolean;
  /** Cost cần chọn lá chưa trả: continueActivation hỏi prompt 'cost' trước mode/mục tiêu. */
  costPending?: boolean;
  costEvents?: GameEvent[];
}
export type Prompt = {
  id: number; player: PlayerId;
  kind: 'priority' | 'target' | 'mode' | 'cost' | 'optionalTrigger' | 'triggerOrder' | 'discard' | 'attackTarget' | 'replay' | 'tributes'
    /** Dung hợp/Nghi lễ lúc resolve: chọn quái → chọn tổ hợp nguyên liệu (context.sets) → chọn ô (MMZ i = i, EMZ i = 5 + i). */
    | 'fusionMonster' | 'ritualMonster' | 'materials' | 'zone'
    /** Triệu hồi Pendulum: chọn từng quái một (rồi prompt 'zone'), chọn xong thì một cửa sổ triệu hồi chung. */
    | 'pendulumMonster';
  options: number[]; min: number; max: number; context?: unknown;
};
export interface PendingTrigger { uid: number; effectIndex: number; controller: PlayerId; optional: boolean; eventCard?: number; eventCards?: number[]; eventHost?: number; eventAmount?: number;
  /** moveSeq tại lần nguồn được gửi vào mộ, kiểm lại khi xếp trigger. */
  sourceSeq?: number;
  /** Đã trả lời "có" ở prompt optionalTrigger / đã được xếp thứ tự ở prompt triggerOrder. */
  accepted?: boolean; ordered?: boolean }

export interface GameState {
  seed: number; rng: number; db: Record<string, CardDef>; turn: number; turnPlayer: PlayerId; phase: Phase;
  battleStep: BattleStep | null; damageStep: DamageSubstep | null; players: [PlayerState, PlayerState];
  /** Hai Extra Monster Zone dùng chung; kế hoạch này chưa dùng. */
  emz: [number | null, number | null];
  cards: Record<number, CardInst>; nextUid: number; chain: ChainLink[]; priority: PlayerId | null; passes: number;
  pendingTriggers: PendingTrigger[]; prompt: Prompt | null;
  visitedBattlePhase?: true;
  privateReveals?: Partial<Record<PlayerId, { cards: Record<number, string>; message: string }>>;
  lpExchangeTurn?: number;
  survivorPairs?: { source: number; until: number; pair: { uid: number; seq: number }[] }[];
  secretPair?: { source: number; first?: number; second?: number };
  delayedActions?: DelayedAction[];
  delayedResolution?: { entry: DelayedAction; pick: ResolvePick; events: GameEvent[] };
  phaseResolution?: { phase: 'end' | 'standby'; entering: boolean; events: GameEvent[] };
  /** defenders: số quái bên bị tấn công lúc tuyên bố/replay (đổi thì replay). flipped: mục tiêu bị lật ở Damage Step. */
  attack: {
    attacker: number; target: number | null; replay?: boolean; defenders: number; flipped?: boolean;
    endPhase?: true;
    vaporized?: true;
    forcedDoubleDamage?: true;
    forcedTarget?: true;
    overloaded?: { uid: number; seq: number };
    temporaryStats?: number[];
    damageRules?: { player: PlayerId; rule: DamageRule }[];
    choosingInitialTarget?: true;
    redirectedToOwn?: true;
    effectBattle?: true;
    extraTargetAttack?: true;
    atkMultipliers?: { uid: number; seq: number; factor: number }[];
    temporaryGrants?: { uid: number; seq: number; key: StaticDef }[];
    destroyed?: { uid: number; seq: number }[];
    substitutions?: { processed: number[]; saved: number[]; events: GameEvent[] };
    deferredEndTriggers?: { trigger: PendingTrigger; seq: number }[];
  } | null;
  winner: PlayerId | 'draw' | null; drewFromEmpty: [boolean, boolean]; log: string[]; eventsThisStep: GameEvent[];
  /** Triệu hồi thường/lật đang chờ cửa sổ "summoning" (chỉ Tốc độ 3). events phát khi triệu hồi thành công; negated: bị vô hiệu. */
  /** before: event đã xảy ra trước cửa sổ (nguyên liệu vào mộ), phát khi cửa sổ đóng dù thành công hay bị vô hiệu.
   *  special: thủ tục gốc từ Extra Deck; thành công thì properlySummoned và tăng specialSummonsThisTurn.
   *  group: các quái khác được triệu hồi cùng lúc (Pendulum); vô hiệu thì phá cả nhóm. */
  pendingSummon: { uid: number; seq: number; events: GameEvent[]; negated?: boolean; destroyedBy?: number; before?: GameEvent[]; special?: true; gemini?: true;
    /** Đếm một Special Summon khi thành công nhưng không đánh dấu luật Nomi (Pendulum: cả nhóm là một lần). */
    countSpecial?: true;
    specialMethod?: SpecialSummonMethod;
    group?: { uid: number; seq: number }[] } | null;
  /** Triệu hồi Pendulum đang chọn quái: picks đã chọn (uid + ô), current: quái đang chờ chọn ô. */
  pendingPendulum?: { player: PlayerId; picks: { uid: number; zone: number }[]; current?: number };
  /** Triệu hồi Synchro/Xyz/Link bằng thủ tục gốc đang hỏi prompt 'materials'/'zone' (không có chain). events: event nguyên liệu chờ phát. */
  pendingExtra?: { uid: number; method: ExtraSummonMethod; player: PlayerId; materials?: number[]; zone?: number; events?: GameEvent[]; inheritedCounter?: { name: string; count: number } };
  /** Chain đang resolve dở vì một action hỏi người chơi (Dung hợp/Nghi lễ). action: vị trí action trong link trên cùng;
   *  pick: các lựa chọn đã trả lời; events: event đã phát trước khi dừng; cleanup: Phép/Bẫy chờ vào mộ cuối chain. */
  pendingSubstitute?: { victim: number; selected?: number | null; parallelStand?: true; replacementCard?: true };
  completedChain?: import('./chainRecord').ChainRecord;
  resolving?: { action: number; roll?: number; pick?: ResolvePick; events: GameEvent[]; previousActionEvents?: GameEvent[];
    chainRecord?: import('./chainRecord').ChainRecord;
    spellCopy?: import('./spellCopy').SpellCopyProgress;
    spentByAction?: GameEvent[];
    cleanup: { uid: number; seq: number; destroy?: true; negatedPlacement?: true }[] };
}

export type DelayedAction = { turn: number; phase: 'end' | 'standby'; sourceSeq?: number } & (
  { action: ActionDef; ctx: import('./effects/actions').EffectCtx } | { link: ChainLink }
);

export interface ResolvePick { distribution?: number[]; upkeepChoice?: number; counterKind?: number; expiration?: { entries: { action: ActionDef; ctx: import('./effects/actions').EffectCtx }[] }; chosenDie?: number; unitChoices?: Record<number, number>; materialStandbys?: number; attributeGuess?: number; randomTargets?: number[]; destructionProcessed?: number[]; detonationQueue?: number[]; topPlacement?: number; counterChoice?: number; topInspection?: { selected?: number | null; order?: number[] }; monster?: number; materials?: number[]; sent?: true; zone?: number; targets?: number[];
  numberChoice?: { value: number; place: number };
  attachmentHost?: number; discards?: Partial<Record<PlayerId, number[]>>;
  scroll?: { seen: number[]; chosen?: number | null; alternate?: boolean; order?: number[] } }

type ExtraSummonMethod = 'synchro' | 'xyz' | 'xyzAlt' | 'link' | 'contactFusion';

export type Action =
  | { type: 'normalSummon' | 'set'; uid: number; tributes: number[] }
  | { type: 'flipSummon' | 'changePosition'; uid: number }
  | { type: 'activate'; uid: number; effectIndex: number }
  | { type: 'setSpellTrap'; uid: number }
  | { type: 'attack'; attacker: number; target: number | null }
  | { type: 'nextPhase'; to?: 'end' }
  | { type: 'pass' }
  | { type: 'respond'; promptId: number; choice: number[] }
  /** Triệu hồi Synchro/Xyz/Link bằng thủ tục gốc từ Extra Deck (uid lá trong Extra Deck); hỏi tiếp prompt 'materials' rồi 'zone'. */
  | { type: 'extraSummon'; uid: number; method: ExtraSummonMethod }
  /** Kích hoạt lá Pendulum trên tay vào Vùng Pendulum (stz[0] hoặc stz[4]). */
  | { type: 'placePendulum'; uid: number; index: 0 | 4 }
  | { type: 'pendulumSummon' };

export interface DeckList { main: string[]; extra: string[] }
