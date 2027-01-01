import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosQRCode, KozmosScanCard } from "../../index";

/**
 * Vue's ScanCard: the stories React's has, with the same names.
 * test/parity/scan-card.parity.spec.ts draws them in both.
 */
const meta: Meta<typeof KozmosScanCard> = {
  title: "Vue/Core/Media/ScanCard",
  component: KozmosScanCard,
  args: {
    title: "Take it with you",
    description: "Scan to open the route on your phone.",
  },
};

export default meta;
type Story = StoryObj<Record<string, unknown>>;

const route = {
  value: "https://example.com/r/4x9k2",
  label: "Opens the route on your phone",
};

/** The code beside its words: the foot of a card, or of a panel. */
export const Default: Story = {
  render: (args) => () =>
    h("div", { class: "w-full max-w-sm" }, [
      h(KozmosScanCard, args as never, () =>
        h(KozmosQRCode, { ...route, size: 96 }),
      ),
    ]),
};

/** The code over its words, centred: a column of its own. */
export const Vertical: Story = {
  args: { orientation: "vertical" },
  render: (args) => () =>
    h("div", { style: { width: "220px" } }, [
      h(KozmosScanCard, args as never, () => h(KozmosQRCode, route)),
    ]),
};
