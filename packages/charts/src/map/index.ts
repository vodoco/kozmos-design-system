import { valueAxis } from "../core/axis";

export { pageColours } from "./colours";

/**
 * Charts on a map, as MapLibre reads them: sources and layers in plain JSON,
 * which the web's map, iPhone's and Android's all take. Nothing here loads
 * MapLibre; the app adds the layers to the map it has.
 */
export type LngLat = readonly [longitude: number, latitude: number];

/** Hex colours, resolved: a map's layer can't read a token's name. */
export interface MapChartColours {
  /** One hue, from the least to the most. */
  ramp: readonly string[];
  /** A symbol's or a flow's colour. */
  mark: string;
  /** What is round a mark, so it stands off the map: the page's surface. */
  surface: string;
  /** A space with no value. */
  empty: string;
}

export interface MapChartLayer {
  id: string;
  type: "fill" | "line" | "circle" | "heatmap";
  source: string;
  "source-layer"?: string;
  filter?: unknown[];
  layout?: Record<string, unknown>;
  paint: Record<string, unknown>;
}

export interface MapChartSource {
  type: "geojson";
  data: {
    type: "FeatureCollection";
    features: {
      type: "Feature";
      properties: Record<string, string | number>;
      geometry:
        | { type: "Point"; coordinates: LngLat }
        | { type: "LineString"; coordinates: readonly LngLat[] };
    }[];
  };
}

/** One line of the table that says what the map shows. */
export interface MapChartRow {
  id: string;
  label: string;
  value: number | null;
}

export type MapChartLegend =
  | {
      kind: "steps";
      /** From `from`, up to but not with `to`; `null` where there is no end. */
      steps: { colour: string; from: number | null; to: number | null }[];
      /** What a space with no value is filled with, when there is one. */
      empty: string | null;
    }
  | { kind: "ramp"; colours: string[] }
  | {
      kind: "sizes";
      shape: "circle" | "line";
      colour: string;
      sizes: { value: number; size: number }[];
    };

export interface MapChart {
  sources: Record<string, MapChartSource>;
  layers: MapChartLayer[];
  legend: MapChartLegend;
  rows: MapChartRow[];
}

const known = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);

const round = (value: number, places = 2) =>
  Math.round(value * 10 ** places) / 10 ** places + 0;

const rowsOf = (
  items: readonly { id: string; label: string; value?: number | null }[],
): MapChartRow[] =>
  items.map(({ id, label, value }) => ({
    id,
    label,
    value: known(value) ? value : null,
  }));

export interface SpacesByValueOptions {
  id: string;
  /** The source the map already draws its spaces from. */
  source: string;
  sourceLayer?: string;
  /** The property of a space's feature that holds its id. */
  idProperty: string;
  spaces: readonly { id: string; label: string; value: number | null }[];
  /**
   * Where each step after the first starts, rising: one fewer than there are
   * colours at most. Round numbers from the values by default; give your own
   * when a few spaces are far over the rest.
   */
  limits?: readonly number[];
  colours: MapChartColours;
}

/**
 * Each space filled by its value, one hue from light to dark (a choropleth).
 * A space with no value, or one that is not in `spaces`, is `colours.empty`.
 */
export function spacesByValue({
  id,
  source,
  sourceLayer,
  idProperty,
  spaces,
  limits,
  colours,
}: SpacesByValueOptions): MapChart {
  const values = spaces.map(({ value }) => value).filter(known);
  const starts = [
    ...new Set(
      limits ??
        valueAxis(values, { parts: colours.ramp.length }).ticks.slice(1, -1),
    ),
  ]
    .sort((a, b) => a - b)
    .slice(0, colours.ramp.length - 1);
  // Fewer steps than colours still run from the ramp's one end to the other.
  const colour = (step: number) =>
    colours.ramp[
      starts.length === 0
        ? colours.ramp.length - 1
        : Math.round((step * (colours.ramp.length - 1)) / starts.length)
    ];
  const ids: string[][] = Array.from({ length: starts.length + 1 }, () => []);
  for (const space of spaces) {
    if (!known(space.value)) continue;
    const value = space.value;
    ids[starts.filter((start) => value >= start).length].push(space.id);
  }
  const filled = ids.flatMap((step, at) =>
    step.length ? [[...new Set(step)], colour(at)] : [],
  );
  const shared = {
    source,
    ...(sourceLayer === undefined ? {} : { "source-layer": sourceLayer }),
  };
  return {
    sources: {},
    layers: [
      {
        id: `${id}-fill`,
        type: "fill",
        ...shared,
        paint: {
          "fill-color": filled.length
            ? ["match", ["get", idProperty], ...filled, colours.empty]
            : colours.empty,
        },
      },
      {
        id: `${id}-edge`,
        type: "line",
        ...shared,
        paint: { "line-color": colours.surface, "line-width": 2 },
      },
    ],
    legend: {
      kind: "steps",
      steps: ids.map((_, at) => ({
        colour: colour(at),
        from: at === 0 ? null : starts[at - 1],
        to: at === starts.length ? null : starts[at],
      })),
      empty: spaces.some(({ value }) => !known(value)) ? colours.empty : null,
    },
    rows: rowsOf(spaces),
  };
}

/** `#rrggbb` with an alpha, which MapLibre reads on every platform. */
function faded(hex: string, alpha: number): string {
  const digits = /^#([0-9a-f]{6})$/i.exec(hex)?.[1];
  if (!digits) throw new Error(`A map's colour is #rrggbb, not ${hex}`);
  const [r, g, b] = [0, 2, 4].map((at) =>
    parseInt(digits.slice(at, at + 2), 16),
  );
  return `rgba(${r},${g},${b},${alpha})`;
}

const collection = (
  features: MapChartSource["data"]["features"],
): MapChartSource => ({
  type: "geojson",
  data: { type: "FeatureCollection", features },
});

export interface HeatmapOptions {
  id: string;
  points: readonly { lngLat: LngLat; value?: number }[];
  /** What the table says, since a heatmap's points have no names: visits by area, say. */
  rows: readonly { id: string; label: string; value: number | null }[];
  /** How far a point's warmth reaches at zoom 18, in pixels. */
  reach?: number;
  colours: MapChartColours;
}

/** Where things gather: warmth from many points. */
export function heatmap({
  id,
  points,
  rows,
  reach = 24,
  colours,
}: HeatmapOptions): MapChart {
  const warm = points
    .map(({ lngLat, value = 1 }) => ({ lngLat, value }))
    .filter(({ value }) => known(value) && value > 0);
  const most = Math.max(0, ...warm.map(({ value }) => value));
  const last = colours.ramp.length - 1;
  return {
    sources: {
      [id]: collection(
        warm.map(({ lngLat, value }) => ({
          type: "Feature",
          properties: { weight: round(value / most, 4) },
          geometry: { type: "Point", coordinates: lngLat },
        })),
      ),
    },
    layers: [
      {
        id: `${id}-heat`,
        type: "heatmap",
        source: id,
        paint: {
          "heatmap-weight": ["get", "weight"],
          "heatmap-color": [
            "interpolate",
            ["linear"],
            ["heatmap-density"],
            0,
            faded(colours.ramp[0], 0),
            ...colours.ramp.flatMap((colour, at) => [
              round(0.1 + (0.9 * at) / Math.max(1, last), 4),
              colour,
            ]),
          ],
          // Twice as far for each step in, so the warmth keeps to its place.
          "heatmap-radius": [
            "interpolate",
            ["exponential", 2],
            ["zoom"],
            14,
            round(Math.max(2, reach / 16)),
            22,
            reach * 16,
          ],
          "heatmap-opacity": 0.8,
        },
      },
    ],
    legend: { kind: "ramp", colours: [...colours.ramp] },
    rows: rowsOf(rows),
  };
}

export interface PlacesByValueOptions {
  id: string;
  places: readonly {
    id: string;
    label: string;
    lngLat: LngLat;
    value: number | null;
  }[];
  /** How wide the largest circle is. */
  largest?: number;
  colours: MapChartColours;
}

const SMALLEST = 8;

/**
 * A circle on each place, its area its value. The largest are drawn first, so
 * none hides a smaller one. A place with nothing, or less, has no circle and
 * stays in the table.
 */
export function placesByValue({
  id,
  places,
  largest = 48,
  colours,
}: PlacesByValueOptions): MapChart {
  const shown = places
    .filter(({ value }) => known(value) && value > 0)
    .map((place) => ({ ...place, value: place.value as number }))
    .sort((a, b) => b.value - a.value);
  const most = shown[0]?.value ?? 0;
  const size = (value: number) =>
    round(Math.max(SMALLEST, Math.sqrt(value / most) * largest));
  const ticks = most
    ? valueAxis([most], { parts: 4 }).ticks.filter((tick) => tick > 0)
    : [];
  const named = ticks.filter((tick) => tick <= most);
  return {
    sources: {
      [id]: collection(
        shown.map((place) => ({
          type: "Feature",
          properties: {
            id: place.id,
            value: place.value,
            radius: round(size(place.value) / 2),
          },
          geometry: { type: "Point", coordinates: place.lngLat },
        })),
      ),
    },
    layers: [
      {
        id: `${id}-circles`,
        type: "circle",
        source: id,
        layout: { "circle-sort-key": ["-", 0, ["get", "value"]] },
        paint: {
          "circle-radius": ["get", "radius"],
          "circle-color": colours.mark,
          "circle-opacity": 0.8,
          "circle-stroke-color": colours.surface,
          "circle-stroke-width": 2,
        },
      },
    ],
    legend: {
      kind: "sizes",
      shape: "circle",
      colour: colours.mark,
      // The least and the most that are named.
      sizes: [...new Set([named[0], named[named.length - 1]])]
        .filter(known)
        .map((value) => ({ value, size: size(value) })),
    },
    rows: rowsOf(places),
  };
}

export interface FlowsOptions {
  id: string;
  flows: readonly {
    id: string;
    label: string;
    value: number | null;
    /** The way it went: at least two places. With two, it is drawn as a curve. */
    path: readonly LngLat[];
  }[];
  /** How thick the largest flow is. */
  thickest?: number;
  colours: MapChartColours;
}

const THINNEST = 2;
const CURVE = 24;

/**
 * A curve from one place to another that bends to the right of its own way, so
 * a flow there and a flow back stand side by side.
 */
export function curve(from: LngLat, to: LngLat): LngLat[] {
  // A degree of longitude is shorter than one of latitude, away from the equator.
  const squash = Math.cos((((from[1] + to[1]) / 2) * Math.PI) / 180) || 1;
  const across = (to[0] - from[0]) * squash;
  const up = to[1] - from[1];
  const bend: LngLat = [
    (from[0] + to[0]) / 2 + (up * 0.2) / squash,
    (from[1] + to[1]) / 2 - across * 0.2,
  ];
  return Array.from({ length: CURVE + 1 }, (_, at): LngLat => {
    const t = at / CURVE;
    const on = (axis: 0 | 1) =>
      round(
        (1 - t) ** 2 * from[axis] +
          2 * t * (1 - t) * bend[axis] +
          t ** 2 * to[axis],
        7,
      );
    return [on(0), on(1)];
  });
}

/** How much goes from place to place, or along each path: the thicker, the more. */
export function flows({
  id,
  flows: given,
  thickest = 12,
  colours,
}: FlowsOptions): MapChart {
  const shown = given
    .filter(({ value, path }) => known(value) && value > 0 && path.length > 1)
    .map((flow) => ({ ...flow, value: flow.value as number }))
    .sort((a, b) => b.value - a.value);
  const most = shown[0]?.value ?? 0;
  const width = (value: number) =>
    round(Math.max(THINNEST, (value / most) * thickest));
  const named = most
    ? valueAxis([most]).ticks.filter((tick) => tick > 0 && tick <= most)
    : [];
  const lines = {
    source: id,
    layout: {
      "line-cap": "round",
      "line-join": "round",
      "line-sort-key": ["-", 0, ["get", "value"]],
    },
  };
  return {
    sources: {
      [id]: collection(
        shown.map((flow) => ({
          type: "Feature",
          properties: {
            id: flow.id,
            value: flow.value,
            width: width(flow.value),
          },
          geometry: {
            type: "LineString",
            coordinates:
              flow.path.length === 2
                ? curve(flow.path[0], flow.path[1])
                : flow.path,
          },
        })),
      ),
    },
    layers: [
      {
        id: `${id}-edge`,
        type: "line",
        ...lines,
        paint: {
          "line-color": colours.surface,
          "line-width": ["+", ["get", "width"], 4],
        },
      },
      {
        id: `${id}-lines`,
        type: "line",
        ...lines,
        paint: {
          "line-color": colours.mark,
          "line-width": ["get", "width"],
        },
      },
    ],
    legend: {
      kind: "sizes",
      shape: "line",
      colour: colours.mark,
      sizes: [...new Set([named[0], named[named.length - 1]])]
        .filter(known)
        .map((value) => ({ value, size: width(value) })),
    },
    rows: rowsOf(given),
  };
}
