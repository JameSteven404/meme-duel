import type { BrowserResult } from './browser-worker.ts';

function element(id: string): HTMLElement {
  const node = document.getElementById(id);
  if (!node) throw new Error('Missing element ' + id);
  return node;
}

const status = element('status');
const worker = new Worker(new URL('./browser-worker.ts', import.meta.url), { type: 'module' });
worker.addEventListener('message', ({ data }: MessageEvent<BrowserResult | { error: string }>) => {
  worker.terminate();
  if ('error' in data) {
    status.textContent = 'Lỗi khi chạy ván mẫu dựa trên ocgcore · ' + data.error;
    status.dataset.state = 'error';
    return;
  }
  element('winner').textContent = data.deckNames[data.winner];
  element('lp').textContent = data.lp.join(' / ');
  element('turns').textContent = String(data.turns);
  element('seed').textContent = String(data.seed);
  element('load').textContent = data.loadMs.toFixed(2) + ' ms';
  element('duration').textContent = data.elapsedMs.toFixed(2) + ' ms';
  element('median').textContent = data.medianMs.toFixed(2) + ' ms';
  element('result').hidden = false;
  status.textContent = 'Ván mẫu đã kết thúc.';
  status.dataset.state = 'done';
  status.dataset.result = JSON.stringify(data);
});
worker.addEventListener('error', (event) => {
  worker.terminate();
  status.textContent = 'Web Worker gặp lỗi · ' + event.message;
  status.dataset.state = 'error';
});
