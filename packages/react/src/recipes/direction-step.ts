import type { DirectionKind } from "@kozmos-ds/product-contracts";

/**
 * DirectionStep's recipe: the directions there are, a step's metrics in words,
 * and its classes, for every framework that draws one. React's
 * `DirectionStep` and Vue's `KozmosDirectionStep` draw from it. Each framework
 * keeps its own map from a direction to its icon component, and reads it with
 * `givenIcon`. Framework-free (`recipes.framework-free.test.ts`).
 */

/** Every direction, in the order the reference draws them. */
export const DIRECTION_KINDS: readonly DirectionKind[] = [
  "straight",
  "left",
  "right",
  "destination",
  "lift-up",
  "lift-down",
  "escalator-up",
  "escalator-down",
  "stairs-up",
  "stairs-down",
  "level-up",
  "level-down",
  "transition",
  "turn-back",
  "walking",
  "enter",
  "exit",
  "ramp-up",
  "ramp-down",
];

/** A step's distance and time on one line: what the host gave, and no more. */
export const directionMetrics = (
  distance: string | undefined,
  duration: string | undefined,
): string => [distance, duration].filter(Boolean).join(" • ");

/** The step, before a caller's classes: flat on the page, its corner a container's. */
export const DIRECTION_STEP_CLASS =
  "flex items-center p-3 bg-background border border-border rounded-container";
/**
 * The symbol's box: 32, its symbol 24 in the theme's primary with no circle
 * behind it (decision 315, `owned-components.css`). RouteSummary's transport
 * icon stands in one too.
 */
export const DIRECTION_SYMBOL_CLASS = "kozmos-direction-symbol";
/** 4 over and under it, so a step of one line is as tall as one with its distance. */
export const DIRECTION_STEP_SYMBOL_CLASS = `${DIRECTION_SYMBOL_CLASS} my-1 me-3`;
export const DIRECTION_STEP_ICON_CLASS = "w-6 h-6";
export const DIRECTION_STEP_WORDS_CLASS = "min-w-0 flex-1";
export const DIRECTION_STEP_INSTRUCTION_CLASS =
  "m-0 font-medium text-foreground";
export const DIRECTION_STEP_METRICS_CLASS = "m-0 text-xs text-muted-foreground";
