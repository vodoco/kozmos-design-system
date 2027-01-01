import { useEffect, useRef, useState } from "react";
import {
  AdaptiveMapShell,
  BrowseCategoriesPanel,
  Button,
  CategoryField,
  DensityScope,
  FloorSelector,
  InactivityPrompt,
  Itinerary,
  LanguageSwitcher,
  MapAttribution,
  MapControlsGroup,
  MapInfo,
  ON_SCREEN_KEYBOARD_ARABIC,
  ON_SCREEN_KEYBOARD_ENGLISH,
  ON_SCREEN_KEYBOARD_GERMAN,
  ON_SCREEN_KEYBOARD_TURKISH,
  OnScreenKeyboard,
  POIDetailPanel,
  POIResultList,
  QRCode,
  RouteSummary,
  ScanCard,
  SearchBar,
  SearchMatchList,
  Separator,
  Stack,
  Text,
} from "@kozmos-ds/react";
import type {
  AdaptiveMapLayoutSnapshot,
  CategoryTint,
  POIResultListItem,
} from "@kozmos-ds/react";
import {
  BankNote01,
  BookOpen01,
  ElevatorUpAndDown,
  MedicalCross,
  RouteExit,
  ShoppingBag01,
  Users01,
  Utensils,
} from "@kozmos-ds/icons";
import { CampusMap, KIOSK_TIMES } from "./CampusMap";
import {
  byWalk,
  floorLabel,
  floors,
  places,
  wayTo,
  type Level,
  type Place,
} from "./campusPlan";

const tint = (colour: string): CategoryTint => ({
  accent: `var(--semantics-category-accent-${colour})`,
  fill: `var(--semantics-category-fill-${colour})`,
  onFill: `var(--semantics-category-on-fill-${colour})`,
});
const icon = (Icon: typeof Utensils) => <Icon className="h-8 w-8" />;
const categories = [
  { id: "food", label: "Food & drink", colour: "orange", icon: icon(Utensils) },
  { id: "shops", label: "Shops", colour: "blue", icon: icon(ShoppingBag01) },
  // Kozmos has no restroom icon of its own yet (GAP-676).
  {
    id: "restrooms",
    label: "Restrooms",
    colour: "turquoise",
    icon: icon(Users01),
  },
  {
    id: "elevators",
    label: "Elevators",
    colour: "navy",
    icon: icon(ElevatorUpAndDown),
  },
  { id: "cash", label: "Cash", colour: "green", icon: icon(BankNote01) },
  {
    id: "first-aid",
    label: "First aid",
    colour: "red",
    icon: icon(MedicalCross),
  },
  { id: "study", label: "Study", colour: "pink", icon: icon(BookOpen01) },
  { id: "exits", label: "Exits", colour: "yellow", icon: icon(RouteExit) },
];
const categoryOf = (id: string | undefined) =>
  categories.find((each) => each.id === id);

const languages = [
  { id: "en", label: "English" },
  { id: "de", label: "Deutsch" },
  { id: "tr", label: "Türkçe" },
  { id: "ar", label: "العربية", direction: "rtl" as const },
];
const keyboards = [
  ON_SCREEN_KEYBOARD_ENGLISH,
  ON_SCREEN_KEYBOARD_GERMAN,
  ON_SCREEN_KEYBOARD_TURKISH,
  ON_SCREEN_KEYBOARD_ARABIC,
];

/** A place as Kozmos's parts take it. */
const toPOI = (place: Place, inAList: boolean) => ({
  id: place.id,
  name: place.name,
  categoryLabel: place.kind,
  floorId: String(place.level),
  floorLabel: floorLabel(place.level),
  media: [],
  availability: place.hours.startsWith("Opens")
    ? ("closed" as const)
    : ("open" as const),
  availabilityLabel: place.hours,
  description: inAList ? undefined : place.about,
  actions: ["navigate"] as const,
});
const travelTo = (place: Place) => {
  const { minutes, metres } = wayTo(place, false);
  return {
    durationSeconds: minutes * 60,
    durationLabel: `${minutes} min`,
    distanceLabel: `${metres} m`,
  };
};
const toItem = (place: Place, index: number): POIResultListItem => ({
  poi: toPOI(place, true),
  result: {
    poiId: place.id,
    resultIndex: index + 1,
    selected: false,
    featured: false,
    floorId: String(place.level),
    travelEstimate: travelTo(place),
  },
});
/** In plain sight: there is room, and nobody looks for what is folded away. */
const OpeningHours = ({ hours }: Place) => {
  const rows =
    hours === "Always open"
      ? [["Every day", hours]]
      : [
          [
            "Monday to Friday",
            hours.startsWith("Opens")
              ? "17:00 – 23:00"
              : `07:00 – ${hours.slice(-5)}`,
          ],
          ["Saturday and Sunday", "09:00 – 18:00"],
        ];
  return (
    <section aria-label="Opening hours">
      <Stack gap={2}>
        <Text as="h3" size="sm" color="muted">
          Opening hours
        </Text>
        {rows.map(([day, time]) => (
          <Stack key={day} direction="row" justify="between" gap={4}>
            <Text as="span">{day}</Text>
            <Text as="span">{time}</Text>
          </Stack>
        ))}
      </Stack>
    </section>
  );
};

/** The places a category or some letters name, the nearest first. */
const found = ({ category, query }: Pick<KioskState, "category" | "query">) => {
  const letters = query.trim().toLowerCase();
  return places
    .filter((place) =>
      category
        ? place.category === category
        : `${place.name} ${place.kind} ${categoryOf(place.category)?.label}`
            .toLowerCase()
            .includes(letters),
    )
    .sort(byWalk);
};

export interface KioskState {
  view: "idle" | "typing" | "results" | "place" | "route";
  query: string;
  category?: string;
  placeId?: string;
  level: Level;
  stepFree: boolean;
  information: boolean;
}
const untouched: KioskState = {
  view: "idle",
  query: "",
  level: 0,
  stepFree: false,
  information: false,
};

/**
 * A kiosk, from the search to the route: one card at the map's foot that
 * changes what it holds, in the `kiosk` density. Everything drawn is a Kozmos
 * part but the map, which is the product's; the places and the ways are made
 * up. It fills what it is put in.
 */
export function Kiosk({
  start,
  askAfter = 60,
  nextFloorAfter = 5,
}: {
  /** What it shows first. */
  start?: Partial<KioskState>;
  /** Seconds without a touch before it asks who is there. */
  askAfter?: number;
  /** Seconds on a route's first floor before the next one follows. 0: never. */
  nextFloorAfter?: number;
}) {
  const [state, setState] = useState<KioskState>({ ...untouched, ...start });
  const [locale, setLocale] = useState("en");
  const [layout, setLayout] = useState<AdaptiveMapLayoutSnapshot>();
  const field = useRef<HTMLInputElement>(null);
  const card = useRef<HTMLDivElement>(null);
  // Where a place was opened from, for its close button; and whether the
  // route's next floor still follows by itself.
  const openedFrom = useRef<KioskState>({ ...untouched, ...start });
  const follows = useRef(nextFloorAfter > 0);

  const { view, query, level, stepFree } = state;
  const change = (next: Partial<KioskState>) =>
    setState((now) => ({ ...now, ...next }));
  const startOver = () => {
    setState(untouched);
    setLocale("en");
  };
  const category = categoryOf(state.category);
  const place = places.find(({ id }) => id === state.placeId);
  const way =
    view === "route" && place ? wayTo(place, stepFree || !place.level) : null;
  const matches = found(state);
  const open = (placeId: string) => {
    openedFrom.current = view === "place" ? openedFrom.current : state;
    change({
      view: "place",
      placeId,
      level: places.find(({ id }) => id === placeId)!.level,
    });
  };

  // What was pressed leaves with the view it was in, so the focus goes to the
  // next one, and to the search whenever the keyboard is there to type in it.
  const before = useRef(view);
  useEffect(() => {
    if (before.current === view) return;
    before.current = view;
    (view === "typing" ? field : card).current?.focus({ preventScroll: true });
  }, [view]);

  useEffect(() => {
    if (view !== "route") follows.current = nextFloorAfter > 0;
    else if (place?.level && level === 0 && follows.current) {
      const timer = setTimeout(() => {
        follows.current = false;
        setState((now) => ({ ...now, level: 1 }));
      }, nextFloorAfter * 1000);
      return () => clearTimeout(timer);
    }
  }, [view, place, level, nextFloorAfter]);

  /** The card is low and wide on a wide kiosk, a phone's width on an upright one. */
  const wide =
    !!layout?.panelBounds && layout.panelBounds.width > layout.mapBounds.height;
  const restart = (
    <Button
      variant="outline"
      emotion="neutral"
      className="w-full"
      onClick={startOver}
    >
      Start over
    </Button>
  );
  const keyboard = (
    <OnScreenKeyboard target={field} layouts={keyboards} enterLabel="Search" />
  );
  const quickAccess = (
    <BrowseCategoriesPanel
      label="Quick access"
      columns={8}
      categories={categories.map(({ id, label }) => ({
        id,
        label,
        selected: false,
      }))}
      renderIcon={({ id }) => categoryOf(id)?.icon}
      tint={({ id }) => tint(categoryOf(id)!.colour)}
      onSelect={(id) =>
        change({ view: "results", category: id, query: "", level: 0 })
      }
    />
  );
  const scan = (
    <ScanCard
      title="Take it with you"
      description="Scan to open the route on your phone."
      orientation={wide ? "vertical" : "horizontal"}
    >
      <QRCode
        value="https://example.com/r/4x9k2"
        label="Opens the route on your phone"
        size={wide ? 128 : 96}
      />
    </ScanCard>
  );

  const views: Record<KioskState["view"], () => React.ReactNode> = {
    idle: () => quickAccess,
    typing: () => (
      <Stack gap={2}>
        {query.trim() ? (
          <div className="px-4">
            <SearchMatchList
              columns={3}
              query={query}
              items={matches.map(toItem)}
              onSelect={open}
            />
          </div>
        ) : (
          quickAccess
        )}
        <div className="px-3">{keyboard}</div>
      </Stack>
    ),
    results: () => (
      <div className="px-4">
        <POIResultList
          numbered
          columns={2}
          label={category?.label ?? "Results"}
          items={matches.map(toItem)}
          onSelect={open}
          resultCountLabel={
            category
              ? "Nearest first"
              : `${matches.length} ${matches.length === 1 ? "place" : "places"}, nearest first`
          }
          emptyState={`Nothing called “${query.trim()}”.`}
        />
      </div>
    ),
    place: () =>
      place && (
        <POIDetailPanel
          presentation="sheet"
          columns={2}
          poi={toPOI(place, false)}
          details={{
            travelEstimate: travelTo(place),
            groups: place.goodToKnow && [
              {
                id: "good-to-know",
                heading: "Good to know",
                items: place.goodToKnow.map((label) => ({ id: label, label })),
              },
            ],
          }}
          actionLabels={{
            navigate: "Go",
            favourite: "Favourite",
            bookmark: "Save",
            share: "Share",
            order: "Order",
          }}
          onAction={() => change({ view: "route", level: 0 })}
          onClose={() => setState({ ...openedFrom.current, level: 0 })}
        >
          <OpeningHours {...place} />
        </POIDetailPanel>
      ),
    route: () => {
      if (!place || !way) return null;
      const summary = (
        <RouteSummary
          presentation="hosted"
          destination={place.name}
          durationText={`${way.minutes} min`}
          distanceText={`${way.metres} m`}
        />
      );
      const firstStep = way.steps.findIndex((step) => step.level === level);
      const steps = (
        <Itinerary
          origin="This kiosk"
          destination={place.name}
          steps={way.steps.map(({ level: _, ...step }, index) => ({
            ...step,
            current: index === firstStep,
          }))}
        />
      );
      return wide ? (
        <div
          className="px-4"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1.25fr 11rem",
            gap: 20,
            alignItems: "start",
          }}
        >
          <Stack gap={4}>
            {summary}
            {restart}
          </Stack>
          {steps}
          {scan}
        </div>
      ) : (
        <Stack gap={4} className="px-4">
          {summary}
          <Separator />
          {steps}
          {scan}
          {restart}
        </Stack>
      );
    },
  };

  const header =
    view === "results" && category ? (
      <CategoryField
        label={category.label}
        count={matches.length}
        countLabel={(count) => `${count} ${count === 1 ? "place" : "places"}`}
        icon={category.icon}
        tint={tint(category.colour)}
        onClear={startOver}
      />
    ) : view === "place" || view === "route" ? undefined : (
      <SearchBar
        ref={field}
        // The kiosk's own keyboard, in the card, and never the system's.
        inputMode="none"
        aria-label="Search"
        placeholder="Where would you like to go?"
        value={query}
        onChange={(next) => change({ query: next, view: "typing" })}
        onClear={() => change({ query: "", view: "typing" })}
        onFocus={() => change({ view: "typing", level: 0 })}
        onKeyDown={(event) => {
          if (event.key === "Enter" && query.trim())
            change({ view: "results" });
        }}
      />
    );

  return (
    <DensityScope density="kiosk" asChild>
      <div style={{ width: "100%", height: "100%" }}>
        <MapInfo
          triggerPlacement="shell"
          triggerLabel="About this map"
          open={state.information}
          onOpenChange={(information) => change({ information })}
          content={{
            title: "About this map",
            introduction:
              "Find a place, see the way, and take it with you on your phone.",
            faqs: [
              {
                id: "help",
                question: "Where can I ask a person?",
                answer: "At the help desk by Door 6, from 08:00 to 20:00.",
              },
              {
                id: "step-free",
                question: "Is every place step-free?",
                answer:
                  "Yes. Press Step-free on a route and it uses the elevators only.",
              },
              {
                id: "private",
                question: "Does this screen keep what I type?",
                answer: "No. It forgets it when you leave.",
              },
            ],
            credits: [
              { id: "map", label: "Map data © Northfield Campus 2027" },
            ],
          }}
          extra={
            <ScanCard
              title="Take it with you"
              description="Scan to open this map on your phone."
            >
              <QRCode
                value="https://example.com/m/northfield"
                label="Opens this map on your phone"
                size={96}
              />
            </ScanCard>
          }
        >
          <AdaptiveMapShell
            style={{ width: "100%", height: "100%" }}
            mapLabel="Map of Northfield Campus"
            onLayoutChange={setLayout}
            map={
              layout && (
                <CampusMap
                  times={KIOSK_TIMES}
                  here={{ name: "You are here", label: "This kiosk" }}
                  size={layout.mapBounds}
                  insets={layout.collisionInsets}
                  level={level}
                  pinned={
                    view === "results"
                      ? matches
                      : place && (view === "place" || way)
                        ? [place]
                        : []
                  }
                  chosen={view === "place" ? place : undefined}
                  way={way ?? undefined}
                  onPin={open}
                  onMap={() => {
                    // Away from an empty search: the keyboard goes.
                    if (view === "typing" && !query.trim()) startOver();
                  }}
                />
              )
            }
            panelLabel={
              {
                idle: "Find a place",
                typing: "Find a place",
                results: "Places",
                place: "Place details",
                route: "Route",
              }[view]
            }
            panelHeader={header && <div className="px-4">{header}</div>}
            panel={
              <div ref={card} tabIndex={-1} className="outline-none">
                {views[view]()}
              </div>
            }
            controlsBottomStart={
              <Stack
                gap={wide ? 4 : 3}
                direction={wide ? "column-reverse" : "row"}
                align={wide ? "start" : "end"}
              >
                <LanguageSwitcher
                  languages={languages}
                  selectedLocale={locale}
                  onLocaleRequest={setLocale}
                />
                {way && (
                  <MapControlsGroup
                    label="Route options"
                    stepFree={stepFree}
                    onStepFreeChange={(next) => change({ stepFree: next })}
                    locationLabelPlacement="stacked"
                  />
                )}
              </Stack>
            }
            controlsBottomEnd={
              <FloorSelector
                variant="collapsible"
                floors={floors}
                selectedFloor={String(level)}
                userFloor="0"
                onFloorSelect={(id) => {
                  follows.current = false;
                  change({ level: Number(id) as Level });
                }}
              />
            }
            attribution={<MapAttribution credits={[]} showCredits={false} />}
          />
        </MapInfo>
        <InactivityPrompt
          enabled={view !== "idle" || state.information}
          after={askAfter}
          onStartOver={startOver}
        />
      </div>
    </DensityScope>
  );
}
