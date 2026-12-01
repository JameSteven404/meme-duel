import './open.css';
import { renderCard, fitCards } from '../card';
import type { GachaCard, Rarity } from './catalog';
import type { PackDef, Pull } from './gacha';
import { enableTilt, renderFinishCard } from './finish';
import { FINISH_LABEL } from './gacha';

const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const RANK: Record<Rarity, number> = { N: 0, R: 1, SR: 2, UR: 3 };

/** Gói bài: mặt tiền là lá nổi bật nhất của pack. Dùng ở màn chọn pack và màn mở. */
export function renderPack(pack: PackDef, featured?: GachaCard): HTMLElement {
  const el = document.createElement('div');
  el.className = 'gp';
  el.style.setProperty('--hue', String(pack.hue));
  el.innerHTML = `<div class="gp-body"><b class="gp-logo">MEME DUEL</b><div class="gp-face"></div><span class="gp-name">${esc(pack.name)}</span></div><div class="gp-top"></div><i class="gp-cut"></i>`;
  const face = el.querySelector('.gp-face')!;
  // có ảnh meme thì in ảnh lên gói như bìa booster; chưa có ảnh thì in cả lá nhỏ
  if (featured?.image) {
    face.innerHTML = `<div class="gp-art"><img src="${esc(featured.image)}" alt="" draggable="false" onerror="this.parentElement.remove()"><i></i></div>`;
  } else if (featured) face.append(renderCard(featured, { size: 'sm' }));
  return el;
}

/** Bắn hạt (kim tuyến / tia) từ tâm phần tử `at`, vẽ trong `layer`. Không có hạt khi giảm chuyển động. */
function sparks(layer: HTMLElement, at: HTMLElement, colors: string[], n: number, spread = 160) {
  if (reduce()) return;
  const lr = layer.getBoundingClientRect();
  const r = at.getBoundingClientRect();
  const x0 = r.left + r.width / 2 - lr.left;
  const y0 = r.top + r.height / 2 - lr.top;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = 'go-spark';
    const size = 3 + Math.random() * 6;
    p.style.cssText = `left:${x0}px;top:${y0}px;width:${size}px;height:${size * (Math.random() < 0.5 ? 1 : 2.4)}px;background:${colors[i % colors.length]}`;
    layer.append(p);
    const a = Math.random() * Math.PI * 2;
    const d = spread * (0.4 + Math.random() * 0.8);
    p.animate(
      [{ transform: 'translate(-50%,-50%) scale(1) rotate(0)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 40}px)) scale(.4) rotate(${Math.random() * 720}deg)`, opacity: 0 }],
      { duration: 700 + Math.random() * 600, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' },
    ).finished.then(() => p.remove());
  }
}
const GOLD = ['#fff7d6', '#ffd36a', '#f0a92a', '#fff'];
const RAINBOW = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#b5179e', '#fff'];

export function renderBack(r: Rarity): HTMLElement {
  const el = document.createElement('div');
  el.className = `cb cb--${r === 'UR' || r === 'SR' ? r : 'N'}`;
  return el;
}

/**
 * Hoạt ảnh mở pack đầy đủ, theo 3 tầng báo hiệu của Master Duel (RESEARCH.md mục 3):
 * hào quang gói (vàng = SR, cầu vồng = UR, có thể "nâng cấp" giữa chừng) → xé gói → lá bay ra úp,
 * lưng lá báo bậc → lật từng lá (UR rung rồi lật chậm, có tia sáng; lá có finish xoay thêm 1 vòng).
 * Trả về khi người chơi bấm "Xong" hoặc "Mở tiếp" (giá trị: 'again' | 'done').
 */
export function playOpening(pack: PackDef, featured: GachaCard | undefined, pulls: Pull[], canAgain: () => boolean): Promise<'again' | 'done'> {
  return new Promise((resolve) => {
    const best = Math.max(...pulls.map((p) => RANK[p.card.rarity]));
    const root = document.createElement('div');
    root.className = 'go';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', `Mở ${pack.name}`);
    root.innerHTML = `
      <div class="go-head"><b class="meme-title" style="font-size:22px">${esc(pack.name)}</b><button class="btn btn--ghost" data-act="skip">Bỏ qua ⏭</button></div>
      <div class="go-stage"></div>
      <div class="go-foot"><p class="go-hint">Vuốt ngang mép trên gói để xé · hoặc bấm vào gói</p></div>
      <i class="go-flash"></i>`;
    document.body.append(root);
    const stage = root.querySelector<HTMLElement>('.go-stage')!;
    const foot = root.querySelector<HTMLElement>('.go-foot')!;
    const flash = (o = 0.9, ms = 450) => root.querySelector('.go-flash')!.animate([{ opacity: o }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });
    let skipped = false;

    // ── 1. Gói + hào quang (có 35% "nâng cấp" muộn để tạo hồi hộp) ──
    const gp = renderPack(pack, featured);
    stage.append(gp);
    gp.animate([{ transform: 'translateY(40px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,1.3,.5,1)' });
    const aura = (lv: number) => {
      gp.classList.toggle('gp--aura-gold', lv === 2);
      gp.classList.toggle('gp--aura-rainbow', lv === 3);
    };
    const late = best >= 2 && Math.random() < 0.35;
    aura(late ? best - 1 : best);
    if (late) setTimeout(() => { if (!torn) { aura(best); flash(0.5, 350); gp.animate([{ transform: 'scale(1.08)' }, { transform: 'none' }], 350); } }, 1100);

    // ── 2. Xé: kéo ngang ≥55% bề rộng, hoặc bấm ──
    let torn = false;
    let startX: number | null = null;
    let moved = false;
    gp.addEventListener('pointerdown', (e) => { startX = e.clientX; moved = false; gp.setPointerCapture(e.pointerId); });
    gp.addEventListener('pointermove', (e) => {
      if (startX === null || torn) return;
      const p = Math.min(1, Math.abs(e.clientX - startX) / gp.offsetWidth);
      if (p > 0.05) moved = true;
      gp.style.setProperty('--tear', String(p));
      if (p > 0.55) tear();
    });
    gp.addEventListener('pointerup', () => { if (!moved) tear(); else if (!torn) gp.style.setProperty('--tear', '0'); startX = null; });

    async function tear() {
      if (torn) return;
      torn = true;
      gp.style.setProperty('--tear', '1');
      const top = gp.querySelector<HTMLElement>('.gp-top')!;
      top.animate([{ transform: 'none' }, { transform: 'translate(60%, -160%) rotate(28deg)', opacity: 0 }], { duration: 500, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' });
      gp.classList.add('is-torn');
      flash(best === 3 ? 1 : 0.6);
      if (!skipped) sparks(root, top, best === 3 ? RAINBOW : best === 2 ? GOLD : ['#fff', '#cfe9ee', '#9fd8e0'], best >= 2 ? 40 : 18, 220);
      await wait(skipped ? 0 : 380);
      gp.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(55%) scale(.9)', opacity: 0 }], { duration: 420, easing: 'ease-in', fill: 'forwards' });
      await wait(skipped ? 0 : 300);
      deal();
    }

    // ── 3. Lá bay ra úp, lưng lá báo bậc ──
    const cells: HTMLElement[] = [];
    function deal() {
      gp.remove();
      const grid = document.createElement('div');
      grid.className = 'go-grid';
      stage.append(grid);
      pulls.forEach((p, i) => {
        const cell = document.createElement('div');
        cell.className = `gf gf--${p.card.rarity}`;
        cell.tabIndex = 0;
        cell.setAttribute('role', 'button');
        cell.setAttribute('aria-label', `Lá ${i + 1}, lưng ${p.card.rarity === 'UR' ? 'xanh tím' : p.card.rarity === 'SR' ? 'vàng' : 'thường'}. Bấm để lật`);
        const inner = document.createElement('div');
        inner.className = 'gf-in';
        const back = renderBack(p.card.rarity);
        back.classList.add('gf-back');
        const front = document.createElement('div');
        front.className = 'gf-front';
        front.append(renderFinishCard(p.card, p.finish, 'md'));
        inner.append(back, front);
        cell.append(inner);
        if (p.isNew) cell.insertAdjacentHTML('beforeend', '<b class="gf-new">MỚI</b>');
        if (p.card.rarity === 'UR') cell.insertAdjacentHTML('afterbegin', '<i class="gf-burst"></i>');
        cell.addEventListener('click', () => flip(i));
        cell.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(i); } });
        grid.append(cell);
        cells.push(cell);
      });
      // bay từ tâm gói ra vị trí
      const gr = grid.getBoundingClientRect();
      cells.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        const dx = gr.left + gr.width / 2 - (r.left + r.width / 2);
        const dy = gr.top + gr.height / 2 - (r.top + r.height / 2);
        c.animate([{ transform: `translate(${dx}px, ${dy}px) scale(.3) rotate(${(i - 3.5) * 8}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: skipped || reduce() ? 1 : 520, delay: skipped ? 0 : i * 70, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'backwards' });
      });
      setFoot(`<p class="go-hint">Lưng vàng = SR · xanh tím = UR. Bấm từng lá để lật.</p><button class="btn btn--primary" data-act="all">Lật tất cả</button>`);
      if (skipped) flipAll(true);
    }

    // ── 4. Lật ──
    const flipped = new Set<number>();
    async function flip(i: number, fast = false) {
      if (flipped.has(i)) return;
      flipped.add(i);
      const c = cells[i]!;
      const p = pulls[i]!;
      if (p.card.rarity === 'UR' && !fast && !reduce()) {
        c.classList.add('is-charging');
        await wait(650);
        c.classList.remove('is-charging');
        flash(0.85, 600);
        c.querySelector('.gf-burst')?.animate(
          [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.2) rotate(0)' }, { opacity: 1, offset: .3 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.2) rotate(40deg)' }],
          { duration: 1300, easing: 'ease-out' });
      }
      c.classList.add('is-flipped');
      fitCards(c);
      c.setAttribute('aria-label', `${p.card.name}, ${p.card.rarity}`);
      if (p.finish !== 'base' && !fast && !reduce()) setTimeout(() => c.classList.add('is-spin'), p.card.rarity === 'UR' ? 1100 : 550);
      if (!fast && RANK[p.card.rarity] >= 2) setTimeout(() => sparks(root, c, p.card.rarity === 'UR' ? RAINBOW : GOLD, p.card.rarity === 'UR' ? 36 : 20), p.card.rarity === 'UR' ? 500 : 250);
      if (p.card.rarity === 'UR' && !fast) { await wait(reduce() ? 300 : 900); await spotlight(p); }
      if (flipped.size === pulls.length) done();
    }

    /** UR: phóng to lá ra giữa màn, nền tia sáng, chạm để cất. Khoảnh khắc "ra hàng" của mỗi lần mở. */
    function spotlight(p: Pull): Promise<void> {
      return new Promise((res) => {
        const ov = document.createElement('div');
        ov.className = 'go-spot';
        ov.innerHTML = `<i class="go-rays"></i><div class="go-spot-card"></div>
          <div class="go-spot-cap"><b class="gc-badge gc-badge--UR">UR</b> <b class="meme-title">${esc(p.card.name)}</b>${p.finish !== 'base' ? ` <span>· ${esc(FINISH_LABEL[p.finish])}</span>` : ''}${p.isNew ? ' <span class="go-spot-new">MỚI</span>' : ''}</div>
          <p class="go-hint">Chạm để tiếp tục</p>`;
        ov.querySelector('.go-spot-card')!.append(renderFinishCard(p.card, p.finish, 'lg', false));
        root.append(ov);
        fitCards(ov);
        enableTilt(ov);
        sparks(ov, ov.querySelector('.go-spot-card')!, RAINBOW, 50, 320);
        const close = () => {
          clearTimeout(t);
          ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished.then(() => { ov.remove(); res(); });
        };
        const t = setTimeout(close, skipped ? 0 : 4500);
        ov.addEventListener('click', close, { once: true });
      });
    }
    async function flipAll(fast = false) {
      for (let i = 0; i < pulls.length; i++) {
        if (flipped.has(i)) continue;
        // UR vẫn diễn đủ khi bấm "Lật tất cả" — đó là khoảnh khắc đáng xem
        const ur = pulls[i]!.card.rarity === 'UR';
        const f = flip(i, fast && !ur);
        if (ur && !fast) await f;
        else if (!fast) await wait(120);
      }
    }

    // ── 5. Tổng kết ──
    function done() {
      const n = pulls.filter((p) => p.isNew).length;
      setFoot(`<p class="go-hint">${n} lá mới · ${pulls.filter((p) => p.finish !== 'base').length} lá có finish</p>
        <button class="btn" data-act="done">Xong</button>${canAgain() ? '<button class="btn btn--primary" data-act="again">Mở tiếp</button>' : ''}`);
    }
    function setFoot(html: string) { foot.innerHTML = html; }

    root.addEventListener('click', (e) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
      if (act === 'all') flipAll();
      if (act === 'skip') { skipped = true; if (!torn) tear(); else if (cells.length) flipAll(true); }
      if (act === 'done' || act === 'again') { root.remove(); resolve(act); }
    });
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && flipped.size === pulls.length) { root.remove(); resolve('done'); } });
  });
}
