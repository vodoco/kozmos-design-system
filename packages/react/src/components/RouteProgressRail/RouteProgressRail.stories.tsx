import React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { RouteProgressRail } from "./RouteProgressRail";

const meta = {
  id: "map-routeprogressrail",
  title: "SDK/Navigation/RouteProgressRail",
  component: RouteProgressRail,
  parameters: { layout: "padded" },
  args: { progress: 0.5, type: "left", label: "Step 2 of 4" },
  render: (args) => (
    <div className="max-w-[360px]">
      <RouteProgressRail {...args} />
    </div>
  ),
} satisfies Meta<typeof RouteProgressRail>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Start: Story = {
  args: { progress: 0, type: "straight", label: "Step 1 of 4" },
};
export const Midway: Story = {};
export const Arriving: Story = {
  args: { progress: 0.84, type: "destination", label: "Step 4 of 4" },
};

export const Unknown: Story = {
  args: { progress: null, valueText: "Position unavailable" },
};
export const RightToLeft: Story = {
  args: { progress: 0.25, dir: "rtl", type: "left", valueText: "ربع الرحلة" },
};

export const Waypoints: Story = {
  args: {
    progress: 0.2,
    showCompletedTrack: true,
    waypoints: [
      { id: "entrance", position: 0, type: "straight", label: "Entrance" },
      { id: "gallery", position: 0.5, type: "left", label: "Gallery entrance" },
      {
        id: "gallery-turn",
        position: 0.51,
        type: "right",
        label: "Turn right into gallery",
      },
      {
        id: "destination",
        position: 1,
        type: "destination",
        label: "Destination",
      },
    ],
  },
};

const route = {
  activeLeg: { start: 0, end: 0.4 },
  activeWaypointId: "lift",
  appearance: "gradient" as const,
  motion: "directional" as const,
  label: "Journey progress",
  waypoints: [
    { id: "start", position: 0, type: "walking" as const, label: "Entrance" },
    {
      id: "lift",
      position: 0.4,
      type: "lift-up" as const,
      label: "Elevator to Level 2",
    },
    { id: "end", position: 1, type: "destination" as const, label: "Gallery" },
  ],
};
export const ActiveLeg: Story = {
  args: {
    ...route,
    progress: null,
    positionMode: "static",
    valueText: "Entrance to elevator",
  },
};
export const WalkingWithinLeg: Story = { args: { ...route, progress: 0.2 } };
export const AtTransition: Story = { args: { ...route, progress: 0.4 } };
export const AfterTransition: Story = {
  args: { ...route, progress: 0.6, activeLeg: { start: 0.4, end: 1 } },
};
export const RoutePositionUnknown: Story = {
  args: { ...route, progress: null, valueText: "Position unavailable" },
};
export const RouteRightToLeft: Story = {
  args: { ...route, progress: 0.2, dir: "rtl" },
};
export const ThemeRoute: Story = {
  args: { ...route, progress: 0.2, appearance: "theme" },
};
export const StaticAfterTransition: Story = {
  args: {
    ...route,
    progress: null,
    positionMode: "static",
    activeLeg: { start: 0.4, end: 1 },
    valueText: "Elevator to gallery",
  },
};
export const GuidancePaused: Story = {
  args: { ...route, progress: 0.2, motion: "none" },
};
export const LiveStart: Story = { args: { ...route, progress: 0 } };

// Decision 237 (3 Dec 2026): the next waypoint with its symbol, the rest
// ahead as points, none passed, plain dots at the ends, and the visitor as
// the walking figure, or the wheelchair in step-free, over them all.
const longRoute = {
  ...route,
  activeLeg: { start: 0.2, end: 0.45 },
  activeWaypointId: "escalator",
  waypoints: [
    { id: "start", position: 0, type: "walking" as const, label: "Entrance" },
    {
      id: "stairs",
      position: 0.2,
      type: "stairs-up" as const,
      label: "Stairs to Level 1",
    },
    {
      id: "escalator",
      position: 0.45,
      type: "escalator-up" as const,
      label: "Escalator to Level 2",
    },
    {
      id: "lift",
      position: 0.65,
      type: "lift-up" as const,
      label: "Lift to Level 3",
    },
    {
      id: "ramp",
      position: 0.85,
      type: "ramp-up" as const,
      label: "Ramp to the gallery",
    },
    { id: "end", position: 1, type: "destination" as const, label: "Gallery" },
  ],
};
/** The next waypoint (the escalator) as its symbol; the lift and the ramp ahead as points; the stairs passed. */
export const NextWaypointAndPoints: Story = {
  args: { ...longRoute, progress: 0.3 },
};
/** On a step-free route the marker is the wheelchair (the Accessible Icon), still. */
export const StepFree: Story = {
  args: { ...longRoute, progress: 0.3, traveller: "wheelchair" },
};
/**
 * The walk cycle turns while the position moves: this story steps the
 * position along, as live positioning does. Not in the visual review, as it
 * never holds still.
 */
export const Walking: Story = {
  tags: ["no-visual"],
  args: { ...longRoute, progress: 0.25 },
  render: function WalkingStory(args) {
    const [progress, setProgress] = React.useState(0.25);
    React.useEffect(() => {
      const step = window.setInterval(
        () => setProgress((p) => (p >= 0.44 ? 0.25 : p + 0.005)),
        300,
      );
      return () => window.clearInterval(step);
    }, []);
    return (
      <div className="max-w-[360px]">
        <RouteProgressRail {...args} progress={progress} />
      </div>
    );
  },
};
