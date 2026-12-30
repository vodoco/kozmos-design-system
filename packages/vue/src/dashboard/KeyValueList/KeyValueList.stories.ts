import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosKeyValueList, KozmosPropertyField } from "../index";

/**
 * Vue's KeyValueList, a Dashboard module (`@kozmos-ds/vue/dashboard`): the
 * stories React's has, with the same names and args, each in its property's
 * frame, inside the KozmosThemeProvider the Storybook's decorator gives
 * every story. test/parity draws each of React's in both and holds Vue's
 * render to React's.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Dashboard/KeyValueList",
  component: KozmosKeyValueList,
  parameters: { layout: "padded" },
  render: (args) => ({
    setup: () => () =>
      h(
        KozmosPropertyField,
        { name: "Extra Data (Custom Integration)", onRemove: () => {} },
        () => h(KozmosKeyValueList, args),
      ),
  }),
};

export default meta;
type Story = StoryObj<Args>;

/**
 * Rows of a name, a type and a value drawn for the type: a text field, a
 * number field, a switch. "Add field" ends the list.
 */
export const Default: Story = {
  args: {
    defaultValue: [
      { id: "a", name: "vendor", type: "text", value: "Acme" },
      { id: "b", name: "meta", type: "json", value: '{"zone":"B2"}' },
      { id: "c", name: "floors", type: "number", value: 3 },
      { id: "d", name: "public", type: "boolean", value: true },
    ],
  },
};

/** No rows yet: the add button alone. */
export const Empty: Story = {};

/**
 * A multi-selection whose values differ in a row (GAP-153). A switch has no
 * third state, so a mixed Boolean says "Multiple values" beside it.
 */
export const Mixed: Story = {
  args: {
    defaultValue: [
      { id: "a", name: "vendor", type: "text", value: "", mixed: true },
      { id: "c", name: "floors", type: "number", value: null, mixed: true },
      { id: "d", name: "public", type: "boolean", value: false, mixed: true },
    ],
  },
};
