import React from "react";
import {
  CompletionBurst,
  DesignConfigProvider,
  Stack,
  Text,
  ThemeProvider,
} from "../src";

/** A burst over the app's words, and a button that plays it again. */
export function Done({
  dir,
  motion = "full",
  theme = "light",
}: {
  dir?: "ltr" | "rtl";
  motion?: "full" | "reduced";
  theme?: "light" | "dark";
}) {
  const [played, setPlayed] = React.useState(1);
  return (
    <DesignConfigProvider config={{ motion }}>
      <ThemeProvider dir={dir} theme={theme}>
        <Stack gap={3} align="center">
          <CompletionBurst key={played} data-testid="burst" />
          <Text>All done</Text>
          <button type="button" onClick={() => setPlayed(played + 1)}>
            Again
          </button>
        </Stack>
      </ThemeProvider>
    </DesignConfigProvider>
  );
}
