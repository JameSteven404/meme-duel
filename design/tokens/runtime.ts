export type MotionTime = 'instant' | 'press' | 'feedback' | 'exit' | 'enter' | 'reveal' | 'event';
export type MotionEase = 'enter' | 'exit' | 'linear';
type ColorRole = 'page' | 'surface' | 'raised' | 'field' | 'text' | 'muted' | 'subtle' | 'divider'
  | 'outline' | 'accent' | 'accent-hover' | 'accent-pressed' | 'on-accent' | 'success' | 'warning'
  | 'danger' | 'info' | 'opponent' | 'scrim';

export function timeInMilliseconds(value: string): number {
  const time = Number.parseFloat(value);
  return value.trim().endsWith('ms') ? time : time * 1000;
}

export function motionTime(role: MotionTime | 'event-reference'): number {
  return timeInMilliseconds(getComputedStyle(document.documentElement).getPropertyValue('--md-time-' + role));
}

export function motionEase(role: MotionEase): string {
  return getComputedStyle(document.documentElement).getPropertyValue('--md-ease-' + role).trim();
}

export function themeColor(role: ColorRole): string {
  return getComputedStyle(document.documentElement).getPropertyValue('--md-color-' + role).trim();
}

/** Dùng số đo DOM trực tiếp trong tọa độ CSS của một lớp phủ. */
export function measuredLength(value: number): string {
  return `calc(${value} * var(--md-measure-css-pixel))`;
}

/** Bắt đầu nhịp trên cùng timeline của trang để có thể dừng khi người dùng bỏ qua. */
export function playOnDocument(
  element: Element, frames: Keyframe[], timing: KeyframeAnimationOptions,
): Animation {
  const animation = new Animation(new KeyframeEffect(element, frames, timing), document.timeline);
  animation.play();
  return animation;
}
