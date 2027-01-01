import React from "react";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetTitle,
} from "../src/components/BottomSheet";
import { Checkbox } from "../src/components/Checkbox";
import { OTPInput } from "../src/components/OTPInput";
import { RadioGroup, RadioGroupItem } from "../src/components/Radio";
import { Rating } from "../src/components/Rating";
import { SegmentedControl } from "../src/components/SegmentedControl";
import { Switch } from "../src/components/Switch";
import { ThemeProvider } from "../src/components/ThemeProvider";

const LEVELS = [
  { value: "map", label: "Map" },
  { value: "list", label: "List" },
];

/** The controls that stayed at touch size in compact density (GAP-146). */
export function CompactControls({ density }: { density: "touch" | "compact" }) {
  return (
    <ThemeProvider density={density} theme="light">
      {(["sm", "default", "lg"] as const).map((size) => (
        <div key={size}>
          <SegmentedControl
            aria-label={size}
            data-testid={`segmented-${size}`}
            defaultValue="map"
            items={LEVELS}
            size={size}
          />
        </div>
      ))}
      <OTPInput label="Code" length={4} />
      <Rating data-testid="rating" onChange={() => undefined} value={3} />
      <div data-testid="checks">
        <Checkbox label="Lifts" />
        <Checkbox label="Stairs" />
      </div>
      <RadioGroup aria-label="Way" defaultValue="walk" data-testid="radios">
        <RadioGroupItem label="Walk" value="walk" />
        <RadioGroupItem label="Drive" value="drive" />
      </RadioGroup>
      <div data-testid="switches">
        <Switch label="Labels" />
        <Switch label="Pins" />
      </div>
      <BottomSheet open modal={false}>
        <BottomSheetContent>
          <BottomSheetTitle>Filters</BottomSheetTitle>
        </BottomSheetContent>
      </BottomSheet>
    </ThemeProvider>
  );
}
