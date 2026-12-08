import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import {
  KozmosAnalyticsProvider,
  KozmosNavigationAnnouncer,
} from "../../index";

/**
 * Vue's NavigationAnnouncer: the stories React's has, with the same names
 * and args, each inside the KozmosThemeProvider the Storybook's decorator
 * gives every story. test/parity draws each of React's in both and holds
 * Vue's render to React's (navigation-announcer.parity.spec.ts). Generated
 * by `port NavigationAnnouncer`; Default written by hand as React's.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/SDK/Navigation/NavigationAnnouncer",
  component: KozmosNavigationAnnouncer,
  args: {
    message: "Proceed to gate A",
    isActive: true,
  },
  parameters: { layout: "centered" },
  render: (args) => ({
    setup: () => () => h(KozmosNavigationAnnouncer, args),
  }),
};

export default meta;
type Story = StoryObj<Args>;

/**
 * The region is unseen: the story shows the message beside it, hidden from
 * assistive technology, which hears the region alone.
 */
export const Default: Story = {
  render: (args) => ({
    setup: () => () =>
      h(KozmosAnalyticsProvider, null, () => [
        h(
          "div",
          {
            class:
              "rounded-control border border-border bg-background p-4 text-sm text-muted-foreground",
          },
          [
            h(KozmosNavigationAnnouncer, args),
            h("span", { "aria-hidden": "true" }, String(args.message)),
          ],
        ),
      ]),
  }),
};
