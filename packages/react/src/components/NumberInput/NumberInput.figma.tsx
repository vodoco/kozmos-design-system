import figma from "@figma/code-connect";
import { NumberInput } from "./NumberInput";

const numberInputUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=338-1796";

const numberInputProps = {
  disabled: figma.enum("State", {
    Default: undefined,
    Focus: undefined,
    Disabled: true,
    Readonly: undefined,
    Mixed: undefined,
  }),
  readOnly: figma.enum("State", {
    Default: undefined,
    Focus: undefined,
    Disabled: undefined,
    Readonly: true,
    Mixed: undefined,
  }),
  autoFocus: figma.enum("State", {
    Default: undefined,
    Focus: true,
    Disabled: undefined,
    Readonly: undefined,
    Mixed: undefined,
  }),
  // GAP-153: a field of a multi-selection whose values differ, and its
  // way back once edited.
  mixed: figma.enum("State", { Mixed: true }),
  onResetMixed: figma.boolean("Reset Mixed", {
    true: () => {},
    false: undefined,
  }),
  mixedLabel: figma.string("Mixed Text"),
  resetMixedLabel: figma.string("Reset Mixed Text"),
  status: figma.enum("Status", {
    Default: "default",
    Error: "error",
    Warning: "warning",
    Success: "success",
  }),
  label: figma.string("Label Text"),
  valueText: figma.string("Value Text"),
  placeholder: figma.string("Placeholder Text"),
  helperText: figma.boolean("Show Helper Text", {
    true: figma.string("Helper Text"),
    false: undefined,
  }),
  unit: figma.boolean("Show Unit", {
    true: figma.string("Unit Text"),
    false: undefined,
  }),
};

// Steppers on is NumberInput's default; off is showSteppers={false}, written
// out: Code Connect writes nothing for a prop mapped to false.
figma.connect(NumberInput, numberInputUrl, {
  variant: { Steppers: "True" },
  props: numberInputProps,
  example: ({
    autoFocus,
    disabled,
    helperText,
    label,
    mixed,
    mixedLabel,
    onResetMixed,
    resetMixedLabel,
    placeholder,
    readOnly,
    status,
    unit,
    valueText,
  }) => {
    // Value Text is the field's text, which the input's defaultValue takes
    // as it is: Code Connect substitutes a property only where the example
    // uses it, never through Number().
    return (
      <NumberInput
        autoFocus={autoFocus}
        defaultValue={valueText}
        disabled={disabled}
        helperText={helperText}
        label={label}
        mixed={mixed}
        onResetMixed={onResetMixed}
        mixedLabel={mixedLabel}
        resetMixedLabel={resetMixedLabel}
        placeholder={placeholder}
        readOnly={readOnly}
        status={status}
        unit={unit}
      />
    );
  },
});

figma.connect(NumberInput, numberInputUrl, {
  variant: { Steppers: "False" },
  props: numberInputProps,
  example: ({
    autoFocus,
    disabled,
    helperText,
    label,
    mixed,
    mixedLabel,
    onResetMixed,
    resetMixedLabel,
    placeholder,
    readOnly,
    status,
    unit,
    valueText,
  }) => {
    // Value Text is the field's text, which the input's defaultValue takes
    // as it is: Code Connect substitutes a property only where the example
    // uses it, never through Number().
    return (
      <NumberInput
        autoFocus={autoFocus}
        defaultValue={valueText}
        disabled={disabled}
        helperText={helperText}
        label={label}
        mixed={mixed}
        onResetMixed={onResetMixed}
        mixedLabel={mixedLabel}
        resetMixedLabel={resetMixedLabel}
        placeholder={placeholder}
        readOnly={readOnly}
        showSteppers={false}
        status={status}
        unit={unit}
      />
    );
  },
});
