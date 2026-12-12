import figma from "@figma/code-connect";
import { PasswordInput } from "./PasswordInput";

figma.connect(
  PasswordInput,
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=412-2642",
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
      status: figma.enum("Status", {
        Default: "default",
        Error: "error",
        Warning: "warning",
        Success: "success",
      }),
      defaultVisible: figma.enum("Visibility", {
        Hidden: undefined,
        Visible: true,
      }),
      label: figma.string("Label Text"),
      placeholder: figma.string("Placeholder Text"),
      helperText: figma.boolean("Show Helper Text", {
        true: figma.string("Helper Text"),
        false: undefined,
      }),
    },
    example: ({
      autoFocus,
      defaultVisible,
      disabled,
      helperText,
      label,
      placeholder,
      readOnly,
      status,
    }) => (
      <PasswordInput
        autoFocus={autoFocus}
        defaultVisible={defaultVisible}
        disabled={disabled}
        helperText={helperText}
        label={label}
        placeholder={placeholder}
        readOnly={readOnly}
        status={status}
      />
    ),
  },
);
