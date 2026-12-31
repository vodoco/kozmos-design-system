import type { DirectionKind } from "@kozmos-ds/product-contracts";

/**
 * A transition on the route, the product's own: React's
 * `RouteProgressWaypoint`. Positions share the rail's distance or time basis.
 */
export interface KozmosRouteProgressWaypoint {
  id: string;
  position: number;
  type: DirectionKind;
  /** Localized transport, destination floor and/or landmark description. */
  label: string;
}
