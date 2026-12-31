import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import {
  KozmosStack,
  KozmosThemeProvider,
  KozmosTreeSelect,
  type KozmosTreeItem,
} from "../../index";

/**
 * Vue's TreeSelect: the stories React's has, with the same names, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity/tree-select.parity.spec.ts draws them in both.
 */

/** What a client does, a sector and what is under it. */
const clientTypes: KozmosTreeItem[] = [
  { id: "aviation", name: "Aviation" },
  {
    id: "healthcare",
    name: "Healthcare",
    children: [
      { id: "clinic", name: "Clinic" },
      { id: "hospital", name: "Hospital" },
      { id: "laboratory", name: "Laboratory" },
    ],
  },
  {
    id: "retail",
    name: "Retail",
    children: [
      { id: "department-store", name: "Department store" },
      { id: "shopping-mall", name: "Shopping mall" },
    ],
  },
  { id: "workplace", name: "Workplace" },
];

const places: KozmosTreeItem[] = [
  {
    id: "harbour",
    name: "Harbour Medical Centre",
    children: [
      {
        id: "outpatients",
        name: "Outpatients building",
        children: [
          {
            id: "level-3",
            name: "Level 3",
            children: [
              { id: "eye", name: "Eye clinic waiting room" },
              { id: "ear", name: "Ear clinic waiting room" },
            ],
          },
        ],
      },
    ],
  },
  { id: "riverside", name: "Riverside Hospital" },
];

const clientTypesAr: KozmosTreeItem[] = [
  { id: "aviation", name: "الطيران" },
  {
    id: "healthcare",
    name: "الرعاية الصحية",
    children: [
      { id: "clinic", name: "عيادة" },
      { id: "hospital", name: "مستشفى" },
    ],
  },
  { id: "workplace", name: "مكان العمل" },
];

type Args = Record<string, unknown>;

const meta: Meta<typeof KozmosTreeSelect> = {
  title: "Vue/Core/Inputs/TreeSelect",
  component: KozmosTreeSelect,
  args: {
    data: clientTypes,
    label: "Client type",
    placeholder: "Choose a type",
  },
  decorators: [
    () => ({
      template: '<div style="width: 320px; max-width: 100%"><story /></div>',
    }),
  ],
};

export default meta;
type Story = StoryObj<Args>;

const drawn = (args: Args, more: Args = {}) =>
  h(KozmosTreeSelect, { ...args, ...more } as never);

/** Any row can be chosen; a parent opens by its arrow. */
export const Default: Story = {
  render: (args) => ({ setup: () => () => drawn(args) }),
};

/** The path to the choice, from the top of the tree. */
export const WithValue: Story = {
  args: { defaultValue: "clinic" },
  render: (args) => ({ setup: () => () => drawn(args) }),
};

/** A path longer than the field is cut at its start: the choice stays. */
export const LongPath: Story = {
  args: { data: places, label: "Place", defaultValue: "eye" },
  render: (args) => ({ setup: () => () => drawn(args) }),
};

/**
 * Open, at the choice with its branch open. Shut on the docs page, where the
 * open list would hold the page still.
 */
export const Open: Story = {
  args: { defaultValue: "clinic" },
  render: (args, { viewMode }) => ({
    setup: () => () =>
      h("div", { style: { minHeight: "400px" } }, [
        drawn(args, { defaultOpen: viewMode !== "docs" }),
      ]),
  }),
};

/** Only a row with nothing under it can be chosen: a press on a parent opens it. */
export const LeavesOnly: Story = {
  args: { leavesOnly: true },
  render: (args) => ({
    setup: () => () =>
      h(KozmosTreeSelect, args as never, {
        description: () => ["Choose the closest match."],
      }),
  }),
};

/** Required, with an error, read only and disabled. */
export const States: Story = {
  render: (args) => ({
    setup: () => () =>
      h(KozmosStack, { gap: 4 }, () => [
        drawn(args, { required: true, label: "Required" }),
        drawn(args, {
          label: "With an error",
          error: "Choose the client's type",
        }),
        drawn(args, {
          label: "Read only",
          readOnly: true,
          defaultValue: "hospital",
        }),
        drawn(args, {
          label: "Disabled",
          disabled: true,
          defaultValue: "hospital",
        }),
      ]),
  }),
};

/** Right to left: the path reads from the right, and is cut at its start. */
export const RightToLeft: Story = {
  args: {
    data: clientTypesAr,
    label: "نوع العميل",
    placeholder: "اختر النوع",
    defaultValue: "clinic",
  },
  render: (args, { globals }) => ({
    setup: () => () =>
      h(
        KozmosThemeProvider,
        {
          dir: "rtl",
          theme: globals?.theme === "dark" ? "dark" : "light",
          density: globals?.density === "compact" ? "compact" : "touch",
        },
        () => drawn(args),
      ),
  }),
};
