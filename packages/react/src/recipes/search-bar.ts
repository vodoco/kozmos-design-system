/**
 * SearchBar's recipe: the classes its bar, its field and its clear draw
 * with, for every framework that draws one. React's `SearchBar` and Vue's
 * `KozmosSearchBar` build their elements from it, each under a touch
 * DensityScope (decision 89); with a trailing slot the bar sits in the row
 * of `recipes/search-row.ts`. Framework-free
 * (`recipes.framework-free.test.ts`).
 *
 * Disabled and read only take the natives' look (decision 267, the owner's
 * ruling of 20 Dec 2026, GAP-494): a disabled bar draws its query in the
 * muted foreground, as Search does (owned CSS on `kozmos-searchbar-input`),
 * and the clear, inert while the bar is disabled or read only, is its 24
 * grey mark at half, with no disabled pair over the 44 button round it
 * (owned CSS on `kozmos-search-clear`).
 */
import { cva } from "class-variance-authority";

/** The bar: the bordered box that holds the mark, the field and the clear. */
export const searchBarVariants = cva(
  "flex items-center w-full rounded-control bg-background shadow-floating px-3 h-11 border border-input transition-all focus-within:outline-none focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
  {
    variants: {
      variant: {
        floating: "w-full", // Top-level structural coordinates are explicitly delegated natively to the `MapOverlay` container primitive
        inline: "relative",
      },
    },
    defaultVariants: {
      variant: "inline",
    },
  },
);
/**
 * In a row the bar takes what is left, and `min-w-0` lets it be narrower
 * than the text inside it: without that a long placeholder pushes the row
 * wider than its container and the wrap comes back by another door.
 */
export const SEARCH_BAR_IN_ROW_CLASS = "w-auto min-w-0 flex-1";
/** The magnifier at the bar's inline start, never announced. */
export const SEARCH_BAR_ICON_CLASS =
  "h-[18px] w-[18px] text-muted-foreground me-2 shrink-0";

/** The field: Search's reset and the bar's own owned rules. */
export const SEARCH_BAR_INPUT_CLASS =
  "kozmos-reset kozmos-search-input kozmos-searchbar-input";
/** The clear: a 44 button, its target, round the 24 mark it draws. */
export const SEARCH_BAR_CLEAR_CLASS =
  "kozmos-search-clear ms-1 shrink-0 rounded-pill";
/** The clear's 24 grey disc and its X, what is seen of it. */
export const SEARCH_BAR_CLEAR_MARK_CLASS =
  "kozmos-search-clear-mark flex h-6 w-6 items-center justify-center rounded-pill bg-muted text-muted-foreground";
/** The X on the clear's disc. */
export const SEARCH_BAR_CLEAR_ICON_CLASS = "h-3.5 w-3.5";

/** Whether the clear takes no press: the bar is disabled or read only. */
export function searchBarClearInert(field: {
  disabled?: boolean;
  readOnly?: boolean;
}): boolean {
  return Boolean(field.disabled || field.readOnly);
}
