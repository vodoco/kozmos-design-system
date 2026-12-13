import figma from "@figma/code-connect";
import { Checkbox } from "./Checkbox";

/**
 * Figma Code Connect: Checkbox
 * @url https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=77-1410
 */
figma.connect(
  Checkbox,
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=77-1410",
  {
    props: {
      // Decision 188: Indeterminate is the mixed state.
      checked: figma.enum("Checked", {
        Unchecked: undefined,
        Checked: true,
        Indeterminate: "indeterminate",
      }),
      disabled: figma.enum("State", {
        Default: undefined,
        Disabled: true,
        Error: undefined,
      }),
      error: figma.enum("State", {
        Default: undefined,
        Disabled: undefined,
        Error: true,
      }),
      label: figma.string("Label Text"),
      // GAP-162: the line under the label, read as its description.
      description: figma.boolean("Show Description", {
        true: figma.string("Description Text"),
        false: undefined,
      }),
    },
    example: ({ checked, disabled, error, label, description }) => (
      <Checkbox
        checked={checked}
        disabled={disabled}
        error={error}
        label={label}
        description={description}
      />
    ),
  },
);
