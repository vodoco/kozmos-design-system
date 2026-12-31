import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosPropertyField, KozmosRatingEditor } from "../index";

/**
 * Vue's RatingEditor, a Dashboard module (`@kozmos-ds/vue/dashboard`): the
 * stories React's has, with the same names and args, each in its property's
 * frame, inside the KozmosThemeProvider the Storybook's decorator gives
 * every story. test/parity draws each of React's in both and holds Vue's
 * render to React's.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Dashboard/RatingEditor",
  component: KozmosRatingEditor,
  parameters: { layout: "padded" },
  render: (args) => ({
    setup: () => () =>
      h(KozmosPropertyField, { name: "Rating", onRemove: () => {} }, () =>
        h(KozmosRatingEditor, args),
      ),
  }),
};

export default meta;
type Story = StoryObj<Args>;

/**
 * The rating, its max and its count, and the preview: five stars to the
 * nearest half (decision 181), and the exact numbers in words.
 */
export const Default: Story = {
  args: { defaultValue: { rating: 4.3, max: 5, count: 120 } },
};

/** A rating out of 100, previewed as five stars: 86 of 100 is 4½. */
export const OutOf100: Story = {
  args: { defaultValue: { rating: 86, max: 100, count: 120 } },
};

/**
 * A rating above its max is an error on both fields, and a count must be
 * a whole number of 0 or more. Each field is invalid and described by its
 * message; no preview of a rating that cannot be.
 */
export const Errors: Story = {
  args: { defaultValue: { rating: 7, max: 5, count: -3 } },
};

/** A multi-selection whose ratings differ (GAP-153). */
export const Mixed: Story = {
  args: {
    defaultValue: { rating: null, max: 5, count: null },
    mixed: { rating: true, count: true },
  },
};
