import type { Meta, StoryObj } from "@storybook/react";
import { NavigationPointer01 as Navigation } from "@kozmos-ds/icons";
import { Bus as Bike } from "@kozmos-ds/icons";
import { RouteSummary } from "./RouteSummary";
import { RouteProgressRail } from "../RouteProgressRail";
import { AdaptiveMapShell } from "../AdaptiveMapShell";
import { Button } from "../Button";

const meta = {
  id: "map-routesummary",
  title: "SDK/Navigation/RouteSummary",
  component: RouteSummary,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof RouteSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Active: Story = {
  args: {
    etaText: "12 min",
    distanceText: "1.8 km remaining",
    state: "active",
    transportModeIcon: <Bike className="h-6 w-6" />,
  },
  render: (args) => (
    <div className="relative min-h-[280px] bg-muted/40">
      <RouteSummary {...args} />
    </div>
  ),
};

/**
 * With `onEndRoute`, End is drawn in the middle of the card's height, 8 from
 * the top, the foot and the side (decision 314).
 */
export const ActiveWithEnd: Story = {
  args: {
    ...Active.args,
    onEndRoute: () => console.log("end route"),
  },
  render: Active.render,
};

export const Preview: Story = {
  args: {
    etaText: "18 min",
    distanceText: "2 stops",
    state: "preview",
    transportModeIcon: <Navigation className="h-6 w-6" />,
    onStartNavigation: () => console.log("start navigation"),
  },
  render: Active.render,
};

/**
 * The navigation layout: the destination with End beside it, the time,
 * distance and arrival on one row, the rail below.
 */
/**
 * A place's logo, drawn here inline so the story needs no file: a product
 * passes the place's own image.
 */
const PLACE_LOGO =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="8" fill="#0e7c66"/><path d="M11 13h18v12H11z M13 27h4v2h-4z M23 27h4v2h-4z" fill="#fff"/></svg>',
  );

/**
 * While the visitor walks (decision 234): the place's logo and name, no
 * subtitle; End in the danger outline at the Button's own corner; and
 * "Arrive" with the time.
 */
export const Navigation_: Story = {
  name: "Navigation",
  args: {
    destination: "Airport Shuttles",
    destinationImage: PLACE_LOGO,
    durationText: "4 min",
    distanceText: "201 m",
    arrivalText: "Arrive 12:58",
    surface: "glass",
    onEndRoute: () => console.log("end route"),
    progress: (
      <RouteProgressRail progress={0.16} type="straight" label="Step 1 of 4" />
    ),
  },
  render: Active.render,
};

export const Hosted: Story = {
  args: {
    destination: "Northfield Artisan Bakery and Coffee Roastery",
    presentation: "hosted",
    onEndRoute: () => {},
  },
};

export const HostedWithImage: Story = {
  args: {
    ...Hosted.args,
    destinationImage: "/missing-destination-photo.png",
    durationText: "0 min",
    arrivalText: "Arrive 12:58",
  },
};

/**
 * Static wayfinding (GAP-110): Previous and Next in the summary's `actions`,
 * in equal columns after the rail. On the first step Previous is unavailable
 * through `aria-disabled`, so it keeps focus; the host guards its handler and
 * announces the new step.
 */
export const NavigationSteps: Story = {
  args: {
    ...Navigation_.args,
    actions: (
      <>
        <Button type="button" variant="outline" aria-disabled="true">
          Previous
        </Button>
        <Button type="button">Next</Button>
      </>
    ),
  },
  render: Active.render,
};

/**
 * The same steps hosted in the map shell's glass panel, beside a wide map and
 * a sheet on a phone: the panel's surface is the one surface (decision 43),
 * and it fits the summary, the rail and the actions.
 */
export const HostedSteps: Story = {
  args: {
    destination: "Airport Shuttles",
    durationText: "3 min",
    distanceText: "160 m",
    arrivalText: "Arrive 12:57",
    onEndRoute: () => {},
    progress: (
      <RouteProgressRail progress={0.42} type="left" label="Step 2 of 4" />
    ),
    actions: (
      <>
        <Button type="button" variant="outline">
          Previous
        </Button>
        <Button type="button">Next</Button>
      </>
    ),
  },
  render: (args) => (
    <AdaptiveMapShell
      className="h-[720px]"
      mapLabel="Example map"
      map={<div className="h-full w-full bg-muted" />}
      panelLabel="Directions"
      panelSizing="content"
      panelSurface="glass"
      panel={
        // The shell keeps 16 below the content (GAP-085): no padding here.
        <div className="flex flex-col gap-4 px-4">
          <RouteSummary {...args} />
        </div>
      }
    />
  ),
};

/**
 * The route preview (GAP-111): without `onEndRoute` there is no End, and
 * `locationText` adds the place's line. Go and Details sit in the actions;
 * Details shows the route's directions in the same panel, as the host
 * composes them.
 */
export const RoutePreview: Story = {
  args: {
    destination: "Tessel Shoes",
    locationText: "Store · Level 1 · Harbour Point Mall",
    durationText: "3 min",
    distanceText: "205 m",
    surface: "glass",
    actions: (
      <>
        <Button type="button">Go</Button>
        <Button type="button" variant="outline">
          Details
        </Button>
      </>
    ),
  },
  render: Active.render,
};

/**
 * The destination's live status (decision 241, GAP-349) on the line under
 * its name, while the visitor walks: its words in its emotion, Available
 * green, Busy red, Status unknown orange, and out of date grey with its
 * time. The product passes the place's `liveStatus` as it is; once it has
 * expired it passes none, and nothing is drawn. No `locationText`: the
 * place's line belongs to the route preview (decision 234). The same four
 * stories, by the same names, are POIResultCard's.
 */
const liveStatusArgs = {
  destination: "Meeting Room 3B",
  durationText: "2 min",
  distanceText: "120 m",
  arrivalText: "Arrive 12:58",
  onEndRoute: () => {},
  progress: (
    <RouteProgressRail progress={0.4} type="straight" label="Step 2 of 4" />
  ),
};

export const LiveStatusAvailable: Story = {
  args: {
    ...liveStatusArgs,
    destinationStatus: { state: "available", label: "Available" },
  },
  render: Active.render,
};

export const LiveStatusBusy: Story = {
  args: {
    ...liveStatusArgs,
    destinationStatus: { state: "busy", label: "Busy" },
  },
  render: Active.render,
};

export const LiveStatusUnknown: Story = {
  args: {
    ...liveStatusArgs,
    destinationStatus: { state: "unknown", label: "Status unknown" },
  },
  render: Active.render,
};

export const LiveStatusStale: Story = {
  args: {
    ...liveStatusArgs,
    destinationStatus: {
      state: "busy",
      label: "Busy",
      staleLabel: "As of 09:36",
    },
  },
  render: Active.render,
};

/**
 * On glass, the summary draws on what shows through it, so its status takes
 * the step of its ramp that reads 4.5:1 there over a saturated map:
 * Available success 1000, Busy danger 800, Status unknown its alert Text
 * role, and out of date the glass's ink, as its other muted text (decision
 * 48). The adaptive check measures them over the map's rooms.
 */
export const LiveStatusOnGlass: Story = {
  args: { ...liveStatusArgs, surface: "glass" },
  // The four summaries each take their own status: the navigation layout's
  // props, as the other live status stories pass them.
  render: () => (
    <div
      className="flex flex-col gap-4 p-4"
      style={{
        backgroundImage:
          "linear-gradient(135deg, var(--primitives-colors-theme-500) 0%, var(--primitives-colors-theme-200) 45%, var(--primitives-colors-background-300) 100%)",
      }}
    >
      {[
        { state: "available" as const, label: "Available" },
        { state: "busy" as const, label: "Busy" },
        { state: "unknown" as const, label: "Status unknown" },
        { state: "busy" as const, label: "Busy", staleLabel: "As of 09:36" },
      ].map((destinationStatus, index) => (
        <RouteSummary
          key={index}
          {...liveStatusArgs}
          surface="glass"
          destinationStatus={destinationStatus}
        />
      ))}
    </div>
  ),
};
