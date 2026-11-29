import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosFeedbackCard } from "../../index";

/**
 * Vue's FeedbackCard: the stories React's has, with the same names and args,
 * each inside the KozmosThemeProvider the Storybook's decorator gives every
 * story. test/parity draws each of React's in both and holds Vue's render to
 * React's. Its words, its scale and its count are props; its submit is
 * `@submit-feedback`.
 */
type Args = Record<string, unknown>;
const SLOTS = ["children"];

const meta: Meta<Args> = {
  title: "Vue/Core/Feedback/FeedbackCard",
  component: KozmosFeedbackCard,
  parameters: { layout: "centered" },
  // React's node props are Vue's slots: `children` the default slot, the
  // rest slots of their own names, each drawing its arg's text.
  render: (args) => ({
    setup: () => () => {
      const props: Args = {};
      const slots: Record<string, () => string> = {};
      for (const [key, value] of Object.entries(args)) {
        // React's `className` is Vue's `class`.
        if (!SLOTS.includes(key))
          props[key === "className" ? "class" : key] = value;
        else if (value !== undefined && value !== null)
          slots[key === "children" ? "default" : key] = () => String(value);
      }
      return h(KozmosFeedbackCard, props, slots);
    },
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {
  args: {
    className: "w-[360px]",
    title: "Rate your visit",
    description: "How was your route today?",
  },
};

export const Submitting: Story = {
  args: {
    className: "w-[360px]",
    title: "Rate your visit",
    description: "How was your route today?",
    isSubmitting: true,
  },
};

export const ThumbsWithACountedComment: Story = {
  args: {
    title: "Are you enjoying Express Maps?",
    description: "Your feedback remains anonymous.",
    variant: "thumbs",
    count: {
      limit: 512,
      minimum: 50,
    },
    commentPlaceholder: "Your feedback",
    submitLabel: "Submit",
  },
};
