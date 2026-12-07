import { panArt, rotateArt, zoomArt, type ArtPoint, type ArtSettings } from '../src/ui/card/art-adjustment';

interface Actions {
  read: () => ArtSettings | null;
  draw: (value: ArtSettings) => void;
  commit: (value: ArtSettings) => void;
}

const point = ({ clientX, clientY }: MouseEvent): ArtPoint => ({ x: clientX, y: clientY });
const delta = (a: ArtPoint, b: ArtPoint): ArtPoint => ({ x: a.x - b.x, y: a.y - b.y });
const midpoint = (a: ArtPoint, b: ArtPoint): ArtPoint => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a: ArtPoint, b: ArtPoint): number => Math.hypot(a.x - b.x, a.y - b.y);
const relative = (p: ArtPoint, r: DOMRect): ArtPoint => ({ x: (p.x - r.left) / r.width - 0.5, y: (p.y - r.top) / r.height - 0.5 });
const bearing = (p: ArtPoint, r: DOMRect): number => Math.atan2(p.y - r.top - r.height / 2, p.x - r.left - r.width / 2) * 180 / Math.PI;

export function bindArtGestures(frame: HTMLElement, handle: HTMLButtonElement, actions: Actions): () => void {
  const pointers = new Map<number, ArtPoint>();
  let start: { art: ArtSettings; points: ArtPoint[] } | undefined;
  let spin: { id: number; art: ArtSettings; angle: number } | undefined;
  let pending: ArtSettings | undefined;
  let wheelTimer: ReturnType<typeof setTimeout> | undefined;

  function flush(): void {
    clearTimeout(wheelTimer);
    if (pending) actions.commit(pending);
    pending = undefined;
  }

  function draw(art: ArtSettings): void {
    pending = art;
    actions.draw(art);
  }

  frame.addEventListener('wheel', (event) => {
    const art = actions.read();
    if (!art || pointers.size || spin || !event.deltaY || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const rect = frame.getBoundingClientRect();
    const factor = Math.exp(-event.deltaY * (event.deltaMode === 0 ? 0.002 : 0.06));
    draw(zoomArt(art, art.scale * factor, relative(point(event), rect)));
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(flush, 160);
  }, { passive: false });

  frame.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || spin || pointers.size >= 2) return;
    if (!pointers.size) flush();
    const art = actions.read();
    if (!art) return;
    event.preventDefault();
    frame.focus({ preventScroll: true });
    frame.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, point(event));
    start = { art, points: [...pointers.values()] };
  });

  frame.addEventListener('pointermove', (event) => {
    if (!start || !pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, point(event));
    const [a, b] = pointers.values(), [first, second] = start.points;
    const rect = frame.getBoundingClientRect();
    if (!a || !first || !rect.width || !rect.height) return;
    if (!b || !second) draw(panArt(start.art, delta(a, first), rect));
    else {
      const factor = distance(a, b) / Math.max(1, distance(first, second));
      draw(zoomArt(start.art, start.art.scale * factor, relative(midpoint(first, second), rect), relative(midpoint(a, b), rect)));
    }
  });

  function release(event: PointerEvent): void {
    if (!pointers.delete(event.pointerId)) return;
    const art = actions.read();
    start = art && pointers.size ? { art, points: [...pointers.values()] } : undefined;
    if (!pointers.size) flush();
  }
  frame.addEventListener('pointerup', release);
  frame.addEventListener('pointercancel', release);
  frame.addEventListener('lostpointercapture', release);

  handle.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || spin || pointers.size) return;
    flush();
    const art = actions.read();
    if (!art) return;
    handle.setPointerCapture(event.pointerId);
    spin = { id: event.pointerId, art, angle: bearing(point(event), frame.getBoundingClientRect()) };
  });
  handle.addEventListener('pointermove', (event) => {
    if (spin?.id !== event.pointerId) return;
    draw(rotateArt(spin.art, bearing(point(event), frame.getBoundingClientRect()) - spin.angle));
  });
  function releaseHandle(event: PointerEvent): void {
    if (spin?.id !== event.pointerId) return;
    spin = undefined;
    flush();
  }
  handle.addEventListener('pointerup', releaseHandle);
  handle.addEventListener('pointercancel', releaseHandle);
  handle.addEventListener('lostpointercapture', releaseHandle);

  return () => {
    pointers.clear();
    start = spin = undefined;
    flush();
  };
}
