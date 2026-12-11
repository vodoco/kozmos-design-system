import React from "react";
import type {
  POIAction,
  POIDetailsPresentation,
  POIPresentation,
} from "@kozmos-ds/product-contracts";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { POIDetailPanel } from "../src/components/POIDetailPanel/POIDetailPanel";

const english: Record<POIAction, string> = {
  navigate: "Go",
  favourite: "Favourite",
  bookmark: "Bookmark",
  share: "Share",
  order: "Order",
};

const poi: POIPresentation = {
  id: "harbour-coffee",
  name: "Harbour Coffee Co.",
  floorId: "2",
  floorLabel: "Level 2",
  media: [],
  actions: ["navigate", "share", "order"],
};

/**
 * Go and Share in a card `width` wide (decision 242, GAP-353), with Go's
 * estimate when `estimate` is given: "1 min · 45 m" by default.
 */
export function POIGoOneLineFixture({
  width,
  labels = english,
  estimate,
}: {
  width: number;
  labels?: Record<POIAction, string>;
  estimate?: { durationLabel: string; distanceLabel: string };
}) {
  const details: POIDetailsPresentation | undefined = estimate
    ? {
        travelEstimate: {
          durationSeconds: 60,
          ...estimate,
        },
      }
    : undefined;
  return (
    <ThemeProvider theme="light">
      <div style={{ width }}>
        <POIDetailPanel
          poi={poi}
          details={details}
          actionLabels={labels}
          onAction={() => undefined}
        />
      </div>
    </ThemeProvider>
  );
}
