import type { Meta, StoryObj } from "@storybook/react";
import { List, ListItem } from "../List/List";
import { AIMessage } from "./AIMessage";

const meta = {
  id: "product-sdk-aimessage",
  title: "SDK/Assistant/AIMessage",
  component: AIMessage,
  parameters: { layout: "centered" },
} satisfies Meta<typeof AIMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: "The closest accessible restroom is on the second floor." },
};

/**
 * Story 10: what the assistant is doing is itself the first visible response.
 * From the reply's first word it is gone, and the words stand alone.
 */
export const Streaming: Story = {
  args: { status: "streaming", activity: "Looking through this building" },
};

/** Story 10: the ten-second stop, drawn rather than left silent. */
export const TimedOut: Story = { args: { status: "timedOut" } };

/**
 * An answer in steps (GAP-502): a List with a `marker` among the reply's
 * words. It takes the reply's text style, stands 8 from the words around it,
 * and is heard as a list of three.
 */
export const Steps: Story = {
  render: () => (
    <AIMessage>
      To book a desk for tomorrow:
      <List marker="number">
        <ListItem>Open the map and choose the second floor.</ListItem>
        <ListItem>
          Press a desk that is free. You can ask for:
          <List marker="bullet">
            <ListItem>a window seat;</ListItem>
            <ListItem>two screens.</ListItem>
          </List>
        </ListItem>
        <ListItem>Press Book, and choose the hours you need it for.</ListItem>
      </List>
      The desk is held for fifteen minutes after its start.
    </AIMessage>
  ),
};
