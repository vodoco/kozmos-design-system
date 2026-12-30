import type { Meta, StoryObj } from "@storybook/react";
import { SplitButton } from "./SplitButton";

const meta: Meta<typeof SplitButton> = {
  id: "action-splitbutton",
  title: "Core/Actions/SplitButton",
  component: SplitButton,
};

export default meta;
type Story = StoryObj<typeof SplitButton>;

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
  render: () => (
    <div className="flex flex-col gap-4">
      {(
        [
          "default",
          "secondary",
          "subtle",
          "outline",
          "ghost",
          "link",
          "destructive",
        ] as const
      ).map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-4">
          <SplitButton variant={variant} menuItems={[{ label: "Save as" }]}>
            Save
          </SplitButton>
          <SplitButton
            variant={variant}
            disabled
            menuItems={[{ label: "Save as" }]}
          >
            Save
          </SplitButton>
        </div>
      ))}
    </div>
  ),
};
