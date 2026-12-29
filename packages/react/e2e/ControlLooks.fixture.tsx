import React from "react";
import { MarkerPin02 as Pin } from "@kozmos-ds/icons";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../src/components/Accordion";
import { Calendar } from "../src/components/Calendar";
import { CategoryTile } from "../src/components/CategoryTile";
import { Checkbox } from "../src/components/Checkbox";
import { Chip } from "../src/components/Chip";
import { ChipInput } from "../src/components/ChipInput";
import { ColorPicker } from "../src/components/ColorPicker";
import { Combobox } from "../src/components/Combobox";
import { DatePicker, DateRangePicker } from "../src/components/DatePicker";
import { FileUpload } from "../src/components/FileUpload";
import { Input } from "../src/components/Input";
import { Listbox } from "../src/components/Listbox";
import { LocationPin } from "../src/components/LocationPin";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuShortcut,
  MenuTrigger,
} from "../src/components/Menu";
import { MultiSelect } from "../src/components/MultiSelect";
import { NavigationItem } from "../src/components/NavigationItem";
import { NumberInput } from "../src/components/NumberInput";
import { OTPInput } from "../src/components/OTPInput";
import { PasswordInput } from "../src/components/PasswordInput";
import { RadioGroup, RadioGroupItem } from "../src/components/Radio";
import { Rating } from "../src/components/Rating";
import { RouteOptionCard } from "../src/components/RouteOptionCard";
import { Search } from "../src/components/Search";
import { SearchBar } from "../src/components/SearchBar";
import { SegmentedControl } from "../src/components/SegmentedControl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../src/components/Select";
import { Slider } from "../src/components/Slider";
import { Switch } from "../src/components/Switch";
import { Tabs, TabsList, TabsTrigger } from "../src/components/Tabs";
import { Textarea } from "../src/components/Textarea";
import { ThemeProvider } from "../src/components/ThemeProvider";
import { TimePicker } from "../src/components/TimePicker";
import {
  Toast,
  ToastAction,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "../src/components/Toast";
import { ToggleButton } from "../src/components/ToggleButton";
import { Tree } from "../src/components/Tree";

/** One look: a part's name in the table, and one of its states there. */
interface Look {
  disabled: boolean;
  readOnly: boolean;
  error: boolean;
  /** Disabled and chosen. */
  on: boolean;
  mixed: boolean;
}

const floors = [
  { value: "1", label: "Level 1" },
  { value: "2", label: "Level 2" },
];
const noop = () => {};

/** What every field takes for its state. */
const field = ({ disabled, readOnly, error }: Look) => ({
  "aria-label": "Field",
  disabled,
  readOnly,
  error,
});

const radio = (look: Look, variant?: "card" | "tile") => (
  <RadioGroup
    aria-label="Choice"
    defaultValue={look.on ? "a" : undefined}
    disabled={look.disabled}
  >
    <RadioGroupItem
      value="a"
      label="One"
      variant={variant}
      error={look.error}
    />
  </RadioGroup>
);

const segments = (look: Look, one = false) => (
  <SegmentedControl
    aria-label="View"
    disabled={look.disabled && !one}
    error={look.error}
    items={[
      { value: "a", label: "List" },
      { value: "b", label: "Map", disabled: one },
    ]}
    defaultValue="a"
  />
);

const slider = (look: Look) => (
  <Slider
    aria-label="Size"
    disabled={look.disabled}
    error={look.error}
    defaultValue={[40]}
  />
);

const calendar = (look: Look) => (
  <Calendar
    disabled={look.disabled}
    defaultValue="2026-12-10"
    min="2026-12-01"
  />
);

const tree = (look: Look) => (
  <Tree
    aria-label="Places"
    checkable
    defaultSelectedIds={look.on ? ["a"] : []}
    data={[{ id: "a", name: "Gate 1", disabled: look.disabled, icon: <Pin /> }]}
  />
);

const DRAW: Record<string, (look: Look) => React.ReactNode> = {
  Input: (look) => <Input defaultValue="Gate 1" {...field(look)} />,
  PasswordInput: (look) => (
    <PasswordInput
      defaultValue="Gate 1"
      aria-label="Field"
      disabled={look.disabled}
      error={look.error}
    />
  ),
  Textarea: (look) => <Textarea defaultValue="Gate 1" {...field(look)} />,
  NumberInput: (look) => <NumberInput defaultValue={4} {...field(look)} />,
  "NumberInput step": (look) =>
    look.mixed ? (
      <NumberInput mixed {...field(look)} />
    ) : (
      <NumberInput defaultValue={4} {...field(look)} />
    ),
  OTPInput: (look) => <OTPInput defaultValue="1234" {...field(look)} />,
  Search: (look) => <Search defaultValue="Gate 1" {...field(look)} />,
  SearchBar: (look) => (
    <SearchBar
      aria-label="Search"
      value="Gate 1"
      onChange={noop}
      disabled={look.disabled}
    />
  ),
  Select: (look) => (
    <Select disabled={look.disabled} defaultValue="1">
      <SelectTrigger aria-label="Floor" error={look.error}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="1">Level 1</SelectItem>
      </SelectContent>
    </Select>
  ),
  Combobox: (look) => (
    <Combobox options={floors} defaultValue="1" {...field(look)} />
  ),
  MultiSelect: (look) => (
    <MultiSelect options={floors} defaultValue={["1"]} {...field(look)} />
  ),
  "MultiSelect chip": (look) => (
    <MultiSelect options={floors} defaultValue={["1"]} {...field(look)} />
  ),
  ChipInput: (look) => <ChipInput defaultValue={["Gate 1"]} {...field(look)} />,
  "ChipInput chip": (look) => (
    <ChipInput defaultValue={["Gate 1"]} {...field(look)} />
  ),
  DatePicker: (look) => (
    <DatePicker defaultValue="2026-12-10" {...field(look)} />
  ),
  DateRangePicker: (look) => (
    <DateRangePicker
      defaultValue={{ start: "2026-12-10", end: "2026-12-12" }}
      {...field(look)}
    />
  ),
  TimePicker: (look) => <TimePicker defaultValue="09:30" {...field(look)} />,
  ColorPicker: (look) => (
    <ColorPicker defaultValue="#1051E8" {...field(look)} />
  ),
  FileUpload: (look) => (
    <FileUpload
      aria-label="Plan"
      disabled={look.disabled}
      error={look.error ? "Choose a plan." : undefined}
    />
  ),
  Checkbox: (look) => (
    <Checkbox
      label="One"
      disabled={look.disabled}
      error={look.error}
      defaultChecked={look.on}
    />
  ),
  Radio: (look) => radio(look),
  "Radio card": (look) => radio(look, "card"),
  "Radio tile": (look) => radio(look, "tile"),
  Switch: (look) => (
    <Switch
      label="One"
      disabled={look.disabled}
      error={look.error}
      defaultChecked={look.on}
    />
  ),
  Chip: (look) => (
    <Chip
      icon={<Pin />}
      disabled={look.disabled}
      selected={look.on}
      onClick={noop}
    >
      Cafes
    </Chip>
  ),
  SegmentedControl: (look) => segments(look),
  "SegmentedControl chosen": (look) => segments(look),
  "SegmentedControl one segment": (look) => segments(look, true),
  ToggleButton: (look) => (
    <ToggleButton disabled={look.disabled} pressed={look.on}>
      <Pin width={16} height={16} />
      Labels
    </ToggleButton>
  ),
  "Slider track": slider,
  "Slider range": slider,
  "Slider thumb": slider,
  "Listbox option": (look) => (
    <Listbox
      aria-label="Floor"
      options={floors}
      defaultValue={look.on ? "2" : undefined}
      disabled={look.disabled}
    />
  ),
  "Rating star": (look) => <Rating value={2} readOnly={look.readOnly} />,
  "Tabs tab": (look) => (
    <Tabs defaultValue="a">
      <TabsList aria-label="View">
        <TabsTrigger value="a">List</TabsTrigger>
        <TabsTrigger value="b" disabled={look.disabled}>
          Map
        </TabsTrigger>
      </TabsList>
    </Tabs>
  ),
  NavigationItem: (look) => (
    <NavigationItem icon={<Pin />} label="Places" disabled={look.disabled} />
  ),
  "NavigationItem rail": (look) => (
    <NavigationItem
      icon={<Pin />}
      label="Places"
      placement="rail"
      disabled={look.disabled}
    />
  ),
  "Menu shortcut": (look) => (
    <Menu open modal={false}>
      <MenuTrigger>Open</MenuTrigger>
      <MenuContent>
        <MenuItem disabled={look.disabled}>
          Rename <MenuShortcut>F2</MenuShortcut>
        </MenuItem>
      </MenuContent>
    </Menu>
  ),
  "Menu item": (look) => (
    <Menu open modal={false}>
      <MenuTrigger>Open</MenuTrigger>
      <MenuContent>
        <MenuItem disabled={look.disabled}>Rename</MenuItem>
      </MenuContent>
    </Menu>
  ),
  "Tree row": tree,
  "Tree check": tree,
  "Calendar day": calendar,
  "Calendar month button": calendar,
  "Calendar month button at its limit": () => (
    <Calendar defaultValue="2026-12-10" min="2026-12-01" />
  ),
  "DateRangePicker month button at its limit": () => (
    <DateRangePicker
      aria-label="Dates"
      defaultOpen
      defaultValue={{ start: "2026-12-10", end: "2026-12-12" }}
      min="2026-12-01"
    />
  ),
  CategoryTile: (look) => (
    <CategoryTile
      category={{ id: "a", label: "Cafes", selected: look.on }}
      icon={<Pin />}
      disabled={look.disabled}
      onSelect={noop}
    />
  ),
  RouteOptionCard: (look) => (
    <RouteOptionCard
      option={{
        id: "a",
        label: "Quickest",
        preference: "quickest",
        durationLabel: "4 min",
        distanceLabel: "300 m",
        available: true,
        // Left out when it is not chosen, as an app may in plain JavaScript:
        // the card then has no aria-pressed to be found by.
        selected: (look.on || undefined) as boolean,
      }}
      disabled={look.disabled}
      onSelect={noop}
    />
  ),
  "Toast action": (look) => (
    <ToastProvider>
      <Toast open>
        <ToastTitle>Saved</ToastTitle>
        <ToastAction altText="Undo" disabled={look.disabled}>
          Undo
        </ToastAction>
      </Toast>
      <ToastViewport />
    </ToastProvider>
  ),
  LocationPin: (look) => (
    <div style={{ height: 60, position: "relative" }}>
      <LocationPin
        label="Gate 1"
        style={{ left: 60, top: 50 }}
        number={4}
        onClick={noop}
        selected={look.on}
        disabled={look.disabled}
      />
    </div>
  ),
  "LocationPin featured": (look) => (
    <div style={{ height: 70, position: "relative" }}>
      <LocationPin
        label="Gate 1"
        style={{ left: 60, top: 60 }}
        featured
        markerContent={<Pin />}
        onClick={noop}
        disabled={look.disabled}
      />
    </div>
  ),
  "Accordion trigger": (look) => (
    <Accordion type="single" collapsible variant="boxed">
      <AccordionItem value="a" disabled={look.disabled}>
        <AccordionTrigger>Hours</AccordionTrigger>
        <AccordionContent>Nine to five</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

/** One part of `scripts/component-looks/controls.json` in one state. */
export function ControlLook({
  part,
  state,
  theme,
  tokens,
}: {
  part: string;
  state: string;
  theme: "light" | "dark";
  tokens?: Record<string, string>;
}) {
  return (
    <ThemeProvider theme={theme} tokens={tokens as never}>
      <div
        data-testid="look"
        style={{
          width: 360,
          padding: 16,
          background: "var(--primitives-colors-background-0)",
        }}
      >
        {DRAW[part]?.({
          disabled: state.startsWith("disabled"),
          readOnly: state === "read-only",
          error: state === "error",
          on: state === "disabled-on",
          mixed: state === "mixed",
        })}
      </div>
    </ThemeProvider>
  );
}

/** What the table has no row for: words of a disabled part's own second kind. */
export function DisabledWords({ tokens }: { tokens: Record<string, string> }) {
  return (
    <ThemeProvider theme="light" tokens={tokens as never}>
      <div data-testid="look" style={{ width: 360 }}>
        <Select disabled>
          <SelectTrigger aria-label="Fruit">
            <SelectValue placeholder="Select a fruit" />
          </SelectTrigger>
        </Select>
        <FileUpload
          aria-label="Plan"
          disabled
          onChange={noop}
          emptyDescription="PNG, 2 MB"
        />
        <Calendar defaultValue="2026-12-10" min="2026-12-05" />
      </div>
    </ThemeProvider>
  );
}

/** A disabled action on a toast the app has made `destructive`, on its own red. */
export function RedToast() {
  return (
    <ThemeProvider theme="light">
      <ToastProvider>
        <Toast
          open
          className="destructive"
          style={{
            background: "var(--primitives-colors-emotional-danger-600)",
          }}
        >
          <ToastTitle>Not saved</ToastTitle>
          <ToastAction altText="Undo" disabled>
            Undo
          </ToastAction>
        </Toast>
        <ToastViewport />
      </ToastProvider>
    </ThemeProvider>
  );
}

/** Ten stars in the room a 320 page leaves them. */
export function TenStars() {
  return (
    <ThemeProvider theme="light">
      <div data-testid="look" style={{ width: 288 }}>
        <Rating max={10} value={3} />
      </div>
    </ThemeProvider>
  );
}
