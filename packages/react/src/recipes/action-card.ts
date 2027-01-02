/**
 * ActionCard's recipe: the box that holds an assistant turn's rich content
 * and its optional heading, for every framework that draws one. React's
 * `ActionCard` and Vue's `KozmosActionCard` draw from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** The box, before a caller's class. */
export const ACTION_CARD_CLASS = "flex w-full flex-col gap-2";

/** The heading above the content, e.g. "2 results". */
export const ACTION_CARD_TITLE_CLASS =
  "m-0 text-xs font-semibold text-muted-foreground";
