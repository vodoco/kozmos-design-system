import * as React from "react";
import { holdTouchClicks } from "../recipes/touch-click";

/**
 * A ref for a layer's content (a Radix DismissableLayer's element): while it
 * is mounted, every tap on its document fires its click, so the layer's
 * touch path hears a tap outside it in mobile WebKit, outside React's root
 * as inside it (GAP-315, recipes/touch-click.ts). Merged with the caller's
 * ref.
 */
export function useTouchClicksRef<T extends Element>(
  ref: React.ForwardedRef<T>,
): (node: T | null) => void {
  const release = React.useRef<(() => void) | undefined>(undefined);
  React.useEffect(
    () => () => {
      release.current?.();
      release.current = undefined;
    },
    [],
  );
  return React.useCallback(
    (node: T | null) => {
      release.current?.();
      release.current = node ? holdTouchClicks(node.ownerDocument) : undefined;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );
}
