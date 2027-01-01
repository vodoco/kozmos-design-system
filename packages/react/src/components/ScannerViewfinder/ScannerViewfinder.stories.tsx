import type { Meta, StoryObj } from "@storybook/react";
import { fn } from "@storybook/test";
import { useState } from "react";
import { ScannerViewfinder } from "./ScannerViewfinder";
import { Button } from "../Button";

const meta: Meta<typeof ScannerViewfinder> = {
  id: "core-media-scannerviewfinder",
  title: "Core/Media/ScannerViewfinder",
  component: ScannerViewfinder,
  parameters: { layout: "fullscreen" },
  // It fills the box it is put in: a phone's window here.
  decorators: [
    (Story) => (
      <div style={{ height: "640px" }}>
        <Story />
      </div>
    ),
  ],
  args: {
    title: "Scan a code",
    closeLabel: "Close the scanner",
    frameLabel: "Hold the code inside the square",
    hint: "Point the camera at the code on the wall.",
    onClose: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof ScannerViewfinder>;

/** A stand-in for the camera's picture: a wall with a label on it. */
const wall = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="390" height="640" viewBox="0 0 390 640"><path fill="#4a5562" d="M0 0h390v640H0z"/><path stroke="#39434e" stroke-width="3" d="M0 90h390M0 270h390M0 450h390M80 0v640M310 0v640"/><rect width="110" height="110" x="140" y="220" fill="#e4e7ea" rx="16"/><path fill="#17191c" d="M158 238h24v24h-24zM208 238h24v24h-24zM158 288h24v24h-24zM192 250h8v22h-8zM196 282h14v10h-14zM218 296h14v8h-14zM204 300h8v12h-8z"/></svg>',
)}`;

/** Over the picture your app draws: a `<video>` in an app, a still here. */
export const Default: Story = {
  args: {
    children: <img src={wall} alt="" />,
    action: <Button variant="link">Enter a code instead</Button>,
  },
};

/** Your app has read a code. The hint says so too, and the square stays. */
export const Detected: Story = {
  args: { children: <img src={wall} alt="" /> },
  render: (args) => {
    const Reads = () => {
      const [read, setRead] = useState(true);
      return (
        <ScannerViewfinder
          {...args}
          detected={read}
          hint={read ? "Code found." : args.hint}
          action={
            <Button variant="link" onClick={() => setRead(!read)}>
              {read ? "Scan another" : "Enter a code instead"}
            </Button>
          }
        />
      );
    };
    return <Reads />;
  },
};
