import type { Meta, StoryObj } from "@storybook/react";
import { Wayfinding } from "./Wayfinding";

/** The browser answers as a tablet does, whose main pointer is a finger. */
const byFinger = () => {
  const asked = window.matchMedia;
  window.matchMedia = (query) =>
    asked.call(
      window,
      query === "(hover: none) and (pointer: coarse)" ? "all" : query,
    );
  return () => {
    window.matchMedia = asked;
  };
};
const on = (width: number, height: number, finger = false) => ({
  decorators: [
    (Story: () => React.ReactNode) => (
      <div style={{ width, height }}>
        <Story />
      </div>
    ),
  ],
  ...(finger && { beforeEach: byFinger }),
});
const desktop = on(1280, 800);
const tablet = on(834, 1194, true);
const tabletOnItsSide = on(1194, 834, true);
const phone = on(390, 844);
const phoneOnItsSide = on(874, 402);

const meta = {
  id: "examples-wayfinding",
  title: "Examples/Navigation/From a place to the way there",
  component: Wayfinding,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Wayfinding>;
export default meta;
type Story = StoryObj<typeof meta>;

const place = { view: "place", to: "dining", level: 1 } as const;
const asks = { ...place, view: "ends", editing: "from" } as const;
const ends = { ...place, view: "ends", from: "door-1" } as const;
const route = { ...ends, view: "route", level: 0 } as const;

/** All of it, working, in a window of any size. */
export const TryIt: Story = {
  tags: ["no-visual"],
  decorators: [
    (Story) => (
      <div style={{ height: "100vh" }}>
        <Story />
      </div>
    ),
  ],
};
export const TryItWithABlueDot: Story = { ...TryIt, args: { blueDot: true } };

export const DesktopPlace: Story = { ...desktop, args: { start: place } };
export const DesktopAsksFrom: Story = { ...desktop, args: { start: asks } };
export const DesktopFromAndTo: Story = { ...desktop, args: { start: ends } };
export const DesktopRoute: Story = { ...desktop, args: { start: route } };

export const TabletPlace: Story = { ...tablet, args: { start: place } };
export const TabletAsksFrom: Story = { ...tablet, args: { start: asks } };
export const TabletFromAndTo: Story = { ...tablet, args: { start: ends } };
export const TabletRoute: Story = { ...tablet, args: { start: route } };

export const TabletOnItsSidePlace: Story = {
  ...tabletOnItsSide,
  args: { start: place },
};
export const TabletOnItsSideAsksFrom: Story = {
  ...tabletOnItsSide,
  args: { start: asks },
};
export const TabletOnItsSideFromAndTo: Story = {
  ...tabletOnItsSide,
  args: { start: ends },
};
export const TabletOnItsSideRoute: Story = {
  ...tabletOnItsSide,
  args: { start: route },
};

export const PhonePlace: Story = { ...phone, args: { start: place } };
export const PhoneAsksFrom: Story = { ...phone, args: { start: asks } };
export const PhoneFromAndTo: Story = { ...phone, args: { start: ends } };
export const PhoneRoute: Story = { ...phone, args: { start: route } };
export const PhoneWithABlueDotPlace: Story = {
  ...phone,
  args: { blueDot: true, start: place },
};
export const PhoneWithABlueDotRoute: Story = {
  ...phone,
  args: { blueDot: true, start: { ...route, from: undefined } },
};

export const PhoneOnItsSidePlace: Story = {
  ...phoneOnItsSide,
  args: { start: place },
};
export const PhoneOnItsSideAsksFrom: Story = {
  ...phoneOnItsSide,
  args: { start: asks },
};
export const PhoneOnItsSideFromAndTo: Story = {
  ...phoneOnItsSide,
  args: { start: ends },
};
export const PhoneOnItsSideRoute: Story = {
  ...phoneOnItsSide,
  args: { start: route },
};
