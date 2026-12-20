import { createRoot } from "react-dom/client";
import {
  Accessibility,
  InfoCircle,
  LogOut01,
  NavigationPointer01,
} from "@kozmos-ds/icons";
import {
  AdaptiveMapShell,
  Button,
  FloorSelector,
  MapAttribution,
  MapControlButton,
  MapControlsGroup,
  MapOverlay,
  MapStatusPill,
  SearchBar,
  ThemeProvider,
} from "@kozmos-ds/react";
import { MapBrowseFlow } from "../../../../apps/docs/stories/examples/MapBrowseFlow";

/**
 * Every floating part the map draws, in each place it floats, for
 * scripts/check-map-shadows.mjs (GAP-334): the shell's stories as Storybook
 * draws them (the information button alone in the controls column, the map's
 * error, every slot at once on a phone and beside a side panel), a controls
 * column with the floor lists, the stepper and the zoom pair, a column too tall
 * for its host (it scrolls), a card in the top bar, a MapOverlay on the map,
 * and the map browsing example. The check reads each part's shadow against
 * every box that clips it.
 */
export type Scene =
  | "story"
  | "error"
  | "narrow"
  | "phone-slots"
  | "side-slots"
  | "column"
  | "column-scrolling"
  | "top-bar-card"
  | "overlay"
  | "browse-wide"
  | "browse-phone";

const panel = (
  <div className="p-6">
    <h2 className="text-xl font-semibold">Selected place</h2>
    <p className="mt-2 text-sm text-muted-foreground">
      Panel content remains independently scrollable.
    </p>
  </div>
);
const mapFill = (
  <div className="flex h-full items-center justify-center bg-muted text-sm text-muted-foreground">
    Map SDK renderer slot
  </div>
);
const info = (
  <MapControlButton
    icon={<InfoCircle className="h-5 w-5" />}
    label="Map information"
    onClick={() => undefined}
  />
);
const floors = [
  { id: "2", label: "Second floor", shortLabel: "2F" },
  { id: "1", label: "First floor", shortLabel: "1F" },
  { id: "G", label: "Ground floor", shortLabel: "GF" },
];
const column = (
  <div className="flex flex-col items-start gap-4">
    <FloorSelector
      floors={floors}
      selectedFloor="1"
      variant="vertical-list"
      onFloorSelect={() => undefined}
    />
    <FloorSelector
      floors={floors}
      selectedFloor="1"
      variant="compact-stepper"
      onFloorSelect={() => undefined}
    />
    <FloorSelector
      floors={floors}
      selectedFloor="1"
      variant="horizontal-list"
      onFloorSelect={() => undefined}
    />
    <MapControlsGroup onZoomIn={() => undefined} onZoomOut={() => undefined} />
    <MapControlButton
      icon={<NavigationPointer01 className="h-5 w-5" />}
      label="Show my location"
      onClick={() => undefined}
    />
  </div>
);
const slots = {
  controls: undefined,
  topBar: (
    <SearchBar
      aria-label="Search places"
      placeholder="Search"
      value=""
      onChange={() => undefined}
    />
  ),
  controlsTopStart: (
    <MapControlButton
      icon={<LogOut01 className="h-5 w-5" />}
      label="Exit Main Mall"
      presentation="labelled"
      onClick={() => undefined}
    />
  ),
  controlsTopEnd: info,
  status: (
    <MapStatusPill tone="progress">Calculating step-free route</MapStatusPill>
  ),
  controlsBottomStart: (
    <MapControlButton
      icon={<Accessibility className="h-5 w-5" />}
      label="Step-free"
      pressed
      onClick={() => undefined}
    />
  ),
  controlsBottomEnd: (
    <div className="flex flex-col items-end gap-4">
      <FloorSelector
        floors={floors}
        selectedFloor="1"
        variant="collapsible"
        onFloorSelect={() => undefined}
      />
      <MapControlsGroup
        onZoomIn={() => undefined}
        onZoomOut={() => undefined}
      />
    </div>
  ),
  attribution: (
    <MapAttribution
      credits={[{ id: "owner", label: "© Example indoor data" }]}
    />
  ),
  panelDetents: ["collapsed"] as const,
  panel: (
    <div className="px-4">
      <Button>Place details</Button>
    </div>
  ),
};

function Shell({ scene }: { scene: Scene }) {
  switch (scene) {
    case "story":
      return (
        <AdaptiveMapShell
          className="h-[42rem]"
          controls={info}
          map={mapFill}
          panel={panel}
        />
      );
    case "error":
      return (
        <AdaptiveMapShell
          className="h-[42rem]"
          controls={info}
          map={mapFill}
          mapStatus="error"
          mapStatusContent="The map could not load. Check your connection."
        />
      );
    case "narrow":
      return (
        <AdaptiveMapShell
          style={{ width: 360, height: 600 }}
          controls={info}
          map={mapFill}
          panel={panel}
        />
      );
    case "phone-slots":
      return (
        <AdaptiveMapShell
          style={{ width: 390, height: 760 }}
          map={mapFill}
          {...slots}
        />
      );
    case "side-slots":
      return (
        <AdaptiveMapShell
          style={{ width: 1000, height: 600 }}
          map={mapFill}
          {...slots}
          status={<MapStatusPill tone="success">Route updated</MapStatusPill>}
        />
      );
    case "column":
      return (
        <AdaptiveMapShell
          style={{ width: 1000, height: 700 }}
          controls={column}
          map={mapFill}
          panel={panel}
        />
      );
    case "column-scrolling":
      return (
        <AdaptiveMapShell
          style={{ width: 1000, height: 300 }}
          controls={column}
          map={mapFill}
          panel={panel}
        />
      );
    case "top-bar-card":
      return (
        <AdaptiveMapShell
          style={{ width: 1000, height: 600 }}
          topBar={
            <div className="kozmos-reset kozmos-surface-solid rounded-container p-4 shadow-floating">
              <SearchBar
                aria-label="Search places"
                placeholder="Search"
                value=""
                onChange={() => undefined}
              />
            </div>
          }
          controls={info}
          map={mapFill}
          panel={panel}
        />
      );
    case "overlay":
      return (
        <AdaptiveMapShell
          style={{ width: 1000, height: 600 }}
          map={
            <div className="relative h-full bg-muted">
              <MapOverlay position="top-left">
                <MapControlButton
                  icon={<NavigationPointer01 className="h-5 w-5" />}
                  label="Show my location"
                  onClick={() => undefined}
                />
              </MapOverlay>
            </div>
          }
          panel={panel}
        />
      );
    case "browse-wide":
    case "browse-phone":
      return null;
  }
}

const root = createRoot(document.getElementById("root")!);
declare global {
  interface Window {
    renderScene: (
      scene: Scene,
      dir: "ltr" | "rtl",
      theme: "light" | "dark",
    ) => void;
  }
}
window.renderScene = (scene, dir, theme) =>
  root.render(
    scene === "browse-wide" || scene === "browse-phone" ? (
      <div data-testid="scene">
        <MapBrowseFlow
          key={`${scene}-${dir}-${theme}`}
          width={scene === "browse-wide" ? 1200 : 390}
          height={720}
          dir={dir}
        />
      </div>
    ) : (
      <ThemeProvider
        key={`${scene}-${dir}-${theme}`}
        dir={dir}
        defaultTheme={theme}
      >
        <div data-testid="scene" style={{ width: "100%" }}>
          <Shell scene={scene} />
        </div>
      </ThemeProvider>
    ),
  );
