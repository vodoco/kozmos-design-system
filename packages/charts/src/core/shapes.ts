import { PART_GAP } from "./bands";

/** A bar's rounded end. The end on the baseline is square. */
export const BAR_CORNER = 4;

/** Two decimals: enough for a pixel's hundredth, and the same words in every engine. */
const n = (value: number) => String(Math.round(value * 100) / 100 + 0);

export interface BarBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * A bar's outline. `end` is the side its value is on, the one that is rounded;
 * `"none"` is a part with another part after it. A bar shorter than the corner
 * rounds by what it has.
 */
export function barPath(
  { x, y, width, height }: BarBox,
  end: "top" | "bottom" | "left" | "right" | "none",
): string {
  const right = x + width;
  const bottom = y + height;
  const along = end === "left" || end === "right";
  const corner =
    end === "none"
      ? 0
      : Math.max(
          0,
          Math.min(
            BAR_CORNER,
            along ? width : height,
            (along ? height : width) / 2,
          ),
        );
  if (corner === 0) return `M${n(x)},${n(y)}H${n(right)}V${n(bottom)}H${n(x)}Z`;
  const turn = (toX: number, toY: number) =>
    `A${n(corner)},${n(corner)} 0 0 1 ${n(toX)},${n(toY)}`;
  const c = corner;
  switch (end) {
    case "top":
      return `M${n(x)},${n(bottom)}V${n(y + c)}${turn(x + c, y)}H${n(right - c)}${turn(right, y + c)}V${n(bottom)}Z`;
    case "bottom":
      return `M${n(right)},${n(y)}V${n(bottom - c)}${turn(right - c, bottom)}H${n(x + c)}${turn(x, bottom - c)}V${n(y)}Z`;
    case "left":
      return `M${n(right)},${n(bottom)}H${n(x + c)}${turn(x, bottom - c)}V${n(y + c)}${turn(x + c, y)}H${n(right)}Z`;
    default:
      return `M${n(x)},${n(y)}H${n(right - c)}${turn(right, y + c)}V${n(bottom - c)}${turn(right - c, bottom)}H${n(x)}Z`;
  }
}

/** A point's dot, 4 round it. */
export const dotPath = (x: number, y: number) =>
  `M${n(x)},${n(y - 4)}A4,4 0 0 1 ${n(x)},${n(y + 4)}A4,4 0 0 1 ${n(x)},${n(y - 4)}`;

export type LinePoint = readonly [x: number, y: number] | null;

/** The unbroken runs of a line: a missing value ends one. */
export function runs(
  points: readonly LinePoint[],
): (readonly [number, number])[][] {
  const found: (readonly [number, number])[][] = [];
  let open: (readonly [number, number])[] | undefined;
  for (const point of points) {
    if (!point) open = undefined;
    else if (open) open.push(point);
    else found.push((open = [point]));
  }
  return found;
}

const through = (run: readonly (readonly [number, number])[]) =>
  run.map(([x, y], at) => `${at ? "L" : "M"}${n(x)},${n(y)}`).join("");

/** A line, broken where a value is missing. A run of one is a point, which the chart draws as a dot. */
export function linePath(points: readonly LinePoint[]): string {
  return runs(points)
    .filter((run) => run.length > 1)
    .map(through)
    .join("");
}

/** The wash between a line and its baseline. */
export function areaPath(
  points: readonly LinePoint[],
  baseline: number,
): string {
  return runs(points)
    .filter((run) => run.length > 1)
    .map(
      (run) =>
        `${through(run)}L${n(run[run.length - 1][0])},${n(baseline)}L${n(run[0][0])},${n(baseline)}Z`,
    )
    .join("");
}

/** A segment of the donut: turns from 12 o'clock, clockwise, 0 to 1. */
export interface RingSegment {
  id: string;
  /** Its share of the whole, for its words. */
  share: number;
  /** Where it is drawn, its half of each gap taken off. */
  from: number;
  to: number;
}

/**
 * The donut's segments, clockwise from 12 o'clock in both reading directions,
 * as a circular Progress fills. `gap` and `least` are lengths on the middle of
 * the ring, and `around` its length: a segment too small to see is drawn
 * `least` long, taken from the others by their size. A segment of nothing, or
 * less, has no part of the ring.
 */
export function ringSegments(
  parts: readonly { id: string; value: number }[],
  around: number,
  { gap = PART_GAP, least = 2 }: { gap?: number; least?: number } = {},
): RingSegment[] {
  const drawn = parts.filter(
    ({ value }) => Number.isFinite(value) && value > 0,
  );
  const total = drawn.reduce((sum, { value }) => sum + value, 0);
  if (drawn.length === 0) return [];
  if (drawn.length === 1)
    return [{ id: drawn[0].id, share: 1, from: 0, to: 1 }];

  // Each segment's turn, its gap included. The small ones are settled first;
  // what they take comes off the rest, which can make another too small.
  const floor = Math.min((gap + least) / around, 1 / drawn.length);
  const small = new Set<string>();
  let turn = (value: number) => value / total;
  for (;;) {
    const rest = drawn.filter(({ id }) => !small.has(id));
    const left = 1 - small.size * floor;
    const sum = rest.reduce((all, { value }) => all + value, 0);
    turn = (value) => (value / sum) * left;
    const found = rest.filter(({ value }) => turn(value) < floor - 1e-12);
    if (found.length === 0) break;
    found.forEach(({ id }) => small.add(id));
  }
  // With more segments than there is room for, the gaps shrink with them.
  const half = (floor * gap) / (gap + least) / 2;
  let at = 0;
  return drawn.map(({ id, value }) => {
    const size = small.has(id) ? floor : turn(value);
    const segment = {
      id,
      share: value / total,
      from: at + half,
      to: at + size - half,
    };
    at += size;
    return segment;
  });
}

/** A segment as an arc to stroke, round `centre` at `radius`. A whole turn is two halves. */
export function arcPath(
  centre: number,
  radius: number,
  { from, to }: Pick<RingSegment, "from" | "to">,
): string {
  const at = (turn: number) => {
    const angle = turn * 2 * Math.PI;
    return `${n(centre + radius * Math.sin(angle))},${n(centre - radius * Math.cos(angle))}`;
  };
  const arc = (end: number, long: boolean) =>
    `A${n(radius)},${n(radius)} 0 ${long ? 1 : 0} 1 ${at(end)}`;
  if (to - from >= 1 - 1e-9)
    return `M${at(from)}${arc(from + 0.5, false)}${arc(from + 1, false)}`;
  return `M${at(from)}${arc(to, to - from > 0.5)}`;
}
