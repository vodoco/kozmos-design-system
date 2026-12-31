/**
 * NavigationItem's public prop types, written out so the package's
 * declarations name nothing outside it. `types.check.ts` holds each to the
 * shared recipe's own type, so a placement, density, state or content added
 * there fails the typecheck here.
 */

/** Where an item sits: a top bar, a side list or a rail (decision 42). */
export type KozmosNavigationItemPlacement = "top" | "side" | "rail";

/** How roomy a top or side item is; a rail item has one size. */
export type KozmosNavigationItemDensity = "default" | "compact";

/** A state to draw the item in, whatever the pointer and focus do. */
export type KozmosNavigationItemState =
  | "default"
  | "hover"
  | "selected"
  | "focus"
  | "disabled";

/** What the item shows beside its label. */
export type KozmosNavigationItemContent =
  | "label"
  | "icon-label"
  | "icon-only"
  | "badge"
  | "trailing";

/**
 * How the item draws its badge: a pill after its label, or, on a rail, a
 * count or a dot on its icon's corner (GAP-504).
 */
export type KozmosNavigationItemBadgeVariant = "pill" | "count" | "dot";

/** Whose place the item is: any other's, or the assistant's (GAP-529). */
export type KozmosNavigationItemVariant = "default" | "ai";
