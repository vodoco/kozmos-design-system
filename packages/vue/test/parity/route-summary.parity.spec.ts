// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { NavigationPointer01 as ReactPointer } from "@kozmos-ds/icons";
import { NavigationPointer01 as VuePointer } from "@kozmos-ds/icons/vue";
import { h, type VNode } from "vue";
import {
  KozmosAdaptiveMapShell,
  KozmosButton,
  KozmosRouteProgressRail,
  KozmosRouteSummary,
} from "../../src/index";
import { e, serverBoth, useOverlayPage } from "./overlays";
import { $, buttonNamed, run, shared } from "./poi-results";

/**
 * What the stories parity check cannot draw from React's args (its icon, its
 * progress and its actions are nodes, slots in Vue), and what React's tests
 * ask (RouteSummary.test.tsx and NavigationActions.test.tsx): the estimate
 * and its End, drawn only for an active route something listens to
 * (decision 314); the navigation layout with only what it is given; the
 * destination's status and photo; the actions after the progress; and no
 * button of it a form's submit. What the map shell hosts is
 * adaptive-map-shell-keys.parity.spec.ts's, with the real shell.
 */
type Props = Record<string, unknown>;
interface Nodes {
  transportModeIcon?: [React.ReactNode, () => VNode[]];
  progress?: [React.ReactNode, () => VNode[]];
  actions?: [React.ReactNode, () => VNode[]];
}

const noop = () => {};
const reactSummary = (props: Props, nodes: Nodes = {}) =>
  e(KozmosReact.RouteSummary, {
    ...props,
    ...Object.fromEntries(
      Object.entries(nodes).map(([name, [react]]) => [name, react]),
    ),
  } as never);
const vueSummary = (props: Props, nodes: Nodes = {}): VNode =>
  h(
    KozmosRouteSummary,
    props as never,
    Object.fromEntries(
      Object.entries(nodes).map(([name, [, vue]]) => [name, vue]),
    ) as never,
  );
const both = (props: Props, nodes: Nodes = {}) =>
  serverBoth(reactSummary(props, nodes), () => vueSummary(props, nodes));

const estimate: Props = { etaText: "12 min", distanceText: "1.8 km remaining" };
const gate: Props = {
  destination: "Gate 3",
  durationText: "4 min",
  distanceText: "201 m",
  arrivalText: "Arrive 12:58",
};
const listened: Props = { ...gate, onEndRoute: noop };
const icon: Nodes = {
  transportModeIcon: [
    e(ReactPointer, { className: "h-6 w-6" }),
    () => [h(VuePointer, { class: "h-6 w-6" })],
  ],
};
const step = { progress: 0.42, type: "left", label: "Step 2 of 4" } as const;
const rail: Nodes = {
  progress: [
    e(KozmosReact.RouteProgressRail, step),
    () => [h(KozmosRouteProgressRail, step)],
  ],
};
const steps: Nodes = {
  actions: [
    e(
      React.Fragment,
      null,
      e(
        KozmosReact.Button,
        { type: "button", variant: "outline", "aria-disabled": "true" },
        "Previous",
      ),
      e(KozmosReact.Button, { type: "button" }, "Next"),
    ),
    () => [
      h(
        KozmosButton,
        { type: "button", variant: "outline", "aria-disabled": "true" },
        () => "Previous",
      ),
      h(KozmosButton, { type: "button" }, () => "Next"),
    ],
  ],
};

/** The name of each button a page or a render draws, in order. */
const buttons = (html: string) =>
  html
    .split("<button")
    .slice(1)
    .map(
      (each) =>
        /^[^>]*aria-label="([^"]*)"/.exec(each)?.[1] ??
        /\n\s*"([^"]*)"/.exec(each)![1],
    );

describe("KozmosRouteSummary draws what React's RouteSummary draws", () => {
  /** Each drawing, with the buttons it draws. */
  const drawings: Record<string, [Props, Nodes, string[]]> = {
    "Navigation, given the estimate's props too: none is on its element": [
      { ...listened, ...estimate, state: "active", endRouteLabel: "End route" },
      {},
      ["End"],
    ],
    "Active: the estimate, with no End nothing listens for": [
      { ...estimate, state: "active" },
      icon,
      [],
    ],
    "ActiveWithEnd: End, named, where something listens": [
      { ...estimate, onEndRoute: noop },
      icon,
      ["End route"],
    ],
    "Preview: Start, and no End": [
      {
        ...estimate,
        state: "preview",
        onStartNavigation: noop,
        onEndRoute: noop,
      },
      icon,
      ["Start navigation"],
    ],
    "the preview with nothing listening has no button": [
      { ...estimate, state: "preview" },
      {},
      [],
    ],
    "the estimate takes the product's words, class, and attributes": [
      {
        ...estimate,
        endRouteLabel: "Route beenden",
        onEndRoute: noop,
        surface: "glass",
        id: "route",
        lang: "de",
      },
      {},
      ["Route beenden"],
    ],
    "Navigation_: the destination, End, the figures and the progress": [
      { ...listened, surface: "glass", destinationImage: "/logo.svg" },
      rail,
      ["End"],
    ],
    "takes its own End label": [
      { ...listened, endLabel: "Beenden" },
      {},
      ["Beenden"],
    ],
    "Hosted: no surface of its own, and no figures it was not given": [
      { destination: "Gate 3", presentation: "hosted", onEndRoute: noop },
      {},
      ["End"],
    ],
    "HostedWithImage: a figure of zero is drawn": [
      {
        destination: "Gate 3",
        presentation: "hosted",
        destinationImage: "/missing-destination-photo.png",
        durationText: "0 min",
        onEndRoute: noop,
      },
      {},
      ["End"],
    ],
    "NavigationSteps: the actions after the progress": [
      listened,
      { ...rail, ...steps },
      ["End", "Previous", "Next"],
    ],
    "RoutePreview: no End, its place's line, and the actions": [
      {
        destination: "Tessel Shoes",
        locationText: "Store · Level 1 · Harbour Point Mall",
        durationText: "3 min",
        surface: "glass",
      },
      steps,
      ["Previous", "Next"],
    ],
    "LiveStatusAvailable: the status under the name": [
      {
        ...listened,
        destinationStatus: { state: "available", label: "Available" },
      },
      rail,
      ["End"],
    ],
    "LiveStatusBusy: with the place's line after it": [
      {
        ...listened,
        locationText: "Level 2",
        destinationStatus: { state: "busy", label: "Busy" },
      },
      {},
      ["End"],
    ],
    LiveStatusUnknown: [
      {
        ...listened,
        destinationStatus: { state: "unknown", label: "Status unknown" },
      },
      {},
      ["End"],
    ],
    "LiveStatusStale: with its time": [
      {
        ...listened,
        destinationStatus: {
          state: "busy",
          label: "Busy",
          staleLabel: "As of 09:36",
        },
      },
      {},
      ["End"],
    ],
    LiveStatusOnGlass: [
      {
        ...listened,
        surface: "glass",
        destinationStatus: { state: "available", label: "Available" },
      },
      {},
      ["End"],
    ],
  };
  for (const presentation of ["standalone", "hosted"] as const)
    drawings[`A close in End's place, ${presentation} (decision 338)`] = [
      { ...gate, presentation, onClose: noop },
      {},
      ["Close directions"],
    ];
  drawings["End, and no close, where both are listened for"] = [
    { ...listened, onClose: noop, closeLabel: "Close" },
    {},
    ["End"],
  ];
  for (const [name, [props, nodes, named]] of Object.entries(drawings))
    it(name, async () => {
      const { react, vue } = await both(props, nodes);
      expect(buttons(react)).toEqual(named);
      expect(vue).toBe(react);
    });

  it("draws no actions row for actions that draw nothing", async () => {
    for (const nothing of [null, false] as const) {
      const { react, vue } = await both(listened, {
        actions: [nothing, () => [h(() => null)].slice(1)],
      });
      expect(react).not.toContain("kozmos-route-summary-actions");
      expect(vue).toBe(react);
    }
  });

  it("keeps a class of the product's in both layouts", async () => {
    for (const props of [estimate, listened]) {
      const { react, vue } = await serverBoth(
        reactSummary({ ...props, className: "mt-4 p-0" }),
        () => vueSummary({ ...props, class: "mt-4 p-0" }),
      );
      expect(react).toMatch(/class="[^"]*mt-4/);
      expect(vue).toBe(react);
    }
  });

  it("HostedSteps: in the shell's sheet, the panel's surface the one surface", async () => {
    const shell = {
      mapLabel: "Example map",
      panelLabel: "Directions",
      panelPresentation: "bottom",
      panelSizing: "content",
      panelSurface: "glass",
    } as const;
    const nodes = { ...rail, ...steps };
    const { react, vue } = await serverBoth(
      e(KozmosReact.AdaptiveMapShell, {
        ...shell,
        map: e("div"),
        panel: reactSummary(listened, nodes),
      }),
      () =>
        h(KozmosAdaptiveMapShell, shell, {
          map: () => [h("div")],
          panel: () => [vueSummary(listened, nodes)],
        }),
    );
    expect(react).toContain('data-presentation="hosted"');
    expect(vue).toBe(react);
  });
});

describe("KozmosRouteSummary does what React's does", () => {
  useOverlayPage();
  afterEach(() => vi.restoreAllMocks());

  it("endRoute and startNavigation fire as React's onEndRoute and onStartNavigation, once each, in each layout", async () => {
    const app = shared<Props>({ ...estimate });
    const { react, vue } = await run(
      {
        react: (on) => () =>
          reactSummary({
            ...app.useReact(),
            onEndRoute: () => on("end")(),
            onStartNavigation: () => on("start")(),
          }),
        vue: (on) => () =>
          h(KozmosRouteSummary, {
            ...app.vue(),
            onEndRoute: on("end"),
            onStartNavigation: on("start"),
          }),
      },
      [
        () => buttonNamed("End route").click(),
        () => app.set({ state: "preview" }),
        () => buttonNamed("Start navigation").click(),
        // React types the two layouts apart: neither takes the other's props.
        () =>
          app.set({
            destination: "Gate 3",
            etaText: undefined,
            state: undefined,
          }),
        () => buttonNamed("End").click(),
      ],
      app.reset,
    );
    expect(react.calls).toEqual([["end"], ["start"], ["end"]]);
    expect(vue).toEqual(react);
  });

  it("close fires as React's onClose, once, by its own label", async () => {
    const props = { ...gate, closeLabel: "Wegbeschreibung schließen" };
    const { react, vue } = await run(
      {
        react: (on) => () =>
          reactSummary({ ...props, onClose: () => on("close")() }),
        vue: (on) => () =>
          h(KozmosRouteSummary, { ...props, onClose: on("close") }),
      },
      [() => buttonNamed(props.closeLabel).click()],
    );
    expect(react.calls).toEqual([["close"]]);
    expect(vue).toEqual(react);
  });

  it.each([
    ["the estimate", estimate, "End route"],
    ["the navigation layout", gate, "End"],
  ])("%s draws End while something listens for it", async (_, props, name) => {
    const app = shared({ canEnd: false });
    const { react, vue } = await run(
      {
        react: () => () =>
          reactSummary({
            ...props,
            onEndRoute: app.useReact().canEnd ? noop : undefined,
          }),
        vue: () => () =>
          vueSummary({
            ...props,
            ...(app.vue().canEnd ? { onEndRoute: noop } : {}),
          }),
      },
      [() => app.set({ canEnd: true }), () => app.set({ canEnd: false })],
      app.reset,
    );
    expect(react.pages.map(buttons)).toEqual([[], [name], []]);
    expect(vue.pages).toEqual(react.pages);
  });

  it("never submits a form it is in, whichever of its buttons is pressed", async () => {
    for (const [props, nodes] of [
      [estimate, {}],
      [{ ...estimate, state: "preview", onStartNavigation: noop }, {}],
      [gate, steps],
    ] as [Props, Nodes][]) {
      const all = { ...props, onEndRoute: noop };
      const { react, vue } = await run(
        {
          react: (on) => () =>
            e(
              "form",
              { onSubmit: on("submit") as never },
              reactSummary(all, nodes),
            ),
          vue: (on) => () =>
            h("form", { onSubmit: on("submit") }, [vueSummary(all, nodes)]),
        },
        [
          () =>
            document.querySelectorAll("button").forEach((each) => each.click()),
        ],
      );
      expect(buttons(react.pages[0]).length).toBeGreaterThan(0);
      expect(react.calls).toEqual([]);
      expect(vue).toEqual(react);
    }
  });

  it("draws a mark where the photo fails, and tries the next photo", async () => {
    const app = shared({ destinationImage: "/missing.png" });
    const { react, vue } = await run(
      {
        react: () => () => reactSummary({ ...listened, ...app.useReact() }),
        vue: () => () => vueSummary({ ...listened, ...app.vue() }),
      },
      [
        () => void $("img").dispatchEvent(new Event("error")),
        () => app.set({ destinationImage: "/gate-4.png" }),
      ],
      app.reset,
    );
    expect(react.pages.map((page) => page.includes("<img"))).toEqual([
      true,
      false,
      true,
    ]);
    expect(react.pages[1]).toContain('data-destination-media="fallback"');
    expect(vue.pages).toEqual(react.pages);
  });

  it("draws the mark for a photo that failed before the page could hear it", async () => {
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(
      true,
    );
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(
      0,
    );
    const props = { ...listened, destinationImage: "/missing.png" };
    const { react, vue } = await run({
      react: () => () => reactSummary(props),
      vue: () => () => vueSummary(props),
    });
    expect(react.pages[0]).toContain('data-destination-media="fallback"');
    expect(vue.pages).toEqual(react.pages);
  });
});
