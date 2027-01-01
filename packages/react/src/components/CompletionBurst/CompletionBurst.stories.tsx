import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { ShieldTick } from "@kozmos-ds/icons";
import { CompletionBurst } from "./CompletionBurst";
import { Button } from "../Button";
import { Heading } from "../Heading";
import { Stack } from "../Stack";
import { Text } from "../Text";

const meta: Meta<typeof CompletionBurst> = {
  id: "core-feedback-completionburst",
  title: "Core/Feedback/CompletionBurst",
  component: CompletionBurst,
};

export default meta;
type Story = StoryObj<typeof CompletionBurst>;

/** Over the app's own words, which say what is done. */
export const Default: Story = {
  render: () => (
    <Stack gap={3} align="center">
      <CompletionBurst />
      <Heading level={3} as="h2" align="center">
        All 24 beacons installed
      </Heading>
      <Text align="center">Every planned beacon is installed and saved.</Text>
    </Stack>
  ),
};

/** The mark with another icon, drawn at 32 like the tick. */
export const OwnIcon: Story = {
  render: () => (
    <Stack gap={3} align="center">
      <CompletionBurst icon={<ShieldTick />} />
      <Heading level={3} as="h2" align="center">
        Signed off
      </Heading>
    </Stack>
  ),
};

/** It plays once. A new `key` plays it again. */
export const PlayedAgain: Story = {
  render: () => {
    const Again = () => {
      const [played, setPlayed] = useState(1);
      return (
        <Stack gap={3} align="center">
          <CompletionBurst key={played} />
          <Heading level={3} as="h2" align="center">
            Recording uploaded
          </Heading>
          <Button variant="outline" onClick={() => setPlayed(played + 1)}>
            Play again
          </Button>
        </Stack>
      );
    };
    return <Again />;
  },
};
