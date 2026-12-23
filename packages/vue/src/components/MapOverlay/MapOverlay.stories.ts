import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { InfoCircle as Info } from "@kozmos-ds/icons/vue";
import {
  KozmosFloorSelector,
  KozmosMapControlButton,
  KozmosMapControlsGroup,
  KozmosMapOverlay,
  KozmosPOICard,
} from "../../index";

/**
 * Vue's MapOverlay: the stories React's has, with the same names and args,
 * each drawn as React's story draws it, inside the KozmosThemeProvider the
 * Storybook's decorator gives every story. test/parity draws each of
 * React's in both and holds Vue's render to React's.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/SDK/Map controls/MapOverlay",
  component: KozmosMapOverlay,
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<Args>;

/** The map's stand-in: a muted field with the renderer's place named. */
const map = (...overlays: ReturnType<typeof h>[]) =>
  h(
    "div",
    {
      class:
        "relative h-[480px] bg-muted overflow-hidden rounded-container border",
    },
    [
      h(
        "div",
        {
          class:
            "absolute inset-0 flex items-center justify-center text-sm text-muted-foreground",
        },
        "Map SDK renderer slot",
      ),
      ...overlays,
    ],
  );

/** React's Default: a POICard as the overlay's children. */
const card = (args: Args) =>
  map(
    h(KozmosMapOverlay, args, () =>
      h(
        KozmosPOICard,
        { title: "Gate A12", subtitle: "Departures" },
        {
          description: () =>
            "Overlay content remains interactive while the map remains pannable outside the content bounds.",
        },
      ),
    ),
  );

export const Default: Story = {
  args: { position: "top-left" },
  render: (args) => ({ setup: () => () => card(args) }),
};

export const BottomCenter: Story = {
  args: { ...Default.args, position: "bottom-center" },
  render: Default.render,
};

/**
 * Map chrome in the map's corners. Each control's floating shadow, and the
 * edge a map control draws around itself, show whole on every side: the
 * overlay keeps that shadow's reach clear around what it holds. The bottom
 * start holds the location control while the visitor browses, and step-free
 * alone while they navigate (decision 236).
 */
export const MapControls: Story = {
  render: () => ({
    setup: () => () =>
      map(
        h(KozmosMapOverlay, { position: "top-left" }, () =>
          h(
            KozmosMapControlButton,
            { label: "Map information", onClick: () => {} },
            { icon: () => h(Info, { class: "h-5 w-5" }) },
          ),
        ),
        h(KozmosMapOverlay, { position: "top-right" }, () =>
          // React's `fn()` handlers: each draws its control.
          h(KozmosMapControlsGroup, {
            label: "Zoom",
            onZoomIn: () => {},
            onZoomOut: () => {},
          }),
        ),
        h(KozmosMapOverlay, { position: "bottom-left" }, () =>
          h(KozmosMapControlsGroup, { onMyLocation: () => {} }),
        ),
        h(KozmosMapOverlay, { position: "bottom-right" }, () =>
          h(KozmosFloorSelector, {
            floors: [
              { id: "2", label: "Second floor", shortLabel: "2F" },
              { id: "1", label: "First floor", shortLabel: "1F" },
              { id: "g", label: "Ground floor", shortLabel: "GF" },
            ],
            selectedFloor: "1",
          }),
        ),
      ),
  }),
};
