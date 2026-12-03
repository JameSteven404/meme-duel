import type { ResolvedChainCondition } from '../cards/schema';
import { defOf } from './effects/filter';
import type { GameState, PlayerId } from './types';

export interface ChainRecord {
  links: number;
  lastBy: PlayerId;
  lastTags: string[];
  byPlayer: [number, number];
  damageByOpponent?: [number, number];
}

/** Giữ thông tin lúc bắt đầu giải quyết, trước khi bỏ mắt xích khỏi chuỗi. */
export function recordChain(s: GameState): ChainRecord | undefined {
  const last = s.chain.at(-1);
  if (!last) return;
  const byPlayer: [number, number] = [0, 0];
  for (const link of s.chain) byPlayer[link.controller]++;
  const lastTags = [...defOf(s, last.uid).tags, ...(s.cards[last.uid].gainedTags ?? [])];
  return { links: s.chain.length, byPlayer, lastBy: last.controller, lastTags };
}

export function matchesResolvedChain(record: ChainRecord, p: PlayerId, rule: ResolvedChainCondition): boolean {
  return record.links >= (rule.minLinks ?? 1)
    && (!rule.lastBy || (rule.lastBy === 'self') === (record.lastBy === p))
    && (!rule.lastTag || record.lastTags.includes(rule.lastTag))
    && (!rule.noOwnLinks || record.byPlayer[p] === 0);
}
