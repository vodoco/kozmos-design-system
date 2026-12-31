import figma from "@figma/code-connect";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./Select";

figma.connect(
  SelectTrigger,
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=80-432",
  {
    props: {
      disabled: figma.enum("State", {
        Default: undefined,
        Focus: undefined,
        Disabled: true,
        Mixed: undefined,
      }),
      autoFocus: figma.enum("State", {
        Default: undefined,
        Focus: true,
        Disabled: undefined,
        Mixed: undefined,
      }),
      // GAP-153: a field of a multi-selection whose values differ, and its
      // way back once chosen. Both are the root's: it holds the value.
      mixed: figma.enum("State", { Mixed: true }),
      onResetMixed: figma.boolean("Reset Mixed", {
        true: () => {},
        false: undefined,
      }),
      mixedLabel: figma.string("Mixed Text"),
      resetMixedLabel: figma.string("Reset Mixed Text"),
      // Show Error Text says why under it: `error` as words (GAP-377).
      error: figma.enum("Status", {
        Default: undefined,
        Error: figma.boolean("Show Error Text", {
          true: figma.string("Error Text"),
          false: true,
        }),
      }),
      // Decision 151 (CLOUD-UI-009): Ghost is the borderless trigger, the
      // map's level control. Default names no variant.
      variant: figma.enum("Variant", {
        Default: undefined,
        Ghost: "ghost",
      }),
      placeholder: figma.string("Placeholder Text"),
      open: figma.enum("Content", {
        Closed: undefined,
        Open: true,
      }),
      option1: figma.string("Option 1 Text"),
      option2: figma.string("Option 2 Text"),
      option3: figma.string("Option 3 Text"),
      // GAP-164: each option's count, beside its words, outside the item
      // text the closed select repeats.
      count1: figma.boolean("Show Counts", {
        true: figma.string("Option 1 Count"),
        false: undefined,
      }),
      count2: figma.boolean("Show Counts", {
        true: figma.string("Option 2 Count"),
        false: undefined,
      }),
      count3: figma.boolean("Show Counts", {
        true: figma.string("Option 3 Count"),
        false: undefined,
      }),
    },
    example: ({
      autoFocus,
      count1,
      count2,
      count3,
      disabled,
      error,
      mixed,
      mixedLabel,
      onResetMixed,
      open,
      option1,
      option2,
      option3,
      placeholder,
      resetMixedLabel,
      variant,
    }) => (
      <Select
        mixed={mixed}
        mixedLabel={mixedLabel}
        onResetMixed={onResetMixed}
        open={open}
        resetMixedLabel={resetMixedLabel}
      >
        <SelectTrigger
          autoFocus={autoFocus}
          disabled={disabled}
          error={error}
          variant={variant}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem count={count1} value="option-1">
            {option1}
          </SelectItem>
          <SelectItem count={count2} value="option-2">
            {option2}
          </SelectItem>
          <SelectItem count={count3} value="option-3">
            {option3}
          </SelectItem>
        </SelectContent>
      </Select>
    ),
  },
);
