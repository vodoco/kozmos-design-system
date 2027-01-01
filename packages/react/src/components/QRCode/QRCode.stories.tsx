import type { Meta, StoryObj } from "@storybook/react";
import { QRCode } from "./QRCode";
import { Stack } from "../Stack";
import { Text } from "../Text";

const meta: Meta<typeof QRCode> = {
  id: "core-media-qrcode",
  title: "Core/Media/QRCode",
  component: QRCode,
  args: {
    value: "https://example.com/r/4x9k2",
    label: "Opens the route on your phone",
  },
};

export default meta;
type Story = StoryObj<typeof QRCode>;

/** A web address as a code, 132 wide. */
export const Default: Story = {};

/** Beside words, over them, and where a person stands further off. */
export const Sizes: Story = {
  render: (args) => (
    <Stack align="end" direction="row" gap={4} wrap="wrap">
      {[96, 132, 200].map((size) => (
        <QRCode key={size} {...args} size={size} />
      ))}
    </Stack>
  ),
};

/** One address at each level: the more of it may be lost, the more squares. */
export const ErrorCorrection: Story = {
  render: (args) => (
    <Stack direction="row" gap={4} wrap="wrap">
      {(["low", "medium", "quartile", "high"] as const).map((level) => (
        <Stack align="center" gap={2} key={level}>
          <QRCode {...args} errorCorrection={level} />
          <Text color="muted" size="sm">
            {level}
          </Text>
        </Stack>
      ))}
    </Stack>
  ),
};
