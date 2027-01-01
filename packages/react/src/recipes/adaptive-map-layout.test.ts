import { describe, expect, it } from "vitest";
import {
  resolveAdaptiveMapLayout,
  resolveMapCard,
  resolveMapInsets,
  resolveMapScreen,
} from "./adaptive-map-layout";

describe("what kind of screen a map is on", () => {
  // The shell's own box, never the window's: a phone upright and on its side,
  // a phone that folds, open both ways, and a tablet upright.
  it.each([
    [390, 844, "phone"],
    [466, 678, "phone"],
    [874, 402, "phone"],
    [667, 375, "phone"],
    [951, 669, "tablet"],
    [669, 951, "tablet"],
    [834, 1210, "tablet"],
  ])("%s by %s is a %s, by finger or mouse", (width, height, screen) => {
    expect(resolveMapScreen(width, height, true)).toBe(screen);
    expect(resolveMapScreen(width, height, false)).toBe(screen);
  });
  it.each([
    [1023, "tablet", "tablet"],
    [1024, "tablet", "desktop"],
    [1210, "tablet", "desktop"],
    [1599, "tablet", "desktop"],
    [1600, "desktop", "desktop"],
  ])(
    "%s wide is a %s where the main pointer is a finger, and a %s with a mouse",
    (width, finger, mouse) => {
      expect(resolveMapScreen(width, 834, true)).toBe(finger);
      expect(resolveMapScreen(width, 834, false)).toBe(mouse);
    },
  );
  it("is a phone under 600 wide or under 480 tall, and a desktop from 1024 wide", () => {
    expect(resolveMapScreen(599, 480, false)).toBe("phone");
    expect(resolveMapScreen(600, 480, false)).toBe("tablet");
    expect(resolveMapScreen(600, 479, false)).toBe("phone");
    expect(resolveMapScreen(1023, 479, false)).toBe("phone");
    expect(resolveMapScreen(1023, 480, false)).toBe("tablet");
    // No phone is this wide: a short map across a page keeps its credits.
    expect(resolveMapScreen(1024, 400, false)).toBe("desktop");
    expect(resolveMapScreen(1200, 400, false)).toBe("desktop");
    // Before the shell is measured.
    expect(resolveMapScreen(0, 0, false)).toBe("phone");
  });
  it("is a kiosk at any size where its density says so", () => {
    for (const [width, height] of [
      [1067, 600],
      [600, 1067],
      [300, 400],
      [0, 0],
    ] as const)
      expect(resolveMapScreen(width, height, true, true)).toBe("kiosk");
  });
});

describe("a kiosk's card (decisions 339 and 353)", () => {
  const at = (width: number, height: number, corner?: number) =>
    resolveMapCard({ x: 10, y: 0, width, height }, corner);
  it("is 760 wide at the foot of a wide map, a phone's width on an upright one", () => {
    expect(at(1067, 600, 128)).toEqual({ low: true, width: 760, x: 163.5 });
    expect(at(600, 1067, 128)).toEqual({ low: false, width: 402, x: 109 });
  });
  it("keeps 8 clear of the corners beside it, and stands over them under 560", () => {
    expect(at(864, 600, 128)).toEqual({ low: true, width: 560, x: 162 });
    expect(at(863, 600, 128)).toEqual({ low: false, width: 760, x: 61.5 });
    expect(at(700, 420, 128)).toEqual({ low: false, width: 668, x: 26 });
  });
  it("keeps 16 clear of the edges of a map narrower than it", () => {
    expect(at(390, 844)).toEqual({ low: false, width: 358, x: 26 });
    expect(at(20, 40).width).toBe(0);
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
      resolveAdaptiveMapLayout({ width: 1024, height: 390, hasPanel: true })
        .presentation,
    ).toBe("side");
    expect(
      resolveAdaptiveMapLayout({ width: 1024, height: 159, hasPanel: true })
        .presentation,
    ).toBe("bottom");
    // A desktop page that gives its map less than 720 of its width.
    expect(
      resolveAdaptiveMapLayout({
        width: 1024,
        height: 700,
        hasPanel: true,
        safeAreaInsets: { left: 320 },
      }).presentation,
    ).toBe("bottom");
  });
  const across = (
    width: number,
    height: number,
    input: Partial<Parameters<typeof resolveAdaptiveMapLayout>[0]> = {},
  ) => {
    const { presentation, panelBounds } = resolveAdaptiveMapLayout({
      width,
      height,
      hasPanel: true,
      ...input,
    });
    return [presentation, panelBounds?.x, panelBounds?.width];
  };
  it("stands a phone's sheet at its side of the map when the phone is on its side (decision 336)", () => {
    expect(across(874, 402)).toEqual(["bottom", 48, 353]);
    expect(across(667, 375)).toEqual(["bottom", 48, 353]);
    expect(across(568, 320)).toEqual(["bottom", 48, 353]);
    // At the start, and the other way round in a right-to-left page.
    expect(across(874, 402, { direction: "rtl" })[1]).toBe(874 - 353 - 48);
    expect(across(874, 402, { panelPlacement: "end" })[1]).toBe(874 - 353 - 48);
    // The 48 is where a notch is: a device with one adds nothing to it.
    expect(across(874, 402, { chromeInsets: { left: 59 } })[1]).toBe(48);
    // At the foot of the map, which keeps the whole screen.
    const { mapBounds, panelBounds } = resolveAdaptiveMapLayout({
      width: 874,
      height: 402,
      hasPanel: true,
    });
    expect(mapBounds).toEqual({ x: 0, y: 0, width: 874, height: 402 });
    expect(panelBounds!.y + panelBounds!.height).toBeCloseTo(402);
  });
  it("stands a tablet's sheet in the middle, as wide as a phone's (decision 337)", () => {
    expect(across(834, 1210)).toEqual(["bottom", 216, 402]);
    expect(across(669, 951)).toEqual(["bottom", 133.5, 402]);
    expect(across(951, 669)).toEqual(["bottom", 274.5, 402]);
    expect(across(834, 1210, { direction: "rtl" })[1]).toBe(216);
    // On its side too, where its main pointer is a finger (decision 337).
    expect(across(1210, 834, { finger: true })).toEqual(["bottom", 404, 402]);
    expect(across(1210, 834)[0]).toBe("side");
    expect(across(1600, 900, { finger: true })[0]).toBe("side");
    expect(
      across(1210, 834, { finger: true, panelPresentation: "bottom" }),
    ).toEqual(["bottom", 404, 402]);
    // 480 tall is where a phone on its side ends.
    expect(across(700, 480)[1]).toBe(149);
    expect(across(700, 479)[1]).toBe(48);
  });
  it("gives a sheet all of an upright phone, a narrow map, and a desktop that asks for one", () => {
    expect(across(390, 844)).toEqual(["bottom", 0, 390]);
    expect(across(599, 900)).toEqual(["bottom", 0, 599]);
    // A keyboard leaves an upright phone short, never on its side.
    expect(across(390, 300)).toEqual(["bottom", 0, 390]);
    expect(
      across(700, 720, {
        usableRegions: [{ x: 0, y: 0, width: 340, height: 720 }],
      }),
    ).toEqual(["bottom", 0, 340]);
    expect(across(1280, 800, { panelPresentation: "bottom" })).toEqual([
      "bottom",
      0,
      1280,
    ]);
  });
  it("gives a sheet the height its own screen leaves it", () => {
    const height = (width: number, height: number) =>
      resolveAdaptiveMapLayout({
        width,
        height,
        hasPanel: true,
        panelFraction: 0.94,
        minimumMapHeight: (stand) =>
          ({ edge: 300, column: 0, centre: 200, card: 0 })[stand],
      }).panelBounds?.height;
    expect(height(390, 800)).toBe(500);
    expect(height(800, 400)).toBeCloseTo(376);
    expect(height(800, 1000)).toBe(800);
  });
  it("says a tablet's map with no panel has nothing at its foot", () => {
    expect(across(834, 1210, { hasPanel: false })[0]).toBe("side");
    expect(across(669, 951, { hasPanel: false })[0]).toBe("bottom");
    expect(across(874, 402, { hasPanel: false })[0]).toBe("bottom");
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
