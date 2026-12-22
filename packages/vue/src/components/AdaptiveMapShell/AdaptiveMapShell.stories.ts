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
  KozmosMapStatusPill,
  KozmosPOIResultList,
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
 *
 * React's five stories that host a POIDetailPanel or a RoutePreviewPanel are
 * written with those parts (SDK S5 and S6): a native story draws no bridged
 * part. story-renders.parity.spec.ts's NOT_DRAWN names each.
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
    { icon: () => h(InfoCircle, { class: "h-5 w-5" }) },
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

export const PanelAtEnd: Story = {};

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
const floorsAndZoom = (variant: "compact-stepper" | "collapsible") => () =>
  h("div", { class: "flex flex-col items-end gap-4" }, [
    h(KozmosFloorSelector, {
      floors: ["2", "1", "G"],
      selectedFloor: "1",
      variant,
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
  controlsBottomEnd: floorsAndZoom("compact-stepper"),
};
export const RegisteredBottomCorners: Story = {
  args: sized(360, 600),
  render: hosting(corners),
};

/**
 * The shell reserves credits separately from its controls and panel. On a
 * phone the attribution is the Pointr logo alone (decision 246).
 */
const attributed: Slots = {
  ...corners,
  controlsBottomStart: () =>
    h(KozmosLanguageSwitcher, {
      languages: [
        { id: "en", label: "English" },
        { id: "de", label: "Deutsch" },
      ],
      selectedLocale: "en",
      onLocaleRequest: () => {},
    }),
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
  render: hosting(attributed),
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
  render: hosting(attributedSheet),
};

/**
 * A product whose map data's licence asks for a visible credit turns the
 * credits on: on a phone they sit under the logo, which never gives way to
 * them (decision 246).
 */
export const AttributionCreditsOnPhone: Story = {
  args: AttributionWithSheet.args,
  render: hosting({
    ...attributedSheet,
    attribution: () =>
      h(KozmosMapAttribution, {
        showCredits: true,
        credits: [
          { id: "owner", label: "© Example indoor data" },
          {
            id: "outdoor",
            label: "© OpenStreetMap contributors",
            href: "https://www.openstreetmap.org/copyright",
          },
        ],
      }),
  }),
};

export const AttributionBesidePanel: Story = {
  args: {
    ...sized(1000, 600),
    defaultPanelDetent: "collapsed",
    panelPlacement: "start",
  },
  render: hosting(attributedSheet),
};

/**
 * Every map slot at once on a phone: the map's status between the bottom
 * corners, level with them, and the credits directly above it (GAP-123);
 * Exit building at the top start and the map's information at the top end,
 * under the search (SDK-UI-002).
 */
const everySlot: Slots = {
  controls: null,
  topBar: () =>
    h(KozmosSearchBar, {
      "aria-label": "Search places",
      placeholder: "Search",
      modelValue: "",
      "onUpdate:modelValue": () => {},
    }),
  controlsTopStart: () =>
    h(
      KozmosMapControlButton,
      {
        label: "Exit Main Mall",
        presentation: "labelled",
        onClick: () => {},
      },
      { icon: () => h(LogOut01, { class: "h-5 w-5" }) },
    ),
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
      { icon: () => h(Accessibility, { class: "h-5 w-5" }) },
    ),
  controlsBottomEnd: floorsAndZoom("collapsible"),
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
  render: hosting(everySlot),
};

/**
 * A route notice on a 360pt phone (GAP-338): between the step-free button and
 * the floors, never over them, in the 216pt they leave. Sixty characters, the
 * most a notice should say, run to three lines of the pill's 12/15 words.
 */
export const RouteNoticeOnAPhone: Story = {
  args: { ...sized(360, 740), panelDetents: ["collapsed"] },
  render: hosting({
    ...everySlot,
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
    ...everySlot,
    status: () =>
      h(
        KozmosMapStatusPill,
        { tone: "info" },
        () =>
          "The availability of Phone Pod 2.14 can no longer be confirmed. You can keep going.",
      ),
  }),
};

/** The same slots beside a side panel: the top corners keep clear of it. */
export const StatusAndTopCornersBesidePanel: Story = {
  args: { ...sized(1000, 600), panelDetents: ["collapsed"] },
  render: hosting({
    ...everySlot,
    status: () =>
      h(KozmosMapStatusPill, { tone: "success" }, () => "Route updated"),
  }),
};

/**
 * Exit building, as a recipe rather than a part (SDK-UI-006): a labelled
 * MapControlButton in the top-start corner, shown while the map is in a
 * building and named after it. Pressing it asks the map to leave the
 * building; once the map reports no building, the button and the floors go,
 * and focus moves to the search rather than being lost with the button. This
 * story stands in for the map with illustrative state.
 */
export const ExitBuilding: Story = {
  args: StatusAndTopCorners.args,
  render: (args) => ({
    setup() {
      const building = ref<string | undefined>("Main Mall");
      const search = ref<{ $el: HTMLElement }>();
      const leave = () => {
        // The map leaves the building here, and then reports none.
        building.value = undefined;
        search.value?.$el.querySelector("input")?.focus();
      };
      return () =>
        h(KozmosAdaptiveMapShell, args, {
          map: mapSlot,
          topBar: () =>
            h(KozmosSearchBar, {
              ref: search,
              "aria-label": "Search places",
              placeholder: building.value
                ? `Search ${building.value}`
                : "Search",
              modelValue: "",
              "onUpdate:modelValue": () => {},
            }),
          controlsTopStart: () =>
            building.value
              ? h(
                  KozmosMapControlButton,
                  {
                    label: `Exit ${building.value}`,
                    presentation: "labelled",
                    onClick: leave,
                  },
                  { icon: () => h(LogOut01, { class: "h-5 w-5" }) },
                )
              : null,
          controlsTopEnd: information,
          controlsBottomStart: () =>
            building.value
              ? everySlot.controlsBottomStart!()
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
            building.value ? everySlot.controlsBottomEnd!() : null,
          attribution: everySlot.attribution!,
          panel: everySlot.panel!,
        } as never);
    },
  }),
};
