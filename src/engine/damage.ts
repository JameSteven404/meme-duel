import type { DamageRule } from '../cards/schema';
import { currentAtk, liveContinuous } from './continuous';
import { pokemonHasAdvantage } from './pokemon';
import type { GameEvent, GameState, PlayerId } from './types';
import { setPlayerLp } from './zones';
import { collectLpLossTriggers } from './triggers';

type Kind = NonNullable<DamageRule['kind']>;
interface ActiveRule {
  rule: DamageRule;
  spend: () => void;
  limitSplit?: (amount: number) => number;
  recordSplit?: (amount: number) => void;
  limitDamage?: (amount: number) => number;
  recordDamage?: (amount: number) => void;
}

export const effectLpFrozen = (s: GameState, p: PlayerId): boolean =>
  (s.players[p].effectLpFrozenUntil ?? -1) >= s.turn;

export function gainEffectLp(s: GameState, p: PlayerId, amount: number, mirror = true): GameEvent[] {
  if (amount <= 0 || effectLpFrozen(s, p)) return [];
  setPlayerLp(s, p, s.players[p].lp + amount);
  if (mirror && s.lpExchangeTurn === s.turn && !effectLpFrozen(s, other(p))) {
    const foe = other(p), before = s.players[foe].lp;
    setPlayerLp(s, foe, Math.max(0, before - amount));
    collectLpLossTriggers(s, foe, p, before - s.players[foe].lp, false);
    s.log.push('Người chơi ' + (foe + 1) + ' mất ' + Math.min(before, amount) + ' LP theo Định Luật Bảo Toàn.');
  }
  s.log.push(`Người chơi ${p + 1} hồi ${amount} LP.`);
  return [{ type: 'lpGained', player: p, amount }];
}

const other = (p: PlayerId): PlayerId => p === 0 ? 1 : 0;

export function payEffectLp(s: GameState, p: PlayerId, amount: number): GameEvent[] {
  const before = s.players[p].lp;
  setPlayerLp(s, p, Math.max(0, before - amount));
  return s.lpExchangeTurn === s.turn ? gainEffectLp(s, other(p), before - s.players[p].lp, false) : [];
}

export function lethalDirectAttack(s: GameState, p: PlayerId): boolean {
  const attack = s.attack;
  if (!attack || attack.target !== null) return false;
  const attacker = s.cards[attack.attacker];
  if (!attacker || attacker.controller === p) return false;
  const preview = { ...s, players: structuredClone(s.players), log: [] };
  const damage = currentAtk(s, attacker.uid) * (attack.vaporized || attack.forcedDoubleDamage ? 2 : 1);
  resolveDamage(preview, p, damage, 'battle', attacker.controller, attacker.uid);
  return preview.players[p].lp <= 0;
}

function damageRules(s: GameState, p: PlayerId, kind: Kind, outgoing: boolean, counterpart: PlayerId, bothPlayers: boolean): ActiveRule[] {
  const pl = s.players[p];
  const matches = (rule: DamageRule) => (!rule.kind || rule.kind === kind) && !!rule.outgoing === outgoing
    && (!rule.opponentOnly || counterpart !== p) && (!rule.bothPlayersOnly || bothPlayers);
  const rules: ActiveRule[] = [];
  for (const entry of pl.damageRules ?? []) {
    if (entry.untilTurn < s.turn || !matches(entry.rule) || entry.used >= (entry.rule.count ?? Infinity)) continue;
    rules.push({ rule: entry.rule, spend: () => { entry.used++; },
      limitSplit: amount => Math.max(0, Math.min(amount, (entry.rule.splitCap ?? Infinity) - entry.transferred)),
      recordSplit: amount => { entry.transferred += amount; },
      ...(entry.rule.totalCap !== undefined && {
        limitDamage: (amount: number) => Math.max(0, Math.min(amount, entry.rule.totalCap! - (entry.damageApplied ?? 0))),
        recordDamage: (amount: number) => { entry.damageApplied = (entry.damageApplied ?? 0) + amount; },
      }) });
  }
  for (const entry of s.attack?.damageRules ?? [])
    if (entry.player === p && matches(entry.rule))
      rules.push({ rule: entry.rule, spend: () => {} });
  for (const { src, effectIndex, eff } of liveContinuous(s)) {
    const source = s.cards[src];
    const rule = eff.damageRule;
    if (source.controller !== p || !rule || !matches(rule)) continue;
    const key = `${src}:${source.moveSeq}:${effectIndex}`;
    const hits = pl.continuousDamageUses?.[key] ?? 0;
    if (hits >= (rule.count ?? Infinity)) continue;
    rules.push({ rule, spend: () => { (pl.continuousDamageUses ??= {})[key] = hits + 1; } });
  }
  return rules;
}

function loseDamage(s: GameState, p: PlayerId, amount: number, kind: Kind, by: PlayerId, source?: number): GameEvent[] {
  if (amount <= 0) return [];
  s.players[p].damageTakenThisTurn = (s.players[p].damageTakenThisTurn ?? 0) + amount;
  const before = s.players[p].lp;
  setPlayerLp(s, p, Math.max(0, before - amount));
  if (kind === 'battle') {
    s.players[p].battleDamageTakenThisTurn = (s.players[p].battleDamageTakenThisTurn ?? 0) + amount;
    s.players[by].lastBattleDamageDealtTurn = s.turn;
    s.log.push(`Người chơi ${p + 1} nhận ${amount} sát thương chiến đấu.`);
    return [{ type: 'battleDamage', player: p, amount, card: source }];
  }
  collectLpLossTriggers(s, p, by, before - s.players[p].lp, false);
  s.log.push(`Người chơi ${p + 1} nhận ${amount} sát thương.`);
  return [{ type: 'effectDamage', player: p, amount }];
}

/** Chuyển hoặc chia mỗi lần sát thương tối đa một lần. Bên nhận mới vẫn có thể giảm hoặc chặn phần được chuyển. */
export function resolveDamage(
  s: GameState, p: PlayerId, amount: number, kind: Kind, by: PlayerId, source?: number, transferred = false, bothPlayers = false,
): GameEvent[] {
  if (amount <= 0 || (kind === 'effect' && effectLpFrozen(s, p))) return [];
  if (kind === 'battle' && source !== undefined && by !== p && (s.cards[source]?.blockBattleDamageUntil ?? -1) >= s.turn) return [];
  const incoming = damageRules(s, p, kind, false, by, bothPlayers);
  const target = s.attack?.target;
  const prevention = incoming.find(({ rule }) => (rule.mode === 'prevent' && rule.totalCap === undefined)
    || (rule.preventIfDefenderFavored && target != null && s.cards[target]?.controller === p
      && pokemonHasAdvantage(s, target, s.attack!.attacker)));
  if (prevention) {
    prevention.spend();
    return [];
  }
  const factor = kind === 'battle' && source !== undefined && !transferred ? s.cards[source]?.battleDamageMultiplier : undefined;
  let total = factor && factor.untilTurn >= s.turn ? Math.ceil(amount * factor.value) : amount;
  if (!transferred) for (const entry of damageRules(s, by, kind, true, p, bothPlayers)) {
    if (entry.rule.mode !== 'increase') continue;
    total += entry.rule.value ?? 0;
    entry.spend();
  }
  for (const entry of incoming) if (entry.rule.mode === 'half') {
    total = Math.ceil(total / 2);
    entry.spend();
  }
  const replacement = transferred ? undefined : incoming.find(entry =>
    entry.rule.mode === 'redirect' || entry.rule.mode === 'split' || entry.rule.mode === 'healHalf');
  const receive = (raw: number): GameEvent[] => {
    const final = incoming.reduce((amount, rule) => rule.limitDamage?.(amount) ?? amount, raw);
    for (const rule of incoming) rule.recordDamage?.(final);
    return loseDamage(s, p, final, kind, by, source);
  };
  if (!replacement) return receive(total);
  replacement.spend();
  if (replacement.rule.mode === 'healHalf') return gainEffectLp(s, p, Math.ceil(total / 2));
  if (replacement.rule.mode === 'redirect') return resolveDamage(s, other(p), total, kind, by, source, true, bothPlayers);
  const own = Math.ceil(total / 2);
  const spill = replacement.limitSplit?.(total - own) ?? total - own;
  const events = receive(own);
  const transferredEvents = resolveDamage(s, other(p), spill, kind, by, source, true, bothPlayers);
  const applied = transferredEvents.reduce((sum, e) => sum + (e.amount ?? 0), 0);
  replacement.recordSplit?.(applied);
  return [...events, ...transferredEvents];
}
