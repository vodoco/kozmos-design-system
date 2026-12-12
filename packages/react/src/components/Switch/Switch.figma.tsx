import figma from "@figma/code-connect";
import { Switch } from "./Switch";

/**
 * Figma Code Connect: Switch
 * @url https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=77-1465
 */
figma.connect(
  Switch,
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=77-1465",
  {
    props: {
      checked: figma.enum("Checked", {
        Unchecked: undefined,
        Checked: true,
        Mixed: undefined,
      }),
      // Decision 189: Mixed is a value of the Checked axis, so a mixed
      // switch can be disabled or in error too.
      mixed: figma.enum("Checked", {
        Unchecked: undefined,
        Checked: undefined,
        Mixed: true,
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
      showStateLabel: figma.boolean("Show State Label", {
        true: true,
        false: undefined,
      }),
    },
    example: ({
      checked,
      mixed,
      disabled,
      error,
      label,
      description,
      showStateLabel,
    }) => (
      <Switch
        checked={checked}
        mixed={mixed}
        disabled={disabled}
        error={error}
        label={label}
        description={description}
        showStateLabel={showStateLabel}
      />
    ),
  },
);
