/**
 * The search row's recipe: the field, SearchBar or the CategoryField that
 * takes its place once a category is chosen, and what a `trailing` slot puts
 * beside it (Filters, the assistant). The row is the part's, not the
 * caller's, so the field and what follows it cannot be put on separate
 * lines. React's and Vue's SearchBar and CategoryField draw it, under a
 * touch DensityScope (decision 89). Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** The row, before a caller's `rowClassName`. */
export const SEARCH_ROW_CLASS =
  "kozmos-search-row flex w-full min-w-0 items-center gap-2";
/**
 * The slot at the row's end. A row, not a box: it takes more than one
 * control in the prototype, the assistant beside Filters, and two
 * inline-flex buttons in a plain div touch, with none of the row's gap.
 */
export const SEARCH_ROW_TRAILING_CLASS = "flex shrink-0 items-center gap-2";
