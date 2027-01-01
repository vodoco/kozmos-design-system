/** A value axis: where it starts and ends, and the round numbers named on it. */
export interface ValueAxis {
  min: number;
  max: number;
  ticks: number[];
}

export interface ValueAxisOptions {
  /** About how many parts the axis is cut into. 4 by default. */
  parts?: number;
  /**
   * Where the axis starts and ends, in place of round numbers round the
   * values. A bar's length is its value, so a bar chart always has zero on it.
   */
  domain?: readonly [number, number];
}

const finite = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);

/**
 * The step between two ticks: 1, 2 or 5 of a power of ten, as `[times, power]`,
 * the smallest that cuts `span` into no more than `parts`.
 */
function roundStep(span: number, parts: number): [number, number] {
  const rough = span / parts;
  const power = Math.floor(Math.log10(rough));
  const share = rough / 10 ** power;
  // A hair over 1, 2 or 5 is a sum's rounding, not a wider step.
  const times = [1, 2, 5].find((step) => share <= step * (1 + 1e-9));
  return times === undefined ? [1, power + 1] : [times, power];
}

/** `count` steps, reckoned so that 3 × 0.1 is 0.3. */
const stepped = (count: number, [times, power]: [number, number]) =>
  power < 0 ? (count * times) / 10 ** -power : count * times * 10 ** power;

/**
 * The axis for these values. Zero is on it unless `domain` says otherwise, and
 * values that are missing or not numbers are passed over. With nothing but
 * zeros, or nothing at all, it runs from 0 to 1.
 */
export function valueAxis(
  values: readonly (number | null | undefined)[],
  { parts = 4, domain }: ValueAxisOptions = {},
): ValueAxis {
  const known = values.filter(finite);
  const asked =
    domain && finite(domain[0]) && finite(domain[1]) && domain[0] !== domain[1];
  const low = asked ? Math.min(...domain) : Math.min(0, ...known);
  const high = asked ? Math.max(...domain) : Math.max(0, ...known);
  if (low === high) return { min: 0, max: 1, ticks: [0, 1] };

  const cuts = Math.max(1, Math.floor(parts));
  let step = roundStep(high - low, cuts);
  let first = Math.floor(low / stepped(1, step) + 1e-9);
  let last = Math.ceil(high / stepped(1, step) - 1e-9);
  // Rounding both ends out can add two parts: one step wider, then, when the
  // axis runs both ways.
  if (!asked && last - first > cuts + 1) {
    step = roundStep(stepped(1, step) * 1.01, 1);
    first = Math.floor(low / stepped(1, step) + 1e-9);
    last = Math.ceil(high / stepped(1, step) - 1e-9);
  }
  if (asked) {
    first = Math.ceil(low / stepped(1, step) - 1e-9);
    last = Math.floor(high / stepped(1, step) + 1e-9);
  }
  const ticks: number[] = [];
  // `+ 0` turns a negative zero into zero.
  for (let at = first; at <= last; at += 1) ticks.push(stepped(at, step) + 0);
  return asked
    ? { min: low, max: high, ticks }
    : { min: ticks[0], max: ticks[ticks.length - 1], ticks };
}

/** Where a value stands on a length, `from` at the axis's start and `to` at its end. */
export function placeOnAxis(
  value: number,
  axis: Pick<ValueAxis, "min" | "max">,
  from: number,
  to: number,
): number {
  const share = (value - axis.min) / (axis.max - axis.min);
  return from + Math.min(1, Math.max(0, share)) * (to - from);
}
