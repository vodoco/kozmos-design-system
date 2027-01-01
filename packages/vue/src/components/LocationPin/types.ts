/**
 * LocationPin's public prop types, written out so the package's
 * declarations name nothing outside it. `types.check.ts` holds each to the
 * shared recipe's own type.
 */

/** Where the words beside the marker stand: physical sides, in either direction. */
export type KozmosLocationPinLabelPlacement =
  | "top"
  | "right"
  | "bottom"
  | "left";

/** A point on the map as the app projects it: pixels from its top left. */
export interface KozmosLocationPinPoint {
  x: number;
  y: number;
}

/** A point of a route: where it starts, a stop on its way, or its end. */
export type KozmosLocationPinRoute = "start" | "stop" | "end";

/** The state of a marker that isn't a search result: its tone and its glyph. */
export type KozmosLocationPinStatus =
  | "neutral"
  | "success"
  | "alert"
  | "danger";
