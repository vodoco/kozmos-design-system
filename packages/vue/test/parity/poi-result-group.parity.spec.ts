// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { Calendar as ReactCalendar } from "@kozmos-ds/icons";
import { Calendar as VueCalendar } from "@kozmos-ds/icons/vue";
import type { POIPresentation } from "@kozmos-ds/product-contracts";
import { h, ref } from "vue";
import { defaultPOIResultGroupShowMoreLabel } from "#kozmos-recipes";
import { KozmosPOIResultGroup } from "../../src/index";
import { e, serverBoth, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { $, buttonNamed, clickAt, run, selectOf, shared } from "./poi-results";

/**
 * What the stories parity check cannot draw from React's args, drawn in
 * both on the server: React's Collapsed, Expanded, SingleBranch and
 * NumberedMixedStates, whose meta's select and action the reader cannot
 * read. Then each state React's tests draw (POIResultGroup.test.tsx, and
 * the presentation and host-action tests that pass through a group): the
 * count of what is hidden, the members as rows, numbered or not, in either
 * presentation, each summary in its language, and the control's words,
 * the default the recipe's own. Then, mounted, the control (wave S4's
 * risk, `v-model:expanded`): open and closed again, held by the product
 * whatever it is told, and a member as capable as a card alone.
 */
type Props = Record<string, unknown>;
const noop = () => {};

/** React's story's branch. */
const branch = (
  id: string,
  floorLabel: string,
  durationLabel: string,
  distanceLabel: string,
  resultIndex: number,
) => {
  const poi: POIPresentation = {
    id,
    name: "Starbucks",
    categoryLabel: "Coffeehouse",
    floorId: id,
    floorLabel,
    media: [],
    actions: ["navigate"],
  };
  return {
    poi,
    result: {
      poiId: id,
      resultIndex,
      selected: false,
      featured: false,
      floorId: id,
      travelEstimate: { durationSeconds: 240, durationLabel, distanceLabel },
    },
  };
};
const items = [
  branch("a", "Current floor", "4 min", "260 m", 1),
  branch("b", "Second floor", "5 min", "300 m", 2),
  branch("c", "Second floor", "7 min", "420 m", 3),
  branch("d", "Third floor", "8 min", "440 m", 4),
  branch("e", "Fourth floor", "10 min", "500 m", 5),
];
const metaArgs: Props = {
  onSelect: noop,
  onAction: noop,
  label: "Starbucks, 9 results",
};

/** The group in both, `icons` each framework's Calendar for `calendar`. */
const group = ({ icons, ...props }: Props) =>
  serverBoth(
    e(KozmosReact.POIResultGroup, {
      ...(props as unknown as KozmosReact.POIResultGroupProps),
      ...(icons ? { hostActionIcons: { calendar: ReactCalendar } } : {}),
    }),
    () =>
      h(KozmosPOIResultGroup, {
        ...(props as never),
        ...(icons ? { hostActionIcons: { calendar: VueCalendar } } : {}),
      }),
  );

/** React's NumberedMixedStates: three branches, the one selected `b`. */
const mixed = (selected: string) =>
  items.slice(0, 3).map((item, index) => ({
    poi: {
      ...item.poi,
      name:
        index === 0
          ? "Northfield Artisan Bakery & Coffee Roastery"
          : "Northfield Bakery",
      logo: {
        src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48'%3E%3Crect width='48' height='48' rx='16' fill='%23963816'/%3E%3Ctext x='24' y='30' text-anchor='middle' fill='white' font-family='serif' font-size='20'%3ENB%3C/text%3E%3C/svg%3E",
        alt: "",
      },
    },
    result: {
      ...item.result,
      resultIndex: 1234 + index,
      featured: index === 0,
      badge: index === 1 ? { label: "Alternative" } : undefined,
      selected: selected === item.poi.id,
      actions: [
        { action: "navigate" as const, label: "Go", primary: true },
        { action: "details" as const, label: "Details" },
      ],
    },
  }));

describe("KozmosPOIResultGroup draws what React's POIResultGroup draws", () => {
  const stories: Record<string, Props> = {
    Collapsed: { items },
    Expanded: { items, defaultExpanded: true },
    SingleBranch: { items: [items[0]] },
    NumberedMixedStates: {
      items: mixed("b"),
      numbered: true,
      defaultExpanded: true,
      label: "Northfield Bakery, three locations",
    },
  };
  for (const [name, args] of Object.entries(stories))
    it(`${name}: draws what React's story draws`, async () => {
      const { react, vue } = await group({ ...metaArgs, ...args });
      expect(react).toContain("kozmos-poi-result-group");
      expect(vue).toBe(react);
    });

  it("Collapsed: counts what it hides, in the recipe's words", async () => {
    const { react, vue } = await group({ ...metaArgs, items });
    expect(react).toContain('"Show 4 more"');
    expect(defaultPOIResultGroupShowMoreLabel(4)).toBe("Show 4 more");
    expect(vue).toBe(react);
  });
});

describe("KozmosPOIResultGroup draws each state as React's does", () => {
  const nine = [
    items[0],
    ...Array.from({ length: 8 }, (_, i) =>
      branch(`b${i}`, `Floor ${i + 2}`, "5 min", "300 m", i + 2),
    ),
  ];
  const drawn = async (props: Props) => {
    const { react, vue } = await group({ onSelect: noop, ...props });
    expect(vue).toBe(react);
    return react;
  };

  it("shows as many as it is told while collapsed, and counts the rest", async () => {
    for (const collapsedCount of [0, 1, 3, 9, 12])
      await drawn({ items: nine, collapsedCount });
    expect(await drawn({ items: nine })).toContain('"Show 8 more"');
    expect(await drawn({ items: [nine[0]] })).not.toContain(
      "<button aria-controls",
    );
  });

  it("draws open with Hide, in the product's words for both", async () => {
    expect(await drawn({ items: nine, defaultExpanded: true })).toContain(
      '"Hide"',
    );
    await drawn({
      items: nine,
      showMoreLabel: (hidden: number) => `${hidden} weitere`,
      hideLabel: "Weniger",
    });
    await drawn({ items: nine, defaultExpanded: true, hideLabel: "Weniger" });
    // Held by the product, the prop wins over the default.
    await drawn({ items: nine, expanded: true, defaultExpanded: false });
    await drawn({ items: nine, expanded: false, defaultExpanded: true });
  });

  it("draws an open group's header: its name, how many it holds and Hide (decision 293)", async () => {
    const HEADER = "kozmos-poi-result-group-header";
    const open = await drawn({ items: nine, defaultExpanded: true });
    expect(open).toContain(HEADER);
    expect(open).toMatch(/kozmos-poi-result-group-count[^]*?"9"/);
    // None closed, and none with nothing to fold.
    for (const props of [
      { items: nine },
      { items: [nine[0]], defaultExpanded: true },
      { items: nine, collapsedCount: 9, defaultExpanded: true },
    ])
      expect(await drawn(props)).not.toContain(HEADER);
    // The product's own words, and a first name in its own language.
    const [first, ...rest] = nine;
    const named = {
      ...first,
      result: { ...first.result, nameLanguage: "en-US" },
    };
    for (const words of [
      {},
      { name: "Kaffeehäuser" },
      { name: "", resultCountLabel: "" },
      { resultCountLabel: "9 Ergebnisse", hideLabel: "Weniger" },
    ])
      await drawn({ items: [named, ...rest], defaultExpanded: true, ...words });
  });

  it("numbers its members only when told to, in either presentation", async () => {
    for (const presentationStyle of ["sdk", "legacy"] as const)
      for (const numbered of [undefined, false, true])
        await drawn({
          items: mixed("b"),
          defaultExpanded: true,
          numbered,
          presentationStyle,
        });
  });

  it("passes every member the list's words and the map's floor", async () => {
    await drawn({
      items: nine.slice(0, 3).map((item) => ({
        ...item,
        result: {
          ...item.result,
          languageNotListed: true,
          summary: "La sucursal más cercana.",
          summaryLanguage: "es",
          travelEstimate: {
            durationSeconds: 45,
            durationLabel: "1 min",
            band: "nearby" as const,
          },
        },
      })),
      defaultExpanded: true,
      currentFloorId: "a",
      featuredLabel: "Destacado",
      languageNotListedLabel: "Idioma no indicado",
      actionsLabel: "Acciones",
      travelTimeBandLabels: { nearby: "Cerca" },
      idPrefix: "answer",
    });
  });

  it("draws a selected member's actions and the product's own, with its icons", async () => {
    const selected = {
      ...items[0],
      result: {
        ...items[0].result,
        selected: true,
        actions: [{ action: "navigate" as const, label: "Go" }],
        hostActions: [
          { id: "reserve", label: "Reserve", iconName: "calendar" },
        ],
      },
    };
    const html = await drawn({
      items: [selected, items[1]],
      icons: true,
      onAction: noop,
      onHostAction: noop,
    });
    expect(html).toContain('"Reserve"');
    // Without the group's listeners, its members' actions are disabled.
    await drawn({ items: [selected, items[1]], icons: true });
  });
});

describe("KozmosPOIResultGroup does what React's POIResultGroup does", () => {
  useOverlayPage();
  const nine = [
    items[0],
    ...Array.from({ length: 8 }, (_, i) =>
      branch(`b${i}`, `Floor ${i + 2}`, "5 min", "300 m", i + 2),
    ),
  ];
  const articles = () => document.querySelectorAll("article").length;
  const toggle = () => $<HTMLButtonElement>("section > button").click();

  it(
    "opens to every member and closes again, telling each change",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const counts: number[] = [];
      const { react, vue } = await run(
        {
          react: (on) => () =>
            e(KozmosReact.POIResultGroup, {
              items: nine,
              onSelect: on("select"),
              onExpandedChange: on("update:expanded"),
            }),
          vue: (on) => () =>
            h(KozmosPOIResultGroup, {
              items: nine,
              onSelect: on("select"),
              "onUpdate:expanded": on("update:expanded"),
            }),
        },
        [
          () => void counts.push(articles()),
          toggle,
          () => void counts.push(articles()),
          toggle,
          () => void counts.push(articles()),
        ],
      );
      expect(counts).toEqual([1, 9, 1, 1, 9, 1]);
      expect(react.calls).toEqual([
        ["update:expanded", true],
        ["update:expanded", false],
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "lets a product hold it: told of the press, it stays as the product says",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const held = shared<{ expanded?: boolean }>({ expanded: false });
      const { react, vue } = await run(
        {
          react: (on) =>
            function Held() {
              const { expanded } = held.useReact();
              return e(KozmosReact.POIResultGroup, {
                items: nine,
                expanded,
                onSelect: noop,
                onExpandedChange: on("update:expanded"),
              });
            },
          vue: (on) => () =>
            h(KozmosPOIResultGroup, {
              items: nine,
              expanded: held.vue().expanded,
              onSelect: noop,
              "onUpdate:expanded": on("update:expanded"),
            }),
        },
        [
          toggle,
          toggle,
          // Let go, it is as its own state left it: never moved while held.
          () => held.set({ expanded: undefined }),
          () => held.set({ expanded: true }),
          toggle,
        ],
        held.reset,
      );
      // Refused twice, it still asks to open; held open, it asks to close.
      expect(react.calls).toEqual([
        ["update:expanded", true],
        ["update:expanded", true],
        ["update:expanded", false],
      ]);
      expect(react.pages[2]).toBe(react.pages[0]);
      expect(react.pages[3]).toBe(react.pages[0]);
      expect(vue).toEqual(react);
    },
  );

  it("holds v-model:expanded as a template binds it", async () => {
    const open = ref(false);
    const { react, vue } = await run(
      {
        react: () =>
          function Bound() {
            const [expanded, setExpanded] = React.useState(false);
            return e(KozmosReact.POIResultGroup, {
              items: nine,
              expanded,
              onSelect: noop,
              onExpandedChange: setExpanded,
            });
          },
        vue: () => () =>
          h(KozmosPOIResultGroup, {
            items: nine,
            expanded: open.value,
            onSelect: noop,
            "onUpdate:expanded": (next: boolean) => {
              open.value = next;
            },
          }),
      },
      [toggle, toggle, toggle],
      () => {
        open.value = false;
      },
    );
    expect(vue).toEqual(react);
    expect(open.value).toBe(true);
  });

  it(
    "keeps a member as capable as a card alone: it selects, opens, acts and runs the product's action",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const members = [
        {
          ...items[0],
          result: {
            ...items[0].result,
            selected: true,
            actions: [{ action: "navigate" as const, label: "Go" }],
            hostActions: [{ id: "reserve", label: "Reserve" }],
          },
        },
        items[1],
      ];
      const { react, vue } = await run(
        {
          react: (on) => () =>
            e(KozmosReact.POIResultGroup, {
              items: members,
              defaultExpanded: true,
              onSelect: on("select"),
              onOpen: on("open"),
              onAction: on("action"),
              onHostAction: on("hostAction"),
            }),
          vue: (on) => () =>
            h(KozmosPOIResultGroup, {
              items: members,
              defaultExpanded: true,
              onSelect: on("select"),
              onOpen: on("open"),
              onAction: on("action"),
              onHostAction: on("hostAction"),
            }),
        },
        [
          () => buttonNamed("Go").click(),
          () => buttonNamed("Reserve").click(),
          () => clickAt(selectOf("b"), 1, 1_000),
          () => clickAt(selectOf("b"), 2, 1_100),
        ],
      );
      expect(react.calls).toEqual([
        ["action", "navigate", "a"],
        ["hostAction", "reserve", "a"],
        ["select", "b"],
        ["open", "b"],
      ]);
      expect(react.events.map((event) => event.eventName)).toEqual([
        "poi_result_action",
        "poi_result_action",
        "poi_result_selected",
        "poi_result_opened",
      ]);
      expect(vue).toEqual(react);
    },
  );

  it("selects on every tap of a member without an open, as a card alone does", async () => {
    const { react, vue } = await run(
      {
        react: (on) => () =>
          e(KozmosReact.POIResultGroup, {
            items,
            onSelect: on("select"),
          }),
        vue: (on) => () =>
          h(KozmosPOIResultGroup, { items, onSelect: on("select") }),
      },
      [
        () => clickAt(selectOf("a"), 1, 1_000),
        () => clickAt(selectOf("a"), 2, 1_100),
      ],
    );
    expect(react.calls).toEqual([
      ["select", "a"],
      ["select", "a"],
    ]);
    expect(vue).toEqual(react);
  });

  describe("Hide goes back to the group (decision 293)", () => {
    // jsdom lays nothing out, so the geometry is stated: a 200px tall view
    // at y=100, a header 48 tall, a group scrolled 1000 past, and each
    // control 20 into the view, under the header.
    const rect = (top: number, height: number) =>
      new DOMRect(0, top, 320, height);
    /** What scrolled, and how, and who had focus then. */
    let scrolled: string[] = [];
    let undo = () => {};
    afterEach(() => undo());
    const layOut = () => {
      const original = HTMLElement.prototype.scrollBy;
      HTMLElement.prototype.scrollBy = function (this: HTMLElement, options) {
        scrolled.push(
          `${this.dataset.testid} ${JSON.stringify(options)} ${document.activeElement?.textContent}`,
        );
      } as typeof original;
      const isScroller = (node: HTMLElement) =>
        node.dataset.testid === "scroller";
      const get = (
        name: "offsetHeight" | "clientHeight" | "scrollHeight",
        value: (node: HTMLElement) => number,
      ) =>
        vi
          .spyOn(HTMLElement.prototype, name, "get")
          .mockImplementation(function (this: HTMLElement) {
            return value(this);
          });
      const spies = [
        vi
          .spyOn(HTMLElement.prototype, "getBoundingClientRect")
          .mockImplementation(function (this: HTMLElement) {
            if (isScroller(this)) return rect(100, 200);
            if (this.tagName === "SECTION") return rect(-900, 150);
            return rect(120, 80);
          }),
        get("offsetHeight", () => 48),
        get("clientHeight", (node) => (isScroller(node) ? 200 : 0)),
        get("scrollHeight", (node) => (isScroller(node) ? 1000 : 0)),
      ];
      undo = () => {
        HTMLElement.prototype.scrollBy = original;
        for (const spy of spies) spy.mockRestore();
        undo = () => {};
      };
    };
    const box = { "data-testid": "scroller", style: { overflowY: "auto" } };
    const back = (behavior = "smooth") =>
      `scroller {"top":-1012,"behavior":"${behavior}"} Show 8 more`;

    /** A group in a scroller, in both, held as `held` says. */
    const inBoth = async (
      held: ReturnType<typeof shared<{ expanded?: boolean; motion?: string }>>,
      steps: (() => void)[],
    ) => {
      const seen: string[][] = [];
      const props = { items: nine, defaultExpanded: true, onSelect: noop };
      layOut();
      const { react, vue } = await run(
        {
          react: () =>
            function Held() {
              const { expanded, motion } = held.useReact();
              return e(
                "div",
                { ...box, "data-kozmos-motion": motion },
                e(KozmosReact.POIResultGroup, { ...props, expanded }),
              );
            },
          vue: () => () =>
            h("div", { ...box, "data-kozmos-motion": held.vue().motion }, [
              h(KozmosPOIResultGroup, {
                ...props,
                expanded: held.vue().expanded,
              }),
            ]),
        },
        steps.flatMap((step) => [step, () => void seen.push([...scrolled])]),
        () => {
          held.reset();
          scrolled = [];
        },
      );
      expect(vue).toEqual(react);
      const half = seen.length / 2;
      expect(seen.slice(half)).toEqual(seen.slice(0, half));
      return seen.slice(0, half);
    };
    const hide = () =>
      $<HTMLButtonElement>(".kozmos-poi-result-group-header button").click();

    it(
      "from either place, with focus on Show more, gliding or jumping",
      { timeout: STEPS_TIMEOUT },
      async () => {
        const held = shared<{ expanded?: boolean; motion?: string }>({});
        const seen = await inBoth(held, [
          hide,
          toggle,
          () => held.set({ motion: "reduced" }),
          toggle,
        ]);
        expect(seen).toEqual([
          [back()],
          [back()],
          [back()],
          [back(), back("auto")],
        ]);
      },
    );

    it(
      "once the product that holds it has folded it, and never when it refuses or answers too late",
      { timeout: STEPS_TIMEOUT },
      async () => {
        const held = shared<{ expanded?: boolean; motion?: string }>({
          expanded: true,
        });
        const seen = await inBoth(held, [
          hide,
          () => held.set({ expanded: false }),
          () => held.set({ expanded: true }),
          // Folded by the product alone.
          () => held.set({ expanded: false }),
          () => held.set({ expanded: true }),
          hide,
          () =>
            void document.body.dispatchEvent(
              new Event("pointerdown", { bubbles: true }),
            ),
          () => held.set({ expanded: false }),
        ]);
        expect(seen[0]).toEqual([]);
        for (const later of seen.slice(1)) expect(later).toEqual([back()]);
      },
    );

    it("brings a control the keyboard reaches out from under the header, and none that is pressed", async () => {
      let keyboard = true;
      const matches = HTMLElement.prototype.matches;
      const spy = vi
        .spyOn(HTMLElement.prototype, "matches")
        .mockImplementation(function (this: HTMLElement, selector: string) {
          return selector === ":focus-visible"
            ? keyboard
            : matches.call(this, selector);
        });
      const focus = (selector: string, by: boolean) => () => {
        keyboard = by;
        $<HTMLButtonElement>(selector).focus();
      };
      const seen = await inBoth(
        shared<{ expanded?: boolean; motion?: string }>({}),
        [
          focus(".kozmos-poi-result-group-header button", true),
          focus("li button", true),
          focus("li + li button", false),
        ],
      );
      spy.mockRestore();
      expect(seen.map((calls) => calls.length)).toEqual([0, 1, 1]);
      expect(seen[1][0]).toContain('{"top":-40,"behavior":"instant"}');
    });
  });
});
