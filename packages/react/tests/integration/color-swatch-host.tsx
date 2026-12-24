import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { ColorPicker, ThemeProvider } from "@kozmos-ds/react";

/**
 * ColorPicker's closed field in both themes and both directions, enabled and
 * disabled, for scripts/check-color-swatch.mjs (decision 294). The colour is
 * no role's, so a pixel of it is the swatch's.
 */
function Board({
  theme,
  dir,
}: {
  theme: "light" | "dark";
  dir: "ltr" | "rtl";
}) {
  return (
    <ThemeProvider theme={theme} dir={dir}>
      <div
        className="bg-background"
        style={{ display: "grid", gap: 16, padding: 16, width: 320 }}
      >
        {[false, true].map((disabled) => (
          <div
            key={String(disabled)}
            data-testid={`${theme} ${dir}${disabled ? " disabled" : ""}`}
          >
            <ColorPicker
              label="Colour"
              defaultValue="#C81E9A"
              disabled={disabled}
            />
          </div>
        ))}
      </div>
    </ThemeProvider>
  );
}

flushSync(() =>
  createRoot(document.getElementById("root")!).render(
    <div style={{ display: "flex", flexWrap: "wrap", width: 800 }}>
      <Board theme="light" dir="ltr" />
      <Board theme="light" dir="rtl" />
      <Board theme="dark" dir="ltr" />
      <Board theme="dark" dir="rtl" />
    </div>,
  ),
);
