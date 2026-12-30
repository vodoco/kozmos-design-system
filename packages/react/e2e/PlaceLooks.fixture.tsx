import React from "react";
import { NavigationPointer01, ShoppingBag02, Utensils } from "@kozmos-ds/icons";
import type {
  POIAction,
  POIDetailsPresentation,
  POIPresentation,
  POIResultPresentation,
} from "@kozmos-ds/product-contracts";
import { AdaptiveMapShell } from "../src/components/AdaptiveMapShell";
import { BrowseCategoriesPanel } from "../src/components/BrowseCategoriesPanel";
import { Button } from "../src/components/Button";
import { CategoryField } from "../src/components/CategoryField";
import { CategoryTile } from "../src/components/CategoryTile";
import { ClientAppBanner } from "../src/components/ClientAppBanner";
import { EmptyState } from "../src/components/EmptyState";
import { FloorSelector } from "../src/components/FloorSelector";
import { LanguageSwitcher } from "../src/components/LanguageSwitcher";
import { LocationPin } from "../src/components/LocationPin";
import { MapAttribution } from "../src/components/MapAttribution";
import { MapControlButton } from "../src/components/MapControlButton";
import { MapControlsGroup } from "../src/components/MapControlsGroup";
import { MapInfoPanel } from "../src/components/MapInfoPanel";
import { MapOverlay } from "../src/components/MapOverlay";
import { MapStatusPill } from "../src/components/MapStatusPill";
import { MapView } from "../src/components/MapView";
import { MetaStrip, MetaStripItem } from "../src/components/MetaStrip";
import { POICard } from "../src/components/POICard";
import { POIDetailPanel } from "../src/components/POIDetailPanel";
import type { POIActionState } from "../src/components/POIDetailPanel";
import { POIMediaGallery } from "../src/components/POIMediaGallery";
import { POIResultCard } from "../src/components/POIResultCard";
import { POIResultGroup } from "../src/components/POIResultGroup";
import { POIResultList } from "../src/components/POIResultList";
import { RouteSetupPanel } from "../src/components/RouteSetupPanel";
import { RouteSummary } from "../src/components/RouteSummary";
import { SaveLocationCard } from "../src/components/SaveLocationCard";
import { SearchBar } from "../src/components/SearchBar";
import { ThemeProvider } from "../src/components/ThemeProvider";
import { UserLocationMarker } from "../src/components/UserLocationMarker";

type Theme = "light" | "dark";
type Dir = "ltr" | "rtl";

const nothing = () => {};
const PICTURE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='6'%3E%3Crect width='8' height='6' fill='%230f6b4f'/%3E%3C/svg%3E";

const category = (selected = false) => ({
  id: "shops",
  label: "Shops",
  selected,
});
const tile = (state: string) => (
  <div style={{ width: 92 }}>
    <CategoryTile
      category={{
        ...category(state === "chosen"),
        ...(state === "count" ? { resultCount: 12 } : {}),
      }}
      icon={<ShoppingBag02 />}
      onSelect={nothing}
    />
  </div>
);

const field = () => (
  <CategoryField
    label="Food & drink"
    icon={<Utensils />}
    count={12}
    onClear={nothing}
  />
);

const LEVELS = [
  { id: "3", label: "Level 3", shortLabel: "3" },
  { id: "2", label: "Level 2", shortLabel: "2" },
  { id: "1", label: "Level 1", shortLabel: "1" },
  { id: "g", label: "Ground floor", shortLabel: "G", disabled: true },
];
const levels = (
  variant: React.ComponentProps<typeof FloorSelector>["variant"],
  selected: string,
  results = false,
) => (
  <FloorSelector
    floors={
      results
        ? LEVELS.map((level) =>
            level.id === "2" ? { ...level, resultCount: 4 } : level,
          )
        : LEVELS
    }
    onFloorSelect={nothing}
    selectedFloor={selected}
    showResultCounts={results}
    variant={variant}
  />
);
// The tile and its column stand low in the page, so the column has its room.
const tileOf = (selected: string) => (
  <div style={{ paddingTop: 320 }}>{levels("collapsible", selected)}</div>
);

const pinned = (pin: React.ReactNode) => (
  <div style={{ position: "relative", height: 140 }}>
    <div style={{ position: "absolute", left: 150, top: 90 }}>{pin}</div>
  </div>
);
const pinName = (state: string) =>
  pinned(
    <LocationPin
      disabled={state.startsWith("disabled")}
      externalLabel="Quay Bakery"
      featured={state.startsWith("featured")}
      label="Quay Bakery"
      labelPlacement={state === "at the side" ? "right" : undefined}
      number={/featured|place/.test(state) ? undefined : 4}
      place={state === "place"}
      selected={state.endsWith("chosen")}
    />,
  );

const credits = (state: string) => (
  <MapAttribution
    appearance={state === "over the map" ? "map" : "surface"}
    credits={[
      { id: "indoor", label: "Indoor data" },
      { id: "outdoor", label: "Outdoor", href: "https://example.com/credits" },
    ]}
  />
);

const mapButton = (state: string) => (
  <MapControlButton
    disabled={state.startsWith("disabled")}
    emphasis={state.startsWith("filled") ? "filled" : undefined}
    icon={<NavigationPointer01 />}
    label="Find me"
    onClick={nothing}
    pressed={
      state === "off" ? false : / on$|^on$/.test(state) ? true : undefined
    }
  />
);

const info = (expanded?: string, credits?: boolean) => (
  <MapInfoPanel
    content={{
      credits: credits
        ? [
            {
              id: "owner",
              label: "Map data © Quay",
              href: "https://quay.test",
            },
            { id: "tiles", label: "Tiles © Harbour" },
            { id: "photos", label: "Photos © Mole" },
          ]
        : undefined,
      title: "About this map",
      introduction: "Find the places and services you need.",
      faqs: [
        { id: "a", question: "Which door is step-free?", answer: "The north." },
        { id: "b", question: "How do I change levels?", answer: "Press 1." },
      ],
      links: [
        { id: "help", label: "Help", href: "https://example.com/help" },
        { id: "terms", label: "Terms", href: "https://example.com/terms" },
      ],
    }}
    expandedFAQ={expanded}
    onClose={nothing}
    onExpandedFAQChange={nothing}
  />
);

const PILL = {
  progress: "progress",
  success: "success",
  danger: "danger",
  warning: "warning",
  info: "info",
} as const;

const strip = (showLabel: boolean) => (
  <MetaStrip aria-label="About this place">
    <MetaStripItem label="Travel time" showLabel={showLabel}>
      12 min
    </MetaStripItem>
    <MetaStripItem label="Distance" showLabel={showLabel}>
      210 m
    </MetaStripItem>
  </MetaStrip>
);

const card = (state: string) => (
  <POICard
    actions={
      state === "words alone" ? undefined : (
        <>
          <Button>Navigate</Button>
          <Button
            disabled={state === "disabled"}
            emotion="neutral"
            variant="outline"
          >
            Share
          </Button>
        </>
      )
    }
    imageUrl={state === "words alone" ? undefined : PICTURE}
    subtitle="Level 1, Main Mall"
    title="Quay Bakery"
  />
);

const POI: POIPresentation = {
  id: "bakery",
  name: "Quay Bakery",
  floorId: "1",
  floorLabel: "Level 1",
  buildingLabel: "Main Mall",
  media: [],
  actions: ["favourite", "bookmark", "navigate", "share"],
};
const NAMES: Record<POIAction, string> = {
  navigate: "Go",
  favourite: "Favourite",
  bookmark: "Bookmark",
  share: "Share",
  order: "Order",
};
const all = (state: POIActionState) => ({
  favourite: state,
  bookmark: state,
  navigate: state,
  share: state,
});
const place = ({
  poi = {},
  states = {},
  hostStates,
  details,
  presentation,
  children,
}: {
  poi?: Partial<POIPresentation>;
  states?: React.ComponentProps<typeof POIDetailPanel>["actionStates"];
  hostStates?: React.ComponentProps<typeof POIDetailPanel>["hostActionStates"];
  details?: POIDetailsPresentation;
  presentation?: "inline" | "sheet" | "panel";
  children?: React.ReactNode;
} = {}) => (
  <POIDetailPanel
    actionLabels={NAMES}
    actionStates={states}
    details={details}
    hostActionStates={hostStates}
    onAction={nothing}
    onClose={nothing}
    onHostAction={nothing}
    poi={{ ...POI, ...poi }}
    presentation={presentation}
  >
    {children}
  </POIDetailPanel>
);
const FACTS: POIDetailsPresentation["summary"] = [
  { id: "rating", kind: "rating", label: "Rating", value: "4.7" },
  { id: "crowd", kind: "crowd", label: "Crowd", value: "Quiet" },
];
const actionState = (state: string) => ({
  states: all({
    disabled: state.startsWith("disabled"),
    pressed: state.endsWith("pressed"),
  }),
});

/** A part at the top of the map shell's own panel, a sheet or at the side. */
function InShell({
  attribution,
  children,
  detents = ["content", "large"],
  detent = "content",
  header,
  height = 420,
  side = false,
  topBar,
}: {
  attribution?: React.ReactNode;
  children: React.ReactNode;
  detents?: ("content" | "medium" | "large")[];
  detent?: "content" | "medium" | "large";
  header?: React.ReactNode;
  height?: number;
  side?: boolean;
  topBar?: React.ReactNode;
}) {
  return (
    <AdaptiveMapShell
      attribution={attribution}
      defaultPanelDetent={detent}
      map={<div />}
      panel={children}
      panelDetents={detents}
      panelHeader={header}
      panelLabel="Place"
      panelPresentation={side ? "side" : "bottom"}
      // A side panel is a wide screen's.
      style={{ height, width: side ? 900 : "100%" }}
      topBar={topBar}
    />
  );
}
const inShell = (state: string, part: React.ReactNode) => (
  <InShell side={state === "in a side panel"}>{part}</InShell>
);

/** A place whose card ends with one thing, by the thing's name. */
const LAST = {
  "its level": {},
  "a description": { poi: { description: "Bread and coffee, from six." } },
  actions: { poi: { actions: ["share"] } },
  "a note on the way": {
    poi: { actions: ["navigate"] },
    details: {
      travelEstimate: {
        durationSeconds: 360,
        durationLabel: "6 min",
        distanceLabel: "450 m",
        breakdownLabel: "Includes 2 min to change level",
      },
    },
  },
  "a message": {
    poi: { actions: ["share"] },
    states: { share: { message: "Link copied" } },
  },
  "an error": {
    poi: { actions: ["share"] },
    states: { share: { message: "No link", messageTone: "error" } },
  },
  "an app's own action's message": {
    details: { hostActions: [{ id: "menu", label: "Menu" }] },
    hostStates: { menu: { message: "The menu is closed" } },
  },
  facts: { details: { summary: FACTS } },
  // Its details are given and hold no section.
  "a restriction": {
    poi: {
      accessRestrictions: "present",
      accessRestrictionsLabel: "Boarding pass needed",
    },
    details: {},
  },
  pictures: {
    poi: { media: [{ id: "1", src: PICTURE, alt: "The counter" }] },
    details: {},
  },
  services: {
    poi: { services: [{ id: "dine-in", label: "Dine-in" }] },
    details: {},
  },
  hours: {
    details: {
      openingHours: { label: "Opening hours", summary: "Open", rows: [] },
    },
  },
  words: { details: { description: { preview: "Family-run since 1998." } } },
  tags: { details: { tags: [{ id: "wifi", label: "Free Wi-Fi" }] } },
  "an app's own words": {
    details: {},
    children: <p className="m-0">Ask at the desk.</p>,
  },
} satisfies Record<string, Parameters<typeof place>[0]>;
export type LastThing = keyof typeof LAST;
const ending = (
  last: LastThing,
  presentation?: "inline" | "sheet" | "panel",
  name = POI.name,
) => {
  const { poi, ...rest }: NonNullable<Parameters<typeof place>[0]> = LAST[last];
  return place({ ...rest, poi: { actions: [], name, ...poi }, presentation });
};

/** A card that ends with one thing, on its own or in the map shell. */
export function PlaceEnd({
  dir,
  last,
  where,
}: {
  dir?: Dir;
  last: LastThing;
  where: "inline" | "panel" | "a sheet" | "a side panel";
}) {
  const alone = where === "inline" || where === "panel";
  // Three lines, so no card is under the least height of a sheet.
  const name = "Quay Bakery and Reading Room by the old harbour wall and mole";
  return (
    <ThemeProvider dir={dir} theme="light">
      <div style={{ width: where === "a side panel" ? 900 : 370 }}>
        {alone ? (
          ending(last, where, name)
        ) : (
          <InShell height={720} side={where === "a side panel"}>
            {ending(last, "sheet", name)}
          </InShell>
        )}
      </div>
    </ThemeProvider>
  );
}

/** Pictures, a section of the card's and one of its details'. */
export function PlaceSections() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 370 }}>
        {place({
          poi: {
            media: LAST.pictures.poi.media,
            services: LAST.services.poi.services,
          },
          details: LAST.hours.details,
        })}
      </div>
    </ThemeProvider>
  );
}

const quickAction = (state: string) =>
  state.startsWith("in a")
    ? inShell(state, place({ presentation: "sheet" }))
    : place(actionState(state));

const setup = () => (
  <RouteSetupPanel onClose={nothing} onContinue={nothing} ready>
    <p className="m-0">From the main entrance</p>
  </RouteSetupPanel>
);
const summary = () => (
  <RouteSummary
    destination="Quay Bakery"
    durationText="6 min"
    locationText="Level 1"
    onEndRoute={nothing}
  />
);
// The product gives the shell's own content its 16 at the sides.
const padded = (part: React.ReactNode) => (
  <div style={{ padding: "0 16px 16px" }}>{part}</div>
);

const RESULT: POIResultPresentation = {
  poiId: POI.id,
  resultIndex: 1,
  selected: false,
  featured: false,
  floorId: POI.floorId,
};
const result = (state: string, more: Partial<POIResultPresentation> = {}) => (
  <POIResultCard
    onAction={state === "disabled" ? undefined : nothing}
    onSelect={nothing}
    poi={{ ...POI, categoryLabel: "Food & drink" }}
    presentationStyle={state.startsWith("older") ? "legacy" : undefined}
    result={{
      ...RESULT,
      available: state !== "unavailable",
      featured: state.startsWith("featured"),
      selected: state.endsWith("chosen"),
      ...more,
    }}
  />
);
const results = ["Quay Bakery", "Harbour Coffee", "Tessel Shoes"].map(
  (name, index) => ({
    poi: { ...POI, id: name, name, categoryLabel: "Food & drink" },
    result: { ...RESULT, poiId: name, resultIndex: index + 1 },
  }),
);

const saved = (state: string) => (
  <SaveLocationCard
    isSaved={state === "saved"}
    onEditNote={nothing}
    onRouteToLocation={nothing}
    onSaveToggle={nothing}
    title="My car"
  />
);

const withDetails = (details: POIDetailsPresentation) => () =>
  place({ details });
const hours = withDetails({
  openingHours: {
    label: "Opening hours",
    summary: "Open until 21:00",
    rows: [{ id: "mon", day: "Monday", hours: "08:00-21:00" }],
  },
});

/** Each part of the table, in one of its states there. */
const DRAW: Record<string, (state: string) => React.ReactNode> = {
  CategoryTile: tile,
  "CategoryTile count": () => tile("count"),
  CategoryField: field,
  "CategoryField count": field,
  "BrowseCategoriesPanel header": () => (
    <BrowseCategoriesPanel
      actions={<Button variant="outline">View all</Button>}
      categories={[category()]}
      onSelect={nothing}
      renderIcon={() => <ShoppingBag02 />}
      search={
        <SearchBar
          aria-label="Search"
          onChange={nothing}
          placeholder="Search"
          value=""
        />
      }
    />
  ),
  ClientAppBanner: () => (
    <ClientAppBanner
      actionLabel="Open"
      appIconSrc={PICTURE}
      appName="Quay Mall"
      description="Step-free routes, on your phone."
      onAction={nothing}
      onDismiss={nothing}
      promotionText="Get the app"
    />
  ),
  "FloorSelector list": (state) =>
    levels(state === "vertical" ? "vertical-list" : "horizontal-list", "2"),
  "FloorSelector level": (state) =>
    levels("vertical-list", state === "disabled and chosen" ? "g" : "2"),
  "FloorSelector count": (state) =>
    levels("vertical-list", state === "chosen" ? "2" : "3", true),
  "FloorSelector tile": (state) =>
    tileOf(state === "at the top level" ? "3" : "2"),
  "FloorSelector column level": () => tileOf("2"),
  LanguageSwitcher: (state) => (
    <LanguageSwitcher
      languages={[
        { id: "en", label: "English" },
        { id: "tr", label: "Türkçe" },
      ]}
      onLocaleRequest={nothing}
      selectedLocale={state === "nothing chosen" ? "" : "en"}
    />
  ),
  LocationPin: (state) =>
    pinned(<LocationPin label="4" number={4} selected={state === "chosen"} />),
  "LocationPin featured": (state) =>
    pinned(<LocationPin featured label="H" selected={state === "chosen"} />),
  "LocationPin place": () => pinned(<LocationPin label="H" place />),
  "LocationPin name": pinName,
  "MapAttribution credit": credits,
  "MapAttribution linked credit": credits,
  MapControlButton: mapButton,
  MapControlsGroup: (state) => (
    <MapControlsGroup
      locationLabel="Find me"
      locationPresentation={state === "rest" ? undefined : "labelled"}
      onCompassReset={nothing}
      onMyLocation={nothing}
      onZoomIn={nothing}
      onZoomOut={nothing}
    />
  ),
  MapInfoPanel: () => info(),
  "MapInfoPanel close": () => info(),
  "MapInfoPanel heading": () => info(),
  "MapInfoPanel question": (state) => info(state === "open" ? "a" : undefined),
  "MapInfoPanel link": () => info(),
  "MapInfoPanel credit": () => info(undefined, true),
  MapOverlay: () => (
    <div data-testid="map" style={{ position: "relative", height: 240 }}>
      {(["top-left", "top-right", "bottom-left", "bottom-right"] as const).map(
        (position) => (
          <MapOverlay key={position} position={position}>
            <div data-testid={position} style={{ width: 40, height: 40 }} />
          </MapOverlay>
        ),
      )}
    </div>
  ),
  MapStatusPill: (state) => (
    <MapStatusPill tone={PILL[state as keyof typeof PILL]}>
      Map updated
    </MapStatusPill>
  ),
  MapView: () => (
    <div style={{ height: 420 }}>
      <MapView>
        <div />
      </MapView>
    </div>
  ),
  MetaStrip: (state) => strip(state === "with labels"),
  POICard: card,
  "POICard subtitle": card,
  "POICard description": () => (
    <POICard
      description="Bread and pastries, baked on the quay."
      subtitle="Level 1, Main Mall"
      title="Quay Bakery"
    />
  ),
  "POICard action": card,
  POIDetailPanel: () => place(),
  "POIDetailPanel quick action": quickAction,
  "POIDetailPanel level": () => place(),
  "POIDetailPanel availability": (state) =>
    place({
      poi: {
        availability: state === "open" ? "open" : "closed",
        availabilityLabel: state,
      },
    }),
  "POIDetailPanel description": () =>
    place({ poi: { description: "Bread and coffee, from six." } }),
  "POIDetailPanel Go": (state) => place(actionState(state)),
  "POIDetailPanel action": (state) =>
    place({
      ...actionState(state),
      poi: { actions: ["navigate", "share", "order"] },
      ...(state === "disabled"
        ? { states: { share: { disabled: true }, order: { disabled: true } } }
        : {}),
    }),
  "POIDetailPanel message": (state) =>
    place({
      states: {
        navigate: {
          message: "No route from here",
          messageTone: state === "error" ? "error" : "status",
        },
      },
    }),
  "POIDetailPanel restriction": () =>
    place({
      poi: {
        accessRestrictions: "present",
        accessRestrictionsLabel: "Boarding pass needed",
      },
    }),
  "POIDetailPanel logo": () =>
    place({ poi: { logo: { src: PICTURE, alt: "Quay" } } }),
  "POIDetailPanel summary": (state) =>
    place({
      details: { summary: FACTS },
      poi:
        state === "last"
          ? {}
          : { services: [{ id: "dine-in", label: "Dine-in" }] },
    }),
  "POIDetailPanel section": withDetails({
    groups: [
      {
        id: "a",
        heading: "Getting there",
        items: [{ id: "b", label: "Bus stop" }],
      },
    ],
  }),
  "POIDetailPanel chip": withDetails({
    tags: [
      { id: "wifi", label: "Free Wi-Fi" },
      { id: "late", label: "Open late" },
    ],
  }),
  "POIDetailPanel hours": hours,
  "POIDetailPanel Read more": withDetails({
    description: {
      preview: "Family-run since 1998.",
      full: "Family-run since 1998. Bread is baked here every morning.",
    },
  }),
  "POIDetailPanel foot": (state) =>
    ending(
      state === "under a message"
        ? "a message"
        : state === "under pictures"
          ? "pictures"
          : "a restriction",
    ),
  "POIMediaGallery arrow": () => (
    <POIMediaGallery
      label="Photos"
      media={[
        { id: "1", src: PICTURE, alt: "The counter" },
        { id: "2", src: PICTURE, alt: "The oven" },
      ]}
      positionLabel={(current, total) => `Image ${current} of ${total}`}
    />
  ),
  POIResultCard: (state) => result(state),
  "POIResultCard category": (state) => result(state),
  "POIResultCard place": (state) => result(state, { unitLabel: "Unit 114" }),
  "POIResultCard status": (state) => (
    <POIResultCard
      onSelect={nothing}
      poi={{ ...POI, availability: "open", availabilityLabel: "Open" }}
      result={{ ...RESULT, available: state !== "unavailable" }}
    />
  ),
  "POIResultCard chip": (state) => (
    <POIResultCard
      onSelect={nothing}
      poi={{
        ...POI,
        services: [
          { id: "a", label: "Step-free", kind: "accessibility" },
          { id: "b", label: "Vegan", kind: "dietary" },
        ],
      }}
      result={{ ...RESULT, available: state !== "unavailable" }}
    />
  ),
  "POIResultCard logo": () => (
    <POIResultCard
      onSelect={nothing}
      poi={{ ...POI, logo: { src: PICTURE, alt: "Quay" } }}
      result={RESULT}
    />
  ),
  "POIResultCard action": (state) =>
    result(state, {
      selected: true,
      actions: [
        { action: "details", label: "Details" },
        { action: "share", label: "Share" },
      ],
    }),
  POIResultGroup: () => (
    <POIResultGroup
      defaultExpanded
      items={results}
      label="Food, 3 results"
      onSelect={nothing}
    />
  ),
  "POIResultGroup more": (state) => (
    <POIResultGroup
      defaultExpanded={state === "open"}
      items={results}
      label="Food, 3 results"
      onSelect={nothing}
    />
  ),
  POIResultList: () => (
    <POIResultList
      items={results}
      onSelect={nothing}
      resultCountLabel="3 places"
    />
  ),
  "POIResultList empty": () => (
    <POIResultList
      emptyState={
        <EmptyState description="Try another word." title="No places found" />
      }
      items={[]}
      onSelect={nothing}
      resultCountLabel="No places"
    />
  ),
  SaveLocationCard: saved,
  "SaveLocationCard disc": saved,
  UserLocationMarker: (state) => (
    <UserLocationMarker
      compact={state === "small"}
      offFloor={state === "on another level"}
    />
  ),
  "AdaptiveMapShell sheet": (state) => (
    <InShell
      attribution={
        state === "at its tallest" ? (
          <MapAttribution credits={[]} showCredits={false} />
        ) : undefined
      }
      detent={
        state === "at its tallest"
          ? "large"
          : state === "with a place"
            ? "content"
            : "medium"
      }
      detents={["content", "medium", "large"]}
      height={640}
    >
      {place({ presentation: "sheet" })}
    </InShell>
  ),
  "AdaptiveMapShell side panel": () => (
    <InShell side>{place({ presentation: "sheet" })}</InShell>
  ),
  "AdaptiveMapShell top bar": () => (
    <InShell
      height={640}
      topBar={<div data-testid="bar" style={{ height: 40 }} />}
    >
      {place({ presentation: "sheet" })}
    </InShell>
  ),
  "RouteSetupPanel close": (state) => inShell(state, padded(setup())),
  "RouteSummary End": (state) => inShell(state, padded(summary())),
};

export function PlaceLook({
  part,
  state,
  theme,
  tokens,
  dir,
}: {
  part: string;
  state: string;
  theme: Theme;
  tokens?: Record<string, string>;
  dir?: Dir;
}) {
  return (
    <ThemeProvider dir={dir} theme={theme} tokens={tokens as never}>
      <div
        data-testid="look"
        style={{
          padding: 16,
          background: "var(--primitives-colors-background-0)",
        }}
      >
        {DRAW[part]?.(state)}
      </div>
    </ThemeProvider>
  );
}

/** What stands at the top of the map shell's panel, with the grip over it. */
export type SheetPart = "one" | "two" | "three" | "setup" | "summary";

const BUTTONS: Record<string, POIAction[]> = {
  one: ["navigate"],
  two: ["favourite", "navigate"],
  three: ["favourite", "bookmark", "navigate"],
};

export function SheetTop({
  dir,
  name = "Quay Bakery",
  onPress,
  part,
  under,
  width = 370,
}: {
  dir?: Dir;
  name?: string;
  onPress?: (name: string) => void;
  part: SheetPart;
  /** The part is not at the panel's very top: a panel header, or a line. */
  under?: "header" | "line";
  width?: number;
}) {
  const said = (word: string) => () => onPress?.(word);
  const parts: Record<string, React.ReactNode> = {
    setup: padded(
      <RouteSetupPanel
        onClose={said("Close route setup")}
        onContinue={nothing}
        ready
        title={name}
      >
        <p className="m-0">From the main entrance</p>
      </RouteSetupPanel>,
    ),
    summary: padded(
      <RouteSummary
        destination={name}
        durationText="6 min"
        locationText="Level 1"
        onEndRoute={said("End")}
      />,
    ),
  };
  return (
    <ThemeProvider dir={dir} theme="light">
      <div style={{ width }}>
        <InShell
          header={
            under === "header" ? (
              <div style={{ padding: "0 16px" }}>
                <CategoryField label="Food & drink" onClear={nothing} />
              </div>
            ) : undefined
          }
          height={480}
        >
          {under === "line" && <p className="m-0">A line of the product’s</p>}
          {parts[part] ?? (
            <POIDetailPanel
              actionLabels={NAMES}
              onAction={(action) => onPress?.(NAMES[action])}
              onClose={said("Close details")}
              poi={{ ...POI, name, actions: BUTTONS[part] }}
              presentation="sheet"
            />
          )}
        </InShell>
      </div>
    </ThemeProvider>
  );
}

/** A name over a ground as dark or as pale as its own letters. */
export function PinOnGround({
  disabled,
  ground,
  theme,
}: {
  disabled?: boolean;
  ground: string;
  theme: Theme;
}) {
  return (
    <ThemeProvider theme={theme}>
      <div
        data-testid="ground"
        style={{
          position: "relative",
          width: 200,
          height: 90,
          background: ground,
        }}
      >
        <div style={{ position: "absolute", left: 100, top: 50 }}>
          <LocationPin
            disabled={disabled}
            externalLabel="IIIIII"
            label="Quay Bakery"
            number={4}
          />
        </div>
      </div>
    </ThemeProvider>
  );
}

/** The controls whose look high contrast has to carry with an edge or ink. */
export function Contrasts() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 370 }}>
        <div data-testid="place">
          {place({
            states: { favourite: { pressed: true }, share: { disabled: true } },
          })}
        </div>
        <div data-testid="levels">{levels("vertical-list", "2")}</div>
        {pinName("disabled")}
      </div>
    </ThemeProvider>
  );
}
