import '../base.css';
import { renderCard, type CardView, type RenderOpts } from '../../src/ui/card';
import { byId } from '../data/sample-cards';
import {
  setFxConfig, playSummonFx, playCutIn, playFlipFx, playActivateFx, playChainFx, playChainResolveFx, clearChainFx,
  playAttackFx, playDamageFx, playDestroyFx, playBanishFx, playDetachFx, playDrawFx, playTurnFx, playPhaseFx, playDuelStartFx, playResultFx,
} from '../../src/ui/fx';

const $ = (id: string) => document.getElementById(id)!;
// tắt splash ace để xem nhanh (checkbox "Splash quái ace")
const summon: typeof playSummonFx = (k, el, o = {}) => playSummonFx(k, el, ($('opt-cut') as HTMLInputElement).checked ? o : { ...o, cutIn: false });

// lá giả thêm cho cut-in quái Main Deck ≥ 7 sao (Tribute)
const SEP: CardView = { id: 'sep-tong', name: 'Sếp Gọi Lúc 11 Giờ Đêm', kind: 'monster', monsterType: 'effect', level: 8, atk: 3000, def: 2500, attribute: 'dark', race: 'Dân Văn Phòng', tags: ['toang'], text: 'Khi được triệu hồi: mọi lá trên sân phải "xem tin nhắn ngay".' };
const card = (id: string) => (id === SEP.id ? SEP : byId(id));

// ---- dựng sân: mỗi hàng 5 ô
const rows = { oppSt: $('opp-st'), oppMz: $('opp-mz'), mid: $('mid'), meMz: $('me-mz'), meSt: $('me-st') };
const slot = (cls: string) => Object.assign(document.createElement('div'), { className: `slot ${cls}` });
function build(): void {
  rows.oppSt.replaceChildren(...Array.from({ length: 5 }, () => slot('st')));
  rows.oppMz.replaceChildren(...Array.from({ length: 5 }, () => slot('')));
  rows.mid.replaceChildren(slot('scale'), slot('emz'), slot('ghosty'), slot('emz'), slot('scale'));
  rows.meMz.replaceChildren(...Array.from({ length: 5 }, () => slot('')));
  rows.meSt.replaceChildren(...Array.from({ length: 5 }, () => slot('st')));
  $('hand').replaceChildren(...['thi', 'block', 'cheems'].map((id) => renderCard(card(id), { size: 'sm' })));
  $('lpv-me').textContent = '8000'; $('lpv-opp').textContent = '8000';
  clearChainFx();
}
const at = (row: HTMLElement, i: number) => row.children[i] as HTMLElement;
function place(row: HTMLElement, i: number, id: string, o: RenderOpts = {}): HTMLElement {
  const el = renderCard(card(id), { size: 'sm', ...o });
  at(row, i).replaceChildren(el);
  return el;
}
const lp = { me: 8000, opp: 8000 };
async function damage(side: 'me' | 'opp', amount: number): Promise<void> {
  const from = lp[side];
  lp[side] = Math.max(0, from + amount);
  await playDamageFx($(`lp-${side}`), amount, { valueEl: $(`lpv-${side}`), from, to: lp[side] });
}

// ---- kịch bản
type Demo = [group: string, label: string, run: () => Promise<unknown>, main?: boolean];
const DEMOS: Demo[] = [
  ['g-summon', 'Thường', () => summon('normal', place(rows.meMz, 2, 'vo-tri'))],
  ['g-summon', 'Hiến tế', async () => {
    const m = [place(rows.meMz, 1, 'cheems'), place(rows.meMz, 3, 'thi')];
    await pause(); await summon('tribute', place(rows.meMz, 2, 'chan-luon'), { materials: m });
  }],
  ['g-summon', 'Đặc biệt', () => summon('special', place(rows.meMz, 4, 'ai-hoi-q'))],
  ['g-summon', 'Fusion', async () => {
    const m = [place(rows.meMz, 1, 'thi'), place(rows.meMz, 3, 'ai-hoi-q')];
    await pause(); await summon('fusion', place(rows.mid, 1, 'thi-max-cap'), { materials: m, card: card('thi-max-cap') });
  }],
  ['g-summon', 'Ritual', async () => {
    const m = [place(rows.meMz, 1, 'cheems'), place(rows.meMz, 3, 'phong-an-dau'), place(rows.meSt, 2, 'le-cung-deadline')];
    await pause(); await playActivateFx(m[2]!);
    await summon('ritual', place(rows.meMz, 2, 'cot-song'), { materials: m, card: card('cot-song') });
  }],
  ['g-summon', 'Synchro', async () => {
    const m = [place(rows.meMz, 0, 'toang-roi'), place(rows.meMz, 1, 'cheems'), place(rows.meMz, 3, 'phong-an-dau')];
    await pause(); await summon('synchro', place(rows.mid, 1, 'toang-toan-tap'), { materials: m, tunerLevel: 2, card: card('toang-toan-tap') });
  }],
  ['g-summon', 'Xyz', async () => {
    const m = [place(rows.meMz, 1, 'hoi-gi-noi-nay'), place(rows.meMz, 3, 'vo-tri')];
    await pause(); await summon('xyz', place(rows.mid, 3, 'gigachad', { materials: 2 }), { materials: m, card: card('gigachad') });
  }],
  ['g-summon', 'Pendulum', async () => {
    const sL = place(rows.mid, 0, 'quay-xe'), sR = place(rows.mid, 4, 'uno-reverse');
    await pause();
    const t = [place(rows.meMz, 0, 'thi'), place(rows.meMz, 2, 'ai-hoi-q'), place(rows.meMz, 4, 'chan-luon')];
    await summon('pendulum', t[0]!, { targets: t.slice(1), scales: [sL, sR], cutIn: false });
  }],
  ['g-summon', 'Link', async () => {
    const m = [place(rows.meMz, 0, 'thi'), place(rows.meMz, 1, 'cheems'), place(rows.meMz, 3, 'vo-tri')];
    await pause(); await summon('link', place(rows.mid, 1, 'hoi-dong-kah'), { materials: m, card: card('hoi-dong-kah') });
  }],
  ['g-cut', 'Hiến tế 8 sao + cut-in', async () => {
    const m = [place(rows.meMz, 1, 'cheems'), place(rows.meMz, 3, 'thi')];
    await pause(); await summon('tribute', place(rows.meMz, 2, SEP.id), { materials: m, card: SEP });
  }],
  ['g-cut', 'Synchro 10 sao', async () => {
    const m = [place(rows.meMz, 0, 'toang-roi'), place(rows.meMz, 1, 'chan-luon'), place(rows.meMz, 3, 'cheems')];
    await pause(); await summon('synchro', place(rows.mid, 3, 'deadline-vo-tan'), { materials: m, tunerLevel: 2, card: card('deadline-vo-tan') });
  }],
  ['g-cut', 'Chỉ cut-in', () => playCutIn(place(rows.meMz, 2, 'thi-cuoi'), { card: card('thi-cuoi') }, 'fusion')],
  ['g-play', 'Lật lá', async () => {
    const el = place(rows.meMz, 2, 'cheems', { faceDown: true, position: 'def' });
    await pause(); await playFlipFx(el, { reveal: () => place(rows.meMz, 2, 'cheems', { position: 'def' }) });
  }],
  ['g-play', 'Phép', async () => {
    const el = place(rows.meSt, 1, 'block', { faceDown: true });
    await pause();
    const up = await playFlipFx(el, { reveal: () => place(rows.meSt, 1, 'block') });
    await playActivateFx(up, { type: 'quickplay' });
  }],
  ['g-play', 'Bẫy', async () => {
    const el = place(rows.oppSt, 2, 'doi-trang-thay-den', { faceDown: true });
    await pause();
    const up = await playFlipFx(el, { reveal: () => place(rows.oppSt, 2, 'doi-trang-thay-den') });
    await playActivateFx(up, { type: 'trap' });
  }],
  ['g-play', 'Chain 3 link', async () => {
    const a = place(rows.meSt, 1, 'block'), b = place(rows.oppSt, 2, 'ai-hoi-trap'), c = place(rows.meSt, 3, 'tat-thong-bao');
    await pause();
    await playActivateFx(a, { type: 'quickplay' }); await playChainFx(a, 1);
    await playActivateFx(b, { type: 'counter' }); await playChainFx(b, 2);
    await playActivateFx(c, { type: 'trap' }); await playChainFx(c, 3, { waiting: true });
    await pause(900);
    for (const n of [3, 2, 1]) { await playChainResolveFx(n); await pause(150); }
  }],
  ['g-play', 'Tấn công', async () => {
    const atk = place(rows.meMz, 2, 'gigachad', { materials: 2 }), def = place(rows.oppMz, 2, 'thi');
    await pause();
    await playAttackFx(atk, def);
    await playDestroyFx(def);
    await damage('opp', -1100);
  }],
  ['g-play', 'Tấn công trực tiếp', async () => {
    const atk = place(rows.meMz, 3, 'deadline-vo-tan');
    await pause();
    await playAttackFx(atk, $('lp-opp'), { direct: true });
    await damage('opp', -3000);
  }],
  ['g-play', 'Đối thủ đánh', async () => {
    const atk = place(rows.oppMz, 1, 'toang-toan-tap'), def = place(rows.meMz, 1, 'vo-tri');
    await pause();
    await playAttackFx(atk, def);
    await playDestroyFx(def);
    await damage('me', -1000);
  }],
  ['g-play', 'Phá huỷ', async () => { const el = place(rows.meMz, 2, 'chan-luon'); await pause(); await playDestroyFx(el); }],
  ['g-play', 'Loại bỏ', async () => { const el = place(rows.oppMz, 3, 'ai-hoi-q'); await pause(); await playBanishFx(el); }],
  ['g-play', 'Tháo nguyên liệu Xyz', async () => {
    const el = place(rows.mid, 3, 'gigachad', { materials: 2 });
    await pause(); await playActivateFx(el, { type: 'monster' }); await playDetachFx(el);
  }],
  ['g-play', 'Mất LP', () => damage('me', -1200)],
  ['g-play', 'Mất LP lớn', () => damage('opp', -3500)],
  ['g-play', 'Hồi LP', () => damage('me', 1000)],
  ['g-play', 'Rút 2 lá', async () => {
    const hand = $('hand');
    const news = ['gigachad', 'tuyet-doi-dien-anh'].map((id) => renderCard(card(id), { size: 'sm' }));
    hand.append(...news);
    await playDrawFx($('deck-me'), news);
  }],
  ['g-flow', 'DUEL!', () => playDuelStartFx({ me: 'Bạn', opp: 'Bot Cạn Lời' })],
  ['g-flow', 'Lượt của bạn', () => playTurnFx('me', { turn: 3 })],
  ['g-flow', 'Lượt đối thủ', () => playTurnFx('opp', { turn: 4 })],
  ['g-flow', 'Đổi pha', () => playPhaseFx('Pha Chiến đấu')],
  ['g-flow', 'Thắng', async () => { const el = await playResultFx('win'); await closeOnClick(el); }],
  ['g-flow', 'Thua', async () => { const el = await playResultFx('lose'); await closeOnClick(el); }],
  ['g-all', 'Chạy hết', async () => {
    for (const d of DEMOS) {
      if (d[0] === 'g-all' || d[1] === 'Thắng' || d[1] === 'Thua' || d[1] === 'Chỉ cut-in') continue;
      build(); await d[2](); await pause(500);
    }
  }, true],
];

function pause(ms = 350): Promise<void> { return new Promise((r) => setTimeout(r, ms)); }
function closeOnClick(el: HTMLElement): Promise<void> {
  const hint = Object.assign(document.createElement('div'), { textContent: 'bấm để đóng' });
  hint.style.cssText = 'position:absolute;bottom:12vh;left:0;right:0;text-align:center;color:var(--md-color-text);font:var(--md-font-label);opacity:.75';
  el.append(hint);
  return new Promise((r) => el.addEventListener('click', () => { el.remove(); r(); }, { once: true }));
}

let busy = false;
for (const [group, label, run, main] of DEMOS) {
  const b = document.createElement('button');
  b.textContent = label;
  b.className = main ? 'btn btn--primary' : 'btn';
  b.onclick = async () => {
    if (busy) return;
    busy = true;
    document.querySelectorAll<HTMLButtonElement>('.ctrl button').forEach((x) => (x.disabled = true));
    if (group !== 'g-flow' || label === 'DUEL!') build();
    try { await run(); } finally {
      busy = false;
      document.querySelectorAll<HTMLButtonElement>('.ctrl button').forEach((x) => (x.disabled = false));
    }
  };
  $(group).append(b);
}

// ---- tuỳ chọn
const opt = (id: string) => $(id) as HTMLInputElement & HTMLSelectElement;
const sync = () => setFxConfig({
  meme: opt('opt-meme').checked,
  enabled: opt('opt-on').checked,
  speed: Number(opt('opt-speed').value),
  reducedMotion: opt('opt-rm').value as 'auto' | 'always' | 'never',
  quality: opt('opt-q').value as 'auto' | 'high' | 'low',
  shakeTarget: $('arena'),
  stage: $('arena'),
});
for (const id of ['opt-meme', 'opt-on', 'opt-speed', 'opt-rm', 'opt-q']) $(id).addEventListener('change', sync);
const q = new URLSearchParams(location.search);
if (q.has('meme')) opt('opt-meme').checked = true;
// ?speed=0.5&rm=never&nocut: giữ tuỳ chọn qua lần tải lại (tiện chụp ảnh / thử)
if (q.get('speed')) opt('opt-speed').value = q.get('speed')!;
if (q.get('rm')) opt('opt-rm').value = q.get('rm')!;
if (q.get('q')) opt('opt-q').value = q.get('q')!;
if (q.has('nocut')) opt('opt-cut').checked = false;
sync();
build();
// ?play=Tên-nút: tự bấm (để chụp ảnh / thử)
/** Bấm nút theo tên, đợi nút rảnh nếu đang diễn. */
const press = async (label: string): Promise<void> => {
  const btn = () => Array.from(document.querySelectorAll<HTMLButtonElement>('.ctrl button')).find((b) => b.textContent === label);
  while (btn()?.disabled) await pause(100);
  btn()?.click();
};
(window as unknown as { fxPress: typeof press }).fxPress = press;
const auto = q.get('play');
if (auto) setTimeout(() => void press(auto), 600);

// ---- đo khung hình: fps hiện tại + khung chậm nhất của lần diễn gần nhất (cũng có ở window.fxStats)
const meter = $('fps');
let frames: number[] = [], lastT = performance.now();
const stats = { fps: 0, worstMs: 0, over33: 0, frames: 0 };
(window as unknown as { fxStats: typeof stats }).fxStats = stats;
const tick = (now: number) => {
  const dt = now - lastT; lastT = now;
  if (busy) { frames.push(dt); stats.worstMs = Math.max(stats.worstMs, dt); if (dt > 33) stats.over33++; stats.frames++; }
  if (frames.length >= 30) { stats.fps = Math.round(1000 / (frames.slice(-30).reduce((a, b) => a + b, 0) / 30)); frames = frames.slice(-30); }
  meter.textContent = `${stats.fps || '–'} fps · chậm nhất ${Math.round(stats.worstMs)} ms · ${stats.over33} khung > 33 ms`;
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick);
document.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.ctrl button')) Object.assign(stats, { worstMs: 0, over33: 0, frames: 0 }); }, true);

// ---- chụp ảnh: fxSnap('Tấn công', '.fx-impact', 80) bấm nút, đóng băng mọi hoạt ảnh lúc selector xuất hiện,
// rồi tua tới `ms` sau khi phần tử đó bắt đầu diễn. fxStep(ms) tua tiếp, fxThaw() cho chạy lại.
// (Đồng hồ hoạt ảnh không phụ thuộc requestAnimationFrame bị bóp khi tab ẩn, nên ảnh luôn đúng khung.)
let frozen: Animation[] = [];
const fxThaw = () => { frozen.forEach((a) => a.play()); frozen = []; };
const fxStep = (ms: number) => frozen.forEach((a) => { a.currentTime = Math.max(0, Number(a.currentTime) + ms); });
const fxSnap = (label: string, sel: string, ms = 0) => new Promise<number | string>((res) => {
  fxThaw();
  // bỏ qua phần tử còn sót từ lần diễn trước: chỉ bắt phần tử mới sinh sau khi bấm
  const old = new Set(document.querySelectorAll(sel));
  void press(label); const t0 = performance.now();
  const chk = () => {
    const el = [...document.querySelectorAll(sel)].find((x) => !old.has(x));
    if (!el) { if (performance.now() - t0 > 10000) res('timeout'); else requestAnimationFrame(chk); return; }
    frozen = document.getAnimations().filter((a) => a.playState === 'running');
    frozen.forEach((a) => a.pause());
    const ref = (el.closest('.fx-a') ?? el).getAnimations()[0];
    fxStep(ref ? ms - Number(ref.currentTime) : 0);
    res(frozen.length);
  };
  chk();
});
Object.assign(window, { fxSnap, fxStep, fxThaw });

// ---- đo tải luồng chính mỗi khung: từ đầu requestAnimationFrame tới khi trình duyệt vẽ xong khung đó
// (MessageChannel chạy ngay sau bước render). Không phụ thuộc tab bị ẩn / bị bóp nhịp rAF.
// fxBench(['Synchro', 'Tấn công']) → { Synchro: { frames, p95, worst, over16 }, … }
const fxBench = async (labels: string[]) => {
  const out: Record<string, { frames: number; p95: number; worst: number; over16: number }> = {};
  for (const label of labels) {
    const costs: number[] = [];
    let on = true;
    const ch = new MessageChannel();
    let t0 = 0;
    ch.port1.onmessage = () => { costs.push(performance.now() - t0); };
    const loop = () => { if (!on) return; t0 = performance.now(); ch.port2.postMessage(0); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    await press(label);
    await pause(150);
    const btn = () => Array.from(document.querySelectorAll<HTMLButtonElement>('.ctrl button')).find((b) => b.textContent === label);
    while (btn()?.disabled) await pause(100);
    on = false;
    const s = [...costs].sort((a, b) => a - b);
    out[label] = { frames: s.length, p95: +(s[Math.floor(s.length * 0.95)] ?? 0).toFixed(1), worst: +(s[s.length - 1] ?? 0).toFixed(1), over16: s.filter((x) => x > 16).length };
  }
  return out;
};
Object.assign(window, { fxBench });
