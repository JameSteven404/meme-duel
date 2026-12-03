import { readingButton, sample } from './cards';

const batches = [
  ['cheems', 'block', 'quay-xe', 'tuyet-doi-dien-anh', 'gigachad'],
  ['toang-roi', 'mat-cuoi', 'tat-thong-bao', 'phong-chat-khoa', 'khong-ai-hoi'],
].map(batch => batch.map(sample));
const scene = document.querySelector<HTMLElement>('#pack-scene')!;
const shell = document.querySelector<HTMLElement>('#sealed-pack')!;
const intro = document.querySelector<HTMLElement>('#pack-intro')!;
const result = document.querySelector<HTMLElement>('#pack-result')!;
const pulls = document.querySelector('#pack-pulls')!;
const button = document.querySelector<HTMLButtonElement>('#open-pack')!;
const dialog = document.querySelector<HTMLDialogElement>('#card-dialog')!;
const status = document.querySelector('#pack-status')!;
let batchIndex = 0;
let opening = false;

async function reveal(): Promise<void> {
  if (opening) return;
  const cards = batches[batchIndex % batches.length]!;
  batchIndex++;
  opening = true;
  button.setAttribute('aria-disabled', 'true');
  status.textContent = 'Đang mở niêm phong.';
  result.hidden = true;
  intro.hidden = false;
  shell.hidden = false;
  scene.classList.remove('pack-is-open');
  try {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await shell.animate([
        { transform: 'translateY(0) scale(1)', opacity: 1 },
        { transform: 'translateY(-8px) scale(1.06)', opacity: 1, offset: .44 },
        { transform: 'translateY(-32px) scale(.9)', opacity: .05 },
      ], { duration: 470, easing: 'cubic-bezier(.2,.75,.3,1)' }).finished;
    }
    const tiles = cards.map((card, index) => {
      const li = document.createElement('li');
      li.style.setProperty('--stagger', index * 74 + 'ms');
      li.append(readingButton(card, dialog));
      return li;
    });
    pulls.replaceChildren(...tiles);
    shell.hidden = true;
    intro.hidden = true;
    scene.classList.add('pack-is-open');
    result.hidden = false;
    status.textContent = 'Đã mở 5 lá.';
    button.textContent = 'Mở pack khác';
  } finally {
    button.setAttribute('aria-disabled', 'false');
    opening = false;
  }
}

button.addEventListener('click', () => { void reveal(); });
