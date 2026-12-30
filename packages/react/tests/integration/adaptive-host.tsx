import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AdaptiveMapShell,
  BrowseCategoriesPanel,
  Button,
  FeedbackCard,
  Input,
  Itinerary,
  ManoeuvreCard,
  POIDetailPanel,
  POIMediaGallery,
  POIResultList,
  RoutePreviewPanel,
  RouteSummary,
  SaveLocationCard,
  SearchBar,
  Stack,
} from "@kozmos-ds/react";
import type { LiveStatusPresentation } from "@kozmos-ds/product-contracts";
import type {
  AdaptiveMapShellProps,
  AdaptiveMapLayoutSnapshot,
  POIResultListItem,
  RoutePreviewPanelProps,
} from "@kozmos-ds/react";

/** The cards that float over the map with a surface of their own. */
type FloatingCard =
  | "manoeuvre"
  | "manoeuvre-open"
  | "route-summary"
  | "route-summary-status"
  | "feedback"
  | "save-location";

declare global {
  interface Window {
    adaptiveOptions?: Partial<AdaptiveMapShellProps>;
    setAdaptiveOptions: (options: Partial<AdaptiveMapShellProps>) => void;
    adaptiveSnapshot?: AdaptiveMapLayoutSnapshot;
    /** Before the page is written again, which leaves `window` as it was. */
    unmountAdaptiveHost: () => void;
    adaptiveNotifications: number;
    mapMounts: number;
    panelMounts: number;
    /** Give the sheet a panel header: a search field and two buttons. */
    showPanelHeader: () => void;
    /**
     * Swap the panel for a list of results, with this one selected. With
     * `liveStatus`, the first four carry a place's live status (decision
     * 241): Available, Busy, Status unknown, and Busy out of date.
     */
    showResults: (
      selectedPoiId?: string,
      options?: { liveStatus?: boolean },
    ) => void;
    /**
     * Swap the panel for a place's details, hosted as a product hosts them:
     * the card alone, with its close button, in this presentation. With
     * `body`, its body too: a photo, a service and a group of attributes,
     * each under its heading. With `toggles`, the header's toggles before its
     * close button: favourite and save unless told otherwise.
     */
    showDetails: (
      presentation: "sheet" | "panel",
      options?: { body?: boolean; toggles?: ("favourite" | "bookmark")[] },
    ) => void;
    /**
     * Swap the panel for the category browser, hosted as a product hosts it:
     * the whole of the panel's content, with its own search row — a field
     * and a button — or, with `search: false`, the tiles alone.
     */
    showBrowse: (options?: { search?: boolean }) => void;
    /**
     * Swap the panel for a route preview, hosted as a product hosts it: the
     * whole of the panel's content, its destination row first.
     */
    showRoute: () => void;
    /**
     * Draw the category browser, the route preview or the details card's
     * sheet presentation with its body standing alone, in a box of its own
     * after the fixture, outside any shell.
     */
    showStandalone: (part: "browse" | "route" | "details") => void;
    /**
     * Swap the map for the glass stories' two saturated rooms, the theme's
     * blue and the warning amber, as the map's two halves, so every line of
     * text in the panel sits over one of them (decision 48): the blue first,
     * or with `amberFirst` the amber.
     */
    showSaturatedMap: (amberFirst?: boolean) => void;
    /**
     * Swap the panel for a place's photos, the gallery hosted on its own as
     * the panel's whole content.
     */
    showGallery: () => void;
    /**
     * Draw a card that floats over the map, on `surface`, over the saturated
     * rooms, in a box of its own after the fixture: the manoeuvre closed or
     * open on its itinerary, the route summary, the route summary's
     * navigation layout once for each live status (decision 241), the
     * feedback card or the save-location card.
     */
    showFloatingCard: (
      card: FloatingCard,
      surface: "glass" | "solid",
      amberFirst?: boolean,
    ) => void;
  }
}

// An instrumented renderer slot, NOT a substitute map or a camera integration.
function MapSlot() {
  useEffect(() => {
    window.mapMounts = (window.mapMounts ?? 0) + 1;
  }, []);
  return <div>Map renderer slot</div>;
}

function Panel() {
  const [value, setValue] = useState("");
  const [favourite, setFavourite] = useState(false);
  useEffect(() => {
    window.panelMounts = (window.panelMounts ?? 0) + 1;
  }, []);
  return (
    <Stack gap={2}>
      <Input
        aria-label="Search places"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <POIDetailPanel
        poi={{
          id: "museum",
          name: "Museum",
          floorId: "1",
          floorLabel: "Level one",
          media: [],
          services: [],
          actions: ["favourite"],
          description: "A longer description of this place. ".repeat(80),
        }}
        actionLabels={{
          navigate: "Go",
          favourite: "Favourite",
          bookmark: "Save",
          share: "Share",
          order: "Order",
        }}
        actionStates={{ favourite: { pressed: favourite } }}
        onAction={() => setFavourite((value) => !value)}
      />
    </Stack>
  );
}

// Taller than the collapsed detent's fifth of the shell, so a sheet that
// ignored it would cut it off.
function PanelHeader() {
  return (
    <Stack gap={2}>
      <Input aria-label="Search this sheet" />
      <Button>Filters</Button>
      <Button>Sort</Button>
    </Stack>
  );
}

// Twelve results: far taller than the sheet at any detent but its largest.
const results: POIResultListItem[] = Array.from({ length: 12 }, (_, index) => ({
  poi: {
    id: `result-${index}`,
    name: `Result ${index + 1}`,
    floorId: "1",
    floorLabel: "Level one",
    media: [],
    actions: ["navigate"],
  },
  result: {
    poiId: `result-${index}`,
    resultIndex: index,
    selected: false,
    featured: false,
    floorId: "1",
    actions: [{ action: "navigate", label: "Go" }],
  },
}));

// A place's live status in each of its four looks (decision 241): its three
// states, and Busy out of date. The words are what a test finds them by.
const liveStatuses: LiveStatusPresentation[] = [
  { state: "available", label: "Available" },
  { state: "busy", label: "Busy" },
  { state: "unknown", label: "Status unknown" },
  { state: "busy", label: "Busy", staleLabel: "As of 09:36" },
];

// The twelve, the first four with a live status each.
const resultsWithStatus: POIResultListItem[] = results.map((item, index) =>
  index < liveStatuses.length
    ? { ...item, result: { ...item.result, liveStatus: liveStatuses[index] } }
    : item,
);

// Eight tiles: two rows of four, as a venue's quick access has them.
const categories = [
  "Gates",
  "Check-in",
  "Security",
  "Dining",
  "Shopping",
  "Toilets",
  "Parking",
  "Help",
].map((label) => ({
  id: label.toLowerCase(),
  label,
  selected: false,
}));

// Two ways there, the quicker one chosen, as a route preview opens.
const routeOptions: RoutePreviewPanelProps["options"] = [
  {
    id: "quickest",
    label: "Quickest",
    durationSeconds: 240,
    durationLabel: "4 min",
    distanceMetres: 150,
    distanceLabel: "150 m",
    preference: "quickest",
    selected: true,
    available: true,
  },
  {
    id: "step-free",
    label: "Step-free",
    durationSeconds: 360,
    durationLabel: "6 min",
    distanceMetres: 173,
    distanceLabel: "173 m",
    preference: "step-free",
    selected: false,
    available: true,
  },
];

// The category browser as a product hosts it, with its own search row — a
// field and a button — or, with `search` false, the tiles alone.
function browser(search: boolean) {
  return (
    <BrowseCategoriesPanel
      categories={categories}
      onSelect={() => undefined}
      renderIcon={() => (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="8" fill="currentColor" />
        </svg>
      )}
      search={
        search ? (
          <SearchBar aria-label="Search places" placeholder="Search" />
        ) : undefined
      }
      actions={search ? <Button variant="outline">Saved</Button> : undefined}
    />
  );
}

function routePreview(onBack: () => void) {
  return (
    <RoutePreviewPanel
      backLabel="Back"
      continueLabel="Start"
      destinationName="Harbour Coffee Co."
      onBack={onBack}
      onContinue={() => undefined}
      onOptionSelect={() => undefined}
      options={routeOptions}
      optionsCountLabel="2 route options"
      status="ready"
    />
  );
}

// A place's details as a product hosts them: the card alone, with its close
// button, in this presentation; with `body`, its body too, each part of it
// under its heading; its header's toggles, favourite and save, or those in
// `toggles`. The photo's address resolves nowhere, so the gallery draws its
// position over an unavailable photo.
function placeDetails(
  presentation: "sheet" | "panel",
  body: boolean,
  onClose: () => void,
  toggles: ("favourite" | "bookmark")[] = ["favourite", "bookmark"],
) {
  return (
    <POIDetailPanel
      poi={{
        id: "harbour-coffee",
        name: "Harbour Coffee Co.",
        floorId: "2",
        floorLabel: "Level 2",
        media: body
          ? [{ id: "front", src: "/harbour-coffee.jpg", alt: "The front" }]
          : [],
        services: body ? [{ id: "wifi", label: "Wi-Fi" }] : [],
        actions: toggles,
      }}
      details={
        body
          ? {
              summary: [
                {
                  id: "crowd",
                  kind: "crowd",
                  label: "Crowd",
                  value: "Quiet",
                  detail: "now",
                },
              ],
              groups: [
                {
                  id: "dietary",
                  heading: "Dietary options",
                  items: [{ id: "vegan", label: "Vegan" }],
                },
              ],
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
      onAction={() => undefined}
      presentation={presentation}
      onClose={onClose}
    />
  );
}

// A place's photos, the gallery alone. The photo's address resolves nowhere,
// so the gallery draws its position over an unavailable photo.
function gallery() {
  return (
    <POIMediaGallery
      label="Harbour Coffee Co. photos"
      media={[{ id: "front", src: "/harbour-coffee.jpg", alt: "The front" }]}
      positionLabel={(current, total) => `Photo ${current} of ${total}`}
    />
  );
}

// A card that floats over the map, on `surface`: each draws text that is
// muted elsewhere. The manoeuvre is closed on its detail, or open on its
// itinerary.
function floatingCard(card: FloatingCard, surface: "glass" | "solid") {
  switch (card) {
    case "manoeuvre":
    case "manoeuvre-open":
      return (
        <ManoeuvreCard
          // This fixture verifies neutral solid/glass contrast; theme guidance
          // is covered by the navigation appearance suite.
          appearance="background"
          type="straight"
          instruction="Take the lift down to Level 1"
          detail="58 m · Level 2"
          expanded={card === "manoeuvre-open"}
          onToggle={() => undefined}
          surface={surface}
        >
          <Itinerary
            origin="Harbour Coffee Co."
            steps={[
              {
                id: "lift",
                type: "straight",
                instruction: "Take the lift down",
                current: true,
              },
            ]}
            destination="Gate 12"
          />
        </ManoeuvreCard>
      );
    case "route-summary":
      return (
        <RouteSummary
          etaText="4 min"
          distanceText="201 m"
          onEndRoute={() => undefined}
          surface={surface}
        />
      );
    case "route-summary-status":
      // The navigation layout, the destination's status on the line under
      // its name, once for each look, each summary on its own surface.
      return (
        <Stack gap={4}>
          {liveStatuses.map((status) => (
            <RouteSummary
              key={`${status.label} ${status.staleLabel ?? ""}`}
              destination="Meeting Room 3B"
              destinationStatus={status}
              durationText="2 min"
              distanceText="120 m"
              onEndRoute={() => undefined}
              surface={surface}
            />
          ))}
        </Stack>
      );
    case "feedback":
      return (
        <FeedbackCard
          title="How was your route?"
          description="Tell us how it went."
          surface={surface}
        />
      );
    case "save-location":
      return (
        <SaveLocationCard
          title="Gate 12"
          description="Terminal 2, Level 1"
          surface={surface}
        />
      );
  }
}

// The glass stories' saturated rooms, as the map's two halves: the blue
// first, or the amber.
function SaturatedMap({ amberFirst }: { amberFirst: boolean }) {
  const rooms = amberFirst
    ? ["bg-warning", "bg-primary"]
    : ["bg-primary", "bg-warning"];
  return (
    <div style={{ display: "flex", width: "100%", height: "100%" }}>
      {rooms.map((room) => (
        <div key={room} className={room} style={{ flex: 1 }} />
      ))}
    </div>
  );
}

// A part standing alone, in a box of its own after the fixture, outside any
// shell: what it paints when nothing hosts it.
window.showStandalone = (part) => {
  const box = document.createElement("div");
  box.dataset.standalone = part;
  box.style.width = "390px";
  document.body.append(box);
  createRoot(box).render(
    part === "browse"
      ? browser(true)
      : part === "details"
        ? placeDetails("sheet", true, () => undefined)
        : routePreview(() => undefined),
  );
};

// A floating card over the saturated rooms, in a box of its own after the
// fixture: the rooms fill the box, and the card sits 16px in from its edges.
window.showFloatingCard = (card, surface, amberFirst = false) => {
  const box = document.createElement("div");
  box.dataset.floatingCard = card;
  box.style.cssText = "position:relative;width:390px";
  document.body.append(box);
  createRoot(box).render(
    <>
      <div style={{ position: "absolute", inset: 0 }}>
        <SaturatedMap amberFirst={amberFirst} />
      </div>
      <div style={{ position: "relative", padding: 16 }}>
        {floatingCard(card, surface)}
      </div>
    </>,
  );
};

function Host() {
  const [options, setOptions] = useState(window.adaptiveOptions ?? {});
  const [header, setHeader] = useState(false);
  const [shownResults, setShownResults] = useState<{
    selectedPoiId?: string;
    liveStatus?: boolean;
  } | null>(null);
  const [details, setDetails] = useState<{
    presentation: "sheet" | "panel";
    body: boolean;
    toggles?: ("favourite" | "bookmark")[];
  } | null>(null);
  const [browse, setBrowse] = useState<{ search: boolean } | null>(null);
  const [route, setRoute] = useState(false);
  const [photos, setPhotos] = useState(false);
  const [saturated, setSaturated] = useState<{ amberFirst: boolean } | null>(
    null,
  );
  window.setAdaptiveOptions = setOptions;
  window.showGallery = () => setPhotos(true);
  window.showSaturatedMap = (amberFirst = false) =>
    setSaturated({ amberFirst });
  window.showPanelHeader = () => setHeader(true);
  window.showResults = (selectedPoiId, resultsOptions) =>
    setShownResults({
      selectedPoiId,
      liveStatus: resultsOptions?.liveStatus,
    });
  window.showDetails = (presentation, detailsOptions) =>
    setDetails({
      presentation,
      body: detailsOptions?.body ?? false,
      toggles: detailsOptions?.toggles,
    });
  window.showBrowse = (browseOptions) =>
    setBrowse({ search: browseOptions?.search ?? true });
  window.showRoute = () => setRoute(true);
  return (
    <AdaptiveMapShell
      style={{ height: "100%" }}
      map={
        saturated ? (
          <SaturatedMap amberFirst={saturated.amberFirst} />
        ) : (
          <MapSlot />
        )
      }
      panel={
        route ? (
          routePreview(() => setRoute(false))
        ) : photos ? (
          gallery()
        ) : browse ? (
          browser(browse.search)
        ) : details ? (
          placeDetails(
            details.presentation,
            details.body,
            () => setDetails(null),
            details.toggles,
          )
        ) : shownResults ? (
          <POIResultList
            items={shownResults.liveStatus ? resultsWithStatus : results}
            onSelect={(poiId) =>
              setShownResults({ ...shownResults, selectedPoiId: poiId })
            }
            resultCountLabel="12 results"
            selectedPoiId={shownResults.selectedPoiId}
          />
        ) : (
          <Panel />
        )
      }
      panelHeader={header ? <PanelHeader /> : undefined}
      panelPlacement="end"
      topBar={<Button style={{ width: "100%" }}>Search this floor</Button>}
      controls={<Button>Focus map</Button>}
      {...options}
      onLayoutChange={(layout) => {
        window.adaptiveSnapshot = layout;
        window.adaptiveNotifications = (window.adaptiveNotifications ?? 0) + 1;
        options.onLayoutChange?.(layout);
      }}
    />
  );
}
const root = createRoot(document.getElementById("fixture")!);
root.render(<Host />);
window.unmountAdaptiveHost = () => {
  root.unmount();
  window.adaptiveSnapshot = undefined;
};
