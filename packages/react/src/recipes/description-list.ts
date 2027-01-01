/**
 * DescriptionList's recipe: the classes a Kozmos description list and each
 * of its items draw with, for every framework that draws them. React's
 * `DescriptionList` and `DescriptionListItem` and Vue's
 * `KozmosDescriptionList` and `KozmosDescriptionListItem` build their
 * elements from it. Framework-free (`recipes.framework-free.test.ts`).
 */

/** The `<dl>`, its `<div>` items, and each item's label, value, words and action. */
export const DESCRIPTION_LIST_CLASS = "kozmos-description-list";

export const DESCRIPTION_LIST_ITEM_CLASS = "kozmos-description-list-item";

export const DESCRIPTION_LIST_LABEL_CLASS = "kozmos-description-list-label";

export const DESCRIPTION_LIST_VALUE_CLASS = "kozmos-description-list-value";

export const DESCRIPTION_LIST_CONTENT_CLASS = "kozmos-description-list-content";

export const DESCRIPTION_LIST_ACTION_CLASS = "kozmos-description-list-action";

/**
 * How a DescriptionList's items go (GAP-221, decision 199): `"stack"`, one
 * under another; `"row"`, side by side, as many to a line as fit, each at
 * least 10rem wide, wrapping onto the next.
 */
export type DescriptionListLayout = "stack" | "row";

/**
 * A value held to its first lines (GAP-331): the box round its words and the
 * link under them that shows the rest.
 */
export const DESCRIPTION_LIST_LONG_CLASS = "kozmos-description-list-long";
export const DESCRIPTION_LIST_MORE_CLASS = "kozmos-description-list-more";

/**
 * Tells whether a value's words run past their first lines: now, and each
 * time their box is sized again. `measure` reads them again, for new words.
 * Words that are all shown are held to their lines while they are read, and
 * let go before anything is drawn.
 */
export function watchDescriptionListWords(
  words: HTMLElement,
  tell: (runsPast: boolean) => void,
) {
  const measure = () => {
    const held = words.hasAttribute("data-clamped");
    words.setAttribute("data-clamped", "");
    // Each is rounded on its own, so a fraction of a line is not a line.
    const runsPast = words.scrollHeight > words.clientHeight + 1;
    if (!held) words.removeAttribute("data-clamped");
    tell(runsPast);
  };
  measure();
  const observer =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
  observer?.observe(words);
  return { measure, stop: () => observer?.disconnect() };
}
