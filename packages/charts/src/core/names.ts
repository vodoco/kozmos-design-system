export interface PlacedName {
  step: number;
  /** Its middle, from the plot's start. */
  centre: number;
}

/**
 * The names under an axis that fit: every one, or every second, third and so
 * on, with `gap` clear between two. `widths` are the names' own. A name at an
 * end is moved in until it is inside, and one at the start may stand out by
 * `before`, over the foot of the axis's numbers.
 */
export function placedNames(
  widths: readonly number[],
  centres: readonly number[],
  length: number,
  { gap = 8, before = 0 }: { gap?: number; before?: number } = {},
): PlacedName[] {
  const placed = (step: number): PlacedName => {
    // One wider than the plot is cut to it.
    const half = Math.min(widths[step], length + before) / 2;
    return {
      step,
      centre: Math.max(half - before, Math.min(length - half, centres[step])),
    };
  };
  for (let every = 1; every < centres.length; every += 1) {
    const names: PlacedName[] = [];
    for (let step = 0; step < centres.length; step += every)
      names.push(placed(step));
    const clear = names.every(
      ({ step, centre }, at) =>
        at === 0 ||
        centre -
          widths[step] / 2 -
          (names[at - 1].centre + widths[names[at - 1].step] / 2) >=
          gap - 1e-6,
    );
    if (clear) return names;
  }
  return centres.length ? [placed(0)] : [];
}
