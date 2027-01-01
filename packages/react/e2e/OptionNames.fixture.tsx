import React from "react";
import { Listbox } from "../src/components/Listbox/Listbox";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";

/** One row per name, each with the time there at its end (decision 352). */
export function OptionNames({
  width,
  names,
  dir = "ltr",
}: {
  width: number;
  names: string[];
  dir?: "ltr" | "rtl";
}) {
  return (
    <ThemeProvider defaultTheme="light">
      <div data-testid="room" dir={dir} style={{ width }}>
        {/* A font every machine has, its letters as wide as each other, so
            where a name breaks is the same everywhere. */}
        <style>{`[role=option] { font-family: monospace; }`}</style>
        <Listbox
          aria-label="Places"
          options={names.map((label, index) => ({
            value: String(index),
            label,
            trailing: `+${index + 2} min`,
          }))}
        />
      </div>
    </ThemeProvider>
  );
}
