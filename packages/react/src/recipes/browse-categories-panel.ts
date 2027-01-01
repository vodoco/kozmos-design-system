/**
 * BrowseCategoriesPanel's recipe: a venue's categories as a grid of tiles
 * under an optional search row, for every framework that draws one. React's
 * `BrowseCategoriesPanel` and Vue's `KozmosBrowseCategoriesPanel` draw it,
 * each under a touch DensityScope (decision 89); its empty state is
 * `recipes/panel-status-box.ts`'s. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";
import { COLUMNS_CLASS, type ColumnsLook, columnsStyle } from "./columns";

/**
 * The panel. Its fill is `kozmos-browse-categories`'s: the background colour
 * on its own, and nothing in the map shell's panel, whose surface, solid or
 * glass, is the one surface (decision 43). A background utility beside it
 * would outrank it.
 */
export const BROWSE_CATEGORIES_CLASS =
  "kozmos-browse-categories flex min-h-0 min-w-0 w-full flex-col text-foreground";

/**
 * The first row is the top of AdaptiveMapShell's panel when the browser is
 * its content: this class tops its 16 up to what the panel already leaves
 * above it rather than adding 16 to it, and keeps the grip's clearance
 * (owned-components.css). Its top padding is this class's alone; a padding
 * utility beside it would outrank it.
 */
const FIRST_ROW_CLASS = "kozmos-browse-categories-first-row";

/** The search row, with the actions at its end. */
export const BROWSE_CATEGORIES_HEADER_CLASS = `${FIRST_ROW_CLASS} flex items-center gap-2 border-b border-border px-4 pb-4`;
export const BROWSE_CATEGORIES_SEARCH_CLASS = "min-w-0 flex-1";
export const BROWSE_CATEGORIES_ACTIONS_CLASS = "flex shrink-0 gap-2";

/**
 * The tiles' scrolling box. Under a search row it keeps its 16; with none,
 * it is the first row.
 */
export const browseCategoriesContentClass = (hasHeader: boolean): string =>
  cn(
    "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]",
    hasHeader ? "pt-4" : FIRST_ROW_CLASS,
  );

/**
 * Four across, 8 apart, and rows 12 apart: the prototype's grid (row-gap
 * 12px, column-gap 8px, measured on 2026-09-22).
 */
export const BROWSE_CATEGORIES_GRID_CLASS =
  "m-0 grid list-none grid-cols-4 gap-x-2 gap-y-3 p-0";
/** More across, in a panel wide enough for them (`kozmos-category-columns`). */
export const browseCategoriesGrid = (columns: number): ColumnsLook =>
  columns > 4
    ? {
        class: `${COLUMNS_CLASS} kozmos-category-columns`,
        style: columnsStyle(columns),
      }
    : { class: BROWSE_CATEGORIES_GRID_CLASS };
export const BROWSE_CATEGORIES_ITEM_CLASS = "min-w-0";
