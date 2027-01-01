/**
 * Table's recipe: the classes its scroller, table, sections, rows, header
 * cells, sort button, cells and caption are drawn with, and the selection's
 * rules (GAP-171), for every framework that draws one. React's `Table`
 * parts build their elements from it, and so do Vue's `KozmosTable` parts.
 * Framework-free (`recipes.framework-free.test.ts`).
 */

/**
 * How roomy the rows are (GAP-503): 16 above and below a cell's words, or 8
 * compact, as a compact List's rows are. The two are the stylesheet's
 * (`.kozmos-table`), read by the header and the cells as custom properties,
 * so a table given no density follows the nearest density mark.
 */
export type TableDensityValue = "default" | "compact";

/** The box the table scrolls in sideways, a tab stop of its own. */
export const TABLE_SCROLLER_CLASS =
  "kozmos-table relative w-full overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
/** Framed (decision 159): a 1px border and the control radius round it. */
export const TABLE_SCROLLER_FRAMED_CLASS =
  "rounded-control border border-border";

/** The `<table>`. */
export const TABLE_CLASS = "w-full caption-bottom text-sm";
/** Framed, the caption sits inside the frame, at its foot. */
export const TABLE_FRAMED_CLASS = "[&>caption]:mb-4";

export const TABLE_HEADER_CLASS = "[&_tr]:border-b";
export const TABLE_BODY_CLASS = "[&_tr:last-child]:border-0";
export const TABLE_FOOTER_CLASS =
  "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0";

/**
 * A row. Decision 207 (GAP-250): no divider under a selected row, whose
 * fill is the divider's own colour in dark; its 1px stays, clear.
 */
export const TABLE_ROW_CLASS =
  "border-b transition-colors hover:bg-hover-fill/50 data-[state=selected]:border-b-transparent data-[state=selected]:bg-hover-fill";
/** A row's passing highlight (GAP-276), drawn by the stylesheet. */
export const TABLE_ROW_HIGHLIGHT_CLASS = "kozmos-table-row-highlight";

/** A header cell: 48, or 36 compact, and never under a control's 44 on touch. */
export const TABLE_HEAD_CLASS =
  "h-[max(var(--kozmos-table-head,3rem),var(--kozmos-tap-target,2.75rem))] px-4 text-start align-middle text-xs font-medium text-muted-foreground [&:has([role=checkbox])]:pe-0 [:where(&:has(.kozmos-table-select))]:w-px";
/** A numeric column's header or cell (GAP-037). */
export const TABLE_NUMERIC_CLASS = "text-end tabular-nums";

/** A sortable header's button (GAP-037). */
export const TABLE_SORT_BUTTON_CLASS =
  "kozmos-tap-target -mx-2 inline-flex min-h-8 items-center gap-1 rounded-icon-control px-2 font-medium hover:bg-hover-fill hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
/** A numeric header's button puts its arrow before its words. */
export const TABLE_SORT_BUTTON_NUMERIC_CLASS = "flex-row-reverse";
/** A sorted header's button. */
export const TABLE_SORT_BUTTON_SORTED_CLASS = "text-foreground";
export const TABLE_SORT_ICON_CLASS = "h-4 w-4 shrink-0";
/** The both-ways arrow of a header not yet sorted. */
export const TABLE_SORT_ICON_UNSORTED_CLASS = "opacity-60";

/**
 * A cell. One that holds a selection checkbox is as wide as the box and the
 * 16 before it (GAP-601): a table shares out its spare width, and gave that
 * column some, so the words beside the box started further from it the wider
 * the table was. The rule has no weight, so a width an app gives wins.
 */
export const TABLE_CELL_CLASS =
  "px-4 py-[var(--kozmos-table-cell,1rem)] align-middle [&:has([role=checkbox])]:pe-0 [:where(&:has(.kozmos-table-select))]:w-px";
export const TABLE_CAPTION_CLASS = "mt-4 text-sm text-muted-foreground";

/**
 * The wrapper of a selection checkbox, in a header or a row's cell. The box
 * stands in a line of 44, and the wrapper gives back what the row does not
 * need: down to 20, a line of words, and on a compact row on touch to the 28
 * that make a row of 44, so no two rows' targets meet. `kozmos-table-select`
 * marks its cell for the width above.
 */
export const TABLE_CHECKBOX_WRAPPER_CLASS =
  "kozmos-table-select w-auto my-[calc((max(1.25rem,var(--kozmos-tap-target,2.75rem)-2*var(--kozmos-table-cell,1rem))-2.75rem)/2)]";

/** The polite status's words, by default (GAP-171). */
export const defaultTableSelectionAnnouncement = (count: number): string =>
  count === 0
    ? "No rows selected"
    : count === 1
      ? "1 row selected"
      : `${count} rows selected`;

/**
 * The selection after a row is selected or cleared, or null when it does
 * not change: a row's id is added at the end, in the order selected.
 */
export const tableRowSelection = (
  selected: readonly string[],
  id: string,
  on: boolean,
): string[] | null =>
  on === selected.includes(id)
    ? null
    : on
      ? [...selected, id]
      : selected.filter((other) => other !== id);

/**
 * The selection after selecting or clearing every row drawn: selecting all
 * adds the rows not yet selected after those that are; ids of rows not
 * drawn are kept, so a paged table keeps another page's selection.
 */
export const tableAllSelection = (
  selected: readonly string[],
  rowIds: readonly string[],
  on: boolean,
): string[] =>
  on
    ? [...selected, ...rowIds.filter((id) => !selected.includes(id))]
    : selected.filter((id) => !rowIds.includes(id));

/** The header's box: checked, mixed or not, by the drawn rows selected. */
export const tableSelectAllChecked = (
  selected: readonly string[],
  rowIds: readonly string[],
): boolean | "indeterminate" => {
  const count = rowIds.filter((id) => selected.includes(id)).length;
  return count === 0 ? false : count === rowIds.length ? true : "indeterminate";
};
