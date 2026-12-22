import {
  liveStatusTone,
  type LiveStatusPresentation,
  type LiveStatusTone,
} from "@kozmos-ds/product-contracts";

// A recipe, shared with @kozmos-ds/vue's POIResultCard (and RouteSummary's,
// when it is ported): framework-free, so Vue builds it in. It names the
// contracts' types, which both frameworks depend on
// (recipes.framework-free.test.ts).

/** The owned rule that colours a live status by its tone (`data-tone`). */
export const LIVE_STATUS_CLASS = "kozmos-live-status";

/**
 * A place's live status as drawn and said (decision 241, GAP-348): its
 * words, with the stale time after the label when it is out of date ("Busy
 * · As of 09:36"), and the contract's tone for its colour. Null for a status
 * with no words, which draws nothing: the colour is never the only signal.
 */
export function liveStatusText(
  status: LiveStatusPresentation | undefined,
): { text: string; tone: LiveStatusTone } | null {
  if (!status?.label) return null;
  return {
    text: status.staleLabel
      ? `${status.label} · ${status.staleLabel}`
      : status.label,
    tone: liveStatusTone(status),
  };
}
