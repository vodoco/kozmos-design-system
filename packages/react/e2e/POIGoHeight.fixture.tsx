import React from "react";
import type { POIAction, POIPresentation } from "@kozmos-ds/product-contracts";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { POIDetailPanel } from "../src/components/POIDetailPanel/POIDetailPanel";

const labels: Record<POIAction, string> = {
  navigate: "Go",
  favourite: "Favourite",
  bookmark: "Bookmark",
  share: "Share",
  order: "Order",
};
const poi: POIPresentation = {
  id: "burger-king",
  name: "Burger King",
  floorId: "1",
  floorLabel: "First floor",
  media: [],
  actions: ["navigate", "share"],
};

/**
 * Go with no travel estimate, waiting for `wait` when it is given
 * (decision 248), and with its estimate when `estimate` is set: "4 min ·
 * 300 m", or the words given as its time.
 */
export function POIGoHeightFixture({
  wait,
  estimate,
}: {
  wait?: string;
  estimate?: boolean | string;
}) {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 360 }}>
        <POIDetailPanel
          poi={poi}
          details={
            estimate
              ? {
                  travelEstimate:
                    typeof estimate === "string"
                      ? { durationSeconds: 240, durationLabel: estimate }
                      : {
                          durationSeconds: 240,
                          durationLabel: "4 min",
                          distanceLabel: "300 m",
                        },
                }
              : undefined
          }
          actionLabels={labels}
          onAction={() => undefined}
          actionStates={
            wait ? { navigate: { loading: true, loadingLabel: wait } } : {}
          }
        />
      </div>
    </ThemeProvider>
  );
}
