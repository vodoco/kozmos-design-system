import React from "react";
import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ThemeProvider,
  Tree,
  TreeSelect,
  type TreeItem,
} from "../src";

const DATA: TreeItem[] = [
  { id: "aviation", name: "Aviation" },
  {
    id: "healthcare",
    name: "Healthcare",
    children: [
      { id: "clinic", name: "Clinic" },
      { id: "hospital", name: "Hospital" },
    ],
  },
  ...Array.from({ length: 24 }, (_, index) => ({
    id: `sector-${index}`,
    name: `Sector ${index}`,
    children: [{ id: `kind-${index}`, name: `Kind ${index}` }],
  })),
];
const LONG: TreeItem[] = [
  {
    id: "a",
    name: "Harbour Medical Centre",
    children: [
      {
        id: "b",
        name: "Outpatients building",
        children: [{ id: "c", name: "Eye clinic waiting room" }],
      },
    ],
  },
];

/** A TreeSelect under a Select of the same width, in either direction. */
export function BesideASelect({
  dir = "ltr",
  value = "",
  long = false,
  leavesOnly = false,
  width = 280,
  bottom = false,
}: {
  dir?: "ltr" | "rtl";
  value?: string;
  long?: boolean;
  leavesOnly?: boolean;
  width?: number;
  /** At the foot of the window, where the list opens above it. */
  bottom?: boolean;
}) {
  const [chosen, setChosen] = React.useState(value);
  return (
    <ThemeProvider dir={dir}>
      <div
        style={{
          width,
          maxWidth: "100%",
          boxSizing: "border-box",
          marginTop: bottom ? "calc(100vh - 160px)" : 0,
        }}
      >
        <Select defaultValue="one">
          <SelectTrigger aria-label="Plain">
            <SelectValue placeholder="Choose a type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="one">Healthcare</SelectItem>
          </SelectContent>
        </Select>
        <TreeSelect
          aria-label="Client type"
          placeholder="Choose a type"
          data={long ? LONG : DATA}
          leavesOnly={leavesOnly}
          value={chosen}
          onValueChange={setChosen}
        />
        <output data-testid="chosen">{chosen}</output>
      </div>
    </ThemeProvider>
  );
}

/** A long path in a grid 280 wide, and a Select and a short path in a row. */
export function InOtherLayouts() {
  return (
    <ThemeProvider>
      <div data-testid="grid" style={{ display: "grid", width: 280 }}>
        <TreeSelect aria-label="Long" data={LONG} value="c" />
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <Select defaultValue="one">
          <SelectTrigger aria-label="Plain">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="one">Healthcare</SelectItem>
          </SelectContent>
        </Select>
        <TreeSelect aria-label="Short" data={DATA} value="healthcare" />
      </div>
    </ThemeProvider>
  );
}

/** A read-only Input, and a TreeSelect free, read only, disabled and both. */
export function Locked({ theme = "light" }: { theme?: "light" | "dark" }) {
  return (
    <ThemeProvider theme={theme}>
      <div style={{ width: 280 }}>
        <Input aria-label="Input" readOnly defaultValue="Healthcare" />
        {(["Free", "Read only", "Disabled", "Both"] as const).map((name) => (
          <TreeSelect
            key={name}
            aria-label={name}
            data={DATA}
            defaultValue="clinic"
            readOnly={name === "Read only" || name === "Both"}
            disabled={name === "Disabled" || name === "Both"}
          />
        ))}
      </div>
    </ThemeProvider>
  );
}

const SITES: TreeItem[] = [
  { id: "aviation", name: "Aviation", meta: "12 sites" },
  {
    id: "healthcare",
    name: "Healthcare",
    children: [
      { id: "clinic", name: "Clinic", meta: "3 sites" },
      { id: "hospital", name: "Hospital" },
    ],
  },
];

/** A Select, a TreeSelect whose rows have a meta, and a Tree of its own. */
export function BesideATree({ dir = "ltr" }: { dir?: "ltr" | "rtl" }) {
  return (
    <ThemeProvider dir={dir}>
      <div style={{ width: 280 }}>
        <Select defaultValue="one">
          <SelectTrigger aria-label="Plain">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="one">Healthcare</SelectItem>
          </SelectContent>
        </Select>
        <TreeSelect
          aria-label="Client type"
          data={SITES}
          defaultValue="clinic"
        />
        <Tree
          id="own"
          ariaLabel="Own"
          density="compact"
          data={SITES}
          defaultSelectedId="aviation"
        />
      </div>
    </ThemeProvider>
  );
}
