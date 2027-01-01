import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosAIMessage, KozmosList, KozmosListItem } from "../../index";

/**
 * Vue's AIMessage: the stories React's has, with the same names and args,
 * each inside the KozmosThemeProvider the Storybook's decorator gives every
 * story. test/parity draws each of React's in both and holds Vue's render to
 * React's.
 */
type Args = Record<string, unknown>;
const SLOTS = ["children", "actionCard", "trailing"];

const meta: Meta<Args> = {
  title: "Vue/SDK/Assistant/AIMessage",
  component: KozmosAIMessage,
  parameters: { layout: "centered" },
  // React's node props are Vue's slots: `children` the default slot, the
  // rest slots of their own names, each drawing its arg's text.
  render: (args) => ({
    setup: () => () => {
      const props: Args = {};
      const slots: Record<string, () => string> = {};
      for (const [key, value] of Object.entries(args)) {
        if (!SLOTS.includes(key)) props[key] = value;
        else if (value !== undefined && value !== null)
          slots[key === "children" ? "default" : key] = () => String(value);
      }
      return h(KozmosAIMessage, props, slots as never);
    },
  }),
};

export default meta;
type Story = StoryObj<Args>;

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
 * An answer in steps (GAP-502): a KozmosList with a `marker` among the
 * reply's words. It takes the reply's text style, stands 8 from the words
 * around it, and is heard as a list of three.
 */
export const Steps: Story = {
  render: () => ({
    setup: () => {
      const item = (...children: unknown[]) =>
        h(KozmosListItem, null, () => children as never);
      return () =>
        h(KozmosAIMessage, null, () => [
          "To book a desk for tomorrow:",
          h(KozmosList, { marker: "number" }, () => [
            item("Open the map and choose the second floor."),
            item(
              "Press a desk that is free. You can ask for:",
              h(KozmosList, { marker: "bullet" }, () => [
                item("a window seat;"),
                item("two screens."),
              ]),
            ),
            item("Press Book, and choose the hours you need it for."),
          ]),
          "The desk is held for fifteen minutes after its start.",
        ]);
    },
  }),
};
