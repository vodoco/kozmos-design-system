import type { TravelEstimatePresentation } from "@kozmos-ds/product-contracts";

// A recipe, shared with @kozmos-ds/vue's POIResultCard and POIDetailPanel:
// framework-free, so Vue builds it in. It names the contracts' types, which
// both frameworks depend on (recipes.framework-free.test.ts).

/**
 * What a travel time includes, as POIResultCard and POIDetailPanel draw and
 * say it (GAP-047): each part's label, in order, joined by " · ", leaving
 * out empty ones. Undefined when no part has words, and then nothing is
 * drawn. SwiftUI's and Compose's estimates have the same rule as
 * `breakdownLabel`. Internal: the contracts' runtime API stays the
 * travel-time rule alone.
 */
export function travelEstimateBreakdownLabel(
  estimate: Pick<TravelEstimatePresentation, "breakdown"> | undefined,
): string | undefined {
  const labels = (estimate?.breakdown ?? [])
    .map((part) => part.label)
    .filter(Boolean);
  return labels.length ? labels.join(" · ") : undefined;
}
