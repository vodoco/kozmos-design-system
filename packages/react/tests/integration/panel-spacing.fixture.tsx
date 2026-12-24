import { createRoot } from "react-dom/client";
import {
  AdaptiveMapShell,
  AICompanionPanel,
  BrowseCategoriesPanel,
  POIDetailPanel,
  ThemeProvider,
} from "@kozmos-ds/react";

type Config = {
  side: boolean;
  header: boolean;
  grip: boolean;
  long: boolean;
  details: boolean;
  /** The details card's last row: what is there with no actions and no body. */
  ends?: "location" | "favourite" | "description" | "actions";
  /** The details card on its own, a bordered card outside any shell. */
  card?: "inline" | "panel";
  rtl: boolean;
  instance?: string;
  /** The assistant as the panel's content (GAP-121). */
  assistant?: boolean;
  /**
   * The sheet rests at medium, with large too under a grip, rather than
   * fitting its content. The assistant fills its panel, so a sheet fitted to
   * it has no height of its own: Chromium and Firefox keep the 160 they first
   * measured, while WebKit 26.0 grows it 16px a measurement to its largest
   * height, where the fitted and large detents fold into one and the grip
   * goes.
   */
  medium?: boolean;
  /** The assistant alone, outside any shell. */
  standalone?: boolean;
  /** The category browser, a part with an end padding of its own. */
  browse?: boolean;
};
declare global {
  interface Window {
    renderPanelSpacing: (config: Config) => void;
  }
}
const root = createRoot(document.getElementById("root")!);
const assistant = (
  <AICompanionPanel open title="Assistant" onClose={() => {}}>
    <div style={{ height: 300 }}>Thread</div>
  </AICompanionPanel>
);
const details = (
  presentation: "inline" | "sheet" | "panel",
  ends: Config["ends"],
) => (
  <POIDetailPanel
    poi={{
      id: "cafe",
      name: "Harbour Coffee",
      ...(ends && { floorId: "G", floorLabel: "Ground floor" }),
      ...(ends === "description" && { description: "Coffee by the water." }),
      actions:
        ends === "actions"
          ? ["navigate"]
          : ends === "favourite"
            ? ["favourite"]
            : [],
      media: [],
    }}
    actionLabels={{
      navigate: "Go",
      favourite: "Favourite",
      bookmark: "Save",
      share: "Share",
      order: "Order",
    }}
    onAction={() => {}}
    onClose={() => {}}
    presentation={presentation}
  />
);
window.renderPanelSpacing = (config) =>
  root.render(
    <ThemeProvider dir={config.rtl ? "rtl" : "ltr"} defaultTheme="light">
      {config.card ? (
        <div style={{ width: 390 }}>{details(config.card, config.ends)}</div>
      ) : config.standalone ? (
        <div data-standalone style={{ width: 390, height: 500 }}>
          {assistant}
        </div>
      ) : (
        <AdaptiveMapShell
          key={config.instance ?? JSON.stringify(config)}
          style={{ width: config.side ? 900 : 390, height: 800 }}
          map={<div>Map</div>}
          panelPresentation={config.side ? "side" : "bottom"}
          panelDetents={
            config.medium
              ? config.grip
                ? ["medium", "large"]
                : ["medium"]
              : config.grip
                ? ["content", "large"]
                : ["content"]
          }
          panelDetent={config.medium ? "medium" : "content"}
          panelHeader={
            config.header ? (
              <div data-spacing-header style={{ height: 44 }}>
                Search places
              </div>
            ) : undefined
          }
          panel={
            config.assistant ? (
              assistant
            ) : config.browse ? (
              <BrowseCategoriesPanel
                categories={Array.from({ length: 8 }, (_, index) => ({
                  id: `category-${index}`,
                  label: `Category ${index + 1}`,
                }))}
                onSelect={() => {}}
                renderIcon={() => <span style={{ width: 24, height: 24 }} />}
              />
            ) : config.details ? (
              details("sheet", config.ends)
            ) : (
              <div
                data-spacing-content
                style={{ height: config.long ? 1200 : 300 }}
              >
                First result
              </div>
            )
          }
        />
      )}
    </ThemeProvider>,
  );
