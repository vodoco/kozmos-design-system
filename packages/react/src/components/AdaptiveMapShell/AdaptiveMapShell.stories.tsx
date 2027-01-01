import {
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { Meta, StoryObj } from "@storybook/react";
import {
  Accessibility,
  Heart,
  InfoCircle as Info,
  LogOut01,
  NavigationPointer01,
  ShoppingBag01 as ShoppingBag,
  Utensils,
} from "@kozmos-ds/icons";
import {
  AdaptiveMapShell,
  panelPeekAnchorProps,
  type AdaptiveMapLayoutSnapshot,
} from "./AdaptiveMapShell";
import { BrowseCategoriesPanel } from "../BrowseCategoriesPanel";
import { MapControlButton } from "../MapControlButton";
import { Input } from "../Input";
import { POIDetailPanel } from "../POIDetailPanel";
import {
  POIResultList,
  type POIResultListEntry,
  type POIResultListItem,
} from "../POIResultList";
import { RoutePreviewPanel } from "../RoutePreviewPanel";
import { Button } from "../Button";
import { FloorSelector } from "../FloorSelector";
import { MapControlsGroup } from "../MapControlsGroup";
import { SearchBar } from "../SearchBar";
import { MapAttribution } from "../MapAttribution";
import { MapInfo } from "../MapInfoPanel";
import { MapStatusPill } from "../MapStatusPill";
import { LanguageSwitcher } from "../LanguageSwitcher";

const meta = {
  id: "product-sdk-adaptivemapshell",
  title: "SDK/Map controls/AdaptiveMapShell",
  component: AdaptiveMapShell,
  parameters: { layout: "fullscreen" },
  args: {
    className: "h-[42rem]",
    controls: (
      <MapControlButton
        icon={<Info />}
        label="Map information"
        onClick={() => undefined}
      />
    ),
    map: (
      <div className="flex h-full items-center justify-center bg-muted text-sm text-muted-foreground">
        Map SDK renderer slot
      </div>
    ),
    panel: (
      <div className="p-6">
        <h2 className="text-xl font-semibold">Selected place</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Panel content remains independently scrollable.
        </p>
      </div>
    ),
  },
} satisfies Meta<typeof AdaptiveMapShell>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A side panel where it opens unless told otherwise: the start, the left here
 * and the right in a right-to-left page (decision 297).
 */
export const PanelAtStart: Story = {};

/** The other side, asked for with `panelPlacement="end"`. */
export const PanelAtEnd: Story = { args: { panelPlacement: "end" } };

export const NarrowHost: Story = {
  args: {
    className: undefined,
    style: { width: 360, height: 600, maxWidth: "100%" },
  },
};

export const LandscapeHost: Story = {
  args: {
    className: undefined,
    style: { width: 844, height: 390, maxWidth: "100%" },
  },
};

export const SeparatedRegions: Story = {
  args: {
    className: undefined,
    style: { width: 800, height: 700, maxWidth: "100%" },
    usableRegions: [
      { x: 0, y: 0, width: 390, height: 700 },
      { x: 410, y: 0, width: 390, height: 700 },
    ],
  },
};

export const Error: Story = {
  args: {
    mapStatus: "error",
    mapStatusContent: "The map could not load. Check your connection.",
    panel: undefined,
  },
};

/**
 * The bottom sheet with its three detents — a fifth, 54 % and 94 % of the
 * shell — dragged anywhere on it and snapping to the nearest; its list
 * scrolls only at the largest. The browser check `pnpm test:map-sheet`
 * drives this story.
 */
export const Sheet: Story = {
  args: {
    className: "h-[42rem] max-w-[402px]",
    panelPresentation: "bottom",
    panelLabel: "Places",
    panel: (
      <div className="flex flex-col">
        <div
          className="flex h-11 items-center px-4 text-sm text-muted-foreground"
          data-testid="sheet-header"
        >
          Search
        </div>
        <ul className="m-0 list-none p-0">
          {Array.from({ length: 30 }, (_, index) => (
            <li
              key={index}
              className="h-20 border-t border-border px-4 py-3 text-sm"
              data-testid="sheet-row"
            >
              Place {index + 1}
            </li>
          ))}
        </ul>
      </div>
    ),
  },
};

/**
 * A place card whose Go row is the sheet's peek anchor: collapsed rests on
 * that row's bottom plus a margin, within a quarter and three quarters of the
 * shell, as the prototype's place card peeks at its header and Go.
 */
export const SheetPeekAnchor: Story = {
  args: {
    className: "h-[42rem] max-w-[402px]",
    panelPresentation: "bottom",
    panelLabel: "Place",
    defaultPanelDetent: "collapsed",
    panel: (
      <div className="flex flex-col">
        <h2
          className="m-0 px-4 pt-2 text-xl font-semibold"
          data-testid="card-title"
        >
          Starbucks
        </h2>
        <p className="m-0 px-4 text-sm text-muted-foreground">
          Current floor / Building A
        </p>
        <div
          className="px-4 py-3"
          data-testid="card-go"
          {...panelPeekAnchorProps}
        >
          <Button type="button" size="lg">
            <NavigationPointer01 aria-hidden="true" className="h-5 w-5" />
            Go · 2 min
          </Button>
        </div>
        <p className="px-4 text-sm" data-testid="card-body">
          {Array.from(
            { length: 40 },
            () => "Wood-fired Neapolitan pizza and more. ",
          ).join("")}
        </p>
      </div>
    ),
  },
};

/**
 * A search field in the panel header: under the grip, above the results, and
 * not scrolled with them (row 73). A collapsed sheet always shows the whole
 * header, and a drag that starts on it always moves the sheet.
 */
export const SheetPanelHeader: Story = {
  args: {
    className: "h-[42rem] max-w-[402px]",
    panelPresentation: "bottom",
    panelLabel: "Places",
    panelHeader: (
      <div className="px-4">
        <Input aria-label="Search places" placeholder="Search" />
      </div>
    ),
    panel: (
      <ul className="m-0 list-none p-0">
        {Array.from({ length: 30 }, (_, index) => (
          <li
            key={index}
            className="h-20 border-t border-border px-4 py-3 text-sm"
          >
            Place {index + 1}
          </li>
        ))}
      </ul>
    ),
  },
};

/**
 * A place's details hosted in the sheet, as a product shows a tapped pin:
 * the card paints no surface of its own (`presentation="sheet"`), so it sits
 * on the sheet's, and its header tops its padding up to what the grip's row
 * already leaves. The close button sits as far from the sheet's side as from
 * its top, plus the 4px that keeps the grip's target clear (GAP-083).
 */
export const SheetWithPlaceDetails: Story = {
  args: {
    className: "h-[42rem] max-w-[402px]",
    panelPresentation: "bottom",
    panelLabel: "Place details",
    panel: (
      <POIDetailPanel
        presentation="sheet"
        poi={{
          id: "harbour-coffee",
          name: "Harbour Coffee Co.",
          floorId: "2",
          floorLabel: "Level 2",
          buildingLabel: "Terminal 2",
          description: "Speciality coffee, pastries and breakfast to go.",
          media: [],
          services: [],
          actions: ["favourite", "bookmark", "navigate", "share"],
        }}
        actionLabels={{
          favourite: "Favourite",
          bookmark: "Save",
          navigate: "Go",
          share: "Share",
          order: "Order",
        }}
        onAction={() => undefined}
        onClose={() => undefined}
      />
    ),
  },
};

/** One fitted detent: no grip, but the shell still owns the top inset. */
export const GriplessFittedPanel: Story = {
  args: {
    ...SheetWithPlaceDetails.args,
    panelDetents: ["content"],
    panelDetent: "content",
  },
};

const browseIcons = {
  accessible: <Accessibility className="h-8 w-8" />,
  dining: <Utensils className="h-8 w-8" />,
  favourites: <Heart className="h-8 w-8" />,
  information: <Info className="h-8 w-8" />,
  shopping: <ShoppingBag className="h-8 w-8" />,
};

/**
 * The category browser hosted in the sheet, as a product shows it at rest:
 * its search row is the top of the sheet, so the row tops its padding up to
 * what the grip's row already leaves rather than adding to it, and keeps the
 * 4px that keeps the grip's target clear (decision 14). The search field sits
 * as far from the sheet's side as from its top, plus those 4.
 */
export const SheetWithBrowseCategories: Story = {
  args: {
    className: "h-[42rem] max-w-[402px]",
    panelPresentation: "bottom",
    panelLabel: "Places",
    panel: (
      <BrowseCategoriesPanel
        categories={[
          { id: "favourites", label: "Favourites", selected: false },
          { id: "shopping", label: "Shopping", selected: false },
          { id: "dining", label: "Dining", selected: false },
          { id: "accessible", label: "Accessible places", selected: false },
          {
            id: "information",
            label: "Information and help",
            selected: false,
          },
        ]}
        onSelect={() => undefined}
        renderIcon={(category) =>
          browseIcons[category.id as keyof typeof browseIcons]
        }
        search={<SearchBar aria-label="Search places" placeholder="Search" />}
      />
    ),
  },
};

const routePreview = (alert?: string) => (
  <RoutePreviewPanel
    alert={alert}
    backLabel="Back"
    continueLabel="Start"
    destinationName="Harbour Coffee Co."
    onBack={() => undefined}
    onContinue={() => undefined}
    onOptionSelect={() => undefined}
    options={[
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
    ]}
    optionsCountLabel="2 route options"
    status="ready"
  />
);

/**
 * A route preview hosted in the sheet, which is not in the SDK yet: its
 * destination row is the top of the sheet, so the row tops its padding up to
 * what the grip's row already leaves rather than adding to it, and keeps the
 * 4px that keeps the grip's target clear (decision 14). "To" sits as far
 * from the sheet's side as from its top, plus those 4.
 */
export const SheetWithRoutePreview: Story = {
  args: {
    className: "h-[42rem] max-w-[402px]",
    panelPresentation: "bottom",
    panelLabel: "Directions",
    panel: routePreview(),
  },
};

/**
 * The same preview on a small phone on its side, 667 by 375, where all of it
 * is taller than the panel: Back and Start stay at the panel's edge, in view
 * with no drag, and the options scroll under them. Not in the SDK yet.
 */
export const RoutePreviewOnASmallPhoneOnItsSide: Story = {
  args: {
    ...SheetWithRoutePreview.args,
    className: undefined,
    style: { width: 667, height: 375, maxWidth: "100%" },
    panelPresentation: "auto",
    panelSizing: "content",
    panel: routePreview("Busy area near the food court."),
  },
};

/**
 * A stand-in map with shapes under the sheet, so a glass sheet reads as
 * glass: rooms in three colours on the page's grey, each partly under the
 * sheet at rest. Placed inline: the package's stylesheet has only the
 * classes its components use, and no arbitrary lengths.
 */
const room = (colour: string, place: CSSProperties) => (
  <div
    className={`absolute rounded-control ${colour}`}
    style={place}
    aria-hidden="true"
  />
);
const mapUnderGlass = (
  <div className="relative h-full w-full bg-muted">
    {room("bg-primary", {
      left: "8%",
      top: "30%",
      width: "38%",
      height: "40%",
    })}
    {room("bg-warning", {
      right: "10%",
      top: "44%",
      width: "34%",
      height: "34%",
    })}
    {room("bg-secondary", {
      left: "28%",
      bottom: "6%",
      width: "34%",
      height: "22%",
    })}
  </div>
);

/**
 * The category browser on a glass sheet. The sheet's glass is the one
 * surface: the browser paints no fill of its own, so the map shows through
 * under its search row and its tiles (decision 43). It was an opaque block
 * from under the grip's row down. On a solid sheet it looks as it did.
 */
export const GlassSheetWithBrowseCategories: Story = {
  args: {
    ...SheetWithBrowseCategories.args,
    map: mapUnderGlass,
    panelSurface: "glass",
  },
};

/**
 * The route preview on a glass sheet, with no fill of its own (decision 43).
 * Not in the SDK yet.
 */
export const GlassSheetWithRoutePreview: Story = {
  args: {
    ...SheetWithRoutePreview.args,
    map: mapUnderGlass,
    panelSurface: "glass",
  },
};

/**
 * A place's details on a glass sheet. The card's sheet presentation has
 * painted no surface of its own since GAP-083; its inset blocks keep theirs.
 */
export const GlassSheetWithPlaceDetails: Story = {
  args: {
    ...SheetWithPlaceDetails.args,
    map: mapUnderGlass,
    panelSurface: "glass",
  },
};

const glassResults: POIResultListItem[] = [
  "Harbour Coffee Co.",
  "Baskin-Robbins",
  "Burger King",
].map((name, index) => ({
  poi: {
    id: `result-${index}`,
    name,
    categoryLabel: "Dining",
    floorId: "2",
    floorLabel: "Level 2",
    media: [],
    actions: ["navigate"],
  },
  result: {
    poiId: `result-${index}`,
    resultIndex: index + 1,
    selected: false,
    featured: false,
    floorId: "2",
  },
}));

/**
 * Results on a glass sheet. The list paints no fill of its own; each result
 * is a card with its own border and fill, which it keeps on glass.
 */
export const GlassSheetWithResults: Story = {
  args: {
    className: "h-[42rem] max-w-[402px]",
    panelPresentation: "bottom",
    panelLabel: "Results",
    panelSurface: "glass",
    map: mapUnderGlass,
    panel: (
      <div className="px-4">
        <POIResultList
          items={glassResults}
          onSelect={() => undefined}
          resultCountLabel="3 results"
        />
      </div>
    ),
  },
};

/** Rooms of one name, as a search for "phone" finds them: one entry a name. */
const rooms = (
  name: string,
  count: number,
  open?: boolean,
): POIResultListEntry => ({
  id: name,
  label: `${name}, ${count} results`,
  defaultExpanded: open,
  items: Array.from({ length: count }, (_, index) => ({
    poi: {
      id: `${name}-${index + 1}`,
      name,
      categoryLabel: "Phone booth",
      floorId: "2",
      floorLabel: "Level 2",
      media: [],
      actions: ["navigate" as const],
    },
    result: {
      poiId: `${name}-${index + 1}`,
      resultIndex: index + 1,
      selected: false,
      featured: false,
      floorId: "2",
    },
  })),
});

/**
 * A long group open in the sheet (decision 293). Its members scroll between
 * its top and Hide, which every detent keeps in view. At the tallest detent a
 * drag down scrolls the group back, then the list, and only then pulls the
 * sheet; below it the sheet takes every drag. `pnpm test:map-sheet` drives it.
 */
export const SheetWithOpenGroup: Story = {
  args: {
    className: "h-[42rem] max-w-[402px]",
    panelPresentation: "bottom",
    panelLabel: "Results",
    panel: (
      <div className="px-4">
        <POIResultList
          items={[
            rooms("Phone Pod", 40, true),
            rooms("Phone Room", 12),
            rooms("Phone Room - Casual", 12),
          ]}
          onSelect={() => undefined}
          resultCountLabel="64 results"
        />
      </div>
    ),
  },
};

/** Opposite corners are measured as one region, without a second MapOverlay. */
export const RegisteredBottomCorners: Story = {
  args: {
    className: undefined,
    style: { width: 360, height: 600, maxWidth: "100%" },
    panel: undefined,
    controls: undefined,
    controlsBottomStart: <Button variant="outline">Start-side action</Button>,
    controlsBottomEnd: (
      <div className="flex flex-col items-end gap-4">
        <FloorSelector
          floors={["2", "1", "G"]}
          selectedFloor="1"
          variant="collapsible"
          onFloorSelect={() => undefined}
        />
        <MapControlsGroup
          onZoomIn={() => undefined}
          onZoomOut={() => undefined}
        />
      </div>
    ),
  },
};

/**
 * Whether the map may hold what a phone's never does: a language switcher and
 * Exit building (decisions 236 and 298). The shell's `screen` says a phone is
 * one however it is held, and a tablet's sheet leaves both sides of its map.
 */
const beyondAPhone = (layout: AdaptiveMapLayoutSnapshot) =>
  layout.screen !== "phone";

/**
 * The language switcher in the bottom start corner of a wide map, and nothing
 * there on a phone, which follows its own language: the shell reports which
 * layout it draws and on what screen, and showing the switcher is the
 * product's choice.
 */
function MapWithLanguage(args: ComponentProps<typeof AdaptiveMapShell>) {
  const [wide, setWide] = useState(false);
  return (
    <AdaptiveMapShell
      {...args}
      onLayoutChange={(layout) => setWide(beyondAPhone(layout))}
      controlsBottomStart={
        wide && (
          <LanguageSwitcher
            languages={[
              { id: "en", label: "English" },
              { id: "de", label: "Deutsch" },
            ]}
            selectedLocale="en"
            onLocaleRequest={() => undefined}
          />
        )
      }
    />
  );
}

/**
 * The shell reserves credits separately from its controls and panel. On a
 * phone the attribution is the Pointr logo alone (decision 246), and no
 * language switcher shows: `AttributionBesidePanel` is the same map, wide.
 */
export const RegisteredAttribution: Story = {
  render: (args) => <MapWithLanguage {...args} />,
  args: {
    ...RegisteredBottomCorners.args,
    style: { width: 390, height: 720, maxWidth: "100%" },
    controlsBottomStart: undefined,
    attribution: (
      <MapAttribution
        credits={[
          { id: "owner", label: "© Example indoor data" },
          {
            id: "outdoor",
            label: "Outdoor map contributors",
            href: "https://example.com/credits",
          },
        ]}
      />
    ),
  },
};

export const AttributionWithSheet: Story = {
  render: RegisteredAttribution.render,
  args: {
    ...RegisteredAttribution.args,
    panel: (
      <div className="p-4">
        <Button>Place details</Button>
      </div>
    ),
    defaultPanelDetent: "collapsed",
  },
};

/** As wide as a desktop: a narrower map, a tablet's, has the sheet instead. */
export const AttributionBesidePanel: Story = {
  render: RegisteredAttribution.render,
  args: {
    ...AttributionWithSheet.args,
    defaultPanelDetent: undefined,
    style: { width: 1100, height: 600, maxWidth: "100%" },
  },
};

const exampleCredits = (
  <MapAttribution credits={[{ id: "owner", label: "© Example indoor data" }]} />
);

const exitMainMall = (
  <MapControlButton
    icon={<LogOut01 />}
    label="Exit Main Mall"
    presentation="labelled"
    onClick={() => undefined}
  />
);
const mapInformation = (
  <MapControlButton
    icon={<Info />}
    label="Map information"
    onClick={() => undefined}
  />
);
const searchPlaces = (
  <SearchBar
    aria-label="Search places"
    placeholder="Search"
    value=""
    onChange={() => undefined}
  />
);

/**
 * A route on a phone: the map's status between the bottom corners, level with
 * them and over the logo (GAP-123, decision 296), step-free at the bottom
 * start (decision 236), the map's information at the top end, and the place in
 * the sheet. A phone shows no Exit building and no search over the map
 * (decision 298): its search is the first thing in the sheet, as
 * `SheetWithBrowseCategories` draws it. `pnpm test:map-controls` measures the
 * shell with every slot filled (scripts/check-shell-slots.mjs).
 */
export const StatusAndTopCorners: Story = {
  args: {
    className: undefined,
    style: { width: 390, height: 760, maxWidth: "100%" },
    controls: undefined,
    controlsTopEnd: mapInformation,
    status: (
      <MapStatusPill tone="progress">Calculating step-free route</MapStatusPill>
    ),
    controlsBottomStart: (
      <MapControlButton
        icon={<Accessibility />}
        label="Step-free"
        pressed
        onClick={() => undefined}
      />
    ),
    controlsBottomEnd: (
      <div className="flex flex-col items-end gap-4">
        <FloorSelector
          floors={["2", "1", "G"]}
          selectedFloor="1"
          variant="collapsible"
          onFloorSelect={() => undefined}
        />
        <MapControlsGroup
          onZoomIn={() => undefined}
          onZoomOut={() => undefined}
        />
      </div>
    ),
    attribution: exampleCredits,
    panelDetents: ["collapsed"],
    panel: (
      <div className="px-4">
        <Button>Place details</Button>
      </div>
    ),
  },
};

/**
 * A route notice on a 360pt phone (GAP-338): between the step-free button and
 * the floors, never over them, in the 216pt they leave. Sixty characters, the
 * most a notice should say, run to three lines of the pill's 12/15 words.
 */
export const RouteNoticeOnAPhone: Story = {
  args: {
    ...StatusAndTopCorners.args,
    style: { width: 360, height: 740, maxWidth: "100%" },
    status: (
      <MapStatusPill tone="info">
        Phone Pod 2.14 might be unavailable now. You can keep going.
      </MapStatusPill>
    ),
  },
};

/**
 * A notice past 60 characters on the same phone: cut to three lines with "…"
 * on screen, and announced whole.
 */
export const RouteNoticeTooLong: Story = {
  args: {
    ...RouteNoticeOnAPhone.args,
    status: (
      <MapStatusPill tone="info">
        The availability of Phone Pod 2.14 can no longer be confirmed. You can
        keep going.
      </MapStatusPill>
    ),
  },
};

/**
 * The top end corner of a wide map: Exit building above the map's information,
 * across from the panel. A phone's has the information alone (decision 298):
 * the shell reports which layout it draws and on what screen, and showing the
 * exit is the product's choice.
 */
function MapWithExit({
  exit,
  ...args
}: ComponentProps<typeof AdaptiveMapShell> & { exit: ReactNode }) {
  const [wide, setWide] = useState(false);
  return (
    <AdaptiveMapShell
      {...args}
      onLayoutChange={(layout) => setWide(beyondAPhone(layout))}
      controlsTopEnd={
        <div className="flex flex-col items-end gap-4">
          {wide && exit}
          {mapInformation}
        </div>
      }
    />
  );
}

/**
 * The same map, wide, as Pointr's web SDK lays one out (decision 297): the
 * side panel opens at the start with the search inside it, so Exit building
 * goes to the top end, above the map's information.
 */
export const StatusAndTopCornersBesidePanel: Story = {
  render: (args) => <MapWithExit {...args} exit={exitMainMall} />,
  args: {
    ...StatusAndTopCorners.args,
    panelDetents: undefined,
    style: { width: 1100, height: 600, maxWidth: "100%" },
    panelHeader: <div className="px-4">{searchPlaces}</div>,
    status: <MapStatusPill tone="success">Route updated</MapStatusPill>,
  },
};

/**
 * Exit building, as a recipe rather than a part (SDK-UI-006): a labelled
 * MapControlButton in the top-end corner, above the map's information, shown
 * while a wide map is in a building and named after it: the top start is where
 * a side panel opens, and a phone shows none. Pressing it asks the map to
 * leave the building
 * (with `@kozmos-ds/pointr-map`, the handle's `exitBuilding()`); once the map
 * reports no building, the button and the floors go, and focus moves to the
 * search rather than being lost with the button. This story stands in for the
 * map with illustrative state.
 */
export const ExitBuilding: Story = {
  args: { ...StatusAndTopCornersBesidePanel.args, status: undefined },
  render: function ExitBuildingStory(args) {
    const [building, setBuilding] = useState<string | undefined>("Main Mall");
    const search = useRef<HTMLInputElement>(null);
    return (
      <MapWithExit
        {...args}
        panelHeader={
          <div className="px-4">
            <SearchBar
              ref={search}
              aria-label="Search places"
              placeholder={building ? `Search ${building}` : "Search"}
              value=""
              onChange={() => undefined}
            />
          </div>
        }
        exit={
          building && (
            <MapControlButton
              icon={<LogOut01 />}
              label={`Exit ${building}`}
              presentation="labelled"
              onClick={() => {
                // map.current?.exitBuilding(), and the map then reports no
                // building through onBuildingChange.
                setBuilding(undefined);
                search.current?.focus();
              }}
            />
          )
        }
        controlsBottomEnd={building ? args.controlsBottomEnd : null}
        controlsBottomStart={
          building ? (
            args.controlsBottomStart
          ) : (
            <Button variant="outline" onClick={() => setBuilding("Main Mall")}>
              Enter Main Mall
            </Button>
          )
        }
      />
    );
  },
};

/**
 * A venue's map, whole: the search and the categories in the panel, the map's
 * information at the top end, the visitor's location at the bottom start and
 * the levels at the bottom end, with the logo under them. It asks the shell
 * what screen it is on, and beyond a phone it adds what a phone's map never
 * holds: Exit building, the languages and the zoom buttons. MapAttribution
 * writes the credits under the logo by the same rule. The stories below are
 * this one map on a screen of each kind.
 */
function WholeMap({
  information = mapInformation,
  ...args
}: ComponentProps<typeof AdaptiveMapShell> & { information?: ReactNode }) {
  const [wide, setWide] = useState(false);
  return (
    <AdaptiveMapShell
      {...args}
      onLayoutChange={(layout) => setWide(beyondAPhone(layout))}
      controls={undefined}
      controlsTopEnd={
        <div className="flex flex-col items-end gap-4">
          {wide && exitMainMall}
          {information}
        </div>
      }
      controlsBottomStart={
        <div className="flex flex-col items-start gap-4">
          <MapControlsGroup
            label="Your location"
            onMyLocation={() => undefined}
            locationState="off"
          />
          {wide && (
            <LanguageSwitcher
              languages={[
                { id: "en", label: "English" },
                { id: "de", label: "Deutsch" },
              ]}
              selectedLocale="en"
              onLocaleRequest={() => undefined}
            />
          )}
        </div>
      }
      controlsBottomEnd={
        <div className="flex flex-col items-end gap-4">
          <FloorSelector
            floors={["2", "1", "G"]}
            selectedFloor="1"
            variant="collapsible"
            onFloorSelect={() => undefined}
          />
          {wide && (
            <MapControlsGroup
              onZoomIn={() => undefined}
              onZoomOut={() => undefined}
            />
          )}
        </div>
      }
      attribution={
        <MapAttribution
          credits={[
            { id: "owner", label: "© Example indoor data" },
            {
              id: "outdoor",
              label: "Outdoor map contributors",
              href: "https://example.com/credits",
            },
          ]}
        />
      }
      panelLabel="Places"
      panel={
        <BrowseCategoriesPanel
          categories={[
            { id: "dining", label: "Food & drink", selected: false },
            { id: "shopping", label: "Shopping", selected: false },
            { id: "information", label: "Information", selected: false },
            { id: "accessible", label: "Accessibility", selected: false },
          ]}
          onSelect={() => undefined}
          renderIcon={(category) =>
            browseIcons[category.id as keyof typeof browseIcons]
          }
          search={<SearchBar aria-label="Search places" placeholder="Search" />}
        />
      }
    />
  );
}
// Its panel holds no more than the search and the categories: beyond an
// upright phone the sheet is fitted to them.
const wholeMapOn = (
  width: number,
  height: number,
  panelSizing: "fraction" | "content" = "content",
): Story => ({
  render: (args) => <WholeMap {...args} />,
  args: {
    className: undefined,
    panelSizing,
    style: { width, height, maxWidth: "100%" },
  },
});

/** A phone, upright: the panel is a sheet, and the logo stands alone. */
export const OnAPhone: Story = wholeMapOn(390, 760, "fraction");

/**
 * The same phone on its side (decision 336): the sheet stands at the map's
 * start, and the map keeps the rest. It is still a phone's map: no Exit
 * building, languages or written credits.
 */
export const OnAPhoneOnItsSide: Story = wholeMapOn(874, 402);

/** The smallest phone in use, on its side. */
export const OnASmallPhoneOnItsSide: Story = wholeMapOn(667, 375);

/**
 * A phone that folds open, held upright: a tablet by its size, so its sheet is
 * a phone's width, in the middle.
 */
export const OnAFoldingPhoneUpright: Story = wholeMapOn(669, 951);

/**
 * A tablet, upright (decision 337): the same sheet, and everything a wide map
 * holds at both its sides.
 */
export const OnATabletUpright: Story = wholeMapOn(834, 1210);

/**
 * The same tablet on its side (decision 337): a tablet still, because the
 * screen's main pointer is a finger. The story gives that answer for the
 * browser while it is shown, so that one with a mouse draws it too.
 */
export const OnATabletOnItsSide: Story = {
  ...wholeMapOn(1210, 834),
  beforeEach: () => {
    const asked = window.matchMedia;
    window.matchMedia = (query) =>
      asked.call(
        window,
        query === "(hover: none) and (pointer: coarse)" ? "all" : query,
      );
    return () => {
      window.matchMedia = asked;
    };
  },
};

/**
 * The same map inside MapInfo, which hands its button to the shell
 * (`triggerPlacement`): it stands in the top end corner, under Exit building,
 * and opens what the map says about itself.
 */
function WholeMapWithInformation({
  opens = false,
  style,
  ...args
}: ComponentProps<typeof AdaptiveMapShell> & { opens?: boolean }) {
  const [open, setOpen] = useState(opens);
  return (
    <MapInfo
      open={open}
      onOpenChange={setOpen}
      triggerPlacement="shell"
      style={style}
      content={{
        title: "About this map",
        introduction:
          "Explore the venue and find the places and services you need.",
        credits: [{ id: "owner", label: "Indoor map data © Example venue" }],
        links: [
          {
            id: "privacy",
            label: "Privacy",
            href: "https://example.com/privacy",
          },
        ],
        versions: [{ id: "app", label: "App version", value: "Example" }],
      }}
    >
      <WholeMap {...args} information={null} />
    </MapInfo>
  );
}

/** Exit building above the map's information, neither covering the other. */
export const InformationUnderExitBuilding: Story = {
  ...wholeMapOn(1210, 834),
  render: (args) => <WholeMapWithInformation {...args} />,
};

/**
 * The information open over an upright tablet's map, from its end edge. The map
 * under it stays as it is.
 */
export const InformationOverATabletsMap: Story = {
  ...wholeMapOn(834, 1210),
  render: (args) => <WholeMapWithInformation {...args} opens />,
};

/**
 * And on a phone on its side: over the map, with the sheet, the way back, still
 * beside it.
 */
export const InformationOnAPhoneOnItsSide: Story = {
  ...wholeMapOn(874, 402),
  render: (args) => <WholeMapWithInformation {...args} opens />,
};
