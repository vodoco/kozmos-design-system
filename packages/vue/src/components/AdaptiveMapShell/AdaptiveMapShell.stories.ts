import type { AdaptiveMapLayoutSnapshot } from "@kozmos-ds/product-contracts";
import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref } from "vue";
import {
  Accessibility,
  Heart,
  InfoCircle,
  LogOut01,
  NavigationPointer01,
  ShoppingBag01,
  Utensils,
} from "@kozmos-ds/icons/vue";
import {
  KozmosAdaptiveMapShell,
  KozmosBrowseCategoriesPanel,
  KozmosButton,
  KozmosFloorSelector,
  KozmosInput,
  KozmosLanguageSwitcher,
  KozmosMapAttribution,
  KozmosMapControlButton,
  KozmosMapControlsGroup,
  KozmosMapInfo,
  KozmosMapStatusPill,
  KozmosPOIDetailPanel,
  KozmosPOIResultList,
  KozmosRoutePreviewPanel,
  KozmosSearchBar,
  panelPeekAnchorProps,
  type KozmosPOIResultListEntry,
  type KozmosPOIResultListItem,
} from "../../index";

/**
 * Vue's AdaptiveMapShell: the stories React's has, with the same names and
 * args, each inside the KozmosThemeProvider the Storybook's decorator gives
 * every story, and each part a native one. test/parity holds each to
 * React's story of its name. React's node props are the shell's slots, so a
 * story's props are its args and its slots are given beside them.
 */
type Args = Record<string, unknown>;
type Nodes = ReturnType<typeof h>;
type Slots = Record<string, (() => Nodes | Nodes[] | string | null) | null>;

const mapSlot = () =>
  h(
    "div",
    {
      class:
        "flex h-full items-center justify-center bg-muted text-sm text-muted-foreground",
    },
    "Map SDK renderer slot",
  );

const information = () =>
  h(
    KozmosMapControlButton,
    { label: "Map information", onClick: () => {} },
    { icon: () => h(InfoCircle) },
  );

/** What every story hosts unless it says otherwise, as React's meta args. */
const hosted: Slots = {
  controls: information,
  map: mapSlot,
  panel: () =>
    h("div", { class: "p-6" }, [
      h("h2", { class: "text-xl font-semibold" }, "Selected place"),
      h(
        "p",
        { class: "mt-2 text-sm text-muted-foreground" },
        "Panel content remains independently scrollable.",
      ),
    ]),
};

/** A story's render: the shell from its args, hosting `slots`; `null` takes one away. */
const hosting =
  (slots: Slots = {}): Story["render"] =>
  (args) => ({
    setup: () => () =>
      h(
        KozmosAdaptiveMapShell,
        args,
        Object.fromEntries(
          Object.entries({ ...hosted, ...slots }).filter(([, slot]) => slot),
        ) as never,
      ),
  });

const meta: Meta<Args> = {
  title: "Vue/SDK/Map controls/AdaptiveMapShell",
  component: KozmosAdaptiveMapShell,
  parameters: { layout: "fullscreen" },
  args: { class: "h-[42rem]" },
  render: (args, context) => hosting()!(args, context),
};

export default meta;
type Story = StoryObj<Args>;

/** The stories' phone: a shell 402 wide at most, its panel a sheet. */
const phone = {
  class: "h-[42rem] max-w-[402px]",
  panelPresentation: "bottom",
};
/** A host of its own size, as React's stories style theirs. */
const sized = (width: number, height: number) => ({
  class: undefined,
  style: { width: `${width}px`, height: `${height}px`, maxWidth: "100%" },
});
const list = (item: (index: number) => Nodes) =>
  h(
    "ul",
    { class: "m-0 list-none p-0" },
    Array.from({ length: 30 }, (_, index) => item(index)),
  );

/**
 * A side panel where it opens unless told otherwise: the start, the left here
 * and the right in a right-to-left page (decision 297).
 */
export const PanelAtStart: Story = {};

/** The other side, asked for with `panelPlacement="end"`. */
export const PanelAtEnd: Story = { args: { panelPlacement: "end" } };

export const NarrowHost: Story = { args: sized(360, 600) };

export const LandscapeHost: Story = { args: sized(844, 390) };

export const SeparatedRegions: Story = {
  args: {
    ...sized(800, 700),
    usableRegions: [
      { x: 0, y: 0, width: 390, height: 700 },
      { x: 410, y: 0, width: 390, height: 700 },
    ],
  },
};

export const Error: Story = {
  args: { mapStatus: "error" },
  render: hosting({
    mapStatusContent: () => "The map could not load. Check your connection.",
    panel: null,
  }),
};

/**
 * The bottom sheet with its three detents: a fifth, 54 % and 94 % of the
 * shell, dragged anywhere on it and snapping to the nearest; its list
 * scrolls only at the largest. The Vue interaction check drives this story.
 */
export const Sheet: Story = {
  args: { ...phone, panelLabel: "Places" },
  render: hosting({
    panel: () =>
      h("div", { class: "flex flex-col" }, [
        h(
          "div",
          {
            class: "flex h-11 items-center px-4 text-sm text-muted-foreground",
            "data-testid": "sheet-header",
          },
          "Search",
        ),
        list((index) =>
          h(
            "li",
            {
              key: index,
              class: "h-20 border-t border-border px-4 py-3 text-sm",
              "data-testid": "sheet-row",
            },
            ["Place ", String(index + 1)],
          ),
        ),
      ]),
  }),
};

/**
 * A place card whose Go row is the sheet's peek anchor: collapsed rests on
 * that row's bottom plus a margin, within a quarter and three quarters of
 * the shell.
 */
export const SheetPeekAnchor: Story = {
  args: { ...phone, panelLabel: "Place", defaultPanelDetent: "collapsed" },
  render: hosting({
    panel: () =>
      h("div", { class: "flex flex-col" }, [
        h(
          "h2",
          {
            class: "m-0 px-4 pt-2 text-xl font-semibold",
            "data-testid": "card-title",
          },
          "Starbucks",
        ),
        h(
          "p",
          { class: "m-0 px-4 text-sm text-muted-foreground" },
          "Current floor / Building A",
        ),
        h(
          "div",
          {
            class: "px-4 py-3",
            "data-testid": "card-go",
            ...panelPeekAnchorProps,
          },
          h(KozmosButton, { type: "button", size: "lg" }, () => [
            h(NavigationPointer01, { "aria-hidden": "true", class: "h-5 w-5" }),
            "Go · 2 min",
          ]),
        ),
        h(
          "p",
          { class: "px-4 text-sm", "data-testid": "card-body" },
          "Wood-fired Neapolitan pizza and more. ".repeat(40),
        ),
      ]),
  }),
};

/**
 * A search field in the panel header: under the grip, above the results, and
 * not scrolled with them. A collapsed sheet always shows the whole header,
 * and a drag that starts on it always moves the sheet.
 */
export const SheetPanelHeader: Story = {
  args: { ...phone, panelLabel: "Places" },
  render: hosting({
    panelHeader: () =>
      h(
        "div",
        { class: "px-4" },
        h(KozmosInput, {
          "aria-label": "Search places",
          placeholder: "Search",
        }),
      ),
    panel: () =>
      list((index) =>
        h(
          "li",
          {
            key: index,
            class: "h-20 border-t border-border px-4 py-3 text-sm",
          },
          ["Place ", String(index + 1)],
        ),
      ),
  }),
};

/** A place's details, as the shell's stories host them. */
const placeDetails: Slots = {
  panel: () =>
    h(KozmosPOIDetailPanel, {
      presentation: "sheet",
      poi: {
        id: "harbour-coffee",
        name: "Harbour Coffee Co.",
        floorId: "2",
        floorLabel: "Level 2",
        buildingLabel: "Terminal 2",
        description: "Speciality coffee, pastries and breakfast to go.",
        media: [],
        services: [],
        actions: ["favourite", "bookmark", "navigate", "share"],
      },
      actionLabels: {
        favourite: "Favourite",
        bookmark: "Save",
        navigate: "Go",
        share: "Share",
        order: "Order",
      },
      onAction: () => {},
      onClose: () => {},
    }),
};

/**
 * A place's details hosted in the sheet, as a product shows a tapped pin:
 * the card paints no surface of its own (`presentation="sheet"`), so it sits
 * on the sheet's, and its header tops its padding up to what the grip's row
 * already leaves. The close button sits as far from the sheet's side as from
 * its top, plus the 4px that keeps the grip's target clear (GAP-083).
 */
export const SheetWithPlaceDetails: Story = {
  args: { ...phone, panelLabel: "Place details" },
  render: hosting(placeDetails),
};

/** One fitted detent: no grip, but the shell still owns the top inset. */
export const GriplessFittedPanel: Story = {
  args: {
    ...SheetWithPlaceDetails.args,
    panelDetents: ["content"],
    panelDetent: "content",
  },
  render: hosting(placeDetails),
};

const browseIcons = {
  accessible: Accessibility,
  dining: Utensils,
  favourites: Heart,
  information: InfoCircle,
  shopping: ShoppingBag01,
};

const browse: Slots = {
  panel: () =>
    h(
      KozmosBrowseCategoriesPanel,
      {
        categories: [
          { id: "favourites", label: "Favourites", selected: false },
          { id: "shopping", label: "Shopping", selected: false },
          { id: "dining", label: "Dining", selected: false },
          { id: "accessible", label: "Accessible places", selected: false },
          { id: "information", label: "Information and help", selected: false },
        ],
        onSelect: () => {},
      },
      {
        renderIcon: ({ category }: { category: { id: string } }) =>
          h(browseIcons[category.id as keyof typeof browseIcons], {
            class: "h-8 w-8",
          }),
        search: () =>
          h(KozmosSearchBar, {
            "aria-label": "Search places",
            placeholder: "Search",
          }),
      },
    ),
};

/**
 * The category browser hosted in the sheet, as a product shows it at rest:
 * its search row is the top of the sheet, so the row tops its padding up to
 * what the grip's row already leaves rather than adding to it, and keeps the
 * 4px that keeps the grip's target clear (decision 14).
 */
export const SheetWithBrowseCategories: Story = {
  args: { ...phone, panelLabel: "Places" },
  render: hosting(browse),
};

/** The ways to a place, as the shell's stories host them. */
const routePreview = (alert?: string): Slots => ({
  panel: () =>
    h(
      KozmosRoutePreviewPanel,
      {
        backLabel: "Back",
        continueLabel: "Start",
        destinationName: "Harbour Coffee Co.",
        onBack: () => {},
        onContinue: () => {},
        onOptionSelect: () => {},
        options: [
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
        ],
        optionsCountLabel: "2 route options",
        status: "ready",
      },
      alert ? { alert: () => alert } : {},
    ),
});

/**
 * A route preview hosted in the sheet, which is not in the SDK yet: its
 * destination row is the top of the sheet, so the row tops its padding up to
 * what the grip's row already leaves rather than adding to it, and keeps the
 * 4px that keeps the grip's target clear (decision 14). "To" sits as far
 * from the sheet's side as from its top, plus those 4.
 */
export const SheetWithRoutePreview: Story = {
  args: { ...phone, panelLabel: "Directions" },
  render: hosting(routePreview()),
};

/**
 * The same preview on a small phone on its side, 667 by 375, where all of it
 * is taller than the panel: Back and Start stay at the panel's edge, in view
 * with no drag, and the options scroll under them. Not in the SDK yet.
 */
export const RoutePreviewOnASmallPhoneOnItsSide: Story = {
  args: {
    ...sized(667, 375),
    panelLabel: "Directions",
    panelSizing: "content",
  },
  render: hosting(routePreview("Busy area near the food court.")),
};

/**
 * A stand-in map with shapes under the sheet, so a glass sheet reads as
 * glass: rooms in three colours on the page's grey, each partly under the
 * sheet at rest.
 */
const room = (colour: string, style: Record<string, string>) =>
  h("div", {
    class: `absolute rounded-control ${colour}`,
    style,
    "aria-hidden": "true",
  });
const mapUnderGlass = () =>
  h("div", { class: "relative h-full w-full bg-muted" }, [
    room("bg-primary", {
      left: "8%",
      top: "30%",
      width: "38%",
      height: "40%",
    }),
    room("bg-warning", {
      right: "10%",
      top: "44%",
      width: "34%",
      height: "34%",
    }),
    room("bg-secondary", {
      left: "28%",
      bottom: "6%",
      width: "34%",
      height: "22%",
    }),
  ]);

/**
 * The category browser on a glass sheet. The sheet's glass is the one
 * surface: the browser paints no fill of its own, so the map shows through
 * under its search row and its tiles (decision 43).
 */
export const GlassSheetWithBrowseCategories: Story = {
  args: { ...phone, panelLabel: "Places", panelSurface: "glass" },
  render: hosting({ ...browse, map: mapUnderGlass }),
};

/**
 * The route preview on a glass sheet, with no fill of its own (decision 43).
 * Not in the SDK yet.
 */
export const GlassSheetWithRoutePreview: Story = {
  args: { ...SheetWithRoutePreview.args, panelSurface: "glass" },
  render: hosting({ ...routePreview(), map: mapUnderGlass }),
};

/**
 * A place's details on a glass sheet. The card's sheet presentation has
 * painted no surface of its own since GAP-083; its inset blocks keep theirs.
 */
export const GlassSheetWithPlaceDetails: Story = {
  args: { ...SheetWithPlaceDetails.args, panelSurface: "glass" },
  render: hosting({ ...placeDetails, map: mapUnderGlass }),
};

const glassResults: KozmosPOIResultListItem[] = [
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
  args: { ...phone, panelLabel: "Results", panelSurface: "glass" },
  render: hosting({
    map: mapUnderGlass,
    panel: () =>
      h(
        "div",
        { class: "px-4" },
        h(KozmosPOIResultList, {
          items: glassResults,
          onSelect: () => {},
          resultCountLabel: "3 results",
        }),
      ),
  }),
};

/** Rooms of one name, as a search for "phone" finds them: one entry a name. */
const rooms = (
  name: string,
  count: number,
  open?: boolean,
): KozmosPOIResultListEntry => ({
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
 * sheet; below it the sheet takes every drag. The Vue interaction check
 * drives it.
 */
export const SheetWithOpenGroup: Story = {
  args: { ...phone, panelLabel: "Results" },
  render: hosting({
    panel: () =>
      h(
        "div",
        { class: "px-4" },
        h(KozmosPOIResultList, {
          items: [
            rooms("Phone Pod", 40, true),
            rooms("Phone Room", 12),
            rooms("Phone Room - Casual", 12),
          ],
          onSelect: () => {},
          resultCountLabel: "64 results",
        }),
      ),
  }),
};

/** The floors above the zoom buttons, as the stories' bottom end corner. */
const floorsAndZoom = () =>
  h("div", { class: "flex flex-col items-end gap-4" }, [
    h(KozmosFloorSelector, {
      floors: ["2", "1", "G"],
      selectedFloor: "1",
      variant: "collapsible",
      onFloorSelect: () => {},
    }),
    h(KozmosMapControlsGroup, { onZoomIn: () => {}, onZoomOut: () => {} }),
  ]);

/** Opposite corners are measured as one region, without a second MapOverlay. */
const corners: Slots = {
  panel: null,
  controls: null,
  controlsBottomStart: () =>
    h(KozmosButton, { variant: "outline" }, () => "Start-side action"),
  controlsBottomEnd: floorsAndZoom,
};
export const RegisteredBottomCorners: Story = {
  args: sized(360, 600),
  render: hosting(corners),
};

/** What the shell reports of its layout, as these stories read it. */
type Layout = Pick<AdaptiveMapLayoutSnapshot, "screen">;

/**
 * Whether the map may hold what a phone's never does: a language switcher and
 * Exit building (decisions 236 and 298). The shell's `screen` says a phone is
 * one however it is held, and a tablet's sheet leaves both sides of its map.
 */
const beyondAPhone = (layout: Layout) => layout.screen !== "phone";

/**
 * The language switcher in the bottom start corner of a wide map, and nothing
 * there on a phone, which follows its own language: the shell reports which
 * layout it draws and on what screen, and showing the switcher is the
 * product's choice.
 */
const hostingLanguage =
  (slots: Slots): Story["render"] =>
  (args) => ({
    setup() {
      const wide = ref(false);
      const language = () =>
        wide.value
          ? h(KozmosLanguageSwitcher, {
              languages: [
                { id: "en", label: "English" },
                { id: "de", label: "Deutsch" },
              ],
              selectedLocale: "en",
              onLocaleRequest: () => {},
            })
          : null;
      return () =>
        h(
          KozmosAdaptiveMapShell,
          {
            ...args,
            onLayoutChange: (layout: Layout) => {
              wide.value = beyondAPhone(layout);
            },
          },
          Object.fromEntries(
            Object.entries({
              ...hosted,
              ...slots,
              controlsBottomStart: language,
            }).filter(([, slot]) => slot),
          ) as never,
        );
    },
  });

/**
 * The shell reserves credits separately from its controls and panel. On a
 * phone the attribution is the Pointr logo alone (decision 246), and no
 * language switcher shows: `AttributionBesidePanel` is the same map, wide.
 */
const attributed: Slots = {
  ...corners,
  attribution: () =>
    h(KozmosMapAttribution, {
      credits: [
        { id: "owner", label: "© Example indoor data" },
        {
          id: "outdoor",
          label: "Outdoor map contributors",
          href: "https://example.com/credits",
        },
      ],
    }),
};
export const RegisteredAttribution: Story = {
  args: sized(390, 720),
  render: hostingLanguage(attributed),
};

const attributedSheet: Slots = {
  ...attributed,
  panel: () =>
    h(
      "div",
      { class: "p-4" },
      h(KozmosButton, null, () => "Place details"),
    ),
};
export const AttributionWithSheet: Story = {
  args: { ...sized(390, 720), defaultPanelDetent: "collapsed" },
  render: hostingLanguage(attributedSheet),
};

/** As wide as a desktop: a narrower map, a tablet's, has the sheet instead. */
export const AttributionBesidePanel: Story = {
  args: sized(1100, 600),
  render: hostingLanguage(attributedSheet),
};

const exitMainMall = () =>
  h(
    KozmosMapControlButton,
    { label: "Exit Main Mall", presentation: "labelled", onClick: () => {} },
    { icon: () => h(LogOut01) },
  );
const searchPlaces = () =>
  h(KozmosSearchBar, {
    "aria-label": "Search places",
    placeholder: "Search",
    modelValue: "",
    "onUpdate:modelValue": () => {},
  });

/**
 * A route on a phone: the map's status between the bottom corners, level with
 * them and over the logo (GAP-123, decision 296), step-free at the bottom
 * start (decision 236), the map's information at the top end, and the place in
 * the sheet. A phone shows no Exit building and no search over the map
 * (decision 298): its search is the first thing in the sheet, as
 * `SheetWithBrowseCategories` draws it.
 */
const route: Slots = {
  controls: null,
  controlsTopEnd: information,
  status: () =>
    h(
      KozmosMapStatusPill,
      { tone: "progress" },
      () => "Calculating step-free route",
    ),
  controlsBottomStart: () =>
    h(
      KozmosMapControlButton,
      { label: "Step-free", pressed: true, onClick: () => {} },
      { icon: () => h(Accessibility) },
    ),
  controlsBottomEnd: floorsAndZoom,
  attribution: () =>
    h(KozmosMapAttribution, {
      credits: [{ id: "owner", label: "© Example indoor data" }],
    }),
  panel: () =>
    h(
      "div",
      { class: "px-4" },
      h(KozmosButton, null, () => "Place details"),
    ),
};
export const StatusAndTopCorners: Story = {
  args: { ...sized(390, 760), panelDetents: ["collapsed"] },
  render: hosting(route),
};

/**
 * A route notice on a 360pt phone (GAP-338): between the step-free button and
 * the floors, never over them, in the 216pt they leave. Sixty characters, the
 * most a notice should say, run to three lines of the pill's 12/15 words.
 */
export const RouteNoticeOnAPhone: Story = {
  args: { ...sized(360, 740), panelDetents: ["collapsed"] },
  render: hosting({
    ...route,
    status: () =>
      h(
        KozmosMapStatusPill,
        { tone: "info" },
        () => "Phone Pod 2.14 might be unavailable now. You can keep going.",
      ),
  }),
};

/**
 * A notice past 60 characters on the same phone: cut to three lines with "…"
 * on screen, and announced whole.
 */
export const RouteNoticeTooLong: Story = {
  args: RouteNoticeOnAPhone.args,
  render: hosting({
    ...route,
    status: () =>
      h(
        KozmosMapStatusPill,
        { tone: "info" },
        () =>
          "The availability of Phone Pod 2.14 can no longer be confirmed. You can keep going.",
      ),
  }),
};

/**
 * The top end corner of a wide map: Exit building above the map's information,
 * across from the panel. A phone's has the information alone (decision 298):
 * the shell reports which layout it draws and on what screen, and showing the
 * exit is the product's choice.
 */
const withExit = (exit: () => Nodes | null, info = true) => {
  const wide = ref(false);
  return {
    wide,
    onLayoutChange: (layout: Layout) => {
      wide.value = beyondAPhone(layout);
    },
    controlsTopEnd: () =>
      h("div", { class: "flex flex-col items-end gap-4" }, [
        wide.value ? exit() : null,
        info ? information() : null,
      ]),
  };
};

/**
 * The same map, wide, as Pointr's web SDK lays one out (decision 297): the
 * side panel opens at the start with the search inside it, so Exit building
 * goes to the top end, above the map's information.
 */
export const StatusAndTopCornersBesidePanel: Story = {
  args: { ...sized(1100, 600), panelDetents: ["collapsed"] },
  render: (args) => ({
    setup() {
      const { onLayoutChange, controlsTopEnd } = withExit(exitMainMall);
      return () =>
        h(KozmosAdaptiveMapShell, { ...args, onLayoutChange }, {
          map: mapSlot,
          panelHeader: () => h("div", { class: "px-4" }, searchPlaces()),
          controlsTopEnd,
          status: () =>
            h(KozmosMapStatusPill, { tone: "success" }, () => "Route updated"),
          controlsBottomStart: route.controlsBottomStart!,
          controlsBottomEnd: route.controlsBottomEnd!,
          attribution: route.attribution!,
          panel: route.panel!,
        } as never);
    },
  }),
};

/**
 * Exit building, as a recipe rather than a part (SDK-UI-006): a labelled
 * MapControlButton in the top-end corner, above the map's information, shown
 * while a wide map is in a building and named after it: the top start is where
 * a side panel opens, and a phone shows none. Pressing it asks the map to leave
 * the building; once the map reports no building, the button and the floors go,
 * and focus moves to the search rather than being lost with the button. This
 * story stands in for the map with illustrative state.
 */
export const ExitBuilding: Story = {
  args: StatusAndTopCornersBesidePanel.args,
  render: (args) => ({
    setup() {
      const building = ref<string | undefined>("Main Mall");
      const search = ref<{ $el: HTMLElement }>();
      const leave = () => {
        // The map leaves the building here, and then reports none.
        building.value = undefined;
        search.value?.$el.querySelector("input")?.focus();
      };
      const { onLayoutChange, controlsTopEnd } = withExit(() =>
        building.value
          ? h(
              KozmosMapControlButton,
              {
                label: `Exit ${building.value}`,
                presentation: "labelled",
                onClick: leave,
              },
              { icon: () => h(LogOut01) },
            )
          : null,
      );
      return () =>
        h(KozmosAdaptiveMapShell, { ...args, onLayoutChange }, {
          map: mapSlot,
          panelHeader: () =>
            h(
              "div",
              { class: "px-4" },
              h(KozmosSearchBar, {
                ref: search,
                "aria-label": "Search places",
                placeholder: building.value
                  ? `Search ${building.value}`
                  : "Search",
                modelValue: "",
                "onUpdate:modelValue": () => {},
              }),
            ),
          controlsTopEnd,
          controlsBottomStart: () =>
            building.value
              ? route.controlsBottomStart!()
              : h(
                  KozmosButton,
                  {
                    variant: "outline",
                    onClick: () => {
                      building.value = "Main Mall";
                    },
                  },
                  () => "Enter Main Mall",
                ),
          controlsBottomEnd: () =>
            building.value ? route.controlsBottomEnd!() : null,
          attribution: route.attribution!,
          panel: route.panel!,
        } as never);
    },
  }),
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
const wholeMap = (info = true) => {
  const { wide, onLayoutChange, controlsTopEnd } = withExit(exitMainMall, info);
  return (attrs: Args) =>
    h(
      KozmosAdaptiveMapShell,
      { ...attrs, panelLabel: "Places", onLayoutChange },
      {
        map: mapSlot,
        controlsTopEnd,
        controlsBottomStart: () =>
          h("div", { class: "flex flex-col items-start gap-4" }, [
            h(KozmosMapControlsGroup, {
              label: "Your location",
              onMyLocation: () => {},
              locationState: "off",
            }),
            wide.value
              ? h(KozmosLanguageSwitcher, {
                  languages: [
                    { id: "en", label: "English" },
                    { id: "de", label: "Deutsch" },
                  ],
                  selectedLocale: "en",
                  onLocaleRequest: () => {},
                })
              : null,
          ]),
        controlsBottomEnd: () =>
          h("div", { class: "flex flex-col items-end gap-4" }, [
            h(KozmosFloorSelector, {
              floors: ["2", "1", "G"],
              selectedFloor: "1",
              variant: "collapsible",
              onFloorSelect: () => {},
            }),
            wide.value
              ? h(KozmosMapControlsGroup, {
                  onZoomIn: () => {},
                  onZoomOut: () => {},
                })
              : null,
          ]),
        attribution: attributed.attribution!,
        panel: () =>
          h(
            KozmosBrowseCategoriesPanel,
            {
              categories: [
                { id: "dining", label: "Food & drink", selected: false },
                { id: "shopping", label: "Shopping", selected: false },
                {
                  id: "information",
                  label: "Information",
                  selected: false,
                },
                {
                  id: "accessible",
                  label: "Accessibility",
                  selected: false,
                },
              ],
              onSelect: () => {},
            },
            {
              renderIcon: ({ category }: { category: { id: string } }) =>
                h(browseIcons[category.id as keyof typeof browseIcons], {
                  class: "h-8 w-8",
                }),
              search: () =>
                h(KozmosSearchBar, {
                  "aria-label": "Search places",
                  placeholder: "Search",
                }),
            },
          ),
      } as never,
    );
};
// Its panel holds no more than the search and the categories: beyond an
// upright phone the sheet is fitted to them.
const wholeMapOn = (
  width: number,
  height: number,
  panelSizing: "fraction" | "content" = "content",
): Story => ({
  args: { ...sized(width, height), panelSizing },
  render: (args) => ({
    setup() {
      const map = wholeMap();
      return () => map(args);
    },
  }),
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
 * The same map inside KozmosMapInfo, which hands its button to the shell
 * (`triggerPlacement`): it stands in the top end corner, under Exit building,
 * and opens what the map says about itself.
 */
const wholeMapWithInformation = (
  width: number,
  height: number,
  opens = false,
): Story => ({
  args: { ...sized(width, height), panelSizing: "content" },
  render: ({ style, ...args }) => ({
    setup() {
      const open = ref(opens);
      const map = wholeMap(false);
      return () =>
        h(
          KozmosMapInfo,
          {
            open: open.value,
            "onUpdate:open": (next: boolean) => {
              open.value = next;
            },
            triggerPlacement: "shell",
            style: style as string,
            content: {
              title: "About this map",
              introduction:
                "Explore the venue and find the places and services you need.",
              credits: [
                { id: "owner", label: "Indoor map data © Example venue" },
              ],
              links: [
                {
                  id: "privacy",
                  label: "Privacy",
                  href: "https://example.com/privacy",
                },
              ],
              versions: [{ id: "app", label: "App version", value: "Example" }],
            },
          },
          () => map(args),
        );
    },
  }),
});

/** Exit building above the map's information, neither covering the other. */
export const InformationUnderExitBuilding: Story = wholeMapWithInformation(
  1210,
  834,
);

/**
 * The information open over an upright tablet's map, from its end edge. The map
 * under it stays as it is.
 */
export const InformationOverATabletsMap: Story = wholeMapWithInformation(
  834,
  1210,
  true,
);

/**
 * And on a phone on its side: over the map, with the sheet, the way back, still
 * beside it.
 */
export const InformationOnAPhoneOnItsSide: Story = wholeMapWithInformation(
  874,
  402,
  true,
);
