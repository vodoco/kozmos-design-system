import type { Meta, StoryObj } from "@storybook/react";
import { fn } from "@storybook/test";
import { Map01 } from "@kozmos-ds/icons";
import type { POIAction, POIPresentation } from "@kozmos-ds/product-contracts";
import { POIDetailPanel } from "./POIDetailPanel";

const actionLabels: Record<POIAction, string> = {
  navigate: "Go",
  favourite: "Favourite",
  bookmark: "Bookmark",
  share: "Share",
  order: "Order",
};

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
  description: "Flame-grilled burgers, fries and shakes.",
  services: [
    { id: "dine-in", label: "Dine-in" },
    { id: "takeout", label: "Takeout" },
  ],
  actions: ["navigate", "favourite", "bookmark", "share", "order"],
};

const meta = {
  id: "product-sdk-poidetailpanel",
  title: "SDK/Place details/POIDetailPanel",
  component: POIDetailPanel,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="flex min-h-screen w-full items-center justify-center p-4">
        <Story />
      </div>
    ),
  ],
  args: {
    actionLabels,
    className: "h-[34rem] w-full max-w-[25rem]",
    onAction: fn(),
    onClose: fn(),
    poi,
  },
} satisfies Meta<typeof POIDetailPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Inline: Story = {};

/** In a sheet the panel paints no surface of its own; the story's grey
 *  backdrop stands for the sheet. */
export const Sheet: Story = {
  args: { presentation: "sheet" },
  decorators: [
    (StoryComponent) => (
      <div
        style={{
          background: "var(--primitives-colors-background-100)",
          padding: 16,
          maxWidth: 402,
        }}
      >
        <StoryComponent />
      </div>
    ),
  ],
};

export const DesktopPanel: Story = {
  args: { presentation: "panel" },
};

export const PartialData: Story = {
  args: {
    poi: {
      ...poi,
      availability: "unknown",
      availabilityLabel: "Hours unavailable",
      description: undefined,
      services: [],
      actions: ["navigate", "bookmark"],
    },
  },
};

// Go's walk, which its wait takes the place of.
const walk = {
  travelEstimate: {
    durationSeconds: 240,
    durationLabel: "4 min",
    distanceLabel: "300 m",
  },
};

/**
 * After a tap on Go, the SDK waits for a position on the site before it
 * plans the route (decision 248): Go says so on its second line, the
 * product's words in its estimate's place, its spinner in its arrow's.
 */
export const GoFindingYourLocation: Story = {
  args: {
    details: walk,
    actionStates: {
      navigate: { loading: true, loadingLabel: "Finding your location…" },
    },
  },
};

/** With a position, the SDK plans the route: the second phase's words. */
export const GoFindingYourRoute: Story = {
  args: {
    details: walk,
    actionStates: {
      navigate: { loading: true, loadingLabel: "Finding your route…" },
    },
  },
};

/**
 * In hybrid mode, no indoor position arrived: Go stops waiting and the
 * product says why in the action's message, under the strip. The words
 * are an example's.
 */
export const GoNoIndoorPosition: Story = {
  args: {
    details: walk,
    actionStates: {
      navigate: {
        message: "We couldn't find your location indoors. Try again.",
        messageTone: "error",
      },
    },
  },
};

/**
 * The product's own action (GAP-130): a hand-off to the product's app, in
 * the card's own strip after the place's actions, with its own words and
 * icon, the component the product gives for its `iconName` in `icons`. A
 * press reaches `onHostAction` with the action's id.
 */
export const HostActions: Story = {
  args: {
    onHostAction: fn(),
    icons: { "map-01": Map01 },
    poi: { ...poi, actions: ["navigate", "favourite", "share"] },
    details: {
      hostActions: [
        {
          id: "open-in-app",
          label: "Get live directions in Pointr Express",
          iconName: "map-01",
        },
      ],
    },
  },
};
