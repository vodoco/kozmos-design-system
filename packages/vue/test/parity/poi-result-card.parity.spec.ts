// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { Calendar as ReactCalendar } from "@kozmos-ds/icons";
import { Calendar as VueCalendar } from "@kozmos-ds/icons/vue";
import {
  travelTimeBand,
  type LiveStatusPresentation,
  type POIPresentation,
  type POIResultPresentation,
  type TravelTimeBand,
} from "@kozmos-ds/product-contracts";
import { renderToString as reactToString } from "react-dom/server";
import { createSSRApp, h, type VNode } from "vue";
import { renderToString as vueToString } from "vue/server-renderer";
import {
  KozmosPOIResultCard,
  KozmosSurface,
  KozmosThemeProvider,
} from "../../src/index";
import { e, serverBoth, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import {
  $,
  clickAt,
  place,
  resultOf,
  run,
  selectOf,
  shared,
} from "./poi-results";

/**
 * What the stories parity check cannot draw from React's args, drawn in
 * both on the server: every one of React's POIResultCard stories, whose
 * meta's place and select the reader cannot read. Then each state React's
 * tests draw (POIResultCard.test.tsx, .presentation, .hostActions,
 * .liveStatus and .tone): the staff-language note, an unavailable result,
 * attributes and a restriction, the three opening tones, a venue with no
 * levels, the map's floor, the unit, the name's and the summary's language
 * and direction, the five bands and a product's words for them, what a
 * time includes, the tab in both presentations, a row's number, the host
 * actions' icons, the live status, and the ids. Then, mounted, what a press
 * does (wave S4's risks): select and its analytics, a double tap that opens
 * (decision 72) in every way a browser counts one, the actions and the
 * product's own with theirs, disabled without a listener until one comes.
 */
type Props = Record<string, unknown>;

/** One drawing in both: React's element, and Vue's render of it. */
interface Both {
  react: React.ReactElement;
  vue: () => VNode;
}

const poi: POIPresentation = {
  id: "burger-king",
  name: "Burger King",
  categoryLabel: "Dining",
  floorId: "1",
  floorLabel: "First floor",
  buildingLabel: "Building A",
  media: [],
  availability: "open",
  availabilityLabel: "Open",
  actions: ["navigate", "favourite", "bookmark"],
};
const result: POIResultPresentation = {
  poiId: poi.id,
  resultIndex: 1,
  selected: false,
  featured: false,
  floorId: poi.floorId,
  travelEstimate: { durationSeconds: 180, durationLabel: "3 min" },
};
const noop = () => {};
/** React's story meta's args: the place, a select and the width. */
const metaArgs: Props = {
  poi,
  result,
  onSelect: noop,
  className: "w-full max-w-[24rem]",
};

/**
 * A card in both: `className` is Vue's `class`, and `icons` each
 * framework's own Calendar for the `calendar` name.
 */
const card = ({ className, icons, ...props }: Props): Both => ({
  react: e(KozmosReact.POIResultCard, {
    ...(props as unknown as KozmosReact.POIResultCardProps),
    className: className as string | undefined,
    ...(icons ? { hostActionIcons: { calendar: ReactCalendar } } : {}),
  }),
  vue: () =>
    h(KozmosPOIResultCard, {
      ...(props as never),
      class: className,
      ...(icons ? { hostActionIcons: { calendar: VueCalendar } } : {}),
    }),
});
const div = (props: Props, children: Both[]): Both => {
  const { className, ...rest } = props;
  return {
    react: e("div", props, ...children.map((child) => child.react)),
    vue: () =>
      h(
        "div",
        { ...rest, class: className },
        children.map((child) => child.vue()),
      ),
  };
};
const theme = (props: Props, children: Both[]): Both => ({
  react: e(
    KozmosReact.ThemeProvider,
    props,
    ...children.map((child) => child.react),
  ),
  vue: () =>
    h(KozmosThemeProvider, props, () => children.map((child) => child.vue())),
});
const glass = (className: string, children: Both[]): Both => ({
  react: e(
    KozmosReact.Surface,
    { variant: "glass", className },
    ...children.map((child) => child.react),
  ),
  vue: () =>
    h(KozmosSurface, { variant: "glass", class: className }, () =>
      children.map((child) => child.vue()),
    ),
});
const both = (tree: Both) => serverBoth(tree.react, tree.vue);
/** The card with the meta's args, then the story's. */
const story = (args: Props) => both(card({ ...metaArgs, ...args }));

/** React's ResultTabs: one card per tab, as quick access's results draw them. */
const resultTabs = (
  names: readonly string[] = [
    "Burger King",
    "Burger King",
    "Burger King",
    "Burger King",
  ],
) => {
  const tab = (
    index: number,
    given: Partial<POIResultPresentation>,
    numbered = false,
  ) =>
    card({
      ...metaArgs,
      numbered,
      poi: { ...poi, id: `tab-${index}`, name: names[index] },
      result: {
        poiId: `tab-${index}`,
        resultIndex: 2,
        selected: false,
        featured: false,
        floorId: poi.floorId,
        travelEstimate: {
          durationSeconds: 240,
          durationLabel: "4 min",
          band: "twoToFiveMinutes",
        },
        ...given,
      },
    });
  return div({ className: "flex w-full flex-col items-center gap-3" }, [
    tab(0, { featured: true }, true),
    tab(1, { resultIndex: 1, selected: true }, true),
    tab(2, {}, true),
    tab(3, { badge: { label: "Alternative" } }),
  ]);
};

const room: POIPresentation = {
  ...poi,
  id: "meeting-room-3b",
  name: "Meeting Room 3B",
  categoryLabel: "Meeting room",
  floorLabel: "Level 3",
  availability: undefined,
  availabilityLabel: undefined,
};
const roomResult: POIResultPresentation = {
  poiId: room.id,
  resultIndex: 1,
  selected: false,
  featured: false,
  floorId: room.floorId,
  travelEstimate: { durationSeconds: 120, durationLabel: "2 min" },
};
const liveStatuses: LiveStatusPresentation[] = [
  { state: "available", label: "Available" },
  { state: "busy", label: "Busy" },
  { state: "unknown", label: "Status unknown" },
  { state: "busy", label: "Busy", staleLabel: "As of 09:36" },
];
const selectedActions = {
  ...result,
  selected: true,
  actions: [
    { action: "navigate" as const, label: "Go", primary: true },
    { action: "details" as const, label: "Details" },
  ],
};

describe("KozmosPOIResultCard draws what React's POIResultCard draws", () => {
  const args: Record<string, Props> = {
    Default: {},
    SDKNumberedFeatured: {
      numbered: true,
      onAction: noop,
      poi: { ...poi, name: "Northfield Artisan Bakery & Coffee Roastery" },
      result: { ...selectedActions, resultIndex: 1234, featured: true },
    },
    SDKAlternative: {
      numbered: true,
      result: { ...result, resultIndex: 2345, badge: { label: "Alternative" } },
    },
    LegacyMigration: {
      presentationStyle: "legacy",
      numbered: true,
      result: { ...result, featured: true, selected: true },
    },
    StaffLanguageNotListed: {
      result: { ...result, languageNotListed: true },
      languageNotListedLabel:
        "Requested staff language is not listed for this place",
    },
    FeaturedSelected: { result: { ...result, selected: true, featured: true } },
    SelectedWithActions: {
      onAction: noop,
      result: {
        ...selectedActions,
        actions: [
          ...selectedActions.actions,
          { action: "bookmark", label: "Book" },
        ],
      },
    },
    LongActionLabels: {
      onAction: noop,
      result: {
        ...result,
        selected: true,
        actions: [
          {
            action: "navigate",
            label: "Wegbeschreibung zum ausgewählten Ziel anzeigen",
            primary: true,
          },
          { action: "details", label: "Barrierefreiheitsinformationen" },
          { action: "bookmark", label: "Für einen späteren Besuch speichern" },
        ],
      },
    },
    HostActions: {
      onAction: noop,
      onHostAction: noop,
      icons: true,
      poi: { ...poi, name: "Trattoria Uno", categoryLabel: "Restaurant" },
      result: {
        ...selectedActions,
        hostActions: [
          { id: "reserve", label: "Reserve a table", iconName: "calendar" },
        ],
      },
    },
    AlternativeBadge: {
      result: {
        ...result,
        travelEstimate: { durationSeconds: 300, durationLabel: "5 min" },
        badge: { label: "Alternative" },
      },
    },
    LiveStatusAvailable: {
      poi: room,
      result: {
        ...roomResult,
        liveStatus: { state: "available", label: "Available" },
      },
    },
    LiveStatusBusy: {
      poi: room,
      result: { ...roomResult, liveStatus: { state: "busy", label: "Busy" } },
    },
    LiveStatusUnknown: {
      poi: room,
      result: {
        ...roomResult,
        liveStatus: { state: "unknown", label: "Status unknown" },
      },
    },
    LiveStatusStale: {
      poi: room,
      result: {
        ...roomResult,
        liveStatus: { state: "busy", label: "Busy", staleLabel: "As of 09:36" },
      },
    },
    LiveStatusWithOpeningHours: {
      poi: {
        ...room,
        availability: "open",
        availabilityLabel: "Open until 18:00",
      },
      result: { ...roomResult, liveStatus: { state: "busy", label: "Busy" } },
    },
  };
  for (const [name, given] of Object.entries(args))
    it(`${name}: draws what React's story draws`, async () => {
      const { react, vue } = await story(given);
      expect(react).toContain("kozmos-poi-result-select");
      expect(vue).toBe(react);
    });

  it("HostActions: draws the product's icon before its words", async () => {
    const { react, vue } = await story(args.HostActions);
    expect(react).toContain("Reserve a table");
    expect(react.match(/<svg/g)?.length).toBe(2);
    expect(vue).toBe(react);
  });

  it("LogoAndNumber: draws what React's story draws", async () => {
    const logo = { src: "data:image/svg+xml,", alt: "Northfield Bakery" };
    const { react, vue } = await both(
      div(
        { className: "flex w-full flex-col items-center gap-3" },
        (
          [
            [true, { logo }],
            [true, { logo, categoryLabel: "Bakery" }],
            [
              true,
              {
                logo,
                categoryLabel: "Bakery",
                availabilityLabel: "Open until 20:00",
              },
            ],
            [false, { logo }],
            [true, {}],
            [false, {}],
            // Neither a logo nor a time: the words have the whole width.
            [true, {}, { travelEstimate: undefined }],
          ] as const
        ).map(([numbered, given, more], index) =>
          card({
            ...metaArgs,
            numbered,
            poi: {
              ...poi,
              id: `bakery-${index}`,
              name: "Northfield Bakery",
              categoryLabel: undefined,
              availabilityLabel: undefined,
              ...given,
            },
            result: {
              ...result,
              poiId: `bakery-${index}`,
              resultIndex: index + 1,
              ...more,
            },
          }),
        ),
      ),
    );
    expect(react.match(/<img/g)?.length).toBe(4);
    expect(react).toContain("grid-cols-1");
    expect(vue).toBe(react);
  });

  it("SummaryLanguages: draws what React's story draws", async () => {
    const { react, vue } = await both(
      div(
        { className: "flex w-full flex-col items-center gap-3" },
        (
          [
            [
              "es",
              "La más tranquila de las tres salas, antes del control de seguridad.",
            ],
            ["ar", "أهدأ الصالات الثلاث، قبل نقطة التفتيش الأمني."],
          ] as const
        ).map(([language, summary], index) =>
          card({
            ...metaArgs,
            poi: {
              ...poi,
              id: `quiet-lounge-${language}`,
              name: "Quiet Lounge",
              categoryLabel: "Lounge",
            },
            result: {
              ...result,
              poiId: `quiet-lounge-${language}`,
              resultIndex: index + 1,
              summary,
              summaryLanguage: language,
            },
          }),
        ),
      ),
    );
    expect(react).toContain('lang="ar"');
    expect(vue).toBe(react);
  });

  it("Tabs: draws what React's story draws", async () => {
    const { react, vue } = await both(resultTabs());
    expect(react).toContain('data-tab="featured"');
    expect(react).toContain('data-tab="badge"');
    expect(vue).toBe(react);
  });

  it("TabsInTheDark: draws what React's story draws", async () => {
    const { react, vue } = await both(
      theme({ theme: "dark" }, [
        div({ className: "w-full rounded-container bg-background p-4" }, [
          resultTabs(),
        ]),
      ]),
    );
    expect(vue).toBe(react);
  });

  it("TabsRightToLeft: draws what React's story draws", async () => {
    const { react, vue } = await both(
      theme({ dir: "rtl", theme: "light" }, [
        resultTabs(["برجر كنج", "برجر كنج", "برجر كنج", "برجر كنج"]),
      ]),
    );
    expect(react).toContain('dir="rtl"');
    expect(vue).toBe(react);
  });

  it("TravelTimeBands: draws what React's story draws", async () => {
    const { react, vue } = await both(
      div(
        { className: "flex w-full flex-col items-center gap-3" },
        (
          [
            ["Meeting Point", 45],
            ["Meeting and Greet", 100],
            ["Meeting Room (3B)", 240],
            ["Meeting Room (5C)", 420],
            ["Meeting Point 2B", 900],
          ] as const
        ).map(([name, seconds], index) =>
          card({
            ...metaArgs,
            poi: {
              ...poi,
              id: `meeting-${index}`,
              name,
              categoryLabel: undefined,
              availability: undefined,
              availabilityLabel: undefined,
            },
            result: {
              ...result,
              poiId: `meeting-${index}`,
              resultIndex: index + 1,
              travelEstimate: {
                durationSeconds: seconds,
                durationLabel: `${Math.ceil(seconds / 60)} min`,
                band: travelTimeBand(seconds),
              },
            },
          }),
        ),
      ),
    );
    expect(react).toContain('"Nearby"');
    expect(react).toContain('"More than 10 min"');
    expect(vue).toBe(react);
  });

  it("LiveStatusInAGlassPanel: draws what React's story draws", async () => {
    const { react, vue } = await both(
      div(
        {
          className: "w-full max-w-[24rem] rounded-panel p-4",
          style: {
            backgroundImage:
              "linear-gradient(135deg, var(--primitives-colors-theme-500) 0%, var(--primitives-colors-theme-200) 45%, var(--primitives-colors-background-300) 100%)",
          },
        },
        [
          glass(
            "flex flex-col gap-3 rounded-panel p-4 shadow-overlay",
            liveStatuses.map((liveStatus, index) =>
              card({
                ...metaArgs,
                className: "w-full",
                poi: room,
                result: { ...roomResult, resultIndex: index + 1, liveStatus },
              }),
            ),
          ),
        ],
      ),
    );
    expect(react).toContain('"Busy · As of 09:36"');
    expect(vue).toBe(react);
  });

  it("LiveStatusRightToLeft: draws what React's story draws", async () => {
    const words: LiveStatusPresentation[] = [
      { state: "available", label: "متاح" },
      { state: "busy", label: "مشغول" },
      { state: "unknown", label: "الحالة غير معروفة" },
      { state: "busy", label: "مشغول", staleLabel: "آخر تحديث 09:36" },
    ];
    const { react, vue } = await both(
      theme({ dir: "rtl", theme: "light" }, [
        div(
          { className: "flex w-full max-w-[24rem] flex-col gap-3" },
          words.map((liveStatus, index) =>
            card({
              ...metaArgs,
              className: "w-full",
              poi: {
                ...room,
                name: "قاعة الاجتماعات 3B",
                categoryLabel: "قاعة اجتماعات",
                floorLabel: "الطابق 3",
                buildingLabel: "المبنى أ",
              },
              result: {
                ...roomResult,
                resultIndex: index + 1,
                travelEstimate: {
                  durationSeconds: 120,
                  durationLabel: "دقيقتان",
                },
                liveStatus,
              },
            }),
          ),
        ),
      ]),
    );
    expect(vue).toBe(react);
  });
});

// --------------------------------------------------------------------------
// Each state React's tests draw, drawn in both.
// --------------------------------------------------------------------------

describe("KozmosPOIResultCard draws each state as React's does", () => {
  const testPoi = place("burger-king/a", "Burger King");
  const testResult = resultOf(testPoi, {
    resultIndex: 2,
    selected: true,
    featured: true,
  });
  const drawn = async (props: Props) => {
    const { react, vue } = await both(
      card({ poi: testPoi, result: testResult, onSelect: noop, ...props }),
    );
    expect(vue).toBe(react);
    return react;
  };
  const banded = (
    band: TravelTimeBand,
    durationLabel = "exact minutes",
  ): POIResultPresentation => ({
    ...testResult,
    selected: false,
    featured: false,
    travelEstimate: { durationSeconds: 45, durationLabel, band },
  });

  it("notes a staff language only when the result says it is not listed, under any selection name", async () => {
    for (const languageNotListed of [true, false, undefined])
      for (const selectionLabel of [undefined, "Burger King, result 2"]) {
        const html = await drawn({
          result: { ...testResult, languageNotListed },
          selectionLabel,
        });
        expect(html.includes('"Language not listed"')).toBe(
          languageNotListed === true,
        );
      }
    await drawn({
      result: { ...testResult, languageNotListed: true },
      languageNotListedLabel: "Idioma no indicado",
    });
  });

  it("draws an unavailable result disabled, with its reason, and no actions however many it is given", async () => {
    const html = await drawn({
      onAction: noop,
      result: {
        ...selectedActions,
        available: false,
        unavailableReason: "Closed for refurbishment",
        languageNotListed: true,
      },
    });
    expect(html).toContain('"Closed for refurbishment"');
    expect(html).not.toContain('role="group"');
    await drawn({ result: { ...testResult, available: false } });
  });

  it("draws attributes, a restriction first and apart, and no row without any", async () => {
    const html = await drawn({
      poi: {
        ...testPoi,
        accessRestrictions: "present",
        accessRestrictionsLabel: "Staff only",
        services: [
          { id: "s1", label: "Vegan", kind: "dietary", iconUrl: "/vegan.svg" },
          { id: "s2", label: "Step-free", kind: "accessibility" },
          { id: "s3", label: "Takeaway" },
        ],
      },
    });
    expect(html).toContain('"Staff only"');
    expect(await drawn({})).not.toContain("<li");
  });

  it("draws open, closing soon and closed in three tones", async () => {
    for (const availability of ["open", "closingSoon", "closed"] as const)
      await drawn({
        poi: { ...testPoi, availability, availabilityLabel: "label" },
      });
  });

  it("draws a venue with no levels without inventing one, and a unit before the floor", async () => {
    await drawn({
      poi: { ...testPoi, floorId: undefined, floorLabel: undefined },
      result: { ...testResult, floorId: undefined },
    });
    expect(
      await drawn({ result: { ...testResult, unitLabel: "Unit 214" } }),
    ).toContain('"Unit 214 · First floor · Building A"');
  });

  it("marks the map's floor with a dot before it, and only that floor", async () => {
    expect(await drawn({ currentFloorId: "1" })).toContain(
      'data-current-floor="true"',
    );
    expect(await drawn({ currentFloorId: "2" })).not.toContain(
      "data-current-floor",
    );
  });

  it("tags the name's and the summary's language, and gives each its own direction", async () => {
    const html = await drawn({
      poi: { ...testPoi, name: "空港ラウンジ" },
      result: {
        ...testResult,
        nameLanguage: "ja",
        summary: "أهدأ الصالات الثلاث",
        summaryLanguage: "ar",
      },
    });
    expect(html).toContain('lang="ja"');
    expect(html).toContain('lang="ar"');
    // An empty tag is no tag.
    expect(
      await drawn({ result: { ...testResult, nameLanguage: "", summary: "" } }),
    ).not.toContain("lang=");
  });

  it("draws the five bands, Nearby in the success colour, in the product's words where given", async () => {
    for (const band of [
      "nearby",
      "oneToTwoMinutes",
      "twoToFiveMinutes",
      "fiveToTenMinutes",
      "moreThanTenMinutes",
    ] as const)
      await drawn({ result: banded(band) });
    expect(
      await drawn({
        result: banded("nearby"),
        travelTimeBandLabels: { nearby: "À proximité" },
      }),
    ).toContain('"À proximité"');
    await drawn({
      result: banded("twoToFiveMinutes"),
      travelTimeBandLabels: { nearby: "À proximité" },
    });
    // No band: the exact minutes, as before.
    expect(
      await drawn({
        result: {
          ...testResult,
          travelEstimate: { durationSeconds: 45, durationLabel: "1 min" },
        },
      }),
    ).toContain('"1 min"');
  });

  it("draws what a time includes under it, and nothing for an empty breakdown", async () => {
    const html = await drawn({
      result: {
        ...testResult,
        travelEstimate: {
          durationSeconds: 720,
          durationLabel: "12 min",
          breakdown: [
            {
              kind: "securityQueue",
              durationSeconds: 480,
              label: "Includes security (about 8 min)",
            },
            { kind: "liftWait", durationSeconds: 60, label: "" },
          ],
        },
      },
    });
    expect(html).toContain("Includes security (about 8 min)");
    await drawn({
      result: {
        ...testResult,
        travelEstimate: {
          durationSeconds: 720,
          durationLabel: "12 min",
          breakdown: [],
        },
      },
    });
  });

  it("draws the one tab in both presentations, numbered or not, selected or not, in a card or a row", async () => {
    for (const presentationStyle of ["sdk", "legacy"] as const)
      for (const appearance of ["card", "row"] as const)
        for (const numbered of [false, true])
          for (const given of [
            { featured: true, selected: false },
            { featured: true, selected: true },
            { featured: false, selected: false },
            { featured: false, selected: true },
            { featured: false, badge: { label: "Alternative" } },
            { featured: true, badge: { label: "Alternative" } },
          ])
            await drawn({
              presentationStyle,
              appearance,
              numbered,
              result: { ...testResult, ...given },
            });
  });

  it("names the selected result the current one, never a pressed button", async () => {
    const html = await drawn({});
    expect(html).toContain('aria-current="location"');
    expect(html).not.toContain("aria-pressed");
    expect(
      await drawn({ result: { ...testResult, selected: false } }),
    ).not.toContain("aria-current");
  });

  it("draws Go's icon in the SDK presentation only, and a host action's icon only from its map", async () => {
    for (const presentationStyle of ["sdk", "legacy"] as const)
      await drawn({
        presentationStyle,
        onAction: noop,
        result: selectedActions,
      });
    const hosted = {
      ...selectedActions,
      hostActions: [
        { id: "reserve", label: "Reserve", iconName: "calendar" },
        { id: "call", label: "Call", iconName: "phone" },
        { id: "share", label: "Share", disabled: true },
      ],
    };
    expect(
      (await drawn({ icons: true, onHostAction: noop, result: hosted })).match(
        /<svg/g,
      )?.length,
    ).toBe(2);
    expect(
      (await drawn({ onHostAction: noop, result: hosted })).match(/<svg/g)
        ?.length,
    ).toBe(1);
    // Held back, an unselected result draws no row; unselected, its select
    // button says it would control one.
    expect(
      await drawn({
        onHostAction: noop,
        result: { ...hosted, selected: false },
      }),
    ).toContain('aria-expanded="false"');
  });

  it("draws the result's live status over its place's, and none expired or without words", async () => {
    const live = { state: "busy", label: "Busy" } as const;
    expect(
      await drawn({
        poi: { ...testPoi, liveStatus: { state: "available", label: "Free" } },
        result: { ...testResult, liveStatus: live },
      }),
    ).toContain('"Busy"');
    expect(
      await drawn({
        poi: { ...testPoi, liveStatus: { state: "available", label: "Free" } },
      }),
    ).toContain('"Free"');
    expect(
      await drawn({
        result: { ...testResult, liveStatus: { state: "busy", label: "" } },
      }),
    ).not.toContain("kozmos-live-status");
  });

  it("names itself, its action row and its notes from its place's id, a prefix, or its own id", async () => {
    const given = { ...selectedActions, languageNotListed: true };
    // The ids as each framework writes them, and what refers to them: the
    // normaliser renames ids, so these are read from the raw renders.
    const idsOf = (html: string) =>
      [...html.matchAll(/ (id|aria-controls|aria-describedby)="([^"]+)"/g)].map(
        ([, name, value]) => `${name}=${value}`,
      );
    for (const props of [{}, { idPrefix: "answer" }, { id: "own" }]) {
      const tree = card({
        poi: testPoi,
        result: given,
        onSelect: noop,
        onAction: noop,
        ...props,
      });
      const react = idsOf(reactToString(tree.react));
      const vue = idsOf(await vueToString(createSSRApp({ render: tree.vue })));
      expect(react[0]).toBe(
        `id=${"id" in props ? "own" : KozmosReact.getPOIResultDomId(testPoi.id, (props as Props).idPrefix as string | undefined)}`,
      );
      expect(vue).toEqual(react);
    }
  });

  it("draws the tone from the contract's rule for every walk a band names", async () => {
    for (const seconds of [0, 59, 60, 119, 120, 299, 300, 599, 600, 3600])
      await drawn({
        result: {
          ...testResult,
          travelEstimate: {
            durationSeconds: seconds,
            durationLabel: `${seconds} s`,
            band: travelTimeBand(seconds),
          },
        },
      });
  });
});

// --------------------------------------------------------------------------
// Mounted: what a press does, in both.
// --------------------------------------------------------------------------

describe("KozmosPOIResultCard does what React's POIResultCard does", () => {
  useOverlayPage();
  const testPoi = place("burger-king/a", "Burger King");
  const testResult = resultOf(testPoi, { resultIndex: 2, featured: true });

  /**
   * The card mounted in each framework with the listeners named, the state
   * `given` holds drawn over `props`, and the steps taken.
   */
  const pressed = (
    props: Props,
    listens: ("select" | "open" | "action" | "hostAction")[],
    steps: (() => void | Promise<void>)[],
    given = shared<Props>({}),
  ) =>
    run(
      {
        react: (on) =>
          function Card() {
            const state = given.useReact();
            return e(KozmosReact.POIResultCard, {
              poi: testPoi,
              result: testResult,
              onSelect: listens.includes("select") ? on("select") : noop,
              onOpen: listens.includes("open") ? on("open") : undefined,
              onAction: listens.includes("action") ? on("action") : undefined,
              onHostAction: listens.includes("hostAction")
                ? on("hostAction")
                : undefined,
              ...props,
              ...state,
            } as KozmosReact.POIResultCardProps);
          },
        // Named, not spread: an absent listener is undefined, which Vue's
        // card reads as none, as React's does.
        vue: (on) => () =>
          h(KozmosPOIResultCard, {
            poi: testPoi,
            result: testResult,
            onSelect: listens.includes("select") ? on("select") : noop,
            onOpen: listens.includes("open") ? on("open") : undefined,
            onAction: listens.includes("action") ? on("action") : undefined,
            onHostAction: listens.includes("hostAction")
              ? on("hostAction")
              : undefined,
            ...(props as never),
            ...(given.vue() as never),
          }),
      },
      steps,
      given.reset,
    );
  const select = () => selectOf(testPoi.id);

  it("selects on a press, with the result's analytics", async () => {
    const { react, vue } = await pressed(
      {},
      ["select"],
      [() => clickAt(select(), 1)],
    );
    expect(react.calls).toEqual([["select", testPoi.id]]);
    expect(react.events).toEqual([
      {
        component: "POIResultCard",
        eventName: "poi_result_selected",
        properties: { poiId: testPoi.id, resultIndex: 2, featured: true },
      },
    ]);
    expect(vue).toEqual(react);
  });

  it("does nothing on a press of an unavailable result", async () => {
    const { react, vue } = await pressed(
      { result: { ...testResult, available: false } },
      ["select", "open"],
      [() => clickAt(select(), 1), () => clickAt(select(), 2)],
    );
    expect(react.calls).toEqual([]);
    expect(react.events).toEqual([]);
    expect(vue).toEqual(react);
  });

  it(
    "opens on a double click: one selection, then one open, with analytics for each",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await pressed(
        {},
        ["select", "open"],
        [() => clickAt(select(), 1, 1_000), () => clickAt(select(), 2, 1_200)],
      );
      expect(react.calls).toEqual([
        ["select", testPoi.id],
        ["open", testPoi.id],
      ]);
      expect(react.events.map((event) => event.eventName)).toEqual([
        "poi_result_selected",
        "poi_result_opened",
      ]);
      expect(react.events[1].properties).toEqual({
        poiId: testPoi.id,
        resultIndex: 2,
      });
      expect(vue).toEqual(react);
    },
  );

  it(
    "times a touch browser's taps: a second within 300 ms opens, a third does nothing, a later one selects",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await pressed(
        {},
        ["select", "open"],
        [1_000, 1_150, 1_300, 5_000].map(
          (at) => () => clickAt(select(), 1, at),
        ),
      );
      expect(react.calls.map(([name]) => name)).toEqual([
        "select",
        "open",
        "select",
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "selects again when its own first press is long past, opens once on a triple click, and always selects from the keyboard",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await pressed(
        {},
        ["select", "open"],
        [
          () => clickAt(select(), 1, 1_000),
          () => clickAt(select(), 2, 121_000),
          () => clickAt(select(), 1, 200_000),
          () => clickAt(select(), 2, 200_100),
          () => clickAt(select(), 3, 200_200),
          () => clickAt(select(), 0, 300_000),
          () => clickAt(select(), 0, 300_100),
        ],
      );
      expect(react.calls.map(([name]) => name)).toEqual([
        "select",
        "select",
        "select",
        "open",
        "select",
        "select",
      ]);
      expect(vue).toEqual(react);
    },
  );

  it("selects on every tap without an open, as before", async () => {
    const { react, vue } = await pressed(
      {},
      ["select"],
      [() => clickAt(select(), 1, 1_000), () => clickAt(select(), 2, 1_100)],
    );
    expect(react.calls).toEqual([
      ["select", testPoi.id],
      ["select", testPoi.id],
    ]);
    expect(vue).toEqual(react);
  });

  it(
    "reports the action pressed on the selected result, never selecting, with its analytics",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await pressed(
        { result: { ...selectedActions, featured: true, resultIndex: 2 } },
        ["select", "action"],
        [
          () => $("[role=group] button:nth-child(2)").click(),
          () => $("[role=group] button").click(),
        ],
      );
      expect(react.calls).toEqual([
        ["action", "details", testPoi.id],
        ["action", "navigate", testPoi.id],
      ]);
      expect(react.events).toEqual([
        {
          component: "POIResultCard",
          eventName: "poi_result_action",
          properties: { poiId: testPoi.id, resultIndex: 2, action: "details" },
        },
        {
          component: "POIResultCard",
          eventName: "poi_result_action",
          properties: { poiId: testPoi.id, resultIndex: 2, action: "navigate" },
        },
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "reports the product's action pressed by its id, as `host` in its analytics",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await pressed(
        {
          result: {
            ...selectedActions,
            hostActions: [{ id: "reserve", label: "Reserve a table" }],
          },
        },
        ["select", "action", "hostAction"],
        [() => $("[role=group] button:last-child").click()],
      );
      expect(react.calls).toEqual([["hostAction", "reserve", testPoi.id]]);
      expect(react.events).toEqual([
        {
          component: "POIResultCard",
          eventName: "poi_result_action",
          properties: {
            poiId: testPoi.id,
            resultIndex: 1,
            action: "host",
            hostActionId: "reserve",
          },
        },
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "draws the actions disabled without a listener, enables them when one comes, and keeps a disabled one disabled",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const listening = shared({ yes: false });
      const props = {
        poi: testPoi,
        onSelect: noop,
        result: {
          ...selectedActions,
          actions: [
            ...selectedActions.actions,
            { action: "bookmark" as const, label: "Book", disabled: true },
          ],
          hostActions: [{ id: "reserve", label: "Reserve" }],
        },
      };
      const enabled = () =>
        [...document.querySelectorAll<HTMLButtonElement>("[role=group] button")]
          .map((button) => (button.disabled ? "disabled" : "enabled"))
          .join(" ");
      const seen: string[] = [];
      const { react, vue } = await run(
        {
          react: (on) =>
            function Card() {
              const { yes } = listening.useReact();
              return e(KozmosReact.POIResultCard, {
                ...props,
                onAction: yes ? on("action") : undefined,
                onHostAction: yes ? on("hostAction") : undefined,
              });
            },
          // Vue's way to listen now and not before: the listener is there or
          // it is not. One undefined and then a function redraws nothing
          // (Vue leaves a declared event's listener out of what it compares).
          vue: (on) => () =>
            h(
              KozmosPOIResultCard,
              listening.vue().yes
                ? {
                    ...props,
                    onAction: on("action"),
                    onHostAction: on("hostAction"),
                  }
                : props,
            ),
        },
        [
          () => {
            seen.push(enabled());
            $("[role=group] button").click();
          },
          () => listening.set({ yes: true }),
          () => {
            seen.push(enabled());
            $("[role=group] button").click();
            $("[role=group] button:last-child").click();
          },
        ],
        listening.reset,
      );
      expect(seen).toEqual([
        "disabled disabled disabled disabled",
        "enabled enabled disabled enabled",
        "disabled disabled disabled disabled",
        "enabled enabled disabled enabled",
      ]);
      expect(react.calls).toEqual([
        ["action", "navigate", testPoi.id],
        ["hostAction", "reserve", testPoi.id],
      ]);
      expect(vue).toEqual(react);
    },
  );
});
