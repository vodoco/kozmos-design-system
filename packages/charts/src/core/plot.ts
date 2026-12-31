import { placeOnAxis, valueAxis, type ValueAxis } from "./axis";
import { bands, pointPlaces, THICKEST_BAR, THICKEST_ROW } from "./bands";
import { seriesInks, type ColouredSeries, type SeriesInk } from "./series";
import {
  arcPath,
  areaPath,
  barPath,
  dotPath,
  linePath,
  ringSegments,
  runs,
  type LinePoint,
} from "./shapes";
import { drawnParts, stack, stackEnds, type StackPart } from "./stacks";

export interface ChartSeries extends ColouredSeries {
  /** Its name, in the legend, the table and the tooltip. */
  label: string;
}

/** One step of a bar or line chart: a day, a floor, a month. */
export interface ChartPoint {
  id: string;
  label: string;
  /** Each series's value by its id. A missing one, or `null`, was not measured: it is not zero. */
  values: Readonly<Record<string, number | null | undefined>>;
}

/**
 * Which way bars grow: `up` from a baseline at the foot, or `along` from the
 * start of the line, one row a step, for names too long to stand side by side.
 */
export type BarDirection = "up" | "along";
/** Several series in one bar, one part after the other, or in bars side by side. */
export type BarLayout = "parts" | "beside";

export interface PlotMark {
  /** The series it belongs to. */
  id: string;
  ink: SeriesInk;
  kind: "bar" | "line" | "area" | "dot";
  path: string;
}

export interface PlotTotal {
  key: string;
  /** Null where nothing was measured. */
  value: number | null;
  /** The middle of its bar, along the steps. */
  centre: number;
  /** The bar's end, along the value axis. */
  end: number;
  /** The side of zero it is on. */
  under: boolean;
}

export interface Plot {
  axis: ValueAxis;
  /** The axis's round numbers, each with its place along it. */
  ticks: { value: number; at: number }[];
  /** Where zero, or the axis's start when zero is not on it, stands. */
  baseline: number;
  /** The middle of each step, from the start or the top. */
  centres: number[];
  slot: number;
  /** How wide the band behind the step being read is. A line has none. */
  band: number;
  marks: PlotMark[];
}

/** A dot's reach from its point: 4 of colour and a ring of 2. */
export const DOT_REACH = 6;

const isNumber = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);

/** A step's value: its parts together, or null with none of them measured. */
export function stepTotal(
  point: ChartPoint,
  series: readonly ChartSeries[],
): number | null {
  const known = series.map(({ id }) => point.values[id]).filter(isNumber);
  return known.length ? known.reduce((sum, value) => sum + value, 0) : null;
}

/**
 * Bars in a plot `width` by `height`. `totals` are the numbers written on
 * them: the highest bar's alone when they stand up, beside an axis, and every
 * bar's when they lie, where they take the axis's place.
 */
export function barPlot({
  data,
  series,
  width,
  height,
  direction = "up",
  layout = "parts",
}: {
  data: readonly ChartPoint[];
  series: readonly ChartSeries[];
  width: number;
  height: number;
  direction?: BarDirection;
  layout?: BarLayout;
}): Plot & { totals: PlotTotal[] } {
  const up = direction === "up";
  const inks = seriesInks(series);
  const beside = layout === "beside" ? Math.max(1, series.length) : 1;
  const steps = bands(
    data.length,
    up ? width : height,
    beside,
    up ? THICKEST_BAR : THICKEST_ROW,
  );
  // Each step's bars: one of every series, or one bar a series.
  const bars = data.map(({ values }) =>
    layout === "beside"
      ? series.map(({ id }) => stack([id], values))
      : [
          stack(
            series.map(({ id }) => id),
            values,
          ),
        ],
  );
  const reach = bars.flat().flatMap(stackEnds);
  const axis = up ? valueAxis(reach) : tight(reach);
  const place = (value: number) =>
    up
      ? placeOnAxis(value, axis, height, 0)
      : placeOnAxis(value, axis, 0, width);

  const marks: PlotMark[] = [];
  const totals: PlotTotal[] = [];
  bars.forEach((step, stepAt) =>
    step.forEach((parts, barAt) => {
      const across = steps.centres[stepAt] + steps.offsets[barAt];
      for (const part of drawnParts(parts, place)) {
        const over = part.to > part.from;
        marks.push({
          id: part.id,
          ink: inks[series.findIndex(({ id }) => id === part.id)],
          kind: "bar",
          path: barPath(
            up
              ? {
                  x: across,
                  y: part.start,
                  width: steps.thickness,
                  height: part.length,
                }
              : {
                  x: part.start,
                  y: across,
                  width: part.length,
                  height: steps.thickness,
                },
            !part.end
              ? "none"
              : up
                ? over
                  ? "top"
                  : "bottom"
                : over
                  ? "right"
                  : "left",
          ),
        });
      }
      const value =
        layout === "beside"
          ? stepTotal(data[stepAt], [series[barAt]])
          : stepTotal(data[stepAt], series);
      totals.push({
        key: `${data[stepAt].id}-${barAt}`,
        value,
        centre: across + steps.thickness / 2,
        end: place(endOf(parts, value)),
        under: value !== null && value < 0,
      });
    }),
  );
  return {
    axis,
    ticks: axis.ticks.map((value) => ({ value, at: place(value) })),
    baseline: place(0),
    centres: steps.centres,
    slot: steps.slot,
    band: up ? Math.min(steps.slot, steps.group + 16) : steps.slot,
    marks,
    // Rows too low for a line of words show none.
    totals: up ? highest(totals) : steps.slot / beside < 16 ? [] : totals,
  };
}

/** Lying bars name their own values, so they fill the length: no round numbers. */
function tight(reach: readonly number[]): ValueAxis {
  const min = Math.min(0, ...reach);
  const max = Math.max(0, ...reach);
  return min === max ? { min: 0, max: 1, ticks: [] } : { min, max, ticks: [] };
}

/** The end its number stands at: the far one on the value's side of zero. */
function endOf(parts: readonly StackPart[], value: number | null) {
  const [low, high] = stackEnds(parts);
  return value !== null && value < 0 ? low : high;
}

/** The highest bar's number, or the lowest's with none over zero. The first of two alike. */
function highest(totals: readonly PlotTotal[]): PlotTotal[] {
  let found: PlotTotal | undefined;
  for (const total of totals) {
    if (!total.value) continue;
    if (!found || total.value > (found.value as number)) found = total;
  }
  if (found && (found.value as number) < 0)
    for (const total of totals)
      if (total.value && total.value < (found.value as number)) found = total;
  return found ? [found] : [];
}

/** Lines in a plot `width` by `height`, a dot's reach in from both sides. */
export function linePlot({
  data,
  series,
  width,
  height,
  area = false,
  domain,
}: {
  data: readonly ChartPoint[];
  series: readonly ChartSeries[];
  width: number;
  height: number;
  area?: boolean;
  domain?: readonly [number, number];
}): Plot & { points: LinePoint[][] } {
  const inks = seriesInks(series);
  const axis = valueAxis(
    data.flatMap(({ values }) => series.map(({ id }) => values[id])),
    { domain },
  );
  const inside = Math.max(0, width - DOT_REACH * 2);
  const centres = pointPlaces(data.length, inside).map((at) => at + DOT_REACH);
  const place = (value: number) => placeOnAxis(value, axis, height, 0);
  const baseline = place(0);
  const points = series.map(({ id }) =>
    data.map(({ values }, step): LinePoint => {
      const value = values[id];
      return isNumber(value) ? [centres[step], place(value)] : null;
    }),
  );
  const of = (kind: PlotMark["kind"], path: (line: LinePoint[]) => string) =>
    series.flatMap(({ id }, at): PlotMark[] => {
      const drawn = path(points[at]);
      return drawn ? [{ id, ink: inks[at], kind, path: drawn }] : [];
    });
  return {
    axis,
    ticks: axis.ticks.map((value) => ({ value, at: place(value) })),
    baseline,
    centres,
    slot: data.length > 1 ? inside / (data.length - 1) : inside,
    band: 0,
    marks: [
      ...(area ? of("area", (line) => areaPath(line, baseline)) : []),
      ...of("line", linePath),
      // A value with none measured beside it has no line to stand on.
      ...of("dot", (line) =>
        runs(line)
          .filter((run) => run.length === 1)
          .map(([[x, y]]) => dotPath(x, y))
          .join(""),
      ),
    ],
    points,
  };
}

export interface DonutPart extends ColouredSeries {
  label: string;
  value: number;
}

/** A donut `size` across, its ring `thickness` wide: each part as an arc to stroke. */
export function donutPlot(
  parts: readonly DonutPart[],
  { size, thickness }: { size: number; thickness: number },
) {
  const inks = seriesInks(parts);
  const radius = (size - thickness) / 2;
  const segments = ringSegments(parts, 2 * Math.PI * radius);
  return {
    radius,
    segments: segments.map((segment) => ({
      ...segment,
      ink: inks[parts.findIndex(({ id }) => id === segment.id)],
      path: arcPath(size / 2, radius, segment),
    })),
  };
}

/** The part a point of the donut is on, or undefined off the ring. `reach` widens the ring for a finger. */
export function partAt(
  x: number,
  y: number,
  segments: readonly { id: string; from: number; to: number }[],
  {
    size,
    thickness,
    reach,
  }: { size: number; thickness: number; reach: number },
): string | undefined {
  const across = x - size / 2;
  const down = y - size / 2;
  const away = Math.hypot(across, down);
  if (away < size / 2 - thickness - reach || away > size / 2 + reach)
    return undefined;
  const turn = (Math.atan2(across, -down) / (2 * Math.PI) + 1) % 1;
  // A gap belongs to the segment before it, and the last one's to the last.
  return (
    [...segments].reverse().find(({ from }) => turn >= from)?.id ??
    segments[segments.length - 1]?.id
  );
}
