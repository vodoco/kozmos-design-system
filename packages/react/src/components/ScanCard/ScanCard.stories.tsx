import type { Meta, StoryObj } from "@storybook/react";
import { ScanCard } from "./ScanCard";
import { QRCode } from "../QRCode";

const route = {
  value: "https://example.com/r/4x9k2",
  label: "Opens the route on your phone",
};

const meta: Meta<typeof ScanCard> = {
  id: "core-media-scancard",
  title: "Core/Media/ScanCard",
  component: ScanCard,
  args: {
    title: "Take it with you",
    description: "Scan to open the route on your phone.",
  },
};

export default meta;
type Story = StoryObj<typeof ScanCard>;

/** The code beside its words: the foot of a card, or of a panel. */
export const Default: Story = {
  args: { children: <QRCode {...route} size={96} /> },
  render: (args) => (
    <div className="w-full max-w-sm">
      <ScanCard {...args} />
    </div>
  ),
};

/** The code over its words, centred: a column of its own. */
export const Vertical: Story = {
  args: { children: <QRCode {...route} />, orientation: "vertical" },
  render: (args) => (
    <div style={{ width: 220 }}>
      <ScanCard {...args} />
    </div>
  ),
};
