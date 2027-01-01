import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { SignalMeter } from "./SignalMeter";
import { Button } from "../Button";
import { Heading } from "../Heading";
import { Stack } from "../Stack";

const meta: Meta<typeof SignalMeter> = {
  id: "core-feedback-signalmeter",
  title: "Core/Feedback/SignalMeter",
  component: SignalMeter,
  args: { label: "Signal strength", value: 78 },
};

export default meta;
type Story = StoryObj<typeof SignalMeter>;

/** Your own heading, the reading in a Tag, the bar and a line of words. */
export const Default: Story = {
  args: {
    tone: "success",
    reading: "−58 dBm",
    description: "Strong · about 2 m away. The bar fills as you move closer.",
    valueText: "strong, about 2 metres",
  },
  render: (args) => (
    <Stack gap={2} className="w-full max-w-sm">
      <Heading level={3} as="h2">
        Signal strength
      </Heading>
      <SignalMeter {...args} />
    </Stack>
  ),
};

/** Strong, fair, weak, and a thing that isn't heard yet: no reading, and the
 *  bar empty. */
export const Tones: Story = {
  render: () => (
    <Stack gap={6} className="w-full max-w-sm">
      <SignalMeter
        description="Strong · about 2 m away"
        label="Signal of beacon A"
        reading="−58 dBm"
        tone="success"
        value={78}
        valueText="strong, about 2 metres"
      />
      <SignalMeter
        description="Fair · about 8 m away"
        label="Signal of beacon B"
        reading="−76 dBm"
        tone="alert"
        value={41}
        valueText="fair, about 8 metres"
      />
      <SignalMeter
        description="Weak · about 20 m away"
        label="Signal of beacon C"
        reading="−92 dBm"
        tone="danger"
        value={12}
        valueText="weak, about 20 metres"
      />
      <SignalMeter
        description="Not heard yet"
        label="Signal of beacon D"
        value={0}
      />
    </Stack>
  ),
};

const STEPS = [
  { value: 12, tone: "danger", reading: "−92 dBm", words: "Weak" },
  { value: 41, tone: "alert", reading: "−76 dBm", words: "Fair" },
  { value: 78, tone: "success", reading: "−58 dBm", words: "Strong" },
] as const;

/** The reading as a person walks towards the thing: the bar moves to it. */
export const Walking: Story = {
  render: () => {
    const Walk = () => {
      const [step, setStep] = useState(0);
      const { words, ...now } = STEPS[step % STEPS.length];
      return (
        <Stack gap={4} align="start" className="w-full max-w-sm">
          <SignalMeter label="Signal strength" description={words} {...now} />
          <Button variant="outline" onClick={() => setStep(step + 1)}>
            Take a few steps
          </Button>
        </Stack>
      );
    };
    return <Walk />;
  },
};
