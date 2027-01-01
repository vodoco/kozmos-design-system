/**
 * Pagination's recipe: the classes its landmark, list, items, page links,
 * previous and next links and ellipsis are drawn with, for every framework
 * that draws one. A page link is a button's shape on a link
 * (`buttonVariants`, recipes/button.ts): outline while it is the current
 * page, ghost otherwise, in the inks below. React's `Pagination` parts build
 * their elements from it, and so do Vue's `KozmosPagination` parts.
 * Framework-free (`recipes.framework-free.test.ts`).
 */

/** The navigation landmark. */
export const PAGINATION_CLASS = "mx-auto flex w-full justify-center";

/** The list of pages: a row that wraps, centred. */
export const PAGINATION_CONTENT_CLASS =
  "kozmos-own-spacing flex flex-row flex-wrap justify-center items-center gap-1";

/** A page's item: no class of its own. */
export const PAGINATION_ITEM_CLASS = "";

/** The button variant a page link draws: outline for the current page. */
export const paginationLinkVariant = (isActive: boolean | undefined) =>
  isActive ? "outline" : "ghost";

/**
 * A page link's inks, over its variant's (decision 308): the default ink,
 * and the current page white with a blue edge and number. Both grey under the
 * pointer, the current one a step less in dark, where its blue would fall
 * under 4.5:1 on the hover fill.
 */
export const paginationLinkClass = (isActive: boolean | undefined) =>
  isActive
    ? "border-primary text-primary hover:bg-muted"
    : "text-foreground hover:bg-hover-fill hover:text-foreground";

/**
 * Previous and Next: as tall as the page links at either density (decision
 * 82), 44 in touch and 32 in compact, at the small button size; the end
 * beside the chevron keeps the default size's 16.
 */
export const PAGINATION_STEP_SIZE = "sm";
export const PAGINATION_PREVIOUS_CLASS = "gap-1 ps-2.5 pe-4";
export const PAGINATION_NEXT_CLASS = "gap-1 ps-4 pe-2.5";

/** The chevron beside Previous and Next, mirrored right to left. */
export const PAGINATION_CHEVRON_CLASS = "kozmos-rtl-mirror h-4 w-4";

/** The ellipsis between pages, its mark and the words it stands for. */
export const PAGINATION_ELLIPSIS_CLASS =
  "flex h-9 w-9 items-center justify-center text-muted-foreground";
export const PAGINATION_ELLIPSIS_ICON_CLASS = "h-4 w-4";
export const PAGINATION_ELLIPSIS_TEXT = "More pages";
