import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, ref } from "vue";
import {
  KozmosButton,
  KozmosHeading,
  KozmosSignalMeter,
  KozmosStack,
} from "../../index";

/**
 * Vue's SignalMeter: the stories React's has, with the same names.
 * test/parity/signal-meter.parity.spec.ts draws them in both.
 */
const meta: Meta<typeof KozmosSignalMeter> = {
  title: "Vue/Core/Feedback/SignalMeter",
  component: KozmosSignalMeter,
  args: { label: "Signal strength", value: 78 },
};

export default meta;
type Story = StoryObj<Record<string, unknown>>;

/** Your own heading, the reading in a Tag, the bar and a line of words. */
export const Default: Story = {
  args: {
    tone: "success",
    reading: "−58 dBm",
    description: "Strong · about 2 m away. The bar fills as you move closer.",
    valueText: "strong, about 2 metres",
  },
  render: (args) => () =>
    h(KozmosStack, { gap: 2, class: "w-full max-w-sm" }, () => [
      h(KozmosHeading, { level: 3, as: "h2" }, () => "Signal strength"),
      h(KozmosSignalMeter, args as never),
    ]),
};

/** Strong, fair, weak, and a thing that isn't heard yet: no reading, and the
 *  bar empty. */
export const Tones: Story = {
  render: () => () =>
    h(KozmosStack, { gap: 6, class: "w-full max-w-sm" }, () => [
      h(KozmosSignalMeter, {
        description: "Strong · about 2 m away",
        label: "Signal of beacon A",
        reading: "−58 dBm",
        tone: "success",
        value: 78,
        valueText: "strong, about 2 metres",
      }),
      h(KozmosSignalMeter, {
        description: "Fair · about 8 m away",
        label: "Signal of beacon B",
        reading: "−76 dBm",
        tone: "alert",
        value: 41,
        valueText: "fair, about 8 metres",
      }),
      h(KozmosSignalMeter, {
        description: "Weak · about 20 m away",
        label: "Signal of beacon C",
        reading: "−92 dBm",
        tone: "danger",
        value: 12,
        valueText: "weak, about 20 metres",
      }),
      h(KozmosSignalMeter, {
        description: "Not heard yet",
        label: "Signal of beacon D",
        value: 0,
      }),
    ]),
};

const STEPS = [
  { value: 12, tone: "danger", reading: "−92 dBm", words: "Weak" },
  { value: 41, tone: "alert", reading: "−76 dBm", words: "Fair" },
  { value: 78, tone: "success", reading: "−58 dBm", words: "Strong" },
] as const;

const Walk = defineComponent({
  setup() {
    const step = ref(0);
    return () => {
      const { words, ...now } = STEPS[step.value % STEPS.length];
      return h(
        KozmosStack,
        { gap: 4, align: "start", class: "w-full max-w-sm" },
        () => [
          h(KozmosSignalMeter, {
            label: "Signal strength",
            description: words,
            ...now,
          }),
          h(
            KozmosButton,
            { variant: "outline", onClick: () => step.value++ },
            () => "Take a few steps",
          ),
        ],
      );
    };
  },
});

/** The reading as a person walks towards the thing: the bar moves to it. */
export const Walking: Story = { render: () => () => h(Walk) };
