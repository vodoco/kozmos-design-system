import type { FloorPresentation } from "@kozmos-ds/product-contracts";

/** A level: its presentation, or an id that is also its label. */
export type KozmosFloorSelectorOption = FloorPresentation | string;

/**
 * How the levels are laid out, React's `FloorSelectorVariant`.
 * `compact-stepper` is deprecated: use `collapsible` (decision 304).
 */
export type KozmosFloorSelectorVariant =
  | "vertical-list"
  | "horizontal-list"
  | "compact-stepper"
  | "collapsible";
