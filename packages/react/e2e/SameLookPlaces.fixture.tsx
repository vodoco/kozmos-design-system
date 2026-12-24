import React from "react";
import type {
  POIPresentation,
  POIResultPresentation,
} from "@kozmos-ds/product-contracts";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { MapAttribution } from "../src/components/MapAttribution/MapAttribution";
import { MapControlsGroup } from "../src/components/MapControlsGroup/MapControlsGroup";
import {
  MetaStrip,
  MetaStripItem,
} from "../src/components/MetaStrip/MetaStrip";
import { POIDetailPanel } from "../src/components/POIDetailPanel/POIDetailPanel";
import { POIResultCard } from "../src/components/POIResultCard/POIResultCard";

export function Credits({
  appearance,
}: {
  appearance?: React.ComponentProps<typeof MapAttribution>["appearance"];
}) {
  return (
    <ThemeProvider theme="light">
      <div style={{ padding: 16, background: "white" }}>
        <MapAttribution
          appearance={appearance}
          credits={[
            { id: "indoor", label: "Indoor data" },
            {
              id: "outdoor",
              label: "Outdoor contributors",
              href: "https://example.com/credits",
            },
          ]}
        />
      </div>
    </ThemeProvider>
  );
}

export function Facts() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 380 }}>
        {[true, false].map((showLabel) => (
          <MetaStrip
            key={String(showLabel)}
            aria-label="About this place"
            data-testid={showLabel ? "labels" : "values"}
          >
            <MetaStripItem label="Travel time" showLabel={showLabel}>
              12 min
            </MetaStripItem>
            <MetaStripItem label="Distance" showLabel={showLabel}>
              210 m
            </MetaStripItem>
          </MetaStrip>
        ))}
      </div>
    </ThemeProvider>
  );
}

export const poi: POIPresentation = {
  id: "burger-king",
  name: "Burger King",
  categoryLabel: "Dining",
  floorId: "1",
  floorLabel: "First floor",
  buildingLabel: "Building A",
  media: [],
  availability: "open",
  availabilityLabel: "Open",
  actions: ["navigate"],
};

export function PlaceFacts({
  presentation,
  services = false,
}: {
  presentation?: "inline" | "sheet" | "panel";
  services?: boolean;
}) {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 380, padding: 8 }}>
        <POIDetailPanel
          data-testid="card"
          actionLabels={{
            navigate: "Go",
            favourite: "Favourite",
            bookmark: "Bookmark",
            share: "Share",
            order: "Order",
          }}
          onAction={() => {}}
          onClose={() => {}}
          presentation={presentation}
          poi={
            services
              ? { ...poi, services: [{ id: "dine-in", label: "Dine-in" }] }
              : poi
          }
          details={{
            summary: [
              { id: "crowd", kind: "crowd", label: "Crowd", value: "Quiet" },
              { id: "rating", kind: "rating", label: "Rating", value: "4.5" },
            ],
          }}
        />
      </div>
    </ThemeProvider>
  );
}

const result: POIResultPresentation = {
  poiId: poi.id,
  resultIndex: 1,
  selected: false,
  featured: false,
  floorId: poi.floorId,
};

export function LegacyCards() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 360, padding: 16, display: "grid", gap: 16 }}>
        {(
          [
            ["rest", {}],
            ["selected", { selected: true }],
            ["featured", { selected: true, featured: true }],
          ] as const
        ).map(([id, state]) => (
          <div
            key={id}
            data-testid={id}
            style={{ padding: 8, background: "white" }}
          >
            <POIResultCard
              presentationStyle="legacy"
              poi={poi}
              result={{ ...result, ...state }}
              onSelect={() => {}}
            />
          </div>
        ))}
      </div>
    </ThemeProvider>
  );
}

export function LocationControls() {
  return (
    <ThemeProvider theme="light">
      <div style={{ display: "flex", gap: 24, padding: 24 }}>
        {(["locating", "off"] as const).flatMap((state) =>
          (["icon-only", "labelled"] as const).map((presentation) => (
            <div key={`${state}-${presentation}`}>
              <MapControlsGroup
                data-testid={`${state}-${presentation}`}
                onMyLocation={() => {}}
                locationState={state}
                locationLabel="Focus"
                locationStateLabel="Off"
                locationPresentation={presentation}
              />
            </div>
          )),
        )}
      </div>
    </ThemeProvider>
  );
}

/** The location control named in two words, on one line and on two. */
export function FindingControl() {
  return (
    <ThemeProvider theme="light">
      <div style={{ display: "flex", gap: 24, padding: 24 }}>
        {(["inline", "stacked"] as const).map((placement) => (
          <MapControlsGroup
            key={placement}
            data-testid={placement}
            onMyLocation={() => {}}
            locationState="off"
            locationLabel="Typing"
            locationStateLabel="Finding"
            locationPresentation="labelled"
            locationLabelPlacement={placement}
          />
        ))}
      </div>
    </ThemeProvider>
  );
}
