// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { Calendar as ReactCalendar } from "@kozmos-ds/icons";
import { Calendar as VueCalendar } from "@kozmos-ds/icons/vue";
import type { POIPresentation } from "@kozmos-ds/product-contracts";
import { h, type VNode } from "vue";
import {
  KozmosButton,
  KozmosEmptyState,
  KozmosPOIResultList,
  KozmosThemeProvider,
  type KozmosPOIResultListEntry,
  type KozmosPOIResultListItem,
} from "../../src/index";
import { e, serverBoth, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import {
  $,
  buttonNamed,
  clickAt,
  run,
  selectOf,
  shared,
  type Step,
} from "./poi-results";

/**
 * What the stories parity check cannot draw from React's args, drawn in
 * both on the server: React's Default, QuickAccessNumbered, its right to
 * left and SelectionComesIntoView, whose meta's results and select the
 * reader cannot read. Then each state React's tests draw (POIResultList's
 * tests, its ids, and SearchPolish's empty slot): every card's and group's
 * words passed on, the selection the list decides, groups inline, the
 * numbers, the header, the empty slot padded for words and not for an
 * EmptyState, which it makes compact, and the ids with a prefix. Then,
 * mounted: a press, a double tap and an action through the list, a group's
 * change told with its id, and the selected result brought into view (row
 * 70, wave S4's risk): by its scroller alone, a declared one, not a box
 * that clips, the page, once, again after its action row opens, a jump
 * when motion is reduced, off, and a selection that comes before its
 * results (F2).
 */
type Props = Record<string, unknown>;
const noop = () => {};

const pois: POIPresentation[] = [
  {
    id: "baskin-robbins",
    name: "Baskin-Robbins",
    categoryLabel: "Dining",
    floorId: "2",
    floorLabel: "Second floor",
    media: [],
    actions: ["navigate"],
  },
  {
    id: "burger-king",
    name: "Burger King",
    categoryLabel: "Dining",
    floorId: "1",
    floorLabel: "First floor",
    media: [],
    actions: ["navigate"],
  },
];
const metaArgs: Props = {
  className: "w-full max-w-[26rem]",
  items: pois.map((poi, index) => ({
    poi,
    result: {
      poiId: poi.id,
      resultIndex: index + 1,
      selected: index === 0,
      featured: index === 0,
      floorId: poi.floorId,
      travelEstimate: {
        durationSeconds: 120 + index * 60,
        durationLabel: `${2 + index} min`,
      },
    },
  })),
  onSelect: noop,
  resultCountLabel: "2 results",
};

const dining = (
  id: string,
  name: string,
  resultIndex: number,
  minutes: number,
  floorLabel = "First floor",
): KozmosPOIResultListItem => ({
  poi: {
    id,
    name,
    categoryLabel: "Dining",
    floorId: "1",
    floorLabel,
    media: [],
    actions: ["navigate"],
  },
  result: {
    poiId: id,
    resultIndex,
    selected: false,
    featured: false,
    floorId: "1",
    travelEstimate: {
      durationSeconds: minutes * 60,
      durationLabel: `${minutes} min`,
    },
  },
});
const featuredBurgerKing = dining("burger-king", "Burger King", 6, 2);
const quickAccessDining: KozmosPOIResultListEntry[] = [
  {
    ...featuredBurgerKing,
    result: { ...featuredBurgerKing.result, featured: true },
  },
  dining("starbucks", "Starbucks", 1, 3),
  dining("mcdonalds", "McDonald's", 2, 4),
  {
    id: "costa",
    label: "Costa Coffee, 2 results",
    items: [
      dining("costa-1", "Costa Coffee", 3, 5),
      dining("costa-2", "Costa Coffee", 4, 6, "Second floor"),
    ],
    collapsedCount: 2,
  },
  dining("pret", "Pret A Manger", 5, 7),
];
const manyResults: KozmosPOIResultListItem[] = Array.from(
  { length: 12 },
  (_, index) => ({
    poi: {
      id: `gate-${index + 1}`,
      name: `Gate B${index + 1}`,
      categoryLabel: "Gates",
      floorId: "1",
      floorLabel: "Departures",
      media: [],
      actions: ["navigate"],
    },
    result: {
      poiId: `gate-${index + 1}`,
      resultIndex: index + 1,
      selected: false,
      featured: false,
      floorId: "1",
      actions: [{ action: "navigate", label: "Go", primary: true }],
    },
  }),
);

/**
 * The list's props in both: `className` is Vue's `class`, `icons` each
 * framework's Calendar, and `emptyState` and `header` React's nodes and
 * Vue's slots: words, or `{ title }` for an EmptyState.
 */
const listProps = ({
  className,
  icons,
  emptyState,
  header,
  ...props
}: Props) => {
  const node = (value: unknown, react: boolean) =>
    value && typeof value === "object"
      ? react
        ? e(KozmosReact.EmptyState, value as KozmosReact.EmptyStateProps)
        : h(KozmosEmptyState, value as never)
      : (value as string | undefined);
  return {
    react: {
      ...props,
      className,
      ...(icons ? { hostActionIcons: { calendar: ReactCalendar } } : {}),
      ...(emptyState === undefined
        ? {}
        : { emptyState: node(emptyState, true) }),
      ...(header === undefined ? {} : { header: node(header, true) }),
    } as unknown as KozmosReact.POIResultListProps,
    vue: {
      props: {
        ...props,
        class: className,
        ...(icons ? { hostActionIcons: { calendar: VueCalendar } } : {}),
      },
      slots: {
        ...(emptyState === undefined
          ? {}
          : { emptyState: () => [node(emptyState, false) as VNode] }),
        ...(header === undefined
          ? {}
          : { header: () => [node(header, false) as VNode] }),
      },
    },
  };
};
const reactList = (props: Props) =>
  e(KozmosReact.POIResultList, listProps(props).react);
const vueList = (props: Props) => {
  const { vue } = listProps(props);
  return h(KozmosPOIResultList, vue.props as never, vue.slots);
};
const list = (props: Props) =>
  serverBoth(reactList(props), () => vueList(props));

describe("KozmosPOIResultList draws what React's POIResultList draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await list(metaArgs);
    expect(react).toContain('"2 results"');
    expect(vue).toBe(react);
  });

  const quickAccess = {
    ...metaArgs,
    items: quickAccessDining,
    numbered: true,
    resultCountLabel: "6 dining places",
    selectedPoiId: "starbucks",
  };

  it("QuickAccessNumbered: draws what React's story draws", async () => {
    const { react, vue } = await list(quickAccess);
    expect(react).toContain('data-result-group="costa"');
    expect(vue).toBe(react);
  });

  it("QuickAccessNumberedRightToLeft: draws what React's story draws", async () => {
    const { react, vue } = await serverBoth(
      e(
        KozmosReact.ThemeProvider,
        { dir: "rtl", theme: "light" },
        reactList(quickAccess),
      ),
      () =>
        h(KozmosThemeProvider, { dir: "rtl", theme: "light" }, () => [
          vueList(quickAccess),
        ]),
    );
    expect(react).toContain('dir="rtl"');
    expect(vue).toBe(react);
  });

  it("SelectionComesIntoView: draws what React's story draws", async () => {
    const args = {
      ...metaArgs,
      items: manyResults,
      resultCountLabel: "12 results",
      onSelect: noop,
      selectedPoiId: undefined,
    };
    const { react, vue } = await serverBoth(
      e(
        "div",
        { className: "flex w-full max-w-[26rem] flex-col gap-3" },
        e(
          "div",
          { className: "flex flex-wrap gap-2" },
          e(
            KozmosReact.Button,
            { size: "sm", onClick: noop },
            "Tap the pin for B11",
          ),
          e(
            KozmosReact.Button,
            { size: "sm", variant: "outline", onClick: noop },
            "Tap the pin for B2",
          ),
        ),
        e(
          "div",
          {
            className: "rounded-container bg-muted p-3",
            "data-kozmos-scroller": "",
            style: { height: 320, overflowY: "hidden" },
          },
          reactList(args),
        ),
      ),
      () =>
        h("div", { class: "flex w-full max-w-[26rem] flex-col gap-3" }, [
          h("div", { class: "flex flex-wrap gap-2" }, [
            h(
              KozmosButton,
              { size: "sm", onClick: noop },
              () => "Tap the pin for B11",
            ),
            h(
              KozmosButton,
              { size: "sm", variant: "outline", onClick: noop },
              () => "Tap the pin for B2",
            ),
          ]),
          h(
            "div",
            {
              class: "rounded-container bg-muted p-3",
              "data-kozmos-scroller": "",
              style: { height: "320px", overflowY: "hidden" },
            },
            [vueList(args)],
          ),
        ]),
    );
    expect(react).toContain('"Gate B12"');
    expect(vue).toBe(react);
  });

  // LongGroupsInTheSheet, the same groups in AdaptiveMapShell's sheet, is
  // drawn here as they are without it: Vue draws the shell from SDK S9.
  for (const [name, counts, selectedPoiId] of [
    ["LongGroups", [250, 238, 12], undefined],
    ["LongGroupsOpen and LongGroupsInTheSheet", [8, 8, 12], "Phone Room-4"],
  ] as const)
    it(`${name}: draws what React's story draws`, async () => {
      let index = 0;
      const items: KozmosPOIResultListEntry[] = [
        "Phone Pod",
        "Phone Room",
        "Phone Room - Casual",
      ].map((group, at) => ({
        id: group,
        label: `${group}, ${counts[at]} results`,
        defaultExpanded: selectedPoiId && at < 2 ? true : undefined,
        items: Array.from({ length: counts[at] }, (_, member) => {
          const item = dining(`${group}-${member + 1}`, group, ++index, 2);
          return {
            ...item,
            result: {
              ...item.result,
              actions: [{ action: "navigate", label: "Go", primary: true }],
            },
          };
        }),
      }));
      const { react, vue } = await list({
        ...metaArgs,
        items,
        numbered: true,
        resultCountLabel: `${index} results`,
        selectedPoiId,
      });
      expect(react.split("kozmos-poi-result-group-header")).toHaveLength(
        selectedPoiId ? 3 : 1,
      );
      expect(vue).toBe(react);
    });
});

describe("KozmosPOIResultList draws each state as React's does", () => {
  const drawn = async (props: Props) => {
    const { react, vue } = await list({
      onSelect: noop,
      resultCountLabel: "Results",
      ...props,
    });
    expect(vue).toBe(react);
    return react;
  };
  const grouped: KozmosPOIResultListEntry[] = [
    dining("one", "Baskin-Robbins", 1, 2),
    {
      id: "starbucks",
      label: "Starbucks, 3 results",
      items: [
        dining("s-1", "Starbucks", 2, 3),
        dining("s-2", "Starbucks", 3, 4, "Second floor"),
        dining("s-3", "Starbucks", 4, 5, "Third floor"),
      ],
    },
  ];

  it("decides the selection, a group's member included, only when it is given one", async () => {
    for (const selectedPoiId of [undefined, "one", "s-1", "s-3", "elsewhere"])
      await drawn({ items: grouped, selectedPoiId });
    await drawn({
      items: grouped.map((entry) =>
        "items" in entry
          ? { ...entry, defaultExpanded: true }
          : { ...entry, result: { ...entry.result, selected: true } },
      ),
    });
  });

  it("passes every card and group its words, the map's floor, numbers and the walk's bands", async () => {
    for (const presentationStyle of [undefined, "legacy"] as const)
      for (const numbered of [undefined, true])
        await drawn({
          items: grouped.map((entry) =>
            "items" in entry
              ? {
                  ...entry,
                  expanded: true,
                  items: entry.items.map((item) => ({
                    ...item,
                    result: {
                      ...item.result,
                      languageNotListed: true,
                      summary: "La sucursal más cercana.",
                      summaryLanguage: "es",
                    },
                  })),
                }
              : {
                  ...entry,
                  result: {
                    ...entry.result,
                    travelEstimate: {
                      durationSeconds: 45,
                      durationLabel: "1 min",
                      band: "nearby" as const,
                    },
                  },
                },
          ),
          presentationStyle,
          numbered,
          currentFloorId: "1",
          featuredLabel: "Destacado",
          languageNotListedLabel: "Idioma no indicado",
          actionsLabel: "Acciones",
          travelTimeBandLabels: { nearby: "Cerca" },
          label: "Lugares",
        });
  });

  it("says a group's two words in the visitor's language", async () => {
    expect(
      await drawn({
        items: grouped,
        showMoreLabel: (hidden: number) => `${hidden} weitere`,
        hideLabel: "Weniger",
      }),
    ).toContain('"2 weitere"');
    expect(
      await drawn({
        items: grouped.map((entry) =>
          "items" in entry ? { ...entry, defaultExpanded: true } : entry,
        ),
        hideLabel: "Weniger",
      }),
    ).toContain('"Weniger"');
  });

  it("gives an open group's header the entry's name and count (decision 293)", async () => {
    const open = (words: Props = {}) =>
      drawn({
        items: grouped.map((entry) =>
          "items" in entry
            ? { ...entry, defaultExpanded: true, ...words }
            : entry,
        ),
      });
    expect(await open()).toContain("kozmos-poi-result-group-header");
    const html = await open({ name: "Phone Pods", resultCountLabel: "3 pods" });
    expect(html).toContain('"Phone Pods"');
    expect(html).toContain('"3 pods"');
  });

  it("holds a notice in its own region, above the results, and none when it is not given", async () => {
    expect(
      await drawn({ items: grouped, header: "Showing results near Gate B" }),
    ).toContain('<div class="mb-3">');
    expect(await drawn({ items: grouped })).not.toContain("mb-3");
  });

  it("pads words in the empty slot, never an EmptyState, which it makes compact", async () => {
    const words = await drawn({
      items: [],
      emptyState: "No places match these filters.",
    });
    expect(words).toContain("p-6");
    const state = await drawn({
      items: [],
      emptyState: { title: "No results", description: "Try another word." },
    });
    expect(state).not.toContain("p-6");
    expect(state).toContain('data-size="compact"');
    // An explicit size on the EmptyState still wins.
    await drawn({
      items: [],
      emptyState: { title: "No results", size: "default" },
    });
    await drawn({ items: [] });
  });

  it("names its results from its prefix, and keeps today's ids without one", async () => {
    for (const idPrefix of [undefined, "answer"])
      await drawn({
        items: grouped.map((entry) =>
          "items" in entry
            ? { ...entry, expanded: true }
            : {
                ...entry,
                result: {
                  ...entry.result,
                  selected: true,
                  actions: [{ action: "navigate" as const, label: "Go" }],
                },
              },
        ),
        idPrefix,
        onAction: noop,
      });
  });

  it("hands its host actions and their icons to its cards and its groups", async () => {
    const hosted = (item: KozmosPOIResultListItem) => ({
      ...item,
      result: {
        ...item.result,
        hostActions: [
          { id: "reserve", label: "Reserve", iconName: "calendar" },
        ],
      },
    });
    expect(
      await drawn({
        items: [
          hosted(dining("one", "Baskin-Robbins", 1, 2)),
          {
            id: "starbucks",
            items: [hosted(dining("s-1", "Starbucks", 2, 3))],
          },
        ],
        selectedPoiId: "s-1",
        icons: true,
        onHostAction: noop,
      }),
    ).toContain('"Reserve"');
  });
});

// --------------------------------------------------------------------------
// Mounted: a press through the list, and the selection brought into view.
// --------------------------------------------------------------------------

describe("KozmosPOIResultList does what React's POIResultList does", () => {
  useOverlayPage();
  const poi = (id: string, name: string): POIPresentation => ({
    id,
    name,
    media: [],
    actions: [],
  });
  const result = (poiId: string, resultIndex: number) => ({
    poiId,
    resultIndex,
    selected: false,
    featured: false,
  });
  const items: KozmosPOIResultListEntry[] = [
    { poi: poi("cafe", "Bean & Leaf Café"), result: result("cafe", 0) },
    {
      id: "shoes",
      label: "Tessel Shoes, 2 results",
      items: [
        { poi: poi("shoes-1", "Tessel Shoes"), result: result("shoes-1", 1) },
        {
          poi: poi("shoes-2", "Tessel Shoes Outlet"),
          result: result("shoes-2", 2),
        },
      ],
      defaultExpanded: true,
    },
  ];
  /** The list in each framework, with every listener the list takes. */
  const pressed = (props: Props, steps: Step[], open = true) =>
    run(
      {
        react: (on) => () =>
          e(KozmosReact.POIResultList, {
            items,
            resultCountLabel: "3 results",
            onSelect: on("select"),
            onOpen: open ? on("open") : undefined,
            onAction: on("action"),
            onHostAction: on("hostAction"),
            onGroupExpandedChange: on("groupExpandedChange"),
            ...props,
          } as KozmosReact.POIResultListProps),
        vue: (on) => () =>
          h(KozmosPOIResultList, {
            items,
            resultCountLabel: "3 results",
            onSelect: on("select"),
            onOpen: open ? on("open") : undefined,
            onAction: on("action"),
            onHostAction: on("hostAction"),
            onGroupExpandedChange: on("groupExpandedChange"),
            ...(props as never),
          }),
      },
      steps,
    );
  const names = (calls: unknown[][]) => calls.map((call) => call.join(" "));

  it(
    "opens on a double click and on two quick taps, a group's member too: one selection, then one open",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await pressed({}, [
        () => clickAt(selectOf("cafe"), 1, 1_000),
        () => clickAt(selectOf("cafe"), 2, 1_100),
        () => clickAt(selectOf("shoes-2"), 1, 5_000),
        () => clickAt(selectOf("shoes-2"), 1, 5_200),
      ]);
      expect(names(react.calls)).toEqual([
        "select cafe",
        "open cafe",
        "select shoes-2",
        "open shoes-2",
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "selects, not opens, when the first click of a double click landed elsewhere, and always from the keyboard",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await pressed({}, [
        () => clickAt(selectOf("shoes-1"), 1, 1_000),
        () => clickAt(selectOf("shoes-2"), 2, 1_100),
        () => clickAt(selectOf("cafe"), 2, 1_200),
        () => clickAt(selectOf("cafe"), 0, 9_000),
        () => clickAt(selectOf("cafe"), 0, 9_100),
      ]);
      expect(names(react.calls)).toEqual([
        "select shoes-1",
        "select shoes-2",
        "select cafe",
        "select cafe",
        "select cafe",
      ]);
      expect(vue).toEqual(react);
    },
  );

  it("selects on every tap without an open, as before", async () => {
    const { react, vue } = await pressed(
      {},
      [
        () => clickAt(selectOf("cafe"), 1, 1_000),
        () => clickAt(selectOf("cafe"), 2, 1_100),
      ],
      false,
    );
    expect(names(react.calls)).toEqual(["select cafe", "select cafe"]);
    expect(vue).toEqual(react);
  });

  it(
    "forwards a selected result's actions, the product's own, and tells which group opened",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const acting: KozmosPOIResultListEntry[] = [
        {
          poi: poi("cafe", "Bean & Leaf Café"),
          result: {
            ...result("cafe", 0),
            actions: [{ action: "navigate", label: "Go" }],
            hostActions: [{ id: "reserve", label: "Reserve" }],
          },
        },
        {
          id: "shoes",
          items: [
            {
              poi: poi("shoes-1", "Tessel Shoes"),
              result: result("shoes-1", 1),
            },
            {
              poi: poi("shoes-2", "Tessel Shoes Outlet"),
              result: result("shoes-2", 2),
            },
          ],
        },
      ];
      const { react, vue } = await pressed(
        { items: acting, selectedPoiId: "cafe" },
        [
          () => buttonNamed("Go").click(),
          () => buttonNamed("Reserve").click(),
          () => buttonNamed("Show 1 more").click(),
          () => buttonNamed("Hide").click(),
        ],
      );
      expect(names(react.calls)).toEqual([
        "action navigate cafe",
        "hostAction reserve cafe",
        "groupExpandedChange shoes true",
        "groupExpandedChange shoes false",
      ]);
      expect(vue).toEqual(react);
    },
  );

  it("holds a group open from its entry's `expanded`, telling each press", async () => {
    const held = shared({ open: false });
    const entries = (open: boolean): KozmosPOIResultListEntry[] => [
      items[0],
      {
        ...(items[1] as object),
        defaultExpanded: false,
        expanded: open,
      } as KozmosPOIResultListEntry,
    ];
    const { react, vue } = await run(
      {
        react: (on) =>
          function Held() {
            const { open } = held.useReact();
            return e(KozmosReact.POIResultList, {
              items: entries(open),
              resultCountLabel: "3 results",
              onSelect: noop,
              onGroupExpandedChange: on("groupExpandedChange"),
            });
          },
        vue: (on) => () =>
          h(KozmosPOIResultList, {
            items: entries(held.vue().open),
            resultCountLabel: "3 results",
            onSelect: noop,
            onGroupExpandedChange: on("groupExpandedChange"),
          }),
      },
      [
        () => buttonNamed("Show 1 more").click(),
        () => held.set({ open: true }),
        () => buttonNamed("Hide").click(),
      ],
      held.reset,
    );
    expect(names(react.calls)).toEqual([
      "groupExpandedChange shoes true",
      "groupExpandedChange shoes false",
    ]);
    expect(react.pages[1]).toBe(react.pages[0]);
    expect(vue).toEqual(react);
  });

  // ------------------------------------------------------------------------
  // Bringing the selected result into view (row 70). jsdom lays nothing
  // out, so the geometry is stated, by prototype, as each card mounts: a
  // 200px view at y=100 over a list 1000px tall, as React's tests state it.
  // ------------------------------------------------------------------------

  const view = { top: 100, height: 200 };
  const rect = (top: number, height: number) =>
    new DOMRect(0, top, 320, height);
  const results: KozmosPOIResultListItem[] = Array.from(
    { length: 10 },
    (_, index) => ({
      poi: {
        id: `poi-${index}`,
        name: "Burger King",
        floorId: "2",
        floorLabel: "Second floor",
        media: [],
        actions: ["navigate"],
      },
      result: {
        poiId: `poi-${index}`,
        resultIndex: index,
        selected: false,
        featured: false,
        floorId: "2",
      },
    }),
  );
  let restore: (() => void)[] = [];
  afterEach(() => {
    for (const undo of restore) undo();
    restore = [];
  });
  /** What scrolled, and how, in the order asked: the scroller or the page. */
  let scrolled: string[] = [];
  const layOut = (
    cards: Record<string, number>,
    groups: Record<string, number> = {},
    page?: { clientHeight: number; scrollHeight: number },
  ) => {
    const original = HTMLElement.prototype.scrollBy;
    HTMLElement.prototype.scrollBy = function (this: HTMLElement, options) {
      scrolled.push(
        `${this.dataset.testid ?? this.tagName} ${JSON.stringify(options)}`,
      );
    } as typeof original;
    const html = document.documentElement;
    const spies = [
      vi
        .spyOn(HTMLElement.prototype, "getBoundingClientRect")
        .mockImplementation(function (this: HTMLElement) {
          if (this.dataset.testid === "scroller")
            return rect(view.top, view.height);
          const card = this.dataset.poiId;
          if (card !== undefined && card in cards) return rect(cards[card], 80);
          const group = this.dataset.resultGroup;
          if (group !== undefined && group in groups)
            return rect(groups[group], 120);
          return rect(0, 0);
        }),
      vi
        .spyOn(HTMLElement.prototype, "clientHeight", "get")
        .mockImplementation(function (this: HTMLElement) {
          if (page && this === html) return page.clientHeight;
          return this.dataset.testid === "scroller" ? view.height : 0;
        }),
      vi
        .spyOn(HTMLElement.prototype, "scrollHeight", "get")
        .mockImplementation(function (this: HTMLElement) {
          if (page && this === html) return page.scrollHeight;
          return this.dataset.testid === "scroller" ? 1000 : 0;
        }),
      vi.spyOn(window, "scrollBy").mockImplementation(((
        options: ScrollToOptions,
      ) => {
        scrolled.push(`page ${JSON.stringify(options)}`);
      }) as typeof window.scrollBy),
    ];
    restore.push(() => {
      HTMLElement.prototype.scrollBy = original;
      for (const spy of spies) spy.mockRestore();
    });
  };

  /**
   * The list in a scroller (or in the page, `scroller: false`), in both,
   * drawn from a state each change sets (a step is taken as it is); what
   * had scrolled in each after mounting and after each change.
   */
  const scrolls = async (
    initial: Props,
    changes: (Props | Step)[],
    options: {
      overflowY?: string;
      declares?: boolean;
      reduced?: boolean;
      scroller?: boolean;
    } = {},
  ) => {
    const state = shared<Props>(initial);
    const {
      overflowY = "auto",
      declares = false,
      reduced = false,
      scroller = true,
    } = options;
    const box = {
      "data-kozmos-scroller": declares ? "" : undefined,
      "data-testid": "scroller",
      style: { overflowY },
    };
    const around = (child: React.ReactElement) => {
      const inner = scroller ? e("div", box, child) : child;
      return reduced
        ? e("div", { "data-kozmos-motion": "reduced" }, inner)
        : inner;
    };
    const aroundVue = (child: VNode) => {
      const inner = scroller ? h("div", box, [child]) : child;
      return reduced
        ? h("div", { "data-kozmos-motion": "reduced" }, [inner])
        : inner;
    };
    const seen: string[][] = [];
    const mark = () => void seen.push([...scrolled]);
    const steps = changes.flatMap((change) => [
      typeof change === "function" ? change : () => state.set(change),
      mark,
    ]);
    await run(
      {
        react: () =>
          function Listed() {
            const props = state.useReact();
            return around(
              e(KozmosReact.POIResultList, {
                items: results,
                onSelect: noop,
                resultCountLabel: "10 results",
                ...props,
              } as KozmosReact.POIResultListProps),
            );
          },
        vue: () => () =>
          aroundVue(
            h(KozmosPOIResultList, {
              items: results,
              onSelect: noop,
              resultCountLabel: "10 results",
              ...(state.vue() as never),
            }),
          ),
      },
      [mark, ...steps],
      () => {
        state.reset();
        scrolled = [];
      },
    );
    const half = seen.length / 2;
    return { react: seen.slice(0, half), vue: seen.slice(half) };
  };
  const by = (top: number, behavior = "smooth") =>
    `scroller {"top":${top},"behavior":"${behavior}"}`;
  /** The card's action row has opened: it is taller, and its animation ends. */
  const actionRowOpens = () => {
    const card = $('[data-poi-id="poi-8"]');
    card.getBoundingClientRect = () => rect(208, 140);
    card.dispatchEvent(new Event("animationend", { bubbles: true }));
  };
  const starbucks: KozmosPOIResultListEntry = {
    id: "starbucks",
    label: "Starbucks, 3 results",
    items: ["s-1", "s-2", "s-3"].map((id, index) => ({
      ...results[index],
      poi: { ...results[index].poi, id },
      result: { ...results[index].result, poiId: id },
    })),
  };

  it("scrolls its scroller, and only its scroller, to a result below the view, and back up", async () => {
    layOut({ "poi-8": 500, "poi-1": 20 });
    const { react, vue } = await scrolls({}, [
      { selectedPoiId: "poi-8" },
      { selectedPoiId: "poi-1" },
    ]);
    // The card's bottom (580) to the view's (300), and 12px of the next.
    expect(react).toEqual([[], [by(292)], [by(292), by(-92)]]);
    expect(vue).toEqual(react);
  });

  it("brings a member of an open group in below the group's header (decision 293)", async () => {
    layOut({ "s-2": 120 });
    const tall = vi
      .spyOn(HTMLElement.prototype, "offsetHeight", "get")
      .mockReturnValue(48);
    restore.push(() => tall.mockRestore());
    const { react, vue } = await scrolls(
      { items: [{ ...starbucks, defaultExpanded: true }] },
      [{ selectedPoiId: "s-2" }],
    );
    // In the view (100 to 300) it is under the header's 48.
    expect(react).toEqual([[], [by(-40)]]);
    expect(vue).toEqual(react);
  });

  it("scrolls a sheet that hides its overflow and says it scrolls, and leaves a box that only clips", async () => {
    layOut({ "poi-8": 500 });
    const sheet = await scrolls({}, [{ selectedPoiId: "poi-8" }], {
      overflowY: "hidden",
      declares: true,
    });
    expect(sheet.react).toEqual([[], [by(292)]]);
    expect(sheet.vue).toEqual(sheet.react);
    const clips = await scrolls({}, [{ selectedPoiId: "poi-8" }], {
      overflowY: "hidden",
    });
    expect(clips.react).toEqual([[], []]);
    expect(clips.vue).toEqual(clips.react);
  });

  it("brings in a result that is already selected as the list appears, and leaves one in view", async () => {
    layOut({ "poi-8": 500, "poi-2": 150 });
    const { react, vue } = await scrolls({ selectedPoiId: "poi-8" }, [
      { selectedPoiId: "poi-2" },
    ]);
    expect(react).toEqual([[by(292)], [by(292)]]);
    expect(vue).toEqual(react);
  });

  it("scrolls the page when nothing around the list does", async () => {
    layOut({ "poi-8": 900 }, {}, { clientHeight: 600, scrollHeight: 2000 });
    const { react, vue } = await scrolls({}, [{ selectedPoiId: "poi-8" }], {
      scroller: false,
    });
    // The card's bottom (980) to the viewport's (600), and 12px more.
    expect(react).toEqual([[], ['page {"top":392,"behavior":"smooth"}']]);
    expect(vue).toEqual(react);
  });

  it("jumps rather than glides when motion is reduced, and stays put when told to", async () => {
    layOut({ "poi-8": 500 });
    const reduced = await scrolls({}, [{ selectedPoiId: "poi-8" }], {
      reduced: true,
    });
    expect(reduced.react).toEqual([[], [by(292, "auto")]]);
    expect(reduced.vue).toEqual(reduced.react);
    const off = await scrolls({ scrollSelectedIntoView: false }, [
      { selectedPoiId: "poi-8" },
    ]);
    expect(off.react).toEqual([[], []]);
    expect(off.vue).toEqual(off.react);
  });

  it(
    "brings the card in again once its action row has opened, whatever the product re-renders meanwhile",
    { timeout: STEPS_TIMEOUT },
    async () => {
      layOut({ "poi-8": 500 });
      const { react, vue } = await scrolls({ items: [...results] }, [
        { items: [...results], selectedPoiId: "poi-8" },
        { items: [...results] },
        actionRowOpens,
      ]);
      expect(react.at(-2)).toEqual([by(292)]);
      expect(react.at(-1)).toEqual([by(292), by(60)]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "brings a late result in when its results arrive, through a batch without it, once, and again when it comes back",
    { timeout: STEPS_TIMEOUT },
    async () => {
      layOut({ "poi-8": 500 });
      const { react, vue } = await scrolls(
        { items: [], selectedPoiId: "poi-8" },
        [
          { items: results.slice(0, 5) },
          { items: [...results] },
          { items: [...results] },
          { items: results.map((item) => ({ ...item })) },
          actionRowOpens,
          { items: results.slice(0, 5) },
          { items: results },
        ],
      );
      expect(react.map((calls) => calls.length)).toEqual([
        0, 0, 1, 1, 1, 2, 2, 3,
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "brings in, when turned on, the selection it was told to leave, and only once",
    { timeout: STEPS_TIMEOUT },
    async () => {
      layOut({ "poi-8": 500 });
      const { react, vue } = await scrolls(
        { scrollSelectedIntoView: false, selectedPoiId: "poi-8" },
        [
          { scrollSelectedIntoView: true },
          { scrollSelectedIntoView: false },
          { scrollSelectedIntoView: true },
        ],
      );
      expect(react.map((calls) => calls.length)).toEqual([0, 1, 1, 1]);
      expect(vue).toEqual(react);
    },
  );

  it("jumps to a late result when motion is reduced", async () => {
    layOut({ "poi-8": 500 });
    const { react, vue } = await scrolls(
      { items: [], selectedPoiId: "poi-8" },
      [{ items: results }],
      { reduced: true },
    );
    expect(react).toEqual([[], [by(292, "auto")]]);
    expect(vue).toEqual(react);
  });

  it("brings in the group that holds a result it has not drawn, and a late one's group", async () => {
    layOut({ "poi-2": 150 }, { starbucks: 900 });
    const drawnLater = await scrolls({ items: [...results, starbucks] }, [
      { selectedPoiId: "s-3" },
    ]);
    expect(drawnLater.react).toEqual([[], [by(732)]]);
    expect(drawnLater.vue).toEqual(drawnLater.react);
    const late = await scrolls({ items: [], selectedPoiId: "s-3" }, [
      { items: [...results.slice(0, 3), starbucks] },
    ]);
    expect(late.react).toEqual([[], [by(732)]]);
    expect(late.vue).toEqual(late.react);
  });
});
