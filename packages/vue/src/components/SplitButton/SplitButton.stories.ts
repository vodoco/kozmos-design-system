import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosSplitButton } from "../../index";

/**
 * Vue's SplitButton: the stories React's has, with the same names and
 * args, inside the KozmosThemeProvider the Storybook's decorator gives every
 * story. test/parity/split-button.parity.spec.ts draws them in both.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Core/Actions/SplitButton",
  component: KozmosSplitButton,
  // React's `children` is the default slot.
  render: ({ children, ...props }) => ({
    setup: () => () =>
      h(KozmosSplitButton, props, () =>
        children === undefined ? undefined : String(children),
      ),
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {
  args: {
    children: "Save",
    menuItems: [
      { label: "Save as Draft", onClick: () => console.log("Draft") },
      { label: "Save and Publish", onClick: () => console.log("Publish") },
    ],
  },
};

// Every variant that stands on a page, at rest and disabled. Ghost and link
// have no fill, so a thin pale edge goes round the pair (decision 327); glass
// is for over a map or a picture.
export const Variants: Story = {
  render: () => ({
    components: { KozmosSplitButton },
    setup: () => ({
      items: [{ label: "Save as" }],
      variants: [
        "default",
        "secondary",
        "subtle",
        "outline",
        "ghost",
        "link",
        "destructive",
      ],
    }),
    template: `<div class="flex flex-col gap-4"><div v-for="variant in variants" :key="variant" class="flex flex-wrap items-center gap-4"><KozmosSplitButton :variant="variant" :menu-items="items">Save</KozmosSplitButton><KozmosSplitButton :variant="variant" disabled :menu-items="items">Save</KozmosSplitButton></div></div>`,
  }),
};
