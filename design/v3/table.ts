import type { CardView } from '../../src/ui/card';
import { cardStats, face, sample } from './cards';

export type Inspect = (card: CardView, trigger?: HTMLButtonElement) => void;
type ZoneKind = 'monster' | 'spell' | 'extra' | 'field' | 'grave' | 'deck' | 'stash' | 'banished';
type Zone = { id: string; kind: ZoneKind; label: string };
type Side = 'you' | 'rival';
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
const pileKinds = [
  ['deck', 'Bộ bài'], ['stash', 'Extra'], ['grave', 'Mộ'], ['banished', 'Loại bỏ'], ['field', 'Sân'],
] as const;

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

function cardTrigger(card: CardView, name: string, inspect: Inspect): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'card-trigger';
  button.dataset.cardId = card.id;
  button.setAttribute('aria-label', name);
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') inspect(card);
  });
  button.addEventListener('focus', () => inspect(card));
  button.addEventListener('click', () => inspect(card, button));
  return button;
}

export function buildTable(inspect: Inspect) {
  const hand = element('#hand');
  const grid = element('#zones');
  const slots = new Map<string, HTMLElement>();
  const field = new Map<string, { placed: PlacedCard; holder: HTMLElement }>();
  let handCards: readonly CardView[] = [];
  let handTiles: HTMLElement[] = [];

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
    const token = document.createElement('div');
    token.className = 'field-card';
    const art = document.createElement('span');
    art.className = 'field-art';
    art.append(face(card, { faceDown, materials }));
    token.append(art);
    token.classList.toggle('is-defense', !!defense);
    if (!faceDown) {
      const name = [
        card.name, cardStats(card), defense && 'Thế phòng thủ', chain && 'Mắt xích ' + chain,
        materials && materials + ' nguyên liệu Xyz', scale !== undefined && 'Scale ' + scale,
      ].filter(Boolean).join(', ');
      token.append(cardTrigger(card, name, inspect));
    } else {
      token.setAttribute('role', 'img');
      token.setAttribute('aria-label', 'Lá úp');
    }
    if (card.kind === 'monster' && !faceDown) {
      const stats = document.createElement('span');
      stats.className = 'stat-ribbon number';
      stats.setAttribute('aria-hidden', 'true');
      for (const value of ['ATK ' + (card.atk ?? 0), card.linkRating ? 'Link ' + card.linkRating : 'DEF ' + (card.def ?? 0)]) {
        const line = document.createElement('span');
        line.textContent = value;
        stats.append(line);
      }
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

  function createZone({ id, kind, label }: Zone): HTMLElement {
    const cell = document.createElement('div');
    cell.dataset.zone = id;
    cell.classList.add('zone', 'zone--' + kind);
    cell.setAttribute('role', 'group');
    cell.setAttribute('aria-label', label);
    const pile = id in startingPiles;
    if (kind === 'extra' || kind === 'field' || pile) {
      const name = document.createElement('span');
      name.className = 'zone-name';
      name.textContent = kind === 'extra' ? 'Extra' : label;
      name.setAttribute('aria-hidden', 'true');
      cell.append(name);
    }
    if (pile) {
      const number = document.createElement('strong');
      number.className = 'pile-number number';
      cell.classList.add('zone--pile');
      cell.append(number);
    }
    slots.set(id, cell);
    return cell;
  }

  function buildSide(side: Side, label: string): HTMLElement {
    const half = document.createElement('div');
    half.className = 'arena-side arena-side--' + side;
    half.setAttribute('role', 'group');
    half.setAttribute('aria-label', label);
    const lines = document.createElement('div');
    lines.className = 'arena-lines';
    const rank = side === 'rival' ? (['spell', 'monster'] as const) : (['monster', 'spell'] as const);
    for (const kind of rank) {
      const row = document.createElement('div');
      row.className = 'arena-row arena-row--' + kind;
      row.append(...five(side, kind, kind === 'monster' ? 'Quái' : 'Phép và Bẫy').map(createZone));
      lines.append(row);
    }
    const piles = document.createElement('div');
    piles.className = 'arena-piles';
    piles.append(...pileKinds.map(([kind, name]) => createZone(zone(side + '-' + kind, kind, name))));
    half.append(lines, piles);
    return half;
  }

  const divider = document.createElement('div');
  divider.className = 'arena-divider';
  divider.setAttribute('role', 'group');
  divider.setAttribute('aria-label', 'Hai ô Extra Monster dùng chung');
  const sideLabel = (side: Side, name: string, arrow: string) => {
    const label = document.createElement('span');
    label.className = 'side-label side-label--' + side;
    label.setAttribute('aria-hidden', 'true');
    const mark = document.createElement('span');
    mark.textContent = arrow;
    label.append(mark, name);
    return label;
  };
  const seal = document.createElement('div');
  seal.className = 'arena-seal';
  seal.setAttribute('aria-hidden', 'true');
  divider.append(
    sideLabel('rival', 'Đối thủ', '↑'), createZone(zone('extra-left', 'extra', 'Extra Monster trái')), seal,
    createZone(zone('extra-right', 'extra', 'Extra Monster phải')), sideLabel('you', 'Bạn', '↓'),
  );
  grid.append(buildSide('rival', 'Nửa sân đối thủ'), divider, buildSide('you', 'Nửa sân của bạn'));

  const rivalHand = element('#rival-hand');
  for (let i = 0; i < 4; i++) rivalHand.append(face(BACK, { faceDown: true }));

  const counts: Record<string, number> = {};
  function changePile(id: string, count: number): void {
    if (count === counts[id]) return;
    counts[id] = count;
    element('.pile-number', getZone(id)).textContent = String(count);
    getZone(id).classList.toggle('has-cards', count > 0);
  }

  function displayHand(cards: readonly CardView[]): HTMLElement[] {
    if (cards.length === handCards.length && cards.every((card, i) => card === handCards[i])) return handTiles;
    const previous = new Map(handCards.map((card, i) => [card, handTiles[i]]));
    handTiles = cards.map((card, i) => {
      const offset = i - (cards.length - 1) / 2;
      const tile = previous.get(card) ?? document.createElement('div');
      // Chỉ xoay mặt lá để các nút giữ vùng nhấn riêng.
      tile.style.setProperty('--tilt', offset * 3 + 'deg');
      if (!previous.has(card)) {
        tile.className = 'hand-card';
        tile.dataset.cardId = card.id;
        tile.classList.toggle('is-ready', card === summonCard);
        const name = card.name + (card === summonCard ? ', dùng để thử triệu hồi thường' : '');
        tile.append(face(card), cardTrigger(card, name, inspect));
      }
      return tile;
    });
    handCards = cards;
    hand.replaceChildren(...handTiles);
    return handTiles;
  }

  function reset(): void {
    for (const id of slots.keys()) place(id, startingCards[id]);
    for (const [id, count] of Object.entries(startingPiles)) changePile(id, count);
    getZone('you-monster-1').classList.add('is-summon-zone');
    displayHand(startingHand);
  }

  return { getZone, place, reset, displayHand, addToPile: (id: string, delta = 1) => changePile(id, counts[id]! + delta) };
}
