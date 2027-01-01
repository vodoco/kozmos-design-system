import React from "react";
import { CodeBlock, Input, PasswordInput, ThemeProvider } from "../src";

const Heart = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" {...props}>
    <circle cx="12" cy="12" r="9" />
  </svg>
);

/** The buttons that stand on the grey of a read-only field or a code block. */
export const ButtonsOnGrey = ({ theme }: { theme: "light" | "dark" }) => (
  <ThemeProvider defaultTheme={theme}>
    <div className="flex w-80 flex-col gap-4 bg-background p-4">
      <Input
        aria-label="Link"
        readOnly
        value="https://example.com/a"
        action={{ kind: "copy", label: "Copy link" }}
      />
      <Input
        aria-label="Kept"
        readOnly
        value="Gate 12"
        action={{
          kind: "toggle",
          label: "Not a favourite",
          icon: <Heart />,
          pressed: false,
          onPressedChange: () => {},
        }}
      />
      <Input
        aria-label="Starred"
        readOnly
        value="Gate 14"
        action={{
          kind: "toggle",
          label: "A favourite",
          icon: <Heart />,
          pressed: true,
          onPressedChange: () => {},
        }}
      />
      <PasswordInput aria-label="Secret" readOnly value="s3cret" />
      <CodeBlock label="Reply" code='{ "ok": true }' copyable />
      <Input
        aria-label="Plain"
        defaultValue="https://example.com/b"
        action={{ kind: "copy", label: "Copy plain" }}
      />
    </div>
  </ThemeProvider>
);
