import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import {
  KozmosInput,
  KozmosMultiSelect,
  KozmosNumberInput,
  KozmosSelect,
  KozmosSelectContent,
  KozmosSelectItem,
  KozmosSelectTrigger,
  KozmosSelectValue,
  KozmosStack,
} from "../../index";
import {
  DEFAULT_OPENING_HOURS,
  KozmosKeyValueList,
  KozmosOpeningHoursEditor,
  KozmosPropertyField,
  KozmosRatingEditor,
} from "../index";

/**
 * Vue's PropertyField, a Dashboard module (`@kozmos-ds/vue/dashboard`): the
 * stories React's has, with the same names and args, each inside the
 * KozmosThemeProvider the Storybook's decorator gives every story. What the
 * property is, React's `info`, is the #info slot, and React's `onRemove` is
 * the remove event. test/parity draws each of React's in both and holds
 * Vue's render to React's.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Dashboard/PropertyField",
  component: KozmosPropertyField,
  parameters: { layout: "padded" },
  args: {
    name: "Capacity",
    info: "How many people the space holds at once.",
    onRemove: () => {},
  },
};

export default meta;
type Story = StoryObj<Args>;

const occupancy = [
  { value: "available", label: "Available" },
  { value: "occupied", label: "Occupied" },
  { value: "underConstruction", label: "Under construction" },
  { value: "temporarilyClosed", label: "Temporarily closed" },
];
const restrictions = [
  { value: "invite-only", label: "Invite only" },
  { value: "membership-required", label: "Membership required" },
  { value: "booking-required", label: "Booking required" },
  { value: "ticket-required", label: "Ticket required" },
];
const occupancySelect = (props: Args) =>
  h(KozmosSelect, props, () => [
    h(KozmosSelectTrigger, { "aria-label": "Occupancy Status" }, () =>
      h(KozmosSelectValue),
    ),
    h(KozmosSelectContent, null, () =>
      occupancy.map((option) =>
        h(
          KozmosSelectItem,
          { key: option.value, value: option.value },
          () => option.label,
        ),
      ),
    ),
  ]);

/**
 * Properties in their frames: each name, what it is, and the red trash.
 * An Integer, an Enum and an Array (decision 177): Select and MultiSelect
 * take each option's value and label, and show the label, never a raw key;
 * a chip's remove button is named for its label, "Remove Invite only".
 */
export const Default: Story = {
  render: ({ info, ...args }) => ({
    setup: () => () =>
      h(KozmosStack, { gap: 3 }, () => [
        h(KozmosPropertyField, args as { name: string }, {
          default: () =>
            h(KozmosNumberInput, {
              "aria-label": "Capacity",
              defaultValue: 120,
              min: 0,
            }),
          info: () => info as string,
        }),
        h(
          KozmosPropertyField,
          { name: "Occupancy Status", onRemove: () => {} },
          () => occupancySelect({ defaultValue: "underConstruction" }),
        ),
        h(
          KozmosPropertyField,
          { name: "Access Restrictions", onRemove: () => {} },
          () =>
            h(KozmosMultiSelect, {
              "aria-label": "Access Restrictions",
              options: restrictions,
              defaultValue: ["invite-only", "booking-required"],
            }),
        ),
      ]),
  }),
};

/**
 * Several items selected whose values differ (GAP-153): every editor here
 * keeps its mixed values, shows "Multiple values" and no value, until the
 * visitor edits it. A text, a number, an enum, a day of the opening hours,
 * the rating and a key–value row.
 */
export const MultiSelection: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosStack, { gap: 3 }, () => [
        h(KozmosPropertyField, { name: "Description" }, () =>
          h(KozmosInput, { "aria-label": "Description", mixed: true }),
        ),
        h(KozmosPropertyField, { name: "Capacity" }, () =>
          h(KozmosNumberInput, { "aria-label": "Capacity", mixed: true }),
        ),
        h(KozmosPropertyField, { name: "Occupancy Status" }, () =>
          occupancySelect({ mixed: true }),
        ),
        h(KozmosPropertyField, { name: "Opening Hours" }, () =>
          h(KozmosOpeningHoursEditor, {
            defaultValue: DEFAULT_OPENING_HOURS,
            mixedDays: ["saturday", "sunday"],
          }),
        ),
        h(KozmosPropertyField, { name: "Rating" }, () =>
          h(KozmosRatingEditor, {
            defaultValue: { rating: null, max: 5, count: null },
            mixed: { rating: true, count: true },
          }),
        ),
        h(KozmosPropertyField, { name: "Extra Data" }, () =>
          h(KozmosKeyValueList, {
            defaultValue: [
              { id: "a", name: "vendor", type: "text", value: "", mixed: true },
              {
                id: "b",
                name: "floors",
                type: "number",
                value: null,
                mixed: true,
              },
            ],
          }),
        ),
      ]),
  }),
};
