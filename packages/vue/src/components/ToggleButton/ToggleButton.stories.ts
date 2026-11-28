import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { Bold01 as Bold } from "@kozmos-ds/icons/vue";
import {
  KozmosToggleButton,
  KozmosTooltip,
  KozmosTooltipContent,
  KozmosTooltipProvider,
  KozmosTooltipTrigger,
} from "../../index";

/**
 * Vue's ToggleButton: the stories React's has, with the same names and args,
 * each inside the KozmosThemeProvider the Storybook's decorator gives every
 * story: the bold mark as the toggle's label. test/parity/toggle-button.parity.spec.ts
 * draws each in both.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Core/Actions/ToggleButton",
  component: KozmosToggleButton,
  render: (args) => ({
    setup: () => () =>
      h(KozmosToggleButton, args, () => h(Bold, { class: "h-4 w-4" })),
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {
  args: { "aria-label": "Toggle bold" },
};

// On: the theme fill under the theme foreground, white in both themes
// (decision 59).
export const On: Story = {
  args: { "aria-label": "Toggle bold", defaultPressed: true },
};

// GAP-261: a pressed ToggleButton as a tooltip's trigger keeps its fill. The
// trigger writes the tooltip's data-state over Toggle's "on", so the pressed
// look is read from aria-pressed, which no trigger touches.
export const InTooltip: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosTooltipProvider, null, () =>
        h(KozmosTooltip, null, () => [
          h(KozmosTooltipTrigger, { asChild: true }, () =>
            h(
              KozmosToggleButton,
              { "aria-label": "Toggle bold", defaultPressed: true },
              () => h(Bold, { class: "h-4 w-4" }),
            ),
          ),
          h(KozmosTooltipContent, null, () => "Bold"),
        ]),
      ),
  }),
};
