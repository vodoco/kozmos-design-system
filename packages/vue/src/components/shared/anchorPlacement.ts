import { onBeforeUnmount, watch } from "vue";

const SIDE = "data-radix-popper-side";
const ALIGN = "data-radix-popper-align";

type ElementLike = Element | null | undefined;

/**
 * Where a popper's content was placed, written on its anchor while the
 * content is drawn, as Radix's Popper writes it from its 1.3 release
 * (`PopperAnchor` takes `data-radix-popper-side` and
 * `data-radix-popper-align` from the placement its content reports, and
 * loses them when the content goes). Reka UI's anchor writes neither, so a
 * Kozmos content part calls this with its own element and its anchor's: the
 * side and align are read from the content's `data-side` and `data-align`,
 * which Reka's PopperContent writes from the same placement.
 *
 * A virtual anchor (a context menu's point, an app's rect) is no element and
 * takes nothing, as Radix's draws none.
 *
 * The content leaves the page with its popper's wrapper, once its exit has
 * played, where nothing redraws the part that called this: the wrapper's
 * place is watched while it is drawn, so the anchor loses both then too.
 * A tooltip's trigger kept them once its tooltip had closed (found porting
 * FloorSelector, SDK S2).
 */
export function useAnchorPlacement(
  content: () => ElementLike | unknown,
  anchor: () => ElementLike | unknown,
) {
  // A server render draws no placement: Radix's is written in an effect.
  if (typeof Element === "undefined") return () => {};
  let written: Element | null = null;
  let observer: MutationObserver | undefined;
  let leaving: MutationObserver | undefined;

  const asElement = (value: unknown) =>
    typeof Element !== "undefined" && value instanceof Element ? value : null;
  // The content as drawn: an element its part still names once it has
  // left the page (a component's stale element) is no content.
  const drawnContent = () => {
    const from = asElement(content());
    return from?.isConnected ? from : null;
  };

  const clear = () => {
    written?.removeAttribute(SIDE);
    written?.removeAttribute(ALIGN);
    written = null;
  };

  const copy = () => {
    const from = drawnContent();
    const to = asElement(anchor());
    if (written && written !== to) clear();
    // No content drawn: the anchor loses both, as Radix's does.
    if (!from || !to) {
      clear();
      return;
    }
    for (const [attribute, source] of [
      [SIDE, "data-side"],
      [ALIGN, "data-align"],
    ] as const) {
      const value = from.getAttribute(source);
      if (value === null) to.removeAttribute(attribute);
      else to.setAttribute(attribute, value);
    }
    written = to;
  };

  let observed: Element | null = null;
  /** Reads both again: call it after each draw that can add or drop either. */
  const sync = () => {
    const from = drawnContent();
    if (from !== observed) {
      observer?.disconnect();
      observer = undefined;
      leaving?.disconnect();
      leaving = undefined;
      observed = from;
      if (from && typeof MutationObserver !== "undefined") {
        observer = new MutationObserver(copy);
        observer.observe(from, {
          attributes: true,
          attributeFilter: ["data-side", "data-align"],
        });
        // The content's wrapper and the wrapper's place: either loses
        // what it holds as the content leaves.
        leaving = new MutationObserver(sync);
        for (const holder of [from.parentNode, from.parentNode?.parentNode])
          if (holder) leaving.observe(holder, { childList: true });
      }
    }
    copy();
  };

  watch(() => [asElement(content()), asElement(anchor())] as const, sync, {
    flush: "post",
    immediate: true,
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = undefined;
    leaving?.disconnect();
    leaving = undefined;
    observed = null;
    clear();
  });

  return sync;
}
