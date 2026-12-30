/**
 * CategoryField's recipe: the search field's form once a quick-access
 * category is chosen, for every framework that draws one. React's
 * `CategoryField` and Vue's `KozmosCategoryField` draw it, each under a
 * touch DensityScope (decision 89), in the row of `recipes/search-row.ts`
 * when a trailing slot follows it; the category's own colours are
 * `recipes/category-tint.ts`'s styles. Framework-free
 * (`recipes.framework-free.test.ts`).
 *
 * The prototype's, measured: 48 tall, the control radius, the category's
 * colour at 12 % with a 1-pixel border of it, the icon at 28 in the colour,
 * the name at 15 semibold in the foreground, a 22-tall count pill filled
 * with the colour, and a 32 clear at the trailing edge with its cross in
 * the foreground, in a 44 hit area as the search bar's clear is. The name
 * and the cross are in the foreground because the category colour on its own
 * wash fails 4.5:1 for seven of the eight tints (2026-09-21).
 */

/**
 * The field. The clear is a 32 circle to see and the 44 button round it to
 * hit; the trailing padding is 2, so the circle sits 8 from the edge.
 */
export const CATEGORY_FIELD_CLASS =
  "kozmos-reset kozmos-category-field flex h-12 min-w-0 items-center gap-2 rounded-control border pl-3 pr-0.5 text-foreground";
/**
 * In a row the field takes what is left; `min-w-0` is already on it, so a
 * long category name truncates instead of widening the row.
 */
export const CATEGORY_FIELD_IN_ROW_CLASS = "w-auto flex-1";
/** The icon's 28 box, in the category's colour; decorative, the label names it. */
export const CATEGORY_FIELD_ICON_CLASS =
  "flex h-7 w-7 shrink-0 items-center justify-center [&>svg]:h-7 [&>svg]:w-7 [&>img]:h-7 [&>img]:w-7";
export const CATEGORY_FIELD_ICON_STYLE = {
  color: "var(--kozmos-category-tint)",
};
/** The category's name. */
export const CATEGORY_FIELD_LABEL_CLASS =
  "min-w-0 truncate text-[15px] font-semibold";
/** The count's pill, a brand Counter in the tint. */
export const CATEGORY_FIELD_COUNTER_CLASS = "h-[22px] min-w-[22px] shrink-0";
export const CATEGORY_FIELD_COUNTER_TONE = "brand";
/** What parts the name and its count from the clear. */
export const CATEGORY_FIELD_SPACER_CLASS = "flex-1";
/** The clear: Core IconButton's 44 target, which owns the one focus ring. */
export const CATEGORY_FIELD_CLEAR_CLASS = "shrink-0 rounded-pill text-current";
/** The clear's 32 circle and its X, what is seen of it. */
export const CATEGORY_FIELD_CLEAR_MARK_CLASS =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-pill";
export const CATEGORY_FIELD_CLEAR_ICON_CLASS = "h-4 w-4";

/** What a count is said as, unless the product says it: "1 place", "2 places". */
export const defaultCategoryFieldCountLabel = (count: number): string =>
  count === 1 ? "1 place" : `${count} places`;

/** The group's name: the category's, and its count's words when it has one. */
export const categoryFieldName = (
  label: string,
  count: number | undefined,
  countLabel: (count: number) => string,
): string => (count === undefined ? label : `${label}, ${countLabel(count)}`);
