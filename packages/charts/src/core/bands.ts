/** A bar is never thicker than this, however few there are. */
export const THICKEST_BAR = 24;
/** The surface that shows between two bars, or two parts, that touch. */
export const PART_GAP = 2;

export interface Bands {
  /** The middle of each step, from the start. */
  centres: number[];
  /** Where each bar of a step starts, from the step's middle. */
  offsets: number[];
  thickness: number;
  /** One step's share of the length. */
  slot: number;
}

/** The steps of a bar chart along `length`, with `beside` bars side by side in each. */
export function bands(steps: number, length: number, beside = 1): Bands {
  const slot = steps > 0 ? length / steps : length;
  const gaps = PART_GAP * (beside - 1);
  // A fifth of the step at least is air.
  const thickness = Math.min(
    THICKEST_BAR,
    Math.max(1, (slot * 0.8 - gaps) / beside),
  );
  const group = thickness * beside + gaps;
  return {
    centres: Array.from({ length: steps }, (_, at) => slot * (at + 0.5)),
    offsets: Array.from(
      { length: beside },
      (_, at) => at * (thickness + PART_GAP) - group / 2,
    ),
    thickness,
    slot,
  };
}

/** The points of a line along `length`: edge to edge, and one alone in the middle. */
export function pointPlaces(steps: number, length: number): number[] {
  if (steps === 1) return [length / 2];
  return Array.from({ length: steps }, (_, at) => (length * at) / (steps - 1));
}

/** The step nearest a pointer, or -1 when there is none. */
export function nearestStep(at: number, places: readonly number[]): number {
  let nearest = -1;
  places.forEach((place, step) => {
    if (nearest < 0 || Math.abs(place - at) < Math.abs(places[nearest] - at))
      nearest = step;
  });
  return nearest;
}

/**
 * How many steps apart the names under an axis stand so that none runs into
 * the next: 1 names every step, 2 every other. `widest` is the longest name.
 */
export function namedEvery(widest: number, slot: number, gap = 8): number {
  return slot > 0 ? Math.max(1, Math.ceil((widest + gap) / slot)) : 1;
}
