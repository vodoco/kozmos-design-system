import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, ref } from "vue";
import { ShieldTick } from "@kozmos-ds/icons/vue";
import {
  KozmosButton,
  KozmosCompletionBurst,
  KozmosHeading,
  KozmosStack,
  KozmosText,
} from "../../index";

/**
 * Vue's CompletionBurst: the stories React's has, with the same names.
 * test/parity/completion-burst.parity.spec.ts draws them in both.
 */
const meta: Meta<typeof KozmosCompletionBurst> = {
  title: "Vue/Core/Feedback/CompletionBurst",
  component: KozmosCompletionBurst,
};

export default meta;
type Story = StoryObj<Record<string, unknown>>;

const heading = (words: string) =>
  h(KozmosHeading, { level: 3, as: "h2", align: "center" }, () => words);

/** Over the app's own words, which say what is done. */
export const Default: Story = {
  render: () => () =>
    h(KozmosStack, { gap: 3, align: "center" }, () => [
      h(KozmosCompletionBurst),
      heading("All 24 beacons installed"),
      h(
        KozmosText,
        { align: "center" },
        () => "Every planned beacon is installed and saved.",
      ),
    ]),
};

/** The mark with another icon, drawn at 32 like the tick. */
export const OwnIcon: Story = {
  render: () => () =>
    h(KozmosStack, { gap: 3, align: "center" }, () => [
      h(KozmosCompletionBurst, null, { icon: () => h(ShieldTick) }),
      heading("Signed off"),
    ]),
};

const Again = defineComponent({
  setup() {
    const played = ref(1);
    return () =>
      h(KozmosStack, { gap: 3, align: "center" }, () => [
        h(KozmosCompletionBurst, { key: played.value }),
        heading("Recording uploaded"),
        h(
          KozmosButton,
          { variant: "outline", onClick: () => played.value++ },
          () => "Play again",
        ),
      ]);
  },
});

/** It plays once. A new `key` plays it again. */
export const PlayedAgain: Story = { render: () => () => h(Again) };
