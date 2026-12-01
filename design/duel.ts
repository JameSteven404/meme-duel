// Mockup màn Trận đấu. State giả, thao tác giả — chỉ để thử bố cục và luồng click.
// Khi nối engine: thay `state` bằng góc nhìn đã lọc từ engine, thay các nhánh trong `act()` bằng gửi `Action`,
// và mở prompt theo `state.prompt` thay vì nút "Mockup".
import { mountNav, h } from './shared';
import './duel.css';
import { renderCard, type CardView, type RenderOpts } from '../src/ui/card';
import { byId } from './data/sample-cards';

mountNav();

type Who = 'me' | 'opp';
interface Slot { id: string; faceDown?: boolean; position?: 'atk' | 'def'; atk?: number; materials?: number; counters?: number }
interface Side {
  name: string;
  lp: number;
  mmz: (Slot | null)[];
  st: (Slot | null)[];
  field: Slot | null;
  gy: string[];
  banished: string[];
  deck: number;
  extra: string[];
  hand: string[]; // đối thủ: chỉ dùng độ dài
}

function initialState() {
  return {
    turn: 5,
    phase: 2,
    emz: [
      { owner: 'opp' as Who, slot: { id: 'khong-ai-hoi' } as Slot },
      { owner: 'me' as Who, slot: { id: 'seen-9-gio' } as Slot },
    ] as ({ owner: Who; slot: Slot } | null)[],
    me: {
      name: 'Bạn',
      lp: 3200,
      mmz: [{ id: 'thi', atk: 3000 }, { id: 'mat-cuoi' }, null, { id: 'cheems', faceDown: true, position: 'def' }, { id: 'toang-roi', position: 'def' }],
      st: [{ id: 'quay-xe' }, { id: 'tat-thong-bao', faceDown: true }, { id: 'cuoi-trong-dau-kho', counters: 2 }, null, { id: 'uno-reverse' }],
      field: null,
      gy: ['vo-tri', 'tuyet-doi-dien-anh', 'chan-luon'],
      banished: ['hoi-gi-noi-nay'],
      deck: 27,
      extra: ['thi-max-cap', 'thi-cuoi', 'toang-toan-tap', 'quay-xe-180', 'gigachad', 'hoi-dong-kah'],
      hand: ['block', 'ai-hoi-trap', 'cot-song', 'le-cung-deadline', 'sau-bay'],
    } as Side,
    opp: {
      name: 'Thằng bạn',
      lp: 6100,
      mmz: [{ id: 'dong-nhu-kien', materials: 2, atk: 2800 }, { id: 'gigachad' }, null, { id: 'ai-hoi-q', faceDown: true, position: 'def' }, { id: 'chan-luon' }],
      st: [null, { id: 'doi-trang-thay-den', faceDown: true }, { id: 'ai-hoi-trap', faceDown: true }, null, null],
      field: { id: 'phong-chat-khoa' },
      gy: ['hoi-gi-noi-nay', 'block'],
      banished: [],
      deck: 30,
      extra: ['x', 'x', 'x', 'x', 'x', 'x', 'x', 'x'],
      hand: ['x', 'x', 'x', 'x'],
    } as Side,
    chain: [] as { id: string; who: Who }[],
    log: [
      'Lượt 5 bắt đầu. Bạn bốc 1 lá.',
      'Bạn triệu hồi thường "Mặt cười :)".',
      '"Thì?" +2000 ATK (bạn điều khiển lá :)).',
      'Đối thủ kích hoạt "Phòng chat bị khoá".',
    ],
  };
}
let state = initialState();
let selected: string | null = null; // loc của lá đang chọn
let targeting: { locs: string[]; pick: string | null; onOk: (loc: string) => void } | null = null;

const TURN_OWNER: Who = 'me'; // mockup: luôn là lượt của bạn
const PHASES =['Rút', 'Chờ', 'Chính 1', 'Chiến đấu', 'Chính 2', 'Kết thúc'];
const $ = (id: string) => document.getElementById(id)!;

// ---------- vẽ ----------
function card(loc: string, s: Slot, size: RenderOpts['size'], extra: RenderOpts = {}): HTMLElement {
  const el = renderCard(byId(s.id), {
    size,
    faceDown: s.faceDown,
    position: s.position,
    atk: s.atk,
    materials: s.materials,
    counters: s.counters,
    selected: selected === loc,
    targetable: targeting?.locs.includes(loc) && targeting.pick !== loc,
    ...extra,
  });
  if (targeting?.pick === loc) el.classList.add('is-selected');
  el.dataset.loc = loc;
  return el;
}

function zone(cls: string, label: string, loc?: string, s?: Slot | null): HTMLElement {
  const z = h(`<div class="z ${cls}"><span class="z-label">${label}</span></div>`);
  if (loc && s) z.append(card(loc, s, 'sm'));
  return z;
}

function pile(who: Who, kind: 'gy' | 'banished' | 'deck' | 'extra', label: string): HTMLElement {
  const side = state[who];
  const n = kind === 'deck' ? side.deck : side[kind].length;
  const z = zone(`z--pile z--${kind}`, `${label} · ${n}`);
  z.dataset.pile = `${who}:${kind}`;
  if (n === 0) return z;
  const top = kind === 'gy' || kind === 'banished' ? side[kind][n - 1] : null;
  const el = top ? renderCard(byId(top), { size: 'sm' }) : renderCard(byId('thi'), { size: 'sm', faceDown: true });
  el.dataset.pile = z.dataset.pile;
  z.append(el);
  return z;
}

/** Hàng sân của 1 người. Đối thủ đảo trái/phải và đảo trên/dưới như ngồi đối diện. */
function sideRows(who: Who): HTMLElement[] {
  const s = state[who];
  const idx = who === 'me' ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0];
  const blank = () => h(`<div class="z z--none"></div>`);
  const mz = idx.map((i) => zone('z--m', `Quái ${i + 1}`, `${who}:mmz:${i}`, s.mmz[i]));
  const sz = idx.map((i) => {
    const pend = i === 0 || i === 4 ? ' z--pend' : '';
    return zone(`z--st${pend}`, i === 0 ? 'P/B · Scale trái' : i === 4 ? 'P/B · Scale phải' : `Phép/Bẫy ${i + 1}`, `${who}:st:${i}`, s.st[i]);
  });
  // 9 cột đối xứng để 5 ô quái hai bên thẳng hàng: [Loại bỏ?] [Sân|Mộ] [5 ô] [Mộ|Sân] [Loại bỏ?]
  const monCols = [blank(), zone('z--field', 'Sân', `${who}:field`, s.field), ...mz, pile(who, 'gy', 'Mộ'), pile(who, 'banished', 'Loại bỏ')];
  const stCols = [blank(), pile(who, 'extra', 'Extra'), ...sz, pile(who, 'deck', 'Bộ'), blank()];
  if (who === 'opp') monCols.reverse(), stCols.reverse();
  const mon = h(`<div class="row"></div>`);
  const st = h(`<div class="row"></div>`);
  mon.append(...monCols);
  st.append(...stCols);
  return who === 'me' ? [mon, st] : [st, mon];
}

function renderBoard(): void {
  const board = $('board');
  board.replaceChildren();
  const [oppSt, oppMon] = sideRows('opp');
  const mid = h(`<div class="row row--mid"></div>`);
  for (let col = 0; col < 9; col++) {
    if (col === 3 || col === 5) {
      const i = col === 3 ? 0 : 1;
      const e = state.emz[i];
      const z = zone('z--emz', 'Extra chung', e ? `${e.owner}:emz:${i}` : undefined, e?.slot);
      if (e) z.classList.add(`is-${e.owner}`);
      mid.append(z);
    } else if (col === 4) {
      mid.append(h(`<div class="z z--none vs">VS</div>`));
    } else mid.append(h(`<div class="z z--none"></div>`));
  }
  const oppHalf = h(`<div class="half half--opp"></div>`);
  oppHalf.append(oppSt!, oppMon!);
  const meHalf = h(`<div class="half half--me"></div>`);
  meHalf.append(...sideRows('me'));
  board.append(oppHalf, mid, meHalf);
}

function renderHands(): void {
  const me = $('hand-me');
  me.replaceChildren(...state.me.hand.map((id, i) => card(`me:hand:${i}`, { id }, 'md')));
  const opp = $('hand-opp');
  opp.replaceChildren(...state.opp.hand.map(() => renderCard(byId('thi'), { size: 'sm', faceDown: true })));
}

function renderPlayers(): void {
  for (const who of ['opp', 'me'] as Who[]) {
    const s = state[who];
    const pct = Math.max(0, Math.min(100, (s.lp / 8000) * 100));
    $(`p-${who}`).innerHTML = `
      <div class="p-top"><span class="avatar">${who === 'me' ? ':)' : '?'}</span><b>${s.name}</b>${who === TURN_OWNER ?'<span class="chip is-on">Đang đi</span>' : ''}</div>
      <div class="lp"><small>LP</small><span>${s.lp}</span></div>
      <div class="lp-bar"><i style="width:${pct}%"></i></div>
      <div class="p-meta">Tay ${s.hand.length} · Bộ ${s.deck} · Extra ${s.extra.length} · Mộ ${s.gy.length}</div>`;
  }
}

function renderSide(): void {
  $('phases').innerHTML = PHASES.map((p, i) => `<li class="${i === state.phase ? 'is-on' : i < state.phase ? 'is-past' : ''}">${p}</li>`).join('');
  $('log').innerHTML = state.log.map((l) => `<li>${l}</li>`).join('');
  $('log').scrollTop = 1e6;
  const chain = $('chain');
  chain.replaceChildren(
    ...[...state.chain].reverse().map((l, k) => {
      const n = state.chain.length - k;
      const li = h(`<li class="is-${l.who}"><b>CL${n}</b><span><strong>${byId(l.id).name}</strong><small>${l.who === 'me' ? 'Bạn' : 'Đối thủ'}</small></span></li>`);
      li.prepend(renderCard(byId(l.id), { size: 'sm' }));
      return li;
    }),
  );
  $('chain-empty').hidden = state.chain.length > 0;
  if (state.chain.length) $('chain-empty').hidden = true;
}

function render(): void {
  renderBoard();
  renderHands();
  renderPlayers();
  renderSide();
}

// ---------- chi tiết khi rê chuột ----------
function showDetail(c: CardView | null, s?: Slot): void {
  const d = $('detail');
  d.replaceChildren();
  if (c) d.append(renderCard(c, { size: 'lg', atk: s?.atk, materials: s?.materials }));
}

function slotAt(loc: string): Slot | null {
  const [who, area, i] = loc.split(':') as [Who, string, string?];
  if (area === 'hand') return { id: state[who].hand[Number(i)]! };
  if (area === 'mmz' || area === 'st') return state[who][area][Number(i)] ?? null;
  if (area === 'emz') return state.emz[Number(i)]?.slot ?? null;
  if (area === 'field') return state[who].field;
  return null;
}

document.addEventListener('mouseover', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('.mc[data-loc]');
  if (!el) return;
  const loc = el.dataset.loc!;
  const s = slotAt(loc);
  // lá úp của đối thủ: không lộ thông tin
  if (!s || (s.faceDown && loc.startsWith('opp'))) return showDetail(null);
  showDetail(byId(s.id), s);
});

// ---------- menu hành động ----------
type Item = [label: string, run: () => void];

function actionsFor(loc: string): Item[] {
  const s = slotAt(loc)!;
  const c = byId(s.id);
  const [who, area] = loc.split(':');
  const view: Item = ['Xem chi tiết', () => showDetail(c, s)];
  if (who === 'opp') return [view];
  if (area === 'hand') {
    if (c.kind === 'monster') {
      const items: Item[] = [
        ['Triệu hồi thường', () => summon(loc, false)],
        ['Úp thế thủ', () => summon(loc, true)],
      ];
      if (c.pendulum) items.push(['Đặt vào ô Pendulum', () => log(`Bạn đặt "${c.name}" vào ô Pendulum.`)]);
      return [...items, view];
    }
    const items: Item[] = [['Úp', () => setST(loc)]];
    if (c.kind === 'spell') items.unshift(['Kích hoạt', () => activate(loc)]);
    return [...items, view];
  }
  if (area === 'mmz' || area === 'emz') {
    if (s.faceDown) return [['Lật (Flip Summon)', () => { s.faceDown = false; s.position = 'atk'; log(`Bạn lật "${c.name}".`); }], view];
    return [
      ['Tấn công', () => attack(loc)],
      ['Đổi thế', () => { s.position = s.position === 'def' ? 'atk' : 'def'; log(`"${c.name}" đổi sang thế ${s.position === 'def' ? 'thủ' : 'công'}.`); }],
      ['Kích hoạt hiệu ứng', () => log(`Bạn kích hoạt hiệu ứng của "${c.name}".`)],
      view,
    ];
  }
  if (area === 'st' && s.faceDown) return [['Kích hoạt', () => { s.faceDown = false; addChain(s.id, 'me'); }], view];
  return [view];
}

function openMenu(loc: string, x: number, y: number): void {
  const menu = $('menu');
  const s = slotAt(loc)!;
  const hiddenOpp = s.faceDown && loc.startsWith('opp');
  menu.innerHTML = `<header>${hiddenOpp ? 'Lá úp' : byId(s.id).name}</header>`;
  for (const [label, run] of hiddenOpp ? [] : actionsFor(loc)) {
    const b = h<HTMLButtonElement>(`<button>${label}</button>`);
    b.onclick = () => { closeMenu(); run(); render(); };
    menu.append(b);
  }
  if (hiddenOpp) menu.append(h(`<p>Không xem được lá úp của đối thủ.</p>`));
  menu.hidden = false;
  const r = menu.getBoundingClientRect();
  menu.style.left = `${Math.min(x + 8, innerWidth - r.width - 8)}px`;
  menu.style.top = `${Math.min(y + 8, innerHeight - r.height - 8)}px`;
}
function closeMenu(): void {
  $('menu').hidden = true;
  selected = null;
}

document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t.closest('#menu') || t.closest('dialog')) return;
  const pileEl = t.closest<HTMLElement>('[data-pile]');
  if (pileEl && !targeting) return openPile(pileEl.dataset.pile!);
  const el = t.closest<HTMLElement>('.mc[data-loc]');
  if (targeting) {
    if (el && targeting.locs.includes(el.dataset.loc!)) {
      targeting.pick = el.dataset.loc!;
      ($('pt-ok') as HTMLButtonElement).disabled = false;
      renderPicks();
      render();
    }
    return;
  }
  if (!el) return closeMenu(), render();
  selected = el.dataset.loc!;
  render();
  openMenu(selected, e.clientX, e.clientY);
});

// ---------- thao tác giả ----------
function log(s: string): void {
  state.log.push(s);
}

function takeFromHand(loc: string): string {
  const i = Number(loc.split(':')[2]);
  return state.me.hand.splice(i, 1)[0]!;
}

function summon(loc: string, set: boolean): void {
  const free = state.me.mmz.indexOf(null);
  if (free < 0) return log('Hết ô quái.');
  const id = takeFromHand(loc);
  state.me.mmz[free] = set ? { id, faceDown: true, position: 'def' } : { id };
  log(set ? 'Bạn úp 1 quái.' : `Bạn triệu hồi thường "${byId(id).name}".`);
}

function setST(loc: string): void {
  const free = [1, 2, 3, 0, 4].find((i) => !state.me.st[i]);
  if (free === undefined) return log('Hết ô Phép/Bẫy.');
  state.me.st[free] = { id: takeFromHand(loc), faceDown: true };
  log('Bạn úp 1 lá Phép/Bẫy.');
}

function addChain(id: string, who: Who): void {
  state.chain.push({ id, who });
  log(`${who === 'me' ? 'Bạn' : 'Đối thủ'} kích hoạt "${byId(id).name}" (CL${state.chain.length}).`);
}

/** Mọi quái ngửa của đối thủ (mmz + emz). */
function oppFaceUpMonsters(): string[] {
  const locs = state.opp.mmz.flatMap((s, i) => (s && !s.faceDown ? [`opp:mmz:${i}`] : []));
  state.emz.forEach((e, i) => e?.owner === 'opp' && locs.push(`opp:emz:${i}`));
  return locs;
}

function activate(loc: string): void {
  const id = slotAt(loc)!.id;
  if (id !== 'block') {
    takeFromHand(loc);
    addChain(id, 'me');
    return;
  }
  askTarget('Block', 'Chọn 1 quái ngửa của đối thủ; vô hiệu hiệu ứng của nó cho tới hết lượt.', oppFaceUpMonsters(), (t) => {
    takeFromHand(loc);
    addChain('block', 'me');
    log(`Mục tiêu: "${byId(slotAt(t)!.id).name}".`);
    // đối thủ xâu chuỗi bằng bẫy úp, rồi tới lượt bạn phản hồi
    state.opp.st[2] = { id: 'ai-hoi-trap' };
    addChain('ai-hoi-trap', 'opp');
    render();
    setTimeout(() => askYesNo('tat-thong-bao', 'Đối thủ xâu chuỗi "Ai hỏi" (CL2). Kích hoạt "Tắt thông báo" đang úp làm CL3?'), 400);
  });
}

function attack(loc: string): void {
  const s = slotAt(loc)!;
  const targets = state.opp.mmz.flatMap((x, i) => (x ? [`opp:mmz:${i}`] : []));
  askTarget(`Tấn công bằng "${byId(s.id).name}"`, 'Chọn quái của đối thủ làm mục tiêu tấn công.', targets, (t) => {
    const tgt = slotAt(t)!;
    log(`"${byId(s.id).name}" tấn công ${tgt.faceDown ? 'lá úp' : `"${byId(tgt.id).name}"`}.`);
  });
}

// ---------- prompt ----------
function askTarget(title: string, desc: string, locs: string[], onOk: (loc: string) => void): void {
  targeting = { locs, pick: null, onOk };
  $('pt-title').textContent = title;
  $('pt-desc').textContent = desc;
  ($('pt-ok') as HTMLButtonElement).disabled = true;
  renderPicks();
  ($('prompt-target') as HTMLDialogElement).show(); // không modal: vẫn bấm được lá trên sân
  render();
}

function renderPicks(): void {
  if (!targeting) return;
  $('pt-picks').replaceChildren(
    ...targeting.locs.map((loc) => {
      const s = slotAt(loc)!;
      const el = card(loc, s, 'sm', { position: 'atk', faceDown: s.faceDown });
      el.onclick = () => {
        targeting!.pick = loc;
        ($('pt-ok') as HTMLButtonElement).disabled = false;
        renderPicks();
        render();
      };
      return el;
    }),
  );
}

$('pt-ok').onclick = () => {
  const t = targeting!;
  targeting = null;
  ($('prompt-target') as HTMLDialogElement).close();
  t.onOk(t.pick!);
  render();
};

let ynTimer = 0;
function askYesNo(id: string, desc: string): void {
  const dlg = $('prompt-yesno') as HTMLDialogElement;
  $('yn-card').replaceChildren(renderCard(byId(id), { size: 'md' }));
  $('yn-desc').textContent = desc;
  let left = 15;
  const tick = () => {
    $('yn-sec').textContent = String(left);
    ($('yn-bar') as HTMLElement).style.width = `${(left / 15) * 100}%`;
    if (left-- <= 0) dlg.close();
  };
  tick();
  clearInterval(ynTimer);
  ynTimer = window.setInterval(tick, 1000);
  $('yn-ok').onclick = () => {
    const i = state.me.st.findIndex((s) => s?.id === id);
    if (i >= 0) state.me.st[i]!.faceDown = false;
    addChain(id, 'me');
    dlg.close();
    render();
  };
  dlg.onclose = () => clearInterval(ynTimer);
  dlg.showModal();
}

function openPile(key: string): void {
  const [who, kind] = key.split(':') as [Who, 'gy' | 'banished' | 'deck' | 'extra'];
  const names = { gy: 'Mộ', banished: 'Vùng loại bỏ', deck: 'Bộ bài', extra: 'Extra Deck' };
  $('pile-title').textContent = `${names[kind]} của ${who === 'me' ? 'bạn' : 'đối thủ'}`;
  const grid = $('pile-grid');
  const hidden = kind === 'deck' || (kind === 'extra' && who === 'opp');
  grid.replaceChildren(
    ...(hidden
      ? [h(`<p>Không xem được: ${kind === 'deck' ? `còn ${state[who].deck} lá, thứ tự bị giấu.` : `${state[who].extra.length} lá úp.`}</p>`)]
      : state[who][kind as 'gy'].map((id) => renderCard(byId(id), { size: 'md' }))),
  );
  ($('prompt-pile') as HTMLDialogElement).showModal();
}

for (const b of document.querySelectorAll<HTMLButtonElement>('[data-close]')) {
  b.onclick = () => {
    b.closest('dialog')!.close();
    targeting = null;
    render();
  };
}

// ---------- nút mockup + đồng hồ ----------
document.querySelector('.design-bar')!.addEventListener('click', (e) => {
  const k = (e.target as HTMLElement).dataset.demo;
  if (k === 'target') activate('me:hand:0');
  if (k === 'yesno') askYesNo('ai-hoi-trap', 'Đối thủ kích hoạt "Tuyệt đối điện ảnh" (Phép). Kích hoạt "Ai hỏi" để vô hiệu và phá lá đó?');
  if (k === 'gy') openPile('me:gy');
  if (k === 'reset') {
    state = initialState();
    render();
  }
});

let sec = 120;
setInterval(() => {
  sec = sec <= 0 ? 120 : sec - 1;
  const t = $('timer');
  t.style.setProperty('--p', String(sec / 120));
  t.classList.toggle('is-low', sec <= 20);
  t.firstElementChild!.textContent = String(sec);
}, 1000);

render();
showDetail(byId('thi'), { id: 'thi', atk: 3000 });
