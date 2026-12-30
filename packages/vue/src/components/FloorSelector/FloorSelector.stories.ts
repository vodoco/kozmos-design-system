import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, onMounted, ref } from "vue";
import { KozmosFloorSelector, KozmosThemeProvider } from "../../index";

/**
 * Vue's FloorSelector: the stories React's has, with the same names and
 * args, each drawn as React's story draws it, inside the KozmosThemeProvider
 * the Storybook's decorator gives every story. test/parity draws each of
 * React's in both and holds Vue's render to React's.
 */
type Args = Record<string, unknown>;

// Top floor first, on every variant (Olcay, 2026-09-28), as React's.
const floors = [
  { id: "2", label: "Second floor", shortLabel: "2F" },
  { id: "1", label: "First floor", shortLabel: "1F" },
  { id: "g", label: "Ground floor", shortLabel: "GF" },
];

const meta: Meta<Args> = {
  title: "Vue/SDK/Map controls/FloorSelector",
  component: KozmosFloorSelector,
  // React's `fn()` handler is left out: the level shown is the args'.
  args: { floors, selectedFloor: "1" },
  parameters: { layout: "centered" },
  render: (args) => ({ setup: () => () => h(KozmosFloorSelector, args) }),
};

export default meta;
type Story = StoryObj<Args>;

export const VerticalList: Story = {};

export const HorizontalList: Story = {
  args: { variant: "horizontal-list" },
};

/**
 * A search's counts on the list; on the selected level, itself the theme
 * fill, a count inverts so it keeps an edge (Olcay, 2026-10-07).
 */
export const ListWithResultCounts: Story = {
  args: {
    floors: [
      { id: "2", label: "Second floor", shortLabel: "2F", resultCount: 12 },
      { id: "1", label: "First floor", shortLabel: "1F", resultCount: 3 },
      { id: "g", label: "Ground floor", shortLabel: "GF" },
    ],
    showResultCounts: true,
  },
};

/** Deprecated: use `collapsible` (decision 304). */
export const CompactStepper: Story = {
  args: { variant: "compact-stepper" },
};

/** The SDK's level switcher at rest: one map-control tile. */
export const Collapsible: Story = {
  args: { variant: "collapsible" },
};

/**
 * The switcher, opened as it arrives, as React's OpenedOnArrival: a story
 * draws the state it means from the start.
 */
const OpenedOnArrival = defineComponent({
  name: "OpenedOnArrival",
  inheritAttrs: false,
  setup(_, { attrs }) {
    const root = ref<{ $el?: Node } | null>(null);
    onMounted(() => {
      // The selector's element: a part that draws a fragment starts with
      // its anchor, a text node.
      let node: Node | null | undefined = root.value?.$el;
      while (node && !(node instanceof Element)) node = node.nextSibling;
      node?.querySelector("button")?.click();
    });
    return () => h(KozmosFloorSelector, { ref: root, ...attrs } as never);
  },
});

/** Supplying search data alone does not turn on badges. */
export const CollapsibleCountsOffByDefault: Story = {
  args: {
    variant: "collapsible",
    floors: [
      { id: "1", label: "First floor", shortLabel: "1F", resultCount: 3 },
    ],
  },
  render: (args) => ({ setup: () => () => h(OpenedOnArrival, args) }),
};

export const CollapsibleTopFloor: Story = {
  args: { variant: "collapsible", selectedFloor: "2" },
};
export const CollapsibleBottomFloor: Story = {
  args: { variant: "collapsible", selectedFloor: "g" },
};
export const CollapsibleSingleFloor: Story = {
  args: { variant: "collapsible", floors: [floors[1]] },
};

/**
 * The tile carries the dot while it shows the visitor's level
 * (`user-floor`), and says so: "First floor, your level".
 */
export const CollapsibleOnYourLevel: Story = {
  args: { variant: "collapsible", userFloor: "1" },
};

// Every mark the column draws: the current level outlined, the visitor's
// level with its dot and a count in the other corner, and a closed level.
const switcherLevels = [
  { id: "3", label: "Third floor", shortLabel: "3F" },
  { id: "2", label: "Second floor", shortLabel: "2F", resultCount: 3 },
  { id: "1", label: "First floor", shortLabel: "1F" },
  { id: "g", label: "Ground floor", shortLabel: "GF", disabled: true },
];

/**
 * Open: the tile grows into a column of every level, top floor first, the
 * current one outlined in the theme's primary.
 */
export const CollapsibleOpen: Story = {
  args: {
    variant: "collapsible",
    floors: switcherLevels,
    userFloor: "2",
    showResultCounts: true,
  },
  render: (args) => ({ setup: () => () => h(OpenedOnArrival, args) }),
};

/** Right to left, the column keeps to the tile's trailing edge, the left. */
export const CollapsibleOpenRightToLeft: Story = {
  args: {
    variant: "collapsible",
    floors: switcherLevels,
    userFloor: "2",
    showResultCounts: true,
  },
  render: (args, { globals }) => ({
    setup: () => () =>
      h(
        KozmosThemeProvider,
        { dir: "rtl", theme: globals.theme === "dark" ? "dark" : "light" },
        () => h(OpenedOnArrival, args),
      ),
  }),
};

/**
 * The building the live map reports, a `BuildingPresentation` (GAP-175):
 * its floors, top first, handed over as they are, starting on its default
 * level (decision 141), else the ground level.
 */
const terminal = {
  id: "t2",
  label: "Terminal 2",
  siteId: "airport",
  floors: [
    { id: "3", label: "Departures", shortLabel: "3" },
    { id: "2", label: "Arrivals", shortLabel: "2" },
    { id: "0", label: "Ground transport", shortLabel: "0" },
    { id: "-1", label: "Car park", shortLabel: "P" },
  ],
  defaultFloorId: "2" as string | undefined,
};

export const FromABuilding: Story = {
  args: {
    floors: terminal.floors,
    selectedFloor: terminal.defaultFloorId ?? "0",
  },
};
