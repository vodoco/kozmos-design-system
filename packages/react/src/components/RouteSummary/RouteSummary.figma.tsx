import figma from "@figma/code-connect";
import {
  RouteSummary,
  type RouteSummaryEstimateProps,
  type RouteSummaryNavigationProps,
} from "./RouteSummary";

const routeSummaryUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8296";

// What the caller supplies, typed from the component's own props so the
// example type-checks against them; Code Connect renders the names as written.
declare const transportModeIcon: RouteSummaryEstimateProps["transportModeIcon"];
declare const startNavigation: NonNullable<
  RouteSummaryEstimateProps["onStartNavigation"]
>;
declare const endRoute: NonNullable<RouteSummaryEstimateProps["onEndRoute"]>;

declare const place: {
  liveStatus: RouteSummaryNavigationProps["destinationStatus"];
};
declare const progress: RouteSummaryNavigationProps["progress"];

figma.connect(RouteSummary, routeSummaryUrl, {
  variant: { Layout: "Estimate" },
  props: {
    state: figma.enum("State", { Preview: "preview", Active: "active" }),
    etaText: figma.string("ETA Text"),
    distanceText: figma.string("Distance Text"),
    // Off by default: the estimate has no End until the handler is passed
    // (decision 314).
    onEndRoute: figma.boolean("End Route", {
      true: () => endRoute(),
      false: undefined,
    }),
  },
  example: ({ state, etaText, distanceText, onEndRoute }) => (
    <RouteSummary
      state={state}
      etaText={etaText}
      distanceText={distanceText}
      transportModeIcon={transportModeIcon}
      onStartNavigation={() => startNavigation()}
      onEndRoute={onEndRoute}
    />
  ),
});

// The way itself, given a destination (GAP-371). LiveStatus is the place's own
// `liveStatus`, passed as it is.
figma.connect(RouteSummary, routeSummaryUrl, {
  variant: { Layout: "Navigation" },
  props: {
    destination: figma.string("Destination Text"),
    locationText: figma.string("Location Text"),
    durationText: figma.string("Duration Text"),
    distanceText: figma.string("Route Distance Text"),
    arrivalText: figma.string("Arrival Text"),
    onEndRoute: figma.boolean("End Route", {
      true: () => endRoute(),
      false: undefined,
    }),
  },
  example: ({
    destination,
    locationText,
    durationText,
    distanceText,
    arrivalText,
    onEndRoute,
  }) => (
    <RouteSummary
      destination={destination}
      destinationStatus={place.liveStatus}
      locationText={locationText}
      durationText={durationText}
      distanceText={distanceText}
      arrivalText={arrivalText}
      onEndRoute={onEndRoute}
      progress={progress}
    />
  ),
});
