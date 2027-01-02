/**
 * CategoryTile's recipe: a venue category as a 64 icon square with its label
 * under it, for every framework that draws one. React's `CategoryTile` and
 * Vue's `KozmosCategoryTile` draw it, each under a touch DensityScope
 * (decision 89); the category's own colours are `recipes/category-tint.ts`'s
 * styles. Framework-free (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";

/**
 * The tile, the whole of it one button, before a caller's classes. The
 * pointer anywhere on it draws its hover on the square (decision 292). It
 * keeps no room at its sides: a name takes the tile's whole width, and 3 past
 * it at each side, before it breaks. The grid's gap of 8 is what stands
 * between two names, so the two widest are 2 apart.
 */
export const CATEGORY_TILE_CLASS =
  "kozmos-category-tile flex w-full flex-col items-center gap-1.5 rounded-control bg-transparent px-0 py-1 text-center text-[11px] font-normal leading-[14px] text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:text-disabled-foreground";

/**
 * The icon's square: 64, radius Control, the container edge; the selection
 * shows on it, and the tile's hover (owned CSS). An img is sized like an svg, as CategoryField already does:
 * a category symbol is the venue taxonomy's published artwork, which arrives
 * as a URL rather than a component, and the PNG behind it is a 2x asset, so
 * unsized it draws at its natural size and breaks the square.
 */
export const CATEGORY_TILE_SQUARE_CLASS =
  "kozmos-category-tile-square relative flex h-16 w-16 shrink-0 items-center justify-center rounded-control border bg-background text-primary transition-colors [&>svg]:h-6 [&>svg]:w-6 [&>img]:h-6 [&>img]:w-6";
export const categoryTileSquareClass = (
  selected: boolean | undefined,
): string =>
  cn(
    CATEGORY_TILE_SQUARE_CLASS,
    selected
      ? "border-primary bg-primary/5 ring-1 ring-primary/20"
      : "border-border",
  );

/**
 * The count: the system's counter, brand tone, four beyond the square's top
 * and end edges so the icon stays clear. An absolute offset counts from
 * inside the 1px border, so five here is four past the visible edge.
 */
export const CATEGORY_TILE_COUNTER_CLASS =
  "kozmos-category-tile-count absolute -end-[5px] -top-[5px]";
export const CATEGORY_TILE_COUNTER_TONE = "brand";

/** Han, kana, Hangul and their punctuation: scripts that break between characters. */
const CJK =
  /[\u1100-\u11ff\u2e80-\u2fdf\u3000-\u30ff\u3100-\u31ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/;

/**
 * The label under the square, two lines at most. break-words lets a long
 * Latin word wrap rather than overflow; break-keep stops CJK breaking
 * mid-word, which is what line-clamp alone does to Japanese: a word split
 * across two lines reads as two words that do not exist. Both, because a
 * venue has categories in more than one script. A CJK name gets a third
 * line, so a long word shows whole rather than cut (decision 78, GAP-010);
 * other scripts keep two. The 3 it reaches past the tile keep "Accessibility"
 * whole in a phone's narrowest panels: 66 wide, in a tile of 62 to 66.
 */
export const categoryTileLabelClass = (label: string): string =>
  cn(
    "-mx-[3px] max-w-[calc(100%+6px)] break-words [word-break:keep-all] text-balance",
    CJK.test(label) ? "line-clamp-3" : "line-clamp-2",
  );

/** The count's spoken form; the counter itself is drawn in the square. */
export const CATEGORY_TILE_SPOKEN_COUNT_CLASS = "sr-only";
