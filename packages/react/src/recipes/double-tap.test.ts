import { describe, expect, it } from "vitest";
import {
  createDoubleTapGate,
  DOUBLE_CLICK_LIMIT_MS,
  DOUBLE_TAP_MS,
} from "./double-tap";

/**
 * The double-tap timing rule, framework-free, as React's `useDoubleTapGate`
 * and Vue's parts hold it (decisions 71 and 72). LocationPin's and
 * POIResultCard's tests drive it through the parts.
 */
describe("createDoubleTapGate", () => {
  const tap = (detail: number, timeStamp: number) => ({ detail, timeStamp });

  it("opens on a second tap within the double-tap time, timed when detail stays 1", () => {
    const gate = createDoubleTapGate();
    expect(gate(tap(1, 0))).toBe("press");
    expect(gate(tap(1, DOUBLE_TAP_MS - 1))).toBe("open");
  });

  it("is two presses when the second tap comes late", () => {
    const gate = createDoubleTapGate();
    expect(gate(tap(1, 0))).toBe("press");
    expect(gate(tap(1, DOUBLE_TAP_MS))).toBe("press");
  });

  it("opens on a counted double click after its own first press, within the limit", () => {
    const slow = createDoubleTapGate();
    expect(slow(tap(1, 0))).toBe("press");
    expect(slow(tap(2, DOUBLE_CLICK_LIMIT_MS - 1))).toBe("open");
    // A counted double click whose first press was long ago, or not this
    // target's, is an ordinary press.
    const stale = createDoubleTapGate();
    expect(stale(tap(1, 0))).toBe("press");
    expect(stale(tap(2, DOUBLE_CLICK_LIMIT_MS))).toBe("press");
    expect(createDoubleTapGate()(tap(2, 5))).toBe("press");
  });

  it("ignores a quick tap after an open, a triple click, and calls a keyboard press a press", () => {
    const gate = createDoubleTapGate();
    gate(tap(1, 0));
    expect(gate(tap(1, 100))).toBe("open");
    expect(gate(tap(1, 200))).toBe("ignore");
    expect(gate(tap(3, 250))).toBe("ignore");
    expect(gate(tap(0, 260))).toBe("press");
  });

  it("keeps one target's state to its own gate", () => {
    const a = createDoubleTapGate();
    const b = createDoubleTapGate();
    a(tap(1, 0));
    expect(b(tap(1, 100))).toBe("press");
    expect(a(tap(1, 150))).toBe("open");
  });
});
