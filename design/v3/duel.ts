import type { CardView } from '../../src/ui/card';
import { cardDetails, face, openCard } from './cards';
import { duelEffects } from './duel-fx';
import { createSound } from './sound';
import { attackTarget, attacker, buildTable, chainOne, chainTwo, destroyTarget, element, summonCard } from './table';

const stage = element('#stage');
const cardDialog = element<HTMLDialogElement>('#card-dialog');
const chainDialog = element<HTMLDialogElement>('#chain-dialog');
const reading = element('#reading');
const status = element('#duel-status');
const phaseReadout = element('#scene-phase');
const rivalHP = element('#rival-life');
const rival = element('#rival-player');
const player = element('#your-player');
const playSound = createSound(element<HTMLButtonElement>('#sound'));
const effects = duelEffects(element('#effects'));
const smallScreen = matchMedia('(max-width: 940px), (max-height: 680px)');

const phases = ['Rút', 'Chờ', 'Chính 1', 'Chiến', 'Chính 2', 'Kết'];
const phaseButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-phase]')];
const actions = [...document.querySelectorAll<HTMLButtonElement>('[data-action]')];
const endTurn = element<HTMLButtonElement>('#end-turn');
const resolve = element<HTMLButtonElement>('#resolve');
const initialLP = 7400;

let selected: CardView | undefined;
let choice: CardView | undefined;
let turn = 5;
let phase = 2;
let active = true;
let life = initialLP;
let summoned = false;
let attacked = false;
let destroyed = false;
let resolved = false;
let busy = false;

function inspect(card: CardView, open: boolean): void {
  if (card !== selected) {
    selected = card;
    if (!smallScreen.matches) reading.replaceChildren(cardDetails(card));
  }
  if (open) {
    choice = card;
    highlight();
    if (smallScreen.matches) openCard(cardDialog, card);
  }
}

function highlight(): void {
  stage.querySelectorAll<HTMLElement>('[data-card-id]').forEach(button => {
    const current = button.dataset.cardId === choice?.id;
    button.classList.toggle('is-chosen', current);
    button.setAttribute('aria-pressed', String(current));
  });
}

const table = buildTable(inspect);

function displayPhase(): void {
  const turnName = 'Lượt ' + turn;
  const name = phases[phase]!;
  element('#phase-turn').textContent = turnName;
  element('#active-phase').textContent = name;
  phaseReadout.textContent = turnName + ' · ' + name;
  phaseButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === phase)));
  player.classList.toggle('is-active', active);
  rival.classList.toggle('is-active', !active);
}

function displayLife(): void {
  rivalHP.textContent = String(life);
  element('.life-track', rival).style.setProperty('--remaining', String(life / 8000));
}

function displayActions(): void {
  const unavailable: Record<string, boolean> = { summon: summoned, attack: attacked, destroy: destroyed, chain: resolved };
  for (const button of [...actions, ...phaseButtons, endTurn, resolve]) {
    button.setAttribute('aria-disabled', String(busy || !!unavailable[button.dataset.action ?? '']));
  }
}

function resetTable(): void {
  turn = 5;
  phase = 2;
  life = initialLP;
  active = true;
  summoned = attacked = destroyed = resolved = false;
  table.reset();
  displayPhase();
  displayLife();
  displayActions();
  inspect(summonCard, false);
  choice = summonCard;
  highlight();
  status.textContent = 'Lượt của bạn. Chọn một lá để đọc hiệu ứng.';
}

function phaseChange(index: number, message: string): void {
  phase = index;
  displayPhase();
  playSound('phase');
  status.textContent = message;
}

async function action(callback: () => Promise<void>): Promise<void> {
  if (busy) return;
  busy = true;
  displayActions();
  try {
    await callback();
  } finally {
    busy = false;
    displayActions();
  }
}

async function summon(): Promise<void> {
  phaseChange(2, 'Đang triệu hồi thường ' + summonCard.name + '.');
  const source = element('.hand-card.is-ready .mc', stage);
  const target = table.getZone('you-monster-1');
  playSound('summon');
  await effects.summon(source, target, () => {
    table.place('you-monster-1', { card: summonCard });
    target.classList.remove('is-summon-zone');
    table.displayHand(true);
    summoned = true;
    choice = summonCard;
    inspect(summonCard, false);
    highlight();
  });
  status.textContent = summonCard.name + ' đã vào ô Quái 1.';
}

async function attack(): Promise<void> {
  const source = element('.field-art', table.getZone('extra-left'));
  const target = table.getZone('rival-monster-2');
  const damage = attacker.atk! - attackTarget.atk!;
  phaseChange(3, attacker.name + ' tấn công ' + attackTarget.name + '.');
  playSound('attack');
  await effects.attack(source, target, damage, () => {
    life -= damage;
    displayLife();
    playSound('hit');
  });
  await removeRival('rival-monster-2');
  attacked = true;
  status.textContent = 'Đối thủ mất ' + damage + ' LP. ' + attackTarget.name + ' vào Mộ.';
}

async function removeRival(id: string): Promise<void> {
  playSound('destroy');
  await effects.destroy(table.getZone(id), table.getZone('rival-grave'), () => table.place(id));
  table.addToPile('rival-grave');
}

async function destroy(): Promise<void> {
  status.textContent = 'Đang phá ' + destroyTarget.name + '.';
  await removeRival('rival-monster-4');
  destroyed = true;
  status.textContent = destroyTarget.name + ' đã vào Mộ của đối thủ.';
}

async function resolveChain(): Promise<void> {
  chainDialog.close();
  playSound('chain');
  status.textContent = 'Mắt 2 · ' + chainTwo.name + ' vô hiệu Phép đối thủ.';
  await effects.chain(table.getZone('you-spell-2'), 2);
  table.place('you-spell-2');
  table.addToPile('you-grave');
  playSound('chain');
  status.textContent = 'Mắt 1 · ' + chainOne.name + ' bị vô hiệu.';
  await effects.chain(table.getZone('rival-spell-4'), 1);
  table.place('rival-spell-4');
  table.addToPile('rival-grave');
  resolved = true;
  status.textContent = 'Chuỗi 2 → 1 đã giải quyết. Cả hai lá vào Mộ.';
}

function showChain(): void {
  const links = [chainOne, chainTwo].map((card, i) => {
    const item = document.createElement('li');
    const badge = document.createElement('span');
    badge.className = 'chain-number';
    badge.textContent = String(i + 1);
    badge.setAttribute('aria-hidden', 'true');
    const title = document.createElement('strong');
    title.textContent = card.name;
    const detail = document.createElement('span');
    detail.textContent = i === 0 ? 'Đối thủ kích hoạt Phép' : 'Bạn đáp bằng Bẫy phản công';
    item.append(face(card), badge, title, detail);
    return item;
  });
  element('#chain-cards').replaceChildren(...links);
  chainDialog.showModal();
}

const demos: Record<string, () => void> = {
  summon: () => { void action(summon); },
  attack: () => { void action(attack); },
  destroy: () => { void action(destroy); },
  chain: showChain,
  reset: resetTable,
};

for (const button of actions) button.addEventListener('click', () => {
  if (button.getAttribute('aria-disabled') !== 'true') demos[button.dataset.action ?? '']?.();
});
phaseButtons.forEach((button, index) => button.addEventListener('click', () => {
  if (!busy) phaseChange(index, 'Pha ' + phases[index] + ' · ' + (active ? 'lượt của bạn.' : 'lượt đối thủ.'));
}));
endTurn.addEventListener('click', () => {
  if (busy) return;
  turn++;
  active = !active;
  phaseChange(0, 'Bắt đầu lượt ' + turn + (active ? ' của bạn.' : ' của đối thủ.'));
});
resolve.addEventListener('click', () => { void action(resolveChain); });
smallScreen.addEventListener('change', () => {
  if (!smallScreen.matches && selected) {
    cardDialog.close();
    reading.replaceChildren(cardDetails(selected));
  }
});
resetTable();
