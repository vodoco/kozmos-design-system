import React from "react";
import { ChipInput } from "../src/components/ChipInput";
import { ColorPicker } from "../src/components/ColorPicker";
import { Input } from "../src/components/Input";
import { MultiSelect } from "../src/components/MultiSelect";
import { Slider } from "../src/components/Slider";
import { ThemeProvider } from "../src/components/ThemeProvider";

const noop = () => undefined;
const gates = [1, 2, 3, 4, 5].map((at) => ({
  value: `${at}`,
  label: `Gate ${at}`,
}));

/** Fields with chips: one row, more than one, and a chip that leaves no room to type. */
export function ChipFields({ density }: { density?: "touch" | "compact" }) {
  return (
    <ThemeProvider theme="light" density={density}>
      <div data-testid="fields" style={{ display: "grid", gap: 16 }}>
        {[320, 190, 132].map((width) => (
          <div key={width} style={{ width, display: "grid", gap: 16 }}>
            <MultiSelect
              aria-label={`Gates ${width}`}
              options={gates}
              defaultValue={["1", "2"]}
            />
            <ChipInput
              aria-label={`Names ${width}`}
              value={["Gate 1", "Gate 2"]}
              onChange={noop}
            />
            <ChipInput
              aria-label={`Fixed ${width}`}
              value={["Gate 1", "Gate 2"]}
              onChange={noop}
              disabled
            />
          </div>
        ))}
      </div>
    </ThemeProvider>
  );
}

export function OpenColorPicker({ width = 320 }: { width?: number }) {
  return (
    <ThemeProvider theme="light">
      <div style={{ width }}>
        <ColorPicker label="Colour" defaultValue="#135BEC" open />
      </div>
    </ThemeProvider>
  );
}

export function LabelledSliders() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 320, display: "grid", gap: 24 }}>
        <Input label="Name" defaultValue="Gate 1" />
        <Slider label="Volume" defaultValue={[40]} />
        <Slider label="Volume, read" defaultValue={[40]} showValue />
        <Slider label="Volume, wrong" defaultValue={[40]} error />
      </div>
    </ThemeProvider>
  );
}
