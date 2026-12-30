import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref, type Ref } from "vue";
import {
  KozmosMapOverlay,
  KozmosWayfindingCard,
  KozmosWayfindingInputRow,
} from "../../index";

/**
 * Vue's WayfindingCard with its input row: the stories React's has, with the
 * same names and args, each inside the KozmosThemeProvider the Storybook's
 * decorator gives every story. test/parity holds each to React's story of
 * its name. The two fields are the row's two models, and `swap` asks the
 * story to change them over.
 */
type Args = Record<string, unknown>;

/** The card with its row, the journey's two ends held by the story. */
const journey = (
  origin: Ref<string>,
  destination: Ref<string>,
  className: string,
) =>
  h(
    KozmosWayfindingCard,
    { onClose: () => alert("Close Event"), class: className },
    () =>
      h(KozmosWayfindingInputRow, {
        originValue: origin.value,
        "onUpdate:originValue": (value: string) => {
          origin.value = value;
        },
        destinationValue: destination.value,
        "onUpdate:destinationValue": (value: string) => {
          destination.value = value;
        },
        onSwap: () => {
          [origin.value, destination.value] = [destination.value, origin.value];
        },
      }),
  );

const meta: Meta<Args> = {
  title: "Vue/SDK/Navigation/WayfindingCard",
  component: KozmosWayfindingCard,
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<Args>;

/** The Vue interaction check types in both fields here, and swaps them. */
export const Default: Story = {
  render: () => ({
    setup() {
      const origin = ref("Current Location");
      const destination = ref("Gate 42");
      return () => journey(origin, destination, "w-full max-w-[360px]");
    },
  }),
};

export const InsideMapOverlay: Story = {
  render: () => ({
    setup() {
      const origin = ref("My Location");
      const destination = ref("Terminal C");
      return () =>
        h(
          "div",
          {
            class:
              "relative w-full min-w-0 md:min-w-[800px] h-[500px] bg-muted rounded-panel overflow-hidden border",
          },
          [
            h(
              "span",
              {
                class:
                  "absolute inset-0 flex items-center justify-center text-muted-foreground font-mono",
              },
              "Simulated Wayfinding Environment",
            ),
            h(KozmosMapOverlay, { position: "top-left" }, () =>
              journey(origin, destination, "w-full"),
            ),
          ],
        );
    },
  }),
};
