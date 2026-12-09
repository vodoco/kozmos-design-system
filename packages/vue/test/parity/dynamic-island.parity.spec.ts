// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { ArrowRight, NavigationPointer01 } from "@kozmos-ds/icons";
import {
  ArrowRight as VueArrowRight,
  NavigationPointer01 as VueNavigationPointer01,
} from "@kozmos-ds/icons/vue";
import { h, nextTick, ref } from "vue";
import { KozmosThemeProvider, KozmosDynamicIsland } from "../../src/index";
import {
  body,
  mountReact,
  mountVue,
  settle,
  STEPS_TIMEOUT,
  unmountAll,
  useOverlayPage,
} from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";

/**
 * What the stories parity check cannot draw from React's args, drawn in
 * both: React's three stories give the island its content as JSX args.
 * Then the edges React's tests cover (DynamicIsland.test.tsx): each state
 * with every slot given, where an app's attributes, class and style land,
 * and that the state's size holds over a caller's style. Then, mounted,
 * what a server render cannot show: the first state is drawn still, each of
 * the six moves draws the new state with `data-motion`, and a layer that
 * leaves stays drawn, closed, until its animation ends, and goes at once
 * when it has none (reduced motion), in Radix's Presence and Reka's alike.
 * DynamicIsland announces nothing and reports no event in either.
 */
type State = "compact" | "expanded" | "minimal";
const STATES: State[] = ["compact", "expanded", "minimal"];

const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const island = (
  props: Record<string, unknown>,
  slots: Record<string, (Drawn | string)[]>,
  vueProps?: Record<string, unknown>,
) =>
  slotted(
    KozmosReact.DynamicIsland,
    KozmosDynamicIsland,
    props,
    slots,
    vueProps,
  );
const navigation = (props: Record<string, unknown>): Drawn => {
  const { className, ...rest } = props;
  return {
    react: NavigationPointer01,
    vue: VueNavigationPointer01,
    props,
    vueProps: { ...rest, class: className },
  };
};
const arrowRight = (props: Record<string, unknown>): Drawn => {
  const { className, ...rest } = props;
  return {
    react: ArrowRight,
    vue: VueArrowRight,
    props,
    vueProps: { ...rest, class: className },
  };
};
const both = (tree: Drawn) => renderBoth(inTheme(tree));

describe("KozmosDynamicIsland draws what React's DynamicIsland draws", () => {
  it("Compact: draws what React's story draws", async () => {
    const { react, vue } = await both(
      island(
        { islandState: "compact" },
        {
          compactLeading: [
            navigation({ "aria-hidden": "true", className: "h-4 w-4" }),
          ],
          compactTrailing: [
            element("span", { className: "text-xs font-semibold" }, ["1.2 km"]),
          ],
        },
      ),
    );
    expect(react).toContain("kozmos-dynamic-island-compact");
    expect(vue).toBe(react);
  });

  it("Expanded: draws what React's story draws", async () => {
    const { react, vue } = await both(
      island(
        { islandState: "expanded" },
        {
          expandedContent: [
            element(
              "div",
              { className: "flex h-full flex-col justify-center gap-2" },
              [
                element(
                  "span",
                  { className: "text-xs font-semibold uppercase" },
                  ["Next turn"],
                ),
                element("span", { className: "text-xl font-semibold" }, [
                  "Turn right on Main St",
                ]),
              ],
            ),
          ],
        },
      ),
    );
    expect(react).toContain("Turn right on Main St");
    expect(vue).toBe(react);
  });

  it("Minimal: draws what React's story draws", async () => {
    const { react, vue } = await both(
      island(
        { islandState: "minimal" },
        {
          minimalContent: [
            navigation({
              role: "img",
              "aria-label": "Navigation in progress (demo)",
              className: "h-5 w-5",
            }),
          ],
        },
      ),
    );
    expect(react).toContain('aria-label="Navigation in progress (demo)"');
    expect(vue).toBe(react);
  });

  it("ExpandedRegions: draws what React's story draws", async () => {
    const { react, vue } = await both(
      island(
        { islandState: "expanded" },
        {
          expandedLeading: [
            navigation({ "aria-hidden": "true", className: "h-5 w-5" }),
          ],
          expandedTrailing: [
            element("span", { className: "text-xs font-semibold" }, ["4 min"]),
          ],
          expandedCenter: [
            element("span", { className: "text-xl font-semibold" }, [
              "Turn right on Main St",
            ]),
          ],
          expandedBottom: [
            element("span", { className: "text-xs" }, [
              "Then the lifts to Gate B12",
            ]),
          ],
        },
      ),
    );
    expect(react).toContain("kozmos-dynamic-island-region-row");
    expect(react).toContain("kozmos-dynamic-island-region-bottom");
    expect(vue).toBe(react);
  });

  it("MinimalOval: draws what React's story draws", async () => {
    const { react, vue } = await both(
      island(
        { islandState: "minimal" },
        {
          minimalContent: [
            element(
              "span",
              {
                role: "img",
                "aria-label": "Turn right ahead (demo)",
                className: "flex items-center gap-2",
              },
              [
                navigation({ "aria-hidden": "true", className: "h-4 w-4" }),
                arrowRight({ "aria-hidden": "true", className: "h-4 w-4" }),
              ],
            ),
          ],
        },
      ),
    );
    expect(react).toContain("kozmos-dynamic-island-minimal-content");
    expect(vue).toBe(react);
  });

  it.each([
    [
      "the top row alone",
      { expandedLeading: ["Gate"], expandedTrailing: ["4 min"] },
    ],
    ["a trailing region alone", { expandedTrailing: ["4 min"] }],
    [
      "center and bottom",
      { expandedCenter: ["Turn"], expandedBottom: ["Then"] },
    ],
    [
      "regions and free-form content",
      { expandedCenter: ["Turn"], expandedContent: ["Free"] },
    ],
  ] as const)(
    "expanded with %s: the regions React's draws",
    async (_, slots) => {
      const { react, vue } = await both(
        island({ islandState: "expanded" }, slots as Record<string, string[]>),
      );
      expect(react).toContain("kozmos-dynamic-island-regions");
      expect(react).not.toContain("Free");
      expect(vue).toBe(react);
    },
  );

  it("draws what React's DynamicIsland draws", async () => {
    const { react, vue } = await both(island({}, {}));
    expect(react).toContain("width:240px");
    expect(vue).toBe(react);
  });

  it.each(STATES)(
    "%s, every slot given: only its own layer, at its size",
    async (islandState) => {
      const { react, vue } = await both(
        island(
          { islandState },
          {
            compactLeading: ["Lead"],
            compactTrailing: ["Trail"],
            expandedContent: ["Expanded words"],
            minimalContent: ["Min"],
          },
        ),
      );
      expect(react).toContain(`kozmos-dynamic-island-${islandState}`);
      expect(react.match(/kozmos-dynamic-island-layer/g)).toHaveLength(1);
      expect(vue).toBe(react);
    },
  );

  it("lands an app's attributes, class and style on the island, its size held", async () => {
    const attributes = {
      id: "island",
      "aria-label": "Navigation",
      "data-testid": "island",
    };
    const { react, vue } = await both(
      island(
        {
          ...attributes,
          islandState: "minimal",
          className: "extra",
          style: { width: 10, opacity: 0.5 },
        },
        { minimalContent: ["Min"] },
        {
          ...attributes,
          islandState: "minimal",
          class: "extra",
          style: { width: "10px", opacity: 0.5 },
        },
      ),
    );
    expect(react).toContain("width:36.67px");
    expect(react).not.toContain("width:10px");
    expect(react).toContain("opacity:0.5");
    expect(vue).toBe(react);
  });
});

describe(
  "KozmosDynamicIsland moves as React's DynamicIsland moves",
  { timeout: STEPS_TIMEOUT },
  () => {
    useOverlayPage();
    beforeAll(() => {
      // jsdom has no CSS.escape, which both Presences call on an animation's end.
      globalThis.CSS ??= {} as typeof CSS;
      CSS.escape ??= (value: string) => value;
    });
    afterEach(() => {
      vi.restoreAllMocks();
      unmountAll();
    });

    const SLOTS = {
      compactLeading: "Lead",
      compactTrailing: "Trail",
      expandedContent: "Expanded words",
      minimalContent: "Min",
    };

    /** React's island and Vue's, each held by an owner with `setState`. */
    async function mountedReact(first: State) {
      let setState!: (state: State) => void;
      function Owner() {
        const [state, set] = React.useState<State>(first);
        setState = set;
        return React.createElement(KozmosReact.DynamicIsland, {
          islandState: state,
          ...SLOTS,
        });
      }
      const drawn = await mountReact(() => React.createElement(Owner));
      return {
        drawn,
        move: async (state: State) => {
          await act(async () => setState(state));
          await settle();
          return body();
        },
      };
    }
    async function mountedVue(first: State) {
      const state = ref<State>(first);
      const drawn = await mountVue(() =>
        h(
          KozmosDynamicIsland,
          { islandState: state.value },
          Object.fromEntries(
            Object.entries(SLOTS).map(([name, text]) => [name, () => text]),
          ),
        ),
      );
      return {
        drawn,
        move: async (next: State) => {
          state.value = next;
          await nextTick();
          await settle();
          return body();
        },
      };
    }

    /** Every move from `first`: each state in turn, back to the first. */
    const route = (first: State) => {
      const order = [
        ...STATES.slice(STATES.indexOf(first)),
        ...STATES.slice(0, STATES.indexOf(first)),
      ];
      // compact → expanded → minimal → compact, then the other way round.
      return [...order.slice(1), first, ...order.slice(1).reverse(), first];
    };

    it.each(STATES)(
      "from %s, every move draws the next state as React's does, entering, the old one gone",
      async (first) => {
        const steps = route(first);
        const r = await mountedReact(first);
        const reactSteps = [r.drawn];
        for (const step of steps) reactSteps.push(await r.move(step));
        const v = await mountedVue(first);
        const vueSteps = [v.drawn];
        for (const step of steps) vueSteps.push(await v.move(step));

        // The first state is drawn still; every later one moves in.
        expect(reactSteps[0]).not.toContain("data-motion");
        for (const [i, step] of steps.entries()) {
          expect(reactSteps[i + 1]).toContain(`kozmos-dynamic-island-${step}`);
          expect(reactSteps[i + 1]).toMatch(/ data-motion[ >]/);
          expect(
            reactSteps[i + 1].match(/kozmos-dynamic-island-layer/g),
          ).toHaveLength(1);
        }
        expect(vueSteps).toEqual(reactSteps);
      },
    );

    /**
     * The browser's animation, as Presence reads it: a closed layer runs its
     * leave animation, an open one none, as under the owned keyframes once
     * the island has moved (`none` throughout under reduced motion).
     */
    function animated(leaving: string) {
      const original = window.getComputedStyle.bind(window);
      vi.spyOn(window, "getComputedStyle").mockImplementation((el, pseudo) => {
        const styles = original(el, pseudo);
        if (!(el as Element).classList?.contains("kozmos-dynamic-island-layer"))
          return styles;
        return new Proxy(styles, {
          get(target, key) {
            if (key === "animationName")
              return (el as Element).getAttribute("data-state") === "closed"
                ? leaving
                : "none";
            const value = Reflect.get(target, key);
            return typeof value === "function" ? value.bind(target) : value;
          },
        });
      });
    }
    const end = (name: string) => {
      const layer = document.querySelector(
        '.kozmos-dynamic-island-layer[data-state="closed"]',
      )!;
      const event = new Event("animationend", { bubbles: true });
      Object.defineProperty(event, "animationName", { value: name });
      layer.dispatchEvent(event);
    };

    it("keeps a leaving layer drawn, closed, until its animation ends, as React's", async () => {
      animated("kozmos-dynamic-island-leave");
      const r = await mountedReact("compact");
      const reactMoving = await r.move("minimal");
      await act(async () => end("kozmos-dynamic-island-leave"));
      await settle();
      const reactRest = body();

      const v = await mountedVue("compact");
      const vueMoving = await v.move("minimal");
      end("kozmos-dynamic-island-leave");
      await settle();
      const vueRest = body();

      // Mid-move: compact leaves, closed, while minimal is open.
      expect(reactMoving.match(/kozmos-dynamic-island-layer/g)).toHaveLength(2);
      // (Normalised: each element's attributes in order of name.)
      expect(reactMoving).toMatch(
        /kozmos-dynamic-island-compact[^"]*"[^>]*data-state="closed"/,
      );
      expect(reactMoving).toMatch(
        /kozmos-dynamic-island-minimal[^"]*"[^>]*data-state="open"/,
      );
      expect(vueMoving).toBe(reactMoving);
      // Its animation over, compact is gone.
      expect(reactRest.match(/kozmos-dynamic-island-layer/g)).toHaveLength(1);
      expect(reactRest).not.toContain("Lead");
      expect(vueRest).toBe(reactRest);
    });

    it("lets a leaving layer go at once when it has no animation (reduced motion), as React's", async () => {
      animated("none");
      const r = await mountedReact("expanded");
      const reactMoved = await r.move("compact");
      const v = await mountedVue("expanded");
      const vueMoved = await v.move("compact");
      expect(reactMoved.match(/kozmos-dynamic-island-layer/g)).toHaveLength(1);
      expect(reactMoved).not.toContain("Expanded words");
      expect(vueMoved).toBe(reactMoved);
    });
  },
);

/**
 * Decision 240: the island is as tall as its expanded content, measured
 * after each render, before the browser paints. React measures in a layout
 * effect; Vue measures as it hands each box's function ref its element,
 * which it does on every render of the island. jsdom lays nothing out, so
 * the expanded layer reads as tall as its content's `data-h` says.
 */
describe("KozmosDynamicIsland measures its content again on each render, as React's", () => {
  useOverlayPage();
  afterEach(() => {
    vi.restoreAllMocks();
    unmountAll();
  });

  const height = () =>
    (document.querySelector(".kozmos-dynamic-island") as HTMLElement).style
      .height;

  it("follows the expanded content's height as it changes, from 84 to 160", async () => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.classList.contains("kozmos-dynamic-island-expanded")
          ? Number(this.querySelector("[data-h]")?.getAttribute("data-h") ?? 0)
          : 0;
      },
    );
    const steps = [100, 140, 300, 40];

    let setReact!: (h: number) => void;
    function Owner() {
      const [h, set] = React.useState(steps[0]);
      setReact = set;
      return React.createElement(KozmosReact.DynamicIsland, {
        islandState: "expanded",
        expandedContent: React.createElement("div", { "data-h": h }),
      });
    }
    await mountReact(() => React.createElement(Owner));
    const react = [height()];
    for (const step of steps.slice(1)) {
      await act(async () => setReact(step));
      react.push(height());
    }
    unmountAll();

    const vueH = ref(steps[0]);
    await mountVue(() =>
      h(
        KozmosDynamicIsland,
        { islandState: "expanded" },
        { expandedContent: () => [h("div", { "data-h": vueH.value })] },
      ),
    );
    const vue = [height()];
    for (const step of steps.slice(1)) {
      vueH.value = step;
      await nextTick();
      await nextTick();
      vue.push(height());
    }

    expect(react).toEqual(["100px", "140px", "160px", "84px"]);
    expect(vue).toEqual(react);
  });
});
