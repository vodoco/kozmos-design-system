import * as React from "react";
import {
  InactivityPrompt,
  type InactivityPromptProps,
} from "../src/components/InactivityPrompt";
import { Button } from "../src/components/Button/Button";
import { Input } from "../src/components/Input/Input";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";

/** A screen with a field on it, left alone, and what the prompt told it. */
export function LeftAlone({
  dark,
  dir,
  ...props
}: Partial<InactivityPromptProps> & { dark?: boolean; dir?: "rtl" }) {
  const [told, setTold] = React.useState<string[]>([]);
  return (
    <ThemeProvider defaultTheme={dark ? "dark" : "light"} dir={dir}>
      <div style={{ font: "16px/24px Arial", padding: 16 }}>
        <Input label="Where to?" defaultValue="Harbour" />
        <Button>Go</Button>
        <p data-testid="told">{told.join(", ")}</p>
      </div>
      <InactivityPrompt
        {...props}
        onKeep={() => setTold((was) => [...was, "keep"])}
        onStartOver={(reason) => setTold((was) => [...was, reason])}
      />
    </ThemeProvider>
  );
}
