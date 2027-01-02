import { describe, expect, it } from "vitest";
import { ARROW_POINTS, arrowSurfacePoints } from "./arrow";

const corners = (points: string, width: number, height: number) =>
  points.split(" ").map((point) => {
    const [x, y] = point.split(",").map(Number);
    return [(x / 30) * width, (y / 10) * height];
  });

/** How far `point` is from the line through `a` and `b`. */
const offLine = (point: number[], a: number[], b: number[]) =>
  Math.abs(
    (b[0] - a[0]) * (a[1] - point[1]) - (a[0] - point[0]) * (b[1] - a[1]),
  ) / Math.hypot(b[0] - a[0], b[1] - a[1]);

describe("a bubble's pointer (GAP-665)", () => {
  // Tooltip's and Popover's, TourStep's, and a size of an app's own.
  it.each([
    [8, 4],
    [24, 12],
    [20, 6],
  ])(
    "leaves 1 of edge down both free sides of a %d by %d one, and none at the bubble",
    (width, height) => {
      const edge = corners(ARROW_POINTS, width, height);
      const surface = corners(arrowSurfacePoints(width, height), width, height);
      // Both on the bubble's side, the surface inside the edge.
      expect(surface[0][1]).toBe(0);
      expect(surface[1][1]).toBe(0);
      for (const [end, tip] of [
        [0, 2],
        [1, 2],
      ]) {
        expect(offLine(surface[end], edge[end], edge[tip])).toBeCloseTo(1, 2);
        expect(offLine(surface[tip], edge[end], edge[tip])).toBeCloseTo(1, 2);
      }
    },
  );

  it("is all edge where it is too small to hold one", () => {
    for (const [width, height] of [
      [2, 1],
      [0, 0],
    ])
      expect(arrowSurfacePoints(width, height)).toBe("15,0 15,0 15,0");
  });

  it("is all surface, as it was, where its size is no number of pixels", () => {
    for (const [width, height] of [
      [Number("1.5rem"), Number("0.75rem")],
      [8, Number.NaN],
    ])
      expect(arrowSurfacePoints(width, height)).toBe(ARROW_POINTS);
  });
});
