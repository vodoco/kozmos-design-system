import { useLayoutEffect, useRef, useState } from "react";
import {
  AdaptiveMapShell,
  BrowseCategoriesPanel,
  CategoryField,
  FloorSelector,
  LanguageSwitcher,
  MapAttribution,
  MapInfo,
  MapControlsGroup,
  POIDetailPanel,
  POIResultList,
  SearchBar,
  ThemeProvider,
} from "@kozmos-ds/react";
import type {
  AdaptiveMapLayoutSnapshot,
  MapControlsGroupProps,
  POIResultListItem,
} from "@kozmos-ds/react";
import {
  Utensils,
  ShoppingBag01,
  InfoCircle,
  Accessibility,
} from "@kozmos-ds/icons";

const categories = [
  { id: "dining", label: "Food & drink", icon: Utensils },
  { id: "shopping", label: "Shopping", icon: ShoppingBag01 },
  { id: "information", label: "Information", icon: InfoCircle },
  { id: "accessibility", label: "Accessibility", icon: Accessibility },
];
const places = [
  {
    id: "cafe",
    name: "Harbour Coffee Co.",
    categoryId: "dining",
    categoryLabel: "Food & drink",
  },
  {
    id: "shop",
    name: "Travel Essentials",
    categoryId: "shopping",
    categoryLabel: "Shopping",
  },
  {
    id: "desk",
    name: "Information desk",
    categoryId: "information",
    categoryLabel: "Information",
  },
  {
    id: "assistance",
    name: "Assistance point",
    categoryId: "accessibility",
    categoryLabel: "Accessibility",
  },
].map((place) => ({
  ...place,
  floorId: "G",
  floorLabel: "Ground floor",
  buildingLabel: "Terminal 2",
  media: [],
  actions: [] as const,
}));
const countPlaces = (count: number) =>
  count === 1 ? "1 place" : `${count} places`;

type LocationState = NonNullable<MapControlsGroupProps["locationState"]>;

// A press on the location control, as the SDK's does it (decision 40): the map
// follows the visitor, then turns with them, then stops.
const nextLocation: Partial<Record<LocationState, LocationState>> = {
  off: "following",
  following: "heading",
};

// The map's credits: under its logo beside the panel, and in the Information
// panel everywhere.
const mapCredits = [
  { id: "owner", label: "© Pointr 2026" },
  {
    id: "outdoor",
    label: "© MapTiler © OpenStreetMap contributors",
    href: "https://www.openstreetmap.org/copyright",
  },
];

/** Host-owned state, composed from public DS components. No live SDK or routing. */
export function MapBrowseFlow({
  width = 1200,
  height = 720,
  dir = "ltr",
  selected = false,
  infoOpen = false,
  mapImage,
  onLayoutChange,
}: {
  width?: number;
  height?: number;
  dir?: "ltr" | "rtl";
  selected?: boolean;
  infoOpen?: boolean;
  mapImage?: string;
  onLayoutChange?: (layout: AdaptiveMapLayoutSnapshot) => void;
}) {
  const [query, setQuery] = useState("");
  const [informationOpen, setInformationOpen] = useState(infoOpen);
  const [categoryId, setCategoryId] = useState<string>();
  const [poiId, setPoiId] = useState<string | undefined>(
    selected ? "cafe" : undefined,
  );
  const [floor, setFloor] = useState("G");
  const [locale, setLocale] = useState("en");
  const [location, setLocation] = useState<LocationState>("off");
  // The product's choice: with its panel beside it, on a tablet or wider, the
  // map offers its languages. On a phone it follows the device's: upright,
  // where the panel is a bottom sheet, and on its side, where the panel is
  // beside the map and the shell's `screen` still says phone.
  const [showsLanguage, setShowsLanguage] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const categoryRef = useRef<HTMLDivElement>(null);
  const previous = useRef({ poiId, categoryId });
  const poi = places.find((place) => place.id === poiId);
  const category = categories.find(({ id }) => id === categoryId);
  // A category takes the search's place, so it lists its own places only.
  const matches = places.filter((place) =>
    category
      ? place.categoryId === category.id
      : place.name
          .toLocaleLowerCase()
          .includes(query.trim().toLocaleLowerCase()),
  );
  const results: POIResultListItem[] = matches.map((place, index) => ({
    poi: place,
    result: {
      poiId: place.id,
      floorId: place.floorId,
      resultIndex: index + 1,
      selected: false,
      featured: false,
    },
  }));
  // What was pressed leaves with the view it was in, so focus goes to the new
  // view: a place's close button, a category's clear button, and back to the
  // tile the category was chosen from, not to the search field, which would
  // raise a phone's keyboard.
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = { poiId, categoryId };
    if (poiId === before.poiId && categoryId === before.categoryId) return;
    if (poiId)
      panelRef.current
        ?.querySelector<HTMLButtonElement>('[aria-label="Close details"]')
        ?.focus();
    else if (categoryId) categoryRef.current?.querySelector("button")?.focus();
    else if (before.categoryId) {
      const tiles =
        panelRef.current?.querySelectorAll<HTMLButtonElement>("li button");
      tiles?.[
        categories.findIndex(({ id }) => id === before.categoryId)
      ]?.focus();
    } else searchRef.current?.focus();
  }, [poiId, categoryId]);
  // The panel leaves 16 under what it holds: a list adds none of its own.
  const resultList = (
    <div className="px-4">
      <POIResultList
        label={category?.label}
        items={results}
        onSelect={setPoiId}
        resultCountLabel={`${countPlaces(results.length)} found`}
        emptyState="No places found"
      />
    </div>
  );
  return (
    <ThemeProvider dir={dir}>
      <MapInfo
        style={{ width, height, maxWidth: "100%" }}
        open={informationOpen}
        onOpenChange={setInformationOpen}
        content={{
          title: "About this map",
          introduction:
            "Explore Terminal 2 and find the places and services you need.",
          faqs: [
            {
              id: "search",
              question: "How do I find a place?",
              answer:
                "Search by name or choose a category. Select a result to view its details.",
            },
            {
              id: "floors",
              question: "How do I change floors?",
              answer: "Open the floor selector and choose a level.",
            },
            {
              id: "help",
              question: "Where can I get help?",
              answer: "Visit the information desk for assistance.",
            },
          ],
          credits: mapCredits,
          links: [
            {
              id: "support",
              label: "Contact support",
              href: "mailto:support@example.com",
            },
          ],
          versions: [
            { id: "demo", label: "Example content", value: "Not a live SDK" },
          ],
        }}
      >
        <AdaptiveMapShell
          style={{ width: "100%", height: "100%" }}
          data-testid="shell"
          onLayoutChange={(layout) => {
            setShowsLanguage(
              layout.presentation !== "bottom" && layout.screen !== "phone",
            );
            onLayoutChange?.(layout);
          }}
          map={
            mapImage ? (
              <img
                src={mapImage}
                alt=""
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <div
                className="h-full bg-muted"
                role="img"
                aria-label="Illustrative map; no live SDK"
              />
            )
          }
          panelLabel={poi ? "Place details" : "Browse places"}
          defaultPanelDetent="medium"
          panelHeader={
            category && !poi ? (
              <div className="px-4">
                <CategoryField
                  ref={categoryRef}
                  label={category.label}
                  count={results.length}
                  countLabel={countPlaces}
                  icon={<category.icon />}
                  onClear={() => setCategoryId(undefined)}
                />
              </div>
            ) : undefined
          }
          panel={
            <div ref={panelRef}>
              {poi ? (
                <POIDetailPanel
                  presentation="sheet"
                  poi={poi}
                  actionLabels={{
                    favourite: "Favourite",
                    bookmark: "Save",
                    navigate: "Go",
                    share: "Share",
                    order: "Order",
                  }}
                  onAction={() => undefined}
                  onClose={() => setPoiId(undefined)}
                />
              ) : category ? (
                resultList
              ) : (
                <>
                  <BrowseCategoriesPanel
                    categories={categories.map(({ id, label }) => ({
                      id,
                      label,
                      selected: false,
                    }))}
                    onSelect={(id) => {
                      setCategoryId(id);
                      setQuery("");
                    }}
                    renderIcon={({ id }) => {
                      const Icon = categories.find(
                        (item) => item.id === id,
                      )!.icon;
                      return <Icon className="h-8 w-8" />;
                    }}
                    search={
                      <SearchBar
                        ref={searchRef}
                        aria-label="Search this building"
                        placeholder="Search this building"
                        value={query}
                        onChange={setQuery}
                        onClear={() => setQuery("")}
                      />
                    }
                  />
                  {query.trim() && resultList}
                </>
              )}
            </div>
          }
          controlsBottomStart={
            // The location control's corner while the visitor browses
            // (decision 236), over the languages where the map offers them.
            <div className="flex flex-col items-start gap-4">
              <div data-testid="location">
                <MapControlsGroup
                  label="Your location"
                  onMyLocation={() =>
                    setLocation((state) => nextLocation[state] ?? "off")
                  }
                  locationState={location}
                  locationLabel="Focus"
                  locationStateLabel={location === "off" ? "Off" : "On"}
                  locationLabelPlacement="stacked"
                  locationRevealOnChange
                />
              </div>
              {showsLanguage && (
                <div data-testid="language">
                  <LanguageSwitcher
                    languages={[
                      { id: "en", label: "English" },
                      { id: "de", label: "Deutsch" },
                    ]}
                    selectedLocale={locale}
                    onLocaleRequest={setLocale}
                  />
                </div>
              )}
            </div>
          }
          controlsBottomEnd={
            <div
              data-testid="floor-zoom"
              className="flex flex-col items-end gap-4"
            >
              <FloorSelector
                variant="collapsible"
                floors={[
                  { id: "1", label: "First floor", shortLabel: "1F" },
                  { id: "G", label: "Ground floor", shortLabel: "GF" },
                  { id: "B", label: "Lower ground", shortLabel: "LG" },
                ]}
                selectedFloor={floor}
                onFloorSelect={setFloor}
              />
              <MapControlsGroup
                onZoomIn={() => undefined}
                onZoomOut={() => undefined}
              />
            </div>
          }
          attribution={
            // Beside the panel the map draws the credits under the logo; on a
            // phone, the logo alone. There they are in the Information panel
            // its button opens, which lists the same ones (decision 296).
            <MapAttribution data-testid="attribution" credits={mapCredits} />
          }
        />
      </MapInfo>
    </ThemeProvider>
  );
}
