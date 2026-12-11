import React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { fn } from "@storybook/test";
import type { POIAction, POIPresentation } from "@kozmos-ds/product-contracts";
import { Button } from "../Button";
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

/**
 * The product's own action (GAP-130): a hand-off to the product's app, in
 * the card's own strip after the place's actions, with its own words and
 * icon. A press reaches `onHostAction` with the action's id.
 */
export const HostActions: Story = {
  args: {
    onHostAction: fn(),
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

const walk = {
  durationSeconds: 60,
  durationLabel: "1 min",
  distanceLabel: "45 m",
};

/**
 * Go carries the travel estimate on its label's line, "Go · 1 min · 45 m",
 * as tall as Share beside it (decision 242, GAP-353). It is said with Go:
 * "Go, 1 min, 45 m".
 */
export const GoWithEstimate: Story = {
  args: { details: { travelEstimate: walk } },
};

const german: Record<POIAction, string> = {
  navigate: "Wegbeschreibung starten",
  favourite: "Zu Favoriten hinzufügen",
  bookmark: "Merken",
  share: "Mit Freunden teilen",
  order: "Online vorbestellen",
};

/**
 * Where the strip has no room for Go on one line with its estimate, the
 * estimate gives way before Go's label wraps (decision 242): German words in
 * a card 320 wide. Go still says it: "Wegbeschreibung starten, 12 Min.,
 * 850 m". Widen the card and the estimate comes back.
 */
export const GoEstimateGivesWay: Story = {
  args: {
    actionLabels: german,
    details: {
      travelEstimate: {
        durationSeconds: 720,
        durationLabel: "12 Min.",
        distanceLabel: "850 m",
      },
    },
  },
  decorators: [
    (StoryComponent) => (
      <div style={{ width: 320, maxWidth: "100%" }}>
        <StoryComponent />
      </div>
    ),
  ],
};

function EstimateArrives(args: React.ComponentProps<typeof POIDetailPanel>) {
  const [routed, setRouted] = React.useState(false);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 16,
        width: "100%",
        maxWidth: "25rem",
      }}
    >
      <Button
        variant="outline"
        emotion="neutral"
        onClick={() => setRouted((value) => !value)}
      >
        {routed ? "Forget the estimate" : "The estimate arrives"}
      </Button>
      <POIDetailPanel
        {...args}
        details={routed ? { travelEstimate: walk } : undefined}
      />
    </div>
  );
}

/**
 * An estimate that arrives after Go was drawn grows Go from its label's width
 * to the pair's, on the standard motion; at once under reduced motion
 * (decision 242). A place opened with its estimate known draws it at once.
 */
export const GoEstimateArrives: Story = {
  render: (args) => <EstimateArrives {...args} />,
};
