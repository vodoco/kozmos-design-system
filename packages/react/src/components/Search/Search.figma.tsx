import figma from "@figma/code-connect";
import { Search } from "./Search";

/**
 * Figma Code Connect: Search
 * @url https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=80-391
 */
figma.connect(
  Search,
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=80-391",
  {
    props: {
      disabled: figma.enum("State", {
        Default: undefined,
        Focus: undefined,
        Disabled: true,
        Readonly: undefined,
      }),
      readOnly: figma.enum("State", {
        Default: undefined,
        Focus: undefined,
        Disabled: undefined,
        Readonly: true,
      }),
      autoFocus: figma.enum("State", {
        Default: undefined,
        Focus: true,
        Disabled: undefined,
        Readonly: undefined,
      }),
      // Show Error Text says why under it: `error` as words (GAP-378).
      error: figma.enum("Status", {
        Default: undefined,
        Error: figma.boolean("Show Error Text", {
          true: figma.string("Error Text"),
          false: true,
        }),
      }),
      label: figma.string("Label Text"),
      placeholder: figma.string("Placeholder Text"),
      clearable: figma.boolean("Show Clear", { true: true, false: undefined }),
    },
    example: ({
      autoFocus,
      clearable,
      disabled,
      error,
      label,
      placeholder,
      readOnly,
    }) => (
      <Search
        autoFocus={autoFocus}
        clearable={clearable}
        disabled={disabled}
        error={error}
        label={label}
        placeholder={placeholder}
        readOnly={readOnly}
      />
    ),
  },
);
