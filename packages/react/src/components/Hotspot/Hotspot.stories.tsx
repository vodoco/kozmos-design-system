import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Hotspot } from "./Hotspot";
import { Button } from "../Button/Button";
import { Stack } from "../Stack/Stack";
import { ThemeProvider } from "../ThemeProvider/ThemeProvider";
import { TourStep } from "../TourStep/TourStep";

const meta: Meta<typeof Hotspot> = {
  id: "core-overlays-hotspot",
  title: "Core/Overlays/Hotspot",
  component: Hotspot,
};

export default meta;
type Story = StoryObj<typeof Hotspot>;

/** Three controls, the middle one marked. */
function Tools() {
  const room = React.useRef<HTMLButtonElement>(null);
  return (
    <Stack direction="row" gap={2} wrap="wrap" className="p-6">
      <Button variant="outline">Select</Button>
      <Button ref={room} variant="outline">
        Draw a room
      </Button>
      <Button variant="outline">Publish</Button>
      <Hotspot target={room} />
    </Stack>
  );
}

/**
 * The control to press, marked: three ripples, then a still circle, and one
 * ripple more when it is hovered or focused.
 */
export const Default: Story = {
  render: () => <Tools />,
};

/**
 * On the control a tour step wants pressed, over the step's dim. The step and
 * the hotspot take the same ref.
 */
export const InATour: Story = {
  render: function InATour(_args, { viewMode }) {
    const room = React.useRef<HTMLButtonElement>(null);
    // Shut on the docs page, where an open step would dim the page's text.
    const [open, setOpen] = React.useState(viewMode !== "docs");
    return (
      <Stack gap={4} className="p-6" style={{ minHeight: "24rem" }}>
        <Stack direction="row" gap={2} wrap="wrap">
          <Button ref={room} variant="outline">
            Draw a room
          </Button>
          <Button variant="ghost" onClick={() => setOpen(true)}>
            Show the step
          </Button>
        </Stack>
        <Hotspot target={room} visible={open} />
        <TourStep
          open={open}
          target={room}
          side="bottom"
          align="start"
          tourLabel="Add a room"
          step={2}
          stepCount={3}
          title="Draw a room"
          body="Click each corner of the room, then click the first again."
          onNext={() => setOpen(false)}
          onClose={() => setOpen(false)}
        />
      </Stack>
    );
  },
};

/** In a right-to-left interface it sits on the corner at the line's end. */
export const RightToLeft: Story = {
  render: (_args, { globals }) => (
    <ThemeProvider
      dir="rtl"
      theme={globals.theme === "dark" ? "dark" : "light"}
    >
      <Tools />
    </ThemeProvider>
  ),
};
