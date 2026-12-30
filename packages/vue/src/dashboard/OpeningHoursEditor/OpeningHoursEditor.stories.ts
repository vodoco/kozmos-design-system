import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import {
  DEFAULT_OPENING_HOURS,
  KozmosOpeningHoursEditor,
  KozmosPropertyField,
} from "../index";

/**
 * Vue's OpeningHoursEditor, a Dashboard module
 * (`@kozmos-ds/vue/dashboard`): the stories React's has, with the same names
 * and args, each in its property's frame, inside the KozmosThemeProvider the
 * Storybook's decorator gives every story. test/parity draws each of React's
 * in both and holds Vue's render to React's.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Dashboard/OpeningHoursEditor",
  component: KozmosOpeningHoursEditor,
  parameters: { layout: "padded" },
  args: { locale: "en-GB" },
  render: (args) => ({
    setup: () => () =>
      h(
        KozmosPropertyField,
        { name: "Opening Hours", onRemove: () => {} },
        () => h(KozmosOpeningHoursEditor, args),
      ),
  }),
};

export default meta;
type Story = StoryObj<Args>;

/** A new field: Monday to Friday 08:00 to 22:00, the weekend closed. */
export const Default: Story = {};

/**
 * Overnight hours (decision 179): a close before the open is the next
 * day's, and "+1 day" says so beside it.
 */
export const Overnight: Story = {
  args: {
    defaultValue: {
      ...DEFAULT_OPENING_HOURS,
      friday: { open: "18:00", close: "02:00" },
      saturday: { open: "18:00", close: "03:00" },
      sunday: { alwaysOpen: true },
    },
  },
};

/** In the locale's words, from the week start asked for. */
export const Localised: Story = {
  args: {
    locale: "de",
    weekStart: "sunday",
    hoursLabel: "Öffnungszeiten",
    closedLabel: "Geschlossen",
    alwaysOpenLabel: "Immer geöffnet",
  },
};

/**
 * A multi-selection whose weekends differ (GAP-153): those days choose
 * nothing and say "Multiple values" until one is chosen.
 */
export const Mixed: Story = {
  args: { mixedDays: ["saturday", "sunday"] },
};
