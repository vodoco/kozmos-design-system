/**
 * UserMessage's recipe: the visitor's turn, a row that puts its bubble at
 * the end, for every framework that draws one. React's `UserMessage` and
 * Vue's `KozmosUserMessage` draw from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** The row, before a caller's class. */
export const USER_MESSAGE_ROW_CLASS = "flex w-full justify-end";

/**
 * The visitor's bubble is a prominent fill: the theme fill with the theme
 * foreground on it, the same in both themes (decision 59).
 */
export const USER_MESSAGE_BUBBLE_CLASS =
  "kozmos-user-bubble max-w-[85%] rounded-container bg-theme-fill px-4 py-3 text-sm text-theme-fill-foreground";

/** Who is speaking, read before the words and never drawn. */
export const USER_MESSAGE_SPEAKER_CLASS = "sr-only";
