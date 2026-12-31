/**
 * RoutingInputGroup's public prop types, written out so the package's
 * declarations name nothing outside it.
 */

/** A point of a route: React's `RoutePoint`. */
export interface KozmosRoutePoint {
  id: string;
  value: string;
  placeholder?: string;
  /** Localized field identity, independent of the editable value or hint. */
  label?: string;
}
