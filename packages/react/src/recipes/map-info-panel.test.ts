import { afterEach, describe, expect, it } from "vitest";
import { mapInfoIsWide } from "./map-info-panel";

const across = window.innerWidth;
afterEach(() => {
  window.innerWidth = across;
  document.documentElement.style.fontSize = "";
});

/** Whether the information stands beside a map of this width. */
const beside = (width: number, page = width, text = 16) => {
  const host = document.createElement("div");
  Object.defineProperty(host, "clientWidth", { value: width });
  window.innerWidth = page;
  document.documentElement.style.fontSize = `${text}px`;
  return mapInfoIsWide(host);
};

describe("where a map's information stands", () => {
  it("is beside the map wherever the map keeps 320, and over all of it under that", () => {
    // A tablet on its side and upright, a folding phone open, and a phone on
    // its side.
    for (const width of [1210, 1024, 951, 874, 834, 704])
      expect([width, beside(width)]).toEqual([width, true]);
    // A folding phone upright, a small phone on its side, and an upright one.
    for (const width of [703, 669, 667, 600, 390, 320])
      expect([width, beside(width)]).toEqual([width, false]);
  });

  it("gives larger text its room first, and never more than the page has", () => {
    // The information is 24rem: 480 at 20 to the rem.
    expect(beside(799, 799, 20)).toBe(false);
    expect(beside(800, 800, 20)).toBe(true);
    expect(beside(1200, 703)).toBe(false);
  });
});
