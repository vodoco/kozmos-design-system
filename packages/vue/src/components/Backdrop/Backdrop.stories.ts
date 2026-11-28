import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref, type ComponentPublicInstance } from "vue";
import {
  KozmosBackdrop,
  KozmosButton,
  KozmosStack,
  KozmosText,
} from "../../index";

/**
 * Vue's Backdrop: the stories React's has, with the same names, each drawn
 * as React's story draws it, from Kozmos parts only, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity/backdrop.parity.spec.ts draws them in both. A template ref on
 * a KozmosButton lights its element (GAP-189).
 */
type Args = Record<string, unknown>;
type Instance = ComponentPublicInstance | null;

const meta: Meta<Args> = {
  title: "Vue/Core/Feedback/Backdrop",
  component: KozmosBackdrop,
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {
  render: () => ({
    setup: () => () =>
      h("div", { class: "h-64 w-full relative border" }, [
        h(
          "div",
          { class: "absolute inset-0 flex items-center justify-center" },
          "Content behind backdrop",
        ),
        h(KozmosBackdrop, { placement: "inline" }),
      ]),
  }),
};

/**
 * A tour's step lights the control it points at (GAP-189). The dim covers
 * the rest, the cut-out is ringed in the focus colour, and Update can be
 * pressed through it. The button stays where it is, in its own row.
 */
export const Target: Story = {
  render: () => ({
    setup: () => {
      const update = ref<Instance>(null);
      return () =>
        h("div", { class: "h-64 w-full relative" }, [
          h(KozmosStack, { class: "p-6", gap: 4 }, () => [
            h(KozmosText, null, () => "Draft saved 2 minutes ago"),
            h(KozmosStack, { direction: "row", gap: 2 }, () => [
              h(KozmosButton, { variant: "outline" }, () => "Discard"),
              h(KozmosButton, { ref: update }, () => "Update"),
            ]),
          ]),
          h(KozmosBackdrop, { placement: "inline", target: update.value }),
        ]);
    },
  }),
};

/**
 * Several things lit as one: the cut-out is the box round them all, padded
 * and rounded by the same tokens.
 */
export const TargetList: Story = {
  render: () => ({
    setup: () => {
      const discard = ref<Instance>(null);
      const update = ref<Instance>(null);
      return () =>
        h("div", { class: "h-64 w-full relative" }, [
          h(KozmosStack, { class: "p-6", gap: 4 }, () => [
            h(KozmosText, null, () => "Draft saved 2 minutes ago"),
            h(KozmosStack, { direction: "row", gap: 2 }, () => [
              h(
                KozmosButton,
                { ref: discard, variant: "outline" },
                () => "Discard",
              ),
              h(KozmosButton, { ref: update }, () => "Update"),
            ]),
          ]),
          h(KozmosBackdrop, {
            placement: "inline",
            target: [discard.value, update.value],
          }),
        ]);
    },
  }),
};

/**
 * The lit button takes the tour on: the cut-out glides to the next one, or
 * moves at once when motion is reduced.
 */
export const MovingTarget: Story = {
  render: () => ({
    setup: () => {
      const steps = [
        ref<Instance>(null),
        ref<Instance>(null),
        ref<Instance>(null),
      ];
      const step = ref(0);
      const next = () => (step.value = (step.value + 1) % steps.length);
      return () =>
        h("div", { class: "h-64 w-full relative" }, [
          h(KozmosStack, { class: "p-6", gap: 6 }, () => [
            h(KozmosStack, { direction: "row", gap: 2 }, () => [
              h(
                KozmosButton,
                { ref: steps[0], variant: "outline", onClick: next },
                () => "Choose a floor",
              ),
              h(
                KozmosButton,
                { ref: steps[1], variant: "outline", onClick: next },
                () => "Draw a room",
              ),
            ]),
            h(KozmosStack, { direction: "row", justify: "end" }, () =>
              h(
                KozmosButton,
                { ref: steps[2], onClick: next },
                () => "Publish",
              ),
            ),
          ]),
          h(KozmosBackdrop, {
            placement: "inline",
            target: steps[step.value],
          }),
        ]);
    },
  }),
};
