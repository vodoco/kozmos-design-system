/**
 * A tap outside a layer, heard (GAP-315), for every framework that draws
 * one: React's layers (on Radix) and Vue's (on Reka UI) hold it while open.
 * Framework-free (`recipes.framework-free.test.ts`). Each framework's
 * bundle holds its own copy, and so its own count.
 *
 * Radix's DismissableLayer, and Reka's after it, hear a touch press
 * outside a layer on its `pointerdown` and dismiss on the `click` that
 * follows it (react-dismissable-layer's `onPointerDownOutside`, Reka's
 * DismissableLayer/utils.js): on touch the browser's click comes late, and a
 * layer that closed on the press would let that click land on what was
 * under it. Mobile WebKit, as iOS Safari, fires that click only on an element
 * that is clickable, one with a click listener on it or an ancestor below
 * the document. A tap on empty space outside every such element (outside
 * React's root, whose delegated listeners make all inside it clickable, and
 * anywhere in a Vue app, which delegates none) fires no click, and the
 * layer stays open. A listener on the document or the window is not one.
 *
 * So while any layer is open, the document's root element carries a click
 * listener that does nothing: every tap then fires its click, and the
 * layer's own touch path closes it as it was written to, preventable as
 * ever by `onPointerDownOutside` and `onInteractOutside`. Counted, so the
 * listener stays while any layer is open and goes with the last.
 */

const held = new WeakMap<Document, number>();

/** Nothing: being there is what makes a tap fire its click. */
function clickable() {}

/**
 * Makes every tap on `document` fire its click until the returned release
 * is called (once per hold; a second call does nothing).
 */
export function holdTouchClicks(
  document: Document | null | undefined,
): () => void {
  const root = document?.documentElement;
  if (!document || !root) return () => {};
  const count = held.get(document) ?? 0;
  if (count === 0) root.addEventListener("click", clickable);
  held.set(document, count + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const left = (held.get(document) ?? 1) - 1;
    if (left <= 0) {
      held.delete(document);
      root.removeEventListener("click", clickable);
    } else held.set(document, left);
  };
}

/** Whether a tap on `document` fires its click because a layer holds it. */
export function touchClicksHeld(document: Document): boolean {
  return (held.get(document) ?? 0) > 0;
}
