import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, ThemeProvider } from "@kozmos-ds/react";
import {
  BrandLoader,
  KeyValueList,
  MapEditToolbar,
  OpeningHoursEditor,
  PropertyField,
  PropertyPicker,
  type KeyValueRow,
  type MapEditToolbarItem,
} from "@kozmos-ds/react/dashboard";
import {
  Circle,
  Code02,
  Divider,
  FlipBackward,
  FlipForward,
  MarkerPin01,
  Pentagon,
  RefreshCcw01,
  Ruler,
  ScissorsCut01,
  Transform,
  XSquare,
} from "@kozmos-ds/icons";

/**
 * The Dashboard entry in the built package, for scripts/check-dashboard-css.mjs
 * (decision 183): a BrandLoader in place, light and dark, and one over the
 * page, drawn from @kozmos-ds/react/dashboard with dashboard.css loaded after
 * style.css.
 */
function Host() {
  return (
    <>
      <ThemeProvider defaultTheme="light">
        <BrandLoader data-testid="light" label="Loading Pointr Cloud" />
      </ThemeProvider>
      <ThemeProvider defaultTheme="dark">
        <BrandLoader data-testid="dark" label="Loading Pointr Cloud" />
      </ThemeProvider>
      <ThemeProvider defaultTheme="light">
        <Button data-testid="under">Open</Button>
        <BrandLoader data-testid="overlay" label="Loading" overlay />
      </ThemeProvider>
    </>
  );
}

// A long toolbar: three groups, so two dividers with their margins.
const TOOLS: MapEditToolbarItem[] = [
  { type: "tool", id: "polygon", label: "Polygon", icon: Pentagon },
  { type: "tool", id: "point", label: "Point", icon: MarkerPin01 },
  { type: "tool", id: "circle", label: "Circle", icon: Circle },
  { type: "divider" },
  { type: "action", id: "json", label: "JSON", icon: Code02 },
  { type: "divider" },
  { type: "tool", id: "adjust", label: "Adjust", icon: Transform },
  { type: "tool", id: "cut", label: "Cut-out", icon: ScissorsCut01 },
  { type: "tool", id: "split", label: "Split", icon: Divider },
  { type: "action", id: "straighten", label: "Straighten", icon: Ruler },
  { type: "divider" },
  { type: "action", id: "undo", label: "Undo", icon: FlipBackward },
  { type: "action", id: "redo", label: "Redo", icon: FlipForward },
  { type: "action", id: "clear", label: "Clear", icon: XSquare },
  { type: "action", id: "reset", label: "Reset", icon: RefreshCcw01 },
];

// One of each state: chosen, enabled tool and action, disabled with a
// reason (decision 217), and disabled without one.
const STATES: MapEditToolbarItem[] = [
  { type: "tool", id: "adjust", label: "Adjust", icon: Transform },
  { type: "tool", id: "point", label: "Point", icon: MarkerPin01 },
  { type: "action", id: "redo", label: "Redo", icon: FlipForward },
  {
    type: "tool",
    id: "merge",
    label: "Merge",
    icon: Divider,
    disabled: true,
    disabledReason: "Select two areas to merge them",
  },
  {
    type: "action",
    id: "clear",
    label: "Clear",
    icon: XSquare,
    disabled: true,
    disabledReason: "Nothing to clear",
  },
  { type: "tool", id: "split", label: "Split", icon: Divider, disabled: true },
  {
    type: "action",
    id: "undo",
    label: "Undo",
    icon: FlipBackward,
    disabled: true,
  },
];

/**
 * A map 420 wide and six items, which fit until the field appears (GAP-576).
 * The check shows it, widens it and takes it away through `window`.
 */
function FieldToolbar() {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    (
      window as unknown as { setToolbarField: typeof setWidth }
    ).setToolbarField = setWidth;
  }, []);
  return (
    <div data-testid="toolbar-field" style={{ width: 420 }}>
      <MapEditToolbar
        label="Geometry tools"
        items={TOOLS.filter((item) => item.type !== "divider").slice(0, 6)}
        field={
          width ? <input aria-label="GeoJSON" style={{ width }} /> : undefined
        }
      />
    </div>
  );
}

const ROWS: KeyValueRow[] = [
  { id: "a", name: "vendor", type: "text", value: "Acme" },
  { id: "b", name: "public", type: "boolean", value: true },
];

/**
 * The other modules, drawn when the check sets `window.__dashboardModules`
 * (the loader's overlay above would make them inert): MapEditToolbar on maps
 * 640, 700 and 760 wide, a PropertyPicker, a KeyValueList outside and
 * inside a <form>, an OpeningHoursEditor 640 wide and in a 296 column, and a
 * PropertyField round a KeyValueList in a panel 480 and 280 wide.
 */
function Modules() {
  return (
    <ThemeProvider defaultTheme="light">
      {[640, 700, 760].map((width) => (
        <div key={width} data-testid={`toolbar-${width}`} style={{ width }}>
          <MapEditToolbar label="Geometry tools" items={TOOLS} value="adjust" />
        </div>
      ))}
      <FieldToolbar />
      {/* Decision 226: every state of an item, in light and in dark
          (check-dashboard-css reads their colours), with decision 217's
          disabled reason beside the plain disabled. */}
      <div data-testid="toolbar-states-light" style={{ width: 760 }}>
        <MapEditToolbar label="Merge tools" items={STATES} value="adjust" />
      </div>
      <ThemeProvider defaultTheme="dark">
        <div data-testid="toolbar-states-dark" style={{ width: 760 }}>
          <MapEditToolbar label="Merge tools" items={STATES} value="adjust" />
        </div>
      </ThemeProvider>
      <div style={{ width: 360 }}>
        <PropertyPicker
          data-testid="picker"
          properties={[{ id: "p", name: "Vendor", type: "Text" }]}
        />
      </div>
      <div data-testid="list-outside" style={{ width: 480 }}>
        <KeyValueList defaultValue={ROWS} />
      </div>
      <form data-testid="list-inside" style={{ width: 480 }}>
        <KeyValueList defaultValue={ROWS} />
      </form>
      <div data-testid="list-mixed" style={{ width: 480 }}>
        <KeyValueList
          defaultValue={[
            {
              id: "m",
              name: "public",
              type: "boolean",
              value: false,
              mixed: true,
            },
          ]}
          mixedLabel="Multiple values"
        />
      </div>
      <div data-testid="hours" style={{ width: 640 }}>
        <OpeningHoursEditor locale="en-GB" />
      </div>
      {/* A 320 window's column, inside a story's 12 each side, in English
          and in German's longer words. */}
      <div data-testid="hours-narrow" style={{ width: 296 }}>
        <OpeningHoursEditor locale="en-GB" />
      </div>
      <div data-testid="hours-narrow-de" style={{ width: 296 }}>
        <OpeningHoursEditor
          locale="de-DE"
          hoursLabel="Öffnungszeiten"
          closedLabel="Geschlossen"
          alwaysOpenLabel="Immer geöffnet"
        />
      </div>
      {[480, 280].map((width) => (
        <div key={width} data-testid={`property-${width}`} style={{ width }}>
          <PropertyField name="Extra" onRemove={() => {}}>
            <KeyValueList defaultValue={ROWS} />
          </PropertyField>
        </div>
      ))}
    </ThemeProvider>
  );
}

createRoot(document.getElementById("fixture")!).render(
  (window as { __dashboardModules?: boolean }).__dashboardModules ? (
    <Modules />
  ) : (
    <Host />
  ),
);
