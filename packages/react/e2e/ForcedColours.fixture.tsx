import React from "react";
import { MarkerPin02 as Pin } from "@kozmos-ds/icons";
import { Button } from "../src/components/Button";
import { ChipInput } from "../src/components/ChipInput";
import { Combobox } from "../src/components/Combobox";
import { DatePicker } from "../src/components/DatePicker";
import { IconButton } from "../src/components/IconButton";
import { Input } from "../src/components/Input";
import { MultiSelect } from "../src/components/MultiSelect";
import { PasswordInput } from "../src/components/PasswordInput";
import { Search } from "../src/components/Search";
import { SearchBar } from "../src/components/SearchBar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../src/components/Select";
import { SplitButton } from "../src/components/SplitButton";
import { Textarea } from "../src/components/Textarea";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { TimePicker } from "../src/components/TimePicker";

const BUTTON_VARIANTS = [
  "default",
  "secondary",
  "destructive",
  "subtle",
  "outline",
  "glass",
  "ghost",
  "link",
] as const;

/** Every Button variant, a filled emotion and an IconButton, at rest and disabled. */
export function ForcedButtons({ theme }: { theme: "light" | "dark" }) {
  return (
    <ThemeProvider theme={theme}>
      <div
        style={{ display: "grid", gap: 16, padding: 16, justifyItems: "start" }}
      >
        {[false, true].map((disabled) => {
          const state = disabled ? ", disabled" : "";
          return (
            <React.Fragment key={state}>
              {BUTTON_VARIANTS.map((variant) => (
                <Button
                  key={variant}
                  data-part={`${variant}${state}`}
                  variant={variant}
                  disabled={disabled}
                >
                  Go there
                </Button>
              ))}
              <Button
                data-part={`success${state}`}
                emotion="success"
                disabled={disabled}
              >
                Go there
              </Button>
              <IconButton
                data-part={`icon${state}`}
                aria-label="Place"
                variant="default"
                disabled={disabled}
              >
                <Pin aria-hidden="true" />
              </IconButton>
              <SplitButton data-part={`split${state}`} disabled={disabled}>
                Save
              </SplitButton>
            </React.Fragment>
          );
        })}
      </div>
    </ThemeProvider>
  );
}

const options = [
  { value: "cafe", label: "Cafe" },
  { value: "lift", label: "Lift" },
];

/** Every field drawn with one box, empty, by the name of its part. */
const FIELDS: Record<string, React.ReactNode> = {
  Input: <Input aria-label="Field" />,
  Textarea: <Textarea aria-label="Field" />,
  PasswordInput: <PasswordInput aria-label="Field" />,
  Search: <Search aria-label="Field" />,
  SearchBar: <SearchBar aria-label="Field" />,
  Select: (
    <Select>
      <SelectTrigger aria-label="Field">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="cafe">Cafe</SelectItem>
      </SelectContent>
    </Select>
  ),
  Combobox: <Combobox aria-label="Field" options={options} />,
  MultiSelect: <MultiSelect aria-label="Field" options={options} />,
  ChipInput: <ChipInput aria-label="Field" />,
  DatePicker: <DatePicker aria-label="Field" />,
  TimePicker: <TimePicker aria-label="Field" />,
};

export function ForcedField({
  part,
  theme,
}: {
  part: string;
  theme: "light" | "dark";
}) {
  return (
    <ThemeProvider theme={theme}>
      <div data-testid="field" style={{ width: 320, padding: 16 }}>
        {FIELDS[part]}
      </div>
    </ThemeProvider>
  );
}
