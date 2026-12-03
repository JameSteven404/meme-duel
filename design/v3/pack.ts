import { readingTile, sample } from './cards';

const batches = [
  ['cheems', 'block', 'quay-xe', 'tuyet-doi-dien-anh', 'gigachad'],
  ['toang-roi', 'mat-cuoi', 'tat-thong-bao', 'phong-chat-khoa', 'khong-ai-hoi'],
].map(batch => batch.map(sample));
const scene = document.querySelector<HTMLElement>('#pack-scene')!;
const shell = document.querySelector<HTMLElement>('#sealed-pack')!;
const intro = document.querySelector<HTMLElement>('#pack-intro')!;
const result = document.querySelector<HTMLElement>('#pack-result')!;
const resultTitle = document.querySelector<HTMLElement>('#result-title')!;
const pulls = document.querySelector('#pack-pulls')!;
const button = document.querySelector<HTMLButtonElement>('#open-pack')!;
const dialog = document.querySelector<HTMLDialogElement>('#card-dialog')!;
const status = document.querySelector<HTMLElement>('#pack-status')!;
let batchIndex = 0;
let opening = false;

async function reveal(): Promise<void> {
  if (opening) return;
  const cards = batches[batchIndex % batches.length]!;
  const previousLabel = button.textContent;
  const hadResult = !result.hidden;
  opening = true;
  button.setAttribute('aria-disabled', 'true');
  button.textContent = 'Đang mở pack…';
  delete status.dataset.state;
  status.textContent = 'Đang mở pack.';
  result.hidden = true;
  intro.hidden = false;
  shell.hidden = false;
  scene.classList.remove('pack-is-open');
  scene.classList.add('pack-is-opening');
  try {
    await Promise.allSettled(shell.getAnimations().map(animation => animation.finished));
    const tiles = cards.map(card => {
      const li = document.createElement('li');
      li.append(readingTile(card, dialog).preview);
      return li;
    });
    pulls.replaceChildren(...tiles);
    batchIndex++;
    shell.hidden = true;
    intro.hidden = true;
    scene.classList.add('pack-is-open');
    result.hidden = false;
    status.textContent = 'Đã mở 5 lá.';
    button.textContent = 'Mở pack khác';
    if (document.activeElement === button) resultTitle.focus();
  } catch {
    shell.hidden = hadResult;
    intro.hidden = hadResult;
    result.hidden = !hadResult;
    button.textContent = previousLabel;
    status.dataset.state = 'error';
    status.textContent = 'Không mở được pack. Thử lại.';
  } finally {
    scene.classList.remove('pack-is-opening');
    button.setAttribute('aria-disabled', 'false');
    opening = false;
  }
}

button.addEventListener('click', () => { void reveal(); });
