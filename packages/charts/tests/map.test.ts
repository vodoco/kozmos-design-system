import { validateStyleMin } from "@maplibre/maplibre-gl-style-spec";
import { describe, expect, it } from "vitest";
import {
  curve,
  flows,
  heatmap,
  placesByValue,
  spacesByValue,
  type LngLat,
  type MapChart,
} from "../src/map";

const colours = {
  ramp: ["#cad9fc", "#7ea2f6", "#5887f3", "#1051e8", "#0b369c"],
  mark: "#2563eb",
  surface: "#ffffff",
  empty: "#e3e4e8",
};

/** MapLibre's own validator over the chart in a whole style. */
function faults(chart: MapChart): string[] {
  return validateStyleMin({
    version: 8,
    sources: {
      spaces: {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      },
      ...chart.sources,
    },
    layers: chart.layers,
  } as unknown as Parameters<typeof validateStyleMin>[0]).map(
    ({ message }) => message,
  );
}

const spaces = [
  { id: "atrium", label: "Atrium", value: 40 },
  { id: "cafe", label: "Café", value: 180 },
  { id: "gate", label: "Gate A", value: 460 },
  { id: "store", label: "Store", value: null },
];
const byValue = (more: Partial<Parameters<typeof spacesByValue>[0]> = {}) =>
  spacesByValue({
    id: "visits",
    source: "spaces",
    idProperty: "fid",
    spaces,
    colours,
    ...more,
  });

const here: LngLat = [-0.1276, 51.5072];
const there: LngLat = [-0.1266, 51.5072];

describe("spaces by value", () => {
  it("is a style MapLibre takes", () => {
    expect(faults(byValue())).toEqual([]);
    expect(faults(byValue({ spaces: [] }))).toEqual([]);
    expect(faults(byValue({ limits: [100] }))).toEqual([]);
  });

  it("fills each space by the step its value is in, and the rest grey", () => {
    expect(byValue().layers[0].paint["fill-color"]).toEqual([
      "match",
      ["get", "fid"],
      ["atrium"],
      "#cad9fc",
      ["cafe"],
      "#7ea2f6",
      ["gate"],
      "#0b369c",
      "#e3e4e8",
    ]);
  });

  it("says the same steps in its legend, with nothing between two", () => {
    const { legend } = byValue();
    if (legend.kind !== "steps") throw new Error(legend.kind);
    expect(legend.steps.map(({ from }) => from)).toEqual([
      null,
      100,
      200,
      300,
      400,
    ]);
    expect(legend.steps.map(({ to }) => to)).toEqual([
      100,
      200,
      300,
      400,
      null,
    ]);
  });

  it("puts a value on a limit in the step that starts there", () => {
    const on = byValue({
      limits: [100, 200],
      spaces: [{ id: "a", label: "A", value: 200 }],
    });
    expect(on.layers[0].paint["fill-color"]).toEqual([
      "match",
      ["get", "fid"],
      ["a"],
      "#0b369c",
      "#e3e4e8",
    ]);
  });

  it("keeps a space with no value in the table", () => {
    expect(byValue().rows[3]).toEqual({
      id: "store",
      label: "Store",
      value: null,
    });
  });

  it("names the layer of a tiled source", () => {
    expect(byValue({ sourceLayer: "units" }).layers[1]["source-layer"]).toBe(
      "units",
    );
    expect(byValue().layers[0]).not.toHaveProperty("source-layer");
  });
});

describe("a heatmap", () => {
  const heat = (points: { lngLat: LngLat; value?: number }[]) =>
    heatmap({ id: "heat", points, rows: [], colours });

  it("is a style MapLibre takes", () => {
    expect(
      faults(heat([{ lngLat: here }, { lngLat: there, value: 4 }])),
    ).toEqual([]);
    expect(faults(heat([]))).toEqual([]);
  });

  it("weighs each point against the most", () => {
    const { data } = heat([
      { lngLat: here },
      { lngLat: there, value: 4 },
      { lngLat: there, value: 0 },
    ]).sources.heat;
    expect(data.features.map(({ properties }) => properties.weight)).toEqual([
      0.25, 1,
    ]);
  });

  it("starts from the ramp's own colour, clear", () => {
    const colour = heat([{ lngLat: here }]).layers[0].paint["heatmap-color"];
    expect((colour as unknown[])[4]).toBe("rgba(202,217,252,0)");
    expect(() =>
      heatmap({
        id: "h",
        points: [],
        rows: [],
        colours: { ...colours, ramp: ["red"] },
      }),
    ).toThrow("#rrggbb");
  });
});

describe("places by value", () => {
  const places = placesByValue({
    id: "places",
    places: [
      { id: "a", label: "A", lngLat: here, value: 25 },
      { id: "b", label: "B", lngLat: there, value: 100 },
      { id: "c", label: "C", lngLat: there, value: 0 },
      { id: "d", label: "D", lngLat: there, value: null },
    ],
    colours,
  });

  it("is a style MapLibre takes", () => {
    expect(faults(places)).toEqual([]);
    expect(faults(placesByValue({ id: "p", places: [], colours }))).toEqual([]);
  });

  it("draws the value as the circle's area, the largest first", () => {
    const drawn = places.sources.places.data.features.map(({ properties }) => [
      properties.id,
      properties.radius,
    ]);
    expect(drawn).toEqual([
      ["b", 24],
      ["a", 12],
    ]);
  });

  it("keeps every place in the table, in the app's order", () => {
    expect(places.rows.map(({ id, value }) => [id, value])).toEqual([
      ["a", 25],
      ["b", 100],
      ["c", 0],
      ["d", null],
    ]);
  });
});

describe("flows and paths", () => {
  const made = flows({
    id: "flows",
    flows: [
      { id: "in", label: "In", value: 30, path: [here, there] },
      { id: "out", label: "Out", value: 60, path: [there, here] },
      {
        id: "walk",
        label: "Walk",
        value: 1,
        path: [here, [-0.127, 51.508], there],
      },
      { id: "none", label: "None", value: 0, path: [here, there] },
      { id: "one", label: "One", value: 9, path: [here] },
    ],
    colours,
  });
  const line = (id: string) => {
    const found = made.sources.flows.data.features.find(
      ({ properties }) => properties.id === id,
    );
    if (found?.geometry.type !== "LineString") throw new Error(id);
    return { ...found.properties, path: found.geometry.coordinates };
  };

  it("is a style MapLibre takes", () => {
    expect(faults(made)).toEqual([]);
    expect(faults(flows({ id: "f", flows: [], colours }))).toEqual([]);
  });

  it("is as thick as its value, never too thin to see", () => {
    expect(line("out")).toMatchObject({ width: 12 });
    expect(line("in")).toMatchObject({ width: 6 });
    expect(line("walk")).toMatchObject({ width: 2 });
    expect(made.sources.flows.data.features).toHaveLength(3);
    expect(made.rows).toHaveLength(5);
  });

  it("keeps a path as it was walked, and bends a flow between two places", () => {
    expect(line("walk").path).toHaveLength(3);
    const there_ = line("in").path;
    const back = line("out").path;
    expect(there_[0]).toEqual(here);
    expect(there_[24]).toEqual(there);
    // Going east bends south and going west bends north: they never share a line.
    expect(there_[12][1]).toBeLessThan(here[1]);
    expect(back[12][1]).toBeGreaterThan(here[1]);
  });

  it("bends as far north to south as east to west, on the ground", () => {
    const metres = ([lng, lat]: LngLat) => [
      (lng - here[0]) * 111_320 * Math.cos((here[1] * Math.PI) / 180),
      (lat - here[1]) * 111_320,
    ];
    const bend = (to: LngLat) => {
      const [[x, y], [endX, endY]] = [curve(here, to)[12], to].map((at) =>
        metres(at as LngLat),
      );
      return Math.abs(x * endY - y * endX) / Math.hypot(endX, endY) ** 2;
    };
    expect(bend([here[0], here[1] + 0.001])).toBeCloseTo(0.1, 2);
    expect(bend(there)).toBeCloseTo(0.1, 2);
  });
});
