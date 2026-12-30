/**
 * A list that pops up over the page, Menu's (and so ContextMenu's and
 * SplitButton's) or Select's: its words' colour and its shadow, and how it
 * fades, zooms and slides in from the side it opens on, and out again. Under
 * reduced motion it does none of it (`kozmos-popped-list`,
 * owned-components.css). Each part's recipe gives its own size, corners,
 * edge, fill and padding before it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
export const POPPED_LIST_CLASS =
  "kozmos-popped-list text-popover-foreground shadow-overlay data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2";
