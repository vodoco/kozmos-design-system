import type { Meta, StoryObj } from "@storybook/react";
import { Chip, ChipGroup } from "./Chip";
import {
  MarkerPin01 as MapPin,
  ShoppingBag01 as ShoppingBag,
} from "@kozmos-ds/icons";
import { Utensils as Coffee, Utensils } from "@kozmos-ds/icons";
import { useState } from "react";
import { DensityScope } from "../../theme/DensityScope";

const meta = {
  id: "data-display-chip",
  title: "Core/Data display/Chip",
  component: Chip,
  parameters: { layout: "padded" },
} satisfies Meta<typeof Chip>;
export default meta;
type Story = StoryObj<typeof meta>;

const FilterDemo = () => {
  const [active, setActive] = useState<string>("all");
  const [visible, setVisible] = useState(true);

  return (
    <ChipGroup className="max-w-[460px]">
      <Chip selected={active === "all"} onClick={() => setActive("all")}>
        All
      </Chip>
      <Chip
        icon={<Utensils />}
        selected={active === "food"}
        onClick={() => setActive("food")}
      >
        Food & Drink
      </Chip>
      <Chip
        icon={<Coffee />}
        selected={active === "coffee"}
        onClick={() => setActive("coffee")}
      >
        Coffee
      </Chip>
      <Chip
        icon={<ShoppingBag />}
        selected={active === "shopping"}
        onClick={() => setActive("shopping")}
      >
        Retail
      </Chip>
      <Chip
        icon={<MapPin />}
        selected={active === "places"}
        onClick={() => setActive("places")}
      >
        Places
      </Chip>
      {visible ? (
        <Chip onRemove={() => setVisible(false)} variant="brand">
          Open now
        </Chip>
      ) : null}
    </ChipGroup>
  );
};

export const Default: Story = {
  render: () => <FilterDemo />,
};

export const Sizes: Story = {
  render: () => (
    <ChipGroup>
      <Chip size="sm">Small</Chip>
      <Chip>Default</Chip>
      <Chip size="lg">Large</Chip>
    </ChipGroup>
  ),
};

export const Variants: Story = {
  render: () => (
    <ChipGroup>
      <Chip variant="neutral">Neutral</Chip>
      <Chip variant="brand">Brand</Chip>
      <Chip variant="destructive">Destructive</Chip>
      <Chip selected>Selected</Chip>
      <Chip variant="destructive" selected>
        Selected destructive
      </Chip>
      <Chip disabled>Disabled</Chip>
    </ChipGroup>
  ),
};

/**
 * The ends (decision 238): a leading icon and the remove sit concentric with
 * the pill's round end, as far from the end as from the top and bottom, at
 * every size; the words keep the size's padding. Right to left, the ends
 * swap.
 */
export const ConcentricEnds: Story = {
  render: () => {
    const row = (
      <>
        {(["sm", "default", "lg"] as const).map((size) => (
          <ChipGroup key={size} style={{ marginBottom: 16 }}>
            <Chip size={size} icon={<Utensils />}>
              Food
            </Chip>
            <Chip size={size} onRemove={() => {}}>
              Open now
            </Chip>
            <Chip size={size} icon={<MapPin />} onRemove={() => {}} selected>
              Places
            </Chip>
            <Chip size={size}>Words</Chip>
          </ChipGroup>
        ))}
      </>
    );
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div>{row}</div>
        <div dir="rtl">{row}</div>
        <DensityScope density="compact">{row}</DensityScope>
      </div>
    );
  },
};

/**
 * One choice of several: a radio group, so it is announced as one choice
 * with one Tab stop, and the arrow keys move it (row 37).
 */
export const OneChoice: Story = {
  render: function OneChoiceStory() {
    const [scope, setScope] = useState("airport");
    return (
      <ChipGroup
        aria-label="Search in"
        selectionMode="single"
        value={scope}
        onValueChange={setScope}
      >
        <Chip value="airport">Whole airport</Chip>
        <Chip value="t2">Terminal 2</Chip>
      </ChipGroup>
    );
  },
};
