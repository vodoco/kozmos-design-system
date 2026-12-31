/**
 * What a selectable table says, in a polite status, when its selection
 * changes (GAP-171): `count` rows selected of the `total` rows it draws.
 * React's `TableSelectionAnnouncement`.
 */
export type KozmosTableSelectionAnnouncement = (
  count: number,
  total: number,
) => string;

/** How roomy a Table's rows are (GAP-503): React's `TableDensity`. */
export type KozmosTableDensity = "default" | "compact";

/** A row's passing highlight (GAP-276): React's `TableRowHighlight`. */
export type KozmosTableRowHighlight = "new";

/** A sortable header's order (GAP-037): React's `TableSortDirection`. */
export type KozmosTableSortDirection = "ascending" | "descending" | "none";
