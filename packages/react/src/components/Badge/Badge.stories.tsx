import { Check } from "@kozmos-ds/icons";
import type { Meta, StoryObj } from "@storybook/react";
import { Badge } from "./Badge";
import { DensityScope } from "../../theme/DensityScope";

const meta = {
  id: "components-badge",
  title: "Core/Data display/Badge",
  component: Badge,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Badge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: "Badge",
    variant: "default",
  },
};

export const Outline: Story = {
  args: {
    children: "Outline",
    variant: "outline",
  },
};

export const WithCounter: Story = {
  args: {
    children: "New",
    counter: 2,
    showCounter: true,
    variant: "secondary",
  },
};

/**
 * On the default Badge, itself the theme fill, the counter inverts: white with
 * its number in the fill, in both themes (Olcay, 2026-10-07), as FloorSelector's
 * count does on its selected level.
 */
export const DefaultWithCounter: Story = {
  args: {
    children: "Messages",
    counter: 3,
    showCounter: true,
    variant: "default",
  },
};

export const Icon: Story = {
  args: {
    "aria-label": "Verified",
    icon: <Check />,
    size: "icon",
    variant: "default",
  },
};

/**
 * The ends (decision 238): a leading icon and a trailing counter sit
 * concentric with the Badge's round end, as far from the end as from the top
 * and bottom, at every size and density, inside the outline's edge too; the
 * words keep the size's padding. Right to left, the ends swap.
 */
export const ConcentricEnds: Story = {
  render: () => {
    const rows = (
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {(["sm", "default", "lg"] as const).map((size) => (
          <div
            key={size}
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Badge size={size} icon={<Check />}>
              Verified
            </Badge>
            <Badge size={size} counter={3} showCounter>
              Messages
            </Badge>
            <Badge
              size={size}
              variant="outline"
              icon={<Check />}
              counter={12}
              showCounter
            >
              Both
            </Badge>
            <Badge size={size} variant="secondary">
              Words
            </Badge>
          </div>
        ))}
      </div>
    );
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {rows}
        <div dir="rtl">{rows}</div>
        <DensityScope density="compact">{rows}</DensityScope>
      </div>
    );
  },
};
