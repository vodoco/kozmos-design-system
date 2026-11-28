import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, ref } from "vue";
import { KozmosButton, KozmosStepper } from "../../index";

/**
 * Vue's Stepper: the stories React's has, with their names, each drawn as
 * React's story draws it, from Kozmos parts only, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity/stepper.parity.spec.ts draws each in both.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Core/Layout/Stepper",
  component: KozmosStepper,
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosStepper, {
        steps: ["Step 1", "Step 2", "Step 3", "Step 4"],
        currentStep: 1,
      }),
  }),
};

/** A stepper and its Previous and Next, the step held by the story. */
const Stepping = defineComponent({
  name: "Stepping",
  props: {
    dots: { type: Boolean, default: false },
  },
  setup(props) {
    const currentStep = ref(0);
    const steps = props.dots
      ? [
          "Choose a floor",
          "Draw a room",
          "Name it",
          "Check the route",
          "Publish",
        ]
      : ["Details", "Shipping", "Payment", "Confirmation"];
    return () =>
      h("div", { class: "space-y-8" }, [
        h(KozmosStepper, {
          steps,
          currentStep: currentStep.value,
          ...(props.dots
            ? {
                variant: "dots",
                positionLabel: (step: number, count: number) =>
                  `Step ${step} of ${count} of the tour`,
              }
            : {}),
        }),
        h("div", { class: "flex justify-between" }, [
          h(
            KozmosButton,
            {
              variant: "outline",
              onClick: () =>
                (currentStep.value = Math.max(0, currentStep.value - 1)),
              disabled: currentStep.value === 0,
            },
            () => (props.dots ? "Back" : "Previous"),
          ),
          h(
            KozmosButton,
            {
              onClick: () =>
                (currentStep.value = Math.min(
                  steps.length - 1,
                  currentStep.value + 1,
                )),
              disabled: currentStep.value === steps.length - 1,
            },
            () => "Next",
          ),
        ]),
      ]);
  },
});

export const Interactive: Story = {
  render: () => ({ setup: () => () => h(Stepping) }),
};

/**
 * A tour's progress (GAP-191): one dot per step, the current one long, the
 * done ones filled. A screen reader hears "Step 2 of 5" from the group, and
 * each dot's step by name.
 */
export const Dots: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosStepper, {
        variant: "dots",
        steps: [
          "Choose a floor",
          "Draw a room",
          "Name it",
          "Check the route",
          "Publish",
        ],
        currentStep: 1,
      }),
  }),
};

/** The dots follow the step; `positionLabel` says the position in the product's words. */
export const DotsInteractive: Story = {
  render: () => ({ setup: () => () => h(Stepping, { dots: true }) }),
};
