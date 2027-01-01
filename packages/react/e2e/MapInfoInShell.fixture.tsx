import React from "react";
import { AdaptiveMapShell } from "../src/components/AdaptiveMapShell/AdaptiveMapShell";
import { MapControlButton } from "../src/components/MapControlButton/MapControlButton";
import { MapInfo } from "../src/components/MapInfoPanel/MapInfo";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";

const icon = <svg aria-hidden="true" width="24" height="24" />;

/** A map with Exit building and a controls column, and its information. */
export function ExitAndInformation({
  width,
  height,
  dir = "ltr",
  placement = "shell",
}: {
  width: number;
  height: number;
  dir?: "ltr" | "rtl";
  placement?: "overlay" | "shell";
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <ThemeProvider theme="light">
      <div dir={dir} style={{ width, height }}>
        <MapInfo
          open={open}
          onOpenChange={setOpen}
          triggerPlacement={placement}
          content={{ title: "About this map" }}
        >
          <AdaptiveMapShell
            map={<div />}
            panelLabel="Places"
            panel={<p style={{ margin: 0, padding: "0 16px" }}>Places</p>}
            controls={
              <MapControlButton
                icon={icon}
                label="Compass"
                onClick={() => {}}
              />
            }
            controlsTopEnd={
              <MapControlButton
                icon={icon}
                label="Exit Main Mall"
                presentation="labelled"
                onClick={() => {}}
              />
            }
          />
        </MapInfo>
      </div>
    </ThemeProvider>
  );
}
