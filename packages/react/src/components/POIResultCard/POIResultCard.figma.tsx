import figma from "@figma/code-connect";
import { POIResultCard, type POIResultCardProps } from "./POIResultCard";

const poiResultCardUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8150";

// What the caller supplies, typed from the component's own props so the
// example type-checks against them; Code Connect renders the names as written.
declare const poi: POIResultCardProps["poi"];
declare const result: POIResultCardProps["result"];
declare const selectPoi: POIResultCardProps["onSelect"];
declare const runHostAction: NonNullable<POIResultCardProps["onHostAction"]>;

// A card with no live status.
figma.connect(POIResultCard, poiResultCardUrl, {
  variant: { LiveStatus: "None" },
  props: {
    featuredLabel: figma.enum("State", {
      Default: undefined,
      Selected: undefined,
      Featured: "Featured",
      Unavailable: undefined,
    }),
  },
  // State reads off result.selected, result.featured and result.available —
  // fields of the POIResultPresentation rather than props of their own. So do
  // Hours Open, Soon and Closed off poi.availability and its label, and Travel
  // Time and Nearby off result.travelEstimate and its band (GAP-381). Host
  // Action is one of result.hostActions (GAP-028), which onHostAction runs.
  example: ({ featuredLabel }) => (
    <POIResultCard
      poi={poi}
      result={result}
      featuredLabel={featuredLabel}
      selectionLabel="Show on map"
      onSelect={(poiId) => selectPoi(poiId)}
      onHostAction={(actionId, poiId) => runHostAction(actionId, poiId)}
    />
  ),
});

// Decision 241 (GAP-348): a live status, drawn on the Default card and row,
// is result.liveStatus, or the place's poi.liveStatus. Its words are each
// status's own text property, so a designer's survive an Update: one
// document per status, as a set's text property has one default.
figma.connect(POIResultCard, poiResultCardUrl, {
  variant: { LiveStatus: "Available" },
  props: { label: figma.string("Available Text") },
  example: ({ label }) => (
    <POIResultCard
      poi={poi}
      result={{ ...result, liveStatus: { state: "available", label } }}
      selectionLabel="Show on map"
      onSelect={(poiId) => selectPoi(poiId)}
    />
  ),
});

figma.connect(POIResultCard, poiResultCardUrl, {
  variant: { LiveStatus: "Busy" },
  props: { label: figma.string("Busy Text") },
  example: ({ label }) => (
    <POIResultCard
      poi={poi}
      result={{ ...result, liveStatus: { state: "busy", label } }}
      selectionLabel="Show on map"
      onSelect={(poiId) => selectPoi(poiId)}
    />
  ),
});

figma.connect(POIResultCard, poiResultCardUrl, {
  variant: { LiveStatus: "Unknown" },
  props: { label: figma.string("Unknown Text") },
  example: ({ label }) => (
    <POIResultCard
      poi={poi}
      result={{ ...result, liveStatus: { state: "unknown", label } }}
      selectionLabel="Show on map"
      onSelect={(poiId) => selectPoi(poiId)}
    />
  ),
});

// Out of date: grey with its time, "Busy · As of 09:36", whatever its state.
figma.connect(POIResultCard, poiResultCardUrl, {
  variant: { LiveStatus: "Stale" },
  props: {
    label: figma.string("Stale Status Text"),
    staleLabel: figma.string("Stale Time Text"),
  },
  example: ({ label, staleLabel }) => (
    <POIResultCard
      poi={poi}
      result={{ ...result, liveStatus: { state: "busy", label, staleLabel } }}
      selectionLabel="Show on map"
      onSelect={(poiId) => selectPoi(poiId)}
    />
  ),
});
