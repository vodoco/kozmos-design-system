import type { FloorPresentation } from "@kozmos-ds/product-contracts";

/** A level: its presentation, or an id that is also its label. */
export type KozmosFloorSelectorOption = FloorPresentation | string;

/** How the levels are laid out, React's `FloorSelectorVariant`. */
export type KozmosFloorSelectorVariant =
  | "vertical-list"
  | "horizontal-list"
  /** @deprecated Use `collapsible` (decision 304). */
  | "compact-stepper"
  | "collapsible";
