import React from "react";
import {
  DensityScope,
  ON_SCREEN_KEYBOARD_ENGLISH,
  OnScreenKeyboard,
  SearchBar,
  ThemeProvider,
  type OnScreenKeyboardLayout,
} from "../src";

/** A kiosk's search with its keyboard, `width` wide, and a button before it. */
export function SearchWithKeyboard({
  density = "touch",
  dir = "ltr",
  layouts = [ON_SCREEN_KEYBOARD_ENGLISH],
  theme = "light",
  value = "",
  width = 402,
}: {
  density?: "touch" | "compact";
  dir?: "ltr" | "rtl";
  layouts?: OnScreenKeyboardLayout[];
  theme?: "light" | "dark";
  value?: string;
  width?: number;
}) {
  const field = React.useRef<HTMLInputElement>(null);
  const [query, setQuery] = React.useState(value);
  return (
    <ThemeProvider defaultTheme={theme} dir={dir}>
      <DensityScope density={density}>
        <div style={{ width, padding: 12 }}>
          <SearchBar
            ref={field}
            variant="inline"
            inputMode="none"
            value={query}
            onChange={setQuery}
          />
          <OnScreenKeyboard
            target={field}
            layouts={layouts}
            style={{ marginTop: 12 }}
          />
        </div>
      </DensityScope>
    </ThemeProvider>
  );
}
