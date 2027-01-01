import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosRoutePreviewPanel } from "../../index";

/**
 * Not in the SDK yet, so use it only when it is asked for by name.
 *
 * Vue's RoutePreviewPanel: the stories React's has, with the same names and
 * args, each inside the KozmosThemeProvider the Storybook's decorator gives
 * every story. test/parity holds each to React's story of its name. React's
 * `alert` and `statusContent` nodes are the slots of those names.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/SDK/Navigation/RoutePreviewPanel",
  component: KozmosRoutePreviewPanel,
  parameters: { layout: "fullscreen" },
  decorators: [
    () => ({
      template: `<div class="flex min-h-screen w-full items-center justify-center p-4"><story /></div>`,
    }),
  ],
  args: {
    backLabel: "Back",
    class: "h-[23rem] w-full max-w-[25rem]",
    continueLabel: "Continue",
    destinationName: "Burger King",
    onBack: () => {},
    onContinue: () => {},
    onOptionSelect: () => {},
    optionsCountLabel: "2 route options",
    options: [
      {
        id: "quickest",
        label: "Quickest",
        durationSeconds: 240,
        durationLabel: "4 min",
        distanceMetres: 150,
        distanceLabel: "150 m",
        preference: "quickest",
        selected: true,
        available: true,
      },
      {
        id: "step-free",
        label: "Step-free",
        durationSeconds: 360,
        durationLabel: "6 min",
        distanceMetres: 173,
        distanceLabel: "173 m",
        preference: "step-free",
        selected: false,
        available: true,
      },
    ],
    selectedRouteAnnouncement: "Quickest route selected, 4 minutes.",
    status: "ready",
  },
  render: ({ alert, statusContent, ...args }) => ({
    setup: () => () =>
      h(KozmosRoutePreviewPanel, args as never, {
        ...(alert ? { alert: () => alert as string } : {}),
        ...(statusContent
          ? { statusContent: () => statusContent as string }
          : {}),
      }),
  }),
};

export default meta;
type Story = StoryObj<Args>;

/** The Vue interaction check scrolls the options here, both ways. */
export const Ready: Story = {
  args: { alert: "Busy area near the food court." },
};

export const Calculating: Story = {
  args: {
    options: [],
    status: "calculating",
    statusContent: "Calculating routes…",
  },
};
