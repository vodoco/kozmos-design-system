import React from "react";
import { createRoot } from "react-dom/client";
import { Flag01 } from "@kozmos-ds/icons";
import {
  DesignConfigProvider,
  LocationPin,
  LocationPinMove,
  ThemeProvider,
} from "@kozmos-ds/react";

// The SDK's map result markers (decision 71), each stood on a known point:
// scripts/check-location-pin.mjs measures their shapes, colours and anchors
// against the point, in a light and a dark root, left to right and right to
// left.
const logo = (
  <img
    alt=""
    height={40}
    src={`data:image/svg+xml,${encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#C8102E"/></svg>',
    )}`}
    width={40}
  />
);
// A larger logo inside a wrapper, as a product's image component renders it
// (a <picture>, a Next Image's span): it still fits inside the rim.
const wrappedLogo = (
  <picture>
    <img
      alt=""
      height={120}
      src={`data:image/svg+xml,${encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120"><rect width="200" height="120" fill="#C8102E"/></svg>',
      )}`}
      width={200}
    />
  </picture>
);

const markers: [string, React.ComponentProps<typeof LocationPin>][] = [
  [
    "result-1",
    {
      label: "Result 1",
      number: 1,
      // Counted, for the touch double tap the check plays on a map.
      onOpen: () => {
        const w = window as unknown as { pinOpens?: number };
        w.pinOpens = (w.pinOpens ?? 0) + 1;
      },
    },
  ],
  [
    "result-128",
    {
      label: "Result 128",
      number: 128,
      externalLabel: "Gate B12",
      labelPlacement: "right",
    },
  ],
  ["result-selected", { label: "Result 2", number: 2, selected: true }],
  ["dot", { label: "Gate B12" }],
  ["dot-selected", { label: "Gate B12", selected: true }],
  [
    "featured",
    {
      featured: true,
      label: "Harbour Coffee",
      markerContent: logo,
      onClick: () => {},
    },
  ],
  [
    "featured-selected",
    {
      featured: true,
      label: "Harbour Coffee",
      markerContent: wrappedLogo,
      selected: true,
      externalLabel: "Harbour Coffee",
      labelPlacement: "left",
    },
  ],
  [
    "place",
    {
      label: "Harbour Coffee",
      place: true,
      featured: true,
      number: 3,
      onClick: () => {},
    },
  ],
  // Disabled with an action: a disabled button to assistive technology, but
  // pointers reach the map under it, as on SwiftUI.
  [
    "result-disabled",
    { label: "Result 9", number: 9, disabled: true, onOpen: () => {} },
  ],
  // Things with a state (GAP-240): a disc on its point.
  [
    "status-neutral",
    { label: "Beacon 11, skipped", number: 11, status: "neutral" },
  ],
  [
    "status-success",
    {
      label: "Beacon 12, installed",
      status: "success",
      externalLabel: "Beacon 12",
      labelPlacement: "right",
      onClick: () => {},
    },
  ],
  ["status-alert", { label: "Beacon 13, not saved", status: "alert" }],
  ["status-danger", { label: "Beacon 14, not heard", status: "danger" }],
  [
    "status-icon",
    { label: "Beacon 15, left", status: "neutral", icon: <Flag01 /> },
  ],
  [
    "status-disabled",
    { label: "Beacon 16, installed", status: "success", disabled: true },
  ],
  // A route's points (decision 350): a ring's centre, or a pin's tip, on the
  // point.
  [
    "route-start",
    {
      label: "Start, Door 6",
      route: "start",
      externalLabel: "Door 6",
      labelPlacement: "right",
      onClick: () => {},
    },
  ],
  ["route-stop", { label: "Stop 1, Florist", route: "stop" }],
  [
    "route-end",
    {
      label: "End, Dining Hall",
      route: "end",
      externalLabel: "Dining Hall",
      labelPlacement: "right",
    },
  ],
  [
    "route-disabled",
    { label: "End, Gate B12", route: "end", disabled: true, onOpen: () => {} },
  ],
  [
    "route-selected",
    { label: "Stop 1, Florist", route: "stop", selected: true },
  ],
  [
    "status-selected",
    {
      label: "Beacon 17, installed",
      status: "success",
      number: 17,
      selected: true,
    },
  ],
];

function Board({
  theme,
  dir,
  configured = false,
}: {
  theme: "light" | "dark";
  dir: "ltr" | "rtl";
  configured?: boolean;
}) {
  return (
    <ThemeProvider dir={dir} theme={theme}>
      <div
        data-board={`${theme}-${dir}${configured ? "-configured" : ""}`}
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "80px 24px",
          padding: "80px 24px 24px",
        }}
      >
        {markers.map(([id, props]) => (
          <div
            data-point={`${theme}-${dir}${configured ? "-configured" : ""}-${id}`}
            key={id}
            style={{ position: "relative", width: 72, height: 1 }}
          >
            <div style={{ position: "absolute", left: 36, top: 0 }}>
              <LocationPin
                data-pin={`${theme}-${dir}${configured ? "-configured" : ""}-${id}`}
                {...props}
              />
            </div>
          </div>
        ))}
        {/* A moved thing's old place, 100 left of and 40 below its new one. */}
        <div data-moved-box style={{ position: "relative", width: 160 }}>
          <LocationPinMove
            data-moved=""
            from={{ x: 20, y: 40 }}
            label="Beacon 7, its old place"
            to={{ x: 120, y: 0 }}
          />
        </div>
      </div>
    </ThemeProvider>
  );
}

createRoot(document.getElementById("fixture")!).render(
  <>
    <Board dir="ltr" theme="light" />
    <Board dir="ltr" theme="dark" />
    <Board dir="rtl" theme="light" />
    {/* As Storybook and most products render it: a design configuration
        around the provider rewrites the legacy --shadow-* aliases, which a
        drop-shadow() can't take. */}
    <DesignConfigProvider theme="light">
      <Board dir="ltr" theme="light" configured />
    </DesignConfigProvider>
  </>,
);
