type Point = { x: number; y: number };

const frames = (element: HTMLElement, keyframes: Keyframe[], duration: number) =>
  element.animate(keyframes, { duration, easing: 'cubic-bezier(.16,.74,.22,1)', fill: 'both' }).finished;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function duelEffects(layer: HTMLElement) {
  function position(element: Element): Point {
    const bounds = layer.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2 - bounds.left, y: rect.top + rect.height / 2 - bounds.top };
  }

  function add(className: string, { x, y }: Point): HTMLDivElement {
    const effect = document.createElement('div');
    effect.className = 'fx ' + className;
    effect.style.left = x + 'px';
    effect.style.top = y + 'px';
    layer.append(effect);
    return effect;
  }

  async function animate(element: HTMLElement, keyframes: Keyframe[], duration: number): Promise<void> {
    try { await frames(element, keyframes, duration); }
    finally { element.remove(); }
  }

  function burst(point: Point, kind: 'mint' | 'gold' | 'ember', strength: number): Promise<void[]> {
    const circle = add('fx-ring fx-' + kind, point);
    const particles = Array.from({ length: 14 }, (_, i) => {
      const angle = i * Math.PI / 7 + .4;
      const distance = strength * (.46 + (i % 4) * .16);
      const move = 'translate(' + Math.cos(angle) * distance + 'px,' + Math.sin(angle) * distance + 'px)';
      const shard = add('fx-shard fx-' + kind, point);
      return animate(shard, [
        { transform: 'translate(0, 0) scale(.35)', opacity: 0 },
        { opacity: 1, offset: .16 },
        { transform: move + ' rotate(' + (i * 36 + 90) + 'deg) scale(.2)', opacity: 0 },
      ], 330 + (i % 4) * 62);
    });
    return Promise.all([
      animate(circle, [
        { transform: 'translate(-50%,-50%) scale(.24) rotate(-32deg)', opacity: .95 },
        { transform: 'translate(-50%,-50%) scale(1.4) rotate(36deg)', opacity: 0 },
      ], 510),
      ...particles,
    ]);
  }

  async function summon(card: HTMLElement, target: HTMLElement, land: () => void): Promise<void> {
    if (reduced()) { land(); return; }
    const from = position(card);
    const to = position(target);
    const width = card.offsetWidth;
    const flyer = add('fx-card', from);
    const copy = card.cloneNode(true) as HTMLElement;
    copy.style.setProperty('--card-md', width + 'px');
    flyer.append(copy);
    const motion = 'translate(' + (to.x - from.x) + 'px,' + (to.y - from.y) + 'px)';
    await animate(flyer, [
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
      { transform: motion + ' translate(-50%,-54%) rotate(-7deg) scale(.88)', opacity: 1, offset: .84 },
      { transform: motion + ' translate(-50%,-50%) scale(.62)', opacity: .5 },
    ], 420);
    land();
    await burst(to, 'mint', 91);
  }

  async function attack(source: HTMLElement, destination: HTMLElement, damage: number, hit: () => void): Promise<void> {
    if (reduced()) { hit(); return; }
    const from = position(source);
    const to = position(destination);
    const x = to.x - from.x;
    const y = to.y - from.y;
    const beam = add('fx-slash', from);
    beam.style.width = Math.hypot(x, y) + 'px';
    const angle = 'rotate(' + Math.atan2(y, x) + 'rad)';
    await animate(beam, [
      { transform: angle + ' scaleX(.08) scaleY(.18)', opacity: .1 },
      { transform: angle + ' scaleX(1) scaleY(1)', opacity: 1, offset: .63 },
      { transform: angle + ' scaleX(1.08) scaleY(.25)', opacity: .55 },
    ], 300);
    hit();
    const text = add('fx-damage number', to);
    text.textContent = '−' + damage;
    await Promise.all([
      burst(to, 'gold', 117),
      animate(text, [
        { transform: 'translate(-50%, -34%) scale(.74)', opacity: .55 },
        { transform: 'translate(-50%, -72%) scale(1)', opacity: 1, offset: .28 },
        { transform: 'translate(-50%, -136%) scale(1)', opacity: 0 },
      ], 560),
    ]);
  }

  async function destroy(source: HTMLElement, grave: HTMLElement, removeCard: () => void): Promise<void> {
    if (reduced()) { removeCard(); return; }
    const from = position(source);
    const to = position(grave);
    const spark = add('fx-ash', from);
    removeCard();
    await Promise.all([
      burst(from, 'ember', 100),
      animate(spark, [
        { transform: 'scale(1.3)', opacity: 1 },
        { transform: 'translate(' + (to.x - from.x) + 'px,' + (to.y - from.y) + 'px) scale(.35)', opacity: .15 },
      ], 520),
    ]);
  }

  async function chain(zone: HTMLElement, link: number): Promise<void> {
    if (reduced()) return;
    const point = position(zone);
    const token = add('fx-chain number', point);
    token.textContent = String(link);
    await Promise.all([
      burst(point, link === 2 ? 'mint' : 'gold', 74),
      animate(token, [
        { transform: 'translate(-50%,-50%) scale(.45)', opacity: 0 },
        { transform: 'translate(-50%,-61%) scale(1)', opacity: 1, offset: .3 },
        { transform: 'translate(-50%,-92%) scale(.95)', opacity: 0 },
      ], 560),
    ]);
  }

  return { summon, attack, destroy, chain };
}
