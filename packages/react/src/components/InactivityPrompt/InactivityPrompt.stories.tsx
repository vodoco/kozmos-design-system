import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import {
  InactivityPrompt,
  type InactivityPromptProps,
  type InactivityReason,
} from "./InactivityPrompt";
import { Button } from "../Button/Button";
import { Stack } from "../Stack/Stack";
import { Text } from "../Text/Text";

const SAID: Record<InactivityReason | "kept", string> = {
  kept: "Someone is still there.",
  pressed: "Started over: they asked to.",
  timeout: "Started over: nobody answered.",
};

/** A screen that is left alone, from the button's press on or from the start. */
function LeftAlone({
  left: start = false,
  onStartOver,
  onKeep,
  ...args
}: InactivityPromptProps & { left?: boolean }) {
  const [left, setLeft] = React.useState(start);
  const [said, setSaid] = React.useState("");
  const say = (what: keyof typeof SAID) => {
    setLeft(false);
    setSaid(SAID[what]);
  };
  return (
    <Stack gap={4} align="start">
      <Text>
        Press the button, then touch nothing. It asks after three seconds.
      </Text>
      <Button
        variant="outline"
        onClick={() => {
          setSaid("");
          setLeft(true);
        }}
      >
        Leave the screen alone
      </Button>
      <Text role="status">{said}</Text>
      <InactivityPrompt
        {...args}
        enabled={left}
        onKeep={() => {
          say("kept");
          onKeep?.();
        }}
        onStartOver={(reason) => {
          say(reason);
          onStartOver(reason);
        }}
      />
    </Stack>
  );
}

const meta: Meta<typeof InactivityPrompt> = {
  id: "core-overlays-inactivityprompt",
  title: "Core/Overlays/InactivityPrompt",
  component: InactivityPrompt,
  args: { after: 3, onStartOver: () => {} },
};

export default meta;
type Story = StoryObj<typeof InactivityPrompt>;

/** Nobody touches the screen for three seconds: it asks. */
export const Default: Story = {
  render: (args) => <LeftAlone {...args} />,
};

/** On a route, with its own words, and minutes to answer in. */
export const OnARoute: Story = {
  args: {
    after: 0,
    countdown: 300,
    description: (seconds: number) =>
      `This route closes in ${Math.ceil(seconds / 60)} minutes.`,
    keepLabel: "Keep this route",
  },
  render: (args) => <LeftAlone {...args} left />,
};
