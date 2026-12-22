import React from "react";
import { observeScrollsMark } from "../recipes/scrolls-mark";

const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * Marks a box `data-scrolls` while what it holds overflows it: the shared
 * rule, `recipes/scrolls-mark.ts`, which says why and when.
 *
 * Returns a callback ref, so a box that mounts later (a shell slot filled
 * after the first render) is marked too.
 */
export function useScrollsMark<T extends HTMLElement>() {
  const [node, setNode] = React.useState<T | null>(null);
  useLayoutEffect(() => {
    if (!node) return;
    return observeScrollsMark(node);
  }, [node]);
  return setNode;
}
