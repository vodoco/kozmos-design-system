import { POI_RESULT_GROUP_MARK } from "./poi-result-scroll";

/**
 * POIResultGroup's recipe: the box, the open group's header, the rows and
 * the control that folds the branches away, for every framework that draws
 * one. React's `POIResultGroup` and Vue's `KozmosPOIResultGroup` draw from
 * it. How a folded group is gone back to is `poi-result-scroll.ts`.
 * Framework-free (`recipes.framework-free.test.ts`).
 */

/** The control's words while it folds members away: given the number hidden. */
export const defaultPOIResultGroupShowMoreLabel = (hidden: number) =>
  `Show ${hidden} more`;

/**
 * How many members are hidden, and which show: every member while it is
 * open, the first `collapsedCount` while it is not. The count is of what is
 * HIDDEN, not of the group.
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

/**
 * What an open group's header says (decision 293): the product's name for
 * the group, or its first member's in that name's own language, as its card
 * says it; and the product's words for the count, or the number of members.
 */
export function poiResultGroupHeading(
  items: readonly {
    poi: { name: string };
    result: { nameLanguage?: string };
  }[],
  name: string | undefined,
  resultCountLabel: string | undefined,
) {
  const first = items[0];
  return {
    name: name ?? first?.poi.name,
    lang: (name === undefined && first?.result.nameLanguage) || undefined,
    count: resultCountLabel ?? String(items.length),
  };
}

/**
 * The box, before a caller's class: the group draws the border, its rows
 * none. Its corners are clipped by its owned rule, not by overflow-hidden,
 * which would make the box what its sticky header sticks to.
 */
export const POI_RESULT_GROUP_CLASS = `${POI_RESULT_GROUP_MARK} rounded-control border border-border bg-card`;
/** The header's words: the name, and the count after it. Owned CSS draws each. */
export const POI_RESULT_GROUP_TITLE_CLASS = "kozmos-poi-result-group-title";
export const POI_RESULT_GROUP_NAME_CLASS = "kozmos-poi-result-group-name";
export const POI_RESULT_GROUP_COUNT_CLASS = "kozmos-poi-result-group-count";
/** The header's Hide, with the quiet buttons' hover. */
export const POI_RESULT_GROUP_HIDE_CLASS =
  "kozmos-reset kozmos-poi-result-group-hide kozmos-quiet-hover";
export const POI_RESULT_GROUP_LIST_CLASS = "m-0 flex list-none flex-col p-0";

/** A member's row: a divider above every row but the first. */
export const poiResultGroupRowClasses = (index: number) => [
  index > 0 && "border-t border-border",
];

export const POI_RESULT_GROUP_TOGGLE_CLASS =
  "w-full border-t border-border bg-muted px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-hover-fill/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
export const POI_RESULT_GROUP_TOGGLE_LABEL_CLASS =
  "inline-flex items-center gap-1.5";

/** The chevron, turned over while the group is open. */
export const poiResultGroupChevronClasses = (open: boolean) => [
  "h-4 w-4 transition-transform",
  open && "rotate-180",
];
