import React, { useState } from "react";
import type { RouteOptionPresentation } from "@kozmos-ds/product-contracts";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { RoutePreviewPanel } from "../src/components/RoutePreviewPanel/RoutePreviewPanel";

const options: RouteOptionPresentation[] = [
  {
    id: "quickest",
    label: "Quickest",
    durationSeconds: 240,
    durationLabel: "4 min",
    distanceMetres: 150,
    distanceLabel: "150 m",
    preference: "quickest",
    selected: true,
    available: true,
  },
];

export function RoutePreviewInDirection({ dir }: { dir: "ltr" | "rtl" }) {
  return (
    <ThemeProvider theme="light">
      <div dir={dir} style={{ width: 360 }}>
        <RoutePreviewPanel
          backLabel="Back"
          continueLabel="Continue"
          destinationName="Gate 12"
          onBack={() => {}}
          onContinue={() => {}}
          onOptionSelect={() => {}}
          options={options}
          status="ready"
        />
      </div>
    </ThemeProvider>
  );
}

/** Four ways there, more than the panel's width shows at once, unless given. */
export function RoutePreviewWithOptions({
  dir,
  width = 360,
}: {
  dir: "ltr" | "rtl";
  width?: number;
}) {
  const [chosen, setChosen] = useState("way-1");
  return (
    <ThemeProvider theme="light">
      <div dir={dir} data-testid="turned" style={{ width }}>
        <RoutePreviewPanel
          backLabel="Back"
          continueLabel="Continue"
          destinationName="Gate 12"
          onBack={() => {}}
          onContinue={() => {}}
          onOptionSelect={setChosen}
          options={[1, 2, 3, 4].map((way) => ({
            ...options[0],
            id: `way-${way}`,
            label: `Way ${way}`,
            selected: chosen === `way-${way}`,
          }))}
          status="ready"
        />
      </div>
    </ThemeProvider>
  );
}

/** Two ways there, in a panel of a width. */
export function RoutePreviewOfTwo({ width }: { width: number }) {
  return (
    <ThemeProvider theme="light">
      <div style={{ width }}>
        <RoutePreviewPanel
          backLabel="Back"
          continueLabel="Continue"
          destinationName="Gate 12"
          onBack={() => {}}
          onContinue={() => {}}
          onOptionSelect={() => {}}
          options={[
            ...options,
            {
              ...options[0],
              id: "step-free",
              label: "Step-free",
              durationLabel: "12 min",
              distanceLabel: "1.2 km",
              preference: "accessible",
              selected: false,
            },
          ]}
          status="ready"
        />
      </div>
    </ThemeProvider>
  );
}
