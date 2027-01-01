import { describe, expect, it } from "vitest";
import { nextEnabledIndex } from "./option";

describe("nextEnabledIndex", () => {
  const rows = [{}, {}, {}, {}];

  it("goes to the first row down, and the last one up, from no row (GAP-662)", () => {
    expect(nextEnabledIndex(rows, -1, 1)).toBe(0);
    expect(nextEnabledIndex(rows, -1, -1)).toBe(3);
  });

  it("goes on from a row, round the ends, past what can't be chosen", () => {
    expect(nextEnabledIndex(rows, 1, 1)).toBe(2);
    expect(nextEnabledIndex(rows, 3, 1)).toBe(0);
    expect(nextEnabledIndex(rows, 0, -1)).toBe(3);
    expect(nextEnabledIndex([{}, {}, { disabled: true }], -1, -1)).toBe(1);
    expect(nextEnabledIndex([{ disabled: true }], -1, -1)).toBe(-1);
    expect(nextEnabledIndex([], -1, -1)).toBe(-1);
  });
});
