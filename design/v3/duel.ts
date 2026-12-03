import type { CardView } from '../../src/ui/card';
import { MotionRun } from '../../src/ui/fx/motion';
import type { SummonSigil } from '../../src/ui/fx/sigils';
import { cardDetails, face, openCard } from './cards';
import { demoGroups, scaleCards, sixSeven, stanceCard, summonDemos, type DemoId } from './duel-demo';
import * as fx from './duel-fx';
import { createSound, type Cue } from './sound';
import { attackTarget, attacker, buildTable, chainOne, chainTwo, destroyTarget, element, startingHand, summonCard } from './table';

const stage = element('#stage');
const layer = element('#effects');
const cardDialog = element<HTMLDialogElement>('#card-dialog');
const chainDialog = element<HTMLDialogElement>('#chain-dialog');
const targetDialog = element<HTMLDialogElement>('#target-dialog');
const motionDialog = element<HTMLDialogElement>('#motion-dialog');
const opener = element<HTMLButtonElement>('[data-action=motion]');
const chainButton = element<HTMLButtonElement>('[data-action=chain]');
const resetButton = element<HTMLButtonElement>('[data-action=reset]');
const skipButton = element<HTMLButtonElement>('#skip-motion');
const reading = element('#reading');
const status = element('#duel-status');
const log = element('#log-entries');
const logEmpty = element('#log-empty');
const result = element('#motion-result');
const yourPlayer = element('#your-player');
const rival = element('#rival-player');
const yourHP = element('#your-life');
const rivalHP = element('#rival-life');
const sound = createSound(element<HTMLButtonElement>('#sound'), element('#sound-state'));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const showInspector = matchMedia('(min-width: 80rem) and (min-height: 31.251rem)');

const phaseButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-phase]')];
const phases = phaseButtons.map(button => button.textContent!.trim());
const endTurn = element<HTMLButtonElement>('#end-turn');
const resolve = element<HTMLButtonElement>('#resolve');
const normalSummon = element<HTMLButtonElement>('#summon-from-hand');
const chooseTarget = element<HTMLButtonElement>('#choose-target');
const confirmAttack = element<HTMLButtonElement>('#attack-target');
const maxLP = 8000;
type Side = 'you' | 'rival';
const players = { you: { hud: yourPlayer, hp: yourHP }, rival: { hud: rival, hp: rivalHP } };

let selected: CardView | undefined;
let choice: CardView | undefined;
let choiceButton: HTMLButtonElement | undefined;
let turn = 5;
let phase = 2;
let active = true;
let life = { you: 6100, rival: 7400 };
let chainReady = true;
let current: MotionRun | undefined;

function inspect(card: CardView, trigger?: HTMLButtonElement): void {
  if (card !== selected) {
    selected = card;
    if (showInspector.matches) reading.replaceChildren(cardDetails(card));
  }
  if (trigger) {
    choice = card;
    choiceButton = trigger;
    highlight();
    openCard(cardDialog, card);
  }
}

function highlight(): void {
  const buttons = [...stage.querySelectorAll<HTMLButtonElement>('button[data-card-id]')];
  if (!choiceButton?.isConnected || choiceButton.dataset.cardId !== choice?.id) {
    choiceButton = buttons.find(button => button.dataset.cardId === choice?.id);
  }
  for (const button of buttons) {
    const chosen = button === choiceButton;
    button.parentElement?.classList.toggle('is-chosen', chosen);
    button.setAttribute('aria-pressed', String(chosen));
  }
}

function focusCard(card: CardView): void {
  choice = card;
  choiceButton = undefined;
  inspect(card);
  highlight();
}

const table = buildTable((card, trigger) => { if (!current) inspect(card, trigger); });
const seal = element('.arena-seal', stage);
const fieldFace = (zone: string) => element('.field-art .mc', table.getZone(zone));
element('#target-art').append(face(attackTarget));

function displayPhase(): void {
  element('#phase-turn').textContent = 'Lượt ' + turn + (active ? ' · Của bạn' : ' · Đối thủ');
  element('#active-phase').textContent = 'Pha ' + phases[phase];
  phaseButtons.forEach((button, index) => {
    if (index === phase) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  endTurn.textContent = active ? 'Kết thúc lượt' : 'Về lượt của bạn';
  yourPlayer.classList.toggle('is-active', active);
  rival.classList.toggle('is-active', !active);
}

function displayLife(): void {
  for (const side of ['you', 'rival'] as const) {
    const { hud, hp } = players[side];
    hp.textContent = String(life[side]);
    element('.life-track', hud).style.setProperty('--remaining', String(life[side] / maxLP));
  }
}

const summonZone = 'you-monster-1';
const attackZone = 'rival-monster-2';
const fieldHas = (zone: string, card: CardView) => table.getZone(zone).querySelector('button')?.dataset.cardId === card.id;
const canSummon = () => active && !!stage.querySelector('.hand-card.is-ready') && !table.getZone(summonZone).classList.contains('is-occupied');
const canAttack = () => active && fieldHas('extra-left', attacker) && fieldHas(attackZone, attackTarget);

function displayActions(): void {
  const unavailable = !!current || !result.hidden;
  normalSummon.hidden = phase !== 2 && phase !== 4;
  chooseTarget.hidden = phase !== 3;
  normalSummon.setAttribute('aria-disabled', String(unavailable || !canSummon()));
  chooseTarget.setAttribute('aria-disabled', String(unavailable || !canAttack()));
  confirmAttack.setAttribute('aria-disabled', String(unavailable || !canAttack()));
  table.getZone(summonZone).classList.toggle('is-summon-zone', !normalSummon.hidden && canSummon());
  for (const button of [chainButton, resolve]) button.setAttribute('aria-disabled', String(unavailable || !chainReady));
  for (const button of [endTurn, ...phaseButtons]) button.setAttribute('aria-disabled', String(unavailable));
  for (const button of [opener, resetButton, ...stage.querySelectorAll('button[data-card-id]')]) {
    button.setAttribute('aria-disabled', String(!!current));
  }
}

function resetTable(): void {
  turn = 5;
  phase = 2;
  life = { you: 6100, rival: 7400 };
  active = true;
  chainReady = true;
  result.hidden = true;
  log.replaceChildren();
  log.hidden = true;
  logEmpty.hidden = false;
  delete status.dataset.state;
  table.reset();
  displayPhase();
  displayLife();
  displayActions();
  focusCard(summonCard);
  status.textContent = 'Bạn ở nửa dưới. Thử triệu hồi Cheems hoặc chọn một lá để đọc hiệu ứng.';
}

function recordAction(): void {
  const entry = document.createElement('li');
  entry.textContent = status.textContent;
  log.prepend(entry);
  if (log.childElementCount > 8) log.lastElementChild?.remove();
  log.hidden = false;
  logEmpty.hidden = true;
}

function cue(run: MotionRun, name: Cue): void {
  if (!run.instant) sound.play(name);
}

function skipMotion(): void {
  current?.skip();
  if (current) sound.stop();
}

async function action(play: (run: MotionRun) => Promise<void>, origin: HTMLElement, sample = false): Promise<void> {
  if (current) return;
  const run = new MotionRun(layer, reduced.matches || document.hidden);
  current = run;
  displayActions();
  delete status.dataset.state;
  if (!run.instant) {
    skipButton.hidden = false;
    if (sample || origin === normalSummon || origin === chooseTarget || origin === chainButton) {
      skipButton.focus();
    }
  }
  try {
    if (sample) resetTable();
    await play(run);
  } catch (error) {
    console.error(error);
    resetTable();
    status.dataset.state = 'error';
    status.textContent = 'Cảnh mẫu gặp lỗi. Sân đã được đặt lại.';
  } finally {
    const focused = document.activeElement === skipButton;
    run.dispose();
    skipButton.hidden = true;
    current = undefined;
    highlight();
    displayActions();
    recordAction();
    if (focused) (origin.hidden ? endTurn : origin).focus();
  }
}

function changePhase(run: MotionRun, index: number): Promise<void> {
  phase = index;
  displayPhase();
  const next = !active ? 'Chọn Về lượt của bạn để tiếp tục.' :
    index === 3 && canAttack() ? 'Chọn mục tiêu để tấn công.' :
    (index === 2 || index === 4) && canSummon() ? 'Bạn có thể triệu hồi Cheems.' :
    'Chọn một lá để đọc hoặc kết thúc lượt.';
  status.textContent = 'Pha ' + phases[index] + '. ' + next;
  cue(run, 'phase');
  return fx.banner(run, run.point(seal), 'Pha ' + phases[index], 'phase', active);
}

function changeTurn(run: MotionRun): Promise<void> {
  turn++;
  active = !active;
  phase = 0;
  displayPhase();
  const label = active ? 'Lượt của bạn' : 'Lượt đối thủ';
  status.textContent = 'Lượt ' + turn + ' · ' + label + ' · Pha Rút.';
  cue(run, 'turn');
  return fx.banner(run, run.point(seal), 'Lượt ' + turn + ' · ' + label, 'turn', active);
}

function pilePose(run: MotionRun, zone: string, width: number): fx.Pose {
  return { ...run.point(table.getZone(zone)), width };
}

function displayHand(run: MotionRun, cards: readonly CardView[]) {
  const positions = new Map([...stage.querySelectorAll<HTMLElement>('.hand-card')].map(tile =>
    [tile.dataset.cardId, run.point(tile)]));
  const tiles = table.displayHand(cards);
  const shifts = tiles.flatMap(tile => {
    const previous = positions.get(tile.dataset.cardId);
    if (!previous || run.instant) return [];
    const at = run.point(tile);
    return run.play(tile, [
      { translate: (previous.x - at.x) + 'px ' + (previous.y - at.y) + 'px' },
      { translate: '0 0' },
    ], 'enter');
  });
  return { tiles, settled: Promise.all(shifts) };
}

async function draw(run: MotionRun): Promise<void> {
  const hand = displayHand(run, [...startingHand, sixSeven]);
  const next = hand.tiles.at(-1)!;
  const to = fx.pose(run, element('.mc', next), Number.parseFloat(next.style.getPropertyValue('--tilt')));
  run.conceal(next);
  table.addToPile('you-deck', -1);
  cue(run, 'draw');
  await fx.transfer(run, 'draw', sixSeven, pilePose(run, 'you-deck', to.width * .52), to);
  run.show(next);
  focusCard(sixSeven);
  status.textContent = 'Đã rút ' + sixSeven.name + '. Bộ còn 29 lá.';
  await Promise.all([hand.settled, fx.landed(run, to, 'draw')]);
}

async function fromHand(run: MotionRun, faceDown: boolean): Promise<void> {
  const source = element('.hand-card.is-ready .mc', stage);
  const from = fx.pose(run, source, Number.parseFloat(source.parentElement!.style.getPropertyValue('--tilt')));
  const zone = summonZone;
  const target = table.place(zone, { card: summonCard, faceDown, defense: faceDown })!;
  const to = fx.pose(run, fieldFace(zone), faceDown ? -90 : 0);
  run.conceal(source.parentElement!);
  run.conceal(target);
  const kind = faceDown ? 'set' : 'summon';
  cue(run, kind);
  await fx.transfer(run, kind, summonCard, from, to);
  const hand = displayHand(run, startingHand.filter(card => card !== summonCard));
  table.getZone(zone).classList.remove('is-summon-zone');
  run.show(target);
  if (!faceDown) focusCard(summonCard);
  status.textContent = faceDown ? 'Một quái được đặt úp ở ô Quái 1.' : summonCard.name + ' đã vào ô Quái 1.';
  await Promise.all([hand.settled, fx.landed(run, to, kind)]);
}

async function reveal(run: MotionRun): Promise<void> {
  const zone = 'you-monster-1';
  table.getZone(zone).classList.remove('is-summon-zone');
  table.displayHand(startingHand.filter(card => card !== summonCard));
  table.place(zone, { card: summonCard, faceDown: true, defense: true });
  const from = fx.pose(run, fieldFace(zone), -90);
  const target = table.place(zone, { card: summonCard })!;
  const to = fx.pose(run, fieldFace(zone));
  run.conceal(target);
  cue(run, 'flip');
  await fx.flip(run, summonCard, from, to);
  run.show(target);
  focusCard(summonCard);
  status.textContent = summonCard.name + ' đã lật ngửa ở thế tấn công.';
}

async function special(run: MotionRun): Promise<void> {
  const zone = 'you-monster-2';
  const target = table.place(zone, { card: destroyTarget })!;
  const to = fx.pose(run, fieldFace(zone));
  run.conceal(target);
  table.addToPile('you-grave', -1);
  cue(run, 'special');
  await fx.transfer(run, 'special', destroyTarget, pilePose(run, 'you-grave', to.width * .6), to);
  run.show(target);
  focusCard(destroyTarget);
  status.textContent = destroyTarget.name + ' trở lại sân từ Mộ.';
  await fx.landed(run, to, 'special');
}

async function extra(run: MotionRun, kind: SummonSigil, name: string): Promise<void> {
  const { inputs, outputs } = summonDemos[kind];
  const scaleZones = ['you-spell-1', 'you-spell-5'];
  const scales = kind === 'pendulum' ? scaleCards.map((card, index) => {
    const zone = scaleZones[index];
    const value = card.pendulumScale!;
    table.place(zone, { card, scale: value });
    return { from: run.point(table.getZone(zone)), value };
  }) : [];
  if (kind === 'pendulum') table.displayHand(startingHand.filter(card => card !== summonCard && card.id !== scaleCards[0].id));
  const used = inputs.map(({ zone, card }) => ({ card, zone, holder: table.place(zone, { card })! }));
  const placed = outputs.map(({ card, zone, materials }) => {
    const holder = table.place(zone, { card, materials })!;
    table.getZone(zone).classList.remove('is-summon-zone');
    return { card, zone, holder };
  });
  const props = used.map(({ card, zone }) => ({ card, from: fx.pose(run, fieldFace(zone)) }));
  const arrivals = placed.map(({ card, zone, holder }) => ({ card, holder, to: fx.pose(run, fieldFace(zone)) }));
  for (const { holder } of [...used, ...placed]) run.conceal(holder);
  cue(run, kind);
  await fx.sigilSummon(run, kind, name, run.point(seal), props, arrivals, scales);
  for (const { zone } of inputs) table.place(zone);
  if (kind === 'fusion' || kind === 'synchro' || kind === 'xyz' || kind === 'link') table.addToPile('you-stash', -1);
  if (kind !== 'xyz' && inputs.length) table.addToPile('you-grave', inputs.length);
  for (const { holder } of arrivals) run.show(holder);
  focusCard(arrivals[0].card);
  cue(run, 'summon');
  status.textContent = name + ' · ' + arrivals.map(({ card }) => card.name).join(' và ') + ' đã vào sân.';
  await Promise.all(arrivals.map(({ to }) => fx.landed(run, to, kind)));
}

async function activation(run: MotionRun, spell: boolean): Promise<void> {
  for (const link of links) table.place(link.zone, { card: link.card });
  chainReady = false;
  const zone = spell ? 'rival-spell-4' : 'you-spell-2';
  const card = spell ? chainOne : chainTwo;
  const masked = table.place(zone, { card, faceDown: !spell })!;
  const from = fx.pose(run, fieldFace(zone));
  const shown = spell ? masked : table.place(zone, { card })!;
  const at = fx.pose(run, fieldFace(zone));
  run.conceal(shown);
  if (!spell) {
    cue(run, 'flip');
    await fx.flip(run, card, from, at, 'opponent');
  }
  cue(run, spell ? 'spell' : 'trap');
  await fx.activate(run, card, at);
  run.show(shown);
  focusCard(card);
  status.textContent = (spell ? 'Đã kích hoạt Phép ' : 'Đã kích hoạt Bẫy ') + card.name + '.';
}

const links = [
  { zone: 'rival-spell-4', card: chainOne, grave: 'rival-grave', number: 1 },
  { zone: 'you-spell-2', card: chainTwo, grave: 'you-grave', number: 2 },
] as const;

async function buildChain(run: MotionRun): Promise<void> {
  for (const { zone, card } of links) table.place(zone, { card });
  for (const { zone, card, number } of links) {
    const previous = number === 2 ? run.point(table.getZone(links[0].zone)) : undefined;
    status.textContent = 'Xếp mắt ' + number + ' · ' + card.name + '.';
    cue(run, 'chain');
    await fx.chainMark(run, run.point(table.getZone(zone)), number, false, previous);
    table.place(zone, { card, chain: number });
  }
  highlight();
  status.textContent = 'Chuỗi đã xếp hai mắt. Mắt 2 sẽ giải trước mắt 1.';
}

async function resolveChain(run: MotionRun): Promise<void> {
  for (const { zone, grave, number, card } of [...links].reverse()) {
    run.conceal(element('.chain-number', table.getZone(zone)));
    status.textContent = 'Giải mắt ' + number + ' · ' + card.name + '.';
    cue(run, 'release');
    await fx.chainMark(run, run.point(table.getZone(zone)), number, true);
    table.place(zone);
    table.addToPile(grave);
  }
  chainReady = false;
  status.textContent = 'Chuỗi giải theo thứ tự 2 → 1. Phép bị vô hiệu, cả hai lá vào Mộ.';
}

function showChain(): void {
  element('#chain-cards').replaceChildren(...links.map(({ card, number }) => {
    const item = document.createElement('li');
    const badge = document.createElement('span');
    badge.className = 'chain-number';
    badge.textContent = String(number);
    badge.setAttribute('aria-hidden', 'true');
    const title = document.createElement('strong');
    title.textContent = card.name;
    const detail = document.createElement('span');
    detail.textContent = number === 1 ? 'Đối thủ kích hoạt Phép' : 'Bạn đáp bằng Bẫy phản công';
    item.append(face(card), badge, title, detail);
    return item;
  }));
  chainDialog.showModal();
}

async function lp(run: MotionRun, side: Side, delta: number): Promise<void> {
  const { hud, hp } = players[side];
  const center = run.point(hud);
  const gap = hud.getBoundingClientRect().height / 2 + run.length('space-16');
  const at = { ...center, y: center.y + (side === 'you' ? -gap : gap) };
  const from = life[side];
  const to = Math.max(0, from + delta);
  const track = element('.life-track i', hud);
  cue(run, delta > 0 ? 'gain' : 'loss');
  await Promise.all([
    fx.lifeChange(run, at, to - from, hp, from, to),
    run.play(track, [{ transform: 'scaleX(' + from / maxLP + ')' }, { transform: 'scaleX(' + to / maxLP + ')' }],
      { time: 'event', ease: 'linear' }),
  ]);
  life[side] = to;
  displayLife();
  status.textContent = (side === 'you' ? 'Bạn ' : 'Đối thủ ') + (delta > 0 ? 'hồi ' : 'mất ') +
    Math.abs(delta) + ' LP. Còn ' + to + ' LP.';
}

const damage = attacker.atk! - attackTarget.atk!;
async function hit(run: MotionRun): Promise<void> {
  const card = fieldFace(attackZone);
  const to = fx.pose(run, card);
  run.conceal(card);
  cue(run, 'hit');
  const beats = [fx.impact(run, attackTarget, to, damage), lp(run, 'rival', -damage)];
  run.mark('impact');
  await Promise.all(beats);
  run.show(card);
}

async function attack(run: MotionRun): Promise<void> {
  const card = fieldFace('extra-left');
  const from = fx.pose(run, card);
  const to = run.point(fieldFace(attackZone));
  phase = 3;
  displayPhase();
  status.textContent = attacker.name + ' tấn công ' + attackTarget.name + '.';
  run.conceal(card);
  cue(run, 'attack');
  await fx.lunge(run, attacker, from, to);
  run.show(card);
  await hit(run);
  await remove(run, attackZone, attackTarget, 'rival-grave', 'destroy');
  status.textContent = 'Đối thủ mất ' + damage + ' LP. ' + attackTarget.name + ' vào Mộ.';
}

async function remove(
  run: MotionRun, zone: string, card: CardView, pile: string, kind: 'destroy' | 'grave' | 'banish', angle = 0,
): Promise<void> {
  const source = fieldFace(zone);
  let from = fx.pose(run, source, angle);
  const bury = kind === 'banish' ? 'banish' : 'grave';
  const to = pilePose(run, pile, from.width * .35);
  table.place(zone);
  if (kind === 'destroy') {
    cue(run, 'destroy');
    await fx.shatter(run, card, from);
    from = { ...from, width: from.width * .31, angle: 45 };
  }
  cue(run, bury);
  await fx.transfer(run, bury, card, from, to);
  table.addToPile(pile);
  status.textContent = card.name + (kind === 'banish' ? ' đã vào vùng Loại bỏ.' : ' đã vào Mộ.');
  await fx.landed(run, to, bury, from.width * 2);
}

async function turnCard(run: MotionRun): Promise<void> {
  const zone = 'you-monster-3';
  const from = fx.pose(run, fieldFace(zone));
  const holder = table.place(zone, { card: stanceCard, defense: true })!;
  const to = fx.pose(run, fieldFace(zone), -90);
  run.conceal(holder);
  cue(run, 'position');
  await fx.pivot(run, stanceCard, from, to);
  run.show(holder);
  focusCard(stanceCard);
  status.textContent = stanceCard.name + ' chuyển sang thế phòng thủ.';
}

async function endDuel(run: MotionRun, won: boolean): Promise<void> {
  life[won ? 'rival' : 'you'] = 0;
  displayLife();
  const title = won ? 'Bạn thắng' : 'Bạn thua';
  const detail = won ? 'Đối thủ còn 0 LP.' : 'Bạn còn 0 LP.';
  result.dataset.result = won ? 'win' : 'lose';
  element('#result-title').textContent = title;
  element('#result-detail').textContent = detail;
  cue(run, won ? 'win' : 'lose');
  await fx.finish(run, result, won);
  status.textContent = title + '. ' + detail;
}

const demos: Record<DemoId, (run: MotionRun) => Promise<void>> = {
  draw, summon: run => fromHand(run, false), set: run => fromHand(run, true), flip: reveal, position: turnCard,
  grave: run => remove(run, 'you-monster-3', stanceCard, 'you-grave', 'grave'),
  banish: run => remove(run, 'you-monster-3', stanceCard, 'you-banished', 'banish'),
  special, fusion: run => extra(run, 'fusion', 'Dung hợp'), ritual: run => extra(run, 'ritual', 'Nghi lễ'),
  synchro: run => extra(run, 'synchro', 'Synchro'), xyz: run => extra(run, 'xyz', 'Xyz'),
  pendulum: run => extra(run, 'pendulum', 'Pendulum'), link: run => extra(run, 'link', 'Link'),
  spell: run => activation(run, true), trap: run => activation(run, false),
  'chain-add': buildChain, 'chain-resolve': resolveChain,
  attack, impact: hit, destroy: run => remove(run, 'rival-monster-4', destroyTarget, 'rival-grave', 'destroy', -90),
  'lp-loss': run => lp(run, 'rival', -500), 'lp-gain': run => lp(run, 'you', 800),
  phase: run => changePhase(run, 3), turn: changeTurn, win: run => endDuel(run, true), lose: run => endDuel(run, false),
};

for (const [name, examples] of Object.entries(demoGroups)) {
  const section = document.createElement('section');
  section.className = 'motion-demo-group';
  const heading = document.createElement('h3');
  heading.textContent = name;
  const grid = document.createElement('div');
  grid.className = 'motion-demo-grid';
  for (const [id, label] of Object.entries(examples)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'motion-button';
    button.dataset.demo = id;
    button.textContent = label;
    button.addEventListener('click', () => {
      motionDialog.close();
      void action(demos[id as DemoId], opener, true);
    });
    grid.append(button);
  }
  section.append(heading, grid);
  element('#motion-demos').append(section);
}

function bindAction(button: HTMLButtonElement, run: () => void): void {
  button.addEventListener('click', () => { if (button.getAttribute('aria-disabled') !== 'true') run(); });
}

bindAction(opener, () => motionDialog.showModal());
bindAction(chainButton, showChain);
bindAction(resetButton, resetTable);
phaseButtons.forEach((button, index) => bindAction(button, () => void action(run => changePhase(run, index), button)));
bindAction(endTurn, () => void action(changeTurn, endTurn));
bindAction(normalSummon, () => void action(run => fromHand(run, false), normalSummon));
bindAction(chooseTarget, () => targetDialog.showModal());
bindAction(confirmAttack, () => {
  targetDialog.close();
  void action(attack, chooseTarget);
});
bindAction(resolve, () => {
  chainDialog.close();
  void action(resolveChain, chainButton);
});
skipButton.addEventListener('click', skipMotion);
window.addEventListener('resize', skipMotion);
document.addEventListener('visibilitychange', () => { if (document.hidden) skipMotion(); });
reduced.addEventListener('change', event => { if (event.matches) skipMotion(); });
document.addEventListener('keydown', event => {
  if (current && event.key === 'Escape') {
    event.preventDefault();
    skipMotion();
  }
});
showInspector.addEventListener('change', () => {
  if (showInspector.matches && selected) reading.replaceChildren(cardDetails(selected));
});
resetTable();
