import type { Meta, StoryObj } from "@storybook/react";
import {
  ArrowRight,
  NavigationPointer01 as Navigation,
} from "@kozmos-ds/icons";
import { DynamicIsland } from "./DynamicIsland";

const meta = {
  id: "platform-dynamicisland",
  title: "Core/Layout/DynamicIsland",
  component: DynamicIsland,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div
        style={{
          position: "relative",
          transform: "translateZ(0)",
          minHeight: 280,
        }}
      >
        <Story />
        <p
          style={{
            position: "absolute",
            bottom: 16,
            left: 16,
            right: 16,
            textAlign: "center",
          }}
        >
          Demo navigation activity — no live device status.
        </p>
      </div>
    ),
  ],
} satisfies Meta<typeof DynamicIsland>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Compact: Story = {
  args: {
    islandState: "compact",
    compactLeading: <Navigation aria-hidden="true" className="h-4 w-4" />,
    compactTrailing: <span className="text-xs font-semibold">1.2 km</span>,
  },
};

export const Expanded: Story = {
  args: {
    islandState: "expanded",
    expandedContent: (
      <div className="flex h-full flex-col justify-center gap-2">
        <span className="text-xs font-semibold uppercase">Next turn</span>
        <span className="text-xl font-semibold">Turn right on Main St</span>
      </div>
    ),
  },
};

export const Minimal: Story = {
  args: {
    islandState: "minimal",
    minimalContent: (
      <Navigation
        role="img"
        aria-label="Navigation in progress (demo)"
        className="h-5 w-5"
      />
    ),
  },
};

/**
 * The expanded regions, ActivityKit's (decision 240): leading and trailing at
 * the ends of a top row, center under them, bottom across the width, last.
 * The island is as tall as they are, from 84 to 160.
 */
export const ExpandedRegions: Story = {
  args: {
    islandState: "expanded",
    expandedLeading: <Navigation aria-hidden="true" className="h-5 w-5" />,
    expandedTrailing: <span className="text-xs font-semibold">4 min</span>,
    expandedCenter: (
      <span className="text-xl font-semibold">Turn right on Main St</span>
    ),
    expandedBottom: <span className="text-xs">Then the lifts to Gate B12</span>,
  },
};

/**
 * Minimal hugs its content from 36.67, a circle, to 45, an oval (decision
 * 240): two 16 glyphs 8 apart draw it 40 wide.
 */
export const MinimalOval: Story = {
  args: {
    islandState: "minimal",
    minimalContent: (
      <span
        role="img"
        aria-label="Turn right ahead (demo)"
        className="flex items-center gap-2"
      >
        <Navigation aria-hidden="true" className="h-4 w-4" />
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </span>
    ),
  },
};
