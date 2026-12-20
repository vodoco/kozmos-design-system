import React from "react";

const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * Marks a scroll box `data-scrolls` while what it holds overflows it, and
 * only then does the box take presses: MapOverlay's stack
 * (`.kozmos-map-overlay-stack[data-scrolls]`) and AdaptiveMapShell's top bar
 * and controls column (`.kozmos-map-shell-room[data-scrolls]`, GAP-334).
 * Their room is for the shadows, so a press there reaches the map (decision
 * 46), but Linux WebKit, as CI runs it, scrolls a box from a wheel only if
 * the box takes presses itself: with none, a wheel over what the box holds
 * scrolled nothing. The mark follows the box's size and what it holds: their
 * sizes, and a part added or taken away. Setting it changes no layout.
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
