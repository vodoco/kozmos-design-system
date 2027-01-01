import type * as React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { fn } from "@storybook/test";
import { Calendar } from "@kozmos-ds/icons";
import {
  travelTimeBand,
  type LiveStatusPresentation,
  type POIPresentation,
} from "@kozmos-ds/product-contracts";
import { Surface } from "../Surface";
import { ThemeProvider } from "../ThemeProvider";
import { POIResultCard } from "./POIResultCard";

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

const meta = {
  id: "product-sdk-poiresultcard",
  title: "SDK/Search and browse/POIResultCard",
  component: POIResultCard,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="flex min-h-screen w-full items-center justify-center p-4">
        <Story />
      </div>
    ),
  ],
  args: {
    poi,
    onSelect: fn(),
    className: "w-full max-w-[24rem]",
    result: {
      poiId: poi.id,
      resultIndex: 1,
      selected: false,
      featured: false,
      floorId: poi.floorId,
      travelEstimate: { durationSeconds: 180, durationLabel: "3 min" },
    },
  },
} satisfies Meta<typeof POIResultCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SDKNumberedFeatured: Story = {
  args: {
    numbered: true,
    onAction: fn(),
    poi: { ...poi, name: "Northfield Artisan Bakery & Coffee Roastery" },
    result: {
      ...meta.args.result,
      resultIndex: 1234,
      featured: true,
      selected: true,
      actions: [
        { action: "navigate", label: "Go", primary: true },
        { action: "details", label: "Details" },
      ],
    },
  },
};

export const SDKAlternative: Story = {
  args: {
    numbered: true,
    result: {
      ...meta.args.result,
      resultIndex: 2345,
      badge: { label: "Alternative" },
    },
  },
};

const logo = {
  src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48'%3E%3Crect width='48' height='48' fill='%23963816'/%3E%3Ctext x='24' y='31' text-anchor='middle' fill='white' font-family='serif' font-size='20'%3ENB%3C/text%3E%3C/svg%3E",
  alt: "Northfield Bakery",
};

/**
 * What a result says keeps to its four corners (decision 359): the name at the
 * top start, 4 under its tab or 12 from the top, the logo at the top end, and
 * the lines after the name and the time both 12 from the foot, with a logo or
 * without, a number or without.
 */
export const LogoAndNumber: Story = {
  render: (args) => (
    <div className="flex w-full flex-col items-center gap-3">
      {(
        [
          ["a number and a logo", true, { logo }],
          ["with its category", true, { logo, categoryLabel: "Bakery" }],
          [
            "with its hours",
            true,
            {
              logo,
              categoryLabel: "Bakery",
              availabilityLabel: "Open until 20:00",
            },
          ],
          ["a logo", false, { logo }],
          ["a number", true, {}],
          ["neither", false, {}],
        ] as const
      ).map(([which, numbered, given], index) => (
        <POIResultCard
          {...args}
          key={which}
          numbered={numbered}
          poi={{
            ...poi,
            id: `bakery-${index}`,
            name: "Northfield Bakery",
            categoryLabel: undefined,
            availabilityLabel: undefined,
            ...given,
          }}
          result={{
            ...meta.args.result,
            poiId: `bakery-${index}`,
            resultIndex: index + 1,
          }}
        />
      ))}
    </div>
  ),
};

export const LegacyMigration: Story = {
  args: {
    presentationStyle: "legacy",
    numbered: true,
    result: { ...meta.args.result, featured: true, selected: true },
  },
};

/**
 * A summary in the language the visitor asked in, on an English card
 * (GAP-125): a Spanish one and an Arabic one. `summaryLanguage` is the
 * summary's `lang`, so a screen reader says those words in a Spanish or an
 * Arabic voice and the card's own labels in the interface's. The Arabic
 * summary takes its direction from its own words: it runs right to left, its
 * full stop at its end, and its lines still start at the card's start.
 */
export const SummaryLanguages: Story = {
  render: (args) => (
    <div className="flex w-full flex-col items-center gap-3">
      {(
        [
          [
            "es",
            "La más tranquila de las tres salas, antes del control de seguridad.",
          ],
          ["ar", "أهدأ الصالات الثلاث، قبل نقطة التفتيش الأمني."],
        ] as const
      ).map(([language, summary], index) => (
        <POIResultCard
          {...args}
          key={language}
          poi={{
            ...poi,
            id: `quiet-lounge-${language}`,
            name: "Quiet Lounge",
            categoryLabel: "Lounge",
          }}
          result={{
            ...meta.args.result,
            poiId: `quiet-lounge-${language}`,
            resultIndex: index + 1,
            summary,
            summaryLanguage: language,
          }}
        />
      ))}
    </div>
  ),
};

/** Staff-language evidence is separate from query match and UI translation. */
export const StaffLanguageNotListed: Story = {
  args: {
    result: { ...meta.args.result, languageNotListed: true },
    languageNotListedLabel:
      "Requested staff language is not listed for this place",
  },
};

export const FeaturedSelected: Story = {
  args: {
    result: {
      poiId: poi.id,
      resultIndex: 1,
      selected: true,
      featured: true,
      floorId: poi.floorId,
      travelEstimate: { durationSeconds: 180, durationLabel: "3 min" },
    },
  },
};

/**
 * Selected, with the actions the product chose to offer. The card draws what
 * it is given, in the order given: a restaurant may book where a shop does
 * not, so there is no fixed Go/Details pair baked in here.
 */
export const SelectedWithActions: Story = {
  args: {
    onAction: fn(),
    result: {
      poiId: poi.id,
      resultIndex: 1,
      selected: true,
      featured: false,
      floorId: poi.floorId,
      travelEstimate: { durationSeconds: 180, durationLabel: "3 min" },
      actions: [
        { action: "navigate", label: "Go", primary: true },
        { action: "details", label: "Details" },
        { action: "bookmark", label: "Book" },
      ],
    },
  },
};

/** Translated actions must remain readable, not ellipsized or pushed off-card. */
export const LongActionLabels: Story = {
  args: {
    onAction: fn(),
    result: {
      ...meta.args.result,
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
};

/**
 * The product's own actions (GAP-028): a restaurant offers "Reserve a table",
 * with its own words and icon, after Go and Details, in the same row. A press
 * reaches `onHostAction` with the action's id. The icon is the component the
 * product gives for its `iconName`, in `hostActionIcons`.
 */
export const HostActions: Story = {
  args: {
    onAction: fn(),
    onHostAction: fn(),
    hostActionIcons: { calendar: Calendar },
    poi: { ...poi, name: "Trattoria Uno", categoryLabel: "Restaurant" },
    result: {
      ...meta.args.result,
      selected: true,
      actions: [
        { action: "navigate", label: "Go", primary: true },
        { action: "details", label: "Details" },
      ],
      hostActions: [
        { id: "reserve", label: "Reserve a table", iconName: "calendar" },
      ],
    },
  },
};

/**
 * A badge says why a result is in this list — "Alternative", "Similar",
 * "Close by". It is quiet: a neutral tab with no star, on the card's grey
 * edge, so it never reads as featured (GAP-054). It never replaces Featured:
 * featured is set in the CMS and the map marker acts on it too, so a result
 * that is both shows featured.
 */
export const AlternativeBadge: Story = {
  args: {
    result: {
      poiId: poi.id,
      resultIndex: 1,
      selected: false,
      featured: false,
      floorId: poi.floorId,
      travelEstimate: { durationSeconds: 300, durationLabel: "5 min" },
      badge: { label: "Alternative" },
    },
  },
};

/** One card per tab, as a list of quick-access results draws them. */
function ResultTabs({
  args,
  names = ["Burger King", "Burger King", "Burger King", "Burger King"],
}: {
  args: React.ComponentProps<typeof POIResultCard>;
  names?: readonly [string, string, string, string];
}) {
  const card = (
    index: number,
    result: Partial<React.ComponentProps<typeof POIResultCard>["result"]>,
    numbered = false,
  ) => (
    <POIResultCard
      {...args}
      numbered={numbered}
      poi={{ ...poi, id: `tab-${index}`, name: names[index] }}
      result={{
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
        ...result,
      }}
    />
  );
  return (
    <div className="flex w-full flex-col items-center gap-3">
      {card(0, { featured: true }, true)}
      {card(1, { resultIndex: 1, selected: true }, true)}
      {card(2, {}, true)}
      {card(3, { badge: { label: "Alternative" } })}
    </div>
  );
}

/**
 * The card's one tab, in the order it wins (Olcay, 2026-09-29):
 *
 * - **Featured**: the SDK's bright amber under dark words, with a star, and
 *   the card's edge in the same amber. It is set in the CMS, and a featured
 *   result's pin shows its logo, so it shows no number even in a numbered
 *   list.
 * - **A number**, in a list the product numbers (`numbered`): the result's
 *   `resultIndex`, the number its pin shows. Selected, it fills with the
 *   primary colour; at rest it is quiet and outlined, on the card's grey edge,
 *   so it is never taken for the selected card.
 * - **A badge**: quiet, neutral and without a star (GAP-054).
 */
export const Tabs: Story = {
  render: (args) => <ResultTabs args={args} />,
};

/** The same four in the dark theme, whatever the toolbar says. */
export const TabsInTheDark: Story = {
  render: (args) => (
    <ThemeProvider theme="dark">
      <div className="w-full rounded-container bg-background p-4">
        <ResultTabs args={args} />
      </div>
    </ThemeProvider>
  ),
};

/**
 * Right to left, the tab sits inside the card's start corner, the right, where
 * the name begins, and the number still leads the name read aloud.
 */
export const TabsRightToLeft: Story = {
  render: function TabsRightToLeftStory(args, { globals }) {
    return (
      <ThemeProvider
        dir="rtl"
        theme={globals.theme === "dark" ? "dark" : "light"}
      >
        <ResultTabs
          args={args}
          names={["برجر كنج", "برجر كنج", "برجر كنج", "برجر كنج"]}
        />
      </ThemeProvider>
    );
  },
};

/**
 * A result list shows the walk as a band (decision 50). The product passes
 * the walking time it already has, with the band `travelTimeBand` gives it,
 * and the card draws the band's words: Nearby, under a minute, in the success
 * colour, and the other four in the card's text colour. The details card
 * keeps the exact minutes from the same estimate.
 */
export const TravelTimeBands: Story = {
  render: (args) => (
    <div className="flex w-full flex-col items-center gap-3">
      {(
        [
          ["Meeting Point", 45],
          ["Meeting and Greet", 100],
          ["Meeting Room (3B)", 240],
          ["Meeting Room (5C)", 420],
          ["Meeting Point 2B", 900],
        ] as const
      ).map(([name, seconds], index) => (
        <POIResultCard
          {...args}
          key={name}
          // The one green on these cards is Nearby's, so the availability
          // label, green when open, is left out.
          poi={{
            ...poi,
            id: `meeting-${index}`,
            name,
            categoryLabel: undefined,
            availability: undefined,
            availabilityLabel: undefined,
          }}
          result={{
            poiId: `meeting-${index}`,
            resultIndex: index + 1,
            selected: false,
            featured: false,
            floorId: poi.floorId,
            travelEstimate: {
              durationSeconds: seconds,
              durationLabel: `${Math.ceil(seconds / 60)} min`,
              band: travelTimeBand(seconds),
            },
          }}
        />
      ))}
    </div>
  ),
};

/**
 * A place's live status (decision 241, GAP-348): the result's `liveStatus`,
 * or the place's, drawn in words with its emotion under the place's lines,
 * apart from its opening hours. Available green, Busy red, Status unknown
 * orange, and out of date grey with its time, "Busy · As of 09:36". Once
 * the status has expired the product clears it on the result and on its
 * place alike, and nothing is drawn.
 * The same four stories, by the same names, are RouteSummary's.
 */
const room: POIPresentation = {
  ...poi,
  id: "meeting-room-3b",
  name: "Meeting Room 3B",
  categoryLabel: "Meeting room",
  floorLabel: "Level 3",
  // A room has no opening hours here, so the one tone on the card is its
  // status's.
  availability: undefined,
  availabilityLabel: undefined,
};

const roomResult = {
  poiId: room.id,
  resultIndex: 1,
  selected: false,
  featured: false,
  floorId: room.floorId,
  travelEstimate: { durationSeconds: 120, durationLabel: "2 min" },
};

export const LiveStatusAvailable: Story = {
  args: {
    poi: room,
    result: {
      ...roomResult,
      liveStatus: { state: "available", label: "Available" },
    },
  },
};

export const LiveStatusBusy: Story = {
  args: {
    poi: room,
    result: { ...roomResult, liveStatus: { state: "busy", label: "Busy" } },
  },
};

export const LiveStatusUnknown: Story = {
  args: {
    poi: room,
    result: {
      ...roomResult,
      liveStatus: { state: "unknown", label: "Status unknown" },
    },
  },
};

export const LiveStatusStale: Story = {
  args: {
    poi: room,
    result: {
      ...roomResult,
      liveStatus: { state: "busy", label: "Busy", staleLabel: "As of 09:36" },
    },
  },
};

/**
 * Opening hours and a live status on one card: the hours on the place's
 * line, in their own colour, and the status on a line of its own after
 * them, in its emotion. A screen reader hears the hours, then the status.
 */
export const LiveStatusWithOpeningHours: Story = {
  args: {
    poi: {
      ...room,
      availability: "open",
      availabilityLabel: "Open until 18:00",
    },
    result: { ...roomResult, liveStatus: { state: "busy", label: "Busy" } },
  },
};

const liveStatuses: LiveStatusPresentation[] = [
  { state: "available", label: "Available" },
  { state: "busy", label: "Busy" },
  { state: "unknown", label: "Status unknown" },
  { state: "busy", label: "Busy", staleLabel: "As of 09:36" },
];

/**
 * The four statuses on result cards in a glass panel, over what shows
 * through it. A result card is a card of its own, opaque: each status keeps
 * its emotion's text colour, and out of date the card's own grey, the grey
 * of its place's lines, not the glass's darker ink (decision 48, the review
 * of decision 241).
 */
export const LiveStatusInAGlassPanel: Story = {
  render: (args) => (
    <div
      className="w-full max-w-[24rem] rounded-panel p-4"
      style={{
        backgroundImage:
          "linear-gradient(135deg, var(--primitives-colors-theme-500) 0%, var(--primitives-colors-theme-200) 45%, var(--primitives-colors-background-300) 100%)",
      }}
    >
      <Surface
        variant="glass"
        className="flex flex-col gap-3 rounded-panel p-4 shadow-overlay"
      >
        {liveStatuses.map((liveStatus, index) => (
          <POIResultCard
            key={index}
            {...args}
            className="w-full"
            poi={room}
            result={{ ...roomResult, resultIndex: index + 1, liveStatus }}
          />
        ))}
      </Surface>
    </div>
  ),
};

/**
 * Right to left, the status sits under the place's lines at the start, the
 * right, and out of date its time follows its label in reading order.
 */
export const LiveStatusRightToLeft: Story = {
  render: function LiveStatusRightToLeftStory(args, { globals }) {
    const words: LiveStatusPresentation[] = [
      { state: "available", label: "متاح" },
      { state: "busy", label: "مشغول" },
      { state: "unknown", label: "الحالة غير معروفة" },
      { state: "busy", label: "مشغول", staleLabel: "آخر تحديث 09:36" },
    ];
    return (
      <ThemeProvider
        dir="rtl"
        theme={globals.theme === "dark" ? "dark" : "light"}
      >
        <div className="flex w-full max-w-[24rem] flex-col gap-3">
          {words.map((liveStatus, index) => (
            <POIResultCard
              key={index}
              {...args}
              className="w-full"
              poi={{
                ...room,
                name: "قاعة الاجتماعات 3B",
                categoryLabel: "قاعة اجتماعات",
                floorLabel: "الطابق 3",
                buildingLabel: "المبنى أ",
              }}
              result={{
                ...roomResult,
                resultIndex: index + 1,
                travelEstimate: {
                  durationSeconds: 120,
                  durationLabel: "دقيقتان",
                },
                liveStatus,
              }}
            />
          ))}
        </div>
      </ThemeProvider>
    );
  },
};
