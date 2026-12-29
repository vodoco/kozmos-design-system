import figma from "@figma/code-connect";
import { RouteSummary, type RouteSummaryEstimateProps } from "./RouteSummary";

const routeSummaryUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8296";

// What the caller supplies, typed from the component's own props so the
// example type-checks against them; Code Connect renders the names as written.
declare const transportModeIcon: RouteSummaryEstimateProps["transportModeIcon"];
declare const startNavigation: NonNullable<
  RouteSummaryEstimateProps["onStartNavigation"]
>;
declare const endRoute: NonNullable<RouteSummaryEstimateProps["onEndRoute"]>;

figma.connect(RouteSummary, routeSummaryUrl, {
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
