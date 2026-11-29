/**
 * Stepper's public prop types, written out so the package's declarations
 * name nothing outside it, as React's Stepper names them.
 */

/**
 * How the steps are drawn: `numbered`, a numbered circle over each step's
 * label, or `dots`, one dot per step with no label shown, as a tour's
 * progress is (GAP-191).
 */
export type KozmosStepperVariant = "numbered" | "dots";

/** The dots' position, said in the product's words: a template or a function. */
export type KozmosStepperPositionLabel =
  | string
  | ((step: number, count: number) => string);
