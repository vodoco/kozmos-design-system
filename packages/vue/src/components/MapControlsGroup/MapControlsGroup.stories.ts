import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref } from "vue";
import type { UserLocationState } from "@kozmos-ds/product-contracts";
import { KozmosMapControlsGroup } from "../../index";

/**
 * Vue's MapControlsGroup: the stories React's has, with the same names and
 * args, each drawn as React's story draws it, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity draws each of React's in both and holds Vue's render to
 * React's. A control is drawn while its event is listened for, as React's
 * while its callback is given: each story listens as React's gives them.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/SDK/Map controls/MapControlsGroup",
  component: KozmosMapControlsGroup,
  parameters: { layout: "centered" },
  render: (args) => ({
    setup: () => () => h(KozmosMapControlsGroup, args),
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {
  args: {
    compassBearing: 32,
    onZoomIn: () => {},
    onZoomOut: () => {},
    onCompassReset: () => {},
    onMyLocation: () => {},
  },
};

export const ZoomOnly: Story = {
  args: {
    onZoomIn: () => {},
    onZoomOut: () => {},
  },
};

const locationStates: [UserLocationState, string][] = [
  ["off", "Off"],
  ["locating", "Locating"],
  ["following", "On"],
  ["heading", "On"],
  ["heading-paused", "Off"],
  ["stale", "Last known"],
  ["permission-denied", "No access"],
  ["unavailable", "No Location"],
];

/**
 * Every state's mark, labelled so the state can be read beside it, in the
 * SDK's words (decision 40): "Focus" over the state, grey while off and
 * navy while on.
 */
export const LocationStates: Story = {
  render: () => ({
    setup: () => () =>
      h(
        "div",
        { class: "flex flex-wrap items-start gap-4" },
        locationStates.map(([state, stateLabel]) =>
          h(KozmosMapControlsGroup, {
            key: state,
            label: `Map controls, ${state}`,
            locationLabel: "Focus",
            locationLabelPlacement: "stacked",
            locationPresentation: "labelled",
            locationState: state,
            locationStateLabel: stateLabel,
            onMyLocation: () => undefined,
          }),
        ),
      ),
  }),
};

// Heading reads "On", as following does, and as the SDK's control does.
const sdkCycle: [UserLocationState, string][] = [
  ["off", "Off"],
  ["following", "On"],
  ["heading", "On"],
];

/**
 * The SDK's location control: icon-only over the map, widening to "Focus /
 * On" for a moment when the mode changes. Each press moves to the next mode.
 * The group draws; the product decides what a press does.
 */
export const SDKLocationControl: Story = {
  render: () => ({
    setup() {
      const index = ref(0);
      return () => {
        const [state, stateLabel] = sdkCycle[index.value];
        return h(KozmosMapControlsGroup, {
          locationLabel: "Focus",
          locationLabelPlacement: "stacked",
          locationRevealOnChange: true,
          locationState: state,
          locationStateLabel: stateLabel,
          onMyLocation: () => {
            index.value = (index.value + 1) % sdkCycle.length;
          },
          onZoomIn: () => undefined,
          onZoomOut: () => undefined,
        });
      };
    },
  }),
};

/**
 * While a route is shown, the step-free control takes the location
 * control's place and reads the same way (`v-model:step-free`).
 */
export const StepFreeDuringWayfinding: Story = {
  render: () => ({
    setup() {
      const stepFree = ref(false);
      return () =>
        h(KozmosMapControlsGroup, {
          locationLabelPlacement: "stacked",
          locationRevealOnChange: true,
          stepFree: stepFree.value,
          onMyLocation: () => undefined,
          "onUpdate:stepFree": (next: boolean) => {
            stepFree.value = next;
          },
          onZoomIn: () => undefined,
          onZoomOut: () => undefined,
        });
    },
  }),
};
