import { describe, expect, it } from "vitest";
import {
  arcPath,
  areaPath,
  bands,
  drawnParts,
  barPath,
  foldSmall,
  linePath,
  nearestStep,
  placedNames,
  placeOnAxis,
  pointPlaces,
  ringSegments,
  runs,
  seriesInks,
  stack,
  stackEnds,
  stepForKey,
  valueAxis,
} from "../src/core";

describe("the value axis", () => {
  it.each([
    [[820, 1260, 410], { min: 0, max: 1500, ticks: [0, 500, 1000, 1500] }],
    [[78, 28], { min: 0, max: 80, ticks: [0, 20, 40, 60, 80] }],
    [[0.3, 0.12], { min: 0, max: 0.3, ticks: [0, 0.1, 0.2, 0.3] }],
    [[3], { min: 0, max: 3, ticks: [0, 1, 2, 3] }],
    [[1000], { min: 0, max: 1000, ticks: [0, 500, 1000] }],
    [[1_250_000], { min: 0, max: 1_500_000, ticks: [0, 5e5, 1e6, 1.5e6] }],
  ])("runs from zero in round steps for %j", (values, axis) => {
    expect(valueAxis(values)).toEqual(axis);
  });

  it("keeps zero on it when values go both ways", () => {
    const axis = valueAxis([-30, 70]);
    expect(axis).toEqual({ min: -50, max: 100, ticks: [-50, 0, 50, 100] });
    expect(Object.is(axis.ticks[1], 0)).toBe(true);
  });

  it("ends at zero when every value is under it", () => {
    expect(valueAxis([-4, -9])).toEqual({
      min: -10,
      max: 0,
      ticks: [-10, -5, 0],
    });
  });

  it("runs from 0 to 1 with nothing to show", () => {
    const nothing = { min: 0, max: 1, ticks: [0, 1] };
    expect(valueAxis([])).toEqual(nothing);
    expect(valueAxis([0, 0])).toEqual(nothing);
    expect(valueAxis([null, undefined, NaN, Infinity])).toEqual(nothing);
  });

  it("keeps an app's own ends and names the round numbers between", () => {
    expect(valueAxis([], { domain: [55, 98] })).toEqual({
      min: 55,
      max: 98,
      ticks: [60, 80],
    });
    expect(valueAxis([4], { domain: [7, 7] }).min).toBe(0);
  });

  it("holds every value and never has more than five parts, whatever they are", () => {
    for (let at = 1; at < 4000; at += 1) {
      const values = [
        Math.sin(at) * 10 ** ((at % 9) - 3),
        Math.cos(at * 7) * 10 ** ((at % 7) - 2),
      ];
      const { min, max, ticks } = valueAxis(values);
      expect(min).toBeLessThanOrEqual(Math.min(0, ...values));
      expect(max).toBeGreaterThanOrEqual(Math.max(0, ...values));
      expect(ticks).toContain(0);
      expect(ticks.length).toBeGreaterThanOrEqual(2);
      expect(ticks.length).toBeLessThanOrEqual(6);
    }
  });

  it("places a value, and holds one past its ends", () => {
    const axis = { min: 0, max: 200 };
    expect(placeOnAxis(50, axis, 100, 0)).toBe(75);
    expect(placeOnAxis(500, axis, 100, 0)).toBe(0);
    expect(placeOnAxis(-5, axis, 100, 0)).toBe(100);
  });
});

describe("the steps of a chart", () => {
  it("stands bars in the middle of their step, 24 thick at most", () => {
    const few = bands(4, 400);
    expect(few).toMatchObject({ thickness: 24, slot: 100, offsets: [-12] });
    expect(few.centres).toEqual([50, 150, 250, 350]);
  });

  it("thins bars before they touch the next step", () => {
    const many = bands(30, 300);
    expect(many.thickness).toBe(8);
    const beside = bands(10, 300, 3);
    expect(beside.offsets[1] - beside.offsets[0]).toBeCloseTo(
      beside.thickness + 2,
    );
    expect(beside.offsets[0]).toBeCloseTo(
      -(beside.offsets[2] + beside.thickness),
    );
    expect(3 * beside.thickness + 4).toBeLessThanOrEqual(24.001);
  });

  it("runs a line from edge to edge, and one point stands in the middle", () => {
    expect(pointPlaces(3, 200)).toEqual([0, 100, 200]);
    expect(pointPlaces(1, 200)).toEqual([100]);
    expect(pointPlaces(0, 200)).toEqual([]);
  });

  it("finds the step nearest a pointer", () => {
    expect(nearestStep(149, [0, 100, 200])).toBe(1);
    expect(nearestStep(-40, [0, 100, 200])).toBe(0);
    expect(nearestStep(9, [])).toBe(-1);
  });

  it("leaves names out before they run into each other", () => {
    const steps = (width: number, before?: number) =>
      placedNames(Array(5).fill(width), [15, 45, 75, 105, 135], 150, {
        before,
      }).map(({ step, centre }) => [step, centre]);
    expect(steps(20)).toEqual([
      [0, 15],
      [1, 45],
      [2, 75],
      [3, 105],
      [4, 135],
    ]);
    // Moved in at both ends, or out over the axis's numbers at the start.
    expect(steps(40)).toEqual([
      [0, 20],
      [2, 75],
      [4, 130],
    ]);
    expect(steps(40, 8)).toEqual([
      [0, 15],
      [2, 75],
      [4, 130],
    ]);
    expect(placedNames([], [], 100)).toEqual([]);
    expect(placedNames([400], [50], 100)).toEqual([{ step: 0, centre: 50 }]);
  });

  it("follows the arrows the way the page reads", () => {
    const across = { along: "across" } as const;
    expect(stepForKey("ArrowRight", 2, 5, across)).toBe(3);
    expect(stepForKey("ArrowRight", 2, 5, { ...across, rtl: true })).toBe(1);
    expect(stepForKey("ArrowRight", 4, 5, across)).toBe(4);
    expect(stepForKey("ArrowLeft", 0, 5, across)).toBe(0);
    expect(stepForKey("ArrowRight", -1, 5, across)).toBe(0);
    expect(stepForKey("ArrowLeft", -1, 5, across)).toBe(4);
    expect(stepForKey("End", 1, 5, across)).toBe(4);
    expect(stepForKey("Home", 3, 5, across)).toBe(0);
    expect(stepForKey("ArrowDown", 1, 5, { along: "down" })).toBe(2);
    expect(stepForKey("ArrowDown", 1, 5, across)).toBeUndefined();
    const both = { along: "both" } as const;
    expect(stepForKey("ArrowDown", 1, 5, both)).toBe(2);
    expect(stepForKey("ArrowRight", 1, 5, both)).toBe(2);
    expect(stepForKey("ArrowRight", 1, 5, { ...both, rtl: true })).toBe(0);
    expect(stepForKey("ArrowUp", 1, 5, { ...both, rtl: true })).toBe(0);
    expect(stepForKey("a", 1, 5, across)).toBeUndefined();
    expect(stepForKey("End", -1, 0, across)).toBeUndefined();
  });
});

describe("a bar in parts", () => {
  it("puts each part on the last, and marks the one at the end", () => {
    const parts = stack(["a", "b", "c"], { a: 3, b: 0, c: 4 });
    expect(parts).toEqual([
      { id: "a", from: 0, to: 3, end: false },
      { id: "c", from: 3, to: 7, end: true },
    ]);
    expect(stackEnds(parts)).toEqual([0, 7]);
  });

  it("sends values under zero the other way", () => {
    const parts = stack(["a", "b", "c", "d"], { a: 3, b: -2, c: 4, d: -1 });
    expect(parts.filter(({ end }) => end).map(({ id }) => id)).toEqual([
      "c",
      "d",
    ]);
    expect(stackEnds(parts)).toEqual([-3, 7]);
  });

  it("leaves the surface between two parts, and draws the least of them", () => {
    const up = (value: number) => 100 - value * 10;
    const parts = stack(["a", "b", "c", "d"], { a: 3, b: 0.05, c: 4, d: -2 });
    expect(
      drawnParts(parts, up).map(({ start, length }) => [start, length]),
    ).toEqual([
      [72, 28],
      [69, 1],
      [29.5, 40],
      [100, 20],
    ]);
  });

  it("passes over what is missing", () => {
    expect(stack(["a", "b", "c"], { a: null, b: NaN })).toEqual([]);
    expect(stackEnds([])).toEqual([0, 0]);
  });
});

describe("shapes", () => {
  const box = { x: 10, y: 20, width: 24, height: 80 };

  it("rounds a bar's far end only", () => {
    expect(barPath(box, "top")).toBe(
      "M10,100V24A4,4 0 0 1 14,20H30A4,4 0 0 1 34,24V100Z",
    );
    expect(barPath(box, "bottom")).toBe(
      "M34,20V96A4,4 0 0 1 30,100H14A4,4 0 0 1 10,96V20Z",
    );
    expect(barPath({ ...box, width: 80, height: 24 }, "right")).toBe(
      "M10,20H86A4,4 0 0 1 90,24V40A4,4 0 0 1 86,44H10Z",
    );
    expect(barPath({ ...box, width: 80, height: 24 }, "left")).toBe(
      "M90,44H14A4,4 0 0 1 10,40V24A4,4 0 0 1 14,20H90Z",
    );
    expect(barPath(box, "none")).toBe("M10,20H34V100H10Z");
  });

  it("rounds a short bar by what it has", () => {
    expect(barPath({ ...box, height: 1.5 }, "top")).toContain("A1.5,1.5");
    expect(barPath({ ...box, width: 3 }, "top")).toContain("A1.5,1.5");
    expect(barPath({ ...box, height: 0 }, "top")).not.toContain("A");
  });

  it("breaks a line where a value is missing", () => {
    const points = [
      [0, 1],
      [5, 2],
      null,
      [15, 3],
      null,
      [25, 4],
      [30, 5],
    ] as const;
    expect(linePath(points)).toBe("M0,1L5,2M25,4L30,5");
    expect(runs(points).map((run) => run.length)).toEqual([2, 1, 2]);
    expect(areaPath(points, 9)).toBe("M0,1L5,2L5,9L0,9ZM25,4L30,5L30,9L25,9Z");
    expect(linePath([])).toBe("");
  });

  it("draws an arc from 12 o'clock, clockwise, and a whole turn as two", () => {
    expect(arcPath(50, 40, { from: 0, to: 0.25 })).toBe(
      "M50,10A40,40 0 0 1 90,50",
    );
    expect(arcPath(50, 40, { from: 0, to: 0.75 })).toBe(
      "M50,10A40,40 0 1 1 10,50",
    );
    expect(arcPath(50, 40, { from: 0, to: 1 })).toBe(
      "M50,10A40,40 0 0 1 50,90A40,40 0 0 1 50,10",
    );
  });
});

describe("the donut", () => {
  const ring = (values: number[]) =>
    ringSegments(
      values.map((value, at) => ({ id: `s${at}`, value })),
      400,
    );

  it("gives each segment its share, less its gap", () => {
    const [first, second] = ring([3, 1]);
    expect(first.share).toBe(0.75);
    expect(first.from).toBeCloseTo(1 / 400);
    expect(first.to).toBeCloseTo(0.75 - 1 / 400);
    expect(second.from - first.to).toBeCloseTo(2 / 400);
    expect(second.to).toBeCloseTo(1 - 1 / 400);
  });

  it("draws a sliver long enough to see, and says its true share", () => {
    const segments = ring([1000, 1, 1]);
    expect((segments[1].to - segments[1].from) * 400).toBeCloseTo(2);
    expect(segments[1].share).toBeCloseTo(1 / 1002);
    expect(segments[2].to).toBeCloseTo(1 - 1 / 400);
  });

  it("never runs backwards, however many there are", () => {
    for (const count of [2, 7, 99, 100, 101, 400]) {
      const segments = ring(Array.from({ length: count }, (_, at) => at + 1));
      let last = 0;
      for (const { from, to } of segments) {
        expect(from).toBeGreaterThanOrEqual(last - 1e-9);
        expect(to).toBeGreaterThanOrEqual(from);
        last = to;
      }
      expect(last).toBeLessThanOrEqual(1);
    }
  });

  it("closes the ring for one alone, and passes over nothing", () => {
    expect(ring([0, 5, -2, NaN])).toEqual([
      { id: "s1", share: 1, from: 0, to: 1 },
    ]);
    expect(ring([0, 0])).toEqual([]);
  });
});

describe("colours", () => {
  const ids = (count: number) =>
    Array.from({ length: count }, (_, at) => ({ id: `s${at}` }));
  const names = (inks: ReturnType<typeof seriesInks>) =>
    inks.map((ink) =>
      ink.kind === "order"
        ? ink.colour
        : ink.kind === "tone"
          ? ink.tone
          : "rest",
    );

  it("gives one series the theme's, and several the order's", () => {
    expect(names(seriesInks(ids(1)))).toEqual(["themed"]);
    expect(names(seriesInks(ids(3)))).toEqual(["blue", "orange", "teal"]);
    expect(names(seriesInks(ids(8))).slice(5)).toEqual(["red", "rest", "rest"]);
  });

  it("keeps a series's colour when another is left out", () => {
    const all = [
      { id: "a", place: 1 },
      { id: "b", place: 2 },
      { id: "c", place: 3 },
    ] as const;
    expect(names(seriesInks([all[0], all[2]]))).toEqual(["blue", "teal"]);
    expect(names(seriesInks([all[2]]))).toEqual(["teal"]);
    expect(names(seriesInks([{ id: "x" }, all[0], { id: "y" }]))).toEqual([
      "orange",
      "blue",
      "teal",
    ]);
  });

  it("lets a state take its tone without using up a place", () => {
    expect(
      names(
        seriesInks([{ id: "a" }, { id: "b", tone: "danger" }, { id: "c" }]),
      ),
    ).toEqual(["blue", "danger", "orange"]);
  });

  it("folds the smallest into one, and keeps the rest in their order", () => {
    const parts = [5, 1, 9, 2, 7].map((value, at) => ({ id: `p${at}`, value }));
    const folded = foldSmall(parts, { id: "other" }, 4);
    expect(folded).toEqual([
      { id: "p0", value: 5 },
      { id: "p2", value: 9 },
      { id: "p4", value: 7 },
      { id: "other", value: 3 },
    ]);
    expect(foldSmall(parts, { id: "other" })).toEqual(parts);
  });
});
