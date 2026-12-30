/**
 * FloatingActionButton's recipe: the round, raised box a Button is drawn
 * in at each size, and where it sits when fixed, for every framework that
 * draws one. React's `FloatingActionButton` and Vue's
 * `KozmosFloatingActionButton` add it to their Button. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";

const floatingActionButtonSizeClass = {
  sm: "h-12 w-12",
  default: "h-14 w-14",
  lg: "h-16 w-16",
  icon: "h-14 w-14",
} as const;

/** The FAB's own classes on its Button, before a caller's. */
export function floatingActionButtonClass(
  size: string | null | undefined,
  placement: "inline" | "fixed" | null | undefined,
) {
  return cn(
    "rounded-pill p-0 shadow-overlay",
    floatingActionButtonSizeClass[
      size as keyof typeof floatingActionButtonSizeClass
    ] || floatingActionButtonSizeClass.icon,
    // The inline end, which flips with the direction (GAP-308): `right-6`
    // kept it on the right in a right-to-left layout.
    placement === "fixed" && "fixed bottom-6 end-6 z-50",
  );
}

/** The plus drawn when it is given no content. */
export const FLOATING_ACTION_BUTTON_PLUS_CLASS = "h-6 w-6";
