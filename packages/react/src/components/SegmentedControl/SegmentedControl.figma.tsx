import figma from "@figma/code-connect";
import { SegmentedControl } from "./SegmentedControl";

figma.connect(
  SegmentedControl,
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=309-5165",
  {
    props: {
      size: figma.enum("Size", {
        Small: "sm",
        Default: "default",
        Large: "lg",
      }),
      defaultValue: figma.enum("Active", {
        One: "one",
        Two: "two",
        Three: "three",
      }),
      disabled: figma.enum("State", {
        Default: undefined,
        Focus: undefined,
        Disabled: true,
        Error: undefined,
        Mixed: undefined,
      }),
      // Show Error Text says why under it: `error` as words (GAP-378).
      error: figma.enum("State", {
        Default: undefined,
        Focus: undefined,
        Disabled: undefined,
        Error: figma.boolean("Show Error Text", {
          true: figma.string("Error Text"),
          false: true,
        }),
        Mixed: undefined,
      }),
      // Decision 191: no option chosen, whatever Active says, and the
      // "Multiple values" line, Mixed Text, under the track.
      mixed: figma.enum("State", { Mixed: true }),
      mixedLabel: figma.string("Mixed Text"),
      item1Text: figma.string("Item 1 Text"),
      item2Text: figma.string("Item 2 Text"),
      item3Text: figma.string("Item 3 Text"),
    },
    example: ({
      defaultValue,
      disabled,
      error,
      item1Text,
      item2Text,
      item3Text,
      mixed,
      mixedLabel,
      size,
    }) => (
      <SegmentedControl
        defaultValue={defaultValue}
        disabled={disabled}
        error={error}
        mixed={mixed}
        mixedLabel={mixedLabel}
        items={[
          { value: "one", label: item1Text },
          { value: "two", label: item2Text },
          { value: "three", label: item3Text },
        ]}
        size={size}
      />
    ),
  },
);
