import React from "react";

const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * Marks a box `data-scrolls` while what it holds overflows it. MapOverlay's
 * stack (`.kozmos-map-overlay-stack[data-scrolls]`) then takes presses: its
 * room is for the shadows, so a press there reaches the map (decision 46),
 * but Linux WebKit, as CI runs it, scrolls a box from a wheel only if the box
 * takes presses itself. AdaptiveMapShell's top bar and controls column
 * (`.kozmos-map-shell-room[data-scrolls]`, GAP-334) then become scroll boxes
 * that take presses; until then they clip nothing, so the mark changes their
 * layout.
 *
 * It cannot flip back and forth. Scrolling only takes room from what the box
 * holds (a classic scrollbar), so what overflowed still overflows, and what
 * fits a scroll box fits the box that does not scroll. And it lands before
 * the overflow is drawn: a part added or taken away is read in the same task
 * (a mutation observer's microtask), and a size that changes is read by the
 * resize observer, whose callbacks run after layout and before paint in the
 * same frame, and whose mark is laid out again before that paint.
 *
 * Returns a callback ref, so a box that mounts later (a shell slot filled
 * after the first render) is marked too.
 */
export function useScrollsMark<T extends HTMLElement>() {
  const [node, setNode] = React.useState<T | null>(null);
  useLayoutEffect(() => {
    if (!node || typeof ResizeObserver === "undefined") return;
    const mark = () =>
      node.toggleAttribute(
        "data-scrolls",
        node.scrollHeight > node.clientHeight + 1 ||
          node.scrollWidth > node.clientWidth + 1,
      );
    const sizes = new ResizeObserver(mark);
    const observe = () => {
      sizes.disconnect();
      sizes.observe(node);
      for (const child of Array.from(node.children)) sizes.observe(child);
    };
    const parts = new MutationObserver(() => {
      observe();
      mark();
    });
    observe();
    parts.observe(node, { childList: true });
    mark();
    return () => {
      sizes.disconnect();
      parts.disconnect();
    };
  }, [node]);
  return setNode;
}
