import { describe, expect, it } from "vitest";
import {
  resolveAdaptiveMapLayout,
  resolveMapInsets,
  resolveMapScreen,
} from "./adaptive-map-layout";

describe("what kind of screen a map is on", () => {
  // The shell's own box, never the window's: a phone upright and on its side,
  // a phone that folds, open both ways, and a tablet both ways.
  it.each([
    [390, 844, "phone"],
    [466, 678, "phone"],
    [874, 402, "phone"],
    [667, 375, "phone"],
    [951, 669, "tablet"],
    [669, 951, "tablet"],
    [834, 1210, "tablet"],
    [1210, 834, "desktop"],
  ])("%s by %s is a %s", (width, height, screen) => {
    expect(resolveMapScreen(width, height)).toBe(screen);
  });
  it("is a phone under 600 wide or under 480 tall, and a desktop from 1024 wide", () => {
    expect(resolveMapScreen(599, 480)).toBe("phone");
    expect(resolveMapScreen(600, 480)).toBe("tablet");
    expect(resolveMapScreen(600, 479)).toBe("phone");
    expect(resolveMapScreen(1023, 479)).toBe("phone");
    expect(resolveMapScreen(1023, 480)).toBe("tablet");
    // No phone is this wide: a short map across a page keeps its credits.
    expect(resolveMapScreen(1024, 400)).toBe("desktop");
    // Before the shell is measured.
    expect(resolveMapScreen(0, 0)).toBe("phone");
  });
});

describe("adaptive map geometry", () => {
  it("reserves required chrome height before expanding a bottom panel", () => {
    const layout = resolveAdaptiveMapLayout({
      width: 390,
      height: 600,
      hasPanel: true,
      panelFraction: 0.88,
      minimumMapHeight: 136,
    });
    expect(layout.panelBounds?.height).toBe(464);
    expect(layout.panelBounds?.y).toBe(136);
  });
  it("uses local dimensions and short-height policy", () => {
    expect(
      resolveAdaptiveMapLayout({ width: 360, height: 600, hasPanel: true })
        .presentation,
    ).toBe("bottom");
    expect(
      resolveAdaptiveMapLayout({ width: 844, height: 390, hasPanel: true })
        .presentation,
    ).toBe("side");
    expect(
      resolveAdaptiveMapLayout({ width: 844, height: 200, hasPanel: true })
        .presentation,
    ).toBe("side");
    expect(
      resolveAdaptiveMapLayout({ width: 844, height: 120, hasPanel: true })
        .presentation,
    ).toBe("bottom");
  });
  it("stands the panel beside the map on a phone on its side, and leaves the map half of it", () => {
    const beside = (width: number, height: number, chromeInsets = {}) => {
      const layout = resolveAdaptiveMapLayout({
        width,
        height,
        hasPanel: true,
        chromeInsets,
      });
      return [layout.presentation, layout.panelBounds?.width];
    };
    // The smallest phone in use, 667 by 375, and a narrower one: 312, the
    // room a sheet's own content has on the narrowest phone, while the map
    // keeps half, and half less the gap where that is less.
    expect(beside(667, 375)).toEqual(["side", 312]);
    expect(beside(640, 360)).toEqual(["side", 304]);
    expect(beside(600, 360)).toEqual(["side", 284]);
    // Between a phone's notch and its other side, by the room they leave.
    expect(beside(667, 375, { left: 44, right: 44 })).toEqual(["side", 273.5]);
    // From 743 wide 42 % is more than 312, and 416 is the most.
    expect(beside(874, 402)[1]).toBeCloseTo(367.08, 2);
    expect(beside(1210, 834)).toEqual(["side", 416]);
    // Too narrow for both, or upright: a sheet, as it was.
    expect(beside(599, 360)[0]).toBe("bottom");
    expect(beside(600, 480)[0]).toBe("bottom");
    expect(beside(669, 951)[0]).toBe("bottom");
  });
  it("puts a side panel at the start unless the end is asked for (decision 297)", () => {
    const left = (
      input: Partial<Parameters<typeof resolveAdaptiveMapLayout>[0]>,
    ) =>
      resolveAdaptiveMapLayout({
        width: 1024,
        height: 768,
        hasPanel: true,
        ...input,
      }).panelBounds?.x;
    expect(left({})).toBe(16);
    expect(left({ direction: "rtl" })).toBe(1024 - 16 - 416);
    expect(left({ panelPlacement: "end" })).toBe(1024 - 16 - 416);
    expect(left({ panelPlacement: "end", direction: "rtl" })).toBe(16);
  });
  it("resolves logical placement before calculating physical padding", () => {
    const layout = resolveAdaptiveMapLayout({
      width: 1024,
      height: 768,
      hasPanel: true,
      panelPlacement: "end",
      direction: "rtl",
    });
    expect(layout.panelBounds?.x).toBe(16);
    expect(
      resolveMapInsets(layout.mapBounds, [
        { bounds: layout.panelBounds!, edge: "left" },
      ]).left,
    ).toBe(432);
  });
  it("keeps map and panel in separate hinge-free regions", () => {
    const regions = [
      { x: 0, y: 0, width: 390, height: 700 },
      { x: 410, y: 0, width: 390, height: 700 },
    ];
    const separated = (panelPlacement?: "start" | "end") =>
      resolveAdaptiveMapLayout({
        width: 800,
        height: 700,
        hasPanel: true,
        panelPlacement,
        usableRegions: regions,
      });
    // The start is the default here too: the panel in the left region.
    expect(separated().mapBounds).toEqual(regions[1]);
    expect(separated().panelBounds).toEqual(regions[0]);
    const layout = separated("end");
    expect(layout.presentation).toBe("separated");
    expect(layout.mapBounds).toEqual(regions[0]);
    expect(layout.panelBounds).toEqual(regions[1]);
    expect(
      resolveMapInsets(layout.mapBounds, [
        { bounds: layout.panelBounds!, edge: "right" },
      ]).right,
    ).toBe(0);
  });
  it("keeps the map above controls in tabletop posture", () => {
    const regions = [
      { x: 0, y: 0, width: 700, height: 300 },
      { x: 0, y: 320, width: 700, height: 400 },
    ];
    const layout = resolveAdaptiveMapLayout({
      width: 700,
      height: 720,
      hasPanel: true,
      usableRegions: regions,
      direction: "rtl",
    });
    expect(layout.mapBounds).toEqual(regions[0]);
    expect(layout.panelBounds).toEqual(regions[1]);
  });
  it("intersects safe/keyboard insets and never invents space from invalid regions", () => {
    const layout = resolveAdaptiveMapLayout({
      width: 390,
      height: 400,
      hasPanel: true,
      safeAreaInsets: { bottom: 200 },
    });
    expect(layout.mapBounds.height).toBe(200);
    expect(layout.panelBounds!.y + layout.panelBounds!.height).toBe(200);
    expect(
      resolveAdaptiveMapLayout({
        width: 390,
        height: 400,
        hasPanel: true,
        usableRegions: [],
      }).panelBounds,
    ).toBeNull();
  });
  it("runs the map under the device's safe areas and keeps the chrome inside them", () => {
    // A bottom sheet: the map is the whole shell and the sheet reaches the edge.
    const sheet = resolveAdaptiveMapLayout({
      width: 390,
      height: 800,
      hasPanel: true,
      chromeInsets: { top: 59, bottom: 34 },
    });
    expect(sheet.mapBounds).toEqual({ x: 0, y: 0, width: 390, height: 800 });
    expect(sheet.panelBounds!.y + sheet.panelBounds!.height).toBe(800);
    // A floating panel keeps them around it.
    const side = resolveAdaptiveMapLayout({
      width: 1024,
      height: 768,
      hasPanel: true,
      panelPlacement: "end",
      chromeInsets: { top: 24, right: 40 },
    });
    expect(side.mapBounds).toEqual({ x: 0, y: 0, width: 1024, height: 768 });
    expect(side.panelBounds!.y).toBe(24 + 16);
    expect(side.panelBounds!.x + side.panelBounds!.width).toBe(1024 - 40 - 16);
  });
  it("merges measured occlusion with host padding without adding it twice", () => {
    const map = { x: 0, y: 0, width: 400, height: 600 };
    expect(
      resolveMapInsets(
        map,
        [{ bounds: { x: 0, y: 300, width: 400, height: 300 }, edge: "bottom" }],
        { bottom: 20, top: 40 },
      ),
    ).toEqual({ top: 40, bottom: 300, left: 0, right: 0 });
  });
});
