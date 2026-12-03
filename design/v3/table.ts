import type { CardView } from '../../src/ui/card';
import { cardStats, face, sample } from './cards';

export type Inspect = (card: CardView, open: boolean) => void;
type ZoneKind = 'monster' | 'spell' | 'extra' | 'field' | 'grave' | 'deck' | 'stash' | 'banished';
type Zone = { id: string; kind: ZoneKind; label: string };
export type PlacedCard = {
  card: CardView;
  faceDown?: boolean;
  defense?: boolean;
  chain?: number;
  materials?: number;
  scale?: number;
};

export const summonCard = sample('cheems');
export const attacker = sample('khong-ai-hoi');
export const attackTarget = sample('vo-tri');
export const destroyTarget = sample('toang-roi');
export const chainOne = sample('tuyet-doi-dien-anh');
export const chainTwo = sample('ai-hoi-trap');
const startingCard = sample('thi');

export const startingHand = [sample('quay-xe'), summonCard, chainOne, sample('mat-cuoi'), sample('tat-thong-bao')];
const BACK: CardView = { id: 'back', name: 'Lá úp', kind: 'trap', tags: [] };

const five = (side: string, kind: 'monster' | 'spell', label: string): Zone[] =>
  Array.from({ length: 5 }, (_, i) => ({ id: side + '-' + kind + '-' + (i + 1), kind, label: label + ' ' + (i + 1) }));
const zone = (id: string, kind: ZoneKind, label: string): Zone => ({ id, kind, label });
const rows: { label: string; cells: readonly (Zone | 'seal' | null)[] }[] = [
  { label: 'Hàng Phép và Bẫy của đối thủ', cells: [zone('rival-deck', 'deck', 'Bộ'), ...five('rival', 'spell', 'Phép/Bẫy'), zone('rival-stash', 'stash', 'Extra')] },
  { label: 'Hàng Quái của đối thủ', cells: [zone('rival-grave', 'grave', 'Mộ'), ...five('rival', 'monster', 'Quái'), zone('rival-field', 'field', 'Field')] },
  { label: 'Các vùng ở giữa sân', cells: [zone('rival-banished', 'banished', 'Loại bỏ'), null, zone('extra-left', 'extra', 'Extra Monster trái'), 'seal', zone('extra-right', 'extra', 'Extra Monster phải'), null, zone('you-banished', 'banished', 'Loại bỏ')] },
  { label: 'Hàng Quái của bạn', cells: [zone('you-field', 'field', 'Field'), ...five('you', 'monster', 'Quái'), zone('you-grave', 'grave', 'Mộ')] },
  { label: 'Hàng Phép và Bẫy của bạn', cells: [zone('you-stash', 'stash', 'Extra'), ...five('you', 'spell', 'Phép/Bẫy'), zone('you-deck', 'deck', 'Bộ')] },
];

const startingCards: Record<string, PlacedCard> = {
  'rival-spell-2': { card: BACK, faceDown: true },
  'rival-spell-4': { card: chainOne, chain: 1 },
  'rival-monster-2': { card: attackTarget },
  'rival-monster-4': { card: destroyTarget, defense: true },
  'extra-left': { card: attacker },
  'you-monster-3': { card: startingCard },
  'you-monster-4': { card: sample('hoi-gi-noi-nay') },
  'you-field': { card: sample('phong-chat-khoa') },
  'you-spell-2': { card: chainTwo, chain: 2 },
  'you-spell-4': { card: BACK, faceDown: true },
};
const startingPiles: Record<string, number> = {
  'rival-deck': 32, 'rival-stash': 8, 'rival-grave': 3, 'rival-banished': 0,
  'you-deck': 30, 'you-stash': 12, 'you-grave': 2, 'you-banished': 1,
};

export function element<T extends HTMLElement>(selector: string, root: ParentNode = document): T {
  const node = root.querySelector<T>(selector);
  if (!node) throw Error('Thiếu thành phần ' + selector);
  return node;
}

function bindCard(button: HTMLButtonElement, card: CardView, inspect: Inspect): void {
  button.dataset.cardId = card.id;
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') inspect(card, false);
  });
  button.addEventListener('focus', () => inspect(card, false));
  button.addEventListener('click', () => inspect(card, true));
}

export function buildTable(inspect: Inspect) {
  const hand = element('#hand');
  const grid = element('#zones');
  const slots = new Map<string, HTMLElement>();
  const field = new Map<string, { placed: PlacedCard; holder: HTMLElement }>();
  let handCards: readonly CardView[] = [];
  let handButtons: HTMLButtonElement[] = [];

  function place(id: string, placed?: PlacedCard): HTMLElement | undefined {
    const cell = getZone(id);
    const previous = field.get(id);
    if (!placed) {
      if (previous) {
        previous.holder.remove();
        field.delete(id);
        cell.classList.remove('is-occupied');
      }
      return;
    }
    const before = previous?.placed;
    if (before?.card === placed.card && before.faceDown === placed.faceDown && before.defense === placed.defense &&
        before.chain === placed.chain && before.materials === placed.materials && before.scale === placed.scale) {
      return previous!.holder;
    }
    previous?.holder.remove();
    cell.classList.add('is-occupied');
    const { card, faceDown, defense, chain, materials, scale } = placed;
    const token = document.createElement(faceDown ? 'div' : 'button');
    token.className = 'field-card';
    const art = document.createElement('span');
    art.className = 'field-art';
    art.append(face(card, { faceDown, materials }));
    token.append(art);
    token.classList.toggle('is-defense', !!defense);
    if (token instanceof HTMLButtonElement) {
      token.type = 'button';
      token.setAttribute('aria-label', [
        card.name, cardStats(card), defense && 'Thế phòng thủ', chain && 'Mắt xích ' + chain,
        materials && materials + ' nguyên liệu Xyz', scale !== undefined && 'Scale ' + scale,
      ].filter(Boolean).join(', '));
      bindCard(token, card, inspect);
    } else {
      token.setAttribute('role', 'img');
      token.setAttribute('aria-label', 'Lá úp');
    }
    if (card.kind === 'monster' && !faceDown) {
      const stats = document.createElement('span');
      stats.className = 'stat-ribbon number';
      stats.textContent = card.linkRating ? card.atk + ' / L' + card.linkRating : card.atk + ' / ' + card.def;
      stats.setAttribute('aria-hidden', 'true');
      token.append(stats);
    }
    if (chain || scale !== undefined) {
      const number = document.createElement('span');
      number.className = 'chain-number';
      number.textContent = String(chain ?? scale);
      number.setAttribute('aria-hidden', 'true');
      token.append(number);
    }
    cell.append(token);
    field.set(id, { placed, holder: token });
    return token;
  }

  function getZone(id: string): HTMLElement {
    const cell = slots.get(id);
    if (!cell) throw Error('Không có ô ' + id);
    return cell;
  }

  for (const { label, cells } of rows) {
    const row = document.createElement('div');
    row.className = 'arena-row';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', label);
    for (const cell of cells) {
      const item = document.createElement('div');
      row.append(item);
      if (!cell || cell === 'seal') {
        item.className = cell === 'seal' ? 'arena-seal' : 'arena-gap';
        item.setAttribute('aria-hidden', 'true');
        continue;
      }
      const { id, kind, label: zoneLabel } = cell;
      item.dataset.zone = id;
      item.className = 'zone zone--' + kind;
      if (id.startsWith('rival')) item.classList.add('zone--rival');
      if (id.startsWith('you')) item.classList.add('zone--you');
      item.setAttribute('role', 'group');
      item.setAttribute('aria-label', zoneLabel);
      if (kind === 'extra' || kind === 'field' || id in startingPiles) {
        const name = document.createElement('span');
        name.className = 'zone-name';
        name.textContent = kind === 'extra' ? 'EX' : zoneLabel;
        item.append(name);
      }
      if (id in startingPiles) {
        const number = document.createElement('strong');
        number.className = 'pile-number number';
        item.append(number);
      }
      slots.set(id, item);
    }
    grid.append(row);
  }

  const rivalHand = element('#rival-hand');
  for (let i = 0; i < 4; i++) rivalHand.append(face(BACK, { faceDown: true }));

  const counts: Record<string, number> = {};
  function changePile(id: string, count: number): void {
    if (count === counts[id]) return;
    counts[id] = count;
    element('.pile-number', getZone(id)).textContent = String(count);
    getZone(id).classList.toggle('has-cards', count > 0);
  }

  function displayHand(cards: readonly CardView[]): HTMLButtonElement[] {
    if (cards.length === handCards.length && cards.every((card, i) => card === handCards[i])) return handButtons;
    const previous = new Map(handCards.map((card, i) => [card, handButtons[i]]));
    handButtons = cards.map((card, i) => {
      const offset = i - (cards.length - 1) / 2;
      const button = previous.get(card) ?? document.createElement('button');
      button.style.setProperty('--tilt', offset * 7 + 'deg');
      button.style.setProperty('--drop', offset ** 2 * 3 + 'px');
      if (!previous.delete(card)) {
        button.type = 'button';
        button.className = 'hand-card';
        button.setAttribute('aria-label', card.name + (card === summonCard ? ', có thể triệu hồi thường' : ''));
        if (card === summonCard) button.classList.add('is-ready');
        button.append(face(card));
        bindCard(button, card, inspect);
      }
      return button;
    });
    handCards = cards;
    hand.replaceChildren(...handButtons);
    return handButtons;
  }

  function reset(): void {
    for (const id of slots.keys()) place(id, startingCards[id]);
    for (const [id, count] of Object.entries(startingPiles)) changePile(id, count);
    getZone('you-monster-1').classList.add('is-summon-zone');
    displayHand(startingHand);
  }

  return { getZone, place, reset, displayHand, addToPile: (id: string, delta = 1) => changePile(id, counts[id]! + delta) };
}
