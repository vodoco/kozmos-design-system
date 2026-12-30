import React from "react";
import { Combobox } from "../src/components/Combobox";
import { Listbox } from "../src/components/Listbox";
import { MultiSelect } from "../src/components/MultiSelect";
import { ThemeProvider } from "../src/components/ThemeProvider";

const options = Array.from({ length: 12 }, (_, index) => ({
  value: String(index),
  label: `Gate ${index + 1}`,
}));

/** Twelve gates, more than a list shows at once, in each part that scrolls them. */
export function LongList({
  of,
}: {
  of: "Listbox" | "Listbox embedded" | "MultiSelect" | "Combobox";
}) {
  return (
    <ThemeProvider theme="light">
      <div style={{ padding: 24, width: 320, minHeight: 480 }}>
        {of === "MultiSelect" ? (
          <MultiSelect label="Gates" options={options} />
        ) : of === "Combobox" ? (
          <Combobox label="Gates" options={options} />
        ) : (
          <Listbox
            aria-label="Gates"
            options={options}
            embedded={of === "Listbox embedded"}
          />
        )}
      </div>
    </ThemeProvider>
  );
}
