import type { ActionDef, EffectDef } from '../cards/schema';
import { currentAtk, currentDef, currentLevel } from './continuous';
import { currentName, defOf } from './effects/filter';
import type { EffectCtx } from './effects/actions';
import type { GameState } from './types';

interface Identity {
  name?: { key: string; display: string };
  race?: string;
  attribute?: string;
  level?: number;
  effects?: EffectDef[];
}
export interface IdentityChange extends Identity {
  untilTurn: number | null;
  whileSourceRemains?: { uid: number; seq: number };
}

export function identityOf(s: GameState, uid: number): Identity {
  const result: Identity = {};
  for (const change of s.cards[uid].identityChanges ?? []) {
    if (change.untilTurn !== null && change.untilTurn < s.turn) continue;
    const bound = change.whileSourceRemains;
    if (bound) {
      const source = s.cards[bound.uid];
      if (!source || source.moveSeq !== bound.seq || !['mmz', 'emz', 'field', 'stz'].includes(source.zone)) continue;
    }
    if (change.name) result.name = change.name;
    if (change.race !== undefined) result.race = change.race;
    if (change.attribute !== undefined) result.attribute = change.attribute;
    if (change.level !== undefined) result.level = change.level;
    if (change.effects) result.effects = change.effects;
  }
  return result;
}

export function applyIdentity(s: GameState, ctx: EffectCtx, targets: number[], originalTarget: number | undefined,
  rule: NonNullable<ActionDef['identity']>, untilTurn: number | null): void {
  const print = (uid: number) => ({ key: currentName(s, uid), display: defOf(s, uid).name });
  const write = (uid: number, data: Identity) => (s.cards[uid].identityChanges ??= []).push({
    ...data, untilTurn, ...(rule.whileSourceRemains && s.cards[ctx.source]
      && { whileSourceRemains: { uid: ctx.source, seq: s.cards[ctx.source].moveSeq } }),
  });
  if (rule.swap && targets.length === 2) {
    const [left, right] = targets;
    const leftIdentity = { name: print(left), attribute: defOf(s, left).attribute, race: defOf(s, left).race };
    const rightIdentity = { name: print(right), attribute: defOf(s, right).attribute, race: defOf(s, right).race };
    write(left, rightIdentity);
    write(right, leftIdentity);
    return;
  }
  if (rule.copy) {
    const from = targets[0], to = rule.to === 'activationTarget' ? originalTarget : ctx.source;
    if (from === undefined || to === undefined || !s.cards[to] || !['mmz', 'emz'].includes(s.cards[to].zone)) return;
    const card = defOf(s, from);
    const level = rule.copy.includes('level') ? currentLevel(s, from) ?? undefined : undefined;
    write(to, { name: rule.copy.includes('name') ? print(from) : undefined,
      level, effects: rule.copy.includes('effects') ? card.effects : undefined });
    if (rule.copy.includes('stats')) s.cards[to].mods.push(
      { stat: 'atk', value: currentAtk(s, from), mode: 'set', untilTurn, source: ctx.source },
      { stat: 'def', value: currentDef(s, from), mode: 'set', untilTurn, source: ctx.source });
    return;
  }
  for (const uid of targets) write(uid, { attribute: rule.attribute, race: rule.race,
    ...(rule.nameless && { name: { key: '', display: 'Lá không tên' } }) });
}
