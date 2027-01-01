// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import type { PanelDetent } from "@kozmos-ds/product-contracts";
import {
  createApp,
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  onMounted,
  ref,
  type App,
} from "vue";
import { renderToString } from "vue/server-renderer";
import {
  KozmosAdaptiveMapShell,
  KozmosManoeuvreCard,
  KozmosThemeProvider,
} from "../../src/index";
import {
  e,
  mountReact,
  mountVue,
  settle,
  STEPS_TIMEOUT,
  unmountAll,
  useOverlayPage,
  wait,
} from "./overlays";
import {
  FakeResizeObserver,
  finger,
  layOut,
  observers,
  resized,
  shellBoth,
  type Shell,
} from "./map-shell";
import { element } from "./slotted";

/**
 * KozmosAdaptiveMapShell moves as React's AdaptiveMapShell does: a finger
 * dragging and flicking the sheet, its handle's keys and taps, the
 * on-screen keyboard, the frame resized, turned and mirrored, and each
 * detent the app holds. Each is run in both, a step at a time, and
 * everything drawn and told is compared. What only Vue has is here too: the
 * shell takes a server's markup over without a mismatch, leaves nothing
 * behind when it goes, and does not draw its slots again as it is dragged.
 * adaptive-map-shell.parity.spec.ts holds where everything stands.
 */
useOverlayPage();

const $ = (selector: string) => document.querySelector<HTMLElement>(selector);
const panel = () => $("aside")!;
const grip = () => $('[role="slider"]')!;
const scroller = () => $("[data-kozmos-scroller]")!;
const map = [element("div")];
const size = { width: 390, height: 600 };
beforeEach(() => {
  Object.assign(size, { width: 390, height: 600 });
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  layOut({ clientWidth: () => size.width, clientHeight: () => size.height });
});
afterEach(() => {
  // The page first: what a shell observes it lets go of itself.
  unmountAll();
  observers.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const sheet = (
  props: Record<string, unknown> = {},
  slots: Shell["slots"] = {},
): Shell => ({
  props: { panelPresentation: "bottom", panelLabel: "Places", ...props },
  slots: {
    map,
    panel: [
      element("p", {}, ["Places"]),
      element("input", { "aria-label": "Search" }),
      element("button", { type: "button" }, ["Go"]),
    ],
    ...slots,
  },
});
const height = () => panel().style.height;
/** Whether the sheet is easing to its place (owned CSS, `data-settling`). */
const eases = () => panel().hasAttribute("data-settling");
const asked = (calls: [string, unknown][]) =>
  calls
    .filter(([name]) => name === "update:panelDetent")
    .map(([, detent]) => detent);

describe("a finger on the sheet", () => {
  const p = () => $("aside p")!;
  /** A drag from `on` by `dy`, in `over` ms, let go at its end. */
  const drag =
    (on: () => Element, dy: number, over = 1000, dx = 0) =>
    () => {
      const steps = 10;
      finger("pointerdown", on(), { y: 400, time: 0 });
      for (let i = 1; i <= steps; i++)
        finger("pointermove", on(), {
          x: 100 + (dx * i) / steps,
          y: 400 + (dy * i) / steps,
          time: (over * i) / steps,
        });
      finger("pointerup", on(), { x: 100 + dx, y: 400 + dy, time: over });
    };

  it(
    "drags the sheet a pixel for a pixel, then lets it ease to the nearest detent",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await shellBoth(
        sheet(),
        [
          () => finger("pointerdown", p(), { y: 400, time: 0 }),
          // Under the slop: a tap so far.
          () => finger("pointermove", p(), { y: 396, time: 100 }),
          () => finger("pointermove", p(), { y: 300, time: 600 }),
          () => finger("pointermove", p(), { y: 250, time: 1200 }),
          () => finger("pointerup", p(), { y: 250, time: 2000 }),
        ],
        { see: () => height() },
      );
      expect(react.seen).toEqual([
        "324px",
        "324px",
        "324px",
        "424px",
        "474px",
        "564px",
      ]);
      expect(asked(react.calls)).toEqual(["large"]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "takes a flick for the detent it was thrown at, and a slow short drag back to where it was",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await shellBoth(
        sheet(),
        // 60 px: not half way to either, but thrown.
        [drag(p, -60, 2000), drag(p, -60, 40), drag(p, 200, 3000)],
        { see: height },
      );
      expect(react.seen).toEqual(["324px", "324px", "564px", "324px"]);
      expect(asked(react.calls)).toEqual(["large", "medium"]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "drags from its handle and its header, never from a field, sideways, or a mouse's other button",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const header = () => $("[data-kozmos-panel-header] span")!;
      const { react, vue } = await shellBoth(
        sheet({}, { panelHeader: [element("span", {}, ["Nearby"])] }),
        [
          drag(() => $("aside input")!, -150),
          drag(p, 4, 1000, -150),
          () => {
            const mouse = { pointerType: "mouse", button: 2 };
            finger("pointerdown", p(), { y: 400, time: 0, ...mouse });
            finger("pointermove", p(), { y: 200, time: 500, ...mouse });
            finger("pointerup", p(), { y: 200, time: 900, ...mouse });
          },
          drag(grip, -200),
          drag(header, 400),
        ],
        { see: height },
      );
      expect(react.seen).toEqual([
        ...Array<string>(4).fill("324px"),
        "564px",
        "120px",
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "leaves an upward drag at the largest detent to the list, and takes a downward one only from the list's top",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const scrollTo = (top: number) => () => {
        Object.defineProperty(scroller(), "scrollTop", {
          value: top,
          configurable: true,
          writable: true,
        });
        scroller().dispatchEvent(new Event("scroll"));
      };
      const { react, vue } = await shellBoth(
        sheet({ defaultPanelDetent: "large" }),
        [
          drag(p, -200),
          scrollTo(80),
          drag(p, 200),
          scrollTo(0),
          drag(p, 200, 3000),
        ],
        { see: height },
      );
      expect(react.seen).toEqual([...Array<string>(5).fill("564px"), "324px"]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "scrolls back whatever is under the finger before it pulls the sheet, and keeps the browser's pan from a drag of the sheet's",
    { timeout: STEPS_TIMEOUT },
    async () => {
      // A product's own box in the list, and the row in it.
      const box = () => $("aside [data-box]")!;
      const row = () => $("aside [data-box] span")!;
      const scrollTo = (node: () => Element, top: number) => () => {
        Object.defineProperty(node(), "scrollTop", {
          value: top,
          configurable: true,
          writable: true,
        });
        node().dispatchEvent(new Event("scroll"));
      };
      /** What the browser may pan: said by the move after the pointer's. */
      let held = "";
      const pull = (on: () => Element, dy: number) => () => {
        const pans = (y: number, time: number) => {
          finger("pointermove", on(), { y, time });
          const move = new Event("touchmove", {
            bubbles: true,
            cancelable: true,
          });
          on().dispatchEvent(move);
          return move.defaultPrevented ? "held" : "free";
        };
        finger("pointerdown", on(), { y: 400, time: 0 });
        // The browser asks at the first move, before a drag is told from a tap.
        held = [
          pans(400 + Math.sign(dy) * 2, 100),
          pans(400 + dy, 3000),
        ].join();
        finger("pointerup", on(), { y: 400 + dy, time: 4000 });
      };
      const { react, vue } = await shellBoth(
        sheet(
          {},
          {
            panel: [
              element("div", { "data-box": "", style: { overflowY: "auto" } }, [
                element("span", {}, ["Seats"]),
              ]),
            ],
          },
        ),
        [
          // At medium every drag is the sheet's, the box scrolled or not.
          scrollTo(box, 40),
          pull(row, -200),
          // At the tallest the box is scrolled back first,
          pull(row, 200),
          scrollTo(box, 0),
          scrollTo(scroller, 40),
          // then the list,
          pull(row, 200),
          // but its grip takes the sheet from under a scrolled list,
          pull(grip, 200),
          pull(grip, -200),
          scrollTo(scroller, 0),
          pull(row, -200),
          // and then so does the box.
          pull(row, 200),
        ],
        {
          see: () => {
            const said = [height(), held].join(" ");
            held = "";
            return said;
          },
        },
      );
      expect(react.seen).toEqual([
        "324px ",
        "324px ",
        "564px held,held",
        "564px free,free",
        "564px ",
        "564px ",
        "564px free,free",
        "324px held,held",
        "564px held,held",
        "564px ",
        "564px free,free",
        "324px held,held",
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "follows the first finger only, and lets go when the browser takes it",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await shellBoth(
        sheet(),
        [
          () => finger("pointerdown", p(), { y: 400, time: 0 }),
          () => finger("pointermove", p(), { y: 300, time: 500 }),
          () => finger("pointermove", p(), { y: 100, time: 600, pointerId: 9 }),
          () => finger("pointerup", p(), { y: 100, time: 700, pointerId: 9 }),
          () => finger("pointercancel", p(), { y: 300, time: 1500 }),
        ],
        { see: height },
      );
      expect(react.seen).toEqual([
        "324px",
        "324px",
        "424px",
        "424px",
        "424px",
        "324px",
      ]);
      expect(vue).toEqual(react);
    },
  );

  it("opens nothing with the click that ends a drag, and what a tap lands on again", async () => {
    // A listener on the part itself in each: a click the shell stopped
    // never reaches it.
    const run = async (side: "react" | "vue") => {
      let opened = 0;
      const open = () => void opened++;
      if (side === "react")
        await mountReact(
          e(KozmosReact.AdaptiveMapShell, {
            map: e("div"),
            panelPresentation: "bottom",
            panel: e("button", { onClick: open }, "Gate 4"),
          }),
        );
      else
        await mountVue(() =>
          h(
            KozmosAdaptiveMapShell,
            { panelPresentation: "bottom" },
            {
              map: () => [h("div")],
              panel: () => [h("button", { onClick: open }, "Gate 4")],
            },
          ),
        );
      const row = $("aside button")!;
      const seen: [number, string][] = [];
      drag(() => row, -200)();
      row.click();
      await settle();
      seen.push([opened, height()]);
      row.click();
      await settle();
      seen.push([opened, height()]);
      return seen;
    };
    const react = await run("react");
    expect(react).toEqual([
      [0, "564px"],
      [1, "564px"],
    ]);
    expect(await run("vue")).toEqual(react);
  });

  it("holds the pointer once the drag is the sheet's, so it goes on past its edge", async () => {
    const captured: number[] = [];
    vi.stubGlobal("Element", Element);
    const had = Element.prototype.setPointerCapture;
    Element.prototype.setPointerCapture = function (id: number) {
      captured.push(id);
    };
    try {
      const { react, vue } = await shellBoth(sheet(), [
        drag(p, 4, 1000, -150),
        drag(p, -150),
      ]);
      // Once in each framework, and not for the sideways drag.
      expect(captured).toEqual([7, 7]);
      expect(vue).toEqual(react);
    } finally {
      Element.prototype.setPointerCapture = had;
    }
  });

  it("leaves a panel beside the map where it is", async () => {
    Object.assign(size, { width: 1024, height: 600 });
    const { react, vue } = await shellBoth(
      sheet({ panelPresentation: "auto" }),
      [drag(p, -200)],
    );
    expect(react.pages[1]).toEqual(react.pages[0]);
    expect(asked(react.calls)).toEqual([]);
    expect(vue).toEqual(react);
  });

  it("does not draw what it hosts again as it is dragged, as React's children are not", async () => {
    const draws = { map: 0, panel: 0, corner: 0 };
    const counted = (name: keyof typeof draws) =>
      defineComponent({
        props: { from: { type: Object, default: undefined } },
        setup: () => () => {
          draws[name]++;
          return h("div", name);
        },
      });
    const parts = {
      map: counted("map"),
      panel: counted("panel"),
      corner: counted("corner"),
    };
    await mountVue(() =>
      h(
        KozmosAdaptiveMapShell,
        { panelPresentation: "bottom" },
        {
          // An object made anew each time the slot is drawn: a part that is
          // given one draws again whenever its slot does.
          map: () => [h(parts.map, { from: {} })],
          panel: () => [h(parts.panel, { from: {} })],
          controlsBottomEnd: () => [h(parts.corner, { from: {} })],
        },
      ),
    );
    const settled = { ...draws };
    const at = () => $("[data-kozmos-scroller] div")!;
    finger("pointerdown", at(), { y: 400, time: 0 });
    for (let i = 1; i <= 5; i++) {
      finger("pointermove", at(), { y: 400 - i * 20, time: i * 100 });
      await nextTick();
      expect(height()).toBe(`${324 + i * 20}px`);
    }
    expect(draws).toEqual(settled);
  });
});

describe("its handle", () => {
  const press = (key: string) => () => {
    const event = new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
    });
    grip().dispatchEvent(event);
    prevented.push(event.defaultPrevented);
  };
  let prevented: boolean[] = [];

  it(
    "steps the detents from the keyboard, and lets go of the keys it does not take",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const keys = [
        "ArrowUp",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "ArrowDown",
        "End",
        "PageUp",
        "Tab",
        "Enter",
      ];
      const told: boolean[][] = [];
      const { react, vue } = await shellBoth(sheet(), keys.map(press), {
        reset: () => told.push((prevented = [])),
        see: () => [
          grip().getAttribute("aria-valuetext"),
          grip().getAttribute("aria-valuenow"),
          height(),
        ],
      });
      expect(react.seen[1]).toEqual(["Expanded", "2", "564px"]);
      expect(asked(react.calls).slice(0, 3)).toEqual([
        "large",
        "medium",
        "collapsed",
      ]);
      expect(told[0].slice(0, 1)).toEqual([true]);
      expect(told[0].at(-2), "Tab was kept from the page").toBe(false);
      expect(told[1]).toEqual(told[0]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "goes round its detents a tap at a time",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const tap = () => grip().click();
      const { react, vue } = await shellBoth(sheet(), [tap, tap, tap], {
        see: height,
      });
      expect(asked(react.calls)).toEqual(["large", "collapsed", "medium"]);
      expect(react.seen).toEqual(["324px", "564px", "120px", "324px"]);
      expect(vue).toEqual(react);
    },
  );

  it("eases to a detent asked for, never into its first place or a new frame", async () => {
    // Read in the draw itself: jsdom runs no transition, so a sheet told to
    // ease has settled a frame later.
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const { react, vue } = await shellBoth(
      sheet(),
      [
        () => {
          size.height = 700;
          resized();
        },
        press("ArrowUp"),
      ],
      {
        reset: () => Object.assign(size, { width: 390, height: 600 }),
        see: () => [height(), eases()],
      },
    );
    expect(react.seen).toEqual([
      ["324px", false],
      ["378px", false],
      ["658px", true],
    ]);
    expect(vue).toEqual(react);
  });
});

describe("the detent the app holds", () => {
  const up = () => grip().click();
  it(
    "goes where v-model:panelDetent says, and asks to be moved",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await shellBoth(
        sheet({ panelDetent: "collapsed" }),
        [up, { props: { panelDetent: "large" } }, up],
        { model: true, see: height },
      );
      expect(react.seen).toEqual(["120px", "324px", "564px", "120px"]);
      expect(asked(react.calls)).toEqual(["medium", "collapsed"]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "only asks while the app refuses",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await shellBoth(
        sheet({ panelDetent: "medium" }),
        [up, up],
        { see: height },
      );
      expect(react.seen).toEqual(["324px", "324px", "324px"]);
      expect(asked(react.calls)).toEqual(["large", "large"]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "goes back to the detent the app holds when a drag is refused",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await shellBoth(
        sheet({ panelDetent: "medium" }),
        [
          () => {
            finger("pointerdown", grip(), { y: 400, time: 0 });
            finger("pointermove", grip(), { y: 200, time: 900 });
          },
          () => finger("pointerup", grip(), { y: 200, time: 1500 }),
        ],
        { see: height },
      );
      expect(react.seen).toEqual(["324px", "524px", "324px"]);
      expect(vue).toEqual(react);
    },
  );

  // A model bound and not yet set: Vue's `undefined` with a listener. The
  // sheet rests where the shell itself rests one it is told nothing of, and
  // only asks, as the bridge's wrapper held React's.
  it.each<[string, Record<string, unknown>, string]>([
    ["medium", {}, "324px"],
    ["its default detent", { defaultPanelDetent: "large" }, "564px"],
    [
      "the middle one offered, of some without medium",
      { panelDetents: ["collapsed", { fraction: 0.4 }, "large"] },
      "240px",
    ],
    ["its one fraction", { panelFraction: 0.3 }, "180px"],
  ])(
    "rests a model bound and unset at %s, asking to be moved",
    async (_, props, rest) => {
      const heard: PanelDetent[] = [];
      const detent = ref<PanelDetent>();
      const takes = ref(false);
      await mountVue(() =>
        h(
          KozmosAdaptiveMapShell,
          {
            panelPresentation: "bottom",
            ...props,
            panelDetent: detent.value,
            "onUpdate:panelDetent": (next: PanelDetent) => {
              heard.push(next);
              if (takes.value) detent.value = next;
            },
          },
          { map: () => [h("div")], panel: () => [h("p", "Places")] },
        ),
      );
      expect(height()).toBe(rest);
      // One detent offers no handle to move it by.
      if ("panelFraction" in props) return;
      up();
      await settle();
      expect(heard).toHaveLength(1);
      expect(height(), "it moved, though its model did not").toBe(rest);
      takes.value = true;
      up();
      await settle();
      expect(detent.value).toBe(heard[0]);
      expect(height()).not.toBe(rest);
    },
  );

  // The same rest whether the app binds no model or one it has not set,
  // whatever the shell is offered: out of order, given twice, clamped to
  // one height or to large's, fitted, or no number at all.
  it.each<[string, Record<string, unknown>]>([
    ["nothing", {}],
    ["a default detent", { defaultPanelDetent: "collapsed" }],
    ["detents, in order", { panelDetents: ["collapsed", "large"] }],
    ["detents, out of order", { panelDetents: ["large", "collapsed"] }],
    [
      "fractions, out of order",
      { panelDetents: [{ fraction: 0.7 }, { fraction: 0.3 }] },
    ],
    [
      "a detent given twice",
      { panelDetents: ["collapsed", "collapsed", "large"] },
    ],
    [
      "fractions clamped to one height",
      {
        panelDetents: [
          { fraction: 0.05 },
          { fraction: 0.1 },
          { fraction: 0.5 },
        ],
      },
    ],
    [
      "fractions clamped to large's height",
      {
        panelDetents: [
          { fraction: 0.2 },
          { fraction: 0.5 },
          { fraction: 0.95 },
          { fraction: 0.99 },
        ],
      },
    ],
    [
      "fractions and large, out of order",
      { panelDetents: [{ fraction: 0.8 }, "large", { fraction: 0.3 }] },
    ],
    ["content sizing", { panelSizing: "content" }],
    ["a finite fraction", { panelFraction: 0.4 }],
    ["a NaN fraction", { panelFraction: Number.NaN }],
    ["an infinite fraction", { panelFraction: Number.POSITIVE_INFINITY }],
  ])(
    "rests with a model bound and unset where it rests with none, and where React's does, given %s",
    async (_, props) => {
      const { react, vue } = await shellBoth(sheet(props), [], {
        see: () => [height(), panel().dataset.detent],
      });
      expect(vue).toEqual(react);
      await mountVue(() =>
        h(
          KozmosAdaptiveMapShell,
          {
            panelPresentation: "bottom",
            ...props,
            panelDetent: undefined,
            "onUpdate:panelDetent": () => {},
          },
          { map: () => [h("div")], panel: () => [h("p", "Places")] },
        ),
      );
      expect([height(), panel().dataset.detent]).toEqual(react.seen[0]);
    },
  );
});

describe("the turn, on each screen (decisions 336, 337 and 338)", () => {
  const turn: Shell = {
    props: {
      panelLabel: "Directions",
      panelDetents: ["collapsed", "large"],
      defaultPanelDetent: "collapsed",
    },
    slots: {
      map,
      topBar: [
        {
          react: KozmosReact.ManoeuvreCard as never,
          vue: KozmosManoeuvreCard as never,
          props: {
            type: "right",
            instruction: "Turn right",
            onToggle: () => {},
          },
          vueProps: {
            type: "right",
            instruction: "Turn right",
            onToggle: () => {},
          },
        },
      ],
      panelHeader: [element("p", {}, ["6 min"])],
      panel: [element("p", {}, ["Steps"])],
    },
  };
  const bar = () => $(".kozmos-manoeuvre-card")!.parentElement!;
  const key = (name: string) => () =>
    void grip().dispatchEvent(
      new KeyboardEvent("keydown", { key: name, bubbles: true }),
    );

  it(
    "is over a phone's sheet on its side, then covered by it, and gives its keyboard's place to the grip",
    { timeout: STEPS_TIMEOUT },
    async () => {
      Object.assign(size, { width: 874, height: 402 });
      const { react, vue } = await shellBoth(
        turn,
        [() => $(".kozmos-manoeuvre-row")!.focus(), key("End"), key("Home")],
        {
          see: () => [
            bar().style.visibility,
            bar().style.left,
            document.activeElement?.className.split(" ")[0],
          ],
        },
      );
      const row = "kozmos-manoeuvre-row";
      const handle = "kozmos-map-sheet-handle";
      expect((react.seen as string[][]).slice(1)).toEqual([
        ["", "48px", row],
        ["hidden", "48px", handle],
        ["", "48px", handle],
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "is in the middle of a tablet, and the top of a desktop's panel",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const on = (width: number, height: number) => () => {
        Object.assign(size, { width, height });
        resized();
      };
      const { react, vue } = await shellBoth(
        turn,
        [on(834, 1210), on(1440, 860)],
        {
          reset: () => void Object.assign(size, { width: 390, height: 844 }),
          see: () => [
            bar().style.left,
            bar().style.width,
            bar().style.zIndex,
            panel().style.left,
            panel().style.width,
            $("[data-kozmos-panel-top]")?.hasAttribute(
              "data-kozmos-panel-header",
            ) ?? null,
          ],
        },
      );
      expect(react.seen).toEqual([
        ["16px", "358px", "", "0px", "390px", true],
        ["216px", "402px", "", "216px", "402px", true],
        // No box of the panel's own has its corners: the turn does.
        ["16px", "416px", "41", "16px", "416px", null],
      ]);
      expect(vue).toEqual(react);
    },
  );
});

describe("the on-screen keyboard (GAP-084)", () => {
  class FakeVisualViewport extends EventTarget {
    height = 600;
    offsetTop = 0;
    scale = 1;
    width = 390;
    /** The listeners it holds: what a shell that went would leave. */
    listeners = 0;
    addEventListener(...given: Parameters<EventTarget["addEventListener"]>) {
      this.listeners++;
      super.addEventListener(...given);
    }
    removeEventListener(
      ...given: Parameters<EventTarget["removeEventListener"]>
    ) {
      this.listeners--;
      super.removeEventListener(...given);
    }
  }
  let viewport: FakeVisualViewport;
  const open = () => {
    viewport = new FakeVisualViewport();
    vi.stubGlobal("visualViewport", viewport);
    vi.stubGlobal("innerHeight", 600);
  };
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      top: 0,
      bottom: 600,
      height: 600,
    } as DOMRect);
  });
  const keyboard = (of: number) => () => {
    viewport.height = 600 - of;
    viewport.dispatchEvent(new Event("resize"));
  };
  const pinch = () => {
    viewport.scale = 2;
    viewport.height = 300;
    viewport.dispatchEvent(new Event("resize"));
  };
  const at = () => [panel().style.top, height()];

  it.each<[string, Record<string, unknown>, (() => void)[], number[]]>([
    [
      "keeps the sheet above it, and goes back down with it",
      {},
      [keyboard(300), keyboard(0)],
      [600, 300, 600],
    ],
    [
      "takes the larger of it and the app's own exclusion",
      { safeAreaInsets: { bottom: 340 } },
      [keyboard(300), keyboard(400)],
      [260, 260, 200],
    ],
    ["does not take a pinch zoom for one", {}, [pinch], [600, 600]],
    [
      "follows none when the app says so",
      { followsKeyboard: false },
      [keyboard(300)],
      [600, 600],
    ],
  ])("%s", async (_, props, steps, ends) => {
    const { react, vue } = await shellBoth(sheet(props), steps, {
      reset: open,
      see: at,
    });
    // Where the sheet ends: its top and its height.
    expect(
      (react.seen as string[][]).map(([top, tall]) =>
        Math.round(parseFloat(top) + parseFloat(tall)),
      ),
    ).toEqual(ends);
    expect(vue).toEqual(react);
  });

  it(
    "starts and stops following with followsKeyboard, and lets go of the viewport when it goes",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await shellBoth(
        sheet({ followsKeyboard: false }),
        [
          keyboard(300),
          { props: { followsKeyboard: true } },
          { props: { followsKeyboard: false } },
        ],
        { reset: open, see: () => [...at(), viewport.listeners] },
      );
      expect((react.seen as unknown[][]).map((each) => each[2])).toEqual([
        0, 0, 2, 0,
      ]);
      expect(vue).toEqual(react);
      await shellBoth(sheet(), [], { reset: open });
      expect(viewport.listeners).toBe(2);
      unmountAll();
      expect(viewport.listeners).toBe(0);
    },
  );
});

describe("the frame changing under it", () => {
  const everywhere = {
    controlsBottomStart: [element("button", { type: "button" }, ["Language"])],
    controlsTopEnd: [element("button", { type: "button" }, ["Info"])],
  };
  const presentation = () => [
    $("[data-map-status]")!.dataset.panelPresentation,
    scroller().dataset.kozmosScrollbar,
    panel().style.left,
    !!$('[role="slider"]'),
  ];

  it(
    "moves the sheet to the map's start, and into a panel beside it and back, as the frame is turned and resized",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const frame = (width: number, tall: number) => () => {
        Object.assign(size, { width, height: tall });
        resized();
      };
      const { react, vue } = await shellBoth(
        sheet({ panelPresentation: "auto" }, everywhere),
        [frame(844, 390), frame(390, 844), frame(1200, 800)],
        {
          reset: () => Object.assign(size, { width: 390, height: 600 }),
          see: presentation,
        },
      );
      expect(react.seen).toEqual([
        ["bottom", "hidden", "0px", true],
        ["bottom", "hidden", "48px", true],
        ["bottom", "hidden", "0px", true],
        ["side", expect.anything(), expect.anything(), false],
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "mirrors itself when the page's direction does, with no resize",
    { timeout: STEPS_TIMEOUT },
    async () => {
      Object.assign(size, { width: 1024, height: 600 });
      const turn = (dir: string) => () =>
        document.documentElement.setAttribute("dir", dir);
      // The provider writes a direction of its own, inside it: the shell's
      // is what CSS computes there.
      const computed = window.getComputedStyle.bind(window);
      vi.spyOn(window, "getComputedStyle").mockImplementation(
        (node, pseudo) => {
          const style = computed(node, pseudo);
          return new Proxy(style, {
            get: (_, name) =>
              name === "direction"
                ? (document.documentElement.getAttribute("dir") ?? "ltr")
                : Reflect.get(style, name, style),
          });
        },
      );
      try {
        const { react, vue } = await shellBoth(
          sheet({ panelPresentation: "side" }, everywhere),
          [turn("rtl"), turn("ltr")],
          { reset: turn("ltr"), see: () => panel().style.left },
        );
        // At the start of the line, where a side panel opens (decision 297):
        // the left, then the right.
        const [ltr, rtl, back] = (react.seen as string[]).map(parseFloat);
        expect(rtl).toBeGreaterThan(ltr);
        expect(back).toBe(ltr);
        expect(vue).toEqual(react);
      } finally {
        document.documentElement.removeAttribute("dir");
      }
    },
  );

  it(
    "watches a slot that comes, and stops watching one that goes",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const watched = () =>
        [...observers].flatMap(({ nodes }) =>
          [...nodes].map((node) => node.textContent || node.tagName),
        );
      const { react, vue } = await shellBoth(
        sheet({}, everywhere),
        [
          {
            slots: {
              controlsBottomStart: null,
              topBar: [element("div", {}, ["Search"])],
            },
          },
          { slots: { panel: null } },
        ],
        { see: watched },
      );
      const seen = react.seen as string[][];
      expect(seen[0]).toContain("Language");
      expect(seen[1]).toContain("Search");
      expect(seen[1]).not.toContain("Language");
      expect(vue).toEqual(react);
    },
  );

  it("leaves nothing watching, listening or due when it goes", async () => {
    const added = vi.spyOn(window, "addEventListener");
    const removed = vi.spyOn(window, "removeEventListener");
    const resizes = (spy: typeof added | typeof removed) =>
      spy.mock.calls.filter(([type]) => type === "resize").length;
    const cancelled = vi.fn();
    vi.stubGlobal("requestAnimationFrame", () => 41);
    vi.stubGlobal("cancelAnimationFrame", cancelled);
    const disconnected = vi.spyOn(MutationObserver.prototype, "disconnect");
    await mountVue(() =>
      h(
        KozmosAdaptiveMapShell,
        { panelPresentation: "bottom" },
        { map: () => [h("div")], panel: () => [h("p", "Places")] },
      ),
    );
    expect(observers.size).toBe(1);
    const before = resizes(added) - resizes(removed);
    expect(before).toBeGreaterThan(0);
    grip().click();
    await nextTick();
    const parted = disconnected.mock.calls.length;
    unmountAll();
    expect(observers.size).toBe(0);
    // The observing's own, and the one that draws what it reads.
    expect(resizes(added) - resizes(removed)).toBe(before - 2);
    // Its content's changes, and the page's direction.
    expect(disconnected.mock.calls.length - parted).toBe(2);
    // The sheet was easing: its wait is off.
    expect(cancelled).toHaveBeenCalledWith(41);
  });
});

/**
 * A draw that moves an observed box before the browser has told every
 * observer its sizes is a ResizeObserver loop, which WebKit reports. jsdom
 * lays nothing out, so what is held here is when a reading is drawn; the
 * loop itself is the owned-CSS suite's, in WebKit.
 */
describe("a reading the observer takes", () => {
  /** Everything a callback left due before the browser goes on. */
  const microtasks = async () => {
    for (let i = 0; i < 5; i++) await nextTick();
  };
  const taller = (by: number) => {
    size.height = by;
  };
  /**
   * Nothing else has the shell measured again: a page's change does, a
   * moment later, and would hide a wrong reading that landed.
   */
  const onlySizesMeasure = () =>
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
  const vueShell = (props: Record<string, unknown> = {}) =>
    mountVue(() =>
      h(
        KozmosAdaptiveMapShell,
        { panelPresentation: "bottom", ...props },
        { map: () => [h("div")], panel: () => [h("p", "Places")] },
      ),
    );

  it("is drawn in a task after the delivery, as React's is", async () => {
    const seen: Record<string, string[]> = {};
    const read = async (name: string) => {
      taller(700);
      seen[name] = [height()];
      resized();
      await microtasks();
      seen[name].push(height());
      await wait();
      seen[name].push(height());
      unmountAll();
      taller(600);
    };
    await mountReact(() =>
      e(KozmosReact.AdaptiveMapShell, {
        map: e("div"),
        panel: e("p", null, "Places"),
        panelPresentation: "bottom",
      }),
    );
    // React as an app runs it: `act` would draw at once.
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", false);
    // Outside any event, as an observer's callback is: React 18's
    // development build leaves the last one it saw on jsdom's window, and
    // React times an update by it.
    vi.stubGlobal("event", undefined);
    await read("react");
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    await vueShell();
    await read("vue");
    expect(seen.react).toEqual(["324px", "324px", "378px"]);
    expect(seen.vue).toEqual(seen.react);
  });

  it("is drawn at once from the window's own resize", async () => {
    onlySizesMeasure();
    await vueShell();
    taller(700);
    resized();
    taller(800);
    window.dispatchEvent(new Event("resize"));
    await microtasks();
    expect(height()).toBe("432px");
    await settle();
    expect(height()).toBe("432px");
  });

  it("never lands over a newer one, taken as a slot comes", async () => {
    onlySizesMeasure();
    const topped = ref(false);
    await mountVue(() =>
      h(
        KozmosAdaptiveMapShell,
        { panelPresentation: "bottom" },
        {
          map: () => [h("div")],
          panel: () => [h("p", "Places")],
          controlsTopStart: () => (topped.value ? [h("button", "Exit")] : []),
        },
      ),
    );
    taller(700);
    resized();
    taller(800);
    topped.value = true;
    await microtasks();
    expect(height()).toBe("432px");
    await settle();
    expect(height()).toBe("432px");
  });

  it("is drawn at once as the shell mounts", async () => {
    const page = document.body.appendChild(document.createElement("div"));
    const app = createApp(() =>
      h(
        KozmosAdaptiveMapShell,
        { panelPresentation: "bottom" },
        { map: () => [h("div")], panel: () => [h("p", "Places")] },
      ),
    );
    app.mount(page);
    await microtasks();
    expect(height()).toBe("324px");
    app.unmount();
    page.remove();
  });

  describe("of a sheet fitted to its content, as it mounts", () => {
    /** The first height, with both observers silent, in React and in Vue. */
    const first = async (
      own: (grip: boolean) => number,
      panelDetents: PanelDetent[],
    ) => {
      onlySizesMeasure();
      vi.restoreAllMocks();
      layOut({
        clientWidth: () => 390,
        clientHeight: () => 800,
        offsetHeight: (node) => (node.matches('[role="slider"]') ? 16 : 0),
        // The content in the padding the shell draws round it.
        scrollHeight: (node) =>
          node.matches("[data-kozmos-scroller]")
            ? (node.classList.contains("pt-4") ? 16 : 0) +
              own($('[role="slider"]') !== null) +
              parseFloat(node.style.paddingBottom)
            : 0,
      });
      const props = {
        panelPresentation: "bottom",
        panelDetents,
        panelDetent: "content",
      } as const;
      const seen: unknown[] = [];
      const read = () => {
        seen.push([height(), $('[role="slider"]') !== null]);
        unmountAll();
      };
      await mountReact(() =>
        e(KozmosReact.AdaptiveMapShell, {
          map: e("div"),
          panel: e("p", null, "Places"),
          ...props,
        }),
      );
      read();
      await vueShell(props);
      read();
      return seen;
    };

    it("counts the grip in place of the padding it replaces", async () => {
      // The grip's 16, the content, and 16 below it.
      expect(await first(() => 320, ["content", "large"])).toEqual([
        ["352px", true],
        ["352px", true],
      ]);
    });

    it("keeps its grip over a content just taller than collapsed", async () => {
      expect(await first(() => 135, ["collapsed", "content"])).toEqual([
        ["167px", true],
        ["167px", true],
      ]);
    });

    it("does not draw round for ever over a content the grip makes shorter", async () => {
      const [react, vue] = await first(
        (grip) => (grip ? 60 : 300),
        ["collapsed", "content"],
      );
      expect(vue).toEqual(react);
    });
  });

  it("keeps the handle's row, measured while it waited", async () => {
    // A sheet fitted to its content counts its handle's 16.
    onlySizesMeasure();
    vi.restoreAllMocks();
    layOut({
      clientWidth: () => size.width,
      clientHeight: () => size.height,
      offsetHeight: (node) => (node.matches('[role="slider"]') ? 16 : 0),
      scrollHeight: () => 200,
    });
    const presentation = ref("side");
    await mountVue(() =>
      h(
        KozmosAdaptiveMapShell,
        {
          panelPresentation: presentation.value as "side" | "bottom",
          panelDetents: ["content", "large"],
          defaultPanelDetent: "content",
        },
        { map: () => [h("div")], panel: () => [h("p", "Places")] },
      ),
    );
    presentation.value = "bottom";
    await settle();
    expect(height()).toBe("216px");
    presentation.value = "side";
    await settle();
    // Read beside the map, with no handle to measure; drawn after the handle.
    taller(601);
    resized();
    presentation.value = "bottom";
    await settle();
    expect(height()).toBe("216px");
  });

  it("is let go of with the shell", async () => {
    const closed = vi.spyOn(MessagePort.prototype, "close");
    const told: unknown[] = [];
    await vueShell({ onLayoutChange: (layout: unknown) => told.push(layout) });
    const before = told.length;
    taller(700);
    resized();
    unmountAll();
    await settle();
    expect(told.length).toBe(before);
    expect(closed).toHaveBeenCalled();
  });
});

describe("a server's markup", () => {
  let app: App | undefined;
  afterEach(() => {
    app?.unmount();
    app = undefined;
  });
  it("is taken over with no mismatch, by the elements it was drawn with, then measured", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    let mounted = 0;
    const Part = defineComponent({
      setup() {
        onMounted(() => void mounted++);
        return () => h("p", "Places");
      },
    });
    const make = () =>
      createSSRApp({
        render: () =>
          h(KozmosThemeProvider, null, () =>
            h(
              KozmosAdaptiveMapShell,
              { panelPresentation: "bottom", mapStatus: "loading" },
              {
                map: () => [h("div", { id: "map" })],
                mapStatusContent: () => ["Loading"],
                topBar: () => [h("div", "Search")],
                controls: () => [],
                status: () => [h("div", "Route updated")],
                attribution: () => [h("div", "© Example")],
                controlsBottomEnd: () => [h("button", "Zoom")],
                panelHeader: () => [h("div", "Nearby")],
                panel: () => [h(Part)],
              },
            ),
          ),
      });
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = await renderToString(make());
    const drawn = { map: $("#map"), panel: panel(), p: $("aside p") };
    expect(drawn.panel.style.opacity).toBe("0");
    app = make();
    app.mount(host);
    await settle();
    expect($("#map")).toBe(drawn.map);
    expect(panel()).toBe(drawn.panel);
    expect($("aside p")).toBe(drawn.p);
    expect(mounted).toBe(1);
    expect(height()).toBe("324px");
    expect(panel().style.opacity).not.toBe("0");
    expect([...warn.mock.calls, ...error.mock.calls]).toEqual([]);
  });
});
