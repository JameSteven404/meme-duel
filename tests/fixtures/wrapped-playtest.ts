import type { ActionDef, EffectDef, Filter, Zone } from '../../src/cards/schema';

const self = { select: 'self' } as const;
const onField = { zone: 'mmz', kind: 'monster', faceUp: true } as const;
const mine = { side: 'self' } as const;
const wrapped = { tag: 'wrapped', kind: 'monster' } as const;
const from = (zone: Zone, filter: Filter): Filter => ({ ...mine, zone, ...filter });
const chosen = (filter: Filter) => ({ select: 'chosen', filter } as const);
const search = (filter: Filter): ActionDef => ({ type: 'search', target: chosen(filter), chooseOnResolve: true });
const summon = (target: ActionDef['target'], position: 'atk' | 'def'): ActionDef => ({ type: 'specialSummon', target, position });
const atk = (amount: number, target?: ActionDef['target']): ActionDef => ({ type: 'changeStat', amount, target, duration: 'turn' });
const trigger = (event: 'normalSummoned' | 'detached', ...actions: ActionDef[]): EffectDef => ({
  type: 'trigger', when: { event, card: 'self' }, timing: 'if', optional: true, oncePerTurn: true, actions,
});
const spellTrap = (...actions: ActionDef[]): EffectDef => ({ type: 'activate', oncePerTurn: true, actions });
const xyz = (...actions: ActionDef[]): EffectDef => ({
  type: 'ignition', oncePerTurn: true, cost: [{ type: 'detachMaterial', count: 1 }], actions,
});

// Các hiệu ứng Wrapped biểu diễn được bằng DSL. Chỉ dùng trong playtest, chỉ số đọc từ bảng lá.
// WR8 cần điều kiện không điều khiển quái, WR-E1 cần so với ATK hiện tại của chính nó.
// Hai lá vẫn có mặt nhưng bỏ hiệu ứng. WR17 thử phản hồi với một quái vừa được gọi.
export const WRAPPED_EFFECTS: Record<string, EffectDef[]> = {
  WR1: [trigger('normalSummoned', search(from('deck', { id: 'the-replayer' })))],
  WR2: [trigger('detached', { ...summon(chosen(from('gy', { id: 'the-nomad' })), 'def'), chooseOnResolve: true })],
  WR3: [trigger('detached', search(from('gy', { tag: 'ngot', kind: 'monster' })))],
  WR4: [{
    type: 'ignition', oncePerTurn: true, from: 'hand',
    condition: { control: { filter: { ...mine, zone: 'mmz', ...wrapped }, min: 1 } },
    actions: [summon(self, 'def')],
  }],
  WR5: [trigger('detached', atk(700, chosen({ ...mine, ...onField })))],
  WR6: [trigger('normalSummoned', {
    ...summon(chosen(from('hand', { kind: 'monster', tag: 'vocaloid', levelMax: 4 })), 'def'), chooseOnResolve: true,
  })],
  WR7: [trigger('detached', { type: 'search', target: chosen(from('gy', { ...wrapped, notSelf: true })) })],
  WR8: [],
  WR9: [trigger('detached', { type: 'draw', amount: 1 })],
  WR10: [trigger('normalSummoned', { type: 'changePosition', target: chosen(onField) })],
  WR11: [trigger('normalSummoned', search(from('gy', { kind: 'trap', tag: 'wrapped' })))],
  WR12: [trigger('detached', { type: 'banish', target: chosen({ side: 'opponent', zone: 'gy' }) })],
  WR13: [{
    ...spellTrap(search(from('deck', { id: 'collector' })), { type: 'heal', amount: 200 }),
    cost: [{ type: 'returnToDeck', target: chosen(from('gy', wrapped)) }],
  }],
  WR14: [spellTrap(search(from('deck', wrapped)))],
  WR15: [{
    ...spellTrap({ type: 'negateEffect' }, atk(-300)),
    target: chosen({ ...onField, side: 'opponent' }),
  }],
  WR16: [{
    ...spellTrap({ type: 'changePosition' }, { ...atk(800, chosen({ ...onField, ...mine, ...wrapped })), chooseOnResolve: true }),
    target: chosen(onField),
  }],
  WR17: [{
    ...spellTrap({ type: 'destroy', target: { select: 'eventCard' } }),
    when: { event: 'specialSummoned', by: 'opponent' },
  }],
  WR18: [{
    ...spellTrap({ type: 'negateAttack' }, { type: 'damage', amount: 400 }),
    when: { event: 'attackDeclared', by: 'opponent' },
  }],
  WR19: [spellTrap(summon(chosen(from('gy', wrapped)), 'def'), { type: 'heal', amount: 400 })],
  WR20: [
    { type: 'activate' },
    {
      type: 'trigger', when: { event: 'endPhase', by: 'self' }, timing: 'if', optional: true, oncePerTurn: true,
      condition: { control: { filter: { ...mine, ...onField, ...wrapped, monsterType: 'xyz' }, min: 1 } },
      actions: [search(from('gy', wrapped))],
    },
  ],
  'WR-E1': [],
  'WR-E2': [xyz({ type: 'draw', amount: 1 })],
  'WR-E3': [xyz(atk(1000, self), { type: 'grantStatic', static: 'piercing', duration: 'turn', target: self })],
  'WR-E4': [xyz({ type: 'bounce', target: chosen({ zone: ['mmz', 'stz', 'field'], side: 'opponent', faceUp: true }) })],
  'WR-E5': [xyz(search(from('gy', wrapped)))],
};
