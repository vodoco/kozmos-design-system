import React from "react";
import { AdaptiveMapShell } from "../src/components/AdaptiveMapShell/AdaptiveMapShell";
import { FloorSelector } from "../src/components/FloorSelector/FloorSelector";
import { MapControlButton } from "../src/components/MapControlButton/MapControlButton";
import { MapStatusPill } from "../src/components/MapStatusPill/MapStatusPill";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";

/**
 * A route notice in the shell's status slot, between step-free and the
 * floors, on a map of the size asked for. Its words are drawn in a font every
 * machine has, so the lines they take are the same on each.
 */
export function NoticeOnAMap({
  width,
  height,
  words,
}: {
  width: number;
  height: number;
  words: string;
}) {
  return (
    <ThemeProvider theme="light">
      <AdaptiveMapShell
        style={{ width, height }}
        map={<div />}
        panel={<p className="m-0 px-4">Directions</p>}
        panelDetents={["collapsed"]}
        controlsBottomStart={
          <MapControlButton
            data-testid="start"
            icon={<svg aria-hidden="true" width="24" height="24" />}
            label="Step-free"
            onClick={() => undefined}
          />
        }
        controlsBottomEnd={
          <div data-testid="end">
            <FloorSelector
              floors={["2", "1", "G"]}
              selectedFloor="1"
              variant="collapsible"
              onFloorSelect={() => undefined}
            />
          </div>
        }
        status={
          <MapStatusPill
            data-testid="notice"
            tone="info"
            style={{ fontFamily: "Arial, 'Liberation Sans', sans-serif" }}
          >
            {words}
          </MapStatusPill>
        }
      />
    </ThemeProvider>
  );
}
