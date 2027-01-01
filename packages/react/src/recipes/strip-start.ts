/**
 * A strip that scrolls sideways and holds its items at its start (its right,
 * right to left): bringing an item there, and knowing when the start changes
 * side. POIMediaGallery's photos and RoutePreviewPanel's options are both
 * one. Framework-free (`recipes.framework-free.test.ts`).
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
    strip.style.scrollSnapType = "none";
    turned();
    strip.style.scrollSnapType = "";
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
