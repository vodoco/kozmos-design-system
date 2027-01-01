import { afterEach, describe, expect, it } from "vitest";
import { mapInfoEscapeIsTheMaps, mapInfoIsWide } from "./map-info-panel";

const across = window.innerWidth;
afterEach(() => {
  window.innerWidth = across;
  document.documentElement.style.fontSize = "";
});

/** Whether the information opens at the end of a map of this width. */
const atTheEnd = (width: number, page = width, text = 16) => {
  const host = document.createElement("div");
  Object.defineProperty(host, "clientWidth", { value: width });
  window.innerWidth = page;
  document.documentElement.style.fontSize = `${text}px`;
  return mapInfoIsWide(host);
};

describe("where a map's information opens", () => {
  it("is at the map's end on every screen but an upright phone, and over all of it there", () => {
    // A desktop, a tablet both ways, a folding phone open both ways, and a
    // phone on its side, the smallest in use included.
    for (const width of [1440, 1024, 951, 874, 834, 669, 667, 600])
      expect([width, atTheEnd(width)]).toEqual([width, true]);
    for (const width of [599, 466, 390, 320])
      expect([width, atTheEnd(width)]).toEqual([width, false]);
  });

  it("gives larger text its room first, and never more than the page has", () => {
    // The information is 24rem: 480 at 20 to the rem.
    expect(atTheEnd(695, 695, 20)).toBe(false);
    expect(atTheEnd(696, 696, 20)).toBe(true);
    expect(atTheEnd(1200, 599)).toBe(false);
  });
});

describe("whose an Escape is while the information is open", () => {
  const box = (left: number, right: number) => {
    const button = document.body.appendChild(document.createElement("button"));
    button.getBoundingClientRect = () => ({ left, right }) as DOMRect;
    return button;
  };
  const pane = box(490, 874);
  afterEach(() => (document.activeElement as HTMLElement).blur());

  it("is the map's for what stands beside it, and the information's for what it covers", () => {
    box(60, 380).focus();
    expect(mapInfoEscapeIsTheMaps(true, pane)).toBe(true);
    box(810, 858).focus();
    expect(mapInfoEscapeIsTheMaps(true, pane)).toBe(false);
  });
  it("is the information's with no focus in the map, and where it covers all of it", () => {
    expect(mapInfoEscapeIsTheMaps(true, pane)).toBe(false);
    box(60, 380).focus();
    expect(mapInfoEscapeIsTheMaps(false, pane)).toBe(false);
  });
});
