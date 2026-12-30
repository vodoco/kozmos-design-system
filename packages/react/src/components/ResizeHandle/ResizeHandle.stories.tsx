import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Text } from "../Text";
import { ResizeHandle } from "./ResizeHandle";

const meta: Meta<typeof ResizeHandle> = {
  id: "core-layout-resizehandle",
  title: "Core/Layout/ResizeHandle",
  component: ResizeHandle,
  argTypes: {
    panelPlacement: { control: "inline-radio", options: ["start", "end"] },
  },
};

export default meta;
type Story = StoryObj<typeof ResizeHandle>;

/** A side panel of a dashboard, beside its page, as wide as the handle says. */
const SidePanel = ({
  collapsible = false,
  panelPlacement = "start",
}: {
  collapsible?: boolean;
  panelPlacement?: "start" | "end";
}) => {
  const id = React.useId();
  const [width, setWidth] = React.useState(200);
  const panel = (
    <div
      id={id}
      className="shrink-0 overflow-hidden"
      hidden={width === 0}
      style={{ width }}
    >
      <div className="flex flex-col gap-2 p-4">
        <Text weight="semibold">Assistant</Text>
        <Text size="sm">Ask about this building.</Text>
      </div>
    </div>
  );
  const handle = (
    <ResizeHandle
      label="Resize the assistant"
      aria-controls={id}
      min={160}
      max={240}
      value={width}
      onValueChange={setWidth}
      collapsible={collapsible}
      panelPlacement={panelPlacement}
    />
  );
  return (
    <div className="flex h-72 w-full overflow-hidden rounded-container border">
      {panelPlacement === "start" && (
        <>
          {panel}
          {handle}
        </>
      )}
      <div className="min-w-0 flex-1 bg-muted p-4">
        <Text size="sm">Terminal A, level 1</Text>
      </div>
      {panelPlacement === "end" && (
        <>
          {handle}
          {panel}
        </>
      )}
    </div>
  );
};

/** Drag the panel's edge, or focus it and use the arrows, Home and End. */
export const Default: Story = { render: () => <SidePanel /> };

/**
 * A panel that can be put away: drag it past half its least width, press the
 * handle or Enter. The same brings it back as wide as it was.
 */
export const Collapsible: Story = { render: () => <SidePanel collapsible /> };

/** A panel at the page's end: it grows as the handle moves to the start. */
export const PanelAtTheEnd: Story = {
  render: () => <SidePanel collapsible panelPlacement="end" />,
};
