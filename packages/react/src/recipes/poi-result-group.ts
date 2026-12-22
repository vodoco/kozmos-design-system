import { POI_RESULT_GROUP_MARK } from "./poi-result-scroll";

/**
 * POIResultGroup's recipe: the box, the rows and the control that folds the
 * branches away, for every framework that draws one. React's
 * `POIResultGroup` and Vue's `KozmosPOIResultGroup` draw from it. How it
 * opens, scrolls inside itself and closes is `poi-result-scroll.ts`.
 * Framework-free (`recipes.framework-free.test.ts`).
 */

/** The control's words while it folds members away: given the number hidden. */
export const defaultPOIResultGroupShowMoreLabel = (hidden: number) =>
  `Show ${hidden} more`;

/**
 * How many members are hidden, and which show: every member while it is
 * open, or still closing, the first `collapsedCount` while it is not. The
 * count is of what is HIDDEN, not of the group.
 */
export function poiResultGroupShown<Item>(
  items: readonly Item[],
  collapsedCount: number,
  open: boolean,
) {
  return {
    hidden: Math.max(items.length - collapsedCount, 0),
    shown: open ? items : items.slice(0, collapsedCount),
  };
}

/** The box, before a caller's class: the group draws the border, its rows none. */
export const POI_RESULT_GROUP_CLASS = `${POI_RESULT_GROUP_MARK} overflow-hidden rounded-control border border-border bg-card`;
export const POI_RESULT_GROUP_LIST_CLASS = "m-0 flex list-none flex-col p-0";

/** A member's row: a divider above every row but the first. */
export const poiResultGroupRowClasses = (index: number) => [
  index > 0 && "border-t border-border",
];

export const POI_RESULT_GROUP_TOGGLE_CLASS =
  "w-full border-t border-border bg-muted px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-hover-fill/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
export const POI_RESULT_GROUP_TOGGLE_LABEL_CLASS =
  "inline-flex items-center gap-1.5";

/** The chevron, turned over while the group is open, as it opens (owned CSS). */
export const poiResultGroupChevronClasses = (open: boolean) => [
  "kozmos-poi-result-group-chevron h-4 w-4",
  open && "rotate-180",
];
