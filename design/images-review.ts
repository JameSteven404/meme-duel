import { h, mountNav } from './shared';
import { CARDS, IMAGES, CROPS, loadContext, loadReview, searchKey } from './images-review.data';
import type { Candidate, Crop, Entry, Hint } from './images-review.data';
import { ArtDrafts, type ArtDraft } from './images-review.art-drafts';
import { createArtEditor } from './images-review.editor';
import { reviewExport, type Decision, type Draft } from './images-review.export';
import { artAdjustmentFor } from '../src/ui/card/art-media';

type Status = 'pending' | 'official' | 'chosen' | 'missing';

const STATUS: Record<Status, string> = {
  pending: 'Cần duyệt', official: 'Đã gắn chính thức', chosen: 'Đã chọn trong máy này',
  missing: 'Cần ảnh mới',
};
const CONFIDENCE: Record<Hint['confidence'], string> = { high: 'Chắc chắn', medium: 'Khá chắc', low: 'Cần xem kỹ' };
const POSITION: Record<Crop, string> = {
  center: 'center', top: 'center top', bottom: 'center bottom',
  left: 'left center', right: 'right center', contain: 'center',
};
const KEY = 'meme-duel.images-review.v3';
const PAGE = 30;

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const button = (id: string) => $<HTMLButtonElement>(id);
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => '&#' + ch.charCodeAt(0) + ';');
const imageUrl = (file: string) => IMAGES + encodeURIComponent(file);
const officialUrl = (e: Entry) => CARDS + encodeURIComponent(e.id) + '.webp';

function stored<T>(key: string): Map<string, T> {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? '{}');
    if (data && typeof data === 'object' && !Array.isArray(data)) return new Map(Object.entries(data));
  } catch { /* trình duyệt chặn bộ nhớ hoặc dữ liệu cũ bị hỏng */ }
  return new Map();
}

mountNav();
const decisions = stored<Decision>(KEY);
// v2 chỉ lưu số thứ tự. Ứng viên mới có thể đã chèn lên đầu kể từ khi chọn.
const legacy = stored<{ status: string }>('meme-duel.images-review.v2');
const drafts = new Map<string, Draft>();
const artDrafts = new ArtDrafts({
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
});
const grid = $('grid'), stats = $('stats'), empty = $('empty'), sentinel = $('sentinel');
const fGroup = $<HTMLSelectElement>('f-group'), fStatus = $<HTMLSelectElement>('f-status'), fQ = $<HTMLInputElement>('f-q');
const replaceMode = $<HTMLInputElement>('replace-mode');
const start = button('start-review'), bulk = button('bulk'), exportButton = button('export');
const dialog = $<HTMLDialogElement>('review'), title = $('review-title');
const strip = $('candidate-strip'), media = $('review-media');
const selectCrop = $<HTMLSelectElement>('crop'), showRejected = $<HTMLInputElement>('show-rejected');
const showOriginal = button('show-original'), approve = button('approve'), reject = button('reject'), undo = button('undo-choice');
const editOfficial = button('edit-official-art'), editCandidate = button('edit-candidate-art');
const artEditor = createArtEditor();

let shown: Entry[] = [], drawn = 0;
let queue: Entry[] = [], index = 0;
let galleryChanged = false, original = false, exporting = false, approving = false;
let focusOrigin: HTMLElement | null = null;
let context: Awaited<ReturnType<typeof loadContext>> | undefined;
let artRequest = 0;
let artOrigin = editOfficial;

function announce(text: string): void {
  $('notice').textContent = text;
  $('notice').hidden = !text;
}

function save(): void {
  try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(decisions))); }
  catch { announce('Trình duyệt chưa lưu được quyết định. Hãy xuất kết quả trước khi đóng trang.'); }
}

const { entries, hints } = await loadReview().catch((err: unknown) => {
  stats.textContent = 'Không tải được kho ảnh. Hãy tải lại trang.';
  throw err;
});

const collator = new Intl.Collator('vi', { numeric: true });
const order = (a: Entry, b: Entry) => collator.compare(a.src, b.src) || collator.compare(a.code, b.code);
entries.sort(order);
for (const e of entries) {
  e.candidates.sort((a, b) => Number(a.audit) - Number(b.audit) || Number(!!b.source) - Number(!!a.source));
}

const groups = new Map<string, Entry[]>();
const files = new Map<string, Entry[]>();
for (const e of entries) {
  const group = groups.get(e.sys) ?? [];
  const file = files.get(e.src) ?? [];
  group.push(e);
  file.push(e);
  groups.set(e.sys, group);
  files.set(e.src, file);
}
fGroup.append(...[...groups].map(([name, es]) => new Option((name || 'Chưa ghi hệ') + ' (' + es.length + ')', 'sys:' + name)));
const fileOptions = h<HTMLOptGroupElement>('<optgroup label="File bài"></optgroup>');
fileOptions.append(...[...files.keys()].filter(Boolean).map((name) => new Option(name, 'file:' + name)));
fGroup.append(fileOptions);
selectCrop.append(...Object.entries(CROPS).map(([key, name]) => new Option(name, key)));

function rejectedImage(e: Entry, c: Candidate): boolean {
  const saved = decisions.get(e.id);
  if (saved?.kind === 'approve' && saved.file === c.file) return false;
  return e.rejected.includes(c.file) || (saved?.kind === 'reject' && saved.files.includes(c.file));
}

function statusOf(e: Entry): Status {
  if (e.official) return 'official';
  const saved = decisions.get(e.id);
  if (saved?.kind === 'approve' && !saved.replaceIfSha256 && e.candidates.some((c) => c.file === saved.file)) return 'chosen';
  if (e.candidates.some((c) => !c.audit && !rejectedImage(e, c))) return 'pending';
  return 'missing';
}

const visibleCandidates = (e: Entry, show = false) => show ? e.candidates : e.candidates.filter((c) => !rejectedImage(e, c));

function hintFor(e: Entry): Hint | undefined {
  const hint = hints[e.id];
  const c = e.candidates.find((c) => c.file === hint?.file);
  return c && !c.audit && !rejectedImage(e, c) && hint.confidence in CONFIDENCE ? hint : undefined;
}

function pickFor(e: Entry, visible: Candidate[]): Draft | undefined {
  const saved = decisions.get(e.id), draft = drafts.get(e.id), hint = hintFor(e);
  if (draft && visible.some((c) => c.file === draft.file)) return draft;
  if (saved?.kind === 'approve' && visible.some((c) => c.file === saved.file)) return saved;
  if (hint && visible.some((c) => c.file === hint.file)) return { file: hint.file, crop: hint.crop ?? 'center' };
  return visible[0] && { file: visible[0].file, crop: 'center' };
}

function hintLabel(hint: Hint, n: number): string {
  return '<strong class="confidence--' + hint.confidence + '">Gợi ý · ảnh ' + n + ' · ' + CONFIDENCE[hint.confidence] + '</strong>';
}

function sourceBadge(c: Candidate | undefined): string {
  return c?.source
    ? '<span class="badge badge--new">MỚI · ' + c.source + '</span>'
    : '<span class="badge badge--dark">Ảnh cũ</span>';
}

function statusLabel(status: Status): string {
  return '<span class="status--' + status + '">' + STATUS[status] + '</span>';
}

function savedLabel(e: Entry): string {
  const saved = decisions.get(e.id);
  if (saved?.exported) return ' · Đã xuất';
  if (e.official && saved?.kind === 'approve' && saved.replaceIfSha256) return ' · Đã chọn ảnh thay thế';
  const old = legacy.get(e.id);
  return !e.official && !saved && (old?.status === 'approved' || old?.status === 'rejected') ? ' · Cần xác nhận lựa chọn cũ' : '';
}

function tile(e: Entry): HTMLElement {
  const status = statusOf(e), visible = visibleCandidates(e), pick = pickFor(e, visible);
  const c = visible.find((c) => c.file === pick?.file);
  const src = e.official ? officialUrl(e) : c ? imageUrl(c.file) : '';
  const hint = hintFor(e);
  const badge = e.official ? '<span class="badge badge--dark">Ảnh chính thức</span>' : c ? sourceBadge(c) : '';
  const count = visible.length ? '<span class="badge badge--dark">' + visible.length + ' ứng viên</span>' : '';
  const img = src ? '<img alt="" loading="lazy" decoding="async" src="' + esc(src) + '">' : '';
  const el = h('<article class="tile" data-status="' + status + '">' +
    '<div class="thumb-wrap"><button class="thumb" aria-label="' + esc((img ? '' : STATUS[status] + ' · ') + 'Xem ảnh lá ' + e.name) + '">' +
    (img && pick?.crop === 'contain' && !e.official ? '<span class="photo-fit">' + img + '</span>' : img) +
    (img ? '' : '<span class="photo-empty">' + STATUS[status] + '</span>') + '</button>' +
    (img ? '<span class="thumb-labels">' + badge + count + '</span>' : '') +
    '</div><div class="tile-copy"><p class="tile-meta">' + esc([e.code, e.sys].filter(Boolean).join(' · ')) +
    '</p><p class="tile-name">' + esc(e.name) + '</p><p class="tile-meta">' + statusLabel(status) + savedLabel(e) + '</p>' +
    (hint && !e.official ? '<p class="tile-hint" title="' + esc(hint.reason) + '">' + hintLabel(hint, visible.findIndex((c) => c.file === hint.file) + 1) + '</p>' : '') +
    '</div></article>');
  const thumb = el.querySelector('button')!;
  const preview = thumb.querySelector('img');
  if (preview && pick && !e.official) preview.style.objectPosition = POSITION[pick.crop];
  thumb.onclick = () => openReview(e, thumb);
  return el;
}

function scope(): Entry[] {
  const group = fGroup.value;
  if (!group) return entries;
  return (group.startsWith('sys:') ? groups.get(group.slice(4)) : files.get(group.slice(5))) ?? [];
}

function filtered(): Entry[] {
  const query = searchKey(fQ.value.trim());
  const selected = fStatus.value;
  return scope().filter((e) => {
    if (e.official !== replaceMode.checked || !e.search.includes(query)) return false;
    if (replaceMode.checked || selected === 'all') return true;
    if (selected === 'rejected') return e.rejected.length > 0 || decisions.get(e.id)?.kind === 'reject';
    return statusOf(e) === selected;
  });
}

function drawMore(): void {
  const next = shown.slice(drawn, drawn + PAGE);
  grid.append(...next.map(tile));
  drawn += next.length;
  sentinel.hidden = drawn >= shown.length;
}

function renderGrid(): void {
  shown = filtered();
  drawn = 0;
  grid.replaceChildren();
  drawMore();
  empty.hidden = shown.length > 0;
  empty.textContent = fQ.value ? 'Không tìm thấy lá khớp từ khóa và bộ lọc.'
    : fStatus.value === 'pending' && !replaceMode.checked ? 'Hệ này đã hết lá cần duyệt.' : 'Không có lá nào trong bộ lọc này.';
  updateStats();
}

function progress(es: Entry[]): [number, number] {
  return [es.filter((e) => e.official).length, es.length];
}

const progressLabel = ([done, total]: [number, number]) => 'Đã gắn ảnh ' + done + '/' + total;

function setProgress(key: 'group' | 'total', value: [number, number]): void {
  const bar = $<HTMLProgressElement>('progress-' + key);
  bar.max = value[1] || 1;
  bar.value = value[0];
  bar.setAttribute('aria-valuetext', progressLabel(value));
  $(key + '-count').textContent = progressLabel(value);
}

function bulkChoices() {
  if (!fGroup.value.startsWith('sys:') || replaceMode.checked) return [];
  return shown.flatMap((e) => {
    const hint = hintFor(e);
    const c = e.candidates.find((c) => c.file === hint?.file);
    return statusOf(e) === 'pending' && hint?.confidence === 'high' && c && !c.duplicate ? [{ e, hint }] : [];
  });
}

function exportable() {
  return entries.flatMap<{ e: Entry; saved: Decision }>((e) => {
    const saved = decisions.get(e.id);
    if (!saved || saved.exported) return [];
    if (saved.kind === 'approve') {
      return e.official === !!saved.replaceIfSha256 && e.candidates.some((c) => c.file === saved.file) ? [{ e, saved }] : [];
    }
    return !e.official && saved.files.some((file) => !e.rejected.includes(file)) ? [{ e, saved }] : [];
  });
}

function exportableArt() {
  return entries.flatMap<{ e: Entry; draft: ArtDraft }>((e) => {
    const draft = artDrafts.get(e.id);
    return e.official && draft?.imageSha256 && !draft.exported ? [{ e, draft }] : [];
  });
}

function updateStats(): void {
  $('progress-scope').hidden = !fGroup.value;
  $('group-name').textContent = !fGroup.value ? 'Mọi hệ' : fGroup.value.split(':').slice(1).join(':') || 'Chưa ghi hệ';
  setProgress('group', progress(scope()));
  setProgress('total', progress(entries));
  stats.textContent = shown.length + ' lá đang hiển thị · ' + entries.length + ' lá trong kho';
  start.disabled = !shown.length;
  const ready = bulkChoices().length;
  bulk.disabled = !ready;
  bulk.textContent = 'Duyệt hết gợi ý độ tin cậy cao' + (ready ? ' (' + ready + ')' : '');
  const changes = exportable().length + exportableArt().length;
  exportButton.disabled = !changes || exporting;
  $('export-count').textContent = String(changes);
}

new IntersectionObserver((xs) => {
  if (xs.some((x) => x.isIntersecting) && drawn < shown.length) drawMore();
}, { rootMargin: '100%' }).observe(sentinel);
button('load-more').onclick = drawMore;
let searchTimer = 0;
fGroup.onchange = fStatus.onchange = renderGrid;
fQ.oninput = () => {
  clearTimeout(searchTimer);
  searchTimer = window.setTimeout(renderGrid, 100);
};

function syncReplaceMode(): void {
  fStatus.disabled = replaceMode.checked;
  const value = fStatus.value;
  fStatus.querySelector('option[value="official"]')?.remove();
  if (replaceMode.checked) fStatus.append(new Option(STATUS.official, 'official', false, true));
  else fStatus.value = value === 'official' ? 'pending' : value;
  renderGrid();
}
replaceMode.onchange = syncReplaceMode;

function openReview(e: Entry, origin: HTMLElement): void {
  queue = shown.slice();
  index = queue.indexOf(e);
  focusOrigin = origin;
  galleryChanged = false;
  dialog.showModal();
  showCard();
}

function photo(src: string, label: string, crop: Crop): string {
  const visual = src ? '<img src="' + esc(src) + '" alt="' + esc(label) + '" decoding="async" ' +
    'style="object-position:' + POSITION[crop] + ';object-fit:' + (crop === 'contain' ? 'contain' : 'cover') + '">' :
    '<span class="photo-empty">Chưa có ảnh để so sánh</span>';
  return '<figure class="photo"><div class="photo-frame">' + visual + '</div><figcaption>' + esc(label) + '</figcaption></figure>';
}

function showMedia(e: Entry): void {
  const visible = visibleCandidates(e, showRejected.checked), pick = pickFor(e, visible);
  const n = visible.findIndex((c) => c.file === pick?.file);
  const custom = !!(pick && artDrafts.get(e.id, pick.file)?.adjustment);
  const hint = hintFor(e);
  media.classList.toggle('media--comparison', e.official);
  media.innerHTML = (e.official ? photo(officialUrl(e), 'Ảnh chính thức hiện tại', 'contain') : '') +
    photo(pick ? imageUrl(pick.file) : '', pick ? 'Ảnh ' + (n + 1) + ' · ' + (original ? 'Ảnh gốc' : CROPS[pick.crop]) : 'Ứng viên', original ? 'contain' : pick?.crop ?? 'center');
  selectCrop.value = pick?.crop ?? 'center';
  selectCrop.disabled = !pick || custom;
  showOriginal.disabled = !pick;
  showOriginal.setAttribute('aria-pressed', String(original));
  showOriginal.textContent = original ? 'Xem cắt vuông' : 'Xem ảnh gốc';
  $('rejected-toggle').hidden = !e.candidates.some((c) => rejectedImage(e, c));
  editOfficial.hidden = !e.official;
  editCandidate.hidden = !pick;
  editCandidate.textContent = custom ? 'Xem lại căn ảnh ứng viên' : 'Căn ảnh ứng viên';

  const previousScroll = strip.scrollLeft;
  strip.replaceChildren(...visible.map((c, i) => {
    const control = h<HTMLButtonElement>('<button class="candidate' + (c.audit ? ' candidate--audit' : '') + '" aria-pressed="' + (i === n) + '"' +
      ' title="' + esc(c.file) + '"><img alt="" loading="lazy" decoding="async" src="' + esc(imageUrl(c.file)) + '">' +
      '<strong>Ảnh ' + (i + 1) + '</strong>' + sourceBadge(c) +
      (rejectedImage(e, c) ? '<span class="badge badge--bad">Đã loại</span>' : '') +
      (c.audit ? '<span class="badge badge--bad">Audit loại</span>' : '') + '</button>');
    control.onclick = () => selectCandidate(c);
    return control;
  }));
  strip.scrollLeft = previousScroll;
  const selected = strip.children[n] as HTMLElement | undefined;
  if (selected) {
    const left = selected.offsetLeft - strip.offsetLeft;
    if (left < strip.scrollLeft) strip.scrollLeft = left;
    if (left + selected.offsetWidth > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = left + selected.offsetWidth - strip.clientWidth;
  }

  const suggestion = $('review-hint');
  const suggested = visible.findIndex((c) => c.file === hint?.file);
  suggestion.hidden = !hint || suggested < 0;
  suggestion.innerHTML = hint && suggested >= 0 ? hintLabel(hint, suggested + 1) + '<p>' + esc(hint.reason) + '</p>' : '';
  approve.disabled = !pick || approving;
  approve.textContent = e.official ? 'Chọn ảnh thay thế' : 'Duyệt ảnh';
  reject.hidden = e.official;
  reject.disabled = !visible.length;
  undo.hidden = !decisions.get(e.id);
  showSource(e, visible[n]);
}

function showSource(e: Entry, c?: Candidate): void {
  const area = $('candidate-source');
  area.replaceChildren();
  if (!c) return;
  const source = context?.candidates.find((x) => x.file === c.file);
  const warnings = [
    c.audit ? 'Audit loại' : '', rejectedImage(e, c) ? 'Bạn đã loại' : '',
    c.duplicate ? 'Cùng nguồn ảnh với ' + c.duplicate : '', c.lowRes ? 'Nguồn nhỏ' : '',
    c.unseen && hintFor(e)?.file !== c.file ? 'Manifest chưa xác nhận đã xem' : '',
  ].filter(Boolean);
  const links = [['Trang nguồn', source?.page], ['Ngữ cảnh', source?.context], ['Ảnh nguồn', source?.url]]
    .filter(([, url]) => url && /^https?:\/\//i.test(url))
    .map(([name, url]) => '<a href="' + esc(url!) + '" target="_blank" rel="noopener noreferrer">' + esc(name!) + '</a>');
  if (!warnings.length && !source) return;
  area.innerHTML = '<h3>Ảnh đang chọn</h3>' + (warnings.length ? '<p class="context-copy">' + esc(warnings.join(' · ')) + '</p>' : '') +
    (source?.note ? '<p class="context-copy">' + esc(source.note) + '</p>' : '') +
    (source?.license ? '<p class="context-copy">' + esc(source.license) + '</p>' : '') +
    (links.length ? '<p class="context-copy">' + links.join(' · ') + '</p>' : '');
}

function selectCandidate(c: Candidate): void {
  closeArt();
  const e = queue[index];
  const current = pickFor(e, visibleCandidates(e, showRejected.checked));
  const hint = hintFor(e);
  if (c.file !== current?.file) drafts.set(e.id, { file: c.file, crop: c.file === hint?.file ? hint.crop ?? 'center' : 'center' });
  showMedia(e);
  title.focus({ preventScroll: true });
}

function showCard(): void {
  closeArt();
  const e = queue[index];
  original = false;
  showRejected.checked = false;
  context = undefined;
  $('review-error').hidden = true;
  $('review-scroll').scrollTop = 0;
  strip.scrollLeft = 0;
  title.textContent = e.name;
  $('review-meta').innerHTML = esc([e.code, e.sys, e.src].filter(Boolean).join(' · ')) + '<br>' + statusLabel(statusOf(e)) + savedLabel(e);
  $('review-position').textContent = 'Lá ' + (index + 1) + '/' + queue.length;
  $('review-progress').textContent = progressLabel(progress(groups.get(e.sys) ?? [])) + ' trong hệ · ' +
    progressLabel(progress(entries)) + ' toàn kho';
  button('previous').disabled = index === 0;
  button('next').disabled = index === queue.length - 1;
  $('review-context').textContent = 'Đang tải hiệu ứng và meme gốc…';
  showMedia(e);
  title.focus({ preventScroll: true });

  void loadContext(e).then((data) => {
    if (!dialog.open || queue[index] !== e) return;
    context = data;
    $('review-context').innerHTML =
      '<h3>Hiệu ứng</h3><p class="effect-text">' + esc(data.text || 'Chưa có chữ hiệu ứng trong dữ liệu.') + '</p>' +
      '<h3>Meme gốc</h3><p class="context-copy">' + esc(data.meme || 'Chưa ghi meme gốc.') + '</p>' +
      (data.origin && data.origin !== data.meme ? '<p class="context-copy">' + esc(data.origin) + '</p>' : '');
    const visible = visibleCandidates(e, showRejected.checked), pick = pickFor(e, visible);
    showSource(e, visible.find((c) => c.file === pick?.file));
  });

  requestAnimationFrame(() => {
    if (!dialog.open || queue[index] !== e) return;
    for (const neighbor of [queue[index + 1], queue[index - 1]]) {
      if (!neighbor) continue;
      void loadContext(neighbor);
      const pick = pickFor(neighbor, visibleCandidates(neighbor));
      if (pick) new Image().src = imageUrl(pick.file);
      if (neighbor.official) new Image().src = officialUrl(neighbor);
    }
  });
}

function closeArt(restoreFocus = false): void {
  artRequest++;
  if (!artEditor.active) return;
  artEditor.close();
  if (restoreFocus && dialog.open) {
    showMedia(queue[index]);
    artOrigin.focus();
  }
}

async function openArt(official: boolean): Promise<void> {
  const request = ++artRequest;
  const e = queue[index];
  const pick = official ? undefined : pickFor(e, visibleCandidates(e, showRejected.checked));
  const src = official ? officialUrl(e) : pick && imageUrl(pick.file);
  if (!src) return;
  $('review-error').hidden = true;
  const [data, imageSha256] = await Promise.all([
    context ?? loadContext(e),
    official ? currentSha(e).catch(() => undefined) : undefined,
  ]);
  if (request !== artRequest || !dialog.open || queue[index] !== e) return;
  if (pick && pickFor(e, visibleCandidates(e, showRejected.checked))?.file !== pick.file) return;
  if (!data.card || (official && !imageSha256)) {
    $('review-error').textContent = data.card ? 'Chưa xác nhận được ảnh chính thức. Hãy thử lại.' : 'Chưa đọc được dữ liệu khung của lá này.';
    $('review-error').hidden = false;
    return;
  }
  const draft = artDrafts.get(e.id, pick?.file);
  artOrigin = official ? editOfficial : editCandidate;
  artEditor.open({
    card: { ...data.card, id: e.id, image: src, imageSources: undefined },
    initial: draft && draft.imageSha256 === imageSha256 ? draft.adjustment : official ? artAdjustmentFor(e.id) ?? null : null,
    title: official ? 'Căn ảnh chính thức' : 'Căn ảnh ứng viên',
    onChange: (art) => {
      const saved = artDrafts.set(e.id, pick?.file, { adjustment: art ? { ...art, id: e.id } : null, imageSha256 });
      if (!saved) return 'Trình duyệt chưa lưu được bản nháp. Hãy xuất kết quả trước khi đóng trang.';
      return official ? 'Đã lưu nháp trên máy này.' : 'Đã lưu nháp. Duyệt ứng viên để đưa bản căn ảnh vào lượt xuất.';
    },
  });
}

editOfficial.onclick = () => { void openArt(true); };
editCandidate.onclick = () => { void openArt(false); };
button('art-close').onclick = () => closeArt(true);
dialog.addEventListener('cancel', (event) => {
  if (!artEditor.active) return;
  event.preventDefault();
  closeArt(true);
});

function step(delta: number, closeAtEnd = false): void {
  const next = index + delta;
  if (queue[next]) {
    index = next;
    showCard();
  } else if (closeAtEnd) dialog.close();
}

function decide(e: Entry, decision: Decision): void {
  decisions.set(e.id, decision);
  drafts.delete(e.id);
  galleryChanged = true;
  save();
  step(1, true);
}

async function currentSha(e: Entry): Promise<string> {
  const response = await fetch(officialUrl(e), { cache: 'no-cache' });
  if (!response.ok) throw new Error('Không đọc được ảnh chính thức.');
  const bytes = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('');
}

approve.onclick = async () => {
  const e = queue[index], pick = pickFor(e, visibleCandidates(e, showRejected.checked));
  if (!pick || approving) return;
  if (!e.official) {
    decide(e, { kind: 'approve', file: pick.file, crop: pick.crop });
    return;
  }
  approving = approve.disabled = true;
  try {
    const replaceIfSha256 = await currentSha(e);
    const current = pickFor(e, visibleCandidates(e, showRejected.checked));
    if (dialog.open && queue[index] === e && current?.file === pick.file && current.crop === pick.crop) {
      decide(e, { kind: 'approve', file: pick.file, crop: pick.crop, replaceIfSha256 });
    }
  } catch {
    if (dialog.open && queue[index] === e) {
      $('review-error').textContent = 'Chưa xác nhận được ảnh đang gắn. Hãy thử lại.';
      $('review-error').hidden = false;
    }
  } finally {
    approving = false;
    if (dialog.open) approve.disabled = !pickFor(queue[index], visibleCandidates(queue[index], showRejected.checked));
  }
};
reject.onclick = () => {
  const e = queue[index];
  if (!e.official && !reject.disabled) decide(e, { kind: 'reject', files: e.candidates.map((c) => c.file) });
};
undo.onclick = () => {
  const e = queue[index];
  decisions.delete(e.id);
  drafts.delete(e.id);
  galleryChanged = true;
  legacy.delete(e.id);
  save();
  showCard();
};
selectCrop.onchange = () => {
  const e = queue[index], pick = pickFor(e, visibleCandidates(e, showRejected.checked));
  if (!pick) return;
  drafts.set(e.id, { file: pick.file, crop: selectCrop.value as Crop });
  original = false;
  showMedia(e);
};
showRejected.onchange = () => showMedia(queue[index]);
showOriginal.onclick = () => { original = !original; showMedia(queue[index]); };
start.onclick = () => { if (shown[0]) openReview(shown[0], start); };
button('close-review').onclick = () => dialog.close();
button('previous').onclick = () => step(-1);
button('next').onclick = () => step(1);
button('skip').onclick = () => step(1, true);
dialog.onclose = () => {
  closeArt();
  if (galleryChanged) renderGrid();
  else updateStats();
  // Hộp thoại tự trả focus. Giữ nguyên nếu người dùng đã chuyển sang một điều khiển khác.
  const active = document.activeElement;
  if (active && active !== document.body && !dialog.contains(active)) return;
  if (focusOrigin?.isConnected && !(focusOrigin instanceof HTMLButtonElement && focusOrigin.disabled)) focusOrigin.focus({ preventScroll: true });
  else if (!start.disabled) start.focus({ preventScroll: true });
  else fQ.focus({ preventScroll: true });
};
dialog.onkeydown = (event) => {
  const target = event.target as HTMLElement;
  if (artEditor.keydown(event)) return;
  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || target.closest('input:not([type="checkbox"]), select, textarea, [contenteditable]')) return;
  const key = event.key.toLowerCase();
  if (key === 'enter' && target.closest('button, a')) return;
  if (!['arrowleft', 'arrowright', 'a', 'enter', 'r', 's'].includes(key) && !/^[1-9]$/.test(key)) return;
  event.preventDefault();
  if (event.repeat && key !== 'arrowleft' && key !== 'arrowright') return;
  if (key === 'arrowleft') step(-1);
  else if (key === 'arrowright') step(1);
  else if (key === 's') step(1, true);
  else if (key === 'r') reject.click();
  else if (key === 'a' || key === 'enter') approve.click();
  else {
    const c = visibleCandidates(queue[index], showRejected.checked)[Number(key) - 1];
    if (c) selectCandidate(c);
  }
};

bulk.onclick = () => {
  const todo = bulkChoices();
  const system = fGroup.value.slice(4);
  if (!todo.length || !confirm('Duyệt ' + todo.length + ' ảnh được gợi ý chắc chắn trong hệ ' + (system || 'chưa ghi') + '?')) return;
  for (const { e, hint } of todo) decisions.set(e.id, { kind: 'approve', file: hint.file, crop: hint.crop ?? 'center' });
  save();
  renderGrid();
  announce('Đã chọn ' + todo.length + ' ảnh trong máy này.');
};

exportButton.onclick = async () => {
  if (exporting) return;
  exporting = true;
  updateStats();
  try {
    const pending = exportable();
    const pendingArt = exportableArt();
    const hashes = new Map<string, Promise<string>>();
    function hash(e: Entry): Promise<string> {
      if (!hashes.has(e.id)) hashes.set(e.id, currentSha(e).catch(() => ''));
      return hashes.get(e.id)!;
    }
    const [verified, verifiedArt] = await Promise.all([
      Promise.all(pending.map(async (item) => {
        if (item.saved.kind !== 'approve' || !item.saved.replaceIfSha256) return item;
        return await hash(item.e) === item.saved.replaceIfSha256 ? item : null;
      })),
      Promise.all(pendingArt.map(async (item) => await hash(item.e) === item.draft.imageSha256 ? item : null)),
    ]);
    const batch = verified.flatMap((item) => item && decisions.get(item.e.id) === item.saved ? [item] : []);
    const artBatch = verifiedArt.flatMap((item) =>
      item && JSON.stringify(artDrafts.get(item.e.id)) === JSON.stringify(item.draft) ? [item] : []);
    const count = batch.length + artBatch.length;
    const skipped = pending.length + pendingArt.length - count;
    if (!count) {
      announce('Hãy mở lại lá để xác nhận ảnh chính thức hiện tại, rồi xuất lại.');
      return;
    }
    const exportedAt = new Date().toISOString();
    const payload = reviewExport(batch, artBatch, artDrafts, exportedAt);
    const data = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(data);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'approved-' + exportedAt.replace(/[:.]/g, '-') + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    for (const { e, saved } of batch) decisions.set(e.id, { ...saved, exported: true });
    for (const { e, draft } of artBatch) artDrafts.set(e.id, undefined, { ...draft, exported: true });
    announce('Đã xuất ' + batch.length + ' quyết định duyệt và ' + artBatch.length + ' lượt căn ảnh chính thức.' +
      (skipped ? ' Có ' + skipped + ' kết quả cần xác nhận lại ảnh chính thức.' : ''));
    save();
  } finally {
    exporting = false;
    renderGrid();
  }
};

const requestedId = new URLSearchParams(location.search).get('card');
const requested = requestedId && entries.find((e) => e.id === requestedId);
if (requested) {
  fQ.value = requested.id;
  fStatus.value = 'all';
  replaceMode.checked = requested.official;
  syncReplaceMode();
  openReview(requested, start);
  void openArt(requested.official);
} else {
  renderGrid();
  if (requestedId) announce('Không còn lá này trong danh sách duyệt ảnh.');
}
