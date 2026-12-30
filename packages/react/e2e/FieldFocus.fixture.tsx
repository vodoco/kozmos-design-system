import React from "react";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { RoutingInputGroup } from "../src/components/RoutingInputGroup/RoutingInputGroup";
import { NumberInput } from "../src/components/NumberInput/NumberInput";
import { FeedbackCard } from "../src/components/FeedbackCard/FeedbackCard";

export function RoutingInputGroupFixture() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 360 }}>
        <RoutingInputGroup
          points={[
            { id: "a", value: "Current location" },
            { id: "b", value: "" },
          ]}
          onPointChange={() => {}}
          onSwap={() => {}}
        />
      </div>
    </ThemeProvider>
  );
}

export function FeedbackCardFixture() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 360 }}>
        <FeedbackCard />
      </div>
    </ThemeProvider>
  );
}

/** A number with its two steppers, plain or with a unit inside. */
export function NumberInputFixture({
  unit,
  dir = "ltr",
}: {
  unit?: string;
  dir?: "ltr" | "rtl";
}) {
  return (
    <ThemeProvider theme="light" dir={dir}>
      <div data-testid="number" style={{ width: 320, padding: 16 }}>
        <NumberInput aria-label="Floors" defaultValue={3} unit={unit} />
      </div>
    </ThemeProvider>
  );
}
