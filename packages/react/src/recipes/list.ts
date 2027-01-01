/**
 * List's recipe: the classes a Kozmos list, its rows and a checklist row's
 * status mark draw with, for every framework that draws them. React's
 * `List`, `ListItem` and `ListItemStatus` and Vue's `KozmosList`,
 * `KozmosListItem` and `KozmosListItemStatus` build their elements from it.
 * Framework-free (`recipes.framework-free.test.ts`).
 */

/** The list's own box, a `<ul>` with no bullets. */
export const LIST_CLASS =
  "m-0 flex w-full list-none flex-col overflow-hidden rounded-control border bg-background p-0 text-sm text-foreground";

/** What stands before each item of a list of words (GAP-502). */
export type ListMarker = "number" | "bullet";

/**
 * A list of words, not of rows: no frame, its numbers or bullets the
 * browser's own, in the colour of the text around it. Owned by the
 * stylesheet, which gives the items their marks back.
 */
export const LIST_TEXT_CLASS = "kozmos-text-list text-sm";

export type ListDensity = "default" | "compact";

/** Each row's height and inset, by the list's density. */
export const listDensityClasses: Record<ListDensity, string> = {
  default: "[&>li]:min-h-12 [&>li]:px-4 [&>li]:py-3",
  compact: "[&>li]:min-h-10 [&>li]:px-4 [&>li]:py-2",
};

/** The list's classes, and what each kind of list says on its element. */
export const listParts = (
  marker: ListMarker | undefined,
  density: ListDensity,
  start: number | undefined,
) => {
  const numbered = marker === "number";
  return {
    tag: (numbered ? "ol" : "ul") as "ol" | "ul",
    classes: marker
      ? [LIST_TEXT_CLASS]
      : [LIST_CLASS, listDensityClasses[density]],
    attributes: {
      "data-density": marker ? undefined : density,
      start: numbered ? start : undefined,
    },
  };
};

/** A row: a line under every row but the last. */
export const LIST_ITEM_CLASS = "flex items-center border-b last:border-b-0";

/**
 * A row's slots (GAP-195, decision 135), owned by the stylesheet: the row
 * that has any, a grid in place of the row's flex box, the tint of a
 * selected row, and each slot's box.
 */
export const LIST_ITEM_SLOTTED_CLASS = "kozmos-list-item-slotted grid";
export const LIST_ITEM_SELECTED_CLASS = "kozmos-list-item-selected";
export const LIST_ITEM_LEADING_CLASS = "kozmos-list-item-leading";

export const LIST_ITEM_BODY_CLASS = "kozmos-list-item-body";

export const LIST_ITEM_HEADING_CLASS = "kozmos-list-item-heading";

export const LIST_ITEM_TITLE_CLASS = "kozmos-list-item-title";

export const LIST_ITEM_TITLE_ADDON_CLASS = "kozmos-list-item-title-addon";

export const LIST_ITEM_DESCRIPTION_CLASS = "kozmos-list-item-description";

export const LIST_ITEM_META_CLASS = "kozmos-list-item-meta";

export const LIST_ITEM_TRAILING_CLASS = "kozmos-list-item-trailing";

/**
 * A step's status (GAP-195; decision 244 added `running`, `failed` and
 * `skipped`): not started, in progress (a step someone has started),
 * running (work the system is doing), done, failed or skipped.
 */
export type ListItemStatusValue =
  | "todo"
  | "inProgress"
  | "running"
  | "done"
  | "failed"
  | "skipped";

/** What a screen reader hears for each status, in English by default. */
export const LIST_ITEM_STATUS_LABELS: Record<ListItemStatusValue, string> = {
  todo: "Not started",
  inProgress: "In progress",
  running: "Running",
  done: "Done",
  failed: "Failed",
  skipped: "Skipped",
};

/**
 * The status mark's box, its check (done), its dot (in progress), its arc
 * (running), its alert circle (failed) and its dash (skipped).
 */
export const LIST_ITEM_STATUS_CLASS = "kozmos-list-item-status";

export const LIST_ITEM_STATUS_CHECK_CLASS = "kozmos-list-item-status-check";

export const LIST_ITEM_STATUS_DOT_CLASS = "kozmos-list-item-status-dot";

export const LIST_ITEM_STATUS_ARC_CLASS = "kozmos-list-item-status-arc";

export const LIST_ITEM_STATUS_ALERT_CLASS = "kozmos-list-item-status-alert";

export const LIST_ITEM_STATUS_DASH_CLASS = "kozmos-list-item-status-dash";

/** The arc's and the alert circle's drawn size: the mark's own 20. */
export const LIST_ITEM_STATUS_GLYPH_SIZE = 20;
