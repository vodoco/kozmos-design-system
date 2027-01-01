/**
 * IconButton's recipe: the square box an icon-only Button draws at each
 * size, for every framework that draws one. React's `IconButton` adds it to
 * its Button, and Vue's `KozmosCodeBlock` adds it to the copy `KozmosButton`
 * it draws where React's CodeBlock draws an IconButton. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import type { ButtonSize } from "./button";

// `min-h-0`: a labelled Button's height is its least, so its label can wrap,
// and in compact an IconButton's square is smaller than that. The large size
// draws its icon at 20; its spinner is 16, as in every control. In compact the
// stylesheet holds an icon to 16 in the two smaller (decision 340). Its corner is
// its size's (decision 333): 16 in touch, and 10, 12 and 14 on compact's 28,
// 32 and 40.
export function iconButtonSizeClass(size: ButtonSize | null | undefined) {
  if (size === "sm")
    return "h-icon-control-sm w-icon-control-sm rounded-icon-control-sm px-0 min-h-0";
  if (size === "lg")
    return "h-icon-control-lg w-icon-control-lg rounded-icon-control-lg px-0 min-h-0 [&>svg:not(.kozmos-button-loader)]:h-5 [&>svg:not(.kozmos-button-loader)]:w-5";
  return "h-icon-control w-icon-control rounded-icon-control px-0 min-h-0";
}

/**
 * What an IconButton or a FloatingActionButton holds while it loads: the
 * spinner Button draws takes its place, in the middle (GAP-594), and a name
 * read from it is still read. Of the parts, not of Button's `icon` size: both
 * are for one mark, a letter too, at every size they pass to Button. A
 * Button of the size `icon` gives up its icon by the stylesheet (GAP-600), and
 * a Button's words stay beside its spinner.
 */
export const LOADING_MARK_CLASS = "kozmos-loading-mark";

/**
 * The count an IconButton draws at its top-end corner (GAP-197): Counter's
 * `brand` recipe at `sm`, written out without the Counter module, which takes
 * 0.3 KB off every React part that embeds an IconButton. React's
 * `IconButton.test.tsx` holds the two equal; Vue's `KozmosIconButton` draws
 * its count from this too.
 */
export const ICON_BUTTON_COUNTER_CLASS =
  "kozmos-icon-button-counter inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-pill bg-theme-fill px-[5px] text-[11px] font-semibold tabular-nums text-theme-fill-foreground";
