import { createApp, h, shallowRef, type VNode } from "vue";
import { KozmosButton, KozmosThemeProvider } from "@kozmos-ds/vue";
import {
  KozmosBrandLoader,
  KozmosKeyValueList,
  KozmosMapEditToolbar,
  KozmosOpeningHoursEditor,
  KozmosPropertyField,
  KozmosPropertyPicker,
  type KozmosKeyValueRow,
  type KozmosMapEditToolbarItem,
} from "@kozmos-ds/vue/dashboard";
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
} from "@kozmos-ds/icons/vue";

/**
 * What packages/react/tests/integration/dashboard-host.tsx draws, drawn by
 * the built `@kozmos-ds/vue/dashboard`: the same modules on the same widths
 * under the same test ids, so scripts/check-dashboard-css.mjs reads the
 * sheet over Vue's drawing with `DASHBOARD_FRAMEWORK=vue` as it does over
 * React's. A module added to one host is added to the other.
 */
type Draw = () => VNode | VNode[];
const themed = (defaultTheme: "light" | "dark", draw: Draw) =>
  h(KozmosThemeProvider, { defaultTheme }, { default: draw });
const box = (id: string, width: number, draw: Draw, tag = "div") =>
  h(tag, { "data-testid": id, style: { width: `${width}px` } }, draw());

const Host: Draw = () => [
  ...(["light", "dark"] as const).map((theme) =>
    themed(theme, () =>
      h(KozmosBrandLoader, {
        "data-testid": theme,
        label: "Loading Pointr Cloud",
      }),
    ),
  ),
  themed("light", () => [
    h(KozmosButton, { "data-testid": "under" }, () => "Open"),
    h(KozmosBrandLoader, {
      "data-testid": "overlay",
      label: "Loading",
      overlay: true,
    }),
  ]),
];

// A long toolbar: three groups, so two dividers with their margins.
const TOOLS: KozmosMapEditToolbarItem[] = [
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
const STATES: KozmosMapEditToolbarItem[] = [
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

// A map 420 wide and six items, which fit until the field appears (GAP-576).
// The check shows it, widens it and takes it away through `window`.
const fieldWidth = shallowRef(0);
(
  window as unknown as { setToolbarField: (width: number) => void }
).setToolbarField = (width) => {
  fieldWidth.value = width;
};
const fieldToolbar = () =>
  box("toolbar-field", 420, () =>
    h(
      KozmosMapEditToolbar,
      {
        label: "Geometry tools",
        items: TOOLS.filter((item) => item.type !== "divider").slice(0, 6),
      },
      fieldWidth.value
        ? {
            field: () => [
              h("input", {
                "aria-label": "GeoJSON",
                style: { width: `${fieldWidth.value}px` },
              }),
            ],
          }
        : {},
    ),
  );

const ROWS: KozmosKeyValueRow[] = [
  { id: "a", name: "vendor", type: "text", value: "Acme" },
  { id: "b", name: "public", type: "boolean", value: true },
];
const list = () => h(KozmosKeyValueList, { defaultValue: ROWS });
const states = (theme: string) =>
  box(`toolbar-states-${theme}`, 760, () =>
    h(KozmosMapEditToolbar, {
      label: "Merge tools",
      items: STATES,
      modelValue: "adjust",
    }),
  );

const Modules: Draw = () =>
  themed("light", () => [
    ...[640, 700, 760].map((width) =>
      box(`toolbar-${width}`, width, () =>
        h(KozmosMapEditToolbar, {
          label: "Geometry tools",
          items: TOOLS,
          modelValue: "adjust",
        }),
      ),
    ),
    fieldToolbar(),
    states("light"),
    themed("dark", () => states("dark")),
    h("div", { style: { width: "360px" } }, [
      h(KozmosPropertyPicker, {
        "data-testid": "picker",
        properties: [{ id: "p", name: "Vendor", type: "Text" }],
      }),
    ]),
    box("list-outside", 480, list),
    box("list-inside", 480, list, "form"),
    box("list-mixed", 480, () =>
      h(KozmosKeyValueList, {
        defaultValue: [
          {
            id: "m",
            name: "public",
            type: "boolean",
            value: false,
            mixed: true,
          },
        ],
        mixedLabel: "Multiple values",
      }),
    ),
    box("hours", 640, () => h(KozmosOpeningHoursEditor, { locale: "en-GB" })),
    // A 320 window's column, inside a story's 12 each side, in English and
    // in German's longer words.
    box("hours-narrow", 296, () =>
      h(KozmosOpeningHoursEditor, { locale: "en-GB" }),
    ),
    box("hours-narrow-de", 296, () =>
      h(KozmosOpeningHoursEditor, {
        locale: "de-DE",
        hoursLabel: "Öffnungszeiten",
        closedLabel: "Geschlossen",
        alwaysOpenLabel: "Immer geöffnet",
      }),
    ),
    ...[480, 280].map((width) =>
      box(`property-${width}`, width, () =>
        h(KozmosPropertyField, { name: "Extra", onRemove: () => {} }, list),
      ),
    ),
  ]);

createApp({
  render: (window as { __dashboardModules?: boolean }).__dashboardModules
    ? Modules
    : Host,
}).mount("#fixture");
