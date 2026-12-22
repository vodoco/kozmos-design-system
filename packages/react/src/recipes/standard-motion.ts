import { motionReduced } from "./reduced-motion";

/** A CSS `cubic-bezier()` as a function of progress; else the standard curve. */
function easing(value: string): (progress: number) => number {
  const parts = value
    .match(/cubic-bezier\(([^)]*)\)/)?.[1]
    .split(",")
    .map(Number);
  const [x1, y1, x2, y2] =
    parts?.length === 4 && parts.every(Number.isFinite)
      ? parts
      : [0.4, 0, 0.2, 1];
  const at = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
  return (progress) => {
    // x is monotonic in t for a CSS easing: bisect for the t that gives it.
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i += 1) {
      const t = (lo + hi) / 2;
      if (at(x1, x2, t) < progress) lo = t;
      else hi = t;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}

/**
 * Kozmos's standard motion where `element` draws, for what a script moves:
 * its duration in milliseconds, scaled, and its curve, both from the tokens.
 * Null where it is to jump: motion is reduced, or the scale is 0. Backdrop's
 * cut-out glides on it, and an opening POIResultGroup and its list move on
 * it. Framework-free (`recipes.framework-free.test.ts`).
 */
export function standardMotion(element: Element, view: Window = window) {
  if (motionReduced(element, view)) return null;
  const style = view.getComputedStyle(element);
  const time = style
    .getPropertyValue("--semantics-motion-duration-standard")
    .trim();
  const scale = parseFloat(
    style.getPropertyValue("--semantics-motion-duration-scale"),
  );
  const ms =
    (time ? parseFloat(time) * (time.endsWith("ms") ? 1 : 1000) : 280) *
    (Number.isFinite(scale) ? scale : 1);
  return ms > 0
    ? {
        ms,
        ease: easing(
          style.getPropertyValue("--semantics-motion-easing-standard"),
        ),
      }
    : null;
}
