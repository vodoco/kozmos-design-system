import React from "react";
import { AdaptiveMapShell } from "../src/components/AdaptiveMapShell/AdaptiveMapShell";
import { RouteLocationField } from "../src/components/RouteLocationField/RouteLocationField";
import { RoutePreviewPanel } from "../src/components/RoutePreviewPanel/RoutePreviewPanel";
import { RouteSetupPanel } from "../src/components/RouteSetupPanel/RouteSetupPanel";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";

const option = (id: string, label: string, selected: boolean) => ({
  id,
  label,
  selected,
  preference: "step-free" as const,
  available: true,
  durationSeconds: 360,
  durationLabel: "6 min",
  distanceMetres: 220,
  distanceLabel: "220 m",
});
const place = (value: string, label: string) => ({
  value,
  label,
  description: "North Terminal, ground floor",
});

/** A route's preview, or its setup, in the panel of a map of this size. */
export function RouteOnAMap({
  width,
  height,
  part,
  presentation,
  detent,
  sizing,
}: {
  width: number;
  height: number;
  part: "preview" | "setup";
  presentation?: "bottom";
  detent?: "collapsed" | "large";
  sizing?: "content";
}) {
  return (
    <ThemeProvider theme="light">
      <AdaptiveMapShell
        style={{ width, height }}
        map={<div />}
        panelLabel="Route"
        panelPresentation={presentation}
        defaultPanelDetent={detent}
        panelSizing={sizing}
        panel={
          part === "preview" ? (
            <RoutePreviewPanel
              destinationName="Gallery"
              status="ready"
              backLabel="Back"
              continueLabel="Start"
              alert="The lift by the north entrance is closed today, so this way is longer than usual."
              onBack={() => undefined}
              onContinue={() => undefined}
              onOptionSelect={() => undefined}
              options={[
                option("lift", "Step-free", true),
                option("stairs", "Fastest", false),
              ]}
            />
          ) : (
            <div style={{ padding: "0 16px" }}>
              <RouteSetupPanel
                title="Set up a route"
                description="Choose where the route starts and where it ends."
                ready
                continueLabel="Continue"
                closeLabel="Close"
                onClose={() => undefined}
                onContinue={() => undefined}
              >
                <RouteLocationField
                  label="From"
                  location={place("lobby", "North terminal lobby")}
                  options={[]}
                  query=""
                  onQueryChange={() => undefined}
                  onSelect={() => undefined}
                  onClear={() => undefined}
                  clearLabel="Clear start"
                />
                <RouteLocationField
                  label="To"
                  location={place("gallery", "Gallery")}
                  options={[]}
                  query=""
                  onQueryChange={() => undefined}
                  onSelect={() => undefined}
                  onClear={() => undefined}
                  clearLabel="Clear destination"
                />
              </RouteSetupPanel>
            </div>
          )
        }
      />
    </ThemeProvider>
  );
}
