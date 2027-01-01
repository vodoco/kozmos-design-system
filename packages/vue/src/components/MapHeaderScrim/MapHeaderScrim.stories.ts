import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { Settings01 } from "@kozmos-ds/icons/vue";
import {
  KozmosAdaptiveMapShell,
  KozmosDesignConfigProvider,
  KozmosHeading,
  KozmosLocationPin,
  KozmosMapControlButton,
  KozmosMapHeaderScrim,
  KozmosMapView,
  KozmosStack,
  KozmosText,
} from "../../index";

/**
 * Vue's MapHeaderScrim: the stories React's has, with the same names.
 * test/parity/map-header-scrim.parity.spec.ts draws them in both.
 */
const meta: Meta<typeof KozmosMapHeaderScrim> = {
  title: "Vue/SDK/Map controls/MapHeaderScrim",
  component: KozmosMapHeaderScrim,
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<Record<string, unknown>>;

/** A stand-in for the map: rooms in rows, some of them marked. */
const rooms = () =>
  h(
    "div",
    {
      "aria-hidden": "true",
      style: {
        position: "absolute",
        inset: 0,
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gridAutoRows: "72px",
        gap: "12px",
        padding: "12px",
        overflow: "hidden",
        background: "var(--primitives-colors-background-200)",
      },
    },
    Array.from({ length: 18 }, (_, index) =>
      h(
        "div",
        {
          style: {
            borderRadius: "4px",
            padding: "8px",
            background:
              index % 4 === 1
                ? "var(--semantics-emotion-themed-surface)"
                : "var(--primitives-colors-background-0)",
          },
        },
        h(KozmosText, { size: "xs" }, () => `Room ${index + 1}`),
      ),
    ),
  );

const pins = () =>
  [
    { left: "24%", top: "74px" },
    { left: "61%", top: "52px" },
    { left: "44%", top: "250px" },
  ].map((at, index) =>
    h(
      "div",
      { style: { position: "absolute", ...at } },
      h(KozmosLocationPin, { label: `Beacon ${index + 1}`, number: index + 1 }),
    ),
  );

/** The header an app puts over it: its words in the text ink, and its action
 *  on a surface of its own. */
const header = () =>
  h(
    KozmosStack,
    {
      direction: "row",
      justify: "between",
      align: "center",
      class: "p-4",
      style: { position: "relative" },
    },
    () => [
      h(KozmosStack, { gap: 1 }, () => [
        h(KozmosText, { size: "sm" }, () => "North building · Level 1"),
        h(KozmosHeading, { level: 3, as: "h2" }, () => "Installation"),
      ]),
      h(
        KozmosMapControlButton,
        { label: "Settings", onClick: () => {} },
        { icon: () => h(Settings01) },
      ),
    ],
  );

const headerOnTheMap = () =>
  h("div", { style: { position: "relative", height: "360px" } }, [
    rooms(),
    pins(),
    h(KozmosMapHeaderScrim),
    header(),
  ]);

/** Over the map and under the header's words. */
export const Default: Story = { render: () => headerOnTheMap };

/** In KozmosAdaptiveMapShell: the scrim after the map, in its `map` slot, and
 *  the words in `top-bar`. */
export const InTheMapShell: Story = {
  render: () => () =>
    h(
      KozmosAdaptiveMapShell,
      { class: "h-[42rem]" },
      {
        map: () => [
          h(
            KozmosMapView,
            { variant: "fill", mapLabel: "North building, Level 1" },
            () => [rooms(), pins()],
          ),
          h(KozmosMapHeaderScrim),
        ],
        topBar: header,
      },
    ),
};

/** With transparency reduced, a plain fade of surface 0. */
export const ReducedTransparency: Story = {
  render: () => () =>
    h(
      KozmosDesignConfigProvider,
      {
        config: {
          accessibility: { reduceMotion: false, reduceTransparency: true },
        },
      },
      headerOnTheMap,
    ),
};
