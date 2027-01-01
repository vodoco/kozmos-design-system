import type { Decorator, Meta, StoryObj } from "@storybook/vue3";
import { h, type VNode } from "vue";
import { BluetoothOff, Walking } from "@kozmos-ds/icons/vue";
import {
  KozmosMapControlsGroup,
  KozmosMapOverlay,
  KozmosMapStatusPill,
} from "../../index";

/**
 * Vue's MapStatusPill: the stories React's has, with the same names and
 * args, each drawn as React's story draws it, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity draws each of React's in both and holds Vue's render to
 * React's. React's `children` is the default slot; its `icon` node the
 * `icon` slot, drawn from each story's `icon` arg (React's `icon={null}`,
 * no mark, is a slot that draws nothing).
 */
type Args = Record<string, unknown>;

/**
 * On the map's grey, where the pill's surface and its three shadows show,
 * as they will over a map. A story that draws its own map opts out.
 */
const onTheMapGrey: Decorator = (_story, context) =>
  context.parameters.ownMap
    ? { template: "<story />" }
    : {
        template: '<div class="rounded-container bg-muted p-8"><story /></div>',
      };

/** The pill, its words in its default slot and its `icon` arg in its `icon` slot. */
const pill = ({ children, icon, ...props }: Args) => {
  const slots: Record<string, () => VNode[] | string> = {};
  if (children !== undefined) slots.default = () => String(children);
  if (icon !== undefined)
    slots.icon = icon === null ? () => [] : (icon as () => VNode[]);
  return h(KozmosMapStatusPill, props as never, slots);
};

const meta: Meta<Args> = {
  title: "Vue/SDK/Map controls/MapStatusPill",
  component: KozmosMapStatusPill,
  parameters: { layout: "centered" },
  decorators: [onTheMapGrey],
  argTypes: {
    tone: {
      control: "select",
      options: ["neutral", "progress", "success", "danger", "warning", "info"],
    },
    live: { control: "select", options: ["polite", "assertive", "off"] },
    icon: { control: false },
  },
  render: (args) => ({ setup: () => () => pill(args) }),
};

export default meta;
type Story = StoryObj<Args>;

// PositionStatus, in the board's order after the plainest use.

/** The system's arc, turning in the theme's blue; it rests under reduced motion. */
export const CalculatingPrecisePosition: Story = {
  args: { tone: "progress", children: "Calculating Precise Position" },
};

/** The SDK's warning triangle in the danger colour; the words stay ink. */
export const FailedToCalculatePrecisePosition: Story = {
  args: { tone: "danger", children: "Failed to Calculate Precise Position" },
};

/** The SDK's walking figure in the arc's place, in the theme's blue. */
export const WalkingImprovesAccuracy: Story = {
  args: {
    tone: "progress",
    icon: () => [h(Walking)],
    children: "Walking improves accuracy",
  },
};

/** A check, and the words, in the success colour. */
export const Established: Story = {
  args: { tone: "success", children: "Established" },
};

/** In progress, as every wait is drawn, the words in ink. */
export const UpdatingRoute: Story = {
  args: { tone: "progress", children: "Updating Route" },
};

/** The product's mark in place of the tone's: `BluetoothOff`, in the danger colour. */
export const NoBluetooth: Story = {
  args: {
    tone: "danger",
    icon: () => [h(BluetoothOff)],
    children: "No Bluetooth",
  },
};

/**
 * The SDK marks this with a walking figure struck through beside a pin,
 * which `@kozmos-ds/icons` has not: no mark rather than a stand-in.
 */
export const WayfindingUnavailable: Story = {
  args: { tone: "danger", icon: null, children: "Wayfinding Unavailable" },
};

// Downloading Content.

export const PreparingContent: Story = {
  args: { tone: "progress", children: "Preparing Content" },
};

export const UpdatingContent: Story = {
  args: { tone: "progress", children: "Updating Content" },
};

export const UpToDate: Story = {
  args: { tone: "success", children: "Up-to-date" },
};

// The Turn Back indicator.

/** The filled warning, with the `turn-back` direction glyph (GAP-338). */
export const TurnBack: Story = {
  args: { tone: "warning", children: "Turn Back" },
};

// A route notice while navigating (GAP-338).

/** The informative surface with an info circle: sixty characters, the most. */
export const RouteNotice: Story = {
  args: {
    tone: "info",
    children: "Phone Pod 2.14 might be unavailable now. You can keep going.",
  },
};

// The route being calculated when step-free is turned on (GAP-102).

export const CalculatingStepFreeRoute: Story = {
  args: { tone: "progress", children: "Calculating step-free route" },
};

/** As wide as what it says, up to 416 or the room it is given, then wrapping. */
export const LongerWordsWrap: Story = {
  args: {
    tone: "danger",
    children:
      "Failed to Calculate Precise Position. Walk to an open area and try again.",
  },
};

/**
 * Past three lines the words end in "…" (GAP-338). The whole notice is
 * still announced: this one is 82 characters, and warns in development.
 * Drawn 160 wide, the room the bottom corners of a phone 320 wide leave it.
 */
export const LongNoticeIsCut: Story = {
  args: {
    tone: "info",
    children:
      "The availability of Phone Pod 2.14 can no longer be confirmed. You can keep going.",
  },
  render: (args) => ({
    setup: () => () => h("div", { style: { width: "160px" } }, [pill(args)]),
  }),
};

/** The mark stays on the side reading starts from. */
export const RightToLeft: Story = {
  args: { tone: "progress", children: "Calculating Precise Position" },
  render: (args) => ({
    setup: () => () => h("div", { dir: "rtl" }, [pill(args)]),
  }),
};

/**
 * Without AdaptiveMapShell, a MapOverlay at the bottom centre of the map
 * holds the pill, clear of the controls in its corner.
 */
export const OnTheMap: Story = {
  args: { tone: "progress", children: "Calculating step-free route" },
  parameters: { layout: "fullscreen", ownMap: true },
  render: (args) => ({
    setup: () => () =>
      h(
        "div",
        {
          class:
            "relative h-[480px] overflow-hidden rounded-container border bg-muted",
        },
        [
          h(KozmosMapOverlay, { position: "top-right" }, () =>
            // React's `fn()` handlers: each draws its control.
            h(KozmosMapControlsGroup, {
              onZoomIn: () => {},
              onZoomOut: () => {},
            }),
          ),
          h(KozmosMapOverlay, { position: "bottom-center" }, () => pill(args)),
        ],
      ),
  }),
};
