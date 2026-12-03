type Point = { x: number; y: number };
type BurstColor = 'mint' | 'gold' | 'ember';

const colors: Record<BurstColor, readonly [rim: string, haze: string, spark: string]> = {
  mint: ['#aeffbc', '#8df3ac88', '#ecffb8'],
  gold: ['#fff0ad', '#ffc36b91', '#fff6cd'],
  ember: ['#ffc299', '#f184576d', '#ffe4b0'],
};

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

  function burst(point: Point, kind: BurstColor, strength: number): Promise<void> {
    const mark = add('fx-burst', point);
    const canvas = document.createElement('canvas');
    const size = Math.round(strength * 2);
    canvas.width = canvas.height = Math.ceil(size * Math.min(1.5, devicePixelRatio));
    canvas.style.width = size + 'px';
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      mark.remove();
      return Promise.resolve();
    }
    mark.append(canvas);
    const scale = canvas.width / 200;
    ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
    const [rim, haze, spark] = colors[kind];
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 92);
    light.addColorStop(0, '#fff7c79e');
    light.addColorStop(.18, haze);
    light.addColorStop(.45, 'transparent');
    light.addColorStop(.66, haze);
    light.addColorStop(1, 'transparent');
    ctx.fillStyle = light;
    ctx.fillRect(-100, -100, 200, 200);
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 49, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = spark;
    for (let i = 0; i < 14; i++) {
      const distance = 55 + (i % 4) * 12;
      ctx.rotate(Math.PI / 7);
      ctx.beginPath();
      ctx.moveTo(distance - 4, -1);
      ctx.lineTo(distance + 5, -2);
      ctx.lineTo(distance + 2, 3);
      ctx.closePath();
      ctx.fill();
    }
    // Một ảnh compositing cho cả vòng và các mảnh sáng.
    return animate(mark, [
      { transform: 'translate(-50%,-50%) scale(.22) rotate(-28deg)', opacity: .58 },
      { transform: 'translate(-50%,-50%) scale(.75) rotate(-8deg)', opacity: 1, offset: .24 },
      { transform: 'translate(-50%,-50%) scale(1.35) rotate(29deg)', opacity: 0 },
    ], 510);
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
