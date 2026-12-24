import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AdaptiveMapShell,
  MapAttribution,
  MapControlsGroup,
  MapStatusPill,
  Button,
  ThemeProvider,
} from "@kozmos-ds/react";
import type { AdaptiveMapLayoutSnapshot, PanelDetent } from "@kozmos-ds/react";
interface Config {
  width?: number;
  height?: number;
  dir?: "ltr" | "rtl";
  panel?: boolean;
  large?: boolean;
  keyboard?: number;
  credits?: boolean;
  long?: boolean;
  detent?: PanelDetent;
  tallBrand?: boolean;
  /**
   * "small": both corners one 44-tall, 120-wide control, as a phone's step-free and floor buttons.
   * "wide": both 170 wide, over the logo on any phone. "start" and "end": that corner alone.
   */
  corners?: boolean | "small" | "wide" | "start" | "end";
  /**
   * What the start corner holds on a product's map (decision 236), in place of the corners' own:
   * the location control while browsing, step-free alone while navigating. Its words show for a
   * moment as it changes.
   */
  tracking?: "location" | "step-free";
  panelPlacement?: "start" | "end";
  /** A top bar this tall, as an opened direction card is. */
  barHeight?: number;
  /** The Pointr logo alone, with no third-party credits. */
  brandOnly?: boolean;
  /** A brand of words, which wrap onto a second line in a narrow shell. */
  wordBrand?: boolean;
  /** The legacy top controls; on unless false. "tall": a column taller than the map. */
  info?: boolean | "tall";
  /** A message in the status slot. */
  status?: boolean;
  /** MapAttribution's showCredits; unset, its default (off on a phone while the logo shows, decision 246). */
  showCredits?: boolean;
  /** MapAttribution's showBrand; on unless false. */
  showBrand?: boolean;
}
function Tracking({ mode }: { mode: "location" | "step-free" }) {
  const [on, setOn] = useState(false);
  return (
    <MapControlsGroup
      onMyLocation={() => setOn((value) => !value)}
      locationState={on ? "following" : "off"}
      locationLabel="Focus"
      locationStateLabel={on ? "On" : "Off"}
      locationLabelPlacement="stacked"
      locationRevealOnChange
      onStepFreeChange={mode === "step-free" ? setOn : undefined}
      stepFree={on}
    />
  );
}
const root = createRoot(document.getElementById("root")!);
declare global {
  interface Window {
    renderAttributionShell: (config: Config) => void;
    attributionLayout: AdaptiveMapLayoutSnapshot;
  }
}
window.renderAttributionShell = ({
  width = 390,
  height = 720,
  dir = "ltr",
  panel = false,
  large = false,
  keyboard = 0,
  credits = true,
  long = false,
  detent,
  tallBrand = false,
  corners = true,
  tracking,
  panelPlacement = "end",
  barHeight,
  brandOnly = false,
  wordBrand = false,
  info = true,
  status = false,
  showCredits,
  showBrand = true,
}) =>
  root.render(
    <ThemeProvider dir={dir}>
      <AdaptiveMapShell
        style={{ width, height }}
        data-testid="shell"
        panelPlacement={panelPlacement}
        map={<div />}
        topBar={
          barHeight ? (
            <div data-testid="bar" style={{ height: barHeight }}>
              Opened card
            </div>
          ) : (
            <Button>Search</Button>
          )
        }
        controls={
          info ? (
            <Button style={info === "tall" ? { height: 900 } : undefined}>
              Info
            </Button>
          ) : undefined
        }
        status={
          status ? (
            <MapStatusPill tone="progress">Calculating a route</MapStatusPill>
          ) : undefined
        }
        controlsBottomStart={
          tracking ? (
            <Tracking key={tracking} mode={tracking} />
          ) : corners && corners !== "end" ? (
            <Button
              data-testid="start"
              style={
                corners === "small"
                  ? { height: 44, width: 120 }
                  : corners === "wide"
                    ? { width: 170 }
                    : undefined
              }
            >
              Step-free route
            </Button>
          ) : undefined
        }
        controlsBottomEnd={
          corners && corners !== "start" ? (
            <Button
              data-testid="end"
              style={
                corners === "small"
                  ? { height: 44, width: 120 }
                  : corners === "wide"
                    ? { height: 140, width: 170 }
                    : { height: 140 }
              }
            >
              Floor and zoom
            </Button>
          ) : undefined
        }
        attribution={
          credits ? (
            <MapAttribution
              showCredits={showCredits}
              showBrand={showBrand}
              brand={
                tallBrand ? (
                  <div style={{ height: 180 }}>Custom brand</div>
                ) : wordBrand ? (
                  <div style={{ fontSize: 16, lineHeight: "20px" }}>
                    Pointr indoor maps partner
                  </div>
                ) : undefined
              }
              credits={
                brandOnly
                  ? []
                  : [
                      {
                        id: "a",
                        label: long
                          ? "Outdoor map contributors ".repeat(8)
                          : "© Indoor and outdoor contributors",
                        href: "https://example.com",
                      },
                    ]
              }
            />
          ) : undefined
        }
        panel={panel ? <div style={{ height: 900 }}>Details</div> : undefined}
        panelDetent={detent ?? (large ? "large" : "collapsed")}
        safeAreaInsets={{ bottom: keyboard }}
        onLayoutChange={(value) => {
          window.attributionLayout = value;
        }}
      />
    </ThemeProvider>,
  );
