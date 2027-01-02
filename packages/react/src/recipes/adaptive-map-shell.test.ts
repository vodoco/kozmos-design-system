import { describe, expect, it } from "vitest";
import table from "../../../../scripts/component-looks/screens.json";
import {
  resolveMapShell,
  UNMEASURED_MAP_SHELL,
  type MapShellInput,
  type MapShellMeasures,
} from "./adaptive-map-shell";

/**
 * Where the turn, the sheet and the controls stand on each screen (decisions
 * 336, 337 and 338), from sizes a browser would measure: the turn 92 tall, a
 * 48 button in each corner of the foot and the head, a 40 tall status.
 */
const on = (
  width: number,
  height: number,
  {
    measured,
    ...input
  }: Partial<Omit<MapShellInput, "measured">> & {
    measured?: Partial<MapShellMeasures>;
  } = {},
) => {
  const shell = resolveMapShell({
    measured: {
      ...UNMEASURED_MAP_SHELL,
      ready: true,
      width,
      height,
      barHeight: 92,
      barTurn: true,
      bottomControlsHeight: 48,
      bottomStartWidth: 48,
      bottomEndWidth: 48,
      topControlsHeight: 48,
      topCornerWidth: 48,
      statusHeight: 40,
      statusWidth: 200,
      attributionFullHeight: 24,
      attributionCreditsHeight: 12,
      panelContentHeight: 250,
      panelHeight: 400,
      ...measured,
    },
    keyboardInset: 0,
    detent: undefined,
    dragHeight: null,
    settling: false,
    panelFills: false,
    attributionCompact: false,
    topBar: true,
    controls: false,
    controlsBottomStart: true,
    controlsBottomEnd: true,
    controlsTopStart: false,
    controlsTopEnd: true,
    status: true,
    attribution: true,
    panel: true,
    panelHeader: false,
    panelPlacement: "start",
    panelPresentation: "auto",
    panelDetents: ["content"],
    panelFraction: undefined,
    panelSizing: "fraction",
    panelSurface: "glass",
    collisionInsets: undefined,
    safeAreaInsets: undefined,
    deviceSafeAreaInsets: undefined,
    controlsPadCamera: false,
    bottomControlsPadCamera: true,
    usableRegions: undefined,
    ...input,
  });
  return { ...shell, insets: JSON.parse(shell.snapshot).collisionInsets };
};
const panel = (shell: ReturnType<typeof on>) =>
  shell.panel.style as Record<string, unknown>;

describe("the map shell on a phone on its side (decision 336)", () => {
  it("stands the turn over the sheet, in its column", () => {
    const shell = on(874, 402);
    expect(panel(shell)).toMatchObject({
      left: 48,
      top: expect.closeTo(152),
      width: 353,
    });
    expect(shell.topBar.style).toMatchObject({ left: 48, top: 16, width: 353 });
    // All of it: the sheet starts under it.
    expect(shell.topBar.style.maxHeight).toBeCloseTo(152 - 32);
    expect(shell.turnCovered).toBe(false);
  });
  it("keeps the map beside them for everything else", () => {
    const shell = on(874, 402);
    const beside = { left: 48 + 353 + 16, width: 874 - 401 - 32 };
    expect(shell.topControls.style).toMatchObject({ ...beside, top: 16 });
    expect(shell.bottomControls.style).toMatchObject({ ...beside, bottom: 16 });
    // Between the two corners.
    expect(shell.status.style).toMatchObject({
      left: beside.left + 64,
      width: beside.width - 128,
      bottom: 16,
    });
    // The camera's clear map starts beside the sheet, over the buttons.
    expect(shell.insets).toMatchObject({ left: 401, right: 0, bottom: 64 });
  });
  it("stands the logo in the middle of the map beside them, clear of the corners (decision 349)", () => {
    const beside = { left: 417, width: 874 - 401 - 32, bottom: 16 };
    for (const sheet of [{}, { detent: "large" as const }, { panel: false }])
      expect(on(874, 402, sheet).attribution.style).toMatchObject(beside);
    expect(
      on(874, 402, { measured: { direction: "rtl" } }).attribution.style,
    ).toMatchObject({ ...beside, left: 16 });
    // A small phone: the logo, 98 wide, between two 48 buttons.
    const { left, width } = on(667, 375).attribution.style as {
      left: number;
      width: number;
    };
    expect(left + width / 2 - 49).toBeGreaterThan(417 + 48);
    expect(left + width / 2 + 49).toBeLessThan(667 - 16 - 48);
  });
  it("keeps the top corners beside the turn with no sheet under it", () => {
    for (const [input, left] of [
      [{}, 417],
      [{ panelPlacement: "end" }, 16],
      [{ measured: { direction: "rtl" } }, 16],
    ] as const) {
      const shell = on(874, 402, { panel: false, ...input });
      expect(shell.topControls.style).toMatchObject({
        left,
        top: 16,
        width: 874 - 401 - 32,
      });
      // The foot is free from edge to edge: the turn is over none of it.
      expect(shell.bottomControls.style).toMatchObject({
        left: 16,
        width: 874 - 32,
      });
    }
  });
  it("mirrors right to left", () => {
    const shell = on(874, 402, { measured: { direction: "rtl" } });
    expect(panel(shell)).toMatchObject({ left: 874 - 401, width: 353 });
    expect(shell.topBar.style).toMatchObject({ left: 874 - 401, width: 353 });
    expect(shell.bottomControls.style).toMatchObject({ left: 16, width: 441 });
    expect(shell.insets).toMatchObject({ left: 0, right: 401 });
  });
  it("slides the sheet over the turn, which is not drawn once it is covered", () => {
    const open = { panelDetents: ["collapsed", "large"] as const };
    const shell = on(874, 402, { ...open, detent: "large" });
    expect(panel(shell).height).toBeCloseTo(402 * 0.94);
    expect(shell.turnCovered).toBe(true);
    expect(shell.topBar.style.visibility).toBe("hidden");
    // While the sheet moves, or a finger holds it, the turn is still there.
    for (const moving of [{ settling: true }, { dragHeight: 378 }]) {
      const under = on(874, 402, { ...open, detent: "large", ...moving });
      expect(under.turnCovered).toBe(false);
      expect(under.topBar.style.visibility).toBeUndefined();
    }
    expect(
      on(874, 402, { ...open, detent: "collapsed" }).topBar.style.visibility,
    ).toBeUndefined();
  });
  it("keeps any other top bar across the map that is left", () => {
    const shell = on(874, 402, { measured: { barTurn: false } });
    expect(shell.topBar.style).toMatchObject({ left: 417, width: 441 });
    expect(shell.topControls.style.top).toBe(16 + 92 + 16);
  });
});

describe("the map shell on a tablet (decision 337)", () => {
  it.each([
    [834, 1210],
    [951, 669],
    [669, 951],
  ])("centres the turn and the sheet on %s by %s", (width, height) => {
    const shell = on(width, height);
    const middle = { left: (width - 402) / 2, width: 402 };
    expect(panel(shell)).toMatchObject({ ...middle, top: height - 250 });
    expect(shell.topBar.style).toMatchObject({ ...middle, top: 16 });
  });
  it("stands the corners at the map's own, beside both", () => {
    const shell = on(834, 1210);
    const edges = { left: 16, width: 834 - 32 };
    expect(shell.topControls.style).toMatchObject({ ...edges, top: 16 });
    expect(shell.bottomControls.style).toMatchObject({ ...edges, bottom: 16 });
    // The status above the sheet, the whole row its own.
    expect(shell.status.style).toMatchObject({ ...edges, bottom: 250 + 16 });
  });
  it("rests the logo on the sheet, as an upright phone does", () => {
    for (const [width, height] of [
      [390, 844],
      [834, 1210],
    ] as const)
      expect(on(width, height).attribution.style.bottom).toBe(250 + 16);
    expect(on(834, 1210, { panel: false }).attribution.style.bottom).toBe(16);
  });
  it("leaves the logo its room over the tallest sheet", () => {
    const shell = on(834, 1210, { panelDetents: ["large"], detent: "large" });
    const { top, height } = panel(shell) as { top: number; height: number };
    expect(top).toBeGreaterThanOrEqual(16 + 92 + 16 + 24 + 16);
    expect(shell.attribution.style.bottom).toBe(height + 16);
  });
  it("stands them over the sheet and under the turn when one is too wide", () => {
    const shell = on(669, 951, { measured: { bottomEndWidth: 120 } });
    expect(shell.bottomControls.style.bottom).toBe(250 + 16);
    expect(shell.topControls.style.top).toBe(16 + 92 + 16);
  });
  it("keeps any other top bar as wide as it was, over the corners", () => {
    const shell = on(834, 1210, { measured: { barTurn: false } });
    expect(shell.topBar.style).toMatchObject({ left: 81, width: 672 });
    expect(shell.topControls.style.top).toBe(16 + 92 + 16);
  });
});

describe("a sheet fitted to its content", () => {
  const fitted = (width: number, height: number, panelContentHeight = 250) =>
    on(width, height, {
      panelDetents: undefined,
      panelSizing: "content",
      measured: { panelContentHeight, handleHeight: 20 },
    });
  it.each([
    [874, 402],
    [834, 1194],
  ])("has its grip on %s by %s, and rests fitted", (width, height) => {
    const shell = fitted(width, height);
    expect(shell.handle).toBeTruthy();
    expect(panel(shell).height).toBe(270);
  });
  it("has none on an upright phone, as before", () => {
    const shell = fitted(390, 844);
    expect(shell.handle).toBeFalsy();
    expect(panel(shell).height).toBe(250);
  });
  it("has none where it holds no more than it shows put away", () => {
    const shell = fitted(834, 1194, 150);
    expect(shell.handle).toBeFalsy();
    expect(panel(shell).height).toBe(150);
  });
});

describe("the map shell on a desktop (decisions 338 and 351)", () => {
  it("draws no turn: its panel has every step", () => {
    for (const input of [{}, { panel: false }, { panelHeader: true }]) {
      const shell = on(1440, 860, input);
      expect(shell.topBar.hidden).toBe(true);
      const { occlusions } = JSON.parse(shell.snapshot);
      expect(
        occlusions.map(({ kind }: { kind: string }) => kind),
      ).not.toContain("top-bar");
      // All of it is where it is with no top bar.
      const none = on(1440, 860, { ...input, topBar: false });
      expect(JSON.stringify({ ...shell, topBar: null })).toBe(
        JSON.stringify({ ...none, topBar: null }),
      );
    }
    expect(panel(on(1440, 860))).toMatchObject({
      left: 16,
      top: 16,
      width: 416,
    });
  });
  it("keeps any other top bar over the map", () => {
    const shell = on(1440, 860, { measured: { barTurn: false } });
    expect(shell.topBar.hidden).toBe(false);
    expect(shell.topBar.style).toMatchObject({ left: 600, width: 672 });
  });
});

describe("a tablet on its side (decision 337)", () => {
  it("is a tablet where the main pointer is a finger", () => {
    const shell = on(1210, 834, { measured: { finger: true } });
    const middle = { left: 404, width: 402 };
    expect(shell.screen).toBe("tablet");
    expect(panel(shell)).toMatchObject({ ...middle, top: 834 - 250 });
    expect(shell.topBar.hidden).toBe(false);
    expect(shell.topBar.style).toMatchObject({ ...middle, top: 16 });
    expect(shell.attribution.style.bottom).toBe(250 + 16);
  });
  it("is a desktop with a mouse, and from 1600 wide", () => {
    for (const shell of [
      on(1210, 834),
      on(1600, 900, { measured: { finger: true } }),
    ]) {
      expect(shell.screen).toBe("desktop");
      expect(panel(shell)).toMatchObject({ left: 16, width: 416 });
      expect(shell.topBar.hidden).toBe(true);
    }
  });
});

describe("the map shell on an upright phone", () => {
  it("is as it was: the turn across it, and a sheet as wide as it", () => {
    const shell = on(390, 844);
    expect(panel(shell)).toMatchObject({ left: 0, top: 594, width: 390 });
    expect(shell.topBar.style).toMatchObject({ left: 16, top: 16, width: 358 });
    expect(shell.topControls.style).toMatchObject({ left: 16, top: 124 });
    for (const { style } of [
      shell.bottomControls,
      shell.attribution,
      shell.status,
    ])
      expect(style.bottom).toBe(250 + 16);
  });
});

describe("the map shell on a kiosk (decisions 339 and 353)", () => {
  /** The language, 128 wide, at the start; an 80 tall logo over a low card. */
  const kiosk = (
    width: number,
    height: number,
    { measured, ...input }: Parameters<typeof on>[2] = {},
  ) =>
    on(width, height, {
      ...input,
      measured: { kiosk: true, bottomStartWidth: 128, ...measured },
    });
  const WIDE = [1067, 600] as const;
  const UPRIGHT = [600, 1067] as const;

  it("is one at any size, and draws no turn", () => {
    for (const [width, height] of [WIDE, UPRIGHT, [390, 600]] as const) {
      const shell = kiosk(width, height);
      expect(shell.screen).toBe("kiosk");
      expect(shell.presentation).toBe("bottom");
      expect(shell.topBar.hidden).toBe(true);
      expect(shell.handle).toBeFalsy();
      expect(shell.isSheet).toBe(false);
    }
  });
  it("stands the card low and wide between the corners, the logo over it", () => {
    const shell = kiosk(...WIDE);
    expect(panel(shell)).toMatchObject({
      left: (1067 - 760) / 2,
      width: 760,
      bottom: 16,
      height: "auto",
      // Three fifths of the map at the most, or a search and its keyboard.
      maxHeight: 376,
    });
    expect(panel(shell).top).toBeUndefined();
    expect(shell.panel.className).toContain("rounded-panel");
    expect(shell.panel.className).not.toContain("kozmos-map-sheet");
    const edges = { left: 16, width: 1067 - 32 };
    expect(shell.topControls.style).toMatchObject({ ...edges, top: 16 });
    expect(shell.bottomControls.style).toMatchObject({ ...edges, bottom: 16 });
    // Over a card as tall as it may be, as the status is.
    expect(shell.attribution.style.bottom).toBe(16 + 376 + 16);
    expect(shell.status.style).toMatchObject({ ...edges, bottom: 408 });
  });
  it("stands it a phone wide over the corners upright, the logo between them", () => {
    const shell = kiosk(...UPRIGHT);
    expect(panel(shell)).toMatchObject({
      left: 99,
      width: 402,
      bottom: 16 + 48 + 16,
      maxHeight: 1067 * 0.6,
    });
    expect(shell.bottomControls.style.bottom).toBe(16);
    expect(shell.attribution.style.bottom).toBe(16);
    expect(shell.status.style).toMatchObject({
      bottom: 16,
      left: 16 + 128 + 16,
      width: 600 - 32 - 2 * 144,
    });
  });
  it("grows up from its foot, and scrolls where it has no more room", () => {
    for (const panelHeight of [200, 300]) {
      const shell = kiosk(...WIDE, { measured: { panelHeight } });
      expect(panel(shell).bottom).toBe(16);
      expect(shell.attribution.style.bottom).toBe(panelHeight + 32);
      const { panelBounds } = JSON.parse(shell.snapshot);
      expect(panelBounds).toMatchObject({
        y: 600 - 16 - panelHeight,
        height: panelHeight,
      });
      expect(shell.insets).toMatchObject({ bottom: panelHeight + 32 + 24 });
    }
    const shell = kiosk(...WIDE);
    expect(shell.panelContent.style.overflowY).toBe("auto");
    expect(shell.panelContent.className).toContain("flex-auto");
  });
  it("keeps the map in view over a long list", () => {
    for (const [width, height] of [WIDE, UPRIGHT]) {
      const shell = kiosk(width, height, { measured: { panelHeight: 2000 } });
      const { panelBounds } = JSON.parse(shell.snapshot);
      expect(panelBounds.height).toBe(Math.max(376, height * 0.6));
      // What the product is told to keep its places clear of.
      expect(height - shell.insets.bottom).toBeGreaterThan(height * 0.25);
    }
    // Not where there is less room than that: its edges and the logo's row.
    const low = kiosk(1067, 400, { measured: { panelHeight: 2000 } });
    expect(panel(low).maxHeight).toBe(400 - 32 - 24 - 16);
  });
  it("takes all of its room for a part that fills its panel", () => {
    const shell = kiosk(...WIDE, { panelFills: true });
    expect(panel(shell).height).toBe(376);
  });
  it("leaves the detents to screens that have a grip", () => {
    const shell = kiosk(...WIDE, {
      panelDetents: ["collapsed", "large"],
      detent: "collapsed",
    });
    expect(panel(shell)).toMatchObject({ height: "auto", maxHeight: 376 });
    expect(shell.activeDetent).toBe("content");
    expect(shell.handle).toBeFalsy();
  });
  it("narrows between wider corners, and stands over them before it is a phone's", () => {
    const narrower = kiosk(1000, 600, { measured: { bottomEndWidth: 180 } });
    expect(panel(narrower)).toMatchObject({
      width: 1000 - 2 * (16 + 180 + 8),
      bottom: 16,
    });
    const over = kiosk(759, 427);
    expect(panel(over)).toMatchObject({ left: 16, width: 727, bottom: 80 });
    expect(over.attribution.style.bottom).toBe(16);
    // And under a top corner it has no room beside.
    expect(panel(over).maxHeight).toBe(427 - 32 - 64 - 64);
  });
  it("mirrors what is beside it", () => {
    const shell = kiosk(...WIDE, { measured: { direction: "rtl" } });
    expect(panel(shell)).toMatchObject({ left: 153.5, width: 760 });
  });
  it("is a side panel where the product asks for one", () => {
    const shell = kiosk(...WIDE, { panelPresentation: "side" });
    expect(shell.presentation).toBe("side");
    expect(panel(shell)).toMatchObject({ left: 16, top: 16, width: 416 });
  });
  it("tells the product the map's own pixels, and is told them", () => {
    const shell = kiosk(...WIDE, {
      measured: { zoom: 2, panelHeight: 300 },
      collisionInsets: { left: 90 },
      deviceSafeAreaInsets: { top: 40 },
    });
    const { mapBounds, panelBounds, collisionInsets } = JSON.parse(
      shell.snapshot,
    );
    expect(mapBounds).toMatchObject({ width: 2134, height: 1200 });
    expect(panelBounds).toMatchObject({ width: 1520, height: 600 });
    expect(collisionInsets).toMatchObject({ left: 90, top: 40 });
    expect(shell.root.style).toMatchObject({
      "--kozmos-map-inset-left": "90px",
      "--kozmos-map-inset-top": "40px",
      "--kozmos-map-inset-bottom": `${2 * (300 + 32 + 24)}px`,
    });
    // Twenty of the shell's under the device's edge, and its own sixteen.
    expect(shell.topControls.style.top).toBe(36);
  });
});

/** The table iPhone and Android are held to as well. */
describe("the screens table, for a shell held in the hand", () => {
  const middle = (style: Record<string, unknown>) =>
    (style.left as number) + (style.width as number) / 2;
  it.each(table.screens)("$name: $width by $height", (row) => {
    for (const direction of ["ltr", "rtl"] as const) {
      const shell = on(row.width, row.height, {
        measured: { finger: true, direction },
      });
      const from = (start: number, width: number) =>
        direction === "ltr" ? start : row.width - start - width;
      const { sheet, turn, logo } = row;
      expect(shell.screen).toBe(row.screen);
      expect(panel(shell)).toMatchObject({
        left: from(sheet.start, sheet.width),
        width: sheet.width,
      });
      expect(shell.topBar.style).toMatchObject({
        left: from(turn.start, turn.width),
        width: turn.width,
      });
      expect(middle(shell.attribution.style)).toBe(from(logo, 0));
    }
  });
});
