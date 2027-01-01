import type { Meta, StoryObj } from "@storybook/react";
import { fn } from "@storybook/test";
import { useState } from "react";
import { CameraViewfinder } from "./CameraViewfinder";

const meta: Meta<typeof CameraViewfinder> = {
  id: "core-media-cameraviewfinder",
  title: "Core/Media/CameraViewfinder",
  component: CameraViewfinder,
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
    title: "Photo of the beacon",
    closeLabel: "Close the camera without a photo",
    frameLabel: "Keep the beacon inside the square",
    hint: "Frame the beacon with its label in view.",
    shutterLabel: "Take the photo",
    onClose: fn(),
    onShutter: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof CameraViewfinder>;

/** A stand-in for the camera's picture: a beacon fixed to a wall. */
const wall = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="390" height="640" viewBox="0 0 390 640"><path fill="#4a5562" d="M0 0h390v640H0z"/><path stroke="#39434e" stroke-width="3" d="M0 90h390M0 270h390M0 450h390M80 0v640M310 0v640"/><rect width="130" height="130" x="130" y="160" fill="#e4e7ea" rx="28"/><circle cx="195" cy="205" r="8" fill="#8b96a3"/><path fill="#fff" d="M155 236h80v34h-80z"/><path fill="#17191c" d="M163 244h40v6h-40zM163 256h64v6h-64z"/></svg>',
)}`;

/** Over the picture your app draws: a `<video>` in an app, a still here. */
export const Default: Story = {
  args: { children: <img src={wall} alt="" /> },
};

/** Your app is taking the picture. A press of the shutter starts it, and
 *  closing gives it up. */
export const Busy: Story = {
  args: { children: <img src={wall} alt="" /> },
  render: (args) => {
    const Takes = () => {
      const [busy, setBusy] = useState(true);
      return (
        <CameraViewfinder
          {...args}
          busy={busy}
          shutterLabel={busy ? "Taking the photo" : "Take the photo"}
          onShutter={() => setBusy(true)}
          onClose={() => setBusy(false)}
        />
      );
    };
    return <Takes />;
  },
};
