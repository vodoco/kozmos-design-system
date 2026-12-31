import type { Meta, StoryObj } from "@storybook/react";
import { EmptyState } from "./EmptyState";
import { Button } from "../Button";
import { SearchMd as Search } from "@kozmos-ds/icons";

const meta = {
  id: "components-emptystate",
  title: "Core/Feedback/EmptyState",
  component: EmptyState,
  parameters: { layout: "centered" },
  args: { title: "No results found" },
} satisfies Meta<typeof EmptyState>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    icon: <Search className="h-8 w-8 text-muted-foreground" />,
    title: "No results found",
    description:
      "We couldn't find any places matching your search. Please check your spelling or try another term.",
    action: <Button variant="outline">Clear Search</Button>,
  },
  render: (args) => (
    <div className="w-[360px] h-[400px] border rounded-container bg-card flex">
      <EmptyState {...args} />
    </div>
  ),
};

/**
 * `compact`, for a slot that already draws a box. Measured on the MAP-474
 * boards: this content came to 258px inside `POIResultList` — 48 the slot's
 * own padding, 64 this component's — and to about 128 compact (GAP-009).
 *
 * A product does not have to ask for it. `POIResultList`'s empty slot draws
 * the box, so it says so itself, and an explicit `size` here still wins.
 */
export const Compact: Story = {
  parameters: { layout: "padded" },
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      {(["default", "compact"] as const).map((size) => (
        <div
          key={size}
          className="w-[320px] max-w-full rounded-container border border-dashed"
        >
          <EmptyState
            description="Nothing at this airport serves Korean food."
            icon={<Search className="h-8 w-8 text-muted-foreground" />}
            size={size}
            title="No Korean restaurants found"
          />
        </div>
      ))}
    </div>
  ),
};

/**
 * GAP-115: a long wait it explains, such as the assistant's download before
 * it can run on the device, says how far it has got under the description.
 */
export const DownloadProgress: Story = {
  render: () => (
    <div className="w-[360px] h-[400px] border rounded-container bg-card flex">
      <EmptyState
        title="The assistant isn't downloaded yet"
        description="It works offline once it's on this device."
        progress={{
          value: 40,
          label: "Downloading the assistant",
          valueText: "12 of 30 MB",
        }}
        action={<Button variant="outline">Back to search</Button>}
      />
    </div>
  ),
};

/**
 * GAP-165: Map Content's "No Map Content Found" lists what to try under its
 * description, read in order before the action.
 */
export const WithList: Story = {
  render: () => (
    <div className="w-[360px] h-[440px] border rounded-container bg-card flex">
      <EmptyState
        icon={<Search className="h-8 w-8 text-muted-foreground" />}
        title="No Map Content Found"
        description="Nothing on this level matches your search."
        listLabel="What to try"
        list={[
          "Check the building and level",
          "Clear the type filters",
          "Search by another name or an ID",
        ]}
        action={<Button variant="outline">Clear filters</Button>}
      />
    </div>
  ),
};

/**
 * GAP-326: a page's main message, its title the page's heading at level 2.
 * It looks as it does without one.
 */
export const TitleLevel: Story = {
  render: () => (
    <div className="w-[360px] h-[400px] border rounded-container bg-card flex">
      <EmptyState
        titleLevel={2}
        icon={<Search className="h-8 w-8 text-muted-foreground" />}
        title="No client access"
        description="Your account is not in any client yet. Ask an administrator to add you."
        action={<Button variant="outline">Sign out</Button>}
      />
    </div>
  ),
};
