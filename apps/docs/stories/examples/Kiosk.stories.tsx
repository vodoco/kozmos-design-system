import type { Meta, StoryObj } from "@storybook/react";
import { Kiosk } from "./Kiosk";

/** A screen the size of a real one: 1920 × 1080, or the same turned upright. */
const turned = (upright: boolean) => ({
  decorators: [
    (Story: () => React.ReactNode) => (
      <div
        style={{ width: upright ? 1080 : 1920, height: upright ? 1920 : 1080 }}
      >
        <Story />
      </div>
    ),
  ],
});
const wide = turned(false);
const upright = turned(true);

const meta = {
  id: "examples-kiosk",
  title: "Examples/Kiosk/From search to route",
  component: Kiosk,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Kiosk>;
export default meta;
type Story = StoryObj<typeof meta>;

const category = { view: "results", category: "food" } as const;
const place = { view: "place", placeId: "dining", level: 1 } as const;
const route = { view: "route", placeId: "dining" } as const;
const still = { nextFloorAfter: 0 };

/**
 * What another still shows too, turned or a floor further: seen here, and not
 * in the visual review, which keeps seven of the fifteen.
 */
const once = ["no-visual"];

/** The whole of it, working: as wide or as upright as its window. */
export const TryIt: Story = {
  tags: ["no-visual"], // The pictures below are its own views, each standing still.
  decorators: [
    (Story) => (
      <div style={{ height: "calc(100vh / var(--kozmos-zoom, 1))" }}>
        <Story />
      </div>
    ),
  ],
};

export const Wide: Story = { tags: once, ...wide };
export const WideTyping: Story = {
  ...wide,
  args: { start: { view: "typing", query: "di" } },
};
export const WideResults: Story = { ...wide, args: { start: category } };
export const WidePlace: Story = { tags: once, ...wide, args: { start: place } };
export const WideRoute: Story = { ...wide, args: { ...still, start: route } };
export const WideNextFloor: Story = {
  tags: once,
  ...wide,
  args: { ...still, start: { ...route, level: 1 } },
};
export const WideInformation: Story = {
  tags: once,
  ...wide,
  args: { start: { information: true } },
};
export const WideStillThere: Story = {
  tags: once,
  ...wide,
  args: { ...still, start: route, askAfter: 0 },
};

export const Upright: Story = { ...upright };
export const UprightTyping: Story = {
  tags: once,
  ...upright,
  args: { start: { view: "typing", query: "di" } },
};
export const UprightResults: Story = {
  tags: once,
  ...upright,
  args: { start: category },
};
export const UprightPlace: Story = { ...upright, args: { start: place } };
export const UprightRoute: Story = {
  ...upright,
  args: { ...still, start: route },
};
export const UprightStepFree: Story = {
  tags: once,
  ...upright,
  args: { ...still, start: { ...route, stepFree: true } },
};
export const UprightInformation: Story = {
  ...upright,
  args: { start: { information: true } },
};
