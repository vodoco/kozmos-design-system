import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  densityDistance,
  densityPlacement,
  densityWithin,
  KIOSK_ZOOM,
  ownBox,
  zoomedRem,
  zoomOf,
} from "./kiosk";

/** An element a kiosk draws `zoom` times as large, its box in the page's pixels. */
const drawn = (zoom: number | undefined) => {
  const element = document.createElement("div");
  Object.defineProperty(element, "currentCSSZoom", { value: zoom });
  element.getBoundingClientRect = () => new DOMRect(18, 36, 180, 90);
  return element;
};

describe("the kiosk density's numbers (decision 279)", () => {
  it("is as large for scripts as for the stylesheet", () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, "../../../styles/src/styles/owned-kiosk.css"),
      "utf8",
    );
    expect(css).toContain(`--kozmos-zoom: ${KIOSK_ZOOM};`);
    expect(css).toContain(`zoom: ${KIOSK_ZOOM};`);
  });
  it("reads 1 where a browser cannot say, and where nothing is enlarged", () => {
    expect(zoomOf(drawn(undefined))).toBe(1);
    expect(zoomOf(drawn(1))).toBe(1);
    expect(zoomOf(null)).toBe(1);
    expect(zoomOf(window)).toBe(1);
    expect(zoomOf(drawn(KIOSK_ZOOM))).toBe(KIOSK_ZOOM);
  });
  it("reads a box in the part's own pixels", () => {
    expect(ownBox(drawn(KIOSK_ZOOM))).toEqual({
      left: 10,
      top: 20,
      width: 100,
      height: 50,
      right: 110,
      bottom: 70,
    });
    expect(ownBox(drawn(1))).toMatchObject({ left: 18, width: 180 });
  });
  it("writes a rem WebKit zooms in a gap or a grid's track", () => {
    expect(zoomedRem(1.5)).toBe("calc(1.5 * var(--kozmos-rem, 1rem))");
  });
  it("places a popup from outside it, so its distances are the page's", () => {
    const placed = {
      side: "bottom",
      sideOffset: 4,
      alignOffset: 0,
      collisionPadding: { top: 10, left: 5 },
      avoidCollisions: true,
    };
    expect(densityPlacement(placed, "kiosk")).toEqual({
      ...placed,
      sideOffset: 7.2,
      collisionPadding: { top: 18, left: 9 },
    });
    // The very props elsewhere, and what was not given stays so.
    for (const density of ["touch", "compact", undefined])
      expect(densityPlacement(placed, density)).toBe(placed);
    expect(densityPlacement({ side: "top" }, "kiosk")).toEqual({ side: "top" });
    expect(densityDistance(8, "kiosk")).toBe(14.4);
    expect(densityDistance(8, "compact")).toBe(8);
  });
  it("is a kiosk's all the way in", () => {
    expect(densityWithin("kiosk", "touch")).toBe("kiosk");
    expect(densityWithin("kiosk", "compact")).toBe("kiosk");
    expect(densityWithin("touch", "compact")).toBe("compact");
    expect(densityWithin(undefined, "kiosk")).toBe("kiosk");
  });
});
