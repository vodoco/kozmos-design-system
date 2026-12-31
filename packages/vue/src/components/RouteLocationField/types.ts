/**
 * RouteLocationField's public prop types, written out so the package's
 * declarations name nothing outside it.
 */

/** How a place search stands: React's `RouteLocationStatus`. */
export type KozmosRouteLocationStatus =
  | "idle"
  | "loading"
  | "ready"
  | "empty"
  | "error";
