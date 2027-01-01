/**
 * RoutingInputGroup's public prop types, written out so the package's
 * declarations name nothing outside it.
 */

/** A point of a route: React's `RoutePoint`. */
export interface KozmosRoutePoint {
  id: string;
  /** The words in its field: what was typed, or while something listens for `edit-point` the place's name. */
  value: string;
  placeholder?: string;
  /** Localized field identity, independent of the editable value or hint. */
  label?: string;
  /** Where the place is, drawn after the field's name while something listens for `edit-point`: "Ground floor". */
  description?: string;
}
