import { describe, expect, it } from "vitest";
import { liveStatusTone, type LiveStatusState } from "../src/index";

/**
 * Decision 241 (the owner's ruling of 9 Dec 2026, GAP-348): a place's live
 * status is drawn in its emotion, Available green, Busy red, Status unknown
 * orange (the decision of 1 Dec), and grey when out of date. SwiftUI's and
 * Compose's `KozmosLiveStatusPresentation.tone` are tested against the same
 * nine cases.
 */
const states: readonly LiveStatusState[] = ["available", "busy", "unknown"];

describe("liveStatusTone", () => {
  it("draws a current status in its state's tone", () => {
    expect(
      Object.fromEntries(
        states.map((state) => [state, liveStatusTone({ state })]),
      ),
    ).toEqual({ available: "success", busy: "danger", unknown: "warning" });
  });

  it("draws an out-of-date status neutral, whatever its state", () => {
    expect(
      states.map((state) =>
        liveStatusTone({ state, staleLabel: "As of 09:36" }),
      ),
    ).toEqual(["neutral", "neutral", "neutral"]);
  });

  it("reads an empty stale label as current, as an empty label is no label", () => {
    expect(
      states.map((state) => liveStatusTone({ state, staleLabel: "" })),
    ).toEqual(["success", "danger", "warning"]);
  });
});
