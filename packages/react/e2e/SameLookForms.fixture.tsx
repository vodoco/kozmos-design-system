import React from "react";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { Checkbox } from "../src/components/Checkbox/Checkbox";
import { ColorPicker } from "../src/components/ColorPicker/ColorPicker";
import { Combobox } from "../src/components/Combobox/Combobox";
import { DatePicker, DateRangePicker } from "../src/components/DatePicker";
import { ImageCropper } from "../src/components/ImageCropper/ImageCropper";
import { Input } from "../src/components/Input/Input";
import { Label } from "../src/components/Label/Label";
import { MultiSelect } from "../src/components/MultiSelect/MultiSelect";
import { RadioGroup, RadioGroupItem } from "../src/components/Radio";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../src/components/Select/Select";
import { Slider } from "../src/components/Slider/Slider";
import { Switch } from "../src/components/Switch/Switch";

const LONG = "Send me a message when a room I like is free";

/** Each control with a label too long for one line, and a Label alone. */
export function WrappedLabels() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 200, padding: 16 }}>
        <Checkbox label={LONG} data-testid="checkbox" />
        <Switch label={LONG} data-testid="switch" />
        <RadioGroup aria-label="Messages">
          <RadioGroupItem value="a" label={LONG} data-testid="radio" />
        </RadioGroup>
        <Label data-testid="label" style={{ display: "block" }}>
          {LONG}
        </Label>
      </div>
    </ThemeProvider>
  );
}

const floors = [
  { value: "1", label: "Level 1" },
  { value: "2", label: "Level 2" },
];

export function SelectChevron({ disabled }: { disabled?: boolean }) {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 240, padding: 16 }}>
        <Select disabled={disabled} defaultValue="1">
          <SelectTrigger aria-label="Floor">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">Level 1</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </ThemeProvider>
  );
}

/** The fields with a list or a calendar under them. */
export function FieldPopups({
  part,
}: {
  part: "Combobox" | "Combobox inline" | "MultiSelect" | "DatePicker";
}) {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 320, padding: 16 }}>
        {part === "MultiSelect" ? (
          <MultiSelect label="Floor" options={floors} />
        ) : part === "DatePicker" ? (
          <DatePicker label="Floor" />
        ) : (
          <Combobox
            label="Floor"
            options={floors}
            popupLayout={part === "Combobox inline" ? "inline" : undefined}
          />
        )}
      </div>
    </ThemeProvider>
  );
}

export function SliderLooks({ disabled }: { disabled: boolean }) {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 320, padding: 16 }}>
        <Slider
          aria-label="Volume"
          defaultValue={[60]}
          disabled={disabled}
          showValue
          data-testid="slider"
        />
      </div>
    </ThemeProvider>
  );
}

export function ColorPickerLooks() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 320, padding: 16 }}>
        <Input label="Name" defaultValue="Lobby" />
        <ColorPicker label="Colour" defaultValue="#135BEC" />
      </div>
    </ThemeProvider>
  );
}

export function DateRangeWords() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 400, padding: 16 }}>
        <DatePicker label="One day" defaultValue="2026-10-19" />
        <DateRangePicker
          label="Some days"
          defaultValue={{ start: "2026-10-19", end: "2026-10-23" }}
        />
      </div>
    </ThemeProvider>
  );
}

/** A range whose calendar is open before anyone presses its button. */
export function DateRangeOpen({ how }: { how: "defaultOpen" | "open" }) {
  return (
    <ThemeProvider theme="light">
      <div style={{ padding: 16 }}>
        <DateRangePicker
          label="Some days"
          defaultValue={{ start: "2026-10-19", end: "2026-10-23" }}
          {...(how === "open" ? { open: true } : { defaultOpen: true })}
        />
      </div>
    </ThemeProvider>
  );
}

/** A range its product opens later, from a control of its own. */
export function DateRangeOpenedLater() {
  const [open, setOpen] = React.useState(false);
  return (
    <ThemeProvider theme="light">
      <div style={{ padding: 16 }}>
        <DateRangePicker label="Some days" open={open} />
        <button type="button" onClick={() => setOpen(true)}>
          Open it
        </button>
      </div>
    </ThemeProvider>
  );
}

const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="white"/></svg>',
)}`;

export function CropperFrame() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 232, padding: 16 }}>
        <ImageCropper src={PICTURE} alt="Acme Airports logo" />
      </div>
    </ThemeProvider>
  );
}
