import { playOnDocument, timeInMilliseconds, type MotionTime } from '../../../design/tokens/runtime';
export type { MotionTime } from '../../../design/tokens/runtime';

export type Point = Readonly<{ x: number; y: number }>;
type MotionEase = 'enter' | 'exit' | 'linear';
type Timing = { time: MotionTime; delay?: MotionTime; ease?: MotionEase };

const textToken = (style: CSSStyleDeclaration, name: string) =>
  style.getPropertyValue('--md-' + name).trim();

/** A scoped timeline. Callers apply their state changes even when a beat is skipped. */
export class MotionRun {
  private readonly rootStyle = getComputedStyle(document.documentElement);
  private readonly animations = new Set<Animation>();
  private readonly concealed = new Set<HTMLElement>();
  private skipped: boolean;

  constructor(readonly layer: HTMLElement, instant: boolean) {
    this.skipped = instant;
  }

  get instant(): boolean { return this.skipped; }

  time(name: MotionTime): number {
    const value = textToken(this.rootStyle, 'time-' + name);
    // CSS minifiers may serialize a duration such as 320ms as .32s.
    return timeInMilliseconds(value);
  }

  length(name: string): number {
    const value = textToken(this.rootStyle, name);
    return Number.parseFloat(value) * (value.endsWith('rem') ? Number.parseFloat(this.rootStyle.fontSize) : 1);
  }

  color(name: string): string {
    return textToken(this.rootStyle, 'color-' + name);
  }

  point(element: Element): Point {
    const box = element.getBoundingClientRect();
    const layer = this.layer.getBoundingClientRect();
    return { x: box.left - layer.left + box.width / 2, y: box.top - layer.top + box.height / 2 };
  }

  mark(beat: string): void {
    if (!this.instant) this.layer.dataset.beat = beat;
  }

  put(className: string, point?: Point): HTMLDivElement {
    const node = document.createElement('div');
    node.className = 'motion-item ' + className;
    if (point) {
      node.style.left = point.x + 'px';
      node.style.top = point.y + 'px';
    }
    this.layer.append(node);
    return node;
  }

  conceal(element: HTMLElement): void {
    if (this.instant) return;
    element.toggleAttribute('data-motion-concealed', true);
    this.concealed.add(element);
  }

  show(element: HTMLElement): void {
    element.removeAttribute('data-motion-concealed');
    this.concealed.delete(element);
  }

  async play(node: HTMLElement, frames: Keyframe[], time: MotionTime | Timing): Promise<void> {
    if (this.instant) return;
    const options = typeof time === 'string' ? { time } : time;
    const animation = playOnDocument(node, frames, {
      duration: this.time(options.time),
      delay: options.delay ? this.time(options.delay) : 0,
      easing: textToken(this.rootStyle, 'ease-' + (options.ease ?? 'enter')),
      fill: 'both',
    });
    this.animations.add(animation);
    try {
      await animation.finished;
    } catch (error) {
      if (!this.skipped || !(error instanceof DOMException) || error.name !== 'AbortError') throw error;
    } finally {
      if (animation.playState === 'idle') this.animations.delete(animation);
    }
  }

  skip(): void {
    this.skipped = true;
    for (const animation of this.animations) animation.cancel();
    this.animations.clear();
    this.layer.replaceChildren();
  }

  dispose(): void {
    this.skip();
    for (const element of this.concealed) element.removeAttribute('data-motion-concealed');
    this.concealed.clear();
    delete this.layer.dataset.beat;
  }
}
