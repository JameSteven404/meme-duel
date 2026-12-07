import { renderCard, type CardView } from '../src/ui/card';
import { artCoversFrame, DEFAULT_ART, MAX_ART_SCALE, MIN_ART_SCALE, panArt, rotateArt, zoomArt, type ArtSettings } from '../src/ui/card/art-adjustment';
import { artLayers, setArtStyle } from '../src/ui/card/art-media';
import { detailArtRatio } from '../src/ui/card/spec';
import { ArtHistory } from './images-review.art-drafts';
import { bindArtGestures } from './images-review.gestures';

interface Session {
  card: CardView;
  initial: ArtSettings | null;
  title: string;
  onChange: (art: ArtSettings | null) => string;
}

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const button = (id: string) => el<HTMLButtonElement>(id);
const input = (id: string) => el<HTMLInputElement>(id);
const select = (id: string) => el<HTMLSelectElement>(id);

export function createArtEditor() {
  const root = el('art-editor'), comparison = el('image-comparison');
  const frame = el('art-frame'), handle = button('art-handle'), guides = el('art-guides');
  const crop = el('art-crop'), faded = el('art-faded');
  const preview = el('art-preview'), previewCard = el('art-preview-card');
  const zoom = input('art-zoom'), angle = input('art-angle');
  const fit = select('art-fit'), background = select('art-background');
  const undo = button('art-undo'), redo = button('art-redo'), reset = button('art-reset');
  const tools = el<HTMLFieldSetElement>('art-tools'), warning = el('art-gaps'), status = el('art-status');
  const image = '<img alt="" decoding="async" draggable="false">';
  crop.innerHTML = artLayers(image);
  faded.innerHTML = artLayers(image, false);
  const main = crop.querySelector<HTMLImageElement>('.art-adjust-transform img')!;
  const stageImages = [...frame.querySelectorAll('img')];

  zoom.min = String(MIN_ART_SCALE * 100);
  zoom.max = String(MAX_ART_SCALE * 100);
  let session: Session | undefined;
  let history = new ArtHistory(null);
  let current: ArtSettings = DEFAULT_ART;
  let sourceRatio = 0;
  let cardArt: HTMLElement | null = null;

  function showGuides(buttonId: string, className: string): void {
    const toggle = button(buttonId);
    toggle.onclick = () => toggle.setAttribute('aria-pressed', String(guides.classList.toggle(className)));
  }
  showGuides('art-grid', 'is-grid');
  showGuides('art-center', 'is-centered');

  function draw(art: ArtSettings): void {
    current = art;
    for (const layer of [crop, faded, cardArt]) if (layer) setArtStyle(layer, art);
    zoom.value = String(Number((art.scale * 100).toFixed(2)));
    angle.value = String(Number(art.rotate.toFixed(2)));
    fit.value = art.fit;
    background.value = art.background;
    if (sourceRatio) {
      // Dùng kích thước theo tỉ lệ chuẩn để báo hở độc lập với làm tròn CSS và DPR.
      const ratio = detailArtRatio(session?.card.pendulum);
      warning.hidden = artCoversFrame(art, { width: ratio, height: 1 }, sourceRatio);
    }
  }

  function refresh(save = false): void {
    draw(history.current ?? DEFAULT_ART);
    undo.disabled = !history.canUndo;
    redo.disabled = !history.canRedo;
    reset.disabled = history.current === null;
    if (save && session) {
      const message = session.onChange(history.current);
      if (status.textContent !== message) status.textContent = message;
    }
  }

  function commit(art: ArtSettings | null): void {
    refresh(history.commit(art));
  }

  const finishGestures = bindArtGestures(frame, handle, {
    read: () => sourceRatio ? current : null,
    draw,
    commit,
  });

  function change(transform: (art: ArtSettings) => ArtSettings | null): void {
    if (!sourceRatio) return;
    finishGestures();
    commit(transform(current));
  }

  root.querySelectorAll<HTMLButtonElement>('[data-art-zoom]').forEach((control) => {
    control.onclick = () => change((art) => zoomArt(art, control.dataset.artZoom === 'in' ? art.scale * 1.1 : art.scale / 1.1));
  });
  root.querySelectorAll<HTMLButtonElement>('[data-art-angle]').forEach((control) => {
    control.onclick = () => change((art) => rotateArt(art, Number(control.dataset.artAngle)));
  });
  handle.onclick = (event) => { if (!event.detail) change((art) => rotateArt(art, 15)); };
  zoom.onchange = () => {
    const value = zoom.valueAsNumber;
    change((art) => Number.isFinite(value) ? zoomArt(art, value / 100) : art);
  };
  angle.onchange = () => {
    const value = angle.valueAsNumber;
    change((art) => Number.isFinite(value) ? { ...art, rotate: Math.max(-180, Math.min(180, value)) } : art);
  };
  fit.onchange = () => {
    const value = fit.value as ArtSettings['fit'];
    change((art) => ({ ...art, fit: value }));
  };
  background.onchange = () => {
    const value = background.value as ArtSettings['background'];
    change((art) => ({ ...art, background: value }));
  };
  reset.onclick = () => change(() => null);

  function stepHistory(forward: boolean): void {
    finishGestures();
    if (forward ? !history.canRedo : !history.canUndo) return;
    if (forward) history.redo();
    else history.undo();
    refresh(true);
    if (document.activeElement === (forward ? redo : undo) && (forward ? redo.disabled : undo.disabled)) {
      frame.focus({ preventScroll: true });
    }
  }
  undo.onclick = () => stepHistory(false);
  redo.onclick = () => stepHistory(true);

  const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function keydown(event: KeyboardEvent): boolean {
    if (!session || event.isComposing || event.altKey) return false;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      stepHistory(event.shiftKey);
      return true;
    }
    const direction = Object.hasOwn(arrows, event.key) ? arrows[event.key] : undefined;
    if (direction && event.target === frame && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      const [x, y] = direction, step = event.shiftKey ? 10 : 1;
      change((art) => panArt(art, { x: x * step, y: y * step }, frame.getBoundingClientRect()));
      return true;
    }
    return root.contains(event.target as Node);
  }

  function setOpen(open: boolean): void {
    root.hidden = preview.hidden = el('art-shortcuts').hidden = !open;
    comparison.hidden = el('review-shortcuts').hidden = open;
  }

  function close(): void {
    if (!session) return;
    finishGestures();
    sourceRatio = 0;
    session = undefined;
    previewCard.replaceChildren();
    cardArt = null;
    setOpen(false);
  }

  function open(next: Session): void {
    close();
    session = next;
    history = new ArtHistory(next.initial);
    warning.hidden = true;
    status.textContent = 'Đang tải ảnh…';
    tools.disabled = handle.disabled = true;
    el('art-title').textContent = next.title;
    frame.style.setProperty('--art-frame-ratio', String(detailArtRatio(next.card.pendulum)));
    frame.setAttribute('aria-busy', 'true');
    for (const img of stageImages) img.src = next.card.image!;
    const view = renderCard(next.card, { mode: 'detail', artAdjustment: next.initial ?? DEFAULT_ART });
    previewCard.replaceChildren(view);
    cardArt = view.querySelector('.art-adjust-viewport');
    setOpen(true);
    refresh();
    frame.focus();
    void main.decode().then(() => {
      if (session !== next) return;
      sourceRatio = main.naturalWidth / main.naturalHeight;
      for (const layer of [crop, faded]) layer.style.setProperty('--art-source-ratio', String(sourceRatio));
      frame.removeAttribute('aria-busy');
      tools.disabled = handle.disabled = false;
      status.textContent = '';
      refresh();
    }, () => {
      if (session !== next) return;
      frame.removeAttribute('aria-busy');
      status.textContent = 'Ảnh chưa tải được. Mở lại trình chỉnh để thử lại.';
    });
  }

  return { open, close, keydown, get active() { return !!session; } };
}
