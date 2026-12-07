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
