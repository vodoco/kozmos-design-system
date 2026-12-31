import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref } from "vue";
import {
  Circle,
  Code02,
  Divider,
  FlipBackward,
  FlipForward,
  MarkerPin01,
  Merge,
  Pencil01,
  Pentagon,
  RefreshCcw01,
  Ruler,
  ScissorsCut01,
  Transform,
  XSquare,
} from "@kozmos-ds/icons/vue";
import { KozmosButton } from "../../components/Button/Button";
import { KozmosInput } from "../../components/Input/Input";
import { KozmosTourStep } from "../../components/TourStep/TourStep";
import {
  KozmosMapEditToolbar,
  mapEditToolbarItem,
  type KozmosMapEditToolbarAction,
  type KozmosMapEditToolbarItem,
  type KozmosMapEditToolbarTool,
} from "../index";

/**
 * Vue's MapEditToolbar, a Dashboard module (`@kozmos-ds/vue/dashboard`): the
 * stories React's has, with the same names and args, each one of Pointr
 * Cloud's toolbars (CLOUD-UI-005): the part is the same, the items the
 * product's, their icons named exports of `@kozmos-ds/icons/vue`.
 * test/parity draws each of React's in both and holds Vue's render to
 * React's.
 */
type Args = Record<string, unknown>;

const undo: KozmosMapEditToolbarAction = {
  type: "action",
  id: "undo",
  label: "Undo",
  icon: FlipBackward,
};
const redo: KozmosMapEditToolbarAction = {
  type: "action",
  id: "redo",
  label: "Redo",
  icon: FlipForward,
};
const clear: KozmosMapEditToolbarAction = {
  type: "action",
  id: "clear",
  label: "Clear",
  icon: XSquare,
};
const reset: KozmosMapEditToolbarAction = {
  type: "action",
  id: "reset",
  label: "Reset",
  icon: RefreshCcw01,
};
const draw: KozmosMapEditToolbarTool = {
  type: "tool",
  id: "draw",
  label: "Draw",
  icon: Pencil01,
};
const adjust: KozmosMapEditToolbarTool = {
  type: "tool",
  id: "adjust",
  label: "Adjust",
  icon: Transform,
};
const cutOut: KozmosMapEditToolbarTool = {
  type: "tool",
  id: "cut-out",
  label: "Cut-out",
  icon: ScissorsCut01,
};
const split: KozmosMapEditToolbarTool = {
  type: "tool",
  id: "split",
  label: "Split",
  icon: Divider,
};
const straighten: KozmosMapEditToolbarAction = {
  type: "action",
  id: "straighten",
  label: "Straighten",
  icon: Ruler,
};
/** MAP-619's Merge, with fewer than two areas selected. */
const merge: KozmosMapEditToolbarAction = {
  type: "action",
  id: "merge",
  label: "Merge",
  icon: Merge,
  disabled: true,
  disabledReason: "Select two areas to merge them",
};
const divider: KozmosMapEditToolbarItem = { type: "divider" };
const off = <T extends KozmosMapEditToolbarTool | KozmosMapEditToolbarAction>(
  item: T,
): T => ({
  ...item,
  disabled: true,
});

/**
 * Create, no geometry yet, written out: the card's example. The other
 * modes below are built from the items above.
 */
const CREATE_ITEMS: KozmosMapEditToolbarItem[] = [
  { type: "tool", id: "polygon", label: "Polygon", icon: Pentagon },
  { type: "tool", id: "point", label: "Point", icon: MarkerPin01 },
  { type: "tool", id: "circle", label: "Circle", icon: Circle },
  { type: "divider" },
  { type: "tool", id: "json", label: "JSON", icon: Code02 },
  { type: "divider" },
  {
    type: "action",
    id: "undo",
    label: "Undo",
    icon: FlipBackward,
    disabled: true,
  },
  {
    type: "action",
    id: "redo",
    label: "Redo",
    icon: FlipForward,
    disabled: true,
  },
  { type: "action", id: "clear", label: "Clear", icon: XSquare },
];

/** Cloud's other toolbars, by mode. */
const MAP_EDIT_MODES = {
  drawPolygon: [
    { ...draw, tooltip: "Double click to finish drawing" },
    off(split),
    off(straighten),
    divider,
    off(undo),
    off(redo),
    clear,
  ],
  drawCircle: [
    draw,
    off(split),
    off(straighten),
    divider,
    off(undo),
    off(redo),
    clear,
  ],
  drawPoint: [draw, divider, off(undo), off(redo), clear],
  geometrySet: [
    adjust,
    divider,
    cutOut,
    split,
    straighten,
    divider,
    undo,
    off(redo),
    clear,
  ],
  merging: [adjust, divider, cutOut, split, merge, divider, undo, clear],
  json: [undo, off(redo), clear, reset],
  editExisting: [
    adjust,
    divider,
    cutOut,
    split,
    straighten,
    divider,
    undo,
    redo,
    clear,
    reset,
  ],
} satisfies Record<string, KozmosMapEditToolbarItem[]>;

const meta: Meta<Args> = {
  title: "Vue/Dashboard/MapEditToolbar",
  component: KozmosMapEditToolbar,
  args: {
    label: "Geometry tools",
    items: CREATE_ITEMS,
  },
  argTypes: { items: { control: false } },
  render: (args) => ({
    setup: () => () => h(KozmosMapEditToolbar, args as never),
  }),
};

export default meta;
type Story = StoryObj<Args>;

/**
 * Create, no geometry yet: the three shapes and JSON are tools, then the
 * history and Clear. Undo and Redo wait for something to undo.
 */
export const Create: Story = {};

/** Drawing a polygon: Draw is the tool, Split and Straighten wait for a shape. */
export const DrawPolygon: Story = {
  args: { items: MAP_EDIT_MODES.drawPolygon, defaultValue: "draw" },
};

/** Drawing a circle: as a polygon, with Cloud's hint left to the guidance strip. */
export const DrawCircle: Story = {
  args: { items: MAP_EDIT_MODES.drawCircle, defaultValue: "draw" },
};

/** Placing a point: Draw alone, then the history and Clear. */
export const DrawPoint: Story = {
  args: { items: MAP_EDIT_MODES.drawPoint, defaultValue: "draw" },
};

/**
 * A geometry is set: Adjust is the tool; Cut-out and Split are tools too,
 * and Straighten an action, done once.
 */
export const GeometrySet: Story = {
  args: { items: MAP_EDIT_MODES.geometrySet, defaultValue: "adjust" },
};

/**
 * JSON: a labelled GeoJSON field takes the tools' place, a KozmosInput in
 * the card, outside the items' arrow-key order.
 */
export const Json: Story = {
  args: { items: MAP_EDIT_MODES.json },
  render: (args) => ({
    setup: () => () =>
      h(KozmosMapEditToolbar, args as never, {
        field: () =>
          h(KozmosInput, {
            "aria-label": "GeoJSON",
            placeholder: "Paste GeoJSON",
          }),
      }),
  }),
};

/** Editing a saved geometry: the geometry-set toolbar, and Reset. */
export const EditExisting: Story = {
  args: { items: MAP_EDIT_MODES.editExisting, defaultValue: "adjust" },
};

/**
 * On a narrow map the items that do not fit go, from the end, into a More
 * menu, never off the screen: Cloud's toolbar ran off a 1280 window.
 */
export const NarrowMap: Story = {
  args: { items: MAP_EDIT_MODES.editExisting, defaultValue: "adjust" },
  render: (args) => ({
    setup: () => () =>
      h("div", { style: { inlineSize: "320px" } }, [
        h(KozmosMapEditToolbar, args as never),
      ]),
  }),
};

/** Right to left, the first item is on the right, and the arrows follow. */
export const RightToLeft: Story = {
  args: { items: MAP_EDIT_MODES.geometrySet, defaultValue: "adjust" },
  render: (args) => ({
    setup: () => () =>
      h("div", { dir: "rtl" }, [h(KozmosMapEditToolbar, args as never)]),
  }),
};

/**
 * Merge's reason shown open, with no pointer or focus on it: the product
 * names the item in `openTooltip` (GAP-328). Escape puts it away.
 */
export const TooltipShown: Story = {
  args: {
    items: MAP_EDIT_MODES.merging,
    defaultValue: "adjust",
    openTooltip: "merge",
  },
  decorators: [
    // Room for it over the toolbar.
    () => ({
      template: '<div style="padding-block-start: 3rem"><story /></div>',
    }),
  ],
};

/**
 * A tour step on one item: `mapEditToolbarItem` gives the step the item, or
 * the More button while the item is in its menu, as on a phone (GAP-328).
 */
export const TourStepOnAnItem: Story = {
  args: { items: MAP_EDIT_MODES.editExisting, defaultValue: "adjust" },
  render: (args, { viewMode }) => ({
    setup: () => {
      const toolbar = ref<InstanceType<typeof KozmosMapEditToolbar> | null>(
        null,
      );
      // Shut on the docs page, where an open step would dim the page's text.
      const open = ref(viewMode !== "docs");
      const target = mapEditToolbarItem(toolbar, "straighten");
      const close = () => {
        open.value = false;
      };
      return () =>
        h("div", { style: { minBlockSize: "20rem" } }, [
          h(KozmosMapEditToolbar, {
            ...(args as object),
            ref: toolbar,
          } as never),
          h(
            KozmosButton,
            {
              variant: "ghost",
              onClick: () => {
                open.value = true;
              },
            },
            () => "Start the tour",
          ),
          h(
            KozmosTourStep,
            {
              open: open.value,
              target,
              nextLabel: "Done",
              onNext: close,
              onClose: close,
            },
            {
              tourLabel: () => "Edit a shape",
              title: () => "Straighten the walls",
              body: () =>
                "Straighten turns every corner that is nearly square into a right angle.",
            },
          ),
        ]);
    },
  }),
};
