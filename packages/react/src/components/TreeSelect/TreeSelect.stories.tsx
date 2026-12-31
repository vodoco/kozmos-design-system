import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Stack } from "../Stack/Stack";
import { ThemeProvider } from "../ThemeProvider/ThemeProvider";
import type { TreeItem } from "../Tree/Tree";
import { TreeSelect } from "./TreeSelect";

/** What a client does, a sector and what is under it. */
const clientTypes: TreeItem[] = [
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

const places: TreeItem[] = [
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

const clientTypesAr: TreeItem[] = [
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

const meta = {
  id: "core-inputs-treeselect",
  title: "Core/Inputs/TreeSelect",
  component: TreeSelect,
  args: {
    data: clientTypes,
    label: "Client type",
    placeholder: "Choose a type",
  },
  decorators: [
    (Story) => (
      <div style={{ width: 320, maxWidth: "100%" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TreeSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Any row can be chosen; a parent opens by its arrow. */
export const Default: Story = {};

/** The path to the choice, from the top of the tree. */
export const WithValue: Story = { args: { defaultValue: "clinic" } };

/** A path longer than the field is cut at its start: the choice stays. */
export const LongPath: Story = {
  args: { data: places, label: "Place", defaultValue: "eye" },
};

/**
 * Open, at the choice with its branch open. Shut on the docs page, where the
 * open list would hold the page still.
 */
export const Open: Story = {
  args: { defaultValue: "clinic" },
  render: (args, { viewMode }) => (
    <div style={{ minHeight: 400 }}>
      <TreeSelect {...args} defaultOpen={viewMode !== "docs"} />
    </div>
  ),
};

/** Only a row with nothing under it can be chosen: a press on a parent opens it. */
export const LeavesOnly: Story = {
  args: {
    leavesOnly: true,
    description: "Choose the closest match.",
  },
};

/** Required, with an error, read only and disabled. */
export const States: Story = {
  render: (args) => (
    <Stack gap={4}>
      <TreeSelect {...args} required label="Required" />
      <TreeSelect
        {...args}
        label="With an error"
        error="Choose the client's type"
      />
      <TreeSelect
        {...args}
        label="Read only"
        readOnly
        defaultValue="hospital"
      />
      <TreeSelect {...args} label="Disabled" disabled defaultValue="hospital" />
    </Stack>
  ),
};

/** Right to left: the path reads from the right, and is cut at its start. */
export const RightToLeft: Story = {
  args: {
    data: clientTypesAr,
    label: "نوع العميل",
    placeholder: "اختر النوع",
    defaultValue: "clinic",
  },
  render: (args, { globals }) => (
    <ThemeProvider
      dir="rtl"
      theme={globals.theme === "dark" ? "dark" : "light"}
    >
      <TreeSelect {...args} />
    </ThemeProvider>
  ),
};
