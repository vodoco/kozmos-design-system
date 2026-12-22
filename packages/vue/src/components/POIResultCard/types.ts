import type { KozmosIconComponent } from "@kozmos-ds/icons/vue";

/**
 * POIResultCard's public prop types, written out so the package's
 * declarations name nothing outside it but the contracts and the icons.
 */

/**
 * The icons the product's own actions draw, by the `iconName` each gives:
 * `{ calendar: Calendar }`, the components from `@kozmos-ds/icons/vue`, as
 * React's card takes `@kozmos-ds/icons`' (decision 140: web only, named
 * imports).
 */
export type KozmosPOIResultHostActionIcons = Readonly<
  Partial<Record<string, KozmosIconComponent>>
>;

/** How the row draws its own edges: a standalone card, or a row in a group. */
export type KozmosPOIResultAppearance = "card" | "row";

/** The SDK's design, or the legacy one kept for a staged migration. */
export type KozmosPOIResultPresentationStyle = "legacy" | "sdk";
