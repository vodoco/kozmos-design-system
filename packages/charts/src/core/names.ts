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

/** A bar's number where it stands: its middle, its top, and its own size. */
export interface StandingNumber {
  centre: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Where a standing bar's number goes: `gap` off the bar's end, over its middle.
 * As with a name under the axis, one at an end is moved in until it is inside.
 */
export function standingNumber(
  { centre, end, under }: { centre: number; end: number; under: boolean },
  { width, height }: { width: number; height: number },
  length: number,
  { gap = 4, before = 0 }: { gap?: number; before?: number } = {},
): StandingNumber {
  const half = Math.min(width, length + before) / 2;
  return {
    centre: Math.max(half - before, Math.min(length - half, centre)),
    top: under ? end + gap : end - gap - height,
    width,
    height,
  };
}

/**
 * The runs a gridline is drawn in, from the plot's start: one, or what is left
 * of it `clear` of a bar's number it would go through.
 */
export function lineRuns(
  at: number,
  length: number,
  number: StandingNumber | undefined,
  clear = 4,
): (readonly [number, number])[] {
  if (!number || at <= number.top || at >= number.top + number.height)
    return [[0, length]];
  const reach = number.width / 2 + clear;
  const runs = [
    [0, number.centre - reach],
    [number.centre + reach, length],
  ] as const;
  return runs.filter(([start, end]) => end > start);
}
