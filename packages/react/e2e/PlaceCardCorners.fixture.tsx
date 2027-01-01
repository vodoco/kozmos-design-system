import React from "react";
import type {
  POIPresentation,
  POIResultPresentation,
} from "@kozmos-ds/product-contracts";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { POIResultCard } from "../src/components/POIResultCard/POIResultCard";
import { POIResultGroup } from "../src/components/POIResultGroup/POIResultGroup";
import { CASES, type Case, type CaseName } from "./PlaceCardCorners.cases";

const place = (given: Case) => ({
  poi: {
    id: "coffee",
    name: "Coffee House",
    floorLabel: "Ground floor",
    media: [],
    actions: [],
    availability: "open",
    ...given.poi,
  } as POIPresentation,
  result: {
    poiId: "coffee",
    resultIndex: 7,
    selected: false,
    featured: false,
    travelEstimate: { durationSeconds: 420, durationLabel: "7 min" },
    ...given.result,
  } as POIResultPresentation,
});

/** One result, as a card of its own or as a group's only row. */
export function PlaceCardCorners({
  of,
  dir = "ltr",
  theme = "light",
  width = 360,
  appearance = "card",
  presentationStyle = "sdk",
  summary,
}: {
  of: CaseName;
  dir?: "ltr" | "rtl";
  theme?: "light" | "dark";
  width?: number;
  appearance?: "card" | "row";
  presentationStyle?: "sdk" | "legacy";
  /** In place of the case's own. */
  summary?: string;
}) {
  const given: Case = CASES[of];
  const { poi, result } = place(
    summary ? { ...given, result: { ...given.result, summary } } : given,
  );
  return (
    <ThemeProvider theme={theme} dir={dir}>
      <div style={{ width }}>
        {appearance === "row" ? (
          <POIResultGroup
            items={[{ poi, result }]}
            label="Coffee"
            numbered={given.numbered}
            presentationStyle={presentationStyle}
            onSelect={() => {}}
          />
        ) : (
          <POIResultCard
            poi={poi}
            result={result}
            numbered={given.numbered}
            presentationStyle={presentationStyle}
            onSelect={() => {}}
          />
        )}
      </div>
    </ThemeProvider>
  );
}
