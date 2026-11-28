import type { KozmosBackdropTargetItem } from "../Backdrop/types";

/**
 * What a step points at (GAP-188): KozmosBackdrop's target, one thing at a
 * time: an element, a component, a ref, a virtual element or a rect.
 */
export type KozmosTourStepTarget = KozmosBackdropTargetItem;

/** Which side of its target the card prefers; it flips where there is no room. */
export type KozmosTourStepSide = "top" | "right" | "bottom" | "left";

/** Where along that side it sits. */
export type KozmosTourStepAlign = "start" | "center" | "end";

/** The instruction's tone: what to do (info), or that something is wrong (warning). */
export type KozmosTourStepInstructionTone = "info" | "warning";

/** A press outside the card, or focus moving outside it, as Radix tells it. */
export type KozmosTourStepOutsideEvent =
  | CustomEvent<{ originalEvent: PointerEvent }>
  | CustomEvent<{ originalEvent: FocusEvent }>;
