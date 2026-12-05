import React from "react";
import { createDoubleTapGate } from "../recipes/double-tap";

// The timing rule moved to recipes/double-tap.ts, shared with
// @kozmos-ds/vue's LocationPin and POIResultCard: framework-free, so Vue
// builds it in. React's parts keep importing it from here.
export {
  DOUBLE_CLICK_LIMIT_MS,
  DOUBLE_TAP_MS,
  type DoubleTapPress,
} from "../recipes/double-tap";

/**
 * A double tap on one target (decisions 71 and 72), held for the target's
 * lifetime: `createDoubleTapGate`'s rule, one gate per mounted part, the same
 * function on every render.
 */
export function useDoubleTapGate() {
  const [gate] = React.useState(createDoubleTapGate);
  return gate;
}
