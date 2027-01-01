import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { CodeEditor } from "../../../../packages/code-editor/src";
import * as sample from "../../../../packages/code-editor/fixtures/samples";

const meta: Meta<typeof CodeEditor> = {
  id: "inputs-codeeditor",
  title: "Core/Inputs/CodeEditor",
  component: CodeEditor,
  args: {
    label: "Zone rules",
    description: "What the zone shows, as JSON.",
    defaultValue: sample.ZONE,
    style: { maxWidth: "35rem" },
  },
};

export default meta;
type Story = StoryObj<typeof CodeEditor>;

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
  render: function WithStatus({ defaultValue, ...args }) {
    const [text, setText] = useState(defaultValue ?? "");
    const [saved, setSaved] = useState(text);
    return (
      <CodeEditor
        {...args}
        value={text}
        onChange={setText}
        onBlur={() => setSaved(text)}
        status={text === saved ? "Saved" : "Not saved yet"}
      />
    );
  },
};

/** It grows with its text to `maxRows`, 16, and then it scrolls. */
export const Long: Story = {
  args: { defaultValue: sample.longText(200) },
};

/** `rows`, 4, is the room it has for no text at all, which is no error. */
export const Empty: Story = {
  args: { defaultValue: "" },
};
