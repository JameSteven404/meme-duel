// Bản chơi thử: đấu bot bằng engine thật. Bố cục và style mượn của màn Trận đấu (duel.css, chỉ import, không sửa).
// Dữ liệu lấy từ src/game (createMatch + bộ bài mẫu), vẽ lá bằng renderCard, ảnh từ public/cards/_candidates/index.json.
import { mountNav, mountAmbience, h } from './shared';
import './duel.css';
import './play.css';
import { renderCard, fitCards, fromCardDef, kindLabel, type CardView, type CardDefLike, type RenderOpts } from '../src/ui/card';
import { describeCard } from '../src/cards/describe';
import type { CardDef } from '../src/cards/schema';
import { createMatch, CARD_DB, DECKS, type Match, type MatchView } from '../src/game';
import { reportMatchEnd, settlementText } from '../src/economy/match-hook';
import { mountNetIfAsked } from './net-lobby';
import { arrowCells } from '../src/engine/link';
import { effectAt, phaseAfter, REPLAY_CANCEL, REPLAY_DIRECT } from '../src/engine';
import type { Action, CardInst, GameEvent, Phase, PlayerId } from '../src/engine';
import type { HiddenCard, PlayerView } from '../src/engine/view';
import {
  setFxConfig, playSummonFx, playActivateFx, playAttackFx, playDamageFx, playTurnFx, playPhaseFx, playDuelStartFx,
  playResultFx, clearChainFx, playDestroyFx, playBanishFx, playDetachFx, playDrawFx, type SummonKind,
} from '../src/ui/fx';

mountNav();
mountAmbience(document.getElementById('stage')!);
setFxConfig({ shakeTarget: document.getElementById('stage'), stage: document.getElementById('stage'), speed: 1.4, quality: 'auto' });

// Ghế của máy này; chơi qua mạng thì khách ngồi ghế 1 (startDuel đặt lại).
let ME: PlayerId = 0;
let OPP: PlayerId = 1;
let NAMES: [string, string] = ['Bạn', 'Bot'];
let DB: Record<string, CardDef> = CARD_DB;
/** Chế độ đấu bot (có chọn bộ, cộng thưởng ví); null khi chơi qua mạng. */
let botGame: { seed: number } | null = null;
const BOT_DELAY = 600;
const $ = (id: string) => document.getElementById(id)!;
const PHASE_VI: Record<Phase, string> = { draw: 'Rút bài', standby: 'Chờ', main1: 'Chính 1', battle: 'Chiến đấu', main2: 'Chính 2', end: 'Kết thúc' };

// ---------- dữ liệu lá ----------
const images = new Map<string, { src: string; meme?: string }>();
const views = new Map<string, CardView>();
const nameOf = (id: string) => DB[id]?.name;
function cardView(def: CardDef): CardView {
  let v = views.get(def.id);
  if (!v) {
    v = fromCardDef(def as unknown as CardDefLike, describeCard(def, nameOf));
    const img = OFFICIAL.has(def.id) ? { src: `${import.meta.env.BASE_URL}cards/${def.id}.webp`, meme: images.get(def.id)?.meme } : images.get(def.id);
    if (img) v = { ...v, image: img.src, meme: img.meme };
    views.set(def.id, v);
  }
  return v;
}
// Ảnh chính thức public/cards/<id>.webp thắng ảnh ứng viên. Glob không eager: lúc build chỉ lấy danh sách tên file.
const OFFICIAL = new Set(Object.keys(import.meta.glob('../public/cards/*.webp')).map((p) => p.split('/').pop()!.replace(/\.webp$/, '')));
const BACK = cardView(Object.values(CARD_DB)[0]!); // mặt sau: renderCard chỉ cần một lá bất kỳ
void fetch(`${import.meta.env.BASE_URL}cards/_candidates/index.json`)
  .then((r) => (r.ok ? r.json() : {}))
  .then((idx: Record<string, { file: string; meme?: string }>) => {
    for (const [id, e] of Object.entries(idx)) images.set(id, { src: `${import.meta.env.BASE_URL}cards/_candidates/${e.file}`, meme: e.meme });
    views.clear();
    if (shown) render();
    else renderSetup();
  })
  .catch(() => {}); // không có ảnh vẫn chơi được

// ---------- trạng thái trang ----------
interface Frame { mv: MatchView; events: GameEvent[]; stats: Record<number, { atk: number; def: number }> }
let match: Match | null = null;
let shown: Frame | null = null; // khung đang vẽ (có thể trễ hơn state thật trong lúc diễn fx)
const queue: Frame[] = [];
let draining = false;
let skipPhasePrompts = false;
let autoEndTurn: number | null = null; // đang tự bấm "pha kế" tới hết lượt này
let selected: number | null = null;
let picks: number[] = [];
let resultShown = false;
let deckMe = DECKS[0]!.id;
let deckBot = DECKS[2]!.id;

const v = () => shown!.mv.view;
const isCard = (c: CardInst | HiddenCard | undefined): c is CardInst => !!c && !('hidden' in c);
const inst = (uid: number) => { const c = v().cards[uid]; return isCard(c) ? c : null; };
const defOf = (uid: number) => { const c = inst(uid); return c ? (c.tokenDef ?? DB[c.defId]) : null; };
const who = (p: PlayerId) => (p === ME ? 'Bạn' : NAMES[p]);
const viText = (s: string) => s.replace(/[Nn]gười chơi ([12])/g, (m, n: string) => (Number(n) - 1 === ME ? (m[0] === 'N' ? 'Bạn' : 'bạn') : NAMES[(Number(n) - 1) as PlayerId]));

// ---------- vẽ ----------
function cardEl(uid: number, size: RenderOpts['size'], extra: RenderOpts = {}): HTMLElement {
  const c = inst(uid);
  const d = defOf(uid);
  if (!c || !d) {
    const el = renderCard(BACK, { size, faceDown: true, ...extra });
    el.dataset.uid = String(uid);
    el.setAttribute('aria-label', 'Lá úp');
    return el;
  }
  const onField = c.zone === 'mmz' || c.zone === 'emz';
  const st = shown!.stats[uid];
  const el = renderCard(cardView(d), {
    size,
    faceDown: !c.faceUp,
    position: onField ? c.position : undefined,
    atk: onField && c.faceUp ? st?.atk : undefined,
    def: onField && c.faceUp ? st?.def : undefined,
    materials: c.overlay.length || undefined,
    counters: c.counters || undefined,
    selected: selected === uid,
    targetable: picks.includes(uid),
    ...extra,
  });
  el.dataset.uid = String(uid);
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', `${d.name}${c.faceUp ? '' : ' (úp)'}`);
  if (c.controller === ME && actionsFor(uid).length) el.classList.add('is-playable');
  return el;
}

function zone(cls: string, label: string, uid: number | null): HTMLElement {
  const z = h(`<div class="z ${cls}"><span class="z-label">${label}</span></div>`);
  if (uid !== null) z.append(cardEl(uid, 'sm'));
  return z;
}

function pile(p: PlayerId, kind: 'gy' | 'banished' | 'deck' | 'extra', label: string): HTMLElement {
  const list = v().players[p][kind];
  const z = zone(`z--pile z--${kind}`, label, null);
  z.dataset.pile = `${p}:${kind}`;
  z.tabIndex = 0;
  z.setAttribute('role', 'button');
  z.setAttribute('aria-label', `${label} ${p === ME ? 'của bạn' : 'của bot'}: ${list.length} lá`);
  z.append(h(`<span class="z-count">${list.length}</span>`));
  if (!list.length) return z;
  const top = kind === 'gy' || kind === 'banished' ? list[list.length - 1]! : null;
  const el = top !== null && inst(top) ? cardEl(top, 'sm') : renderCard(BACK, { size: 'sm', faceDown: true });
  el.dataset.pile = z.dataset.pile;
  delete el.dataset.uid;
  el.classList.remove('is-playable');
  // có quái Extra triệu hồi được: sáng viền chồng Extra (bấm vào để chọn)
  if (p === ME && kind === 'extra' && myActions().some((a) => a.type === 'extraSummon')) el.classList.add('is-playable');
  z.prepend(el);
  return z;
}

function sideRows(p: PlayerId): HTMLElement[] {
  const pl = v().players[p];
  const idx = [0, 1, 2, 3, 4];
  const blank = () => h(`<div class="z z--none"></div>`);
  const mz = idx.map(i => {
    const z = zone('z--m', '', pl.mmz[i] ?? null);
    z.dataset.cell = `${p === 0 ? 2 : 0}:${p === 0 ? i : 4 - i}`;
    return z;
  });
  const sz = idx.map((i) => zone('z--st', '', pl.stz[i] ?? null));
  const monCols = [blank(), zone('z--field', 'Sân', pl.field), ...mz, pile(p, 'gy', 'Mộ'), pile(p, 'banished', 'Loại bỏ')];
  const stCols = [blank(), pile(p, 'extra', 'Extra'), ...sz, pile(p, 'deck', 'Bộ'), blank()];
  if (p === OPP) monCols.reverse(), stCols.reverse();
  const tag = p === ME ? 'me' : 'opp';
  const mon = h(`<div class="row row--${tag}"></div>`);
  const st = h(`<div class="row row--${tag}"></div>`);
  mon.append(...monCols);
  st.append(...stCols);
  return p === ME ? [mon, st] : [st, mon];
}

function renderLinkZones(): void {
  const zones = [...$('board').querySelectorAll<HTMLElement>('[data-cell]')];
  const linked = new Set<string>();
  for (const z of zones) {
    const uid = Number(z.querySelector<HTMLElement>('.mc')?.dataset.uid);
    const card = inst(uid);
    const arrows = defOf(uid)?.linkArrows;
    if (!card?.faceUp || !arrows) continue;
    const [row, col] = z.dataset.cell!.split(':').map(Number);
    for (const cell of arrowCells({ row, col }, card.controller, arrows)) linked.add(`${cell.row}:${cell.col}`);
  }
  for (const z of zones) z.classList.toggle('is-linked', linked.has(z.dataset.cell!));
}

function renderBoard(): void {
  const board = $('board');
  board.replaceChildren();
  const mid = h(`<div class="row row--mid"></div>`);
  for (let col = 0; col < 9; col++) {
    if (col === 3 || col === 5) {
      const i = (col === 3) === (ME === 0) ? 0 : 1;
      const u = v().emz[i];
      const z = zone('z--emz', 'EX', u);
      z.dataset.cell = `1:${i === 0 ? 1 : 3}`;
      if (u !== null) z.classList.add(`is-${inst(u)?.controller === OPP ? 'opp' : 'me'}`);
      mid.append(z);
    } else mid.append(h(`<div class="z z--none"></div>`));
  }
  board.append(...sideRows(OPP), mid, ...sideRows(ME));
  renderLinkZones();
  for (const c of ['tl', 'tr', 'bl', 'br']) board.append(h(`<i class="orn orn--${c}"></i>`));
  board.style.setProperty('--fit', String(Math.min(1, ($('stage').clientWidth - 16) / board.offsetWidth)));
}
addEventListener('resize', () => { if (shown) renderBoard(); fitCards(); });

function renderHands(): void {
  const hand = v().players[ME].hand;
  const n = hand.length;
  $('hand-me').replaceChildren(
    ...hand.map((uid, i) => {
      const off = i - (n - 1) / 2;
      const slot = h(`<div class="hand-slot" style="--r:${off * 3.5}deg;--y:${Math.abs(off) * 7}px;z-index:${i + 1}"></div>`);
      slot.append(cardEl(uid, 'md'));
      if (selected === uid) slot.classList.add('is-up');
      return slot;
    }),
  );
  $('hand-opp').replaceChildren(...v().players[OPP].hand.map(() => renderCard(BACK, { size: 'sm', faceDown: true })));
}

function renderPlates(): void {
  for (const p of [OPP, ME]) {
    const pl = v().players[p];
    const pct = Math.max(0, Math.min(100, (pl.lp / 8000) * 100));
    $(`p-${p === ME ? 'me' : 'opp'}`).innerHTML = `
      <span class="avatar">${p === ME ? ':)' : '🤖'}</span>
      <div class="plate-body">
        <div class="plate-name">${esc(who(p))}${botGame ? ` · ${DECKS.find((d) => d.id === (p === ME ? deckMe : deckBot))!.name}` : ''}${p === v().turnPlayer ? '<i class="turn-dot" title="Đang tới lượt"></i>' : ''}</div>
        <div class="plate-lp"><small>LP</small><span class="lp-val">${pl.lp}</span></div>
        <div class="lp-bar"><i style="width:${pct}%"></i></div>
        <div class="plate-meta">Tay ${pl.hand.length} · Bộ ${pl.deck.length} · Mộ ${pl.gy.length}</div>
      </div>`;
  }
}

function renderPhase(): void {
  const vw = v();
  $('phase-turn').textContent = `Lượt ${vw.turn} · ${who(vw.turnPlayer)}`;
  $('phase-name').textContent = PHASE_VI[vw.phase];
  $('phase-sec').textContent = myActions().some((a) => a.type === 'nextPhase') ? 'Bấm: pha kế' : vw.prompt?.player === ME && myActions().length ? 'Bấm: chọn' : vw.winner !== null ? '' : 'chờ…';
  $('phase-btn').classList.toggle('is-opp', vw.turnPlayer === OPP);
  $('pendulum-btn').hidden = !myActions().some(a => a.type === 'pendulumSummon');
  $('link-btn').hidden = !myActions().some(a => a.type === 'extraSummon' && a.method === 'link');
  const busy = !myActions().length && vw.winner === null;
  $('status').textContent = busy ? (vw.prompt?.player === OPP || vw.turnPlayer === OPP ? `${who(OPP)} đang nghĩ…` : '') : vw.prompt?.player === ME ? 'Đang chờ bạn chọn' : '';
}

function renderChain(): void {
  const ch = v().chain;
  const el = $('chain');
  el.hidden = ch.length === 0;
  if (!ch.length) return void clearChainFx();
  el.replaceChildren(
    h(`<header>Chain ${ch.length}<small>giải quyết từ trái sang</small></header>`),
    ...[...ch].reverse().map((l, k) => {
      const li = h(`<div class="chain-link is-${l.controller === ME ? 'me' : 'opp'}"><span class="cl-num">${ch.length - k}</span><span class="cl-who">${who(l.controller)}</span></div>`);
      li.prepend(cardEl(l.uid, 'sm'));
      return li;
    }),
  );
}

let logLen = 0;
function renderLog(): void {
  const log = v().log;
  const lines = log.filter((line, i) => line !== 'Pha Rút bài.' || log[i - 1] !== line);
  $('log-list').innerHTML = lines.map((l) => `<li>${esc(viText(l))}</li>`).join('');
  $('log-list').scrollTop = 1e6;
  if (log.length > logLen && !log.at(-1)?.startsWith('Pha ')) toast(viText(log[log.length - 1]!));
  logLen = log.length;
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function render(): void {
  if (!shown) return;
  renderBoard();
  renderHands();
  renderPlates();
  renderPhase();
  renderChain();
  renderLog();
}

// ---------- nhận khung từ bộ điều khiển, diễn fx theo thứ tự ----------
function onUpdate(mv: MatchView, events: GameEvent[]): void {
  queue.push({ mv, events, stats: mv.stats ?? {} });
  void drain();
}

async function drain(): Promise<void> {
  if (draining) return;
  draining = true;
  try {
    while (queue.length) {
      const prev = shown;
      const next = queue[0]!;
      // phá huỷ / loại bỏ / tháo nguyên liệu: diễn trên DOM cũ (lá còn đó) rồi mới vẽ khung mới
      if (prev) await Promise.race([preFx(next).catch((e) => console.error('fx lỗi:', e)), new Promise((r) => setTimeout(r, 4000))]);
      shown = queue.shift()!;
      closeMenu();
      render();
      $('stage').inert = true; // khoá sân trong lúc diễn fx; drain xong mới mở
      await Promise.race([playFx(prev, shown).catch((e) => console.error('fx lỗi:', e)), new Promise((r) => setTimeout(r, 6000))]);
    }
  } finally {
    draining = false;
    $('stage').inert = false;
  }
  afterSettled();
}

const at = (uid: number) => document.querySelector<HTMLElement>(`.mc[data-uid="${uid}"]`);
const SUMMON_KIND: Partial<Record<GameEvent['type'], SummonKind>> = {
  normalSummoned: 'normal', specialSummoned: 'special', fusionSummoned: 'fusion', ritualSummoned: 'ritual', synchroSummoned: 'synchro', xyzSummoned: 'xyz', pendulumSummoned: 'pendulum', linkSummoned: 'link',
};

async function preFx(cur: Frame): Promise<void> {
  const gone = new Set<number>();
  for (const e of cur.events) {
    if (e.card === undefined) continue;
    if (e.type === 'detached' && e.host !== undefined) { const el = at(e.host); if (el) await playDetachFx(el); continue; }
    if ((e.type !== 'destroyed' && e.type !== 'banished') || gone.has(e.card)) continue;
    const el = document.querySelector<HTMLElement>(`.z .mc[data-uid="${e.card}"]`); // chỉ lá trên sân
    if (!el) continue;
    gone.add(e.card);
    await (e.type === 'banished' ? playBanishFx(el) : playDestroyFx(el));
  }
}

async function playFx(prev: Frame | null, cur: Frame): Promise<void> {
  const pv: PlayerView | undefined = prev?.mv.view;
  const vw = cur.mv.view;
  if (pv && pv.turn !== vw.turn) await playTurnFx(vw.turnPlayer === ME ? 'me' : 'opp', { turn: vw.turn });
  else if (pv && pv.phase !== vw.phase && vw.phase !== 'draw' && vw.phase !== 'standby') await playPhaseFx(PHASE_VI[vw.phase]);
  const kinds = new Map<number, SummonKind>();
  for (const e of cur.events) {
    const k = e.card !== undefined ? SUMMON_KIND[e.type] : undefined;
    if (k && (!kinds.has(e.card!) || k !== 'special')) kinds.set(e.card!, k);
  }
  for (const [uid, k] of kinds) {
    const el = at(uid);
    const d = defOf(uid);
    if (!el) continue;
    const kind = k === 'normal' && (d?.level ?? 0) >= 5 ? 'tribute' : k;
    await playSummonFx(kind, el, inst(uid)?.faceUp && d ? { card: cardView(d) } : { cutIn: false });
  }
  const drawn: [number[], number] = [[], 0]; // lá mình rút (uid), số lá đối thủ rút
  for (const e of cur.events) if (e.type === 'drew' && pv) e.player === ME ? e.card !== undefined && drawn[0].push(e.card) : drawn[1]++;
  const deck = (p: PlayerId) => document.querySelector<HTMLElement>(`.z--pile[data-pile="${p}:deck"]`);
  const mine = drawn[0].map(at).filter((x): x is HTMLElement => !!x);
  if (mine.length && deck(ME)) await playDrawFx(deck(ME)!, mine);
  const oppEls = [...$('hand-opp').children].slice(-drawn[1]) as HTMLElement[];
  if (drawn[1] && oppEls.length && deck(OPP)) await playDrawFx(deck(OPP)!, oppEls, { faceDown: true });
  for (const e of cur.events) {
    if (e.type === 'activated' && e.card !== undefined) {
      const el = at(e.card);
      const d = defOf(e.card);
      if (el) await playActivateFx(el, { type: d?.kind === 'trap' ? (d.subtype === 'counter' ? 'counter' : 'trap') : d?.kind === 'spell' ? (d.subtype === 'quickplay' ? 'quickplay' : 'spell') : 'monster' });
    }
    if (e.type === 'attackDeclared' && e.card !== undefined) {
      const el = at(e.card);
      const tgt = vw.attack?.target ?? null;
      if (el) await playAttackFx(el, tgt !== null ? at(tgt) : null, { direct: tgt === null });
    }
    if ((e.type === 'battleDamage' || e.type === 'effectDamage') && e.amount && pv) {
      const plate = $(`p-${e.player === ME ? 'me' : 'opp'}`);
      await playDamageFx(plate, -e.amount, { valueEl: plate.querySelector<HTMLElement>('.lp-val') ?? undefined, from: pv.players[e.player].lp, to: vw.players[e.player].lp });
    }
  }
}

/** Sau khi diễn xong: tự trả lời những gì không cần hỏi, mở prompt, hết ván thì hiện kết quả. */
function afterSettled(): void {
  if (!shown || queue.length) return;
  const vw = v();
  if (vw.winner !== null) return void showResult(vw.winner);
  const acts = myActions();
  if (!acts.length) return;
  const pr = vw.prompt;
  // chỉ còn "bỏ qua" (không có lá nào phản hồi được) hoặc xếp thứ tự trigger: tự trả lời
  if (pr?.kind === 'priority') {
    const phaseWindow = (pr.context as { nextPhase?: boolean } | undefined)?.nextPhase;
    if (acts.length === 1 || (skipPhasePrompts && phaseWindow && !vw.chain.length)) return send({ type: 'pass' });
    if (!phaseWindow) skipPhasePrompts = false;
  }
  if (pr?.kind === 'triggerOrder') return send(acts[0]!);
  if (pr?.player === ME) return openPrompt();
  if (autoEndTurn === vw.turn) {
    const next = endTurnAction(acts);
    if (next) return void setTimeout(() => {
      if (shown && autoEndTurn === v().turn && myActions().includes(next)) send(next);
    }, 120);
  }
  autoEndTurn = null;
}

function send(a: Action): void {
  if (!match) return;
  try {
    match.submit(ME, a);
  } catch (e) {
    toast((e as Error).message);
    console.warn('action bị từ chối:', a, e);
  }
}

const endTurnAction = (acts: Action[]) => acts.find(a => a.type === 'nextPhase' && a.to === 'end') ?? acts.find(a => a.type === 'nextPhase');

function phaseLabel(to?: 'end'): string {
  const next = phaseAfter(v(), to);
  return next === 'battle' && v().phase === 'battle' ? 'bước cuối pha Chiến đấu' : `pha ${PHASE_VI[next]}`;
}

const myActions = (): Action[] => (shown && !queue.length ? shown.mv.actions : []);

// ---------- menu hành động của lá ----------
type Item = [label: string, run: () => void];
const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));

function actionsFor(uid: number): Item[] {
  const acts = myActions();
  if (v().prompt && v().prompt!.kind !== 'priority') return [];
  const items: Item[] = [];
  const d = defOf(uid);
  const sums = acts.filter((a): a is Extract<Action, { type: 'normalSummon' | 'set' }> => (a.type === 'normalSummon' || a.type === 'set') && a.uid === uid);
  for (const type of ['normalSummon', 'set'] as const) {
    const opts = sums.filter((a) => a.type === type);
    if (!opts.length) continue;
    const n = opts[0]!.tributes.length;
    const label = (type === 'normalSummon' ? 'Triệu hồi' : 'Úp') + (n ? ` (tế ${n})` : '');
    items.push([label, () => (opts.length === 1 ? send(opts[0]!) : chooseTributes(uid, opts))]);
  }
  const effs = acts.filter((a): a is Extract<Action, { type: 'activate' }> => a.type === 'activate' && a.uid === uid);
  for (const a of effs) items.push([effs.length > 1 ? `Kích hoạt (hiệu ứng ${a.effectIndex + 1})` : 'Kích hoạt', () => send(a)]);
  for (const a of acts) {
    if (a.type === 'placePendulum' && a.uid === uid)
      items.push([`Đặt Scale ${d?.pendulumScale} bên ${a.index === 0 ? 'trái' : 'phải'}`, () => send(a)]);
    if (a.type === 'setSpellTrap' && a.uid === uid) items.push(['Úp', () => send(a)]);
    if (a.type === 'flipSummon' && a.uid === uid) items.push(['Lật lên', () => send(a)]);
    if (a.type === 'changePosition' && a.uid === uid) items.push([`Đổi sang thế ${inst(uid)?.position === 'atk' ? 'thủ' : 'công'}`, () => send(a)]);
    if (a.type === 'extraSummon' && a.uid === uid) items.push([`Triệu hồi ${({ synchro: 'Synchro', xyz: 'Xyz', xyzAlt: 'Xyz', link: 'Link' } as Record<string, string>)[a.method] ?? ''}`, () => send(a)]);
  }
  const atks = acts.filter((a): a is Extract<Action, { type: 'attack' }> => a.type === 'attack' && a.attacker === uid);
  if (atks.length === 1 && atks[0]!.target === null) items.push(['Tấn công trực tiếp', () => send(atks[0]!)]);
  else if (atks.length) items.push(['Tấn công', () => chooseAttack(uid, atks)]);
  return items;
}

function openMenu(uid: number, anchor: HTMLElement): void {
  const menu = $('menu');
  const items = actionsFor(uid);
  menu.replaceChildren();
  if (!items.length) return void (menu.hidden = true);
  for (const [label, run] of items) {
    const b = h<HTMLButtonElement>(`<button></button>`);
    b.textContent = label;
    b.onclick = () => { closeMenu(); run(); };
    menu.append(b);
  }
  menu.hidden = false;
  const r = anchor.getBoundingClientRect();
  const m = menu.getBoundingClientRect();
  menu.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - m.width / 2, innerWidth - m.width - 8))}px`;
  menu.style.top = `${Math.max(46, r.top - m.height - 10)}px`;
  menu.querySelector('button')?.focus({ preventScroll: true });
}
function closeMenu(): void {
  $('menu').hidden = true;
  selected = null;
}

document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (!shown || t.closest('#menu, dialog, .phase-dial, .topbar, .log, .setup')) return;
  $('phase-menu').hidden = true;
  const pileEl = t.closest<HTMLElement>('[data-pile]');
  if (pileEl) return openPile(pileEl.dataset.pile!);
  const el = t.closest<HTMLElement>('.mc[data-uid]');
  if (!el) {
    closeMenu();
    showDetail(null);
    return render();
  }
  const uid = Number(el.dataset.uid);
  selected = uid;
  detailFor(uid);
  render();
  openMenu(uid, document.querySelector<HTMLElement>(`.mc[data-uid="${uid}"]`) ?? el);
});

// ---------- hộp thoại chọn ----------
interface Opt { value: number; uid?: number; label?: string }
interface Ask { title: string; desc: string; opts: Opt[]; min: number; max: number; onOk: (choice: number[]) => void; quietPhase?: boolean; cancel?: string; onCancel?: () => void; okLabel?: string }

function ask(q: Ask): void {
  const dlg = $('choice') as HTMLDialogElement;
  let chosen: number[] = [];
  $('ch-title').textContent = q.title;
  $('ch-desc').textContent = q.desc;
  const ok = h<HTMLButtonElement>(`<button class="pbtn pbtn--ok"></button>`);
  ok.textContent = q.okLabel ?? 'Xác nhận';
  const sync = () => {
    ok.disabled = chosen.length < q.min || chosen.length > q.max;
    for (const el of $('ch-picks').children) el.classList.toggle('is-selected', chosen.includes(Number((el as HTMLElement).dataset.value)));
  };
  $('ch-picks').replaceChildren(
    ...q.opts.map((o) => {
      let el: HTMLElement;
      if (o.uid !== undefined) {
        const choiceDef = DB[v().choiceCards?.[o.uid] ?? ''];
        const c = choiceDef ? renderCard(cardView(choiceDef), { size: 'md' }) : cardEl(o.uid, 'md', { position: 'atk', selected: false, ...(inst(o.uid)?.controller === ME && { faceDown: false }) });
        c.classList.remove('is-playable');
        el = h(`<div class="pick-wrap"></div>`);
        el.append(c);
        if (o.label) el.append(h(`<small>${esc(o.label)}</small>`));
      } else {
        el = h(`<button class="pick-text"></button>`);
        el.textContent = o.label ?? String(o.value);
      }
      el.dataset.value = String(o.value);
      el.onclick = (ev) => {
        ev.stopPropagation();
        if (q.max === 1) chosen = [o.value];
        else chosen = chosen.includes(o.value) ? chosen.filter((x) => x !== o.value) : [...chosen, o.value].slice(-q.max);
        sync();
        if (q.max === 1 && q.min === 1 && q.opts.length > 0 && o.uid === undefined) ok.click(); // chọn chữ: một chạm là xong
      };
      el.onmouseenter = () => o.uid !== undefined && detailFor(o.uid);
      return el;
    }),
  );
  const actions: HTMLElement[] = [];
  if (q.cancel) {
    const c = h<HTMLButtonElement>(`<button class="pbtn pbtn--ghost"></button>`);
    c.textContent = q.cancel;
    c.onclick = () => { if (!c.isConnected) return; dlg.close(); q.onCancel?.(); };
    actions.push(c);
  }
  if (q.quietPhase) {
    const quiet = h<HTMLButtonElement>('<button class="pbtn pbtn--ghost">Không hỏi tới khi có việc</button>');
    quiet.onclick = () => { skipPhasePrompts = true; dlg.close(); q.onCancel?.(); };
    actions.push(quiet);
  }
  // nút của hộp thoại cũ (đã bị thay) không được đóng hộp thoại mới
  ok.onclick = () => { if (ok.disabled || !ok.isConnected) return; dlg.close(); q.onOk(chosen); };
  actions.push(ok);
  $('ch-actions').replaceChildren(...actions);
  if (q.min === 0) chosen = [];
  sync();
  if (!dlg.open) dlg.showModal();
  fitCards(dlg); // lá trong dialog chỉ đo được kích thước sau khi dialog hiện
}
($('choice') as HTMLDialogElement).addEventListener('cancel', (e) => e.preventDefault()); // Esc không đóng prompt bắt buộc

function chooseTributes(uid: number, opts: Extract<Action, { type: 'normalSummon' | 'set' }>[]): void {
  const n = opts[0]!.tributes.length;
  const pool = [...new Set(opts.flatMap((a) => a.tributes))];
  ask({
    title: `Chọn ${n} quái để tế`, desc: `Tế để ${opts[0]!.type === 'set' ? 'úp' : 'triệu hồi'} "${defOf(uid)?.name}".`,
    opts: pool.map((u) => ({ value: u, uid: u })), min: n, max: n, cancel: 'Huỷ',
    onOk: (c) => { const a = opts.find((o) => sameSet(o.tributes, c)); if (a) send(a); },
  });
}

function chooseAttack(uid: number, atks: Extract<Action, { type: 'attack' }>[]): void {
  ask({
    title: `Tấn công bằng "${defOf(uid)?.name}"`, desc: 'Chọn quái của bot làm mục tiêu.',
    opts: atks.map((a) => (a.target === null ? { value: 0, label: 'Tấn công trực tiếp' } : { value: a.target, uid: a.target })),
    min: 1, max: 1, cancel: 'Huỷ',
    onOk: ([t]) => { const a = atks.find((x) => (x.target ?? 0) === t); if (a) send(a); },
  });
}

const PROMPT_TITLE: Record<string, string> = {
  target: 'Chọn mục tiêu', cost: 'Chọn lá trả giá', mode: 'Chọn hiệu ứng', discard: 'Bỏ bớt bài', attackTarget: 'Chọn mục tiêu tấn công',
  replay: 'Mục tiêu thay đổi: tấn công lại?', tributes: 'Chọn quái để tế', fusionMonster: 'Chọn quái Fusion', ritualMonster: 'Chọn quái Nghi lễ',
  pendulumMonster: 'Chọn quái triệu hồi Pendulum', materials: 'Chọn nguyên liệu', zone: 'Chọn ô', optionalTrigger: 'Dùng hiệu ứng?',
};

/** Mở hộp thoại cho prompt engine đang hỏi người chơi. */
function openPrompt(): void {
  const pr = v().prompt!;
  const acts = myActions();
  const top = v().chain[v().chain.length - 1];
  const src = top ? defOf(top.uid) : null;
  const respond = (choice: number[]) => send({ type: 'respond', promptId: pr.id, choice });
  if (pr.kind === 'priority') {
    const effs = acts.filter((a): a is Extract<Action, { type: 'activate' }> => a.type === 'activate');
    const ctx = pr.context as { nextPhase?: boolean; to?: 'end' } | undefined;
    const phaseWindow = !top && !!ctx?.nextPhase;
    const what = top ? `${who(top.controller)} vừa kích hoạt "${src?.name}".` : 'Bạn có thể phản hồi việc vừa xảy ra.';
    return ask({
      title: phaseWindow ? `Kích hoạt trước khi sang ${phaseLabel(ctx?.to)}?` : top ? 'Xâu chuỗi?' : 'Dùng hiệu ứng?',
      desc: phaseWindow ? 'Chọn lá để kích hoạt, hoặc bỏ qua.' : `${what} Chọn lá để kích hoạt, hoặc bỏ qua.`,
      quietPhase: phaseWindow,
      opts: effs.map((a, i) => ({ value: i, uid: a.uid, label: effs.filter((b) => b.uid === a.uid).length > 1 ? `Hiệu ứng ${a.effectIndex + 1}` : undefined })),
      min: 1, max: 1, cancel: 'Bỏ qua', okLabel: 'Kích hoạt',
      onCancel: () => send({ type: 'pass' }), onOk: ([i]) => send(effs[i!]!),
    });
  }
  if (pr.kind === 'optionalTrigger') {
    const t = v().pendingTriggers[pr.options[0]!];
    return ask({
      title: 'Dùng hiệu ứng?', desc: `Hiệu ứng của "${t ? defOf(t.uid)?.name : ''}" có thể kích hoạt.`,
      opts: t ? [{ value: pr.options[0]!, uid: t.uid }] : [], min: 0, max: 1, cancel: 'Không', okLabel: 'Dùng',
      onCancel: () => respond([]), onOk: () => respond([pr.options[0]!]),
    });
  }
  if (pr.kind === 'pendulumMonster') return ask({
    title: PROMPT_TITLE.pendulumMonster!, desc: pr.min ? 'Chọn một quái, rồi chọn ô cho nó.' : 'Chọn thêm quái hoặc triệu hồi cả nhóm.',
    opts: pr.options.map(uid => ({ value: uid, uid })), min: 1, max: 1, onOk: respond,
    ...(pr.min === 0 && { cancel: `Triệu hồi nhóm (${v().pendingPendulum!.picks.length})`, onCancel: () => respond([]) }),
  });
  const sets = (pr.context as { sets?: number[][] } | undefined)?.sets;
  if (pr.kind === 'materials' && sets) {
    return ask({
      title: 'Chọn tổ hợp nguyên liệu', desc: 'Mỗi dòng là một tổ hợp hợp lệ.',
      opts: sets.map((set, i) => ({ value: i, label: set.map((u) => defOf(u)?.name ?? '?').join(' + ') })),
      min: 1, max: 1, onOk: ([i]) => respond(sets[i!]!),
    });
  }
  const opts: Opt[] = pr.options.map((o) => {
    if (pr.kind === 'mode') return { value: o, label: (src && top ? effectAt(src, top.effectIndex)?.modes?.[o]?.label : undefined) ?? `Lựa chọn ${o + 1}` };
    if (pr.kind === 'zone') return { value: o, label: o < 5 ? `Ô quái ${o + 1}${v().pendingExtra?.method === 'link' ? ' · mũi tên Link' : ''}` : `Ô Extra ${(o === 5) === (ME === 0) ? 'trái' : 'phải'}` };
    if (pr.kind === 'replay' && o === REPLAY_DIRECT) return { value: o, label: 'Tấn công trực tiếp' };
    if (pr.kind === 'replay' && o === REPLAY_CANCEL) return { value: o, label: 'Huỷ tấn công' };
    return { value: o, uid: o };
  });
  const range = pr.min === pr.max ? `${pr.min}` : `${pr.min}–${pr.max}`;
  ask({
    title: PROMPT_TITLE[pr.kind] ?? 'Chọn', desc: `${src && (pr.kind === 'target' || pr.kind === 'cost' || pr.kind === 'mode') ? `"${src.name}": ` : ''}chọn ${range}.`,
    opts, min: pr.min, max: pr.max, onOk: respond,
  });
}

// ---------- chi tiết lá ----------
let hideTimer = 0;
function showDetail(uid: number | null): void {
  clearTimeout(hideTimer);
  const det = $('detail');
  const c = uid !== null ? inst(uid) : null;
  const d = uid !== null ? defOf(uid) : null;
  if (!c || !d || (!c.faceUp && c.controller !== ME)) return void (hideTimer = window.setTimeout(() => (det.hidden = true), 160));
  det.hidden = false;
  const cv = cardView(d);
  const st = shown!.stats[uid!];
  const stats = cv.kind !== 'monster' ? '' : `ATK ${st?.atk ?? cv.atk} · DEF ${st?.def ?? cv.def}`;
  const info = h(`<div class="detail-info"><h4></h4><div class="detail-meta">${kindLabel(cv)}${stats ? ` · <b>${stats}</b>` : ''}</div><p class="detail-text"></p></div>`);
  info.querySelector('h4')!.textContent = cv.name;
  info.querySelector('.detail-text')!.textContent = cv.text ?? cv.flavor ?? '';
  det.replaceChildren(renderCard(cv, { size: 'lg', atk: st?.atk }), info);
}
const detailFor = (uid: number) => showDetail(uid);
document.addEventListener('mouseover', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('.mc[data-uid]');
  if (el && shown) detailFor(Number(el.dataset.uid));
  else if (selected === null && shown) showDetail(null);
});

function openPile(key: string): void {
  const [p, kind] = key.split(':') as [string, 'gy' | 'banished' | 'deck' | 'extra'];
  const pid = Number(p) as PlayerId;
  const names = { gy: 'Mộ', banished: 'Vùng loại bỏ', deck: 'Bộ bài', extra: 'Extra Deck' };
  $('pile-title').textContent = `${names[kind]} của ${pid === ME ? 'bạn' : 'bot'}`;
  const list = v().players[pid][kind];
  const visible = list.filter((u) => inst(u));
  $('pile-grid').replaceChildren(
    ...(visible.length
      ? visible.map((u) => {
          const el = cardEl(u, 'md', pid === ME ? { faceDown: false } : {});
          const items = pid === ME ? actionsFor(u) : [];
          if (items.length) el.onclick = () => { ($('prompt-pile') as HTMLDialogElement).close(); items[0]![1](); };
          return el;
        })
      : [h(`<p>${list.length ? `${list.length} lá, không xem được.` : 'Trống.'}</p>`)]),
  );
  ($('prompt-pile') as HTMLDialogElement).showModal();
  fitCards($('prompt-pile'));
}
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-close]')) b.onclick = () => b.closest('dialog')!.close();

$('pendulum-btn').onclick = () => {
  const action = myActions().find(a => a.type === 'pendulumSummon');
  if (action) send(action);
};
$('link-btn').onclick = () => {
  const links = myActions().filter(a => a.type === 'extraSummon' && a.method === 'link');
  ask({ title: 'Triệu hồi Link', desc: 'Chọn quái trong Extra Deck.', min: 1, max: 1, cancel: 'Huỷ',
    opts: links.flatMap((a, i) => a.type === 'extraSummon' ? [{ value: i, uid: a.uid }] : []), onOk: ([i]) => send(links[i]!) });
};

// ---------- nút pha ----------
$('phase-btn').onclick = () => {
  // prompt đang chờ mà hộp thoại đã đóng: mở lại
  if (shown && v().prompt?.player === ME && myActions().length && !($('choice') as HTMLDialogElement).open) return openPrompt();
  const acts = myActions();
  const next = acts.find((a) => a.type === 'nextPhase');
  if (!next) return toast(v().turnPlayer === OPP ? `Đang là lượt của ${who(OPP)}.` : 'Đang chờ, chưa chuyển pha được.');
  const m = $('phase-menu');
  m.hidden = !m.hidden;
  if (m.hidden) return;
  const b1 = h<HTMLButtonElement>(`<button>Sang ${phaseLabel()}</button>`);
  b1.onclick = () => { m.hidden = true; send(next); };
  const b2 = h<HTMLButtonElement>(`<button>Kết thúc lượt</button>`);
  b2.onclick = () => { m.hidden = true; autoEndTurn = v().turn; send(endTurnAction(acts)!); };
  m.replaceChildren(...(v().phase === 'end' ? [] : [b1]), b2);
};

let toastTimer = 0;
function toast(msg: string): void {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('is-on');
  void t.offsetWidth;
  t.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove('is-on'), 2400);
}

$('log-btn').onclick = () => ($('log').hidden = !$('log').hidden);
document.querySelector('[data-close-log]')!.addEventListener('click', () => ($('log').hidden = true));
$('quit-btn').onclick = () => { if (!match || v().winner !== null || confirm('Bỏ trận này và chọn lại bộ bài?')) backToSetup(); };
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeMenu(); $('phase-menu').hidden = true; $('log').hidden = true; showDetail(null); if (shown) render(); }
  const t = e.target as HTMLElement;
  if ((e.key === 'Enter' || e.key === ' ') && t.matches('.mc[data-uid], [data-pile]')) { e.preventDefault(); t.click(); }
});

// ---------- kết quả ----------
async function showResult(winner: PlayerId | 'draw'): Promise<void> {
  if (resultShown) return;
  resultShown = true;
  const res = winner === 'draw' ? 'draw' : winner === ME ? 'win' : 'lose';
  const el = await playResultFx(res);
  const box = h(`<div class="result-actions"><p></p><small></small><button class="btn btn--primary">Chơi lại</button><button class="btn">Đổi bộ bài</button></div>`);
  box.querySelector('p')!.textContent = res === 'win' ? `Bạn thắng ${who(OPP)}!` : res === 'lose' ? `${who(OPP)} thắng. Gỡ lại không?` : 'Hoà.';
  if (botGame) {
    // ví tự chặn cộng 2 lần cùng matchId, ván quá ngắn không tính
    const r = reportMatchEnd({ matchId: `bot-${botGame.seed}`, me: ME, winner, vs: 'bot', turns: v().turn });
    box.querySelector('small')!.textContent = settlementText(r);
  }
  const [again, change] = box.querySelectorAll('button');
  again!.onclick = () => { el.remove(); if (botGame) start(); else location.href = location.pathname; };
  change!.onclick = () => { el.remove(); backToSetup(); };
  if (!botGame) (again!.textContent = 'Về màn chọn bộ'), change!.remove();
  el.append(box);
}

// ---------- chọn bộ & vào trận ----------
function renderSetup(): void {
  for (const [id, get, set] of [['pick-me', () => deckMe, (x: string) => (deckMe = x)], ['pick-bot', () => deckBot, (x: string) => (deckBot = x)]] as const) {
    $(id).replaceChildren(
      ...DECKS.map((d) => {
        const b = h<HTMLButtonElement>(`<button class="deck-opt${get() === d.id ? ' is-on' : ''}" aria-pressed="${get() === d.id}"></button>`);
        const face = CARD_DB[d.list.main.find((x) => CARD_DB[x]!.kind === 'monster')!]!;
        b.append(renderCard(cardView(face), { size: 'sm' }), h(`<b>${d.name}</b>`));
        b.onclick = () => { set(d.id); renderSetup(); };
        return b;
      }),
    );
  }
}

/** Vào trận với một Match có sẵn (đấu bot, hoặc Match của src/net cho chơi qua mạng). Màn trận chỉ dùng subscribe/submit/viewOf,
 *  không gọi match.state(). names theo ghế [0, 1]; db: kho lá để vẽ (CARD_DB + lá tự tạo). */
export function startDuel(o: { match: Match; me: PlayerId; names: [string, string]; db: Record<string, CardDef> }): void {
  match?.dispose();
  queue.length = 0;
  shown = null;
  logLen = 0;
  resultShown = false;
  autoEndTurn = null;
  skipPhasePrompts = false;
  ME = o.me;
  OPP = (1 - o.me) as PlayerId;
  NAMES = o.names;
  if (DB !== o.db) views.clear();
  DB = o.db;
  $('setup').hidden = true;
  match = o.match;
  void playDuelStartFx({ me: o.names[ME], opp: o.names[OPP] });
  match.subscribe(ME, onUpdate);
}

function start(): void {
  const decks = [DECKS.find((d) => d.id === deckMe)!.list, DECKS.find((d) => d.id === deckBot)!.list] as const;
  const seed = Date.now() % 2147483647;
  botGame = { seed };
  const m = createMatch({ decks: [decks[0], decks[1]], seed, players: [{ kind: 'local' }, { kind: 'bot' }], botDelayMs: BOT_DELAY });
  startDuel({ match: m, me: 0, names: ['Bạn', 'Bot'], db: CARD_DB });
}

function backToSetup(): void {
  match?.dispose();
  match = null;
  shown = null;
  queue.length = 0;
  ($('choice') as HTMLDialogElement).close();
  $('setup').hidden = false;
  renderSetup();
}

$('start').onclick = start;
renderSetup();
// ?room=XXXXXX hoặc ?net: khung Tạo/Vào phòng của src/net thay cho màn chọn bộ, kết nối xong gọi startDuel
mountNetIfAsked((o) => { botGame = null; startDuel(o); });
