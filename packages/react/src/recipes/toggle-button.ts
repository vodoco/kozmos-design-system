/**
 * ToggleButton's recipe: the classes its button, its mixed dash and its
 * reset are drawn with, for every framework that draws one. React's
 * `ToggleButton` and Vue's `KozmosToggleButton` draw from it.
 * Framework-free (`recipes.framework-free.test.ts`).
 */

export type ToggleButtonVariant = "default" | "outline";
export type ToggleButtonSize = "default" | "sm" | "lg";

/**
 * Its look is owned CSS, kozmos-toggle-button (GAP-262), so the pressed
 * fill, the focus ring and the disabled half-strength hold in a host where
 * no @scope rule applies. Pressed is read from aria-pressed, never
 * data-state (GAP-261): a trigger this button is the child of
 * (TooltipTrigger asChild) writes its own data-state over Toggle's "on",
 * and the pressed fill was lost. Mixed is aria-pressed="mixed", which ARIA
 * gives a toggle button. The sizes stay utilities.
 */
export function toggleButtonClasses(
  variant: ToggleButtonVariant,
  size: ToggleButtonSize,
): string[] {
  return [
    "kozmos-toggle-button",
    "kozmos-tap-target",
    ...(variant === "outline" ? ["kozmos-toggle-button-outline"] : []),
    ...(size === "default" ? ["h-9 px-3"] : []),
    ...(size === "sm" ? ["h-8 px-2"] : []),
    ...(size === "lg" ? ["h-10 px-3"] : []),
  ];
}

/** Checkbox's mixed mark, the minus at 16, before the label. */
export const TOGGLE_BUTTON_MIXED_DASH_CLASS = "h-4 w-4 shrink-0";

/** The offer to go back to several values, after the toggle. */
export const TOGGLE_BUTTON_RESET_CLASS = "kozmos-reset kozmos-field-reset";
