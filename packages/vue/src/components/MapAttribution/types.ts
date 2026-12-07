/**
 * MapAttribution's public prop types, written out so the package's
 * declarations name nothing outside it. `types.check.ts` holds each to the
 * shared recipe's own type.
 */

/** Presentation data supplied by the host, in display order. IDs must be unique. */
export interface KozmosMapAttributionCredit {
  id: string;
  label: string;
  /** Absolute HTTP(S) destination. Unsupported URLs render as plain text. */
  href?: string;
}

/** Map uses transparent, haloed credits; surface uses an opaque themed background. */
export type KozmosMapAttributionAppearance = "map" | "surface";
