import { format } from "prettier";
import { expect, it } from "vitest";
import {
  arcPath,
  bands,
  barPath,
  drawnParts,
  placeOnAxis,
  pointPlaces,
  ringSegments,
  seriesInks,
  stack,
  valueAxis,
  type ColouredSeries,
} from "../src/core";
import { flows, heatmap, placesByValue, spacesByValue } from "../src/map";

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
