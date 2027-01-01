import { format } from "prettier";
import { expect, it } from "vitest";
import {
  arcPath,
  bands,
  barPath,
  barPlot,
  chartSummary,
  donutPlot,
  drawnParts,
  linePlot,
  lineRuns,
  nearestStep,
  numberFormat,
  partAt,
  placedNames,
  placeOnAxis,
  placesSummary,
  pointPlaces,
  ringSegments,
  seriesInks,
  shareFormat,
  stack,
  standingNumber,
  stepForKey,
  stepRange,
  stepWords,
  TONE_GLYPHS,
  valueAxis,
  type ChartPoint,
  type ChartSeries,
  type ColouredSeries,
} from "../src/core";
import { flows, heatmap, placesByValue, spacesByValue } from "../src/map";
import * as sample from "../fixtures/samples";

/**
 * What the core answers, written down for SwiftUI and Compose, whose own
 * tests read the same file: an axis, a ring and a map's layers are the same on
 * all three. `vitest run -u` writes it again; read the change before you
 * commit it.
 */
const axes: {
  values: (number | null)[];
  parts?: number;
  domain?: [number, number];
}[] = [
  { values: [820, 1260, 410] },
  { values: [78, 28, null] },
  { values: [0.3, 0.12] },
  { values: [3] },
  { values: [1000] },
  { values: [-30, 70] },
  { values: [-4, -9] },
  { values: [] },
  { values: [0, 0] },
  { values: [1250000] },
  { values: [420], parts: 5 },
  { values: [], domain: [55, 98] },
];
const rings: number[][] = [
  [11, 4, 2, 3],
  [3, 1],
  [1000, 1, 1],
  [5],
  [0, 5, -2],
  [],
];
const series: ColouredSeries[][] = [
  [{ id: "a" }],
  [{ id: "a", tone: "success" }],
  [{ id: "a" }, { id: "b" }, { id: "c" }],
  [
    { id: "a", place: 1 },
    { id: "c", place: 3 },
  ],
  [{ id: "x" }, { id: "a", place: 1 }, { id: "y" }],
  [{ id: "a" }, { id: "b", tone: "danger" }, { id: "c" }],
  ["a", "b", "c", "d", "e", "f", "g"].map((id) => ({ id })),
];
const stacks: Record<string, number | null>[] = [
  { a: 120, b: 60, c: 40 },
  { a: 3, b: -2, c: 4 },
  { a: 0, b: null, c: 0.05 },
];
const colours = {
  ramp: ["#cad9fc", "#7ea2f6", "#5887f3", "#1051e8", "#0b369c"],
  mark: "#2563eb",
  surface: "#ffffff",
  empty: "#e3e4e8",
};
const at = (east: number, north: number): [number, number] => [
  Math.round((-0.1276 + east / 1e4) * 1e7) / 1e7,
  Math.round((51.5072 + north / 1e4) * 1e7) / 1e7,
];
const places = [
  { id: "gate", label: "Gate A", lngLat: at(0, 0), value: 460 },
  { id: "cafe", label: "Café", lngLat: at(4, 0), value: 180 },
  { id: "desk", label: "Desk", lngLat: at(4, 3), value: 0 },
  { id: "store", label: "Store", lngLat: at(0, 3), value: null },
];

/** A chart's data as JSON has it: a value that is missing is `null`. */
const plots: {
  chart: "bar" | "line";
  data: ChartPoint[];
  series: ChartSeries[];
  width: number;
  height: number;
  direction?: "up" | "along";
  layout?: "parts" | "beside";
  area?: boolean;
  domain?: [number, number];
}[] = [
  {
    chart: "bar",
    data: sample.week,
    series: sample.visits,
    width: 520,
    height: 160,
  },
  {
    chart: "bar",
    data: sample.floors,
    series: sample.people,
    width: 300,
    height: 160,
  },
  {
    chart: "bar",
    data: sample.floors,
    series: sample.people,
    width: 260,
    height: 136,
    direction: "along",
  },
  {
    chart: "bar",
    data: sample.months.slice(6),
    series: sample.years,
    width: 300,
    height: 160,
    layout: "beside",
  },
  {
    chart: "bar",
    data: sample.months.slice(6),
    series: sample.years,
    width: 300,
    height: 120,
    direction: "along",
    layout: "beside",
  },
  {
    chart: "bar",
    data: sample.change,
    series: sample.visits,
    width: 300,
    height: 160,
  },
  {
    chart: "bar",
    data: sample.change,
    series: sample.visits,
    width: 240,
    height: 170,
    direction: "along",
  },
  {
    chart: "bar",
    data: sample.nothing,
    series: sample.visits,
    width: 300,
    height: 160,
  },
  {
    chart: "line",
    data: sample.months,
    series: sample.years,
    width: 520,
    height: 160,
  },
  {
    chart: "line",
    data: sample.months,
    series: sample.years.slice(0, 1),
    width: 300,
    height: 160,
    area: true,
    domain: [20, 80],
  },
  {
    chart: "line",
    data: sample.broken,
    series: sample.visits,
    width: 300,
    height: 160,
    area: true,
  },
];
const DONUT = { size: 144, thickness: 20 };
const english = numberFormat("en-US");
const KEYS = [
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "Enter",
];

it("is what the phones' tests read", async () => {
  const written = {
    axes: axes.map(({ values, ...options }) => ({
      values,
      ...options,
      axis: valueAxis(values, options),
    })),
    bands: [
      [4, 400, 1],
      [30, 300, 1],
      [10, 300, 3],
    ].map(([steps, length, beside]) => ({
      steps,
      length,
      beside,
      bands: bands(steps, length, beside),
    })),
    points: [1, 2, 5].map((steps) => ({
      steps,
      length: 200,
      places: pointPlaces(steps, 200),
    })),
    bars: (["top", "bottom", "left", "right", "none"] as const).map((end) => ({
      end,
      path: barPath({ x: 10, y: 20, width: 24, height: 80 }, end),
    })),
    stacks: stacks.map((values) => {
      const parts = stack(["a", "b", "c"], values);
      const axis = valueAxis(parts.map(({ to }) => to));
      return {
        values,
        axis,
        parts: drawnParts(parts, (value) => placeOnAxis(value, axis, 200, 0)),
      };
    }),
    rings: rings.map((values) => {
      const segments = ringSegments(
        values.map((value, id) => ({ id: String(id), value })),
        400,
      );
      return {
        values,
        around: 400,
        segments,
        arcs: segments.map((segment) => arcPath(76, 62, segment)),
      };
    }),
    colours: series.map((of) => ({ series: of, inks: seriesInks(of) })),
    glyphs: TONE_GLYPHS,
    plots: plots.map(({ chart, ...of }) => ({
      chart,
      ...of,
      words: {
        summary: chartSummary(of.data, of.series, english),
        steps: of.data.map((point) =>
          stepWords(
            point,
            of.series,
            english,
            chart === "bar" && of.layout !== "beside" && of.series.length > 1
              ? "Total"
              : undefined,
          ),
        ),
      },
      plot: chart === "bar" ? barPlot(of) : linePlot(of),
    })),
    donuts: [sample.levels, sample.devices, sample.causes].map((parts) => {
      const donut = donutPlot(parts, DONUT);
      return {
        ...DONUT,
        parts,
        ...donut,
        // A walk out from the middle on each side of it, with no reach and with 8.
        at: [0, 8].flatMap((reach) =>
          [-80, -62, -40, 0, 40, 62, 80].flatMap((away) =>
            [
              [72 + away, 70],
              [74, 72 + away],
            ].map(([x, y]) => ({
              x,
              y,
              reach,
              part: partAt(x, y, donut.segments, { ...DONUT, reach }) ?? null,
            })),
          ),
        ),
      };
    }),
    // A standing bar's number, and the room there is for it.
    numbers: [
      { centre: 100, end: 40, under: false, width: 30, before: 0 },
      { centre: 100, end: 40, under: true, width: 30, before: 0 },
      { centre: 290, end: 40, under: false, width: 60, before: 30 },
      { centre: 10, end: 40, under: false, width: 60, before: 0 },
      { centre: 10, end: 40, under: false, width: 60, before: 30 },
      { centre: 150, end: 40, under: false, width: 400, before: 0 },
    ].map(({ width, before, ...total }) => ({
      ...total,
      width,
      before,
      height: 16,
      length: 300,
      placed: standingNumber(total, { width, height: 16 }, 300, { before }),
    })),
    // A gridline at each height, and the bar's number it may meet.
    lines: [
      { at: 50, number: { centre: 100, top: 44, width: 30, height: 16 } },
      { at: 44, number: { centre: 100, top: 44, width: 30, height: 16 } },
      { at: 60, number: { centre: 100, top: 44, width: 30, height: 16 } },
      { at: 50, number: { centre: 12, top: 44, width: 30, height: 16 } },
      { at: 50, number: { centre: 290, top: 44, width: 30, height: 16 } },
      { at: 50, number: { centre: 150, top: 44, width: 300, height: 16 } },
    ].map(({ at, number }) => ({
      at,
      ...number,
      length: 300,
      runs: lineRuns(at, 300, number).map(([start, end]) => ({ start, end })),
    })),
    names: [
      { widths: [24, 24, 24, 24], length: 300, before: 0 },
      { widths: [60, 60, 60, 60, 60, 60], length: 300, before: 0 },
      { widths: [60, 60, 60, 60, 60, 60], length: 300, before: 30 },
      { widths: [400, 20], length: 300, before: 0 },
      { widths: [], length: 300, before: 0 },
    ].map(({ widths, length, before }) => {
      const centres = pointPlaces(widths.length, length);
      return {
        widths,
        length,
        before,
        centres,
        placed: placedNames(widths, centres, length, { before }),
      };
    }),
    nearest: [-10, 24, 26, 90, 400].map((at) => ({
      at,
      places: [0, 50, 100],
      step: nearestStep(at, [0, 50, 100]),
    })),
    keys: (["across", "down", "both"] as const).flatMap((along) =>
      [false, true].flatMap((rtl) =>
        KEYS.flatMap((key) =>
          [-1, 0, 2].map((at) => ({
            along,
            rtl,
            key,
            at,
            steps: 3,
            step: stepForKey(key, at, 3, { along, rtl }) ?? null,
          })),
        ),
      ),
    ),
    shares: [0, 0.001, 0.2, 0.155, 0.999, 1].map((share) => ({
      share,
      words: shareFormat("en-US")(share),
    })),
    ranges: [
      { from: null, to: 50, whole: true },
      { from: null, to: 1, whole: true },
      { from: null, to: 0.5, whole: false },
      { from: 50, to: 100, whole: true },
      { from: 1, to: 2, whole: true },
      { from: 0.5, to: 1, whole: false },
      { from: 400, to: null, whole: true },
      { from: null, to: null, whole: true },
    ].map((range) => ({
      ...range,
      words: stepRange(range, english, range.whole),
    })),
    placesSummary: placesSummary(places, english),
    maps: {
      colours,
      places,
      spacesByValue: spacesByValue({
        id: "visits",
        source: "map",
        sourceLayer: "units",
        idProperty: "fid",
        spaces: places,
        colours,
      }),
      heatmap: heatmap({
        id: "heat",
        points: places.map(({ lngLat, value }) => ({
          lngLat,
          value: value ?? 0,
        })),
        rows: places,
        colours,
      }),
      placesByValue: placesByValue({ id: "places", places, colours }),
      flows: flows({
        id: "flows",
        flows: [
          { id: "in", label: "In", value: 30, path: [at(0, 0), at(4, 3)] },
          { id: "out", label: "Out", value: 60, path: [at(4, 3), at(0, 0)] },
          {
            id: "walk",
            label: "Walk",
            value: 1,
            path: [at(0, 0), at(4, 0), at(4, 3)],
          },
        ],
        colours,
      }),
    },
  };
  // As the pre-commit hook leaves it, or the two would undo each other.
  await expect(
    await format(JSON.stringify(written, null, 2), { parser: "json" }),
  ).toMatchFileSnapshot("../fixtures/charts.json");
});
