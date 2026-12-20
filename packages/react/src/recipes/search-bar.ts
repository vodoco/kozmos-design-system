/**
 * SearchBar's recipe: the classes its field and its clear draw with, for
 * every framework that draws one. React's `SearchBar` builds its element
 * from it; Vue's `KozmosSearchBar` is React's, through the bridge, until
 * Vue ports it. Framework-free (`recipes.framework-free.test.ts`).
 *
 * Disabled and read only take the natives' look (decision 267, the owner's
 * ruling of 20 Dec 2026, GAP-494): a disabled bar draws its query in the
 * muted foreground, as Search does (owned CSS on `kozmos-searchbar-input`),
 * and the clear, inert while the bar is disabled or read only, is its 24
 * grey mark at half, with no disabled pair over the 44 button round it
 * (owned CSS on `kozmos-search-clear`).
 */

/** The field: Search's reset and the bar's own owned rules. */
export const SEARCH_BAR_INPUT_CLASS =
  "kozmos-reset kozmos-search-input kozmos-searchbar-input";
/** The clear: a 44 button, its target, round the 24 mark it draws. */
export const SEARCH_BAR_CLEAR_CLASS =
  "kozmos-search-clear ms-1 shrink-0 rounded-pill";
/** The clear's 24 grey disc and its X, what is seen of it. */
export const SEARCH_BAR_CLEAR_MARK_CLASS =
  "kozmos-search-clear-mark flex h-6 w-6 items-center justify-center rounded-pill bg-muted text-muted-foreground";

/** Whether the clear takes no press: the bar is disabled or read only. */
export function searchBarClearInert(field: {
  disabled?: boolean;
  readOnly?: boolean;
}): boolean {
  return Boolean(field.disabled || field.readOnly);
}
