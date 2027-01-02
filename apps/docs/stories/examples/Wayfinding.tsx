import { useEffect, useRef, useState } from "react";
import {
  AdaptiveMapShell,
  BrowseCategoriesPanel,
  Button,
  FloorSelector,
  Itinerary,
  LanguageSwitcher,
  ManoeuvreCard,
  MapAttribution,
  MapControlsGroup,
  MapInfo,
  POIDetailPanel,
  RouteProgressRail,
  RouteSetupPanel,
  RouteSummary,
  RoutingInputGroup,
  SearchBar,
  SearchMatchList,
  Separator,
  Stack,
} from "@kozmos-ds/react";
import type {
  AdaptiveMapLayoutSnapshot,
  CategoryTint,
  ComboboxOption,
} from "@kozmos-ds/react";
import {
  BookOpen01,
  ElevatorUpAndDown,
  ShoppingBag01,
  Utensils,
} from "@kozmos-ds/icons";
import { CampusMap } from "./CampusMap";
import {
  byWalk,
  floorLabel,
  floors,
  places,
  wayTo,
  type Level,
  type Place,
} from "./campusPlan";

const icon = (Icon: typeof Utensils) => <Icon className="h-6 w-6" />;
const categories = [
  { id: "food", label: "Food & drink", colour: "orange", icon: icon(Utensils) },
  { id: "shops", label: "Shops", colour: "blue", icon: icon(ShoppingBag01) },
  {
    id: "elevators",
    label: "Elevators",
    colour: "navy",
    icon: icon(ElevatorUpAndDown),
  },
  { id: "study", label: "Study", colour: "pink", icon: icon(BookOpen01) },
];
const tint = (id: string): CategoryTint => {
  const { colour } = categories.find((each) => each.id === id)!;
  return {
    accent: `var(--semantics-category-accent-${colour})`,
    fill: `var(--semantics-category-fill-${colour})`,
    onFill: `var(--semantics-category-on-fill-${colour})`,
  };
};

const placeOf = (id: string | undefined) => places.find((p) => p.id === id);
/** What a visitor can tell a place by: two of them may share a name. */
const where = (place: Place) => `${place.kind} · ${floorLabel(place.level)}`;
const toPOI = (place: Place) => ({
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
  description: place.about,
  actions: ["navigate"] as const,
});
/** Where people know themselves to be: at a door, by the elevators, at a shop. */
const landmarks = ["exits", "elevators", "shops"];
/** Places with these letters; with none, the landmarks, the doors first. */
const offered = (query: string, not: string | undefined): ComboboxOption[] => {
  const letters = query.trim().toLowerCase();
  const rest = places.filter((place) => place.id !== not).sort(byWalk);
  const found = letters
    ? rest.filter((place) =>
        `${place.name} ${place.kind}`.toLowerCase().includes(letters),
      )
    : landmarks.flatMap((category) =>
        rest.filter((place) => place.category === category),
      );
  return found.slice(0, 5).map((place) => ({
    value: place.id,
    label: place.name,
    description: where(place),
    group: letters ? undefined : "Doors, elevators and shops",
  }));
};

type End = "from" | "to";
export interface WayfindingState {
  view: "browse" | "place" | "ends" | "route";
  query: string;
  from?: string;
  to?: string;
  /** The end being searched for. */
  editing?: End;
  level: Level;
  /** The part of the way a visitor with no blue dot is at. */
  step: number;
  stepsOpen: boolean;
  stepFree: boolean;
}
const untouched: WayfindingState = {
  view: "browse",
  query: "",
  level: 0,
  step: 0,
  stepsOpen: false,
  stepFree: false,
};

/**
 * From a place to the way there, on every screen. With a blue dot the way
 * starts where the visitor is: Go shows it at once, and the turn follows them.
 * With none, which is nearly always so in a browser, and on a phone that is
 * offline or has no Bluetooth signal, Go asks From and To first. A phone and a
 * tablet then go through the turns with Previous and Next; a desktop, which
 * nobody walks with, has them all in its panel (decision 351). Everything
 * drawn is a Kozmos part but the map, which is the product's. It fills what it
 * is put in.
 */
export function Wayfinding({
  blueDot = false,
  start,
}: {
  /** Whether the visitor's position is known. */
  blueDot?: boolean;
  /** What it shows first. */
  start?: Partial<WayfindingState>;
}) {
  const [state, setState] = useState<WayfindingState>({
    ...untouched,
    ...start,
  });
  const [layout, setLayout] = useState<AdaptiveMapLayoutSnapshot>();
  const [info, setInfo] = useState(false);
  const change = (next: Partial<WayfindingState>) =>
    setState((now) => ({ ...now, ...next }));
  const { view, query, editing, level, stepFree } = state;
  const to = placeOf(state.to);
  const from = placeOf(state.from);

  const desktop = layout?.screen === "desktop";
  const onItsSide =
    layout?.screen === "phone" &&
    layout.mapBounds.width > layout.mapBounds.height;
  const live = blueDot && !desktop;

  // What was pressed leaves with the view it was in, so the focus goes to what
  // the next one starts with. On a desktop that is the field being asked for;
  // a phone's keyboard would cover the places it offers.
  const first = useRef<HTMLDivElement>(null);
  const before = useRef(view);
  useEffect(() => {
    if (before.current === view) return;
    before.current = view;
    const asked = editing && desktop && first.current?.querySelector("input");
    (asked || first.current)?.focus({ preventScroll: true });
  }, [view, editing, desktop]);

  const open = (id: string) =>
    change({ view: "place", to: id, query: "", level: placeOf(id)!.level });
  const go = () =>
    live
      ? change({ view: "route", from: undefined, step: 0, level: 0 })
      : change({ view: "ends", editing: from ? undefined : "from", query: "" });
  const ask = (end: End) => change({ view: "ends", editing: end, query: "" });
  const leave = () =>
    change({ view: "place", stepsOpen: false, level: to?.level ?? 0 });

  const way =
    view === "route" && to && (from || live) ? wayTo(to, stepFree, from) : null;
  const step = way?.steps[Math.min(state.step, way.steps.length - 1)];
  const goTo = (index: number) => {
    if (way?.steps[index])
      change({ step: index, level: way.steps[index].level });
  };

  /* The panel, by what it holds. */
  const matches = query.trim()
    ? places
        .filter((place) =>
          `${place.name} ${place.kind}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
        )
        .sort(byWalk)
    : [];
  const browse = matches.length ? (
    <div className="px-4">
      <SearchMatchList
        query={query}
        items={matches.map((place, index) => ({
          poi: toPOI(place),
          result: {
            poiId: place.id,
            resultIndex: index + 1,
            selected: false,
            featured: false,
            floorId: String(place.level),
          },
        }))}
        onSelect={open}
      />
    </div>
  ) : (
    <BrowseCategoriesPanel
      label="Quick access"
      categories={categories.map(({ id, label }) => ({
        id,
        label,
        selected: false,
      }))}
      renderIcon={({ id }) => categories.find((each) => each.id === id)?.icon}
      tint={({ id }) => tint(id)}
      onSelect={(id) =>
        open(places.filter((p) => p.category === id).sort(byWalk)[0]!.id)
      }
    />
  );

  const ends = (
    <RouteSetupPanel
      className="px-4"
      title="Directions"
      description={
        editing === "from" && !desktop
          ? "Your position isn’t available here. Choose where you start."
          : undefined
      }
      ready={!!from && !!to && !editing}
      continueLabel="Show route"
      closeLabel="Close directions"
      onContinue={
        editing
          ? undefined
          : () => change({ view: "route", step: 0, level: from?.level ?? 0 })
      }
      onClose={leave}
    >
      <RoutingInputGroup
        presentation="hosted"
        points={(["from", "to"] as const).map((id) => {
          const place = id === "from" ? from : to;
          return {
            id,
            value: place?.name ?? "",
            description: place && where(place),
            placeholder:
              id === "from" ? "Where do you start?" : "Where do you go?",
          };
        })}
        editingPointId={editing}
        query={query}
        options={offered(query, editing === "from" ? state.to : state.from)}
        statusText={
          offered(query, editing === "from" ? state.to : state.from).length
            ? undefined
            : "No place has that name."
        }
        onEditPoint={(id) => ask(id as End)}
        onPointChange={(_, words) => change({ query: words })}
        onSelectPlace={(id, { value }) =>
          change({ [id]: value, editing: undefined, query: "" })
        }
        onCancelEdit={() => change({ editing: undefined, query: "" })}
        onSwap={
          from && to
            ? () => change({ from: state.to, to: state.from })
            : undefined
        }
      />
    </RouteSetupPanel>
  );

  const steps = way && to && (
    <Itinerary
      origin={from?.name ?? "Your location"}
      destination={to.name}
      steps={way.steps.map(({ line: _, level: __, ...each }) => ({
        ...each,
        current: !desktop && each.id === step?.id,
      }))}
      {...(desktop && {
        onEditOrigin: () => ask("from"),
        onEditDestination: () => ask("to"),
      })}
    />
  );
  const last = !!way && state.step >= way.steps.length - 1;
  const summary = way && to && (
    <RouteSummary
      presentation="hosted"
      destination={to.name}
      durationText={`${way.minutes} min`}
      distanceText={`${way.metres} m`}
      {...(desktop
        ? { onClose: leave, closeLabel: "Close directions" }
        : { onEndRoute: leave })}
      progress={
        <RouteProgressRail
          // Where the visitor is, or where they say they are; nobody walks at
          // a desktop, so its walker stands at the start.
          progress={desktop ? 0 : state.step / way.steps.length}
          positionMode={live ? "live" : "static"}
          type={(!desktop && step?.type) || "walking"}
          label={
            desktop ? "Route" : `Step ${state.step + 1} of ${way.steps.length}`
          }
          waypoints={way.steps
            .slice(1)
            .map(({ id, type, instruction }, index) => ({
              id,
              type,
              label: instruction,
              position: (index + 1) / way.steps.length,
            }))}
        />
      }
      actions={
        !desktop && !live ? (
          <>
            <Button
              variant="outline"
              emotion="neutral"
              aria-disabled={state.step === 0}
              onClick={() => goTo(state.step - 1)}
            >
              Previous
            </Button>
            <Button aria-disabled={last} onClick={() => goTo(state.step + 1)}>
              Next
            </Button>
          </>
        ) : undefined
      }
    />
  );

  const views: Record<WayfindingState["view"], () => React.ReactNode> = {
    browse: () => browse,
    place: () =>
      to && (
        <POIDetailPanel
          presentation="sheet"
          poi={toPOI(to)}
          details={
            // How far it is, once there is somewhere to measure from.
            live
              ? {
                  travelEstimate: {
                    durationSeconds: wayTo(to, stepFree).minutes * 60,
                    durationLabel: `${wayTo(to, stepFree).minutes} min`,
                    distanceLabel: `${wayTo(to, stepFree).metres} m`,
                  },
                }
              : undefined
          }
          actionLabels={{
            navigate: "Go",
            favourite: "Favourite",
            bookmark: "Save",
            share: "Share",
            order: "Order",
          }}
          onAction={go}
          onClose={() => change({ view: "browse", to: undefined, level: 0 })}
        />
      ),
    ends: () => ends,
    // A desktop has its steps under the summary, always; on a phone on its
    // side the sheet is pulled up to them (decision 336).
    route: () =>
      desktop || onItsSide ? (
        <div className="flex flex-col gap-2 px-4">
          <Separator />
          {steps}
        </div>
      ) : (
        <div className="px-4">{summary}</div>
      ),
  };
  const header =
    view === "browse" ? (
      <div ref={first} tabIndex={-1} className="px-4 outline-none">
        <SearchBar
          aria-label="Search places"
          placeholder="Search"
          value={query}
          onChange={(next) => change({ query: next })}
          onClear={() => change({ query: "" })}
        />
      </div>
    ) : view === "route" && (desktop || onItsSide) ? (
      <div ref={first} tabIndex={-1} className="px-4 outline-none">
        {summary}
      </div>
    ) : undefined;
  const pulls = view === "route" && onItsSide;

  return (
    <MapInfo
      triggerPlacement="shell"
      open={info}
      onOpenChange={setInfo}
      content={{
        title: "About this map",
        introduction: "Find a place, and see the way there.",
        credits: [{ id: "map", label: "Map data © Northfield Campus 2027" }],
      }}
      style={{ width: "100%", height: "100%" }}
    >
      <AdaptiveMapShell
        style={{ width: "100%", height: "100%" }}
        mapLabel="Map of Northfield Campus"
        onLayoutChange={setLayout}
        map={
          layout && (
            <CampusMap
              size={layout.mapBounds}
              insets={layout.collisionInsets}
              here={live ? { label: "You are here" } : undefined}
              level={level}
              pinned={to ? [to] : []}
              chosen={view === "route" ? undefined : to}
              way={way ?? undefined}
              from={from}
              leg={!desktop && !live ? step?.line : undefined}
              onPin={open}
              onMap={() => undefined}
            />
          )
        }
        topBar={
          way &&
          step &&
          !desktop && (
            <ManoeuvreCard
              type={step.type}
              instruction={step.instruction}
              detail={[step.distance, floorLabel(step.level)]
                .filter(Boolean)
                .join(" · ")}
              expanded={state.stepsOpen && !onItsSide}
              onToggle={() => change({ stepsOpen: !state.stepsOpen })}
            >
              {steps}
            </ManoeuvreCard>
          )
        }
        panelLabel={
          {
            browse: "Places",
            place: "Place details",
            ends: "Directions",
            route: "Route",
          }[view]
        }
        panelSurface={view === "route" ? "glass" : "solid"}
        panelHeader={header}
        panel={
          <div
            ref={header ? undefined : first}
            tabIndex={-1}
            className="outline-none"
          >
            {views[view]()}
          </div>
        }
        {...(pulls
          ? {
              panelDetents: ["collapsed", "large"] as const,
              panelDetent: state.stepsOpen ? "large" : "collapsed",
              onPanelDetentChange: (detent) =>
                change({ stepsOpen: detent === "large" }),
            }
          : { panelSizing: "content" as const })}
        controlsBottomStart={
          way ? (
            <MapControlsGroup
              label="Route options"
              stepFree={stepFree}
              onStepFreeChange={(next) =>
                change({ stepFree: next, step: 0, level: from?.level ?? 0 })
              }
            />
          ) : (
            <Stack gap={4} align="start">
              {live && (
                <MapControlsGroup
                  label="Your location"
                  locationState="following"
                  onMyLocation={() => undefined}
                />
              )}
              {layout && layout.screen !== "phone" && (
                <LanguageSwitcher
                  languages={[
                    { id: "en", label: "English" },
                    { id: "de", label: "Deutsch" },
                  ]}
                  selectedLocale="en"
                  onLocaleRequest={() => undefined}
                />
              )}
            </Stack>
          )
        }
        controlsBottomEnd={
          <Stack gap={4} align="end">
            <FloorSelector
              variant="collapsible"
              floors={floors}
              selectedFloor={String(level)}
              userFloor={live ? "0" : undefined}
              onFloorSelect={(id) => change({ level: Number(id) as Level })}
            />
            {layout && layout.screen !== "phone" && (
              <MapControlsGroup
                label="Zoom"
                onZoomIn={() => undefined}
                onZoomOut={() => undefined}
              />
            )}
          </Stack>
        }
        attribution={
          <MapAttribution
            credits={[
              { id: "map", label: "Map data © Northfield Campus 2027" },
            ]}
          />
        }
      />
    </MapInfo>
  );
}
