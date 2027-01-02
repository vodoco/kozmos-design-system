import type { Meta, StoryObj } from "@storybook/vue3";
import { ref } from "vue";
import { KozmosCodeEditor } from "../../../../packages/code-editor/src/vue";
import * as sample from "../../../../packages/code-editor/fixtures/samples";

/**
 * Vue's CodeEditor: the stories React's has, with the same names and args.
 * packages/code-editor/e2e/same.spec.ts holds Vue's editor to React's.
 */
const meta: Meta<typeof KozmosCodeEditor> = {
  title: "Vue/Core/Inputs/CodeEditor",
  component: KozmosCodeEditor,
  args: {
    label: "Zone rules",
    description: "What the zone shows, as JSON.",
    defaultValue: sample.ZONE,
  },
  render: (args) => ({
    components: { KozmosCodeEditor },
    setup: () => ({ args }),
    template: `<KozmosCodeEditor v-bind="args" style="max-width: 35rem" />`,
  }),
};

export default meta;
type Story = StoryObj<typeof KozmosCodeEditor>;

/** Line numbers, colours by kind, and Format and Copy over the code. */
export const Default: Story = {};

/** The first error is marked on its line and said under the editor. */
export const WithAnError: Story = {
  args: { defaultValue: sample.WRONG },
};

/** There to read, select and copy: Format is away. */
export const ReadOnly: Story = {
  args: { readOnly: true },
};

export const Disabled: Story = {
  args: { disabled: true },
};

/** `status` is the app's own words, read out as they change. */
export const WithStatus: Story = {
  render: ({ defaultValue, ...args }) => ({
    components: { KozmosCodeEditor },
    setup() {
      const text = ref(defaultValue ?? "");
      const saved = ref(text.value);
      return { args, text, saved };
    },
    template: `
      <KozmosCodeEditor
        v-bind="args"
        v-model="text"
        :status="text === saved ? 'Saved' : 'Not saved yet'"
        style="max-width: 35rem"
        @blur="saved = text"
      />
    `,
  }),
};

/** It grows with its text to `max-rows`, 16, and then it scrolls. */
export const Long: Story = {
  args: { defaultValue: sample.longText(200) },
};

/** `rows`, 4, is the room it has for no text at all, which is no error. */
export const Empty: Story = {
  args: { defaultValue: "" },
};
