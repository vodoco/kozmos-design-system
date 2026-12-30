/**
 * Stepper's recipe: the classes its numbered steps, their connectors and
 * its dots (GAP-191) are drawn with, and how the dots' position is said,
 * for every framework that draws one. React's `Stepper` builds its element
 * from it, and so does Vue's `KozmosStepper`. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** The numbered stepper's row: its circles level, whatever their labels take. */
export const STEPPER_CLASS = "flex w-full items-start";

/**
 * A step: it can shrink below its label, which then truncates, so the row
 * fits any width without widening the page.
 */
export const STEPPER_STEP_CLASS = "flex min-w-0 flex-col items-center gap-2";

/**
 * A step's circle. The current and completed steps' ring is 2, a pending
 * one's 1, as the plugin paints them; the current step's was 1 until
 * 2026-09-22. A completed step is a prominent fill: the theme fill with the
 * theme foreground on it, the same in both themes (decision 59). The
 * current step's ring stays a border, theme 600, and so does the connector,
 * a line, as Progress is. A pending step's ring is its glyph:
 * foreground/500, as Figma and the natives draw it. `border-muted` read
 * 1.2:1 on the page until 2026-09-22.
 */
export const STEPPER_CIRCLE_CLASS =
  "flex h-8 w-8 items-center justify-center rounded-pill border text-sm font-medium transition-colors";
export const STEPPER_CIRCLE_STATE_CLASSES = {
  completed:
    "border-2 border-theme-fill bg-theme-fill text-theme-fill-foreground",
  current: "border-2 border-primary text-foreground",
  pending:
    "border-[color:var(--primitives-colors-foreground-500)] text-muted-foreground",
} as const;

/** The completed step's tick. */
export const STEPPER_CHECK_CLASS = "h-4 w-4";

/** A step's label, its text whole for assistive technology. */
export const STEPPER_LABEL_CLASS = "max-w-full truncate text-xs";
export const STEPPER_LABEL_STATE_CLASSES = {
  current: "font-medium text-foreground",
  other: "text-muted-foreground",
} as const;

/**
 * The connector to the next step, 2 thick with round ends, through the middle
 * of the 32 circles: 8 a side on a phone, 16 from sm (three connectors at 16
 * took 96 of a 288-wide row); the theme's once the step is done. It is a
 * border on the same fill: forced colours paint over a fill alone.
 */
export const STEPPER_CONNECTOR_CLASS =
  "mx-2 mt-[calc(1rem_-_1px)] h-0.5 flex-1 rounded-pill border sm:mx-4";
export const STEPPER_CONNECTOR_STATE_CLASSES = {
  done: "border-primary bg-primary",
  pending: "border-border bg-border",
} as const;

/** The dots' root, its list, a dot and a dot's name (owned CSS). */
export const STEPPER_DOTS_CLASS = "kozmos-stepper-dots";
export const STEPPER_DOTS_LIST_CLASS = "kozmos-stepper-dots-list";
export const STEPPER_DOT_CLASS = "kozmos-stepper-dot";
export const STEPPER_DOT_NAME_CLASS = "kozmos-stepper-dot-name";

/** Where a step stands: before the current one, the current one, or after. */
export type StepperDotState = "done" | "current" | "pending";

/**
 * The dots' position, from 1, and how it is said. A step that is not a
 * number is before the first, as the numbered stepper reads it: nothing
 * done and nothing current. The position names the first step then, and
 * the last once every step is done.
 */
export function stepperDots(
  count: number,
  currentStep: number,
  positionLabel: string | ((step: number, count: number) => string),
) {
  const at = Number.isFinite(currentStep) ? currentStep : -1;
  const step = Math.min(Math.max(Math.floor(at) + 1, 1), count);
  const position =
    typeof positionLabel === "function"
      ? positionLabel(step, count)
      : positionLabel
          .replace(/\{step\}/g, String(step))
          .replace(/\{count\}/g, String(count));
  const stateOf = (index: number): StepperDotState =>
    index < at ? "done" : index === at ? "current" : "pending";
  return { position, stateOf };
}
