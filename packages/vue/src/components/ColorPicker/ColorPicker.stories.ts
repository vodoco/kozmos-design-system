import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosColorPicker } from "../../index";

/**
 * Vue's ColorPicker: the stories React's has, with the same names, each drawn
 * as React's story draws it, inside the KozmosThemeProvider the Storybook's
 * decorator gives every story. test/parity/color-picker.parity.spec.ts draws
 * each in both and holds Vue's render to React's.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Core/Inputs/ColorPicker",
  component: KozmosColorPicker,
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<Args>;

const inBox = (width: string, props: Args) => () =>
  h("div", { class: width }, [h(KozmosColorPicker, props)]);

export const Default: Story = {
  render: (args) => ({
    setup: () =>
      inBox("w-80", {
        label: "Brand color",
        helperText: "Use a hex value or choose a preset.",
        ...args,
      }),
  }),
};

export const Compact: Story = {
  render: () => ({
    setup: () =>
      inBox("w-64", {
        label: "Layer color",
        defaultValue: "#0F766E",
        showPresets: false,
      }),
  }),
};

export const Open: Story = {
  render: () => ({
    setup: () =>
      inBox("w-80", {
        defaultOpen: true,
        label: "Brand color",
        helperText: "Choose a color.",
      }),
  }),
};

export const NarrowOpen: Story = {
  render: () => ({
    setup: () =>
      inBox("w-56", {
        defaultOpen: true,
        label: "Accent",
        defaultValue: "#C2410C",
        helperText: "Panel should stay inside this width.",
      }),
  }),
};

export const Error: Story = {
  render: () => ({
    setup: () =>
      inBox("w-80", {
        label: "Brand color",
        error: "Choose an approved color.",
      }),
  }),
};
