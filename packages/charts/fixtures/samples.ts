import type { ChartPoint, ChartSeries, DonutPart } from "../src";

/** The numbers every drawing of the charts is made with: the browser tests' and the stories', React's and Vue's. */
export const levels: DonutPart[] = [
  { id: "published", label: "Published", value: 11, tone: "success" },
  { id: "review", label: "In review", value: 4, tone: "alert" },
  { id: "failed", label: "Failed", value: 2, tone: "danger" },
  { id: "none", label: "Not started", value: 3, tone: "neutral" },
];
export const devices: DonutPart[] = [
  { id: "beacon", label: "Beacons", value: 1240 },
  { id: "gateway", label: "Gateways", value: 310 },
  { id: "tag", label: "Asset tags", value: 185 },
];
const steps = (names: string, values: Record<string, (number | null)[]>) =>
  names.split(",").map(
    (label, at): ChartPoint => ({
      id: label,
      label,
      values: Object.fromEntries(
        Object.entries(values).map(([id, all]) => [id, all[at]]),
      ),
    }),
  );
export const visits: ChartSeries[] = [{ id: "visits", label: "Visits" }];
export const week = steps("Mon,Tue,Wed,Thu,Fri,Sat,Sun", {
  visits: [820, 940, 1010, 980, 1260, 640, 410],
});
/** Its highest bar ends just under a gridline, which its number stands on. */
export const close = steps("Mon,Tue,Wed,Thu,Fri", {
  visits: [820, 940, 1010, 980, 1400],
});
export const people: ChartSeries[] = [
  { id: "visitors", label: "Visitors" },
  { id: "staff", label: "Staff" },
  { id: "contractors", label: "Contractors" },
];
export const floors = steps("Level 3,Level 2,Level 1,Ground", {
  visitors: [120, 210, 260, 340],
  staff: [60, 90, 140, 180],
  contractors: [40, 55, 70, 95],
});
export const years: ChartSeries[] = [
  { id: "this", label: "This year" },
  { id: "last", label: "Last year" },
];
export const months = steps(
  "January,February,March,April,May,June,July,August,September,October,November,December",
  {
    this: [32, 38, 41, 37, 48, 55, 52, 61, 66, 63, 72, 78],
    last: [28, 27, 31, 34, 33, 36, 41, 39, 44, 43, 46, 45],
  },
);
export const change = steps("Mon,Tue,Wed,Thu,Fri", {
  visits: [12, -8, 4, -19, 7],
});
export const broken = steps("08,09,10,11,12,13,14,15", {
  visits: [40, 52, null, null, 61, null, 58, 49],
});
export const states: ChartSeries[] = [
  { id: "ok", label: "On time", tone: "success" },
  { id: "late", label: "Late", tone: "alert" },
  { id: "missed", label: "Missed", tone: "danger" },
];
export const jobs = steps("Gate A,Gate B,Gate C,International arrivals", {
  ok: [42, 30, 51, 18],
  late: [6, 11, 3, 9],
  missed: [2, 0, 1, 4],
});
export const nothing = steps("Mon,Tue,Wed", { visits: [null, null, null] });
export const thousands = (value: number) => (value ? `${value}K` : "0");
const near = (east: number, north: number): [number, number] => [
  -0.1276 + east / 1e4,
  51.5072 + north / 1e4,
];
export const spaces = [
  { id: "atrium", label: "Atrium", lngLat: near(0, 2), value: 31 },
  { id: "cafe", label: "Café", lngLat: near(4, 2), value: 180 },
  { id: "gate", label: "Gate A", lngLat: near(8, 2), value: 460 },
  { id: "store", label: "Store", lngLat: near(12, 2), value: 95 },
  { id: "clinic", label: "Clinic", lngLat: near(0, 0), value: 240 },
  { id: "desk", label: "Desk", lngLat: near(6, 0), value: null },
];
export const walks = [
  {
    id: "in",
    label: "Gate A to Café",
    value: 320,
    path: [near(8, 2), near(4, 2)],
  },
  {
    id: "out",
    label: "Café to Gate A",
    value: 80,
    path: [near(4, 2), near(8, 2)],
  },
];
/** More kinds than colours can tell apart. */
export const causes: DonutPart[] = [
  { id: "battery", label: "Flat battery", value: 48 },
  { id: "moved", label: "Moved", value: 31 },
  { id: "network", label: "Off the network", value: 22 },
  { id: "firmware", label: "Old firmware", value: 17 },
  { id: "damaged", label: "Damaged", value: 9 },
  { id: "signal", label: "Weak signal", value: 6 },
  { id: "missing", label: "Missing", value: 4 },
  { id: "unknown", label: "Not known", value: 2 },
];
