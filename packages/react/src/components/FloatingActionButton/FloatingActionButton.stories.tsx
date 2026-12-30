import type { Meta, StoryObj } from "@storybook/react";
import { FloatingActionButton } from "./FloatingActionButton";

const meta: Meta<typeof FloatingActionButton> = {
  id: "action-floatingactionbutton",
  title: "Core/Actions/FloatingActionButton",
  component: FloatingActionButton,
};

export default meta;
type Story = StoryObj<typeof FloatingActionButton>;

export const Default: Story = {
  args: {
    children: "+",
  },
};

// GAP-594: while it loads, the spinner stands where the icon was, at every
// size.
export const Loading: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      {(["sm", "icon", "lg"] as const).map((size) => (
        <FloatingActionButton
          key={size}
          aria-label="Add place"
          isLoading
          size={size}
        />
      ))}
      <FloatingActionButton
        aria-label="Add place"
        isLoading
        variant="secondary"
      />
    </div>
  ),
};
