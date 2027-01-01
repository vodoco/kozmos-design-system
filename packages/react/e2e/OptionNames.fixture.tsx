import React from "react";
import { Combobox } from "../src/components/Combobox/Combobox";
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

/**
 * A field whose list, as wide as it is, holds a word as wide as that. It
 * stands deep in its page, as an app's does, deeper than the names in its
 * popup, which is drawn in the page's body: a ResizeObserver delivers what is
 * deeper in the same round, and calls the rest a loop.
 */
export function OptionNamesPopup({ width }: { width: number }) {
  const field = (
    <Combobox
      label="Place"
      options={["Otorhinolaryngology department", "Gate 4"].map((label) => ({
        value: label,
        label,
      }))}
    />
  );
  return (
    <ThemeProvider defaultTheme="light">
      <style>{`[role=option] { font-family: monospace; }`}</style>
      <div data-testid="room" style={{ width }}>
        {Array.from({ length: 12 }).reduce<React.ReactNode>(
          (inside) => (
            <div>{inside}</div>
          ),
          field,
        )}
      </div>
    </ThemeProvider>
  );
}
