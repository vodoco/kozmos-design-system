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
 */
export function useAnchorPlacement(
  content: () => ElementLike | unknown,
  anchor: () => ElementLike | unknown,
) {
  // A server render draws no placement: Radix's is written in an effect.
  if (typeof Element === "undefined") return () => {};
  let written: Element | null = null;
  let observer: MutationObserver | undefined;

  const asElement = (value: unknown) =>
    typeof Element !== "undefined" && value instanceof Element ? value : null;

  const clear = () => {
    written?.removeAttribute(SIDE);
    written?.removeAttribute(ALIGN);
    written = null;
  };

  const copy = () => {
    const from = asElement(content());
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
    const from = asElement(content());
    if (from !== observed) {
      observer?.disconnect();
      observer = undefined;
      observed = from;
      if (from && typeof MutationObserver !== "undefined") {
        observer = new MutationObserver(copy);
        observer.observe(from, {
          attributes: true,
          attributeFilter: ["data-side", "data-align"],
        });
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
    observed = null;
    clear();
  });

  return sync;
}
