// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import type {
  AdaptiveMapLayoutSnapshot,
  PanelDetent,
} from "@kozmos-ds/product-contracts";
import { h, nextTick, ref } from "vue";
import {
  anchoredCollapsedHeight,
  decidePanelDrag,
  KozmosAdaptiveMapShell,
  nearestPanelDetent,
  orderPanelDetents,
  panelDetentDescription,
  panelDetentEquals,
  panelDetentHeight,
} from "../../src/index";
import {
  e,
  mountReact,
  mountVue,
  serverBoth,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { layOut, shellBoth, type Ran, type Shell } from "./map-shell";
import { element, slotted } from "./slotted";
import { toReact, toVue } from "./render";

/**
 * KozmosAdaptiveMapShell draws what React's AdaptiveMapShell draws, where it
 * draws it: React's own tests (AdaptiveMapShell.test.tsx,
 * AdaptiveMapShell.firstLayout.test.tsx), each case mounted in both and the
 * pages compared, with the number or the name React's test expects said
 * here too, so the two cannot agree on nothing. story-renders.parity.spec.ts
 * draws the stories; adaptive-map-shell-moving.parity.spec.ts moves the
 * sheet; adaptive-map-shell-keys.parity.spec.ts reads the shell's keys.
 */
useOverlayPage();
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const $ = (selector: string) => document.querySelector<HTMLElement>(selector);
const panel = () => $("aside")!;
const map = [element("div")];
const button = (name: string, size: Record<string, unknown> = {}) =>
  element("button", { type: "button", ...size }, [name]);
const box = (w: number, height: number) => ({ "data-w": w, "data-h": height });

/** A size a slot's content says in data-w and data-h, read off its wrapper. */
const said = (node: HTMLElement, axis: "w" | "h") => {
  const child = node.firstElementChild;
  if (child instanceof HTMLElement && child.dataset[axis])
    return Number(child.dataset[axis]);
  // A region holding a row of sized parts is as tall as the tallest.
  if (node.getAttribute("role") !== "region") return 0;
  return Math.max(
    0,
    ...[...node.querySelectorAll<HTMLElement>(`[data-${axis}]`)].map((part) =>
      Number(part.dataset[axis]),
    ),
  );
};

/** A phone's shell, 390 x 600, whose parts say their own sizes. */
const phone = () =>
  layOut({
    clientWidth: () => 390,
    clientHeight: () => 600,
    offsetWidth: (node) => said(node, "w"),
    offsetHeight: (node) => said(node, "h"),
  });

/** What a side drew and told at the end of its steps. */
const last = (ran: Ran) => ({
  seen: ran.seen.at(-1),
  layout: ran.calls.filter(([name]) => name === "layoutChange").at(-1)?.[1] as
    | AdaptiveMapLayoutSnapshot
    | undefined,
});

describe("before it is measured", () => {
  for (const presentation of ["bottom", "side", "auto"] as const)
    it(`draws the ${presentation} panel on the server at the host's width, transparent, as React's first layout`, async () => {
      const props = {
        panelPresentation: presentation,
        class: undefined,
      } as const;
      const every = {
        map,
        panel: [element("div", {}, ["Place details"])],
        panelHeader: [button("Search")],
        topBar: [button("Menu")],
        controls: [button("Locate")],
        controlsTopStart: [button("Exit")],
        controlsTopEnd: [button("Info")],
        controlsBottomStart: [button("Language")],
        controlsBottomEnd: [button("Zoom")],
        status: [element("div", {}, ["Route updated"])],
        attribution: [element("div", {}, ["© Example"])],
      };
      const part = slotted(
        KozmosReact.AdaptiveMapShell as React.ElementType,
        KozmosAdaptiveMapShell,
        props,
        every,
      );
      const { react, vue } = await serverBoth(
        toReact(part) as React.ReactElement,
        () => toVue(part) as ReturnType<typeof h>,
      );
      expect(react).toMatch(/<aside[^>]*opacity:0[^>]*width:100%/);
      expect(vue.match(/<aside[^>]*>/)?.[0]).not.toMatch(
        /width:0(px)?[;"]|visibility:hidden/,
      );
      expect(vue).toEqual(react);
    });

  it("tells its layout once unmeasured, then as measured, in React's order", async () => {
    phone();
    const { react, vue } = await shellBoth({
      props: { panelPresentation: "bottom" },
      slots: { map, panel: [element("p", {}, ["Places"])] },
    });
    expect(
      react.calls.map(([name, value]) => [
        name,
        name === "layoutChange"
          ? (value as AdaptiveMapLayoutSnapshot).mapBounds.width
          : (value as { bottom: number }).bottom,
      ]),
    ).toEqual([
      ["layoutChange", 0],
      ["collisionInsetsChange", 0],
      ["layoutChange", 390],
      ["collisionInsetsChange", 324],
    ]);
    expect(vue).toEqual(react);
  });
});

describe("its regions", () => {
  beforeEach(phone);
  const regions = () =>
    [...document.querySelectorAll('section, aside, [role="region"]')].map(
      (node) => [
        node.getAttribute("aria-label"),
        [...node.querySelectorAll("button")].map((each) => each.textContent),
      ],
    );

  it(
    "names each control region, localises it, and draws none for a slot that is empty",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await shellBoth(
        {
          slots: {
            map,
            controls: [button("Locate")],
            controlsTopStart: [button("Exit")],
            controlsTopEnd: [button("Info")],
            controlsBottomStart: [button("Language")],
            controlsBottomEnd: [button("Zoom")],
            status: [element("div", { role: "status" }, ["Route updated"])],
            attribution: [element("div", {}, ["© Example"])],
          },
        },
        [
          {
            props: {
              mapLabel: "Karte",
              controlsLabel: "Kartensteuerung",
              bottomControlsLabel: "Weitere Kartensteuerung",
              topControlsLabel: "Obere Kartensteuerung",
            },
            slots: { controlsTopStart: null, controlsBottomEnd: null },
          },
          {
            slots: {
              controls: null,
              controlsTopEnd: null,
              controlsBottomStart: null,
              status: null,
              attribution: null,
            },
          },
        ],
        { see: regions },
      );
      expect(react.seen).toEqual([
        [
          ["Map", []],
          ["Map top corner controls", ["Exit", "Info"]],
          ["Map controls", ["Locate"]],
          ["Map corner controls", ["Language", "Zoom"]],
        ],
        [
          ["Karte", []],
          ["Obere Kartensteuerung", ["Info"]],
          ["Kartensteuerung", ["Locate"]],
          ["Weitere Kartensteuerung", ["Language"]],
        ],
        [["Karte", []]],
      ]);
      expect(vue).toEqual(react);
    },
  );

  it("puts the map in its region, and names the panel for what it holds", async () => {
    const { react, vue } = await shellBoth({
      props: { mapLabel: "Level one map", panelLabel: "Selected place" },
      slots: {
        map: [element("canvas", { "data-testid": "renderer" })],
        controls: [button("Focus")],
        panel: [element("div", {}, ["Place details"])],
      },
    });
    expect(
      $('section[aria-label="Level one map"] canvas'),
      "the map is not in its region",
    ).toBeTruthy();
    expect(panel().getAttribute("aria-label")).toBe("Selected place");
    expect(vue).toEqual(react);
  });

  it(
    "says the map's status, then its error, in live regions mounted empty before them",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const held: Record<string, Element> = {};
      const { react, vue } = await shellBoth(
        {
          props: { mapStatus: "ready" },
          slots: { map, mapStatusContent: ["Loading the map"] },
        },
        [
          { props: { mapStatus: "loading" } },
          {
            props: { mapStatus: "error" },
            slots: { mapStatusContent: ["The map could not load"] },
          },
          // The same words again, after a pause: the slot's nodes are drawn
          // anew in the region they left.
          { props: { mapStatus: "ready" } },
          { props: { mapStatus: "error" } },
        ],
        {
          reset: () => {
            delete held.status;
            delete held.alert;
          },
          see: () =>
            ["status", "alert"].map((role) => {
              const region = $(`[role="${role}"]`)!;
              held[role] ??= region;
              return [
                region === held[role],
                region.getAttribute("aria-live"),
                region.textContent,
              ];
            }),
        },
      );
      const quiet = (words = "") => [true, "polite", words];
      const alarm = (words = "") => [true, "assertive", words];
      expect(react.seen).toEqual([
        [quiet(), alarm()],
        [quiet("Loading the map"), alarm()],
        [quiet(), alarm("The map could not load")],
        [quiet(), alarm()],
        [quiet(), alarm("The map could not load")],
      ]);
      expect(vue).toEqual(react);
    },
  );

  it("keeps Tab's order: the top corners before the column drawn below them", async () => {
    const { react, vue } = await shellBoth(
      {
        slots: {
          map,
          controls: [button("Locate", box(48, 100))],
          controlsTopStart: [button("Exit Main Mall", box(160, 48))],
          controlsTopEnd: [button("Info", box(48, 48))],
          controlsBottomEnd: [button("Zoom", box(48, 48))],
        },
      },
      [],
      {
        see: () => [
          [...document.querySelectorAll("button")].map((b) => b.textContent),
          $('[aria-label="Map controls"]')!.style.top,
        ],
      },
    );
    expect(react.seen).toEqual([
      [["Exit Main Mall", "Info", "Locate", "Zoom"], "80px"],
    ]);
    expect(vue).toEqual(react);
  });
});

describe("its sheet", () => {
  const sheet = (
    props: Record<string, unknown> = {},
    slots: Shell["slots"] = {},
  ): Shell => ({
    props: { panelPresentation: "bottom", panelLabel: "Places", ...props },
    slots: { map, panel: [element("p", {}, ["Places"])], ...slots },
  });
  const search = { panelHeader: [button("Search places")] };
  const scroller = () => $("[data-kozmos-scroller]")!;
  const property = (node: HTMLElement | null, name: string) =>
    node?.style.getPropertyValue(name);

  it.each([
    ["medium by default", {}, ["324px", "276px", "Half height", "1", "2"]],
    ["collapsed", { panelDetent: "collapsed" }, ["120px", "480px"]],
    ["large", { panelDetent: "large" }, ["564px", "36px"]],
    ["one fraction, with no grip", { panelFraction: 0.3 }, ["180px", "420px"]],
    [
      "a height the app starts it at",
      {
        panelDetents: ["collapsed", { height: 200 }, "large"],
        defaultPanelDetent: { height: 200 },
      },
      ["200px", "400px"],
    ],
    [
      "the middle one, of some without medium",
      { panelDetents: ["collapsed", { fraction: 0.4 }, "large"] },
      ["240px", "360px"],
    ],
  ])("rests at %s", async (_, props, expected) => {
    phone();
    const { react, vue } = await shellBoth(sheet(props), [], {
      see: () => {
        const handle = $('[role="slider"]');
        return [
          panel().style.height,
          panel().style.top,
          handle?.getAttribute("aria-valuetext"),
          handle?.getAttribute("aria-valuenow"),
          handle?.getAttribute("aria-valuemax"),
        ];
      },
    });
    expect((react.seen[0] as unknown[]).slice(0, expected.length)).toEqual(
      expected,
    );
    if ("panelFraction" in props)
      expect((react.seen[0] as unknown[])[2]).toBeUndefined();
    expect(vue).toEqual(react);
  });

  const grip = "calc(var(--primitives-layout-spacing-200) * 1px)";
  const clear = "calc((24px - var(--primitives-layout-spacing-200) * 1px) / 2)";
  it.each([
    ["under the grip", {}, {}, grip, clear],
    ["with no grip", { panelFraction: 0.3 }, {}, "1rem", "0px"],
    ["under a header", {}, search, "1rem", "0px"],
    ["in a side panel", { panelPresentation: "side" }, {}, "1rem", "0px"],
  ])(
    "tells its content what it leaves above it %s (GAP-083)",
    async (_, props, slots, inset, clearance) => {
      phone();
      const { react, vue } = await shellBoth(sheet(props, slots), [], {
        see: () => [
          property(scroller(), "--kozmos-panel-inset-top"),
          property(scroller(), "--kozmos-panel-clearance-top"),
        ],
      });
      expect(react.seen).toEqual([[inset, clearance]]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "paints one surface, solid or glass, and tells its header and content to paint none (decision 43)",
    { timeout: STEPS_TIMEOUT },
    async () => {
      phone();
      const { react, vue } = await shellBoth(
        sheet({}, search),
        [
          { props: { panelSurface: "glass" } },
          { props: { panelPresentation: "side" } },
          { props: { panelSurface: "solid" } },
        ],
        {
          see: () => [
            ["solid", "glass"].filter((surface) =>
              panel().classList.contains(`kozmos-surface-${surface}`),
            ),
            panel().dataset.slot,
            property(scroller(), "--kozmos-panel-part-fill"),
            property(
              $("[data-kozmos-panel-header]"),
              "--kozmos-panel-part-fill",
            ),
            property(panel(), "--kozmos-panel-part-fill"),
          ],
        },
      );
      const fills = ["map-shell-panel", "transparent", "transparent", ""];
      expect(react.seen).toEqual(
        ["solid", "glass", "glass", "solid"].map((surface) => [
          [surface],
          ...fills,
        ]),
      );
      expect(vue).toEqual(react);
    },
  );

  it(
    "scrolls its content only at the largest detent, and sideways drags on its header stay the header's",
    { timeout: STEPS_TIMEOUT },
    async () => {
      phone();
      const { react, vue } = await shellBoth(
        sheet({ panelDetent: "medium" }, search),
        [{ props: { panelDetent: "large" } }],
        {
          see: () => [
            scroller().style.overflowY,
            scroller().style.touchAction,
            $("[data-kozmos-panel-header]")!.style.touchAction,
            $("[data-kozmos-panel-header]")!.style.paddingTop,
          ],
        },
      );
      expect(react.seen).toEqual([
        ["hidden", "none", "pan-x", clear],
        ["auto", "pan-y", "pan-x", clear],
      ]);
      expect(vue).toEqual(react);
    },
  );

  it("draws its header under the grip and outside what scrolls", async () => {
    phone();
    const { react, vue } = await shellBoth(sheet({}, search), [], {
      see: () =>
        [...panel().children].map((child) =>
          child.getAttribute("role") === "slider"
            ? "grip"
            : child.hasAttribute("data-kozmos-panel-header")
              ? `header: ${child.textContent}`
              : `content: ${child.textContent}`,
        ),
    });
    expect(react.seen).toEqual([
      ["grip", "header: Search places", "content: Places"],
    ]);
    expect(vue).toEqual(react);
  });

  it.each([
    // 120 of content, 56 of header, 16 of grip.
    ["its content", { panelSizing: "content" }, {}, "120px"],
    ["its header too", { panelSizing: "content" }, search, "176px"],
    [
      "its grip too, where it offers another detent",
      { panelDetents: ["content", "large"], panelDetent: "content" },
      search,
      "192px",
    ],
    // The handle is drawn only once the frame is known to be a phone's, a
    // draw after the shell first measured itself: its row is read then.
    [
      "its grip too, drawn once the frame is measured",
      {
        panelPresentation: "auto",
        panelDetents: ["content", "large"],
        panelDetent: "content",
      },
      search,
      "192px",
    ],
  ])("fits %s", async (_, props, slots, height) => {
    // Nothing else has it measured again: a page's change does, a moment
    // later, and would hide what the first draws read wrong.
    vi.stubGlobal(
      "MutationObserver",
      class {
        observe() {}
        disconnect() {}
        takeRecords() {
          return [];
        }
      },
    );
    layOut({
      clientWidth: () => 390,
      clientHeight: () => 600,
      scrollHeight: () => 120,
      offsetHeight: (node) =>
        node.hasAttribute("data-kozmos-panel-header")
          ? 56
          : node.classList.contains("kozmos-map-sheet-handle")
            ? 16
            : 0,
    });
    const { react, vue } = await shellBoth(sheet(props, slots), [], {
      see: () => panel().style.height,
    });
    expect(react.seen).toEqual([height]);
    expect(vue).toEqual(react);
  });

  it.each([
    ["medium", true],
    ["large", false],
    ["collapsed", false],
  ] as const)(
    "at %s, holds a taller part's buttons at its edge: %s",
    async (panelDetent, holds) => {
      layOut({
        clientWidth: () => 390,
        clientHeight: () => 600,
        scrollHeight: () => 400,
      });
      const { react, vue } = await shellBoth(
        sheet({ panelDetent, deviceSafeAreaInsets: { bottom: 34 } }),
        [],
        {
          see: () => [
            scroller().hasAttribute("data-holds-actions"),
            property(scroller(), "--kozmos-panel-safe-bottom"),
          ],
        },
      );
      expect(react.seen).toEqual([[holds, holds ? "34px" : ""]]);
      expect(vue).toEqual(react);
    },
  );

  it("rests collapsed on its peek anchor", async () => {
    phone();
    // The anchor's bottom edge is 200 from the sheet's top.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const bottom = this.hasAttribute("data-kozmos-peek-anchor") ? 200 : 0;
        return { top: 0, bottom, height: bottom } as DOMRect;
      },
    );
    const { react, vue } = await shellBoth(
      sheet(
        { defaultPanelDetent: "collapsed" },
        {
          panel: [
            element("p", {}, ["Starbucks"]),
            element("div", { "data-kozmos-peek-anchor": "" }, ["Go"]),
          ],
        },
      ),
      [],
      { see: () => panel().style.height },
    );
    expect(parseFloat(react.seen[0] as string)).toBeGreaterThan(200);
    expect(vue).toEqual(react);
  });
});

describe("what covers the map", () => {
  beforeEach(phone);
  const corners = {
    map,
    controlsTopStart: [button("Exit Main Mall", box(160, 48))],
    controlsTopEnd: [button("Info", box(48, 48))],
    status: [
      element("div", { role: "status", ...box(200, 48) }, ["Route updated"]),
    ],
  };
  const slot = () => $("[data-kozmos-map-status]")!;

  it("tells the corners and the status, and pads no camera for them unless asked", async () => {
    const { react, vue } = await shellBoth({ slots: corners }, [
      { props: { controlsPadCamera: true } },
    ]);
    const layouts = react.calls
      .filter(([name]) => name === "layoutChange")
      .map(([, value]) => value as AdaptiveMapLayoutSnapshot);
    expect(layouts.at(1)!.occlusions).toEqual([
      { kind: "controls", bounds: { x: 16, y: 16, width: 358, height: 48 } },
      { kind: "status", bounds: { x: 16, y: 536, width: 358, height: 48 } },
    ]);
    const none = { top: 0, right: 0, bottom: 0, left: 0 };
    expect(layouts.at(1)!.collisionInsets).toEqual(none);
    expect(layouts.at(-1)!.collisionInsets).toEqual({ ...none, top: 64 });
    expect(vue).toEqual(react);
  });

  it("keeps the status between the bottom corners, and hides it, still said, where they leave no room (GAP-338)", async () => {
    const { react, vue } = await shellBoth(
      {
        slots: {
          ...corners,
          controlsBottomStart: [button("Step-free", box(48, 48))],
          controlsBottomEnd: [button("Level", box(48, 48))],
        },
      },
      [
        {
          slots: { controlsBottomStart: [button("Step-free", box(150, 48))] },
        },
        // The corners are observed for their sizes: here the window's own
        // resize has them read again.
        () => void window.dispatchEvent(new Event("resize")),
      ],
      {
        see: () => [
          slot().style.clipPath,
          slot().hasAttribute("hidden"),
          slot().textContent,
        ],
      },
    );
    expect(react.seen[0]).toEqual(["", false, "Route updated"]);
    expect(last(react)).toMatchObject({
      seen: ["inset(50%)", false, "Route updated"],
    });
    expect(
      last(react).layout!.occlusions.some(({ kind }) => kind === "status"),
    ).toBe(false);
    expect(vue).toEqual(react);
  });

  it("keeps the credits at the bottom: a status and the corners are drawn over them, and stand where they would without them (decision 296)", async () => {
    const { status, ...rest } = corners;
    const { react, vue } = await shellBoth(
      {
        slots: {
          ...rest,
          attribution: [element("div", box(200, 20), ["© Example"])],
          controlsBottomStart: [button("Step-free", box(48, 48))],
          controlsBottomEnd: [button("Level", box(48, 48))],
        },
      },
      [
        { slots: { status } },
        {
          slots: { controlsBottomStart: [button("Step-free", box(150, 48))] },
        },
        () => void window.dispatchEvent(new Event("resize")),
      ],
      {
        see: () =>
          ["attribution", "map-status", "bottom-controls"].map((name) => {
            const slot = $(`[data-kozmos-${name}]`);
            return (
              slot && [slot.style.bottom, slot.className.match(/z-\d+/)?.[0]]
            );
          }),
      },
    );
    expect(react.seen[0]).toEqual([["16px", "z-20"], null, ["16px", "z-30"]]);
    const over = [
      ["16px", "z-20"],
      ["16px", "z-30"],
      ["16px", "z-30"],
    ];
    expect(react.seen[1]).toEqual(over);
    expect(last(react).seen).toEqual(over);
    expect(vue).toEqual(react);
  });

  it.each([
    [
      "keeps everything out of what the app excludes",
      { safeAreaInsets: { bottom: 100, left: 20 } },
    ],
    [
      "keeps the chrome out of the device's safe areas, the map under them (GAP-077)",
      { deviceSafeAreaInsets: { top: 59, bottom: 34, left: 0, right: 0 } },
    ],
    [
      "pads the camera by at least what the app says",
      { collisionInsets: { top: 90, bottom: 400 } },
    ],
    [
      "pads it for the bottom corners when asked",
      { bottomControlsPadCamera: true, panelPresentation: "side" },
    ],
    [
      "stands its panel at the start, and keeps to one side of a hinge",
      {
        panelPlacement: "start",
        usableRegions: [
          { x: 0, y: 0, width: 180, height: 600 },
          { x: 210, y: 0, width: 180, height: 600 },
        ],
      },
    ],
  ])("%s", async (_, props) => {
    const shell: Shell = {
      slots: {
        ...corners,
        panel: [element("p", {}, ["Places"])],
        controlsBottomEnd: [button("Level", box(48, 48))],
        attribution: [element("div", box(200, 20), ["© Example"])],
      },
    };
    const { react, vue } = await shellBoth(shell, [{ props }]);
    // The prop did something, or the two would agree on nothing.
    expect(react.pages[1]).not.toEqual(react.pages[0]);
    expect(vue).toEqual(react);
  });
});

describe("the side its panel opens at (decision 297)", () => {
  beforeEach(() =>
    layOut({ clientWidth: () => 1024, clientHeight: () => 600 }),
  );
  it.each([
    ["the start when none is asked for: the left", "ltr", {}, "16px"],
    ["the start in a right-to-left page: the right", "rtl", {}, "592px"],
    ["the end when asked for", "ltr", { panelPlacement: "end" }, "592px"],
    [
      "the end in a right-to-left page",
      "rtl",
      { panelPlacement: "end" },
      "16px",
    ],
  ] as const)("is %s", async (_, direction, props, left) => {
    const { react, vue } = await shellBoth(
      {
        props: { ...props, style: { direction } },
        slots: { map, panel: [element("p", {}, ["Places"])] },
      },
      [],
      { see: () => [panel().style.left, panel().style.width] },
    );
    expect(last(vue).seen).toEqual([left, "416px"]);
    expect(vue).toEqual(react);
  });
});

describe("what kind of screen it is on", () => {
  afterEach(() => vi.unstubAllGlobals());
  // The stories' screens, On a phone to On a tablet on its side: the shell's
  // own box, whatever the window's, and whether the main pointer is a finger,
  // which a browser with no matchMedia does not say.
  it.each([
    [390, 760, true, "phone", "bottom"],
    [874, 402, true, "phone", "bottom"],
    [669, 951, undefined, "tablet", "bottom"],
    [834, 1210, true, "tablet", "bottom"],
    [1210, 834, true, "tablet", "bottom"],
    [1210, 834, false, "desktop", "side"],
    [1210, 834, undefined, "desktop", "side"],
    [1600, 900, true, "desktop", "side"],
  ])(
    "tells %s by %s, by finger %s, as a %s, its panel at the %s",
    async (width, height, finger, screen, presentation) => {
      vi.stubGlobal(
        "matchMedia",
        finger === undefined
          ? undefined
          : (media: string) =>
              Object.assign(new EventTarget(), {
                matches:
                  finger && media === "(hover: none) and (pointer: coarse)",
              }),
      );
      layOut({ clientWidth: () => width, clientHeight: () => height });
      const { react, vue } = await shellBoth({
        slots: { map, panel: [element("p", {}, ["Places"])] },
      });
      expect(last(react).layout).toMatchObject({ screen, presentation });
      expect(react.pages[0]).toContain(`data-map-screen="${screen}"`);
      expect(vue).toEqual(react);
    },
  );

  // Decisions 339 and 353: a kiosk says so by its density. Its one card stands
  // at the map's foot whatever the screen's size, and what the shell tells is
  // in the map's own pixels, 1.8 to one of the shell's.
  it.each([
    [1067, 600, 760, 376],
    [600, 1067, 402, 640.2],
  ])(
    "is a kiosk's in a kiosk's scope, %s by %s of its own pixels, its card %s by %s",
    async (width, height, cardWidth, cardHeight) => {
      Object.defineProperty(HTMLElement.prototype, "currentCSSZoom", {
        configurable: true,
        get: () => 1.8,
      });
      try {
        layOut({
          clientWidth: () => width,
          clientHeight: () => height,
          offsetHeight: (node) => said(node, "h"),
          offsetWidth: (node) => said(node, "w"),
        });
        const { react, vue } = await shellBoth(
          {
            slots: {
              map,
              panel: [element("p", box(320, 120), ["Places"])],
            },
          },
          [],
          { kiosk: true },
        );
        expect(last(react).layout).toMatchObject({
          screen: "kiosk",
          presentation: "bottom",
        });
        // Three fifths of the map's height at most, and never under 376.
        const card = last(react).layout!.panelBounds!;
        expect(card.width).toBeCloseTo(cardWidth * 1.8);
        expect(card.height).toBeCloseTo(cardHeight * 1.8);
        expect(card.x + card.width / 2).toBeCloseTo((width * 1.8) / 2);
        expect(react.pages[0]).toContain('data-map-screen="kiosk"');
        expect(react.pages[0]).not.toContain('role="separator"');
        expect(vue).toEqual(react);
      } finally {
        delete (HTMLElement.prototype as { currentCSSZoom?: number })
          .currentCSSZoom;
      }
    },
  );
});

describe("its attributes and listeners", () => {
  beforeEach(phone);
  it("lands an app's class, style, attributes and listeners on its box, after its own", async () => {
    const pressed: string[] = [];
    const read = () => {
      const root = $("[data-map-status]")!;
      root.click();
      return [
        root.classList.contains("app-map"),
        root.id,
        root.style.minHeight,
        root.style.getPropertyValue("--kozmos-map-inset-bottom"),
        root.dataset.kozmosDensity,
        [...pressed],
      ];
    };
    const style = { minHeight: "20rem" };
    await mountReact(
      e(KozmosReact.AdaptiveMapShell, {
        map: e("div"),
        className: "app-map",
        id: "venue",
        style,
        onClick: () => void pressed.push("react"),
      } as React.ComponentProps<typeof KozmosReact.AdaptiveMapShell>),
    );
    const react = read();
    pressed.length = 0;
    await mountVue(() =>
      h(
        KozmosAdaptiveMapShell,
        {
          class: "app-map",
          id: "venue",
          style,
          onClick: () => void pressed.push("react"),
        },
        { map: () => [h("div")] },
      ),
    );
    expect(react).toEqual([true, "venue", "20rem", "0px", "touch", ["react"]]);
    expect(read()).toEqual(react);
  });
});

describe("its events and its model", () => {
  beforeEach(phone);
  const key = (name: string) =>
    void $('[role="slider"]')!.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: name,
        bubbles: true,
        cancelable: true,
      }),
    );

  it("asks for a detent through v-model:panelDetent, and tells its layout and the camera's padding", async () => {
    const heard: [string, unknown][] = [];
    const detent = ref<PanelDetent>("medium");
    await mountVue(() =>
      h(
        KozmosAdaptiveMapShell,
        {
          panelPresentation: "bottom",
          panelDetent: detent.value,
          "onUpdate:panelDetent": (next: PanelDetent) => {
            heard.push(["update:panelDetent", next]);
            detent.value = next;
          },
          onLayoutChange: (layout: AdaptiveMapLayoutSnapshot) =>
            void heard.push(["layoutChange", layout.panelBounds?.height]),
          onCollisionInsetsChange: (insets: { bottom: number }) =>
            void heard.push(["collisionInsetsChange", insets.bottom]),
        },
        { map: () => [h("div")], panel: () => [h("p", "Places")] },
      ),
    );
    heard.length = 0;
    key("ArrowUp");
    await nextTick();
    expect(detent.value).toBe("large");
    expect(panel().style.height).toBe("564px");
    await settle();
    expect(heard).toEqual([
      ["update:panelDetent", "large"],
      ["layoutChange", 564],
      ["collisionInsetsChange", 564],
    ]);
  });
});

describe("the detents' rules React exports", () => {
  const measures = { contentHeight: 200, peekBottom: 150 };
  const offered: PanelDetent[] = [
    "large",
    "collapsed",
    { fraction: 0.4 },
    { height: 210 },
    "content",
    "medium",
  ];
  it("answers as React's do", () => {
    expect(anchoredCollapsedHeight(150, 600)).toBe(
      KozmosReact.anchoredCollapsedHeight(150, 600),
    );
    expect(offered.map((each) => panelDetentHeight(each, 600))).toEqual(
      offered.map((each) => KozmosReact.panelDetentHeight(each, 600)),
    );
    expect(panelDetentHeight("medium", 600)).toBe(324);
    expect(orderPanelDetents(offered, 600, measures)).toEqual(
      KozmosReact.orderPanelDetents(offered, 600, measures),
    );
    expect(nearestPanelDetent(offered, 330, 600, measures)).toBe("medium");
    expect(nearestPanelDetent(offered, 330, 600, measures)).toEqual(
      KozmosReact.nearestPanelDetent(offered, 330, 600, measures),
    );
    const drags = [
      { dx: 40, dy: 4, atLargestDetent: false, scrollTop: 0 },
      { dx: 0, dy: -40, atLargestDetent: true, scrollTop: 0 },
      { dx: 0, dy: 40, atLargestDetent: true, scrollTop: 30 },
      { dx: 0, dy: 40, atLargestDetent: true, scrollTop: 0 },
      { dx: 0, dy: -40, atLargestDetent: false, scrollTop: 0 },
    ];
    expect(drags.map((drag) => decidePanelDrag(drag))).toEqual([
      "content",
      "content",
      "content",
      "sheet",
      "sheet",
    ]);
    expect(drags.map((drag) => decidePanelDrag(drag))).toEqual(
      drags.map((drag) => KozmosReact.decidePanelDrag(drag)),
    );
    expect(offered.map((each) => panelDetentDescription(each))).toEqual(
      offered.map((each) => KozmosReact.panelDetentDescription(each)),
    );
    expect(panelDetentEquals({ height: 210 }, { height: 210 })).toBe(true);
    expect(
      KozmosReact.panelDetentEquals({ height: 210 }, { height: 210 }),
    ).toBe(true);
    expect(panelDetentEquals("medium", "large")).toBe(false);
  });
});
