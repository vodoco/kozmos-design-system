// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import * as React from "react";
import type {
  RouteOptionPresentation,
  RouteReadiness,
} from "@kozmos-ds/product-contracts";
import * as KozmosReact from "@kozmos-ds/react";
import { Comment, h, ref, type VNode } from "vue";
import { KozmosRoutePreviewPanel, KozmosThemeProvider } from "../../src/index";
import {
  button,
  e,
  mountVue,
  press,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";
import { stepsBoth } from "./steps-both";

/**
 * RoutePreviewPanel in both: its stories are drawn from their args
 * (stories.parity.spec.ts); here, each readiness with and without what it
 * says, options that cannot be told apart, its notice, its words and an
 * app's own attributes, on a server; and, mounted, what React's tests cover
 * (RoutePreviewPanel.test.tsx): a choice and Continue give the route's id,
 * Back is heard at any time, an ambiguous or stale route is neither chosen
 * nor continued with, each press is reported once and submits no form, and
 * what is said goes into a region that was there, empty, before it. How the
 * options scroll and snap is the browser's (check-vue-interactions.mjs).
 */
const both = (...children: Drawn[]) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children,
  });
const noop = () => {};
const quickest: RouteOptionPresentation = {
  id: "quickest",
  label: "Quickest",
  durationSeconds: 240,
  durationLabel: "4 min",
  distanceMetres: 150,
  distanceLabel: "150 m",
  preference: "quickest",
  selected: true,
  available: true,
};
const stepFree: RouteOptionPresentation = {
  ...quickest,
  id: "step-free",
  label: "Step-free",
  preference: "step-free",
  selected: false,
};
const options = [quickest, stepFree];
const words = {
  backLabel: "Back",
  continueLabel: "Continue",
  destinationName: "Burger King",
};
const panel = (
  props: Record<string, unknown> = {},
  slots: Record<string, (Drawn | string)[]> = {},
  vueProps: Record<string, unknown> = props,
) => {
  const own = { ...words, options, status: "ready" };
  return slotted(
    KozmosReact.RoutePreviewPanel,
    KozmosRoutePreviewPanel,
    {
      ...own,
      onBack: noop,
      onContinue: noop,
      onOptionSelect: noop,
      ...props,
    },
    slots,
    { ...own, ...vueProps },
  );
};

useOverlayPage();

describe("KozmosRoutePreviewPanel draws what React's RoutePreviewPanel draws", () => {
  const readiness: RouteReadiness[] = [
    "idle",
    "calculating",
    "ready",
    "no-route",
    "error",
  ];
  it.each(
    readiness.flatMap((status) => [
      [status, "with what it says", ["Route status"]] as const,
      [status, "with nothing to say", []] as const,
    ]),
  )("%s, %s", async (status, _what, statusContent) => {
    const { react, vue } = await both(
      panel(
        { status, optionsCountLabel: "2 route options" },
        {
          ...(statusContent.length
            ? { statusContent: [...statusContent] }
            : {}),
        },
      ),
    );
    // Said in the options' place, and only while the route is not ready.
    const says = status !== "ready" && statusContent.length > 0;
    expect(react.includes("Route status")).toBe(says);
    expect(react.includes("2 route options")).toBe(!says);
    expect(vue).toBe(react);
  });

  it.each<
    [string, Record<string, unknown>, Record<string, (Drawn | string)[]>]
  >([
    ["a notice in words", {}, { alert: ["Busy area near the food court."] }],
    [
      "a notice of the app's own, beside the status",
      { status: "error" },
      {
        alert: [element("strong", {}, ["Busy"])],
        statusContent: [element("em", {}, ["No route"])],
      },
    ],
    [
      "in the app's words",
      {
        destinationLabel: "Nach",
        optionsLabel: "Wege",
        optionsCountLabel: "2 Wege",
        selectedRouteAnnouncement: "Schnellster Weg, 4 Minuten.",
      },
      {},
    ],
    [
      "one option: no count",
      { options: [quickest], optionsCountLabel: "1 route option" },
      {},
    ],
    ["no options", { options: [], optionsCountLabel: "None" }, {}],
    [
      "none chosen",
      { options: options.map((each) => ({ ...each, selected: false })) },
      {},
    ],
    [
      "the chosen one not available",
      { options: [{ ...quickest, available: false }, stepFree] },
      {},
    ],
    [
      "two chosen",
      { options: options.map((each) => ({ ...each, selected: true })) },
      {},
    ],
    [
      "one id for two",
      { options: [quickest, { ...stepFree, id: "quickest" }] },
      {},
    ],
    ["a blank id", { options: [quickest, { ...stepFree, id: " " }] }, {}],
  ])("%s", async (_name, props, slots) => {
    const { react, vue } = await both(panel(props, slots));
    expect(react).toContain("Burger King");
    expect(vue).toBe(react);
  });

  it("an app's own attributes and name, on the section", async () => {
    const own = { id: "preview", "aria-label": "Ways there", "data-a": "b" };
    const { react, vue } = await both(
      panel(
        { ...own, className: "h-[23rem]" },
        {},
        { ...own, class: "h-[23rem]" },
      ),
    );
    expect(react).toContain('aria-label="Ways there"');
    expect(vue).toBe(react);
  });

  it("a status slot that draws nothing leaves the options, as React's null does", async () => {
    const nothing: (() => VNode[])[] = [
      () => [],
      () => [h(Comment)],
      () => ["" as unknown as VNode],
    ];
    const { react } = await both(panel({ status: "calculating" }));
    for (const statusContent of nothing) {
      const { vue } = await both({
        react: "div",
        vue: {
          setup: () => () =>
            h(
              KozmosRoutePreviewPanel,
              { ...words, options, status: "calculating" },
              { statusContent, alert: statusContent, default: () => "Held" },
            ),
        },
      });
      expect(vue).toBe(react);
    }
  });
});

const option = (label: string) =>
  [...document.querySelectorAll<HTMLButtonElement>("[data-route-id]")].find(
    (each) => each.textContent!.includes(label),
  )!;

describe(
  "KozmosRoutePreviewPanel's presses, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    /** Both, holding which route is chosen, the presses run on each. */
    const presses = (
      props: Record<string, unknown>,
      steps: (() => unknown)[],
    ) => {
      const all = (props.options ?? options) as RouteOptionPresentation[];
      const chosen = (id: string) =>
        "options" in props
          ? all
          : all.map((each) => ({ ...each, selected: each.id === id }));
      const own = { ...words, status: "ready" as const, ...props };
      return stepsBoth({
        react: (hear) => () => {
          const [id, setId] = React.useState("quickest");
          return e(
            "form",
            { onSubmit: () => hear("submit") },
            e(KozmosReact.RoutePreviewPanel, {
              ...own,
              options: chosen(id),
              onBack: () => hear("back"),
              onContinue: (route: string) => hear(`continue ${route}`),
              onOptionSelect: (route: string) => {
                hear(`select ${route}`);
                setId(route);
              },
            }),
          );
        },
        vue: (hear) => {
          const id = ref("quickest");
          return () =>
            h("form", { onSubmit: () => hear("submit") }, [
              h(KozmosRoutePreviewPanel, {
                ...own,
                options: chosen(id.value),
                onBack: () => hear("back"),
                onContinue: (route: string) => hear(`continue ${route}`),
                onOptionSelect: (route: string) => {
                  hear(`select ${route}`);
                  id.value = route;
                },
              }),
            ]);
        },
        steps,
      });
    };
    // The browser's own click, which a disabled button is never sent.
    const all = [
      () => option("Quickest").click(),
      () => option("Step-free").click(),
      () => button("Continue")!.click(),
      () => button("Back")!.click(),
    ];

    it("a choice, Continue and Back give the route's id, each reported once", async () => {
      const { react, vue } = await presses({}, [
        () => press(option("Step-free")),
        () => press(button("Continue")!),
        () => press(button("Back")!),
      ]);
      expect(react.heard).toEqual([
        "select step-free",
        "continue step-free",
        "back",
      ]);
      expect(
        react.events.map(({ component, eventName }) => [component, eventName]),
      ).toEqual([
        ["Button", "button_clicked"],
        ["Button", "button_clicked"],
      ]);
      expect(vue).toEqual(react);
    });

    it.each<[string, Record<string, unknown>, string[]]>([
      [
        "two chosen: Continue is off, and a choice is not",
        { options: options.map((each) => ({ ...each, selected: true })) },
        ["select quickest", "select step-free", "back"],
      ],
      [
        "one id for two: neither",
        { options: [quickest, { ...stepFree, id: "quickest" }] },
        ["back"],
      ],
      [
        "a blank id",
        { options: [quickest, { ...stepFree, id: "" }] },
        ["back"],
      ],
      ["calculating", { status: "calculating" }, ["back"]],
      ["no route", { status: "no-route" }, ["back"]],
      ["an error", { status: "error" }, ["back"]],
      ["idle", { status: "idle" }, ["back"]],
    ])("%s", async (_name, props, heard) => {
      const { react, vue } = await presses(props, all);
      expect(react.heard).toEqual(heard);
      expect(vue).toEqual(react);
    });

    it("the options are kept in sight each time they are drawn (GAP-587)", async () => {
      // Each 224 wide and 12 apart in a list 300 wide: jsdom lays out nothing.
      const box = (left: number, width: number) =>
        ({ left, right: left + width }) as DOMRect;
      const rects = vi
        .spyOn(Element.prototype, "getBoundingClientRect")
        .mockImplementation(function (this: Element) {
          return this.matches("li")
            ? box([...this.parentElement!.children].indexOf(this) * 236, 224)
            : box(0, 300);
        });
      // jsdom forgets :focus-visible once focus has moved.
      const { matches } = Element.prototype;
      const visible = vi
        .spyOn(Element.prototype, "matches")
        .mockImplementation(function (this: Element, selector: string) {
          return selector === ":focus-visible"
            ? this === document.activeElement
            : matches.call(this, selector);
        });
      let hears: (what: string) => void;
      Object.assign(Element.prototype, {
        scrollBy: ({ left }: ScrollToOptions) => hears(`by ${left}`),
      });
      const own = { ...words, options };
      const focus = (label: string) => () => option(label).focus();
      try {
        const { react, vue } = await stepsBoth({
          react: (hear) => () => {
            hears = hear;
            const [ready, setReady] = React.useState(true);
            return e(
              "div",
              null,
              e("button", { onClick: () => setReady(!ready) }, "Turn"),
              e(KozmosReact.RoutePreviewPanel, {
                ...own,
                status: ready ? "ready" : "calculating",
                statusContent: "Wait",
                onBack: noop,
                onContinue: noop,
                onOptionSelect: noop,
              }),
            );
          },
          vue: (hear) => {
            hears = hear;
            const ready = ref(true);
            return () =>
              h("div", [
                h("button", { onClick: () => (ready.value = !ready.value) }, [
                  "Turn",
                ]),
                h(
                  KozmosRoutePreviewPanel,
                  { ...own, status: ready.value ? "ready" : "calculating" },
                  { statusContent: () => "Wait" },
                ),
              ]);
          },
          steps: [
            focus("Quickest"),
            focus("Step-free"),
            () => press(button("Turn")!),
            () => press(button("Turn")!),
            focus("Step-free"),
          ],
        });
        expect(react.heard).toEqual(["by 236", "by 236"]);
        expect(vue.heard).toEqual(react.heard);
      } finally {
        rects.mockRestore();
        visible.mockRestore();
        Reflect.deleteProperty(Element.prototype, "scrollBy");
      }
    });

    it("routes that share an id are each drawn as they change, and Vue is told nothing twice", async () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const shared = [
        { ...quickest, label: "First" },
        { ...stepFree, label: "Second", id: "shared" },
        { ...stepFree, label: "Third", id: "shared" },
        { ...stepFree, label: "Fourth" },
      ];
      const drawn = ref(shared);
      await mountVue(() =>
        h(KozmosRoutePreviewPanel, {
          ...words,
          options: drawn.value,
          status: "ready",
        }),
      );
      const labels = () =>
        [...document.querySelectorAll("[data-route-id]")].map(
          (each) => each.querySelector(".truncate")!.textContent,
        );
      expect(labels()).toEqual(["First", "Second", "Third", "Fourth"]);
      drawn.value = [...shared].reverse();
      await settle();
      expect(labels()).toEqual(["Fourth", "Third", "Second", "First"]);
      const said = warn.mock.calls.map(([words]) => String(words));
      warn.mockRestore();
      expect(said).toEqual([]);
    });

    it("what is said goes into a region already there, and each has its own", async () => {
      const status = ref<RouteReadiness>("ready");
      const notice = ref(false);
      await mountVue(() =>
        h(
          KozmosRoutePreviewPanel,
          { ...words, options, status: status.value },
          {
            statusContent: () => `Now ${status.value}`,
            alert: () => (notice.value ? "Busy" : h(Comment)),
          },
        ),
      );
      const regions = [
        ...document.querySelectorAll('[role="status"], [role="alert"]'),
      ];
      const said = () => regions.map((each) => each.textContent);
      expect(said()).toEqual(["", "", ""]);
      status.value = "calculating";
      await settle();
      expect(said()).toEqual(["Now calculating", "", ""]);
      status.value = "error";
      notice.value = true;
      await settle();
      expect(said()).toEqual(["", "Now error", "Busy"]);
      status.value = "ready";
      notice.value = false;
      await settle();
      expect(said()).toEqual(["", "", ""]);
      expect(regions.every((each) => each.isConnected)).toBe(true);
      expect(regions.map((each) => each.getAttribute("aria-live"))).toEqual([
        "polite",
        "assertive",
        "polite",
      ]);
    });
  },
);
