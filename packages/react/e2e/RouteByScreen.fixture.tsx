import React from "react";
import { AdaptiveMapShell } from "../src/components/AdaptiveMapShell/AdaptiveMapShell";
import { Itinerary } from "../src/components/Itinerary/Itinerary";
import { ManoeuvreCard } from "../src/components/ManoeuvreCard/ManoeuvreCard";
import { MapAttribution } from "../src/components/MapAttribution/MapAttribution";
import { MapControlButton } from "../src/components/MapControlButton/MapControlButton";
import { MapInfo } from "../src/components/MapInfoPanel/MapInfo";
import { RouteSummary } from "../src/components/RouteSummary/RouteSummary";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";

const steps = Array.from({ length: 14 }, (_, index) => ({
  id: `${index}`,
  instruction: `Walk past shop ${index + 1}`,
  type: "straight" as const,
}));

/**
 * A route as an app gives it to any screen: the turn, the summary and the steps
 * in the panel. On a desktop it is read, with no live position (decision 351).
 */
export function WalkedRoute({
  width,
  height,
  dir = "ltr",
  corners = false,
}: {
  width: number;
  height: number;
  dir?: "ltr" | "rtl";
  /** Draws the logo, and a button in each corner of the foot. */
  corners?: boolean;
}) {
  const [detent, setDetent] = React.useState<"collapsed" | "large">(
    "collapsed",
  );
  const [desktop, setDesktop] = React.useState(false);
  return (
    <ThemeProvider theme="light">
      <div dir={dir} style={{ width, height }}>
        <MapInfo content={{ title: "About this map" }} triggerPlacement="shell">
          <AdaptiveMapShell
            map={<div />}
            attribution={corners && <MapAttribution credits={[]} />}
            controlsBottomStart={
              corners && <MapControlButton icon={<i />} label="Step-free" />
            }
            controlsBottomEnd={
              corners && <MapControlButton icon={<i />} label="Location" />
            }
            panelLabel="Directions"
            onLayoutChange={({ screen }) => setDesktop(screen === "desktop")}
            topBar={
              <ManoeuvreCard
                type="right"
                instruction="Turn right"
                expanded={false}
                onToggle={() => setDetent("large")}
              />
            }
            panelDetents={["collapsed", "large"]}
            panelDetent={detent}
            onPanelDetentChange={(next) =>
              setDetent(next as "collapsed" | "large")
            }
            panelHeader={
              <div style={{ paddingInline: 16 }}>
                <RouteSummary
                  destination="Gate 3"
                  durationText="6 min"
                  distanceText="120 m"
                  {...(desktop
                    ? { onClose: () => {} }
                    : { onEndRoute: () => {} })}
                />
              </div>
            }
            panel={
              <div style={{ paddingInline: 16 }}>
                <Itinerary
                  origin="Entrance"
                  steps={steps.map((step, index) => ({
                    ...step,
                    current: !desktop && index === 0,
                  }))}
                  destination="Gate 3"
                />
              </div>
            }
          />
        </MapInfo>
      </div>
    </ThemeProvider>
  );
}

/** A sheet fitted to a box of this height. */
export function FittedSheet({
  width,
  height,
  holds,
  detents,
}: {
  width: number;
  height: number;
  holds: number;
  detents?: ("collapsed" | "content")[];
}) {
  return (
    <ThemeProvider theme="light">
      <AdaptiveMapShell
        style={{ width, height }}
        map={<div />}
        panelLabel="Directions"
        panelSizing="content"
        panelDetents={detents}
        panel={<div style={{ height: holds }} />}
      />
    </ThemeProvider>
  );
}
