/**
 * A strip that scrolls sideways and holds its items at its start (its right,
 * right to left): bringing an item there, holding it there as the strip's
 * width changes, and knowing when the start changes side. POIMediaGallery's
 * photos and RoutePreviewPanel's options are both one. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

import { ownBox } from "./kiosk";

/** Scroll only the strip, never its enclosing panel or document. */
export function alignToStripStart(strip: HTMLElement, item: Element) {
  const viewport = ownBox(strip);
  const own = ownBox(item);
  const rtl = getComputedStyle(strip).direction === "rtl";
  const delta = rtl ? own.right - viewport.right : own.left - viewport.left;
  // No forced motion, including under reduced motion. At the last item the
  // browser clamps to the strip's scroll range.
  if (Math.abs(delta) > 1) strip.scrollBy?.({ left: delta, behavior: "auto" });
}

/** Runs `place`, which scrolls the strip, with its snap off. */
function placeUnsnapped(strip: HTMLElement, place: () => void) {
  strip.style.scrollSnapType = "none";
  place();
  strip.style.scrollSnapType = "";
}

/**
 * Keeps the item at the strip's start there as the strip's width changes.
 * WebKit counts a strip whose items all fit as snapped to the last, and right
 * to left counts them from the left, so it went to another as it narrowed.
 * Returns what stops watching.
 */
export function watchStripWidth(strip: HTMLElement) {
  if (typeof ResizeObserver === "undefined") return () => {};
  let width = strip.clientWidth;
  let first: Element | undefined;
  const scrolled = () => {
    // A scroll at a new width is the browser's own snap, not a reader's.
    if (strip.clientWidth !== width) return;
    const viewport = strip.getBoundingClientRect();
    const rtl = getComputedStyle(strip).direction === "rtl";
    const from = (item: Element) => {
      const own = item.getBoundingClientRect();
      return Math.abs(
        rtl ? own.right - viewport.right : own.left - viewport.left,
      );
    };
    first = [...strip.children].sort((a, b) => from(a) - from(b))[0];
  };
  const hold = () =>
    placeUnsnapped(strip, () => {
      // By way of the start, even where it stands right: right to left, WebKit
      // jumps after this, and only a scroll of ours calls that off.
      strip.scrollLeft = 0;
      if (first?.parentElement === strip) alignToStripStart(strip, first);
    });
  // It may have been drawn at another width before this, and gone to its end.
  if (strip.scrollLeft) hold();
  const observer = new ResizeObserver(() => {
    if (strip.clientWidth === width) return;
    width = strip.clientWidth;
    hold();
  });
  observer.observe(strip);
  strip.addEventListener("scroll", scrolled, { passive: true });
  return () => {
    observer.disconnect();
    strip.removeEventListener("scroll", scrolled);
  };
}

/**
 * Runs `turned` when the strip's writing direction changes (an ancestor's
 * `dir`, `class` or `style`), to scroll it where it now belongs; its snap is
 * off meanwhile. Returns what stops watching.
 */
export function watchStripDirection(strip: HTMLElement, turned: () => void) {
  if (typeof MutationObserver === "undefined") return () => {};
  let direction = getComputedStyle(strip).direction;
  const observer = new MutationObserver(() => {
    const next = getComputedStyle(strip).direction;
    if (next === direction) return;
    direction = next;
    // WebKit remembers the item a strip is snapped to by its count from the
    // left, so it snaps a turned strip to its far end a frame later. Laid out
    // once with no snap, it forgets it.
    placeUnsnapped(strip, turned);
  });
  for (
    let ancestor: HTMLElement | null = strip;
    ancestor;
    ancestor = ancestor.parentElement
  ) {
    observer.observe(ancestor, {
      attributes: true,
      attributeFilter: ["dir", "class", "style"],
    });
  }
  return () => observer.disconnect();
}
