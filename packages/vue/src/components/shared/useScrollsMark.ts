import { onBeforeUnmount } from "vue";
import { observeScrollsMark } from "#kozmos-recipes";

/**
 * React's `useScrollsMark` (packages/react/src/hooks/useScrollsMark.ts) as a
 * composable: marks a box `data-scrolls` while what it holds overflows it,
 * by the shared rule (`recipes/scrolls-mark.ts`, which says why and when).
 * Returns a function ref, so a box that mounts later, or another box in its
 * place, is marked too; the one it marked last is let go as it unmounts.
 * Internal: the package exports none of it.
 */
export function useScrollsMark() {
  let node: Element | null = null;
  let stop: (() => void) | undefined;
  onBeforeUnmount(() => {
    stop?.();
    stop = undefined;
    node = null;
  });
  return (element: unknown) => {
    const next = element instanceof HTMLElement ? element : null;
    if (next === node) return;
    stop?.();
    stop = undefined;
    node = next;
    if (next) stop = observeScrollsMark(next);
  };
}
