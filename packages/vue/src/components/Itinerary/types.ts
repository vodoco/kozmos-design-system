import type { DirectionKind, Instruction } from "@kozmos-ds/product-contracts";

/** One step of an itinerary, as the products present it: React's `ItineraryStep`. */
export interface KozmosItineraryStep {
  id: string;
  /** The routing engine's own wording, optionally ordered parts with role/language. */
  instruction: Instruction;
  type: DirectionKind;
  /** The step under way. */
  current?: boolean;
  /** Localized estimate for this step, not an actual journey total. */
  distance?: string;
  /** Localized estimate for this step. Missing and empty values are omitted. */
  duration?: string;
}
