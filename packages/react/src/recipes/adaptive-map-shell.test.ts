import { describe, expect, it } from "vitest";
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

describe("the map shell on a desktop (decision 338)", () => {
  it("makes the turn the top of the panel", () => {
    const shell = on(1440, 860);
    expect(panel(shell)).toMatchObject({
      left: 16,
      top: 16,
      width: 416,
      paddingTop: 92,
      boxSizing: "border-box",
    });
    expect(shell.topBar.style).toMatchObject({ left: 16, top: 16, width: 416 });
    expect(shell.topBar.style.zIndex).toBe("41");
    expect(shell.topBar.style.clipPath).toContain("--semantics-radius-panel");
    // Nothing is over the map: its corners start at the top.
    expect(shell.topControls.style.top).toBe(16);
    expect(shell.insets).toMatchObject({ top: 0, left: 432 });
  });
  it("keeps any other top bar over the map", () => {
    const shell = on(1440, 860, { measured: { barTurn: false } });
    expect(shell.topBar.style).toMatchObject({ left: 600, width: 672 });
    expect(shell.topBar.style.zIndex).toBeUndefined();
    expect(panel(shell).paddingTop).toBeUndefined();
  });
  it("keeps the turn over the map with no panel to head", () => {
    const shell = on(1440, 860, { panel: false });
    expect(shell.topBar.style).toMatchObject({ left: 384, width: 672 });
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
