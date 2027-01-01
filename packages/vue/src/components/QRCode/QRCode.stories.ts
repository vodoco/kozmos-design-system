import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosQRCode, KozmosStack, KozmosText } from "../../index";

/**
 * Vue's QRCode: the stories React's has, with the same names.
 * test/parity/qrcode.parity.spec.ts draws them in both.
 */
const meta: Meta<typeof KozmosQRCode> = {
  title: "Vue/Core/Media/QRCode",
  component: KozmosQRCode,
  args: {
    value: "https://example.com/r/4x9k2",
    label: "Opens the route on your phone",
  },
};

export default meta;
type Story = StoryObj<Record<string, unknown>>;

/** A web address as a code, 132 wide. */
export const Default: Story = {
  render: (args) => () => h(KozmosQRCode, args as never),
};

/** Beside words, over them, and where a person stands further off. */
export const Sizes: Story = {
  render: (args) => () =>
    h(
      KozmosStack,
      { align: "end", direction: "row", gap: 4, wrap: "wrap" },
      () =>
        [96, 132, 200].map((size) =>
          h(KozmosQRCode, { key: size, ...args, size } as never),
        ),
    ),
};

/** One address at each level: the more of it may be lost, the more squares. */
export const ErrorCorrection: Story = {
  render: (args) => () =>
    h(KozmosStack, { direction: "row", gap: 4, wrap: "wrap" }, () =>
      (["low", "medium", "quartile", "high"] as const).map((level) =>
        h(KozmosStack, { align: "center", gap: 2, key: level }, () => [
          h(KozmosQRCode, { ...args, errorCorrection: level } as never),
          h(KozmosText, { color: "muted", size: "sm" }, () => level),
        ]),
      ),
    ),
};
