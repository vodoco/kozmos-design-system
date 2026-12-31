// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h, type VNode } from "vue";
import {
  KozmosRouteProgressRail,
  type KozmosRouteProgressWaypoint,
} from "../../src/index";
import {
  e,
  serverBoth,
  settle,
  STEPS_TIMEOUT,
  unmountAll,
  useOverlayPage,
} from "./overlays";
import { FakeResizeObserver, layOut, observers, resized } from "./map-shell";
import { run, shared } from "./poi-results";

/**
 * What the stories parity check cannot draw from React's args (its route's
 * stories build on another's args, and Walking steps its position), and what
 * React's tests ask (RouteProgressRail.test.tsx, .route.test.tsx and
 * .walker.test.tsx): the disc between its ends, an unknown position never a
 * zero, each waypoint's words whatever is drawn, the waypoints there is room
 * for at the rail's width and its observer gone with the rail, the route's
 * next waypoint and points, the flow while the page is seen, and the figure
 * that walks only while the position moves.
 */
type Props = Record<string, unknown>;

const reactRail = (props: Props) =>
  e(KozmosReact.RouteProgressRail, props as never);
const vueRail = (props: Props): VNode =>
  h(KozmosRouteProgressRail, props as never);
const both = (props: Props) =>
  serverBoth(reactRail(props), () => vueRail(props));

const step: Props = { progress: 0.5, type: "left", label: "Step 2 of 4" };
const point = (
  id: string,
  position: number,
  type: KozmosRouteProgressWaypoint["type"],
  label: string,
): KozmosRouteProgressWaypoint => ({ id, position, type, label });
const escalator = point("escalator", 0.3, "escalator-up", "Escalator to 1");
const lift = point("lift", 0.6, "lift-up", "Lift to 2");
const ramp = point("ramp", 0.8, "ramp-up", "Ramp up");
const arrive = point("arrive", 1, "destination", "Gate 12");
const route: Props = {
  type: "walking",
  label: "Journey",
  progress: 0.1,
  activeLeg: { start: 0, end: 0.3 },
  waypoints: [escalator, lift, ramp, arrive],
};
const secondLeg: Props = {
  ...route,
  activeLeg: { start: 0.3, end: 0.6 },
  progress: 0.45,
};
const count = (html: string, what: string) => html.split(what).length - 1;

describe("KozmosRouteProgressRail draws what React's RouteProgressRail draws", () => {
  /** Each drawing, with something of React's that shows what it is for. */
  const drawings: Record<string, [Props, string]> = {
    "Start: the disc at the start": [
      { ...step, progress: 0 },
      'aria-valuenow="0"',
    ],
    "Arriving: a destination's symbol on it": [
      { ...step, progress: 0.84, type: "destination" },
      'aria-valuenow="84"',
    ],
    "a position past the end is the end": [
      { ...step, progress: 3 },
      'aria-valuenow="100"',
    ],
    "a position before the start is the start": [
      { ...step, progress: -1 },
      'aria-valuenow="0"',
    ],
    "Unknown: no disc, and the product's words": [
      { ...step, progress: null, valueText: "Position unavailable" },
      'aria-valuetext="Position unavailable"',
    ],
    "RightToLeft: placed by the reading direction": [
      { ...step, progress: 0.25, dir: "rtl" },
      "inset-inline-start",
    ],
    "Waypoints: every one described, the passed part drawn": [
      {
        ...step,
        progress: 0.2,
        showCompletedTrack: true,
        waypoints: [
          point("a", 0.5, "left", "Gallery entrance"),
          point("b", 0.5, "right", "Turn right into gallery"),
        ],
      },
      "Gallery entrance; Turn right into gallery",
    ],
    "leaves out a waypoint it cannot place, or name twice": [
      {
        ...step,
        waypoints: [
          lift,
          { ...ramp, id: "lift" },
          { ...escalator, position: 4 },
          { ...arrive, position: Number.NaN },
          { ...ramp, label: "" },
        ],
      },
      'role="progressbar"',
    ],
    "keeps the product's own description, first": [
      { ...step, "aria-describedby": "kozmos-note", waypoints: [lift] },
      "aria-describedby",
    ],
    "takes the product's attributes and style": [
      { ...step, id: "rail", "data-route": "one", style: { opacity: 0.5 } },
      "opacity:0.5",
    ],
    "the route form takes the product's style too": [
      { ...route, style: { opacity: 0.5 } },
      "opacity:0.5",
    ],
    "WalkingWithinLeg: the next waypoint, the rest as points": [
      route,
      "kozmos-route-track-point",
    ],
    "AtTransition: keeps the waypoint the visitor is at": [
      { ...route, progress: 0.3 },
      'data-waypoint-id="escalator"',
    ],
    "AfterTransition: a passed waypoint is gone": [
      secondLeg,
      'data-waypoint-id="lift"',
    ],
    "the product's next waypoint, among two at one place": [
      {
        ...route,
        activeWaypointId: "door",
        waypoints: [escalator, { ...escalator, id: "door", type: "enter" }],
      },
      'data-waypoint-id="door"',
    ],
    "ActiveLeg: a static section is an image, with no position": [
      {
        ...route,
        progress: null,
        positionMode: "static",
        valueText: "Entrance to elevator",
        appearance: "gradient",
      },
      'aria-label="Journey: Entrance to elevator"',
    ],
    "RoutePositionUnknown: no figure": [
      { ...route, progress: null, valueText: "Position unavailable" },
      'aria-valuetext="Position unavailable"',
    ],
    "a position outside its leg is unknown": [
      { ...route, progress: 0.8, motion: "directional" },
      'role="progressbar"',
    ],
    "a leg that ends before it starts paints nothing": [
      { ...route, activeLeg: { start: 0.6, end: 0.2 } },
      'role="progressbar"',
    ],
    "LiveStart: the figure at zero": [
      { ...route, progress: 0, motion: "directional" },
      'data-position="0"',
    ],
    "StepFree: the wheelchair, still": [
      { ...route, traveller: "wheelchair" },
      'data-traveller="wheelchair"',
    ],
    "GuidancePaused: no flow": [
      { ...route, motion: "none", appearance: "gradient" },
      'data-traveller="walking"',
    ],
  };
  for (const [name, [props, shows]] of Object.entries(drawings))
    it(name, async () => {
      const { react, vue } = await both(props);
      expect(react).toContain(shows);
      // An unknown position is never read as one.
      expect(react.includes("aria-valuenow")).toBe(
        /data-position=|route-progress-disc/.test(react),
      );
      expect(vue).toBe(react);
    });

  it("draws the figure's eight frames, the points ahead, and no destination on the bar", async () => {
    const { vue } = await both(route);
    expect(count(vue, 'class="kozmos-route-track-waypoint"')).toBe(1);
    expect(count(vue, 'class="kozmos-route-track-point"')).toBe(2);
    expect(vue).not.toContain('data-waypoint-id="arrive"');
    const strip = vue.slice(vue.indexOf("kozmos-route-track-walk-strip"));
    expect(count(strip, "<svg")).toBe(8);
  });

  it("keeps a class of the product's", async () => {
    for (const props of [step, route]) {
      const { react, vue } = await serverBoth(
        reactRail({ ...props, className: "mt-4" }),
        () => vueRail({ ...props, class: "mt-4" }),
      );
      expect(react).toMatch(/class="[^"]*mt-4/);
      expect(vue).toBe(react);
    }
  });
});

describe("KozmosRouteProgressRail does what React's does", () => {
  useOverlayPage();
  const size = { width: 0 };
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    layOut({ clientWidth: () => size.width });
  });
  afterEach(() => {
    unmountAll();
    observers.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** The rail in each framework, its props a step's to change. */
  const changing = (props: Props) => {
    const app = shared<Props>(props);
    return {
      app,
      draw: {
        react: () => () => reactRail(app.useReact()),
        vue: () => () => vueRail(app.vue()),
      },
    };
  };
  const drawnPoints = (page: string) =>
    [...page.matchAll(/data-waypoint-id="([^"]+)"/g)].map(([, id]) => id);

  it("draws the waypoints there is room for at its width, as it changes, and lets its observer go with the step form and with the rail", async () => {
    const watched: number[] = [];
    const { app, draw } = changing({
      ...step,
      progress: 0.1,
      waypoints: [
        lift,
        { ...lift, id: "beside", position: 0.66 },
        { ...ramp, id: "far", position: 0.9 },
      ],
    });
    const { react, vue } = await run(
      draw,
      [
        () => {
          watched.push(observers.size);
          size.width = 1200;
          resized();
        },
        () => {
          size.width = 60;
          resized();
        },
        () => app.set({ activeLeg: { start: 0, end: 0.6 } }),
        () => void watched.push(observers.size),
        () => app.set({ activeLeg: undefined }),
        () => void watched.push(observers.size),
      ],
      () => {
        app.reset();
        // What the framework before let go as its rail unmounted.
        watched.push(observers.size);
        size.width = 320;
      },
    );
    unmountAll();
    watched.push(observers.size);
    // Before, step form, route form, step form again: React's, then Vue's,
    // each starting from what the one before left.
    expect(watched).toEqual([0, 1, 0, 1, 0, 1, 0, 1, 0]);
    const seen = react.pages.map(drawnPoints);
    expect(seen[0]).toEqual(["lift", "far"]);
    expect(seen[1]).toEqual(["lift", "beside", "far"]);
    expect(seen[2].length).toBeLessThan(seen[0].length);
    expect(vue).toEqual(react);
  });

  it("never measures the route form", async () => {
    let most = 0;
    const { app, draw } = changing(route);
    const { react, vue } = await run(
      draw,
      [
        () => app.set({ progress: 0.2 }),
        () => void (most = Math.max(most, observers.size)),
      ],
      app.reset,
    );
    expect(most).toBe(0);
    expect(vue).toEqual(react);
  });

  it(
    "Walking: walks while the position moves, stands still a moment after, and stops at once when guidance pauses",
    async () => {
      const { app, draw } = changing({ ...route, motion: "directional" });
      const later = () =>
        new Promise<void>((resolve) => setTimeout(resolve, 1300));
      const { react, vue } = await run(
        draw,
        [
          () => app.set({ progress: 0.12 }),
          later,
          () => app.set({ progress: 0.14 }),
          () => app.set({ motion: "none" }),
          () => app.set({ motion: "directional" }),
          () => app.set({ progress: 0.16 }),
          () => app.set({ positionMode: "static" }),
          () => app.set({ positionMode: "live" }),
          () => app.set({ traveller: "wheelchair", progress: 0.18 }),
        ],
        app.reset,
      );
      const walks = react.pages.map((page) => page.includes("data-moving"));
      expect(walks).toEqual([
        false,
        true,
        false,
        true,
        false,
        false,
        true,
        false,
        false,
        false,
      ]);
      expect(vue).toEqual(react);
    },
    STEPS_TIMEOUT,
  );

  it("never walks with no motion asked for", async () => {
    const { app, draw } = changing(route);
    const { react, vue } = await run(
      draw,
      [() => app.set({ progress: 0.2 })],
      app.reset,
    );
    expect(react.pages[1]).toContain('data-position="0.2"');
    expect(react.pages[1]).not.toContain("data-moving");
    expect(vue).toEqual(react);
  });

  it("grows from the journey's start to the visitor, and never starts again at a transition", async () => {
    const { app, draw } = changing({ ...route, motion: "directional" });
    const { react, vue } = await run(
      draw,
      [() => app.set({ activeLeg: { start: 0.3, end: 1 }, progress: 0.6 })],
      app.reset,
    );
    expect(react.pages[1]).toContain("width:60%");
    expect(vue).toEqual(react);
  });

  it("stops the flow while the page is hidden, and leaves the visitor where they are", async () => {
    const seen = vi.spyOn(document, "visibilityState", "get");
    const turn = (state: DocumentVisibilityState) => async () => {
      seen.mockReturnValue(state);
      document.dispatchEvent(new Event("visibilitychange"));
      await settle();
    };
    const { draw } = changing({ ...route, motion: "directional" });
    const { react, vue } = await run(
      draw,
      [turn("hidden"), turn("visible")],
      () => seen.mockReturnValue("visible"),
    );
    expect(
      react.pages.map((page) => page.includes("progress-directional-flow")),
    ).toEqual([true, false, true]);
    expect(react.pages[1]).toContain('data-position="0.1"');
    expect(vue).toEqual(react);
  });

  it("lets a walk's timer go with the rail", async () => {
    const stop = vi.spyOn(window, "clearTimeout");
    const start = vi.spyOn(window, "setTimeout");
    /** The walk timers started and never cleared, once the rail is gone. */
    const left = async (framework: "react" | "vue") => {
      const { app, draw } = changing({ ...route, motion: "directional" });
      const heard = await run(
        {
          react: framework === "react" ? draw.react : () => () => e("i"),
          vue: framework === "vue" ? draw.vue : () => () => h("i"),
        },
        [() => app.set({ progress: 0.12 })],
        app.reset,
      );
      expect(heard[framework].pages[1]).toContain("data-moving");
      unmountAll();
      const timers = start.mock.calls
        .map(([, ms], i) => [ms, start.mock.results[i].value] as const)
        .filter(([ms]) => ms !== undefined && ms >= 1000);
      expect(timers.length).toBeGreaterThan(0);
      const cleared = stop.mock.calls.map(([id]) => id);
      start.mockClear();
      stop.mockClear();
      return timers.filter(([, id]) => !cleared.includes(id as never)).length;
    };
    expect(await left("react")).toBe(0);
    expect(await left("vue")).toBe(0);
  });
});
