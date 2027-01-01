#!/usr/bin/env node
/**
 * Holds what the Figma plugin draws to scripts/component-looks, as React's,
 * SwiftUI's and Compose's tests hold their parts to it.
 *
 * The file was drawn by build c9cef6038eba (main's at 219c91bb8). That build
 * draws every set here and updates it once, so that each set holds the parts
 * it is made of, as in the file; then today's Update paints over the same
 * nodes, on the file's variables and with auto layout. What is held to a row
 * is what the Update leaves.
 *
 * - A colour is the variable it is bound to, never its value: a row that names
 *   the disabled fill is not met by the grey it stands for today.
 * - A number is the one Figma shows. A bound field shows its variable's value
 *   whatever the painter wrote, so that is what is read, and a painter that
 *   writes another beside it fails.
 * - A row Figma does not draw is listed with the reason, and so is a part of a
 *   row (`skip`). A row that is neither held nor listed fails.
 *
 * `node scripts/check-figma-looks.mjs [--plugin <code.js>] [--tables <dir>]... [--rows]`
 * --tables reads a table this branch does not have yet from another's folder;
 * it can be given once for each folder.
 * --rows prints every row held and every row not drawn, not the counts alone.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  MockNode,
  boundVariableName,
  createFigmaMock,
  createMockTextStyle,
  loadPlugin,
  mockIconComponent,
  mockWayfindingIconComponent,
  payloadVariables,
  withAutoLayout,
} from "./lib/figma-plugin-harness.mjs";
import {
  layersShortOfTheirFrame,
  propertiesBoundToNoLayer,
  strokeLayoutsThatDisagree,
  variantsThatOverlap,
} from "./lib/figma-verify-rules.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(ROOT);
const argument = (name) => {
  const at = process.argv.indexOf(name);
  return at < 0 ? null : process.argv[at + 1];
};
const PLUGIN = path.resolve(
  argument("--plugin") || "figma/foundations-importer/code.js",
);
const TABLE_FOLDERS = process.argv.flatMap((word, index) =>
  word === "--tables" ? [process.argv[index + 1]] : [],
);
const SHOW_ROWS = process.argv.includes("--rows");

let passes = 0;
let failures = 0;
const ok = (condition, message) => {
  if (condition) {
    passes += 1;
    if (SHOW_ROWS) console.log(`  ok   ${message}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${message}`);
  }
};
const section = (title) => console.log(`\n${title}`);

// --- The tables ------------------------------------------------------------------

const table = (name) => {
  const file = ["scripts/component-looks", ...TABLE_FOLDERS]
    .map((folder) => path.join(folder, `${name}.json`))
    .find((candidate) => fs.existsSync(candidate));
  return file ? JSON.parse(fs.readFileSync(file, "utf8")).parts : null;
};
const TABLES = {
  controls: table("controls"),
  "small-parts": table("small-parts"),
  lists: table("lists"),
  places: table("places"),
  routes: table("routes"),
  text: table("text"),
};

// --- Where Figma draws each row --------------------------------------------------

// A place is `{ set, v, box, words, mark }`: the set, the variants it is read
// on ("State=Disabled, Status=Error|Warning"), and the layers in them. A layer
// is a path of names from the variant; "" is the variant itself. A step that is
// a regular expression can match several, and every one is held. `skip` gives
// the keys Figma does not draw with the reason, "measures.over" for one of the
// measures. A string in place of a place
// says why Figma does not draw the row at all. `on` names a property that is
// off by default and is read on an instance that has it on; `{ Message: true,
// "Message Text": "…" }` names several, each with the value it is given.

const PLACEHOLDER =
  "the field draws its placeholder, in a placeholder's own ink, and no value";
const HOVER = "Figma draws no one part of the set disabled by itself";
const MOTION = "a component in Figma does not move";
const ROOM = "a component in Figma has a width of its own";
const NARROW = "Figma draws the set at one width";
const OTHER_STATUS = "Error|Warning|Success";

/** A field's rows: at rest, disabled, read only and in error. */
const field = (
  set,
  box,
  { words, mark, value, more = "", other, some } = {},
) => {
  const at = (v, skip) => ({
    set,
    v: v + more,
    box,
    words,
    mark: typeof mark === "function" ? undefined : mark,
    ...(skip ? { skip } : {}),
    ...(some ? { some } : {}),
  });
  const seen = value ? undefined : { words: PLACEHOLDER };
  // A disabled or read-only field keeps the edge of its status, so the row's
  // edge is held where there is none.
  const states = (state) => [
    at(`State=${state}, Status=Default`),
    ...(other === null
      ? []
      : [
          at(`State=${state}, Status=${other || OTHER_STATUS}`, {
            edge: "a field keeps the edge of its status",
          }),
        ]),
  ];
  return {
    rest: at("State=Default, Status=Default", seen),
    disabled: states("Disabled"),
    "read-only": states("Readonly"),
    error: at("State=Default, Status=Error", seen),
  };
};

const chipIn = (set, chip) => ({
  disabled: {
    set,
    v: `State=Disabled, Content=${set === "ChipInput" ? "Filled" : "Selected"}`,
    box: [chip],
    words: [chip, "Label Text"],
    mark: [chip, "Remove Button", "Close Icon"],
  },
  "read-only": {
    set,
    v: `State=Readonly, Content=${set === "ChipInput" ? "Filled" : "Selected"}`,
    box: [chip],
    words: [chip, "Label Text"],
    mark: [chip, "Remove Button", "Close Icon"],
  },
});

const ACTIVE = { One: 1, Two: 2, Three: 3, Four: 4, Five: 5 };
const active = (axes) => ACTIVE[axes.Active];
const isActive =
  (pattern) =>
  (node, axes, yes = true) =>
    (Number((node.name.match(pattern) || [])[1]) === active(axes)) === yes;
const segmentIsActive = isActive(/^Segment (\d)$/);
const tabIsActive = isActive(/^Tab (\d) Trigger$/);
const holds = (node, name) =>
  node.children.some((child) => child.name === name && child.visible !== false);

const optionRow = (state, chosen) => ({
  // A list with several chosen has none left that is neither chosen nor active.
  some: true,
  set: "Listbox",
  v: `State=${state}`,
  box: [/^Listbox Option \d$/],
  // At rest the second option is the active one, in the hover's fill.
  where: (node) =>
    holds(node, "Icon") === chosen &&
    (state !== "Default" || !/ 2$/.test(node.name)),
  words: [/^Listbox Option \d$/, /^Option \d Text$/],
  mark: [/^Listbox Option \d$/, "Icon"],
  skip: {
    height: "each option Figma draws has a second line, so it is taller",
  },
});

const isCurrentPage = (node) => node.strokes.length > 0;
const radioBox = (variant) => ({
  rest: {
    set: "Radio",
    v: `Variant=${variant}, Checked=Unchecked, State=Default`,
    box: [],
    words: ["Label Text"],
  },
  disabled: {
    set: "Radio",
    v: `Variant=${variant}, Checked=Unchecked, State=Disabled`,
    box: [],
    words: ["Label Text"],
  },
  "disabled-on": {
    set: "Radio",
    v: `Variant=${variant}, Checked=Checked, State=Disabled`,
    box: [],
    words: ["Label Text"],
    mark: variant === "Card" ? ["Radio Dot"] : ["Check Badge", "Checkbox Mark"],
  },
  error: {
    set: "Radio",
    v: `Variant=${variant}, Checked=Unchecked, State=Error`,
    box: [],
    words: ["Label Text"],
  },
});

const RANGE = "Figma's DateRangePicker shows two months and no way to others";
const LIMIT = "Figma's calendars show a month with others on both sides";
const TREE = "TreeItem|TreeChildItem|TreeParentItem";
const routeOption = (state) => ({
  set: "RouteOptionCard",
  v: `State=${state}`,
  box: [],
  words: ["Option Label Text"],
  mark: ["Mode Icon Slot", "Icon"],
});

const categoryTile = (state) => ({
  set: "CategoryTile",
  v: `State=${state}, Tint=Theme`,
  box: ["Icon Square"],
  words: ["Label Text"],
  mark: ["Icon Square", "Icon"],
});

const CONTROLS = {
  Input: field("Input", ["Input Field"], { words: ["Placeholder Text"] }),
  PasswordInput: field("PasswordInput", ["PasswordInput Field"], {
    words: ["Placeholder Text"],
    mark: [/^Visibility Icon/],
  }),
  Textarea: field("Textarea", ["Textarea Field"], {
    words: ["Placeholder Text"],
    other: "Error",
  }),
  NumberInput: field("NumberInput", ["NumberInput Field"], {
    words: ["Value Text"],
    value: true,
  }),
  "NumberInput step": {
    ...field("NumberInput", ["NumberInput Field"], {
      mark: [/^(In|De)crement Stepper$/, "Icon"],
      more: ", Steppers=True",
    }),
    mixed: {
      set: "NumberInput",
      v: "State=Mixed, Status=Default, Steppers=True",
      box: ["NumberInput Field"],
      mark: [/^(In|De)crement Stepper$/, "Icon"],
    },
  },
  OTPInput: field("OTPInput", [/^Digit \d Cell$/], {
    words: [/^Digit \d Text$/],
    value: true,
  }),
  Search: field("Search", ["Search Field"], {
    words: ["Placeholder Text"],
    mark: ["Icon"],
    other: "Error",
  }),
  SearchBar: {
    rest: [
      {
        set: "SearchBar",
        v: "State=Filled",
        box: [],
        words: ["Value Text"],
        mark: ["Search Icon"],
      },
      {
        set: "SearchBar",
        v: "State=Default",
        box: [],
        mark: ["Search Icon"],
        skip: { words: PLACEHOLDER },
      },
    ],
    disabled: {
      set: "SearchBar",
      v: "State=Disabled",
      box: [],
      words: ["Placeholder Text"],
    },
  },
  Select: field("Select", ["Select Trigger"], {
    words: ["Placeholder Text"],
    mark: ["Icon"],
    more: ", Content=Closed, Variant=Default",
    other: null,
  }),
  Combobox: field("Combobox", ["Combobox Field"], {
    words: ["Combobox Field", "Placeholder Text"],
    mark: ["Open Button", "Icon"],
  }),
  MultiSelect: field("MultiSelect", ["MultiSelect Field"], {
    words: ["MultiSelect Field", "Placeholder Text"],
    // With something chosen, the words after the chips are the filter's own
    // placeholder, muted on the web too, so the row's words are not there.
    some: true,
    mark: ["Open Button", "Icon"],
  }),
  ChipInput: {
    rest: {
      set: "ChipInput",
      v: "State=Default",
      box: ["ChipInput Field"],
      skip: { words: PLACEHOLDER },
    },
    disabled: {
      set: "ChipInput",
      v: "State=Disabled, Content=Empty",
      box: ["ChipInput Field"],
      words: ["Placeholder Text"],
    },
    "read-only": {
      set: "ChipInput",
      v: "State=Readonly, Content=Empty",
      box: ["ChipInput Field"],
      words: ["Placeholder Text"],
    },
    error: {
      set: "ChipInput",
      v: "State=Error",
      box: ["ChipInput Field"],
      skip: { words: PLACEHOLDER },
    },
  },
  DatePicker: field("DatePicker", ["DatePicker Field"], {
    words: ["Value Text"],
    mark: ["DatePicker Field", "Icon"],
    value: true,
  }),
  DateRangePicker: field("DateRangePicker", [/^(Start|End) Date Field$/], {
    words: [/^(Start|End) Value Text$/],
    mark: [/^(Start|End) Date Field$/, "Icon"],
    value: true,
  }),
  TimePicker: field("TimePicker", ["TimePicker Field"], {
    words: ["Value Text"],
    mark: ["TimePicker Field", "Icon"],
    value: true,
  }),
  ColorPicker: field("ColorPicker", ["ColorPicker Field"], {
    words: ["ColorPicker Field", "Value Text"],
    mark: ["ColorPicker Field", "Icon"],
    value: true,
  }),
  FileUpload: (() => {
    const rows = field("FileUpload", ["FileUpload Dropzone"], {
      words: ["Browse Text"],
      mark: ["FileUpload Dropzone", "Icon"],
      value: true,
      more: ", Content=Dropzone",
    });
    return rows;
  })(),
  "MultiSelect chip": chipIn("MultiSelect", /^MultiSelect Chip \d$/),
  "ChipInput chip": chipIn("ChipInput", /^ChipInput Chip \d$/),
  Checkbox: {
    rest: {
      set: "Checkbox",
      v: "Checked=Unchecked, State=Default",
      box: ["Checkbox Control"],
      words: ["Label Text"],
    },
    disabled: {
      set: "Checkbox",
      v: "Checked=Unchecked, State=Disabled",
      box: ["Checkbox Control"],
      words: ["Label Text"],
    },
    "disabled-on": {
      set: "Checkbox",
      v: "Checked=Checked|Indeterminate, State=Disabled",
      box: ["Checkbox Control"],
      words: ["Label Text"],
      mark: ["Checkbox Mark"],
    },
    error: {
      set: "Checkbox",
      v: "Checked=Unchecked, State=Error",
      box: ["Checkbox Control"],
      words: ["Label Text"],
    },
  },
  Radio: {
    rest: {
      set: "Radio",
      v: "Variant=Default, Checked=Unchecked, State=Default",
      box: ["Radio Control"],
      words: ["Label Text"],
    },
    disabled: {
      set: "Radio",
      v: "Variant=Default, Checked=Unchecked, State=Disabled",
      box: ["Radio Control"],
      words: ["Label Text"],
    },
    "disabled-on": {
      set: "Radio",
      v: "Variant=Default, Checked=Checked, State=Disabled",
      box: ["Radio Control"],
      words: ["Label Text"],
      mark: ["Radio Dot"],
    },
    error: {
      set: "Radio",
      v: "Variant=Default, Checked=Unchecked, State=Error",
      box: ["Radio Control"],
      words: ["Label Text"],
    },
  },
  "Radio card": radioBox("Card"),
  "Radio tile": radioBox("Tile"),
  Switch: Object.fromEntries(
    [
      ["rest", "Checked=Unchecked, State=Default"],
      ["disabled", "Checked=Unchecked, State=Disabled"],
      ["disabled-on", "Checked=Checked|Mixed, State=Disabled"],
      ["error", "Checked=Unchecked, State=Error"],
    ].map(([state, v]) => [
      state,
      {
        set: "Switch",
        v,
        box: ["Switch Track"],
        words: ["Label Text"],
        mark: ["Switch Thumb"],
        // Neither on nor off, a dash stands in the middle and no thumb. It is
        // held below.
        whereMark: (node, axes) => axes.Checked !== "Mixed",
        some: true,
      },
    ]),
  ),
  Chip: {
    rest: {
      set: "Chip",
      v: "Variant=Neutral, Size=Default, State=Default, Emotion=None",
      box: [],
      words: ["Label Text"],
    },
    disabled: [
      {
        set: "Chip",
        v: "Size=Default, State=Disabled, Removable=True",
        box: [],
        words: ["Label Text"],
        mark: ["Remove Button", "Close Icon"],
      },
      {
        set: "Chip",
        v: "Size=Default, State=Disabled, Removable=False",
        box: [],
        words: ["Label Text"],
        skip: { mark: "a chip that is not removable has no mark" },
      },
    ],
    "disabled-on":
      "Figma's Chip has one State axis, so a chip is chosen or disabled",
  },
  SegmentedControl: Object.fromEntries(
    [
      ["rest", "Default"],
      ["disabled", "Disabled"],
      ["error", "Error"],
    ].map(([state, name]) => [
      state,
      {
        set: "SegmentedControl",
        v: `Size=Default, State=${name}`,
        // In error the track is over the words that say why.
        box: name === "Error" ? ["Track"] : [],
        words: [/^Segment \d$/, /^Item \d Text$/],
        whereWords: (node, axes) => segmentIsActive(node.parent, axes, false),
      },
    ]),
  ),
  "SegmentedControl chosen": Object.fromEntries(
    [
      ["rest", "Default"],
      ["disabled", "Disabled"],
    ].map(([state, name]) => [
      state,
      {
        set: "SegmentedControl",
        v: `Size=Default, State=${name}`,
        box: [/^Segment \d$/],
        where: segmentIsActive,
        words: [/^Segment \d$/, /^Item \d Text$/],
        whereWords: (node, axes) => segmentIsActive(node.parent, axes),
      },
    ]),
  ),
  "SegmentedControl one segment": { disabled: HOVER },
  ToggleButton: {
    rest: {
      set: "ToggleButton",
      v: "Variant=Default, Size=Default, State=Default",
      box: [],
      words: ["Label Text"],
    },
    disabled: {
      set: "ToggleButton",
      v: "Variant=Default, Size=Default, State=Disabled",
      box: [],
      words: ["Label Text"],
      skip: { mark: "Figma's ToggleButton has no icon" },
    },
    "disabled-on":
      "Figma's ToggleButton has one State axis, so a toggle is pressed or disabled",
  },
  "Slider track": {
    rest: {
      set: "Slider",
      v: "State=Default, Status=Default",
      box: ["Slider Track"],
    },
    disabled: {
      set: "Slider",
      v: "State=Disabled, Status=Default",
      box: ["Slider Track"],
    },
  },
  "Slider range": {
    rest: {
      set: "Slider",
      v: "State=Default, Status=Default",
      box: ["Slider Range"],
    },
    disabled: { set: "Slider", v: "State=Disabled", box: ["Slider Range"] },
    error: {
      set: "Slider",
      v: "State=Default, Status=Error",
      box: ["Slider Range"],
    },
  },
  "Slider thumb": {
    rest: {
      set: "Slider",
      v: "State=Default, Status=Default",
      box: [/^Slider Thumb( Start| End)?$/],
    },
    disabled: {
      set: "Slider",
      v: "State=Disabled, Status=Default",
      box: [/^Slider Thumb( Start| End)?$/],
    },
    error: {
      set: "Slider",
      v: "State=Default, Status=Error",
      box: [/^Slider Thumb( Start| End)?$/],
    },
  },
  "Listbox option": {
    rest: optionRow("Default", false),
    disabled: optionRow("Disabled", false),
    "disabled-on": optionRow("Disabled", true),
  },
  // No star of a rating of 0 is filled.
  "Rating star": {
    rest: {
      set: "Rating",
      v: "Scale=Stars, State=Default",
      box: [/^Rating Star \d$/],
      mark: [/^Rating Star \d$/, "Star / filled"],
      some: true,
    },
    "read-only": {
      set: "Rating",
      v: "Scale=Stars, State=Readonly, Size=Default",
      box: [/^Rating Star \d$/],
      mark: [/^Rating Star \d$/, "Star / filled"],
      some: true,
    },
  },
  "Tabs tab": Object.fromEntries(
    [
      ["rest", "Default"],
      ["disabled", "Disabled"],
    ].map(([state, name]) => [
      state,
      {
        set: "Tabs",
        v: `State=${name}`,
        box: [/^Tab \d Trigger$/],
        where: (node, axes) => tabIsActive(node, axes, false),
        words: [/^Tab \d Trigger$/, /^Tab \d Text$/],
        whereWords: (node, axes) => tabIsActive(node.parent, axes, false),
      },
    ]),
  ),
  NavigationItem: Object.fromEntries(
    [
      ["rest", "Default"],
      ["disabled", "Disabled"],
    ].map(([state, name]) => [
      state,
      [
        {
          set: "NavigationItem",
          v: `Placement=Side, Content=Icon Label|Badge|Trailing, State=${name}`,
          words: ["Label Text"],
          mark: ["Leading Icon"],
        },
        {
          set: "NavigationItem",
          v: `Placement=Side, Content=Label, State=${name}`,
          words: ["Label Text"],
          skip: { mark: "an item with a label alone has no icon" },
        },
      ],
    ]),
  ),
  "NavigationItem rail": Object.fromEntries(
    [
      ["rest", "Default"],
      ["disabled", "Disabled"],
    ].map(([state, name]) => [
      state,
      {
        set: "NavigationItem",
        v: `Placement=Rail, Content=Icon Label|Badge, State=${name}`,
        words: ["Label Text"],
        mark: ["Leading Icon"],
      },
    ]),
  ),
  "Menu item": {
    rest: {
      set: "Menu",
      v: "",
      words: [/^Item \d Text$/],
    },
    disabled: HOVER,
  },
  "Menu shortcut": { disabled: HOVER },
  "Tree row": {
    rest: {
      set: TREE,
      v: "State=Idle",
      words: ["Label Text"],
      mark: ["Leading Icon"],
    },
    disabled: "Figma's tree rows have no disabled state",
  },
  "Tree check": {
    disabled: {
      set: TREE,
      // Its box has no fill, so a row under a pointer shows through it.
      v: "State=Idle",
      on: "Check Disabled",
      box: ["Checkbox Disabled"],
    },
    "disabled-on": ["Checked", "Mixed"].map((look) => ({
      set: TREE,
      v: "",
      on: { "Check Disabled": true, [look]: true },
      box: ["Checkbox Disabled", `Checkbox ${look}`],
      mark: ["Checkbox Disabled", `Checkbox ${look}`, / Mark$/],
    })),
  },
  "Calendar day": {
    rest: {
      set: "Calendar",
      // A range's days are 40, on the web and the phones too; the row is a
      // single day's.
      v: "Mode=Single",
      box: ["Day"],
      where: (node) => node.fills.length === 0 && node.strokes.length === 0,
      words: ["Day", "Day Text"],
      whereWords: (node) => node.parent.fills.length === 0,
    },
    disabled: "Figma's calendars draw no day that cannot be chosen",
    "disabled-on": "Figma's calendars draw no day that cannot be chosen",
  },
  "Calendar month button": {
    rest: [
      {
        set: "Calendar",
        v: "",
        box: [/^(Previous|Next) Month$/],
        mark: [/^(Previous|Next) Month$/, "Icon"],
      },
      {
        set: "DatePicker",
        v: "Content=Open, State=Default|Focus|Readonly|Mixed",
        box: [/^(Previous|Next) Month Button$/],
        mark: [/^(Previous|Next) Month Button$/, "Icon"],
      },
    ],
    disabled: {
      set: "DatePicker",
      v: "Content=Open, State=Disabled",
      box: [/^(Previous|Next) Month Button$/],
      mark: [/^(Previous|Next) Month Button$/, "Icon"],
    },
  },
  "Calendar month button at its limit": { disabled: LIMIT },
  "DateRangePicker month button at its limit": { disabled: RANGE },
  CategoryTile: {
    rest: categoryTile("Default"),
    disabled: categoryTile("Disabled"),
    "disabled-on": "Figma draws a tile chosen or disabled, not both",
  },
  RouteOptionCard: {
    rest: routeOption("Default"),
    disabled: routeOption("Unavailable"),
    "disabled-on": "Figma draws a route chosen or unavailable, not both",
  },
  "LocationPin featured": { disabled: "Figma draws no disabled pin" },
  LocationPin: {
    rest: {
      set: "LocationPin",
      v: "Kind=Result, State=Default, Content=Number",
      box: ["Pill"],
      words: ["Pill", "Number Text"],
    },
    disabled: "Figma draws no disabled pin",
    "disabled-on": "Figma draws no disabled pin",
  },
  "Toast action": {
    rest: {
      set: "Toast",
      v: "Content=Action",
      box: ["Toast Action"],
      words: ["Toast Action", "Action Text"],
    },
    disabled: HOVER,
  },
  "Accordion trigger": {
    rest: {
      set: "Accordion",
      v: "Variant=Boxed, State=Closed",
      box: ["Accordion Trigger"],
      words: ["Trigger Text"],
    },
    disabled: {
      set: "Accordion",
      v: "Variant=Boxed, State=Disabled|Loading",
      box: ["Accordion Trigger"],
      words: ["Trigger Text"],
    },
  },
};

/** One place for each state of a set whose variant alone changes. */
const each = (states, place) =>
  Object.fromEntries(
    Object.entries(states).map(([state, v]) => [
      state,
      typeof v === "string" && !v.includes("=") && v !== ""
        ? v
        : { ...place, v },
    ]),
  );

const middle = (box) => box.y + box.height / 2;
const lineOf = (node) => node.lineHeight?.value || 0;

const SMALL_PARTS = {
  Badge: each(
    {
      rest: "Variant=Default, Size=Default",
      small: "Variant=Default, Size=Small",
      large: "Variant=Default, Size=Large",
      secondary: "Variant=Secondary, Size=Default",
      destructive: "Variant=Destructive, Size=Default",
      outline: "Variant=Outline, Size=Default",
      ghost: "Variant=Ghost, Size=Default",
      link: "Variant=Link, Size=Default",
    },
    { set: "Badge", box: [], words: ["Label Text"] },
  ),
  "Badge counter": each(
    {
      rest: "Variant=Default, Size=Default, Counter=True",
      secondary: "Variant=Secondary, Size=Default, Counter=True",
      destructive: "Variant=Destructive, Size=Default, Counter=True",
      outline: "Variant=Outline, Size=Default, Counter=True",
    },
    { set: "Badge", box: ["Counter"], words: ["Counter", "Counter Text"] },
  ),
  Counter: each(
    {
      rest: "Tone=Neutral, Size=Default",
      brand: "Tone=Brand, Size=Default",
      destructive: "Tone=Destructive, Size=Default",
      inverse: "Tone=Inverse, Size=Default",
      small: "Tone=Neutral, Size=Small",
    },
    { set: "Counter", box: [], words: ["Counter Text"] },
  ),
  Link: {
    rest: { set: "Link", v: "Variant=Default", words: ["Link Text"] },
    external: {
      set: "Link",
      v: "Variant=Default",
      words: ["Link Text"],
      // Drawn in every link, and shown by the set's own property.
      mark: ["External Icon"],
      hidden: true,
    },
  },
  Avatar: {
    rest: {
      set: "Avatar",
      v: "Content=Fallback, Size=Default",
      box: [],
      words: ["Fallback"],
    },
    small: {
      set: "Avatar",
      v: "Content=Fallback, Size=Sm",
      box: [],
      words: ["Fallback"],
    },
  },
  Separator: {
    rest: {
      set: "Separator",
      v: "Orientation=Horizontal",
      box: [],
      skip: { width: ROOM },
    },
    vertical: {
      set: "Separator",
      v: "Orientation=Vertical",
      box: [],
      skip: { height: "a component in Figma has a height of its own" },
    },
  },
  ToggleButton: {
    ...each(
      {
        rest: "Variant=Default, Size=Default, State=Default",
        small: "Variant=Default, Size=Small, State=Default",
        large: "Variant=Default, Size=Large, State=Default",
        on: "Variant=Default, Size=Default, State=Pressed",
        outline: "Variant=Outline, Size=Default, State=Default",
        "outline-on": "Variant=Outline, Size=Default, State=Pressed",
      },
      {
        set: "ToggleButton",
        box: [],
        words: ["Label Text"],
        skip: {
          mark: "Figma's ToggleButton has no icon",
          markSize: "Figma's ToggleButton has no icon",
          gap: "Figma's ToggleButton has no icon",
        },
      },
    ),
    mixed: {
      set: "ToggleButton",
      v: "Variant=Default, Size=Default, State=Mixed",
      box: [],
      words: ["Label Text"],
      mark: ["Mixed Dash"],
    },
  },
  SplitButton: each(
    {
      rest: "Variant=Default, Size=Default, State=Default",
      disabled: "Variant=Default, Size=Default, State=Disabled",
    },
    {
      set: "SplitButton",
      box: [],
      words: ["Main Action", "Label Text"],
      sideOf: ["Main Action"],
    },
  ),
  "SplitButton menu half": each(
    {
      rest: "Variant=Default, Size=Default, State=Default",
      disabled: "Variant=Default, Size=Default, State=Disabled",
    },
    {
      set: "SplitButton",
      box: ["Menu Trigger"],
      mark: ["Menu Trigger", "Icon"],
      skip: { corner: "the two halves share the button's one corner" },
    },
  ),
  "SplitButton line": each(
    {
      rest: "Variant=Default, Size=Default, State=Default",
      disabled: "Variant=Default, Size=Default, State=Disabled",
    },
    { set: "SplitButton", line: ["Divider"] },
  ),
  Chip: each(
    {
      rest: "Variant=Neutral, Size=Default, State=Default, Removable=False, Emotion=None",
      icon: "Figma's Chip has no icon",
      small:
        "Variant=Neutral, Size=Small, State=Default, Removable=False, Emotion=None",
      large:
        "Variant=Neutral, Size=Large, State=Default, Removable=False, Emotion=None",
      brand:
        "Variant=Brand, Size=Default, State=Default, Removable=False, Emotion=None",
      on: "Variant=Neutral, Size=Default, State=Selected, Removable=False, Emotion=None",
    },
    { set: "Chip", box: [], words: ["Label Text"] },
  ),
  ChipGroup: { rest: "Figma has no ChipGroup" },
  SegmentedControl: each(
    {
      small: "Size=Small, State=Default",
      rest: "Size=Default, State=Default",
      large: "Size=Large, State=Default",
    },
    {
      set: "SegmentedControl",
      box: [],
      words: [/^Segment \d$/, /^Item \d Text$/],
    },
  ),
  "SegmentedControl chosen": {
    rest: {
      set: "SegmentedControl",
      v: "Size=Default, State=Default",
      box: [/^Segment \d$/],
      where: segmentIsActive,
      words: [/^Segment \d$/, /^Item \d Text$/],
      whereWords: (node, axes) => segmentIsActive(node.parent, axes),
    },
  },
  "Progress bar": {
    rest: {
      set: "Progress",
      v: "Shape=Linear, Size=Medium, Tone=Themed, Placement=Inline",
      box: ["Progress Track"],
      skip: { width: ROOM },
    },
  },
  "Progress done": {
    rest: {
      set: "Progress",
      v: "Shape=Linear, Size=Medium, Tone=Themed, Value=25|50|75|100, Placement=Inline",
      box: ["Progress Range"],
    },
  },
  Skeleton: each(
    { rest: "Shape=Line", circle: "Shape=Circle" },
    { set: "Skeleton", box: [], skip: { band: MOTION, width: ROOM } },
  ),
  FloatingActionButton: each(
    {
      rest: "Variant=Default, Size=Default, State=Default",
      small: "Variant=Default, Size=Small, State=Default",
      large: "Variant=Default, Size=Large, State=Default",
    },
    { set: "FloatingActionButton", box: [], mark: ["Icon"] },
  ),
  IconButton: Object.fromEntries(
    Object.keys(TABLES["small-parts"].IconButton).map((row) => {
      const off = /(^|-)disabled$/.test(row);
      const name = row.replace(/-?disabled$/, "") || "rest";
      const large = name === "large";
      const variant =
        name === "rest" || large
          ? "Ghost"
          : name[0].toUpperCase() + name.slice(1);
      return [
        row,
        {
          set: "IconButton",
          v: `Variant=${variant}, Size=${large ? "Large" : "Default"}, State=${off ? "Disabled" : "Default"}`,
          box: [],
          mark: ["Icon"],
        },
      ];
    }),
  ),
};

const LISTS = {
  Alert: {
    rest: {
      set: "Alert",
      v: "Variant=Default",
      words: ["Title"],
      mark: ["Icon"],
      measures: ({ box }) => {
        const icon = box(["Icon"]);
        const title = box(["Title"]);
        const said = box(["Description"]);
        return {
          markToWords: title.x - icon.x - icon.width,
          between: said.y - title.y - title.height,
          level: middle(icon) - title.y - lineOf(title.node) / 2,
        };
      },
    },
  },
  "Alert description": {
    rest: { set: "Alert", v: "Variant=Default", words: ["Description"] },
  },
  Accordion: each(
    {
      rest: "Variant=Default, State=Closed",
      disabled: "Figma draws a disabled accordion boxed (controls.json has it)",
      loading: "Figma draws a loading accordion boxed (controls.json has it)",
    },
    {
      set: "Accordion",
      box: ["Accordion Trigger"],
      words: ["Trigger Text"],
      mark: [/^(Icon|Accordion Chevron|Loading Indicator)$/],
    },
  ),
  "Accordion answer": {
    rest: {
      set: "Accordion",
      v: "Variant=Default, State=Open",
      words: ["Content Text"],
      measures: ({ box, variant }) => {
        const words = box(["Content Text"]);
        // The rule is under the answer's own room.
        const rule = visiblePaints(variant.strokes).length > 0 ? 1 : 0;
        return { under: variant.height - words.y - words.height - rule };
      },
    },
  },
  "Pagination page": {
    rest: {
      set: "Pagination",
      v: "Content=Basic|Ellipsis, Size=Default",
      box: [/^Pagination Page \d$/],
      where: (node) => !isCurrentPage(node),
      words: [/^Pagination Page \d$/, /^Page \d Text$/],
      whereWords: (node) => !isCurrentPage(node.parent),
      measures: ({ box, variant }) => {
        const one = box(["Pagination Page 1"]);
        const two = box(["Pagination Page 2"]);
        const first = box(["Pagination Previous"]);
        const last = box(["Pagination Next"]);
        return {
          apart: two.x - one.x - one.width,
          offCentre: first.x - (variant.width - last.x - last.width),
        };
      },
    },
    current: {
      set: "Pagination",
      v: "Content=Basic|Ellipsis, Size=Default",
      box: [/^Pagination Page \d$/],
      where: isCurrentPage,
      words: [/^Pagination Page \d$/, /^Page \d Text$/],
      whereWords: (node) => isCurrentPage(node.parent),
    },
    disabled: HOVER,
  },
  "Pagination previous": {
    rest: {
      set: "Pagination",
      v: "Size=Default",
      box: [/^Pagination (Previous|Next)$/],
      words: [/^(Previous|Next) Text$/],
      mark: [/^Pagination (Previous|Next)$/, "Icon"],
    },
    disabled: HOVER,
  },
  "Pagination more pages": {
    rest: {
      set: "Pagination",
      v: "Content=Ellipsis, Size=Default",
      // The icon's three dots, each a sixth of the icon.
      mark: ["Pagination Ellipsis", "Ellipsis Dot"],
      markSizeOf: (dot) => dot.width * 6,
    },
  },
  "Stepper line": Object.fromEntries(
    [
      ["done", true],
      ["rest", false],
    ].map(([state, done]) => [
      state,
      {
        set: "Stepper",
        v: "Variant=Numbered",
        box: [/^Step \d Connector$/],
        where: (node, axes) =>
          Number(node.name.match(/\d/)[0]) < Number(axes.Current) === done,
        some: true,
        measures: ({ box }) => {
          const line = box(["Step 1 Connector"]);
          return { level: middle(line) - middle(box(["Step 1 Indicator"])) };
        },
      },
    ]),
  ),
  Timeline: Object.fromEntries(
    [
      ["rest", "Content=Detailed, Density=Default"],
      ["compact", "Content=Detailed, Density=Compact"],
      ["no time", "Content=Basic, Density=Default"],
    ].map(([state, v]) => [
      state,
      {
        set: "Timeline",
        v,
        measures: ({ box, boxes }) => {
          const [dot, next] = boxes(["Timeline Marker"]);
          const [line] = boxes(["Timeline Connector"]);
          const [first, second] = boxes([/^Item 1 (Time|Title|Description)$/]);
          const last = boxes([/^Item 1 (Time|Title|Description)$/]).at(-1);
          const item = box(["Item 2"]);
          return {
            dot: dot.x + dot.width / 2,
            words: first.x,
            dotOffLine: middle(dot) - first.y - lineOf(first.node) / 2,
            lineGap: [
              line.y - dot.y - dot.height,
              next.y - line.y - line.height,
            ],
            between: second.y - first.y - first.height,
            under: item.y - last.y - last.height,
          };
        },
      },
    ]),
  ),
  "Timeline dot": {
    rest: { set: "Timeline", v: "", box: ["Timeline Marker"] },
  },
  "Timeline line": {
    rest: { set: "Timeline", v: "", box: ["Timeline Connector"] },
  },
  ...Object.fromEntries(
    ["Time", "Title", "Description"].map((name) => [
      `Timeline ${name.toLowerCase()}`,
      Object.fromEntries(
        [
          ["rest", "Default"],
          ["compact", "Compact"],
        ].map(([state, density]) => [
          state,
          {
            set: "Timeline",
            v: `Content=Detailed, Density=${density}`,
            words: [new RegExp(`^Item \\d ${name}$`)],
          },
        ]),
      ),
    ]),
  ),
  Tabs: { narrow: NARROW },
  Toast: { narrow: "Figma draws the toast, not the screen it is on" },
  "Dialog footer": { narrow: NARROW, "long labels": NARROW },
  "Tree row": {
    rest: "Figma draws the rows for a mouse, 40 tall, not for a touch screen",
    compact:
      "Figma draws the rows for a mouse, 32 tall, not for a touch screen",
  },
};

// Places and the map. places.json is not on every branch yet: `--tables <dir>`
// reads it from another one, and a run without it says so by name.
const TILE = "Tint=Theme";
const COLLAPSIBLE =
  "Figma does not draw the selector that opens from a tile, the look that replaces the stepper";
const ONE_LINK = "Figma's panel holds one link";
const NO_DISABLED_PIN = "Figma draws no disabled pin";
const DETAILS =
  "Figma draws a slot for the services and the restrictions, not what goes in it";
const OWN_CARD = "Figma draws the part on its own card alone";
const NO_CHIP = "Figma's result card draws no services";
const NEUTRAL_ALONE = "Figma's card holds its main button alone";
const under = (from, to) => to.y - from.y - from.height;
const beside = (from, to) => to.x - from.x - from.width;
const levelRow = (v, name, words) => ({
  set: "FloorSelector",
  v: "Variant=VerticalList|HorizontalList",
  box: [name],
  words: [name, words],
});
const pinName = (kind, state) => ({
  set: "LocationPin",
  v: `Kind=${kind}, State=${state}`,
  hidden: true,
  words: ["Pin Label", "Label Text"],
  measures: ({ variant }) => {
    const outline = layersAt(variant, ["Pin Label", "Label Outline"], true)[0];
    const [paint] = outline ? visiblePaints(outline.strokes) : [];
    // Half of a centred line is outside the letters, and the other half is
    // under them. It is the ground at 80%.
    const drawn =
      paint &&
      isRole(boundVariableName(paint), "primitives-colors-background-0") &&
      near(outline.opacity, 0.8) &&
      outline.strokeAlign === "CENTER";
    return {
      outline: drawn ? shownNumber(outline, "strokeWeight") / 2 : 0,
      // Hidden, the name takes no room: its gap is the pin's own.
      gap: variant.itemSpacing,
    };
  },
});
const mapControl = (state) => ({
  set: "MapControlButton",
  v: `Presentation=IconOnly, State=${state}`,
  box: ["Control Button"],
  mark: ["Control Button", "Icon"],
});
const statusPill = (tone, mark) => ({
  set: "MapStatusPill",
  v: `Tone=${tone}`,
  box: [],
  words: ["Status Words"],
  mark,
});
const inPanel = (presentation, name, more = {}) => ({
  set: "POIDetailPanel",
  v: `Presentation=${presentation}`,
  ...more,
  measures: ({ box, variant }) => {
    const button = box([name]);
    return {
      top: button.y,
      end: variant.width - button.x - button.width,
      // One button, so nothing to be apart from.
      apart: 6,
    };
  },
});
const quickAction = (presentation) =>
  inPanel(presentation, "Close Slot", {
    box: ["Close Slot"],
    mark: ["Close Slot", "Close Slot Icon"],
  });
const resultWords = (name, state) => ({
  set: "POIResultCard",
  v: `State=${state}, LiveStatus=None`,
  words: ["Result Copy", name],
});
const resultCard = (state) => ({
  set: "POIResultCard",
  v: `State=${state}, Appearance=Card, LiveStatus=None`,
  box: [],
  words: ["Title Text"],
  skip: { width: ROOM },
  measures: ({ box }) => ({
    start: box(["Result Copy"]).x - 1,
    top: box(["Result Copy"]).y - 1,
  }),
});
/** The line over the toggle: the last of the group's. */
const TOGGLE_LINE = (node) =>
  node.name === "Divider" &&
  node.parent.children.indexOf(node) === node.parent.children.length - 2;
const more = (state) => ({
  set: "POIResultGroup",
  v: `State=${state}`,
  box: ["Toggle"],
  edgeOf: [TOGGLE_LINE],
  words: ["Toggle", /Words$/],
  mark: ["Toggle", "Chevron"],
});
const besideTheMap =
  "Figma's shell is a plan of its places, and its panel stands beside the map";
const NO_SHEET = "Figma's shell has no sheet; BottomSheet is in lists.json";
const PLACE_PARTS = {
  CategoryTile: {
    ...Object.fromEntries(
      [
        ["rest", "Default"],
        ["chosen", "Selected"],
      ].map(([row, state]) => [
        row,
        {
          set: "CategoryTile",
          v: `State=${state}, ${TILE}`,
          box: ["Icon Square"],
          wash: ["Icon Square", "Selection Wash"],
          words: ["Label Text"],
          mark: ["Icon Square", "Icon"],
          measures: ({ box, boxes }) => ({
            label: under(box(["Icon Square"]), box(["Label Text"])),
            ring: boxes(["Icon Square", "Selection Ring"]).length
              ? box(["Icon Square"]).x -
                box(["Icon Square", "Selection Ring"]).x
              : 0,
          }),
        },
      ]),
    ),
  },
  "CategoryTile count": {
    rest: {
      set: "CategoryTile",
      v: `State=Default|Selected, ${TILE}`,
      box: ["Icon Square", "Counter"],
      words: ["Icon Square", "Counter", "Counter Text"],
      measures: ({ box }) => {
        const square = box(["Icon Square"]);
        const count = box(["Icon Square", "Counter"]);
        return {
          over: square.y - count.y,
          past: count.x + count.width - square.x - square.width,
        };
      },
    },
  },
  CategoryField: {
    rest: {
      set: "CategoryField",
      v: TILE,
      box: [],
      wash: ["Tint Wash"],
      words: ["Label Text"],
      mark: ["Icon"],
      skip: { width: ROOM },
      measures: ({ box }) => ({
        start: box(["Icon"]).x - 1,
        markToWords: beside(box(["Icon"]), box(["Label Text"])),
      }),
    },
  },
  "CategoryField count": {
    rest: {
      set: "CategoryField",
      v: TILE,
      box: ["Count Pill"],
      words: ["Count Pill", "Count Text"],
    },
  },
  "BrowseCategoriesPanel header": {
    rest: {
      set: "BrowseCategoriesPanel",
      v: "Content=Search",
      box: ["Search Header"],
      edgeOf: ["Divider"],
      measures: ({ box }) => {
        const header = box(["Search Header"]);
        const slot = box(["Search Slot"]);
        return {
          top: slot.y - header.y,
          start: slot.x - header.x,
          end: header.x + header.width - slot.x - slot.width,
          bottom: under(slot, box(["Divider"])),
        };
      },
    },
  },
  ClientAppBanner: {
    rest: {
      set: "ClientAppBanner",
      v: "",
      box: [],
      words: ["App Name Text"],
      skip: { width: ROOM },
      measures: ({ box }) => {
        const icon = box(["App Icon"]);
        return {
          start: icon.x - 1,
          top: icon.y - 1,
          icon: icon.width,
          iconToWords: beside(icon, box(["Words"])),
          between: under(box(["Promotion Text"]), box(["App Name Text"])),
        };
      },
    },
  },
  "FloorSelector list": Object.fromEntries(
    [
      ["vertical", "VerticalList", "y", "height"],
      ["horizontal", "HorizontalList", "x", "width"],
    ].map(([row, variant, at, long]) => [
      row,
      {
        set: "FloorSelector",
        v: `Variant=${variant}`,
        box: [],
        measures: ({ boxes }) => {
          const items = boxes([/^Floor Item/]);
          return {
            apart: items
              .slice(1)
              .map((item, index) => item[at] - items[index][at] - item[long]),
            inset: [items[0].x - 1, items[0].y - 1],
          };
        },
      },
    ]),
  ),
  "FloorSelector level": {
    rest: levelRow("", /^Floor Item \d$/, /^Floor \d Text$/),
    chosen: levelRow("", "Floor Item Selected", "Selected Floor Text"),
    disabled: "Figma draws no level that cannot be chosen",
    "disabled and chosen": "Figma draws no level that cannot be chosen",
  },
  "FloorSelector count": {
    rest: "Figma draws no number of results on a level",
    chosen: "Figma draws no number of results on a level",
  },
  "FloorSelector tile": { rest: COLLAPSIBLE, "at the top level": COLLAPSIBLE },
  "FloorSelector column level": {
    rest: COLLAPSIBLE,
    chosen: COLLAPSIBLE,
    disabled: COLLAPSIBLE,
  },
  LanguageSwitcher: {
    rest: {
      set: "LanguageSwitcher",
      v: "State=Default|Failed",
      words: ["Trigger", "Language Text"],
    },
    "nothing chosen": "Figma draws the switcher with a language chosen",
  },
  LocationPin: Object.fromEntries(
    [
      ["rest", "Default"],
      ["chosen", "Selected"],
    ].map(([row, state]) => [
      row,
      [
        {
          set: "LocationPin",
          v: `Kind=Result, State=${state}, Content=Number`,
          box: ["Pill"],
          words: ["Pill", "Number Text"],
        },
        {
          set: "LocationPin",
          v: `Kind=Result, State=${state}, Content=Dot`,
          box: ["Pill"],
          skip: { words: "a dot is no word", type: "a dot is no word" },
        },
      ],
    ]),
  ),
  "LocationPin featured": {
    rest: {
      set: "LocationPin",
      v: "Kind=Featured, State=Default",
      box: ["Tile"],
    },
    chosen: {
      set: "LocationPin",
      v: "Kind=Featured, State=Selected",
      box: ["Tile"],
    },
  },
  "LocationPin place": {
    rest: {
      set: "LocationPin",
      v: "Kind=Place",
      mark: ["Drop"],
      measures: ({ box }) => ({ across: box(["Teardrop"]).width }),
    },
  },
  "LocationPin name": {
    rest: pinName("Result", "Default"),
    chosen: pinName("Result", "Selected"),
    featured: pinName("Featured", "Default"),
    "featured and chosen": pinName("Featured", "Selected"),
    place: pinName("Place", "Default"),
    "at the side": "Figma draws the name under the marker",
    disabled: NO_DISABLED_PIN,
    "disabled and chosen": NO_DISABLED_PIN,
  },
  "MapAttribution credit": {
    "on a surface": {
      set: "MapAttribution",
      v: "Appearance=Surface",
      words: ["Credit 2"],
    },
    "over the map": {
      set: "MapAttribution",
      v: "Appearance=Map",
      words: ["Credit 2"],
    },
  },
  "MapAttribution linked credit": {
    "on a surface": {
      set: "MapAttribution",
      v: "Appearance=Surface",
      words: ["Credit"],
    },
    "over the map": {
      set: "MapAttribution",
      v: "Appearance=Map",
      words: ["Credit"],
    },
  },
  MapControlButton: {
    rest: mapControl("Default"),
    off: "Figma draws a control that is no toggle, one that is on and a disabled one",
    on: mapControl("Pressed"),
    "filled and on":
      "Figma draws the tinted look, the one a control has unasked",
    disabled: mapControl("Disabled"),
    "disabled and on": "a disabled control is drawn once, on or off alike",
  },
  MapControlsGroup: Object.fromEntries(
    [
      ["rest", "IconOnly"],
      ["with a labelled control", "Labelled"],
    ].map(([row, presentation]) => [
      row,
      {
        set: "MapControlsGroup",
        v: `LocationPresentation=${presentation}`,
        measures: ({ boxes, variant }) => {
          const controls = boxes([/ Button$/]);
          return {
            apart: controls
              .slice(1)
              .map((control, index) => under(controls[index], control)),
            offEnd: controls.map(
              (control) => variant.width - control.x - control.width,
            ),
          };
        },
      },
    ]),
  ),
  MapInfoPanel: {
    rest: {
      set: "MapInfoPanel",
      v: "",
      box: [],
      words: ["Panel Title"],
      measures: ({ box }) => ({ start: box(["Panel Title"]).x }),
    },
  },
  "MapInfoPanel close": {
    rest: {
      set: "MapInfoPanel",
      v: "",
      box: ["Close Button"],
      measures: ({ box, variant }) => ({
        top: box(["Close Button"]).y,
        end: variant.width - box(["Close Button"]).x - 44,
      }),
    },
  },
  "MapInfoPanel heading": {
    rest: {
      set: "MapInfoPanel",
      v: "Content=Default|ExpandedFAQ",
      words: [/^(FAQ|Copyright) Heading$/],
    },
  },
  "MapInfoPanel question": {
    rest: {
      set: "MapInfoPanel",
      v: "Content=Default",
      words: ["FAQ Accordion", "Trigger Text"],
      measures: ({ box }) => ({ start: box(["FAQ Accordion"]).x }),
    },
    open: {
      set: "MapInfoPanel",
      v: "Content=ExpandedFAQ",
      box: ["FAQ Accordion"],
      words: ["FAQ Accordion", "Content Text"],
      measures: ({ box }) => ({ start: box(["FAQ Accordion"]).x }),
    },
  },
  "MapInfoPanel credit": {
    rest: "Figma's panel has one credit, so nothing between two",
  },
  "MapInfoPanel link": {
    rest: {
      set: "MapInfoPanel",
      v: "Content=Default|ExpandedFAQ",
      words: ["Support Link", "Link Text"],
      skip: { measures: ONE_LINK },
    },
  },
  MapOverlay: {
    rest: "Figma draws the overlay by itself, not on a map",
  },
  MapStatusPill: {
    rest: statusPill("Neutral"),
    progress: statusPill("Progress", ["Mark", "Spinner"]),
    success: statusPill("Success", ["Mark", "Mark Icon"]),
    danger: statusPill("Danger", ["Mark", "Mark Icon"]),
    warning: statusPill("Warning", ["Mark", "Mark Icon"]),
    info: statusPill("Info", ["Mark", "Mark Icon"]),
  },
  MapView: {
    rest: { set: "MapView", v: "", box: [], skip: { width: ROOM } },
  },
  MetaStrip: {
    rest: {
      set: "MetaStrip",
      v: "Label=Hidden",
      box: [],
      words: [/^Value \d$/],
      skip: { width: ROOM },
    },
    "with labels": {
      set: "MetaStrip",
      v: "Label=Shown",
      box: [],
      words: [/^Value \d$/],
      skip: { width: ROOM },
      measures: ({ boxes }) => {
        const values = boxes(["Value Row"]);
        return {
          between: boxes([/^Label \d$/]).map((label, index) =>
            under(values[index], label),
          ),
        };
      },
    },
  },
  POICard: Object.fromEntries(
    [
      ["rest", "Content=Media|Full"],
      ["words alone", "Content=Basic"],
    ].map(([row, v]) => [
      row,
      {
        set: "POICard",
        v,
        box: [],
        words: ["Title Text"],
        skip: { width: ROOM },
        measures: ({ box, boxes, variant }) => {
          const body = box(["POI Body"]);
          const title = box(["Title Text"]);
          const [buttons] = boxes(["Actions Slot"]);
          const last = buttons || box(["Description Text"]);
          return {
            image: boxes(["Media Slot"])[0]?.height,
            start: title.x - 1,
            top: title.y - body.y,
            between: under(title, box(["Subtitle Text"])),
            // Media has no buttons to measure; Full has.
            ...(boxes(["Media Slot"]).length
              ? {
                  under: buttons
                    ? under(box(["Description Text"]), buttons)
                    : 12,
                }
              : {}),
            apart: buttons ? shownNumber(buttons.node, "itemSpacing") : 8,
            bottom: variant.height - 1 - last.y - last.height,
          };
        },
      },
    ]),
  ),
  "POICard subtitle": {
    rest: { set: "POICard", v: "", words: ["Subtitle Text"] },
  },
  "POICard description": {
    rest: { set: "POICard", v: "", words: ["Description Text"] },
  },
  "POICard action": { rest: NEUTRAL_ALONE, disabled: NEUTRAL_ALONE },
  POIDetailPanel: {
    rest: ["Inline", "Panel"].map((presentation) => ({
      ...inPanel(presentation, "Title Text"),
      box: [],
      words: ["Title Text"],
      skip: { width: ROOM },
      measures: ({ box }) => ({
        start: box(["Title Text"]).x,
        top: box(["Title Text"]).y,
      }),
    })),
  },
  "POIDetailPanel quick action": {
    rest: quickAction("Panel"),
    pressed: "Figma's panel draws no button that stays on",
    disabled: "Figma's panel draws no disabled button in its corner",
    "disabled and pressed": "Figma's panel draws no button that stays on",
    "in a sheet": quickAction("Sheet"),
    "in a side panel": quickAction("Panel"),
  },
  "POIDetailPanel level": {
    rest: { set: "POIDetailPanel", v: "", words: ["Subtitle Text"] },
  },
  "POIDetailPanel availability": {
    open: "Figma writes the level and the opening in one line",
    closed: "Figma writes the level and the opening in one line",
  },
  "POIDetailPanel description": {
    rest: {
      set: "POIDetailPanel",
      v: "",
      words: ["Description Text"],
      measures: ({ box }) => ({
        start: box(["Description Text"]).x - box(["Title Text"]).x + 16,
        under: under(box(["Media Slot"]), box(["Description Text"])),
      }),
    },
  },
  "POIDetailPanel Go": {
    rest: {
      set: "POIDetailPanel",
      v: "GoState=Ready",
      box: ["Navigate Action"],
      words: ["Navigate Action", "Navigate Action Label"],
      mark: ["Navigate Action", "Navigate Action Icon"],
    },
    disabled: "Figma's Go waits, it is never disabled",
  },
  "POIDetailPanel action": {
    rest: {
      set: "POIDetailPanel",
      v: "",
      box: [/^(Save|Share) Action$/],
      words: [/^(Save|Share) Action Label$/],
      measures: ({ box }) => ({
        side:
          box(["Save Action", "Save Action Icon"]).x -
          box(["Save Action"]).x -
          1,
        apart: beside(box(["Save Action"]), box(["Share Action"])),
      }),
    },
    disabled: "Figma draws no disabled button in the panel's row",
  },
  "POIDetailPanel message": {
    status: "Figma's panel draws no message",
    error: "Figma's panel draws no message",
  },
  "POIDetailPanel restriction": { rest: DETAILS },
  "POIDetailPanel foot": {
    "under a message": "Figma's panel draws no message",
    "under a restriction": DETAILS,
    "under pictures": DETAILS,
  },
  "POIDetailPanel logo": { rest: "Figma's panel draws no logo" },
  "POIDetailPanel summary": {
    rest: "Figma draws the strip as MetaStrip, not in the panel",
    last: "Figma draws the strip as MetaStrip, not in the panel",
  },
  "POIDetailPanel section": { rest: DETAILS },
  "POIDetailPanel chip": { rest: DETAILS },
  "POIDetailPanel hours": { rest: DETAILS, open: DETAILS },
  "POIDetailPanel Read more": {
    rest: "Figma's description is short, with no more to read",
  },
  "POIMediaGallery arrow": {
    rest: {
      set: "POIMediaGallery",
      v: "Content=Multiple",
      box: ["Next Button"],
      mark: ["Next Button", "Next Button Icon"],
      measures: ({ box }) => ({
        apart: beside(box(["Previous Button"]), box(["Next Button"])),
      }),
    },
    disabled: {
      set: "POIMediaGallery",
      v: "Content=Multiple",
      box: ["Previous Button"],
      mark: ["Previous Button", "Previous Button Icon"],
    },
  },
  POIResultCard: {
    rest: resultCard("Default"),
    chosen: resultCard("Selected"),
    featured: {
      ...resultCard("Featured"),
      skip: {
        ...resultCard("Featured").skip,
        height:
          "the library draws the card as it was before decision 359 until its next Update",
      },
    },
    "featured and chosen": "Figma draws a result featured or chosen, not both",
    unavailable: resultCard("Unavailable"),
    "older look, chosen": "Figma draws the look a result has unasked",
  },
  "POIResultCard category": {
    rest: resultWords("Category Text", "Default|Selected|Featured"),
    unavailable: resultWords("Category Text", "Unavailable"),
  },
  "POIResultCard place": Object.fromEntries(
    [
      ["rest", "Default|Selected|Featured"],
      ["unavailable", "Unavailable"],
    ].map(([row, states]) => [
      row,
      {
        ...resultWords("Meta Text", states),
        measures: ({ box }) => ({
          parts: box(["Meta Text"]).node.characters.split(" · ").length,
        }),
      },
    ]),
  ),
  "POIResultCard status": {
    open: {
      set: "POIResultCard",
      v: "LiveStatus=Available",
      words: ["Available Text"],
      measures: ({ box }) => ({
        over: under(box(["Meta Text"]), box(["Available Text"])),
      }),
    },
    // The hours are the one status it draws there; a live one is Default's.
    unavailable: {
      set: "POIResultCard",
      v: "State=Unavailable",
      on: "Hours Open",
      words: ["Hours Open", "Hours Open Text"],
      measures: ({ box }) => ({
        over: under(box(["Meta Text"]), box(["Hours Open", "Hours Open Text"])),
      }),
    },
  },
  "POIResultCard chip": { rest: NO_CHIP, unavailable: NO_CHIP },
  "POIResultCard logo": {
    rest: {
      set: "POIResultCard",
      v: "State=Default|Selected|Featured",
      box: ["Logo Slot"],
    },
  },
  "POIResultCard action": {
    rest: {
      set: "POIResultCard",
      v: "",
      hidden: true,
      box: ["Actions Row", /^(Secondary|Host) Action$/],
      words: ["Actions Row", /^(Secondary|Host) Action$/, / Text$/],
      measures: ({ variant }) => {
        const [row] = layersAt(variant, ["Actions Row"], true);
        const edge = sideWeights(row).top;
        return {
          over:
            row.paddingTop - (row.strokesIncludedInLayout === false ? edge : 0),
          under: row.paddingBottom,
          apart: row.itemSpacing,
        };
      },
    },
    disabled: "Figma's result card draws no disabled button",
  },
  POIResultGroup: {
    rest: {
      set: "POIResultGroup",
      v: "",
      box: [],
      skip: { width: ROOM },
      measures: ({ variant }) => ({
        // One line between two rows, and none beside another.
        lines: variant.children.every(
          (child, index) =>
            (child.name === "Divider") ===
              (index % 2 === 1 && index < variant.children.length - 1) &&
            (child.name !== "Divider" || child.height === 1),
        )
          ? 1
          : 0,
      }),
    },
  },
  "POIResultGroup more": { rest: more("Collapsed"), open: more("Expanded") },
  POIResultList: {
    rest: {
      set: "POIResultList",
      v: "Content=Basic|Selected",
      measures: ({ boxes }) => {
        const results = boxes([/Result Slot$/]);
        return {
          over: results[0].y,
          apart: results
            .slice(1)
            .map((result, index) => under(results[index], result)),
        };
      },
    },
  },
  "POIResultList empty": {
    rest: {
      set: "POIResultList",
      v: "Content=Empty",
      box: ["Empty State Slot"],
      skip: { width: ROOM },
      measures: ({ box }) => ({ over: box(["Empty State Slot"]).y }),
    },
  },
  SaveLocationCard: Object.fromEntries(
    [
      ["rest", "Default"],
      ["saved", "Saved"],
    ].map(([row, state]) => [
      row,
      {
        set: "SaveLocationCard",
        v: `State=${state}`,
        box: [],
        words: ["Title Text"],
        skip: { width: ROOM },
        measures: ({ box, variant }) => {
          const buttons = box(["Card Actions"]);
          const header = box(["Card Header"]);
          return {
            start: box(["Location Disc"]).x,
            toActions: under(header, buttons),
            bottom: variant.height - buttons.y - buttons.height,
            rows: buttons.height === 44 ? 1 : 0,
          };
        },
      },
    ]),
  ),
  "SaveLocationCard disc": Object.fromEntries(
    [
      ["rest", "Default"],
      ["saved", "Saved"],
    ].map(([row, state]) => [
      row,
      {
        set: "SaveLocationCard",
        v: `State=${state}`,
        box: ["Location Disc"],
        mark: ["Location Disc", "Location Disc Icon"],
        measures: ({ box }) => {
          const { node } = box(["Location Disc"]);
          const [edge] = visiblePaints(node.strokes);
          return {
            ring:
              edge && isRole(boundVariableName(edge), "semantics-border-subtle")
                ? shownNumber(node, "strokeWeight")
                : 0,
          };
        },
      },
    ]),
  ),
  UserLocationMarker: {
    rest: { set: "UserLocationMarker", v: "", box: ["Location Dot"] },
    small: "Figma draws the marker at its full size",
    "on another level": "Figma draws the marker on the level shown",
  },
  "AdaptiveMapShell sheet": {
    rest: NO_SHEET,
    "at its tallest": NO_SHEET,
    "with a place": NO_SHEET,
  },
  "AdaptiveMapShell side panel": {
    rest: {
      set: "AdaptiveMapShell",
      v: "",
      box: ["Panel Slot"],
      skip: { measures: besideTheMap },
    },
  },
  "AdaptiveMapShell top bar": {
    rest: {
      set: "AdaptiveMapShell",
      v: "",
      measures: ({ box, variant }) => {
        const bar = box(["Top Bar Slot"]);
        return { start: bar.x - 1, end: variant.width - 1 - bar.x - bar.width };
      },
    },
  },
  "RouteSetupPanel close": Object.fromEntries(
    ["in a sheet", "in a side panel"].map((row) => [
      row,
      {
        set: "RouteSetupPanel",
        v: "Presentation=Hosted",
        box: ["Close Button"],
        skip: {
          measures:
            "Figma draws the hosted panel without its sheet, so not how far its close is from the sheet's corner",
        },
      },
    ]),
  ),
  "RouteSummary End": { "in a sheet": OWN_CARD, "in a side panel": OWN_CARD },
};

/** From the middle of one layer to the middle of another, down the card. */
const level = (one, other) => middle(one) - middle(other);
/** The room a card leaves on each side of a layer, from inside its line. */
const roomIn = (variant, line, at) => ({
  start: at.x - line,
  end: variant.width - line - at.x - at.width,
  over: at.y - line,
  under: variant.height - line - at.y - at.height,
});
const offCentre = (variant, at) => at.x + at.width / 2 - variant.width / 2;
/** The way itself, RouteSummary's other layout (GAP-371). */
const ON_THE_WAY = "Layout=Navigation";
const ESTIMATE = "Layout=Estimate";
const onTheWay = (words, more = {}) => ({
  set: "RouteSummary",
  v: ON_THE_WAY,
  words,
  ...more,
});
const NO_SYMBOL = "Figma's card always has its symbol";
const ONE_LINE_OF_TWO =
  "Figma's step always has its distance, which a design clears";
const NO_CHANGE = "Figma's itinerary has no button to change where it starts";
const CHOSEN_OR_NOT =
  "Figma draws the route that cannot be taken once, not chosen";
const NOTICE = "Figma's panel draws no notice; Notice is a set of its own";
const NO_DISABLED_FIELD = "Figma draws no location field that is disabled";
const NO_CHANGE_PLACE =
  "Figma draws a chosen place with Clear location, not with Change";
const CLOSED_LIST = "Figma draws the field with its list closed";
const SHORT_TALK = "Figma's list is a short talk, all of it in sight";
const NO_STARS =
  "Figma's card has no state with stars chosen and nothing sent; Submitting has them";
const ONE_INK = "Figma's step writes its words in one language and one ink";
const summary = (row, v, on) => ({
  set: "RouteSummary",
  v: `State=${v}, ${ESTIMATE}`,
  ...(on ? { on } : {}),
  box: [],
  words: ["ETA Text"],
  mark: ["Transport Mode Slot", "Icon"],
  measures: ({ box }) => ({
    symbol: box(["Transport Mode Slot", "Icon"]).x - 1,
    words: box(["Summary Copy"]).x - 1,
    level: level(box(["Transport Mode Slot", "Icon"]), box(["Summary Copy"])),
  }),
});
const railMiddle = (variant, at) => middle(at) - variant.height / 2;
/** A layer of the rail, the plain one's or the one's that draws a route. */
const rail = (v, step, more = {}) => ({
  set: "RouteProgressRail",
  v: `Content=${v}`,
  box: [step],
  measures: ({ box, variant }) => {
    const at = box([step]);
    return {
      start: at.x,
      end: variant.width - at.x - at.width,
      level: railMiddle(variant, at),
    };
  },
  ...more,
});
const PLAIN_RAIL = "Start|Midway|Arriving|Unknown|Waypoints";
const LEG_RAIL =
  "ActiveLeg|WalkingWithinLeg|AtTransition|AfterTransition|RoutePositionUnknown|ThemeRoute|GuidancePaused|LiveStart|NextWaypointAndPoints|StepFree";
const VISITOR =
  "WalkingWithinLeg|AtTransition|AfterTransition|ThemeRoute|GuidancePaused|LiveStart|NextWaypointAndPoints";
const NEXT_STOP =
  "ActiveLeg|WalkingWithinLeg|AtTransition|RoutePositionUnknown|ThemeRoute|GuidancePaused|LiveStart|NextWaypointAndPoints|StepFree";
const step = (current) => ({
  set: "Itinerary",
  v: "Content=Default|StepMetrics",
  where: (node, axes) =>
    (node.name === (axes.Content === "Default" ? "Step 2" : "Step 1")) ===
    current,
});
const itinerary = (current) => {
  const { set, v, where } = step(current);
  const inStep = (node, axes) => {
    let at = node;
    while (at && !/^Step \d$/.test(at.name)) at = at.parent;
    return where(at, axes);
  };
  return {
    set,
    v,
    words: [/^Step \d$/, "Instruction Text"],
    whereWords: inStep,
    mark: [/^Step \d$/, "Step Mark", "Icon"],
    whereMark: inStep,
    measures: ({ boxes }) => {
      const steps = boxes([/^Step \d$/]);
      const copies = boxes([/^Step \d$/, "Step Copy"]);
      const marks = boxes([/^Step \d$/, "Step Mark", "Icon"]);
      return {
        words: copies.map((copy) => copy.x),
        between: steps.slice(1).map((at, index) => under(steps[index], at)),
        over: marks.map((mark, index) => mark.y - steps[index].y),
      };
    },
  };
};
const itineraryWords = (words) => ({
  set: "Itinerary",
  v: "",
  words: [words],
  measures: ({ box }) => ({ words: box([words]).x }),
});
const manoeuvre = (state, appearance) => {
  const line = appearance === "Background" ? 1 : 0;
  const open = state === "Open";
  return {
    set: "ManoeuvreCard",
    v: `State=${state}, Appearance=${appearance}`,
    box: [],
    words: open
      ? ["Itinerary", /^Step [2-9]$/, "Instruction Text"]
      : ["Manoeuvre Instruction"],
    // The current step is in the theme's colour on the surface.
    mark: open
      ? ["Itinerary", /^Step [2-9]$/, "Step Mark", "Icon"]
      : ["Manoeuvre Mark", "Icon"],
    measures: ({ box, variant }) => {
      const first = box([open ? "Itinerary" : "Instruction Row"]);
      return {
        over: first.y - line,
        start: first.x - line,
        ...(open
          ? {}
          : {
              between: beside(box(["Manoeuvre Mark"]), box(["Manoeuvre Copy"])),
              foot: roomIn(variant, line, first).under,
            }),
      };
    },
  };
};
const grip = (v) => ({
  set: "ManoeuvreCard",
  v,
  box: ["Grab Bar", "Grip"],
  measures: ({ box, variant }) => {
    const at = box(["Grab Bar", "Grip"]);
    return {
      under: roomIn(variant, /Background/.test(v) ? 1 : 0, at).under,
      offCentre: offCentre(variant, at),
    };
  },
});
const directionStep = () => ({
  set: "DirectionStep",
  v: "",
  box: [],
  words: ["Instruction Text"],
  mark: ["Direction Icon", "Icon"],
  measures: ({ box }) => ({
    symbol: box(["Direction Icon", "Icon"]).x - 1,
    words: box(["Direction Copy"]).x - 1,
    level: level(box(["Direction Icon", "Icon"]), box(["Direction Copy"])),
  }),
});
const option = (state) => ({
  set: "RouteOptionCard",
  v: `State=${state}`,
  box: [],
  tint: ["Selection Tint"],
  words: ["Option Label Text"],
  mark: ["Mode Icon Slot", "Icon"],
  measures: ({ box }) => {
    const mark = box(["Mode Icon Slot", "Icon"]);
    const words = box(["Option Label Text"]);
    return {
      // The line's second pixel is inside the first (chosen).
      start: mark.x - 1,
      over: words.y - 1,
      between: beside(mark, words),
    };
  },
});
const optionWords = (state, words, { row = {} } = {}) => ({
  set: "RouteOptionCard",
  v: `State=${state}`,
  words: [words],
  measures: ({ box, variant }) => {
    const at = roomIn(variant, 1, box([words]));
    return {
      ...at,
      ...(words === "Warning Text"
        ? { over: under(box(["Option Copy"]), box(["Warning Text"])) }
        : {}),
      ...row,
    };
  },
});
const preview = (v, box, measures, more = {}) => ({
  set: "RoutePreviewPanel",
  v: v ? `Status=${v}` : "",
  box,
  measures,
  ...more,
});
const notReady = (states) =>
  preview(
    states,
    ["Continue Button"],
    ({ box, variant }) => ({
      after: beside(box(["Back Button"]), box(["Continue Button"])),
      end: roomIn(variant, 0, box(["Continue Button"])).end,
    }),
    { words: ["Continue Button", "Continue Button Label"] },
  );
const statusBox = (status) =>
  preview(
    status,
    ["Status Slot"],
    ({ box }) => {
      const slot = box(["Status Slot"]);
      const words = box(["Status Slot", "Status Slot Text"]);
      return {
        over: words.y - slot.y - 1,
        offCentre: words.x + words.width / 2 - slot.x - slot.width / 2,
      };
    },
    { words: ["Status Slot", "Status Slot Text"] },
  );
const location = (state, box, words, measures, more = {}) => ({
  set: "RouteLocationField",
  v: `State=${state}`,
  box,
  words,
  measures,
  ...more,
});
const FIELD_LABEL = ["Header", "Field Label"];
const clearSearch = ({ box }) => {
  const button = box(["Header", "Clear Search Button"]);
  const field = box(["Search"]);
  return {
    end: field.x + field.width - button.x - button.width,
    level: level(box(FIELD_LABEL), button),
  };
};
/** The label beside it: the field is where it is with nothing there. */
const labelBeside = ({ box }) => ({
  under: under(box(FIELD_LABEL), box(["Search"])),
  level: level(box(FIELD_LABEL), box(["Header", "Clear Search Button"])),
});
const setup = (state, more) => ({
  set: "RouteSetupPanel",
  v: `State=${state}, Presentation=Standalone`,
  ...more,
});
const inCard =
  (step) =>
  ({ box, variant }) => {
    const at = box(step);
    const room = roomIn(variant, 1, at);
    // What it stands under is the row's own.
    delete room.over;
    return room;
  };
const setupContinue = (state) =>
  setup(state, {
    box: ["Continue Button"],
    words: ["Continue Button", "Label Text"],
    measures: ({ box, variant }) => ({
      ...inCard(["Continue Button"])({ box, variant }),
      over: under(box(["Locations"]), box(["Continue Button"])),
    }),
  });
const arrival = (words, measures, more = {}) => ({
  set: "ArrivalPanel",
  v: "State=Default, Presentation=Standalone",
  words,
  measures,
  ...more,
});
const arrivalDone = (state) => ({
  set: "ArrivalPanel",
  v: `State=${state}, Presentation=Standalone`,
  box: ["Done Button"],
  words: ["Done Button", "Label Text"],
  measures: ({ box, variant }) => ({
    ...inCard(["Done Button"])({ box, variant }),
    over: under(box(["Metrics"]), box(["Done Button"])),
  }),
});
/** The row of fields a wayfinding card shows when it is asked for. */
const wayfinding = (steps, measures, more = {}) => ({
  set: "WayfindingCard",
  v: "Content=Titled",
  on: "Input Row",
  box: steps,
  measures,
  ...more,
});
const INPUTS = ["Wayfinding Inputs"];
const WAY_LINE = [...INPUTS, "Route Marks", "Route Line"];
const across = (one, other) =>
  one.x + one.width / 2 - other.x - other.width / 2;
const offLine =
  (steps) =>
  ({ boxes }) => ({
    offLine: boxes(steps).map((at) => across(at, boxes(WAY_LINE)[0])),
  });
const routing = (v, box, measures, more = {}) => ({
  set: "RoutingInputGroup",
  v: v ? `Content=${v}` : "",
  box,
  measures,
  ...more,
});
const POINT = /^Point Field Slot/;
/** The marks and the lines between them, from the start to the end. */
const railOf = (boxes) => boxes(["Route Marks", /Ring$|Line$|Pin$/]);
/** A mark's middle less its own field's, by its place on the route. */
const besideField = (boxes, step) => {
  const marks = railOf(boxes).filter(({ node }) => node.name !== "Route Line");
  const fields = boxes([POINT]);
  return boxes(step).map((at) =>
    level(at, fields[marks.findIndex((mark) => mark.y === at.y)]),
  );
};
const marksOffLine =
  (step) =>
  ({ boxes }) => {
    const [line] = boxes(["Route Marks", "Route Line"]);
    return {
      offLine: boxes(step).map((at) => across(at, line)),
      level: besideField(boxes, step),
    };
  };
const routeLine = (v) =>
  routing(v, ["Route Marks", "Route Line"], ({ boxes }) => {
    const marks = railOf(boxes);
    const lines = marks.filter(({ node }) => node.name === "Route Line");
    return {
      over: lines.map((line) => under(marks[marks.indexOf(line) - 1], line)),
      under: lines.map((line) => under(line, marks[marks.indexOf(line) + 1])),
    };
  });
const routePin = (v, more) =>
  routing(
    v,
    undefined,
    ({ box, boxes }) => ({
      ...more(box(["Route Marks", "Destination Pin"])),
      level: besideField(boxes, ["Route Marks", "Destination Pin"]),
    }),
    { mark: ["Route Marks", "Destination Pin"] },
  );
const feedbackSubmit = (state) => ({
  set: "FeedbackCard",
  v: `State=${state}`,
  box: ["Submit Button"],
  words: ["Submit Button", "Submit Button Label"],
  measures: ({ box, variant }) => ({
    ...roomIn(variant, 1, box(["Submit Button"])),
    over: under(box(["Comment Slot"]), box(["Submit Button"])),
  }),
});
const island = (state) => ({
  set: "DynamicIsland",
  v: `State=${state}`,
  box: [],
  skip: {
    words:
      "a slot of the island's holds its own name, in a placeholder's ink, or nothing",
    measures: "Figma draws the island by itself, not in a window",
  },
});
const AI_BUBBLE = ["Message Row", "Bubble"];
const aiMessage = (status, words, more = {}) => ({
  set: "AIMessage",
  v: `Status=${status}`,
  box: AI_BUBBLE,
  words: [...AI_BUBBLE, words],
  measures: ({ box }) => {
    const bubble = box(AI_BUBBLE);
    const at = box([...AI_BUBBLE, words]);
    return { start: bubble.x, words: at.x - bubble.x - 1 };
  },
  ...more,
});
const userMessage = {
  set: "UserMessage",
  v: "",
  box: ["Bubble"],
  words: ["Bubble", "Message Text"],
  measures: ({ box, variant }) => {
    const bubble = box(["Bubble"]);
    return {
      end: variant.width - bubble.x - bubble.width,
      words: box(["Bubble", "Message Text"]).x - bubble.x,
    };
  },
};
const inputField = (state, more = {}) => ({
  set: "AIInputBar",
  v: `State=${state}, VoiceState=Off|Idle|Unavailable|Error`,
  box: ["Field"],
  words: ["Field", / Text$/],
  measures: ({ box }) => {
    const field = box(["Field"]);
    return {
      over: field.y - 1,
      start: field.x,
      words: box(["Field", / Text$/]).x - field.x - 1,
    };
  },
  ...more,
});
const inputSend = (state) => ({
  set: "AIInputBar",
  v: `State=${state}`,
  box: ["Send"],
  mark: ["Send", "Icon"],
  measures: ({ box, boxes, variant }) => {
    const send = box(["Send"]);
    const before = boxes(["Voice Button"])[0] || box(["Field"]);
    return {
      end: variant.width - send.x - send.width,
      after: beside(before, send),
    };
  },
});
const microphone = (state, voice, mark = "Icon") => ({
  set: "AIInputBar",
  v: `State=${state}, VoiceState=${voice}`,
  box: ["Voice Button"],
  mark: ["Voice Button", mark],
  measures: ({ box }) => ({
    after: beside(box(["Field"]), box(["Voice Button"])),
  }),
});
const companion = (box, measures, more = {}) => ({
  set: "AICompanionPanel",
  v: "",
  box,
  measures,
  ...more,
});
const ROUTE_PARTS = {
  RouteSummary: {
    rest: summary("rest", "Active"),
    "no symbol": NO_SYMBOL,
    end: summary("end", "Active", "End Route"),
    start: summary("start", "Preview"),
    navigation: onTheWay(["Destination Text"], {
      box: [],
      measures: ({ box }) => ({ words: box(["Destination Text"]).x - 1 }),
    }),
  },
  "RouteSummary distance": {
    rest: {
      set: "RouteSummary",
      v: ESTIMATE,
      words: ["Distance Text"],
      measures: ({ box }) => ({
        under: under(box(["ETA Text"]), box(["Distance Text"])),
      }),
    },
    navigation: onTheWay(["Route Distance Text"], {
      measures: ({ box }) => ({
        after: beside(box(["Duration Text"]), box(["Route Distance Text"])),
      }),
    }),
  },
  "RouteSummary End": {
    end: {
      set: "RouteSummary",
      v: `State=Active, ${ESTIMATE}`,
      on: "End Route",
      box: ["End Route Button"],
      mark: ["End Route Button", "Icon"],
      measures: ({ box, variant }) =>
        roomIn(variant, 1, box(["End Route Button"])),
    },
    navigation: onTheWay(["End Route Button Label"], {
      on: "End Route",
      box: ["End Route Button"],
      measures: ({ box, variant }) => ({
        ...roomIn(variant, 1, box(["End Route Button"])),
        level: level(box(["End Route Button"]), box(["Destination Text"])),
      }),
    }),
  },
  "RouteSummary Start": {
    start: {
      set: "RouteSummary",
      v: "State=Preview",
      box: ["Start Navigation Button"],
      words: ["Start Navigation Button Label"],
      mark: ["Start Navigation Button Icon"],
      measures: ({ box, variant }) => ({
        ...roomIn(variant, 1, box(["Start Navigation Button"])),
        over: under(box(["Summary Row"]), box(["Start Navigation Button"])),
        between: beside(
          box(["Start Navigation Button Icon"]),
          box(["Start Navigation Button Label"]),
        ),
      }),
    },
  },
  "RouteSummary place": { navigation: onTheWay(["Location Text"]) },
  "RouteSummary arrival": {
    navigation: onTheWay(["Arrival Text"], {
      measures: ({ box, variant }) => ({
        end: roomIn(variant, 1, box(["Arrival Text"])).end,
      }),
    }),
  },
  RouteProgressRail: {
    rest: {
      set: "RouteProgressRail",
      v: `Content=${PLAIN_RAIL}`,
      box: [],
    },
  },
  "RouteProgressRail bar": { rest: rail(PLAIN_RAIL, "Track") },
  "RouteProgressRail travelled": { done: rail("Waypoints", "Completed Track") },
  "RouteProgressRail start": {
    rest: rail("Start|Midway|Arriving|Waypoints", "Start Dot"),
    "no position": rail("Unknown", "Start Dot"),
  },
  "RouteProgressRail end": { rest: rail(PLAIN_RAIL, "End Dot") },
  "RouteProgressRail stop": {
    rest: rail("Waypoints", /^Waypoint \d$/, {
      mark: [/^Waypoint \d$/, "Icon"],
    }),
  },
  "RouteProgressRail disc": {
    rest: rail("Start|Midway|Arriving|Waypoints", "Progress Disc", {
      mark: ["Progress Disc", "Icon"],
    }),
  },
  "RouteProgressRail route": {
    rest: { set: "RouteProgressRail", v: `Content=${LEG_RAIL}`, box: [] },
  },
  "RouteProgressRail route bar": { rest: rail(LEG_RAIL, "Track") },
  "RouteProgressRail route leg": { rest: rail("ThemeRoute", "Active Leg") },
  "RouteProgressRail route end": {
    rest: rail(LEG_RAIL, /^(Start|End) Endpoint$/),
  },
  "RouteProgressRail route point": {
    rest: rail("NextWaypointAndPoints|StepFree", /^Waypoint Point \d$/),
  },
  "RouteProgressRail route stop": {
    rest: rail(NEXT_STOP, "Next Waypoint", { mark: ["Next Waypoint", "Icon"] }),
    still: rail("ActiveLeg", "Next Waypoint", {
      mark: ["Next Waypoint", "Icon"],
    }),
  },
  "RouteProgressRail route visitor": {
    rest: rail(VISITOR, "Location Marker", {
      mark: ["Location Marker", "Icon"],
    }),
    wheelchair: rail("StepFree", "Location Marker", {
      mark: ["Location Marker", "Icon"],
    }),
  },
  Itinerary: { rest: itinerary(false) },
  "Itinerary current step": { rest: itinerary(true) },
  "Itinerary caption": {
    rest: itineraryWords(/^(Origin|Destination) Label$/),
  },
  "Itinerary origin": { rest: itineraryWords("Origin Text") },
  "Itinerary destination": { rest: itineraryWords("Destination Text") },
  "Itinerary distance": {
    rest: {
      set: "Itinerary",
      v: "Content=StepMetrics",
      words: ["Metrics Text"],
      measures: ({ boxes }) => ({
        under: boxes(["Metrics Text"]).map((at) =>
          under(boxOf(null, at.node.parent.children[0]), boxOf(null, at.node)),
        ),
      }),
    },
  },
  "Itinerary Change": { rest: NO_CHANGE },
  ManoeuvreCard: {
    large: manoeuvre("Closed", "Theme"),
    "large, on the surface": manoeuvre("Closed", "Background"),
    compact: NARROW,
    open: manoeuvre("Open", "Theme"),
    "open, on the surface": manoeuvre("Open", "Background"),
  },
  "ManoeuvreCard detail": {
    ...Object.fromEntries(
      [
        ["large", "Theme"],
        ["large, on the surface", "Background"],
      ].map(([row, appearance]) => [
        row,
        {
          set: "ManoeuvreCard",
          v: `State=Closed, Appearance=${appearance}`,
          words: ["Manoeuvre Detail"],
          measures: ({ box }) => ({
            under: under(
              box(["Manoeuvre Instruction"]),
              box(["Manoeuvre Detail"]),
            ),
          }),
        },
      ]),
    ),
    compact: NARROW,
  },
  "ManoeuvreCard grip": {
    large: grip("State=Closed, Appearance=Theme"),
    "large, on the surface": grip("State=Closed|Open, Appearance=Background"),
    open: grip("State=Open, Appearance=Theme"),
  },
  DirectionStep: { rest: directionStep(), "one line": ONE_LINE_OF_TWO },
  "DirectionStep distance": {
    rest: {
      set: "DirectionStep",
      v: "",
      words: ["Direction Meta", / Text$/],
      measures: ({ box }) => ({
        under: under(box(["Instruction Text"]), box(["Direction Meta"])),
      }),
    },
  },
  RouteOptionCard: {
    rest: option("Default"),
    chosen: option("Selected"),
    unavailable: option("Unavailable"),
    "chosen, unavailable": CHOSEN_OR_NOT,
  },
  "RouteOptionCard time": {
    rest: optionWords("Default", "Option Duration Text"),
    chosen: optionWords("Selected", "Option Duration Text"),
    "chosen, unavailable": CHOSEN_OR_NOT,
  },
  "RouteOptionCard distance": {
    rest: optionWords("Default", "Option Meta Text"),
    chosen: optionWords("Selected", "Option Meta Text"),
    "chosen, unavailable": CHOSEN_OR_NOT,
  },
  "RouteOptionCard warning": {
    warning: optionWords("Warning", "Warning Text"),
    "warning, unavailable":
      "Figma draws the route that cannot be taken once, with no warning",
  },
  RoutePreviewPanel: {
    rest: preview(
      "",
      [],
      ({ box }) => ({ words: box(["Destination Text"]).x }),
      {
        words: ["Panel Header", "Destination Text"],
      },
    ),
  },
  "RoutePreviewPanel caption": {
    rest: preview(
      "",
      undefined,
      ({ box, variant }) => ({
        ...roomIn(variant, 0, box(["Destination Caption"])),
        between: under(box(["Destination Caption"]), box(["Destination Text"])),
      }),
      { words: ["Panel Header", "Destination Caption"] },
    ),
  },
  "RoutePreviewPanel line": {
    rest: preview(
      "",
      ["Panel Header Line"],
      ({ box }) => ({
        under: under(box(["Destination Text"]), box(["Panel Header Line"])),
      }),
      { edgeOf: ["Panel Header Line"] },
    ),
    "over the foot": preview("", ["Panel Actions Line"], undefined, {
      edgeOf: ["Panel Actions Line"],
    }),
  },
  "RoutePreviewPanel option": {
    rest: preview("Ready", [/Option Slot$/], ({ boxes }) => {
      const options = boxes([/Option Slot$/]);
      const [line] = boxes(["Panel Header Line"]);
      return {
        start: options[0].x,
        over: under(line, options[0]),
        between: options
          .slice(1)
          .map((at, index) => beside(options[index], at)),
      };
    }),
  },
  "RoutePreviewPanel count": {
    rest: preview(
      "Ready",
      undefined,
      ({ box }) => ({ start: box(["Status Text"]).x }),
      { words: ["Status Text"] },
    ),
  },
  "RoutePreviewPanel notice": { rest: NOTICE },
  "RoutePreviewPanel status": {
    waiting: statusBox("Calculating"),
    failed: statusBox("Error"),
    "no route": statusBox("NoRoute"),
  },
  "RoutePreviewPanel Back": {
    rest: preview(
      "",
      ["Back Button"],
      ({ box, variant }) => ({
        ...roomIn(variant, 0, box(["Back Button"])),
        over: under(box(["Panel Actions Line"]), box(["Back Button"])),
      }),
      { mark: ["Back Button", "Back Button Icon"] },
    ),
  },
  "RoutePreviewPanel Continue": {
    rest: notReady("Ready"),
    waiting: notReady("Calculating"),
    failed: notReady("Error|NoRoute"),
    "none chosen": notReady("Idle"),
  },
  "RouteLocationField label": {
    rest: location("Search", undefined, FIELD_LABEL, ({ box }) => ({
      under: under(box(FIELD_LABEL), box(["Search"])),
    })),
    query: location("Loading|Empty", undefined, FIELD_LABEL, labelBeside),
    failed: location("Error", undefined, FIELD_LABEL, labelBeside),
    disabled: NO_DISABLED_FIELD,
  },
  "RouteLocationField field": {
    rest: location("Search|Loading|Empty", ["Search", "Combobox Field"]),
    failed: location("Error", ["Search", "Combobox Field"]),
  },
  "RouteLocationField Clear search": {
    query: location(
      "Loading|Empty|Error",
      ["Header", "Clear Search Button"],
      ["Header", "Clear Search Button", "Label Text"],
      clearSearch,
    ),
  },
  "RouteLocationField message": {
    failed: location("Error", undefined, ["Search", "Helper Text"]),
  },
  "RouteLocationField place": {
    "chosen, clear": location(
      "Resolved",
      [],
      ["Place", "Location Name"],
      ({ box }) => ({ words: box(["Place", "Location Name"]).x - 1 }),
    ),
    "chosen, change": NO_CHANGE_PLACE,
    "chosen, disabled": NO_DISABLED_FIELD,
  },
  "RouteLocationField place label": {
    "chosen, clear": location(
      "Resolved",
      undefined,
      FIELD_LABEL,
      ({ box }) => ({
        start: box(FIELD_LABEL).x - 1,
      }),
    ),
    "chosen, change": NO_CHANGE_PLACE,
  },
  "RouteLocationField place description": {
    "chosen, clear": location(
      "Resolved",
      undefined,
      ["Place", "Location Description"],
      ({ box }) => ({
        under: under(
          box(["Place", "Location Name"]),
          box(["Place", "Location Description"]),
        ),
      }),
    ),
  },
  "RouteLocationField Clear": {
    "chosen, clear": location(
      "Resolved",
      ["Header", "Clear Location Button"],
      ["Header", "Clear Location Button", "Label Text"],
      ({ box, variant }) => ({
        ...roomIn(variant, 1, box(["Header", "Clear Location Button"])),
        level: level(
          box(["Header", "Clear Location Button"]),
          box(FIELD_LABEL),
        ),
      }),
    ),
    "chosen, disabled": NO_DISABLED_FIELD,
  },
  "RouteLocationField Change": { "chosen, change": NO_CHANGE_PLACE },
  "RouteLocationField list action": { open: CLOSED_LIST },
  "RouteLocationField list line": { open: CLOSED_LIST },
  RouteSetupPanel: {
    rest: setup("Incomplete|Ready|Pending", {
      box: [],
      words: ["Header", "Panel Title"],
      measures: ({ box }) => ({ words: box(["Header", "Panel Title"]).x - 1 }),
    }),
  },
  "RouteSetupPanel description": {
    rest: setup("Incomplete|Ready|Pending", {
      skip: {
        "measures.over":
          "the library draws it under the close until its next Update",
      },
      words: ["Panel Description"],
      measures: inCard(["Panel Description"]),
    }),
  },
  "RouteSetupPanel close": {
    rest: setup("Incomplete|Ready|Pending", {
      box: ["Header", "Close Button"],
      mark: ["Header", "Close Button", "Close Button Icon"],
      measures: ({ box, variant }) => ({
        ...roomIn(variant, 1, box(["Header", "Close Button"])),
        level: level(
          box(["Header", "Close Button"]),
          box(["Header", "Panel Title"]),
        ),
      }),
    }),
  },
  "RouteSetupPanel Continue": {
    rest: setupContinue("Ready"),
    "not ready": setupContinue("Incomplete"),
    waiting: setupContinue("Pending"),
  },
  ArrivalPanel: {
    rest: arrival(
      ["Arrival Title"],
      ({ box }) => ({
        over: box(["Arrival Title"]).y - 1,
        words: box(["Arrival Title"]).x - 1,
      }),
      { box: [] },
    ),
  },
  "ArrivalPanel destination": {
    rest: arrival(["Destination Name"], ({ box }) => ({
      over: under(box(["Arrival Title"]), box(["Destination"])),
    })),
  },
  "ArrivalPanel place": {
    rest: arrival(["Destination Location"], ({ box }) => ({
      under: under(box(["Destination Name"]), box(["Destination Location"])),
    })),
  },
  "ArrivalPanel message": {
    rest: arrival(["Arrival Message"], ({ box }) => ({
      over: under(box(["Destination"]), box(["Arrival Message"])),
    })),
  },
  "ArrivalPanel fact": {
    rest: arrival([/^(Duration|Distance) Value$/], ({ box }) => ({
      under: [
        under(box(["Duration Label"]), box(["Duration Value"])),
        under(box(["Distance Label"]), box(["Distance Value"])),
      ],
      between: beside(
        box(["Metrics", "Duration"]),
        box(["Metrics", "Distance"]),
      ),
    })),
  },
  "ArrivalPanel fact label": {
    rest: arrival([/^(Duration|Distance) Label$/], ({ box }) => ({
      over: under(box(["Arrival Message"]), box(["Metrics"])),
    })),
  },
  "ArrivalPanel Done": {
    rest: arrivalDone("Default"),
    waiting: arrivalDone("Pending"),
  },
  WayfindingCard: {
    rest: {
      set: "WayfindingCard",
      v: "Content=Titled",
      box: [],
      words: ["Title Text"],
      measures: ({ box }) => ({ words: box(["Title Text"]).x - 1 }),
    },
    "no close": {
      set: "WayfindingCard",
      v: "Content=Basic",
      box: [],
      skip: { words: "Figma's card with no Close has no title either" },
      measures: ({ box }) => ({
        over: box(["Content Slot"]).y - 1,
        words: box(["Content Slot"]).x - 1,
      }),
    },
  },
  "WayfindingCard close": {
    rest: {
      set: "WayfindingCard",
      v: "Content=Titled",
      box: ["Close Action"],
      mark: ["Close Action", "Icon"],
      measures: ({ box, variant }) => ({
        ...roomIn(variant, 1, box(["Close Action"])),
        level: level(box(["Close Action"]), box(["Title Text"])),
      }),
    },
  },
  "WayfindingCard field": {
    rest: wayfinding(
      [...INPUTS, /^(Origin|Destination) Field$/],
      ({ boxes, variant }) => {
        const fields = boxes([...INPUTS, /^(Origin|Destination) Field$/]);
        return {
          end: fields.map((at) => roomIn(variant, 1, at).end),
          between: under(fields[0], fields[1]),
          words: boxes([...INPUTS, /^(Origin|Destination) Field Text$/]).map(
            (at, index) => at.x - fields[index].x,
          ),
        };
      },
      {
        words: [...INPUTS, /^(Origin|Destination) Field Text$/],
        wash: [...INPUTS, /^(Origin|Destination) Field Wash$/],
      },
    ),
  },
  "WayfindingCard swap": {
    rest: wayfinding(
      [...INPUTS, "Swap Button"],
      ({ box, boxes }) => {
        const swap = box([...INPUTS, "Swap Button"]);
        const fields = boxes([...INPUTS, /^(Origin|Destination) Field$/]);
        const last = fields[1];
        return {
          end: last.x + last.width - swap.x - swap.width,
          level: middle(swap) - (fields[0].y + last.y + last.height) / 2,
        };
      },
      { mark: [...INPUTS, "Swap Button", "Swap Button Icon"] },
    ),
  },
  "WayfindingCard start": {
    rest: wayfinding(
      [...INPUTS, "Route Marks", "Start Ring"],
      offLine([...INPUTS, "Route Marks", "Start Ring"]),
    ),
  },
  "WayfindingCard line": { rest: wayfinding(WAY_LINE, offLine(WAY_LINE)) },
  "WayfindingCard pin": {
    rest: wayfinding(
      undefined,
      ({ box }) => {
        const pin = box([...INPUTS, "Route Marks", "Destination Pin"]);
        return {
          offLine: across(pin, box(WAY_LINE)),
          start: pin.x - 1,
          between: beside(pin, box([...INPUTS, "Origin Field"])),
        };
      },
      { mark: [...INPUTS, "Route Marks", "Destination Pin"] },
    ),
  },
  RoutingInputGroup: {
    rest: routing("TwoPoints", []),
    "three points": routing("ThreePoints", []),
  },
  "RoutingInputGroup field": {
    rest: routing(
      "",
      [POINT],
      ({ boxes, box }) => {
        const fields = boxes([POINT]);
        const rows = boxes([
          "Point Fields",
          /^(Point Field Slot|Stop Row)/,
        ]).filter(({ node }) => node.parent.name === "Point Fields");
        return {
          over: fields[0].y - 1,
          after: beside(box(["Route Marks"]), fields[0]),
          // From row to row: a stop's is as tall as its remove.
          between: rows.slice(1).map((at, index) => under(rows[index], at)),
          words: boxes([POINT, / Text$/]).map(
            (at, index) => at.x - fields[index].x,
          ),
        };
      },
      { words: [POINT, / Text$/] },
    ),
  },
  "RoutingInputGroup start": {
    rest: routing(
      "",
      ["Route Marks", "Start Ring"],
      marksOffLine(["Route Marks", "Start Ring"]),
      { wash: ["Route Marks", "Start Ring", "Start Ring Wash"] },
    ),
  },
  "RoutingInputGroup stop": {
    "three points": routing(
      "ThreePoints",
      ["Route Marks", "Stop Ring"],
      marksOffLine(["Route Marks", "Stop Ring"]),
    ),
  },
  "RoutingInputGroup line": {
    rest: routeLine("TwoPoints"),
    "three points": routeLine("ThreePoints"),
  },
  "RoutingInputGroup pin": {
    rest: routePin("TwoPoints", (pin) => ({ start: pin.x - 1 })),
    "three points": routePin("ThreePoints", () => ({})),
  },
  "RoutingInputGroup swap": {
    rest: routing(
      "TwoPoints",
      ["Swap Button"],
      ({ box, variant }) => ({
        end: roomIn(variant, 1, box(["Swap Button"])).end,
        offMiddle: level(box(["Swap Button"]), box(["Point Fields"])),
      }),
      { mark: ["Swap Button", "Swap Button Icon"] },
    ),
  },
  "RoutingInputGroup add": Object.fromEntries(
    [
      ["rest", "TwoPoints"],
      ["three points", "ThreePoints"],
    ].map(([row, v]) => [
      row,
      routing(
        v,
        ["Add Button"],
        ({ box, variant }) => ({
          end: roomIn(variant, 1, box(["Add Button"])).end,
        }),
        { mark: ["Add Button", "Add Button Icon"] },
      ),
    ]),
  ),
  "RoutingInputGroup remove": {
    "three points": routing(
      "ThreePoints",
      ["Remove Stop Button"],
      ({ box }) => ({
        after: beside(box(["Point Field Slot 2"]), box(["Remove Stop Button"])),
        level: level(box(["Point Field Slot 2"]), box(["Remove Stop Button"])),
      }),
      { mark: ["Remove Stop Button", "Remove Stop Button Icon"] },
    ),
  },
  FeedbackCard: {
    rest: {
      set: "FeedbackCard",
      v: "State=Default|Submitting",
      box: [],
      words: ["Title Text"],
      measures: ({ box, variant }) => ({
        over: box(["Title Text"]).y - 1,
        offCentre: offCentre(variant, box(["Title Text"])),
      }),
    },
  },
  "FeedbackCard question": {
    rest: {
      set: "FeedbackCard",
      v: "State=Default|Submitting",
      words: ["Description Text"],
      measures: ({ box, variant }) => ({
        under: under(box(["Title Text"]), box(["Description Text"])),
        offCentre: offCentre(variant, box(["Description Text"])),
      }),
    },
  },
  "FeedbackCard stars": {
    rest: {
      set: "FeedbackCard",
      v: "State=Default|Submitting",
      measures: ({ box, variant }) => ({
        over: under(box(["Description Text"]), box(["Rating Slot"])),
        under: under(box(["Rating Slot"]), box(["Comment Slot"])),
        offCentre: offCentre(variant, box(["Rating Slot"])),
      }),
    },
  },
  "FeedbackCard comment": {
    rest: {
      set: "FeedbackCard",
      v: "State=Default|Submitting",
      box: ["Comment Slot"],
      skip: { words: PLACEHOLDER },
      measures: ({ box, variant }) => roomIn(variant, 1, box(["Comment Slot"])),
    },
  },
  "FeedbackCard Submit": {
    rest: feedbackSubmit("Default"),
    rated: NO_STARS,
    waiting: feedbackSubmit("Submitting"),
  },
  "FeedbackCard thanks": {
    sent: {
      set: "FeedbackCard",
      v: "State=Success",
      box: [],
      words: ["Success Text"],
      measures: ({ box, variant }) => ({
        offCentre: offCentre(variant, box(["Success Text"])),
      }),
    },
  },
  "FeedbackCard thanks mark": {
    sent: {
      set: "FeedbackCard",
      v: "State=Success",
      box: ["Success Mark"],
      wash: ["Success Mark", "Success Mark Fill"],
      mark: ["Success Mark", "Icon"],
      measures: ({ box }) => ({
        over: box(["Success Mark"]).y - 1,
        under: under(box(["Success Mark"]), box(["Success Text"])),
      }),
    },
  },
  DynamicIsland: {
    compact: island("Compact"),
    minimal: island("Minimal"),
    expanded: island("Expanded"),
  },
  AIMessage: {
    rest: aiMessage("Complete", "Message Text"),
    failed: aiMessage("TimedOut", "Timed Out Text"),
    waiting: aiMessage("Streaming", "Activity Text"),
    long: aiMessage("Complete", "Message Text", { share: true }),
  },
  UserMessage: {
    rest: userMessage,
    long: { ...userMessage, share: true },
  },
  AIInputBar: {
    rest: {
      set: "AIInputBar",
      v: "",
      box: [],
      sides: "top",
    },
  },
  "AIInputBar field": {
    rest: inputField("Empty"),
    written: inputField("Filled"),
    disabled: inputField("Disabled"),
  },
  "AIInputBar send": {
    rest: inputSend("Empty"),
    written: inputSend("Filled"),
    disabled: inputSend("Disabled"),
  },
  "AIInputBar microphone": {
    rest: microphone("Empty|Filled", "Idle"),
    connecting: microphone(
      "Empty|Filled|Disabled",
      "Connecting",
      "Loading Arc",
    ),
    listening: microphone("Empty|Filled|Disabled", "Listening"),
    speaking: microphone("Empty|Filled|Disabled", "Speaking"),
    unavailable: microphone("Empty|Filled", "Unavailable"),
    failed: microphone("Empty|Filled", "Error"),
    disabled: microphone("Disabled", "Idle|Unavailable|Error"),
  },
  AICompanionPanel: {
    rest: companion(
      [],
      ({ box }) => ({
        over: box(["Header", "Close"]).y,
        words: box(["Header", "Title Text"]).x,
      }),
      // A side panel's header is another look: GAP-506, below.
      { v: "Header=Default", words: ["Header", "Title Text"] },
    ),
  },
  "AICompanionPanel line": {
    rest: companion(
      ["Header"],
      ({ box }) => ({
        under:
          under(box(["Header", "Close"]), box(["Header"])) +
          box(["Header"]).height -
          1,
      }),
      { v: "Header=Default", sides: "bottom" },
    ),
    "under the banner": companion(
      ["Banner"],
      ({ variant }) => {
        const banner = layersAt(variant, ["Banner"], true)[0];
        return {
          over: shownNumber(banner, "paddingTop"),
          under: shownNumber(banner, "paddingBottom"),
        };
      },
      { sides: "bottom", hidden: true },
    ),
  },
  "AICompanionPanel mark": {
    rest: companion(
      ["Header", "Mark"],
      ({ box }) => ({
        start: box(["Header", "Mark"]).x,
        level: level(box(["Header", "Mark"]), box(["Header", "Title Text"])),
      }),
      { v: "Header=Default", mark: ["Header", "Mark", "Icon"] },
    ),
  },
  "AICompanionPanel close": {
    rest: companion(
      ["Header", "Close"],
      ({ box, variant }) => ({
        end: roomIn(variant, 0, box(["Header", "Close"])).end,
        level: level(box(["Header", "Close"]), box(["Header", "Title Text"])),
      }),
      { mark: ["Header", "Close", "Icon"] },
    ),
  },
  AIMessageList: {
    rest: {
      set: "AIMessageList",
      v: "",
      measures: ({ boxes }) => {
        const turns = boxes([/^Turn \d$/]);
        return {
          start: turns.map((turn) => turn.x),
          over: turns[0].y,
          between: turns
            .slice(1)
            .map((turn, index) => under(turns[index], turn)),
        };
      },
    },
  },
  "AIMessageList jump": { rest: SHORT_TALK, news: SHORT_TALK },
  "AIMessageList jump dot": { news: SHORT_TALK },
  AISearchButton: Object.fromEntries(
    [
      ["rest", "Default"],
      ["disabled", "Disabled"],
    ].map(([row, state]) => [
      row,
      {
        set: "AISearchButton",
        v: `State=${state}`,
        box: [],
        mark: ["Icon"],
      },
    ]),
  ),
  "AISearchButton disc": Object.fromEntries(
    [
      ["rest", "Default"],
      ["disabled", "Disabled"],
    ].map(([row, state]) => [
      row,
      { set: "AISearchButton", v: `State=${state}`, box: ["Disc"] },
    ]),
  ),
  "AISearchButton ring": {
    disabled: { set: "AISearchButton", v: "State=Disabled", box: ["Ring"] },
  },
};

// The texts. `at` is a layer in every variant of a set, or in those of `v`.
// A number that sits in a box of its own height has no line to hold.
// A text a property hides until it is asked for is held too.
const at = (set, words, v = "", more = {}) => ({
  set,
  words,
  v,
  hidden: true,
  ...more,
});
const inBox = { noLine: true };
const NEWER = { held: "places.json has the newer size" };
const TEXT = {
  Button: {
    label: at("Button", ["Label Text"], "Size=Default|Small|Large"),
  },
  IconButton: {
    counter: at("IconButton", ["Counter", "Counter Text"], "", { ...inBox }),
  },
  SplitButton: { label: at("SplitButton", ["Main Action", "Label Text"]) },
  ToggleButton: { label: at("ToggleButton", ["Label Text"]) },
  SegmentedControl: {
    label: "Figma's SegmentedControl has no label of its own",
    segment: at(
      "SegmentedControl",
      [/^Segment \d$/, /^Item \d Text$/],
      "Size=Default|Large",
    ),
    "segment small": at(
      "SegmentedControl",
      [/^Segment \d$/, /^Item \d Text$/],
      "Size=Small",
    ),
    message: [
      at("SegmentedControl", ["Mixed Text"], "State=Mixed"),
      at("SegmentedControl", ["Error Text"], "State=Error"),
    ],
  },
  Chip: {
    label: at("Chip", ["Label Text"], "Size=Default|Large"),
    "label small": at("Chip", ["Label Text"], "Size=Small"),
  },
  Tag: { label: at("Tag", ["Label Text"]) },
  Badge: {
    label: at("Badge", ["Label Text"], "Size=Default|Small|Large"),
    counter: at("Badge", ["Counter", "Counter Text"], "Counter=True", inBox),
  },
  Counter: {
    number: at("Counter", ["Counter Text"], "Size=Default", inBox),
    "number small": at("Counter", ["Counter Text"], "Size=Small", inBox),
  },
  Kbd: {
    key: at("Kbd", [/^(Key|Modifier) Text$/]),
    plus: at("Kbd", ["Plus"], "Keys=Combination"),
  },
  Link: { label: { held: "small-parts.json, Link" } },
  Avatar: {
    initials: at("Avatar", ["Fallback"], "Content=Fallback, Size=Default"),
    "initials small": at("Avatar", ["Fallback"], "Content=Fallback, Size=Sm"),
  },
  Progress: {
    "ring label": at("Progress", ["Dial", "Label"], "Shape=Circular", {
      // A finished ring draws its check.
      some: true,
    }),
  },
  Heading: {
    ...Object.fromEntries(
      [1, 2, 3, 4, 5, 6].map((level) => [
        level,
        at("Heading", ["Heading Text"], `Level=H${level}`),
      ]),
    ),
    display: "Figma's Heading stops at H1; Text has the display size",
  },
  Text: Object.fromEntries(
    [
      ["2xl", "2XLarge"],
      ["xl", "XLarge"],
      ["base", "Base"],
      ["sm", "Small"],
      ["xs", "XS"],
    ].map(([row, size]) => [
      row,
      at("Text", ["Text"], `Size=${size}, Weight=Normal`),
    ]),
  ),
  Label: { label: at("Label", ["Label Text"]) },
  Card: {
    title: at("Card", ["Title Text"], "Content=Header|Full, TitleSize=Large"),
    "title medium": at("Card", ["Title Text"], "TitleSize=Medium"),
    "title small": at("Card", ["Title Text"], "TitleSize=Small"),
    description: at("Card", ["Description Text"], "Content=Header|Full"),
  },
  ActionCard: { title: at("ActionCard", ["Title Text"], "Content=Titled") },
  FieldWrapper: {
    label: at("FormField", ["Label Text"]),
    optional: at("FormField", ["Optional Text"], "", { some: true }),
    description: at("FormField", ["Description Text"], "", { some: true }),
    message: at("FormField", ["Helper Text"], "", { some: true }),
    count: "Figma's FormField has no character count",
  },
  Input: {
    value: at("Input", ["Placeholder Text"], "", { some: true }),
    placeholder: at("Input", ["Placeholder Text"], "", { some: true }),
    "mixed reset": at("Input", ["Reset Mixed"], "", { some: true }),
  },
  PasswordInput: { value: at("PasswordInput", ["Placeholder Text"]) },
  Textarea: { value: at("Textarea", ["Placeholder Text"]) },
  NumberInput: {
    value: at("NumberInput", ["Value Text"], "", { some: true }),
    unit: at("NumberInput", ["Unit Text"], "", { some: true }),
  },
  OTPInput: {
    label: at("OTPInput", ["Label Text"]),
    digit: at("OTPInput", [/^Digit \d Text$/]),
    message: at("OTPInput", ["Helper Text"], "", { some: true }),
  },
  Search: {
    label: at("Search", ["Label Text"]),
    value: at("Search", ["Placeholder Text"]),
    message: at("Search", ["Error Text"], "Status=Error"),
  },
  SearchBar: { value: at("SearchBar", [/^(Placeholder|Value) Text$/]) },
  Select: {
    value: at("Select", ["Select Trigger", /^(Placeholder|Mixed) Text$/]),
    label: "Figma's Select has no label of its own",
  },
  Combobox: {
    value: at("Combobox", ["Combobox Field", "Placeholder Text"], "", {
      some: true,
    }),
  },
  MultiSelect: {
    chip: at(
      "MultiSelect",
      [/^MultiSelect Chip \d$/, "Label Text"],
      "Content=Selected, State=Default|Focus|Disabled|Readonly",
    ),
    placeholder: at(
      "MultiSelect",
      ["MultiSelect Field", /^(Placeholder|Filter) Text$/],
      "",
      { some: true },
    ),
  },
  Listbox: {
    option: at("Listbox", [/^Option \d Text$/]),
    "option description": at("Listbox", [/^Option \d Description$/]),
    trailing: at("Listbox", [/^Option \d Trailing$/]),
    initials: at("Listbox", [/^Option \d Initials$/]),
  },
  Checkbox: {
    label: at("Checkbox", ["Label Text"]),
    description: at("Checkbox", ["Description Text"]),
  },
  Radio: {
    label: at("Radio", ["Label Text"]),
    description: at("Radio", ["Description Text"], "Variant=Default|Card"),
    "tile description": at("Radio", ["Description Text"], "Variant=Tile"),
  },
  Switch: {
    label: at("Switch", ["Label Text"]),
    description: at("Switch", ["Description Text"]),
    state: at("Switch", ["State Label"]),
  },
  Slider: { value: at("Slider", ["Value Text"]) },
  ColorPicker: {
    value: at("ColorPicker", ["ColorPicker Field", "Value Text"]),
    "channel label": at(
      "ColorPicker",
      ["Hue Slider", "Label Text"],
      "Content=Open",
    ),
    "channel value": at(
      "ColorPicker",
      ["Hue Slider", "Value Text"],
      "Content=Open",
    ),
  },
  DatePicker: { value: at("DatePicker", ["Value Text"], "", { some: true }) },
  TimePicker: {
    value: at("TimePicker", ["Value Text"], "", { some: true }),
    time: at("TimePicker", [/^Option \d Text$/], "Content=Open"),
  },
  DateRangePicker: {
    label: at("DateRangePicker", ["Label Text"]),
    "date label": at("DateRangePicker", [/^(Start|End) Label Text$/]),
    value: at("DateRangePicker", [/^(Start|End) Value Text$/], "", {
      some: true,
    }),
    message: at("DateRangePicker", ["Helper Text"], "", { some: true }),
  },
  Calendar: {
    month: at("Calendar", ["Title Text"]),
    weekday: at("Calendar", ["Weekday Text"]),
    day: at("Calendar", ["Day Text"]),
  },
  FileUpload: {
    action: at("FileUpload", ["Browse Text"], "Content=Dropzone|Files"),
    instruction: at("FileUpload", ["Drop Text"], "Content=Dropzone|Files"),
    limits: at("FileUpload", ["Description Text"], "Content=Dropzone|Files"),
    button: at(
      "FileUpload",
      [/^(Browse|Change) Text$/],
      "Content=Button|Preview",
    ),
    "file name": at("FileUpload", [/^File Name Text/], "Content=Files"),
    "file size": at("FileUpload", [/^File Meta Text/], "Content=Files"),
  },
  ChipInput: {
    chip: at(
      "ChipInput",
      [/^ChipInput Chip \d$/, "Label Text"],
      "Content=Filled",
    ),
    placeholder: at("ChipInput", ["Placeholder Text"], "", { some: true }),
    message: at("ChipInput", [/^(Helper|Error) Text$/]),
  },
  Alert: {
    title: { held: "lists.json, Alert" },
    description: at("Alert", ["Description"]),
  },
  Notice: {
    summary: at("Notice", ["Summary"]),
    more: "Figma's Notice has no More button",
    detail: at("Notice", ["Detail"], "", { some: true }),
  },
  EmptyState: {
    title: at("EmptyState", ["Title Text"]),
    description: at("EmptyState", ["Description Text"]),
    "list item": at("EmptyState", [/^List Item \d Text$/]),
    "progress label": "Figma's EmptyState has no progress",
  },
  Accordion: {
    title: { held: "lists.json, Accordion" },
    answer: at("Accordion", ["Content Text"], "State=Open"),
    "boxed label": at("Accordion", ["Label Text"], "Variant=Boxed"),
    "boxed title": at("Accordion", ["Trigger Text"], "Variant=Boxed"),
  },
  Tabs: { label: at("Tabs", [/^Tab \d Text$/], "Content=Label") },
  Breadcrumb: {
    item: at("Breadcrumb", [/^(Item \d|Current Page) Text$/]),
  },
  Pagination: {
    page: at("Pagination", [/^(Page \d|Last Page) Text$/], "Size=Default", {
      some: true,
    }),
  },
  Navbar: {
    title:
      "Figma's Navbar has the brand's mark and name in a slot, and no title",
  },
  NavigationItem: {
    label: at(
      "NavigationItem",
      ["Label Text"],
      "Placement=Top|Side, Content=Label|Icon Label|Badge|Trailing",
    ),
    count: at("NavigationItem", ["Badge Text"], "Content=Badge", inBox),
    "rail label": at(
      "NavigationItem",
      ["Label Text"],
      "Placement=Rail, Content=Icon Label|Badge",
    ),
  },
  BottomNavigation: { label: at("BottomNavigation", [/^Item \d Text$/]) },
  PageHeader: {
    title: at("PageHeader", ["Title Text"], "Size=Medium"),
    "title large": at("PageHeader", ["Title Text"], "Size=Large"),
    description: at("PageHeader", ["Description Text"]),
  },
  Stepper: {
    number: at("Stepper", ["Step Number"], "Variant=Numbered"),
    label: at("Stepper", [/^Step \d Text$/], "", {
      whereWords: (node, axes) => node.name !== `Step ${axes.Current} Text`,
      some: true,
    }),
    "current label": at("Stepper", [/^Step \d Text$/], "", {
      whereWords: (node, axes) => node.name === `Step ${axes.Current} Text`,
      some: true,
    }),
  },
  Timeline: {
    time: { held: "lists.json, Timeline time" },
    title: { held: "lists.json, Timeline title" },
    description: { held: "lists.json, Timeline description" },
    "compact title": at(
      "Timeline",
      [/^Item \d Title$/],
      "Density=Compact, Content=Detailed",
    ),
    "compact description": at(
      "Timeline",
      [/^Item \d Description$/],
      "Density=Compact, Content=Detailed",
    ),
  },
  Table: {
    header: at("Table", [/^Header (\d|Numeric) Text$/]),
    cell: at("Table", [/^Row \d (Cell \d|Numeric) Text$/]),
  },
  DescriptionList: {
    label: at("DescriptionList", [/^Label \d$/]),
    value: at("DescriptionList", [/^Value \d$/]),
  },
  List: {
    row: at("List", [/^Item \d Text$/]),
    title: at(
      "ListItem",
      ["Title Text"],
      "Status=Done|Not Started|In Progress|Failed|Skipped",
    ),
    "running title": at("ListItem", ["Title Text"], "Status=Running"),
    description: at("ListItem", ["Description Text"]),
    meta: at("ListItem", ["Meta Text"]),
  },
  Tree: {
    name: at(TREE, ["Label Text"]),
    meta: at(TREE, ["Meta"]),
    section: at("TreeSection", ["Label Text"]),
    "section count": at("TreeSection", ["Count Text"], "", inBox),
  },
  SettingsRow: {
    label: at("SettingsRow", ["Label Text"]),
    description: at("SettingsRow", ["Description Text"]),
    reason: at("SettingsRow", ["Reason Text"], "", { some: true }),
  },
  CodeBlock: { code: at("CodeBlock", ["Code"]) },
  Dialog: {
    title: at("Dialog", ["Title Text"]),
    description: at("Dialog", ["Description Text"]),
    body: at("Dialog", ["Body Text"]),
  },
  Drawer: {
    title: at("Drawer", ["Title Text"]),
    description: at("Drawer", ["Description Text"]),
    body: at("Drawer", ["Body Text"]),
  },
  BottomSheet: {
    title: at("BottomSheet", ["Title Text"]),
    description: at("BottomSheet", ["Description Text"]),
  },
  Popover: {
    title: at("Popover", ["Title Text"]),
    description: at("Popover", ["Description Text"]),
  },
  Menu: {
    label: at("Menu", ["Label Text"]),
    item: at("Menu", [/^Item \d Text$/]),
    shortcut: at("Menu", ["Shortcut Text"], "Content=Basic"),
  },
  Tooltip: { label: at("Tooltip", ["Content Text"]) },
  TourStep: {
    "tour label": at("TourStep", ["Tour Text"], "", { some: true }),
    title: at("TourStep", ["Title Text"]),
    body: at("TourStep", ["Body Text"]),
    progress: at("TourStep", ["Progress", "Position Text"], "", { some: true }),
    instruction: at("TourStep", ["Instruction Text"], "", { some: true }),
  },
  Toast: {
    title: at("Toast", ["Title Text"]),
    description: at("Toast", ["Description Text"]),
    action: at("Toast", ["Toast Action", "Action Text"], "Content=Action"),
  },
  CategoryTile: {
    label: at("CategoryTile", ["Label Text"]),
    count: at("CategoryTile", ["Counter", "Counter Text"]),
  },
  CategoryField: {
    label: at("CategoryField", ["Label Text"]),
    count: at("CategoryField", ["Count Text"]),
  },
  ClientAppBanner: {
    initial: at("ClientAppBanner", ["Initial Text"]),
    eyebrow: at("ClientAppBanner", ["Promotion Text"]),
    name: at("ClientAppBanner", ["App Name Text"]),
    description: at("ClientAppBanner", ["Description Text"]),
  },
  FloorSelector: {
    level: at(
      "FloorSelector",
      [/^(Selected Floor|Floor \d) Text$/],
      "Variant=VerticalList|HorizontalList",
    ),
    count: "Figma draws no number of results on a level",
    "stepper level":
      "the stepper is retired (decision 304) and stays as it was",
    marker: COLLAPSIBLE,
    "list level": NEWER,
  },
  LanguageSwitcher: {
    language: at("LanguageSwitcher", ["Language Text"]),
    message: at(
      "LanguageSwitcher",
      [/^(Pending|Error) Text$/],
      "State=Pending|Failed",
    ),
  },
  LocationPin: {
    number: at("LocationPin", ["Number Text"], "Content=Number"),
    name: NEWER,
  },
  MapAttribution: { credit: NEWER, "linked credit": NEWER },
  MapControlButton: {
    label: at(
      "MapControlButton",
      ["Control Button", "Label Text"],
      "Presentation=Labelled",
    ),
  },
  MapInfoPanel: {
    title: at("MapInfoPanel", ["Panel Title"]),
    introduction: at(
      "MapInfoPanel",
      ["Introduction"],
      "Content=Default|ExpandedFAQ",
    ),
    heading: at("MapInfoPanel", [/ Heading$/], "Content=Default|ExpandedFAQ"),
    question: at(
      "MapInfoPanel",
      ["FAQ Accordion", "Trigger Text"],
      "Content=Default|ExpandedFAQ",
    ),
    answer: at(
      "MapInfoPanel",
      ["FAQ Accordion", "Content Text"],
      "Content=ExpandedFAQ",
    ),
    credit: at("MapInfoPanel", ["Credit Line"], "Content=Default|ExpandedFAQ"),
    link: at(
      "MapInfoPanel",
      ["Support Link", "Link Text"],
      "Content=Default|ExpandedFAQ",
    ),
    version: at(
      "MapInfoPanel",
      ["Version Line"],
      "Content=Default|ExpandedFAQ",
    ),
  },
  MapStatusPill: { words: at("MapStatusPill", ["Status Words"]) },
  MetaStrip: {
    label: at("MetaStrip", [/^Label \d$/]),
    value: at("MetaStrip", [/^Value \d$/]),
  },
  POICard: {
    title: at("POICard", ["Title Text"]),
    location: NEWER,
    description: at("POICard", ["Description Text"]),
  },
  POIMediaGallery: {
    counter: at("POIMediaGallery", ["Position Text"], "Content=Multiple"),
    unavailable: at(
      "POIMediaGallery",
      ["Empty Media Slot Text"],
      "Content=Empty",
    ),
  },
  POIResultCard: {
    name: at("POIResultCard", ["Title Text"]),
    category: at("POIResultCard", ["Category Text"]),
    location: at("POIResultCard", ["Meta Text"]),
    description: "Figma's result card has no description",
    "travel time": at("POIResultCard", [/^(Travel Time|Nearby) Text$/]),
    status: [
      at(
        "POIResultCard",
        [/^(Available|Busy|Unknown|Stale Status|Stale Time) Text$/],
        "LiveStatus=Available|Busy|Unknown|Stale",
      ),
      at("POIResultCard", [/^Hours (Open|Soon|Closed) Text$/]),
    ],
    reason: "Figma's result card does not say why a result cannot be opened",
    service: NO_CHIP,
    tab: at(
      "POIResultCard",
      ["Featured Text"],
      "State=Featured, Appearance=Card",
    ),
  },
  POIResultGroup: {
    "show more": at("POIResultGroup", ["Toggle", / Words$/]),
  },
  SaveLocationCard: {
    title: at("SaveLocationCard", ["Title Text"]),
    detail: at("SaveLocationCard", ["Description Text"]),
  },
  POIDetailPanel: {
    name: at("POIDetailPanel", ["Title Text"]),
    location: at("POIDetailPanel", ["Subtitle Text"]),
    status: "Figma writes the level and the opening in one line",
    "main action": at("POIDetailPanel", ["Navigate Action Label"]),
    "main action detail": at("POIDetailPanel", [
      /^Navigate Action (Estimate|Wait) Text$/,
    ]),
    action: at("POIDetailPanel", [/^(Save|Share|Host) Action Label$/]),
    message: "Figma's panel draws no message",
    description: at("POIDetailPanel", ["Description Text"]),
    "read more": "Figma's description is short, with no more to read",
    ...Object.fromEntries(
      [
        "heading",
        "chip",
        "fact label",
        "fact value",
        "fact detail",
        "price",
        "hours",
      ].map((row) => [row, DETAILS]),
    ),
  },
  ArrivalPanel: {
    title: at("ArrivalPanel", ["Arrival Title"]),
    destination: at("ArrivalPanel", ["Destination Name"]),
    location: at("ArrivalPanel", ["Destination Location"]),
    message: at("ArrivalPanel", ["Arrival Message"]),
    "fact label": at("ArrivalPanel", [/^(Duration|Distance) Label$/]),
    "fact value": at("ArrivalPanel", [/^(Duration|Distance) Value$/]),
  },
  DirectionStep: {
    instruction: at("DirectionStep", ["Instruction Text"]),
    "secondary words": ONE_INK,
    distance: at("DirectionStep", ["Direction Meta", / Text$/]),
  },
  FeedbackCard: {
    title: at("FeedbackCard", ["Title Text"], "State=Default|Submitting"),
    question: at(
      "FeedbackCard",
      ["Description Text"],
      "State=Default|Submitting",
    ),
  },
  Itinerary: {
    caption: at("Itinerary", [/^(Origin|Destination) Label$/]),
    origin: at("Itinerary", ["Origin Text"]),
    destination: at("Itinerary", ["Destination Text"]),
    step: itinerary(false),
    "current step": itinerary(true),
    distance: at("Itinerary", ["Metrics Text"], "Content=StepMetrics"),
  },
  ManoeuvreCard: {
    instruction: at("ManoeuvreCard", ["Manoeuvre Instruction"], "State=Closed"),
    detail: at("ManoeuvreCard", ["Manoeuvre Detail"], "State=Closed"),
    "compact instruction": NARROW,
    "compact detail": NARROW,
  },
  RouteLocationField: {
    label: at("RouteLocationField", ["Header", "Field Label"]),
    place: at("RouteLocationField", ["Location Name"], "State=Resolved"),
    "place description": at(
      "RouteLocationField",
      ["Location Description"],
      "State=Resolved",
    ),
    query: at(
      "RouteLocationField",
      ["Search", "Combobox Field", "Placeholder Text"],
      "State=Search|Loading|Empty|Error",
    ),
    message: at(
      "RouteLocationField",
      ["Search", "Helper Text"],
      "State=Loading|Empty|Error",
    ),
    option: CLOSED_LIST,
    "option description": CLOSED_LIST,
    action: CLOSED_LIST,
  },
  RouteOptionCard: {
    label: at("RouteOptionCard", ["Option Label Text"]),
    duration: at("RouteOptionCard", ["Option Duration Text"]),
    distance: at("RouteOptionCard", ["Option Meta Text"]),
    warning: at("RouteOptionCard", ["Warning Text"], "State=Warning"),
  },
  RoutePreviewPanel: {
    caption: at("RoutePreviewPanel", ["Destination Caption"]),
    destination: at("RoutePreviewPanel", ["Destination Text"]),
    "options count": at("RoutePreviewPanel", ["Status Text"], "Status=Ready"),
    alert: NOTICE,
    status: at(
      "RoutePreviewPanel",
      ["Status Slot", "Status Slot Text"],
      "Status=Idle|Calculating|NoRoute|Error",
    ),
  },
  RouteSetupPanel: {
    title: at("RouteSetupPanel", ["Panel Title"]),
    description: at("RouteSetupPanel", ["Panel Description"]),
  },
  RouteSummary: {
    time: at("RouteSummary", ["ETA Text"], ESTIMATE),
    distance: at("RouteSummary", ["Distance Text"], ESTIMATE),
    destination: at("RouteSummary", ["Destination Text"], ON_THE_WAY),
    location: at("RouteSummary", ["Location Text"], ON_THE_WAY),
    "destination status": at(
      "RouteSummary",
      ["Live Status", / Text$/],
      `${ON_THE_WAY}, LiveStatus=Available|Busy|Unknown|Stale`,
    ),
    duration: at("RouteSummary", ["Duration Text"], ON_THE_WAY),
    "distance and arrival": at(
      "RouteSummary",
      [/^(Route Distance|Arrival) Text$/],
      ON_THE_WAY,
    ),
    start: { held: "routes.json has the newer size" },
  },
  RoutingInputGroup: {
    point: at("RoutingInputGroup", [/^Point Field Slot/, / Text$/]),
  },
  WayfindingCard: {
    title: at("WayfindingCard", ["Title Text"], "Content=Titled"),
    place: at("WayfindingCard", [
      "Wayfinding Inputs",
      /^(Origin|Destination) Field Text$/,
    ]),
  },
  AICompanionPanel: {
    title: at("AICompanionPanel", ["Header", "Title Text"], "Header=Default"),
  },
  AIInputBar: { words: at("AIInputBar", ["Field", / Text$/]) },
  AIMessage: {
    words: at("AIMessage", ["Bubble", / Text$/]),
  },
  UserMessage: { words: at("UserMessage", ["Bubble", "Message Text"]) },
};

const PLACES = {
  controls: CONTROLS,
  "small-parts": SMALL_PARTS,
  lists: LISTS,
  places: PLACE_PARTS,
  routes: ROUTE_PARTS,
  text: TEXT,
};

// --- The file, as the last plugin drew it and today's Update leaves it -----------

const DRAWN_BY = "219c91bb8";
const DRAWN_BUILD = "c9cef6038eba";
section("The file the last plugin drew, under today's Update");
const shown = spawnSync(
  "git",
  ["show", `${DRAWN_BY}:figma/foundations-importer/code.js`],
  { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
);
const drawnSource = shown.status === 0 ? shown.stdout : "";
ok(
  drawnSource.includes(`PLUGIN_BUILD = "${DRAWN_BUILD}"`),
  `build ${DRAWN_BUILD} is read from ${DRAWN_BY} (needs the full history: ${(shown.stderr || "").trim().split("\n")[0] || "ok"})`,
);
if (!drawnSource) process.exit(1);
const drawnPath = path.join(
  fs.mkdtempSync(path.join(os.tmpdir(), "figma-drawn-build-")),
  "code.js",
);
fs.writeFileSync(drawnPath, drawnSource);

const icons = new MockNode("PAGE", "Icons");
const page = new MockNode("PAGE", "Components");
const figma = createFigmaMock({ pages: [page, icons] });
figma.createTextStyle = createMockTextStyle;
const load = (pluginPath) =>
  loadPlugin({
    pluginPath,
    figma,
    append:
      "\n;ensureComponentRuntimeVariables = async function () { return figma.__variables; };\n",
  });
const today = load(PLUGIN);
const last = load(drawnPath);
fs.rmSync(path.dirname(drawnPath), { recursive: true });
const registry = fs.readFileSync("packages/icons/src/registry.ts", "utf8");
const iconNames = new Set(
  [
    ...registry
      .slice(registry.indexOf("export const kozmosIconNames = ["))
      .split("] as const")[0]
      .matchAll(/^\s+"([a-z0-9-]+)",$/gm),
  ].map((match) => match[1]),
);
for (const definition of today.KOSMOS_ICON_DEFINITIONS.concat(
  today.IMPORTER_UI_ICON_DEFINITIONS || [],
))
  iconNames.add(definition.name);
for (const name of iconNames) icons.appendChild(mockIconComponent(name));
for (const name of new Set(
  Object.values(today.DIRECTION_STEP_ICONS).concat(
    Object.values(today.ROUTE_RAIL_TRAVELLER_ICONS || {}),
  ),
))
  if (!iconNames.has(name))
    icons.appendChild(mockWayfindingIconComponent(name));

const tokens = payloadVariables(
  today.COMPONENT_FLOAT_TOKENS.concat(last.COMPONENT_FLOAT_TOKENS).map(
    (token) => token.name,
  ),
);
figma.__variables = tokens.variableByName;
const SEQUENCE = [
  ...today.CORE_UPDATE_SEQUENCE,
  ...today.PRODUCT_SDK_UPDATE_SEQUENCE,
].map(([name, update]) => ({ name, update: update.name }));
const setOf = (name) => today.findComponentSetOnPage(page, name);

/**
 * The instances a set holds, brought up to their component as Figma keeps them:
 * before the set is updated, all it kept from the last time, and once every set
 * is, those of a set that ran after it. A set that writes inside an instance
 * runs after the set it reaches into, so nothing it wrote is taken back here.
 */
const place = new Map(SEQUENCE.map(({ name }, index) => [name, index]));
function followComponents(name, wanted = () => true) {
  const walk = (node) => {
    for (const child of [...(node.children || [])]) {
      if (child.type !== "INSTANCE") {
        walk(child);
        continue;
      }
      const set = child.mainComponent && child.mainComponent.parent;
      if (set && place.has(set.name) && wanted(place.get(set.name)))
        child.followMainComponent();
    }
  };
  const set = setOf(name);
  if (set) walk(set);
}

/** The two buttons of a footer in every variant that has one. */
const footerActions = (name) =>
  setOf(name).children.flatMap((variant) => {
    const footer = (variant.children || []).find(
      (child) => child.name === `${name} Footer`,
    );
    return footer
      ? [
          {
            variant,
            footer,
            actions: ["Secondary Action", "Primary Action"].map((layer) =>
              footer.children.find((child) => child.name === layer),
            ),
          },
        ]
      : [];
  });
/** What the plugin's own audit says of Dialog's footer buttons. */
const footerAudit = () => {
  const issues = [];
  for (const { variant } of footerActions("Dialog"))
    today.auditDialogFooterActionSizing(variant, issues);
  return issues.map((issue) => `${issue.kind} ${issue.node}`);
};
const FOOTERS = ["Dialog", "Drawer", "BottomSheet"];
const footersBefore = new Map();
let footerAuditBefore = [];

// A set the file does not have yet: the last plugin has no painter for it, so
// today's builds it, in its turn, and updates it as it does the others.
const isNewSet = (name) =>
  typeof last[
    SEQUENCE.find((one) => one.name === name).update.replace(/^update/, "build")
  ] !== "function";
const NEW_SETS = SEQUENCE.map(({ name }) => name).filter(isNewSet);

const threw = [];
const before = new Map();
await withAutoLayout(async () => {
  for (const [plugin, verb] of [
    [last, "build"],
    [last, "update"],
    [today, "update"],
  ]) {
    if (plugin === today) {
      for (const { name } of SEQUENCE) {
        const set = setOf(name);
        if (!set) continue;
        before.set(name, {
          id: set.id,
          variants: set.children.map((node) => `${node.id} ${node.name}`),
          properties: Object.keys(set.componentPropertyDefinitions),
          layers: layerPaths(set),
        });
      }
      for (const name of FOOTERS)
        footersBefore.set(
          name,
          footerActions(name).map(({ actions }) =>
            actions.map((action) => ({ id: action?.id, width: action?.width })),
          ),
        );
      footerAuditBefore = footerAudit();
    }
    for (const { name, update } of SEQUENCE) {
      const isNew = NEW_SETS.includes(name);
      if (isNew && plugin === last) continue;
      try {
        if (isNew) await plugin[update.replace(/^update/, "build")]();
        if (verb === "update") followComponents(name);
        await plugin[update.replace(/^update/, verb)]();
      } catch (error) {
        threw.push(
          `${name}, ${verb} by ${plugin === today ? "today's" : "the last"} plugin: ${error.message}`,
        );
      }
    }
    for (const { name } of SEQUENCE)
      followComponents(name, (at) => at > place.get(name));
  }
});
/** Every layer of a set by its path, once each, the variants' names left out. */
function layerPaths(set) {
  const paths = new Set();
  const walk = (node, at) => {
    for (const child of node.children || []) {
      const here = `${at} > ${child.name}`;
      paths.add(here);
      if (child.type !== "INSTANCE") walk(child, here);
    }
  };
  for (const variant of set.children) walk(variant, "");
  return paths;
}
ok(
  threw.length === 0 && before.size + NEW_SETS.length === SEQUENCE.length,
  `all ${SEQUENCE.length} sets are drawn, updated once and updated by today's plugin (${threw.slice(0, 4).join("; ") || `${before.size} drawn, ${NEW_SETS.length} new`})`,
);

// --- Reading a layer -------------------------------------------------------------

const figmaNameOf = new Map(
  JSON.parse(
    fs.readFileSync("docs/figma-foundations-payload.json", "utf8"),
  ).variables.map((variable) => [variable.cssVariable, variable.figmaName]),
);
const variableNamed = new Map(
  tokens.variables.map((variable) => [variable.name, variable]),
);
const variableById = new Map(
  tokens.variables.map((variable) => [variable.id, variable]),
);

/** Whether the variable a paint is bound to is the row's role, or stands on it. */
function isRole(name, role) {
  const want = figmaNameOf.get(`--${role}`);
  if (!want) throw new Error(`no Figma variable for the role ${role}`);
  return ["light", "dark"].every((mode) => {
    let at = variableNamed.get(name);
    for (let hop = 0; at && hop < 8; hop += 1) {
      if (at.name === want) return true;
      const value = at.valuesByMode[mode];
      at =
        value && value.type === "VARIABLE_ALIAS"
          ? variableById.get(value.id)
          : null;
    }
    return false;
  });
}

/** What a float variable is worth in the file, once this plugin wrote it. */
function floatOf(name) {
  for (let hop = 0; name && hop < 8; hop += 1) {
    const token = today.COMPONENT_FLOAT_TOKENS.find(
      (entry) => entry.name === name,
    );
    if (token && !token.alias) return token.value;
    if (token) {
      name = token.alias;
      continue;
    }
    const variable = variableNamed.get(name);
    if (!variable) return undefined;
    const value = variable.valuesByMode.light;
    if (value && value.type === "VARIABLE_ALIAS") {
      name = variableById.get(value.id)?.name;
      continue;
    }
    return Number.parseFloat(value);
  }
  return undefined;
}

const SIDES = ["top", "bottom", "start", "end"];
/** The width of a layer's edge on each of its sides. */
function sideWeights(node) {
  const drawn = visiblePaints(node.strokes).length > 0;
  const field = { top: "Top", bottom: "Bottom", start: "Left", end: "Right" };
  return Object.fromEntries(
    SIDES.map((side) => {
      const own = node[`stroke${field[side]}Weight`];
      return [
        side,
        !drawn
          ? 0
          : typeof own === "number"
            ? own
            : shownNumber(node, "strokeWeight"),
      ];
    }),
  );
}

const boundTo = (node, field) => {
  const alias = node.boundVariables && node.boundVariables[field];
  return alias ? String(alias.id).replace(/^VariableID:/, "") : null;
};
/** A number as Figma shows it: the variable's where one is bound. */
function shownNumber(node, field) {
  const raw =
    field === "lineHeight"
      ? node.lineHeight && node.lineHeight.value
      : node[field];
  const name = boundTo(node, field);
  const value = name ? floatOf(name) : undefined;
  return value === undefined ? raw : value;
}
const CORNERS = [
  "topLeftRadius",
  "topRightRadius",
  "bottomRightRadius",
  "bottomLeftRadius",
];
function cornerOf(node) {
  if (node.type === "ELLIPSE") return Infinity;
  const one = shownNumber(node, "cornerRadius");
  if (boundTo(node, "cornerRadius") || typeof one === "number") {
    if (!CORNERS.some((corner) => boundTo(node, corner))) return one || 0;
  }
  const each = CORNERS.map((corner) => shownNumber(node, corner) || 0);
  return each.every((corner) => corner === each[0]) ? each[0] : each.join("/");
}
const visiblePaints = (paints) =>
  Array.isArray(paints)
    ? paints.filter((paint) => paint.visible !== false)
    : [];
const inkOf = (paint) => boundVariableName(paint) || "a colour of no variable";

const axesOf = (variant) =>
  Object.fromEntries(
    variant.name
      .split(", ")
      .map((pair) => pair.split("=").map((s) => s.trim())),
  );
function variantsOf(set, selector) {
  const wanted = selector
    ? selector.split(/, (?=[A-Za-z ]+=)/).map((pair) => {
        const [axis, values] = pair.split("=");
        return [axis, values.split("|")];
      })
    : [];
  return set.children.filter((variant) => {
    const axes = axesOf(variant);
    return wanted.every(([axis, values]) => values.includes(axes[axis]));
  });
}

/** The layers at a path, each once. An instance is entered only by a step. */
function layersAt(variant, steps, hidden = false) {
  let found = [variant];
  for (const step of steps) {
    const next = [];
    const walk = (node) => {
      for (const child of node.children || []) {
        if (child.visible === false && !hidden) continue;
        const hit =
          typeof step === "function"
            ? step(child)
            : step instanceof RegExp
              ? step.test(child.name)
              : child.name === step;
        if (hit) next.push(child);
        else if (child.type !== "INSTANCE") walk(child);
      }
    };
    for (const node of found) walk(node);
    found = [...new Set(next)];
  }
  return found;
}
/** Where a layer is on its variant, from the variant's own corner. */
function boxOf(variant, node) {
  let x = 0;
  let y = 0;
  for (let at = node; at && at !== variant; at = at.parent) {
    x += at.x || 0;
    y += at.y || 0;
  }
  return { x, y, width: node.width, height: node.height, node };
}
const WEIGHTS = { Regular: 400, Medium: 500, "Semi Bold": 600, Bold: 700 };
const near = (got, want) => Math.abs(got - want) < 0.05;
/** The paint a mark is drawn in: an icon's vector, a dot, a dash. */
function markPaints(node) {
  const own = [...visiblePaints(node.fills), ...visiblePaints(node.strokes)];
  if (own.length > 0 || !node.children || node.children.length === 0)
    return own;
  return node.children
    .filter((child) => child.visible !== false)
    .flatMap((child) => markPaints(child));
}

/** What of `row` the layers at `place` do not draw, in words. */
function unlike(variant, row, place) {
  const wrong = [];
  const axes = axesOf(variant);
  const skip = place.skip || {};
  const wants = (key) => row[key] !== undefined && !(key in skip);
  // 0 is no line at all, on any side.
  const line = row.edge === 0 ? { width: 0 } : row.edge;
  const say = (what, got, want) =>
    wrong.push(
      `${what} ${typeof got === "number" ? Math.round(got * 100) / 100 : got}, not ${want}`,
    );
  const role = (what, paints, name) => {
    if (paints.length === 0) return say(what, "no colour", name);
    for (const paint of paints) {
      if (!isRole(boundVariableName(paint), name))
        say(what, inkOf(paint), name);
      if (paint.opacity !== undefined && paint.opacity < 1)
        say(`${what}'s strength`, paint.opacity, 1);
    }
    return undefined;
  };
  const unfaded = (what, node) => {
    for (let at = node; at && at !== variant.parent; at = at.parent)
      if (at.opacity !== undefined && at.opacity !== 1)
        say(`${what}'s opacity`, at.opacity, 1);
  };
  const pick = (steps, where) => {
    const layers = layersAt(variant, steps, place.hidden).filter(
      (node) => !where || where(node, axes),
    );
    if (layers.length === 0 && !place.some)
      wrong.push(`no layer at ${steps.join(" > ") || "the variant"}`);
    return layers;
  };

  const strengthOf = (what, node, role, strength) => {
    const paints = visiblePaints(node.fills);
    if (
      paints.length === 0 ||
      !paints.every((paint) => isRole(boundVariableName(paint), role))
    )
      say(what, paints.map(inkOf).join() || "no colour", role);
    if (!near(node.opacity, strength))
      say(`${what}'s strength`, node.opacity, strength);
  };
  if (!place.box) {
    const boxed = ["height", "width", "corner", "edge", "fill", "shadow"];
    for (const key of boxed)
      if (
        wants(key) &&
        row[key] !== "room" &&
        !(key === "edge" && place.edgeOf)
      )
        wrong.push(`the row has a ${key} and the place names no layer for it`);
  }

  for (const box of place.box ? pick(place.box, place.where) : []) {
    // A colour laid on at a part of its strength is the part itself where
    // nothing else is in it, and a layer of its own where something is.
    const weak = wants("strength") && !place.wash;
    unfaded("the part", weak ? box.parent : box);
    const height = shownNumber(box, "height");
    // A line drawn as a layer of its own is part of the height it closes.
    const lines = place.edgeOf
      ? pick(place.edgeOf).reduce((sum, line) => sum + line.height, 0)
      : 0;
    if (wants("height") && !near(height + lines, row.height))
      say("height", height + lines, row.height);
    if (wants("height") && !near(box.height, height))
      say("height as laid out", box.height, height);
    if (wants("width") && row.width === "room") {
      // The set's own width is Figma's to choose; what is in it fills it.
      const room =
        box === variant
          ? box.width
          : box.parent.width -
            (shownNumber(box.parent, "paddingLeft") || 0) -
            (shownNumber(box.parent, "paddingRight") || 0) -
            (sideWeights(box.parent).start || 0) -
            (sideWeights(box.parent).end || 0);
      if (!near(box.width, room)) say("width", box.width, `the ${room} it has`);
    } else if (wants("width") && !near(shownNumber(box, "width"), row.width))
      say("width", shownNumber(box, "width"), row.width);
    if (wants("corner")) {
      const corner = cornerOf(box);
      if (
        row.corner === "round" ? !(corner >= height / 2) : corner !== row.corner
      )
        say("corner", corner, row.corner);
    }
    const strokes = visiblePaints(box.strokes);
    const edge = strokes.length > 0 ? shownNumber(box, "strokeWeight") : 0;
    if (wants("edge") && place.edgeOf) {
      // A side's line may be a layer of its own, as wide as the part.
      for (const line of pick(place.edgeOf)) {
        if (line.height !== row.edge.width)
          say("edge", line.height, row.edge.width);
        role("edge", visiblePaints(line.fills), row.edge.role);
      }
    } else if (wants("edge")) {
      const weights = sideWeights(box);
      const sides = place.sides || line.sides;
      const wanted = sides ? sides.split(" ") : SIDES;
      for (const side of SIDES) {
        const want = wanted.includes(side) ? line.width : 0;
        if (weights[side] !== want) say(`${side} edge`, weights[side], want);
      }
      if (line.role) role("edge", strokes, line.role);
    }
    const [fillRole, strength] = String(row.fill).split(" ");
    if (wants("fill") && wants("strength")) {
      for (const wash of weak ? [box] : pick(place.wash))
        strengthOf("fill", wash, row.fill, row.strength);
    } else if (wants("fill") && strength) {
      // A colour laid on at a part of its strength is a layer of its own.
      for (const wash of pick(place.wash)) {
        const paints = visiblePaints(wash.fills);
        if (
          !paints.every((paint) => isRole(boundVariableName(paint), fillRole))
        )
          say("wash", paints.map(inkOf).join(), fillRole);
        if (!near(wash.opacity * 100, Number.parseFloat(strength)))
          say("wash's strength", `${wash.opacity * 100}%`, strength);
      }
    } else if (wants("fill")) {
      let at = box;
      while (
        at &&
        at !== variant.parent &&
        visiblePaints(at.fills).length === 0
      )
        at = at.parent;
      // Nothing behind it is the page's own.
      if (at === variant.parent || !at) {
        if (!isRole("Colors/background/0", row.fill))
          say("fill", "none", row.fill);
      } else if (
        at === box ||
        row.fill !== "primitives-colors-background-0" ||
        visiblePaints(at.fills).some((paint) => inkOf(paint) !== "Surface/0")
      )
        // What a part with no fill stands on may be a card or a list, which
        // Figma draws in Surface/0, the ground's other name.
        role("fill", visiblePaints(at.fills), row.fill);
    }
    if (wants("tint"))
      for (const tint of pick(place.tint))
        strengthOf("tint", tint, row.tint.role, row.tint.strength);
    if (wants("share")) {
      const room = box.parent.width;
      if (!near(box.maxWidth / room, row.share))
        say("share of the row", box.maxWidth / room, row.share);
    }
    if (wants("shadow")) {
      const shadows = (box.effects || []).filter(
        (effect) => effect.visible !== false && /SHADOW/.test(effect.type),
      );
      if (row.shadow === "none") {
        if (shadows.length > 0) say("shadow", "one", "none");
      } else {
        const want = today.elevationEffect(
          row.shadow.replace(/^semantics-elevation-/, ""),
        );
        if (JSON.stringify(shadows) !== JSON.stringify([want]))
          say("shadow", JSON.stringify(shadows), row.shadow);
      }
    }
    const padded = place.sideOf ? pick(place.sideOf)[0] : box;
    // From inside the line, where the line is not laid out with the contents.
    const inside = padded.strokesIncludedInLayout === false ? edge : 0;
    for (const [key, side] of [
      ["side", "paddingLeft"],
      ["end", "paddingRight"],
    ])
      if (wants(key) && padded) {
        const room = shownNumber(padded, side) - inside;
        if (!near(room, row[key])) say(key, room, row[key]);
      }
    if (wants("gap") && !near(shownNumber(box, "itemSpacing"), row.gap))
      say("gap", shownNumber(box, "itemSpacing"), row.gap);
    if (wants("apart")) {
      const siblings = box.parent.children.filter(
        (node) => node.visible !== false,
      );
      const next = siblings[siblings.indexOf(box) + 1];
      if (next && !near(next.x - box.x, row.apart))
        say("apart", next.x - box.x, row.apart);
    }
  }

  const texts = place.words ? pick(place.words, place.whereWords) : [];
  for (const words of texts) {
    if (!place.hidden) unfaded("the words", words);
    if (wants("words")) role("words", visiblePaints(words.fills), row.words);
    if (wants("underline")) {
      const underlined = words.textDecoration === "UNDERLINE";
      if (underlined !== row.underline)
        say("underline", underlined, row.underline);
    }
    if (wants("type")) {
      const { size, line, weight } = row.type;
      const got = {
        size: shownNumber(words, "fontSize"),
        line: shownNumber(words, "lineHeight"),
        weight: WEIGHTS[words.fontName.style],
      };
      if (typeof size === "number" && !near(got.size, size))
        say(`${words.name}'s size`, got.size, size);
      if (typeof line === "number" && !place.noLine && !near(got.line, line))
        say(`${words.name}'s line`, got.line, line);
      if (got.weight !== weight)
        say(`${words.name}'s weight`, got.weight, weight);
    }
  }
  if (!place.words && (wants("words") || wants("type")))
    wrong.push("the row has words and the place names no layer for them");

  const marks = place.mark ? pick(place.mark, place.whereMark) : [];
  for (const mark of marks) {
    if (!place.hidden) unfaded("the mark", mark);
    if (wants("mark")) role("mark", markPaints(mark), row.mark);
    if (wants("markSize")) {
      const size = place.markSizeOf
        ? place.markSizeOf(mark)
        : shownNumber(mark, "width");
      if (!near(size, row.markSize)) say("mark's size", size, row.markSize);
    }
  }
  if (!place.mark && (wants("mark") || wants("markSize")))
    wrong.push("the row has a mark and the place names no layer for it");

  if (wants("line")) {
    for (const line of pick(place.line)) {
      const width = shownNumber(line, "width");
      if (width !== row.line.width) say("line", width, row.line.width);
      role("line", visiblePaints(line.fills), row.line.role);
      if (line.opacity !== row.line.strength)
        say("line's strength", line.opacity, row.line.strength);
    }
  }

  if (wants("measures")) {
    const boxes = (steps) =>
      layersAt(variant, steps).map((node) => boxOf(variant, node));
    const box = (steps) => {
      const [first] = boxes(steps);
      if (!first) throw new Error(`no layer at ${steps.join(" > ")}`);
      return first;
    };
    let got = {};
    try {
      got = place.measures({ box, boxes, variant, axes });
    } catch (error) {
      wrong.push(error.message);
      return wrong;
    }
    for (const [key, want] of Object.entries(row.measures))
      if (!(`measures.${key}` in skip))
        for (const value of [got[key]].flat())
          if (value === undefined || !near(value, want)) say(key, value, want);
  }
  return wrong;
}

/** `text.json`'s rows are a size, a line and a weight and nothing else. */
const rowOf = (tableName, row) => (tableName === "text" ? { type: row } : row);

/**
 * An instance of each variant with properties on that are off by default, as a
 * designer turns them on, on a page of its own; null where the set has no such
 * property, or has it on.
 */
const turnedOn = new Map();
const wantedOn = (on) =>
  Object.entries(typeof on === "string" ? { [on]: true } : on);
async function instancesWith(setName, on) {
  const at = `${setName} ${JSON.stringify(wantedOn(on))}`;
  if (turnedOn.has(at)) return turnedOn.get(at);
  const set = setOf(setName);
  const defaults = set ? set.componentPropertyDefinitions : {};
  const values = {};
  for (const [name, value] of wantedOn(on)) {
    const key = Object.keys(defaults).find((one) => one.split("#")[0] === name);
    if (!key || defaults[key].defaultValue === value) return null;
    values[key] = value;
  }
  const beside = new MockNode("PAGE", at);
  const instances = [];
  await withAutoLayout(async () => {
    for (const variant of set.children) {
      const instance = variant.createInstance();
      instance.name = variant.name;
      beside.appendChild(instance);
      instance.setProperties(values);
      instances.push(instance);
    }
  });
  turnedOn.set(at, instances);
  return instances;
}

/** Holds one row at every place it is drawn; returns how many variants did. */
async function hold(name, row, places) {
  const wrong = new Map();
  let read = 0;
  for (const place of [places].flat()) {
    for (const setName of place.set.split("|")) {
      const set = setOf(setName);
      const drawn = place.on
        ? { children: (await instancesWith(setName, place.on)) || [] }
        : set;
      if (place.on && drawn.children.length === 0) {
        wrong.set(
          `no property ${wantedOn(place.on)
            .map(([key]) => key)
            .join(", ")} that is off by default`,
          [setName],
        );
        continue;
      }
      const variants = drawn ? variantsOf(drawn, place.v) : [];
      if (variants.length === 0) {
        wrong.set(`no variant of ${setName} at ${place.v}`, [setName]);
        continue;
      }
      for (const variant of variants) {
        read += 1;
        for (const what of new Set(unlike(variant, row, place)))
          wrong.set(what, [
            ...(wrong.get(what) || []),
            `${setName}, ${variant.name}`,
          ]);
      }
    }
  }
  ok(
    wrong.size === 0,
    `${name}: ${
      wrong.size === 0
        ? `as the table says, on ${read} variant(s)`
        : [...wrong]
            .map(
              ([what, on]) =>
                `${what} (${on.length === read ? `all ${read}` : `${on.length} of ${read}`}, ${on[0]})`,
            )
            .join("; ")
    }`,
  );
}

// --- Every row of the tables -----------------------------------------------------

const notDrawn = [];
const heldElsewhere = [];
for (const [tableName, parts] of Object.entries(TABLES)) {
  section(`scripts/component-looks/${tableName}.json`);
  if (!parts) {
    console.log(
      `  not on this branch, so none of its rows is held: --tables <dir> reads it from another`,
    );
    continue;
  }
  const places = PLACES[tableName];
  const missing = [];
  for (const [part, rows] of Object.entries(parts))
    for (const [state, row] of Object.entries(rows)) {
      const name = `${tableName}: ${part}, ${state}`;
      const place = places[part] && places[part][state];
      if (!place) missing.push(name);
      else if (typeof place === "string") notDrawn.push(`${name}: ${place}`);
      else if (place.held) heldElsewhere.push(`${name}: ${place.held}`);
      else {
        await hold(name, rowOf(tableName, row), place);
        for (const one of [place].flat())
          for (const [key, why] of Object.entries(one.skip || {}))
            if (
              key
                .split(".")
                .reduce((at, one) => at?.[one], rowOf(tableName, row)) !==
              undefined
            )
              notDrawn.push(`${name}, its ${key}: ${why}`);
      }
    }
  ok(
    missing.length === 0,
    `every row of ${tableName}.json is held or listed with a reason (${missing.join("; ") || "all"})`,
  );
}

// --- What the code had and Figma did not -----------------------------------------

// Each of these is a register row, and is read on what the Update leaves, with
// its property on where it is one: the plugin before it fails every line.
section("What the code had and Figma did not");
const RAIL = "Placement=Rail, Content=Icon Label|Icon Only|Trailing";
const RAIL_ENABLED = `${RAIL}, State=Default|Hover|Selected|Focus`;
const BADGE_FILL = "components-primary-buttons-themed-button-background-idle";
const BADGE_INK =
  "components-primary-buttons-themed-button-foreground-content-idle";
for (const [density, row, head] of [
  ["Default", 52, 48],
  ["Compact", 36, 36],
])
  for (const [what, height, box] of [
    ["row", row, [/^Table Row \d$/]],
    ["header", head, ["Table Header"]],
  ])
    await hold(
      `GAP-503: a table's ${what} is ${height} at ${density}`,
      { height },
      { set: "Table", v: `Density=${density}`, box },
    );
await hold(
  "GAP-504: a rail item's count is 18 tall and round, in the badge's colours, 16 into the icon's box of 24 and 10 over it",
  {
    height: 18,
    corner: "round",
    fill: BADGE_FILL,
    words: BADGE_INK,
    type: { size: 11, line: 14, weight: 600 },
    measures: { into: 16, over: 10 },
  },
  {
    set: "NavigationItem",
    v: RAIL_ENABLED,
    on: "Rail Count",
    box: ["Rail Count"],
    words: ["Rail Count", "Rail Count Text"],
    measures: ({ box }) => ({
      into: box(["Rail Count"]).x - box(["Leading Icon"]).x + 2,
      over: box(["Leading Icon"]).y - box(["Rail Count"]).y - 2,
    }),
  },
);
await hold(
  "GAP-504: a rail item's count takes the words it is given, and grows away from the icon",
  { measures: { into: 16, room: 5 } },
  {
    set: "NavigationItem",
    v: RAIL_ENABLED,
    on: { "Rail Count": true, "Rail Count Text": "99+" },
    measures: ({ box }) => ({
      into: box(["Rail Count"]).x - box(["Leading Icon"]).x + 2,
      room:
        (box(["Rail Count"]).width -
          box(["Rail Count", "Rail Count Text"]).width) /
        2,
    }),
  },
);
await hold(
  "GAP-504: a rail item's dot is 8, in the badge's colour, on the same corner",
  { width: 8, height: 8, fill: BADGE_FILL, measures: { into: 18, over: 2 } },
  {
    set: "NavigationItem",
    v: RAIL_ENABLED,
    on: "Rail Dot",
    box: ["Rail Dot"],
    measures: ({ box }) => ({
      into: box(["Rail Dot"]).x - box(["Leading Icon"]).x + 2,
      over: box(["Leading Icon"]).y - box(["Rail Dot"]).y - 2,
    }),
  },
);
await hold(
  "GAP-504: on a rail item that cannot be used the count is in the disabled pair",
  { fill: "semantics-disabled-fill", words: "semantics-disabled-foreground" },
  {
    set: "NavigationItem",
    v: `${RAIL}, State=Disabled`,
    on: "Rail Count",
    box: ["Rail Count"],
    words: ["Rail Count", "Rail Count Text"],
  },
);
for (const [density, height] of [
  ["Default", 52],
  ["Compact", 48],
])
  await hold(
    `GAP-505: the line below a tree row's name is 4 under it, on a row of ${height} at ${density}`,
    { height, measures: { under: 4 } },
    {
      set: TREE,
      v: `Density=${density}`,
      on: "Meta Below",
      box: [],
      measures: ({ box }) => ({
        under: box(["Meta"]).y - box(["Label Text"]).y - 20,
      }),
    },
  );
await hold(
  "GAP-533: a tree row that cannot be checked keeps its words, and its box stands where the check's does",
  { words: "primitives-colors-foreground-0", measures: { before: 8 } },
  {
    set: TREE,
    v: "State=Idle",
    on: "Check Disabled",
    words: ["Label Text"],
    measures: ({ box, boxes }) => {
      const check = box(["Checkbox Disabled"]);
      const next = boxes([/^Leading Icon/])[0] || box(["Label Text"]);
      return { before: next.x - check.x - check.width };
    },
  },
);
await hold(
  "GAP-329: a divided tree marks its selected band with a bar of 2 down its start",
  {
    width: 2,
    fill: "primitives-colors-theme-600",
    measures: { start: 0, short: 0 },
  },
  {
    set: TREE,
    v: "State=Selected, RowFill=Band",
    on: "Divided",
    box: ["Selected Mark"],
    measures: ({ box, variant }) => ({
      start: box(["Selected Mark"]).x,
      short: variant.height - box(["Selected Mark"]).height,
    }),
  },
);
await hold(
  "GAP-608: Actions Always shows a row's two actions at rest, 16 each",
  { width: 16, height: 16 },
  {
    set: TREE,
    v: "Content=Actions, State=Idle",
    on: "Actions Always",
    box: ["Tree Actions", /^Action \d Icon$/],
  },
);
for (const [state, cell, apart] of [
  ["Default", 44, 44],
  ["Readonly", 16, 20],
])
  await hold(
    `GAP-507: a small star is 16, ${state === "Default" ? "in a target of 44" : "4 from the next, read"}`,
    { height: cell, apart, mark: "semantics-data-yellow", markSize: 16 },
    {
      set: "Rating",
      v: `Scale=Stars, State=${state}, Size=Small`,
      box: [/^Rating Star \d$/],
      mark: [/^Rating Star \d$/, "Star / filled"],
      // The star's points reach its box's edge with half its line outside it.
      markSizeOf: (star) => Math.round((star.width * 24) / 22),
      some: true,
    },
  );
for (const [state, cell] of [
  ["Default", 44],
  ["Readonly", 28],
]) {
  await hold(
    `GAP-507: a small thumb is 16 on a disc of 28, 4 from the other's ${cell}`,
    {
      width: 28,
      height: 28,
      corner: "round",
      markSize: 16,
      measures: { apart: 4 },
    },
    {
      set: "Rating",
      v: `Scale=Thumbs, State=${state}, Size=Small`,
      box: ["Thumb Disc"],
      mark: ["Thumb Disc", "Icon"],
      measures: ({ boxes }) => {
        const [one, two] = boxes([/^Rating Thumb /]);
        return {
          apart: one.width === cell ? two.x - one.x - one.width : one.width,
        };
      },
    },
  );
}
await hold(
  "GAP-507: thumbs up stands first where it is asked to, and second where it is not",
  { measures: { first: 1 } },
  ["True", "False"].map((first) => ({
    set: "Rating",
    v: `Scale=Thumbs, ThumbsUpFirst=${first}`,
    measures: ({ box }) => ({
      first:
        box(["Rating Thumb Up"]).x < box(["Rating Thumb Down"]).x ===
        (first === "True")
          ? 1
          : 0,
    }),
  })),
);
for (const [tone, role] of [
  ["Warning", "alert"],
  ["Critical", "danger"],
  ["Success", "success"],
  ["Info", "informative"],
]) {
  await hold(
    `GAP-531: a dialog's ${tone} mark is 20 in the status's ink, 8 before the title, which keeps its own`,
    {
      words: "primitives-colors-foreground-0",
      mark: `semantics-emotion-${role}-text`,
      markSize: 20,
      measures: { before: 8, level: 0, under: 8 },
    },
    {
      set: "Dialog",
      v: `Content=Basic|Footer, Tone=${tone}`,
      words: ["Title Text"],
      mark: ["Dialog Mark", /Icon/],
      measures: ({ box }) => {
        const mark = box(["Dialog Mark", /Icon/]);
        const title = box(["Title Text"]);
        return {
          before: title.x - mark.x - mark.width,
          level: mark.y + 10 - title.y - 12,
          under: box(["Description Text"]).y - title.y - title.height,
        };
      },
    },
  );
  const wrong = [];
  const variants = variantsOf(setOf("Dialog"), `Tone=${tone}`);
  for (const variant of variants) {
    const [tint] = layersAt(variant, ["Dialog Tint"]);
    const at = tint && boxOf(variant, tint);
    const title = boxOf(variant, layersAt(variant, ["Title Text"])[0]);
    const [paint] = tint ? visiblePaints(tint.fills) : [];
    const stops = ((paint && paint.gradientStops) || []).map(
      (stop) =>
        `${stop.position} ${boundVariableName({ boundVariables: stop.boundVariables }) || "none"}`,
    );
    const got = tint
      ? [
          `${at.x} ${at.y} ${at.width}`,
          at.y + at.height - title.y - title.height,
          tint.opacity,
          paint.type,
          ...stops,
          variant.clipsContent,
        ].join(", ")
      : "no tint";
    const surface = figmaNameOf.get(`--semantics-emotion-${role}-surface`);
    const want = `1 1 ${variant.width - 2}, 8, 0.35, GRADIENT_LINEAR, 0 ${surface}, 1 Surface/0, true`;
    if (got !== want) wrong.push(`${variant.name}: ${got}, not ${want}`);
  }
  ok(
    variants.length === 2 && wrong.length === 0,
    `GAP-531: ${tone}'s tint is its surface at 35%, from the dialog's edge to 8 under the title, where the words start and it is gone (${wrong[0] || `on ${variants.length} variant(s)`})`,
  );
}
await hold(
  "GAP-499: a context menu's header is a Select over the rows, 8 in, in a panel of 256 with a corner of 24",
  {
    width: 256,
    corner: 24,
    side: 8,
    measures: { top: 8, end: 8, height: 44, under: 8, row: 12 },
  },
  {
    set: "ContextMenu",
    v: "Content=Header",
    box: [],
    measures: ({ box, variant }) => {
      const field = box(["Menu Header"]);
      const row = box(["Menu Item 1"]);
      return {
        // From inside the panel's line, as its padding is.
        top: field.y - 1,
        end: variant.width - 1 - field.x - field.width,
        height: field.height,
        under: row.y - field.y - field.height,
        row: row.x - 1,
      };
    },
  },
);
ok(
  layersAt(
    variantsOf(setOf("ContextMenu"), "Content=Header")[0] || new MockNode("X"),
    ["Menu Header"],
  )[0]?.mainComponent?.parent?.name === "Select",
  "GAP-499: and it is an instance of Select, so its words are a designer's",
);
const HANDLE = "primitives-colors-theme-600";
await hold(
  "GAP-530: a resize handle is a line of 1 at rest, in the pale border's ink",
  { width: 1, fill: "semantics-border-subtle" },
  { set: "ResizeHandle", v: "", box: [] },
);
await hold(
  "GAP-530: under a pointer or with focus its line is 2 and its grip 6 by 40, both in the theme",
  {
    width: 6,
    height: 40,
    corner: "round",
    fill: HANDLE,
    measures: { line: 2, middle: 0 },
  },
  {
    set: "ResizeHandle",
    v: "State=Hover|Focus",
    box: ["Grip"],
    measures: ({ box, variant }) => ({
      line: box(["Line"]).width,
      middle: box(["Grip"]).y + 20 - variant.height / 2,
    }),
  },
);
await hold(
  "GAP-530: the grip shows at rest for a finger, and where the panel is away",
  { width: 6, height: 40, fill: "primitives-colors-foreground-400" },
  [
    { set: "ResizeHandle", v: "State=Touch", box: ["Grip"] },
    {
      set: "ResizeHandle",
      v: "State=Default, Panel=Away At Start|Away At End",
      box: ["Grip"],
    },
  ],
);
await hold(
  "GAP-530: put away, the grip stands inside the page on the side the panel was",
  { measures: { start: 0 } },
  ["Start", "End"].map((side) => ({
    set: "ResizeHandle",
    v: `Panel=Away At ${side}`,
    measures: ({ box }) => ({
      start: box(["Grip"]).x + (side === "End" ? 5 : 0),
    }),
  })),
);
for (const [gap, set, v] of [
  ["GAP-377", "Select", "Status=Error, Content=Closed"],
  ["GAP-378", "Textarea", "Status=Error"],
  ["GAP-378", "Search", "Status=Error"],
  ["GAP-378", "Slider", "Status=Error"],
  ["GAP-378", "SegmentedControl", "State=Error"],
])
  await hold(
    `${gap}: ${set} in error says why, 6 under it, in words a designer gives it`,
    {
      type: { size: 14, line: 20, weight: 400 },
      words: "semantics-emotion-danger-text",
      measures: { over: 6, last: true, says: true },
    },
    {
      set,
      v,
      on: { "Show Error Text": true, "Error Text": "Say what to do." },
      words: ["Error Text"],
      measures: ({ box, variant }) => {
        const shown = variant.children.filter(
          (child) => child.visible !== false,
        );
        const at = shown.findIndex((child) => child.name === "Error Text");
        const over = shown[at - 1];
        return {
          over: at < 1 ? null : shown[at].y - over.y - over.height,
          last: at === shown.length - 1,
          says: box(["Error Text"]).node.characters === "Say what to do.",
        };
      },
    },
  );
for (const [status, edge, ink] of [
  [
    "Warning",
    "primitives-colors-emotional-alert-800",
    "semantics-emotion-alert-text",
  ],
  [
    "Success",
    "primitives-colors-emotional-success-800",
    "semantics-emotion-success-text",
  ],
])
  await hold(
    `GAP-379: ChipInput's ${status.toLowerCase()} is on its edge, its label and its words`,
    {
      height: 44,
      corner: 16,
      edge: { width: 1, role: edge },
      fill: "primitives-colors-background-0",
      words: ink,
    },
    {
      set: "ChipInput",
      v: `State=${status}`,
      box: ["ChipInput Field"],
      words: [/^(Label|Helper) Text$/],
      // A chip in the field has a Label Text of its own.
      whereWords: (node) => node.parent.type !== "INSTANCE",
    },
  );
for (const emotion of [
  "Themed",
  "Neutral",
  "Success",
  "Danger",
  "Informative",
  "Alert",
]) {
  const role = `semantics-emotion-${emotion.toLowerCase()}`;
  await hold(
    `GAP-380: a ${emotion.toLowerCase()} tag is filled in its emotion, whatever filled variant it is`,
    {
      height: 24,
      corner: "round",
      fill: `${role}-surface`,
      words: `${role}-on-surface`,
    },
    {
      set: "Tag",
      v: `Variant=Default, Emotion=${emotion}`,
      box: [],
      words: ["Label Text"],
    },
  );
  await hold(
    `GAP-380: an outline ${emotion.toLowerCase()} tag has its words and its edge in it`,
    {
      height: 24,
      corner: "round",
      edge: { width: 1, role: `${role}-text` },
      words: `${role}-text`,
    },
    {
      set: "Tag",
      v: `Variant=Outline, Emotion=${emotion}`,
      box: [],
      words: ["Label Text"],
    },
  );
}
for (const [name, ink] of [
  ["Hours Open", "semantics-emotion-success-text"],
  ["Hours Soon", "semantics-emotion-alert-text"],
  ["Hours Closed", "primitives-colors-foreground-400"],
])
  await hold(
    `GAP-381: a result's ${name.toLowerCase()} is 4 under the place, over a live status, in its tone`,
    {
      type: { size: 12, line: 16, weight: 600 },
      words: ink,
      measures: { over: 4, live: true },
    },
    {
      set: "POIResultCard",
      v: "State=Default|Selected|Featured",
      on: name,
      words: [name, `${name} Text`],
      measures: ({ box, boxes }) => {
        const hours = box([name, `${name} Text`]);
        const live = boxes([/^(Available|Busy|Unknown|Stale Status) Text$/])[0];
        return {
          over: under(box(["Meta Text"]), hours),
          live: !live || live.y >= hours.y + hours.height,
        };
      },
    },
  );
for (const [name, ink] of [
  ["Travel Time", "primitives-colors-foreground-0"],
  ["Nearby", "semantics-emotion-success-text"],
])
  await hold(
    `GAP-381: a result's ${name.toLowerCase()} is 8 under its logo, at the card's end`,
    {
      type: { size: 14, line: 20, weight: 400 },
      words: ink,
      measures: { under: 8, end: 16 },
    },
    {
      set: "POIResultCard",
      v: "State=Default|Selected|Featured, Appearance=Card",
      on: name,
      words: [`${name} Text`],
      measures: ({ box, variant }) => ({
        under: under(box(["Logo Slot"]), box([`${name} Text`])),
        end: roomIn(variant, 1, box([`${name} Text`])).end,
      }),
    },
  );
await hold(
  "GAP-371: on the way the time is 12 under the place, and 16 from the card's foot",
  { measures: { over: 12, foot: 16, head: 16 } },
  onTheWay(["Duration Text"], {
    measures: ({ box, variant }) => ({
      over: under(box(["Location Text"]), box(["Duration Text"])),
      foot: roomIn(variant, 1, box(["Duration Text"])).under,
      head: roomIn(variant, 1, box(["Destination Text"])).over,
    }),
  }),
);
for (const [status, ink] of [
  ["Available", "semantics-emotion-success-text"],
  ["Busy", "semantics-emotion-danger-text"],
  ["Unknown", "semantics-emotion-alert-text"],
  ["Stale", "primitives-colors-foreground-400"],
])
  await hold(
    `GAP-371: a place's ${status.toLowerCase()} is under its name and over where it is`,
    { words: ink, measures: { under: 0, over: 0 } },
    onTheWay(["Live Status", / Text$/], {
      v: `${ON_THE_WAY}, LiveStatus=${status}`,
      measures: ({ box }) => ({
        under: under(box(["Destination Text"]), box(["Live Status"])),
        over: under(box(["Live Status"]), box(["Location Text"])),
      }),
    }),
  );
await hold(
  "GAP-501: the panel's actions stand 8 before its close and level with it, one of them drawn, 44 wide",
  { measures: { apart: 8, level: 0, first: 44, words: 8 } },
  {
    set: "AICompanionPanel",
    v: "",
    on: "Show Actions",
    measures: ({ box }) => {
      const actions = box(["Header", "Actions"]);
      const close = box(["Header", "Close"]);
      const title = box(["Header", "Title Text"]);
      return {
        apart: close.x - actions.x - actions.width,
        level: level(actions, close),
        first: box(["Header", "Actions", "Actions Slot", "Action"]).width,
        words: actions.x - title.x - title.width,
      };
    },
  },
);
await hold(
  "GAP-506: a side panel's header is its title alone, 18 on 28 and bold, 16 in and 16 down with no line under it",
  {
    type: { size: 18, line: 28, weight: 700 },
    words: "primitives-colors-foreground-0",
    measures: { start: 16, over: 16, under: 12, mark: 0, line: 0 },
  },
  {
    set: "AICompanionPanel",
    v: "Header=Panel",
    words: ["Header", "Title Text"],
    measures: ({ box, variant }) => {
      const header = box(["Header"]);
      const close = box(["Header", "Close"]);
      return {
        start: box(["Header", "Title Text"]).x,
        over: close.y,
        under: header.y + header.height - close.y - close.height,
        mark: layersAt(variant, ["Header", "Mark"]).length,
        line: header.node.strokes.length,
      };
    },
  },
);
for (const [marker, start, mark, wide] of [
  ["Number", 28, "Number", null],
  ["Bullet", 20, "Bullet", 5],
])
  await hold(
    `GAP-502: a list of words with a ${marker.toLowerCase()} before each is on no frame, its words ${start} in and 4 apart`,
    {
      type: { size: 14, line: 20, weight: 400 },
      words: "primitives-colors-foreground-0",
      measures: { start, apart: 4, frame: 0, mark: wide ?? 4 },
    },
    {
      set: "List",
      v: `Marker=${marker}`,
      words: [/^List Item \d$/, /^Item \d Text$/],
      measures: ({ boxes, variant }) => {
        const items = boxes([/^List Item \d$/]);
        const [words] = boxes([/^List Item \d$/, /^Item \d Text$/]);
        const [sign] = boxes([/^List Item \d$/, "Mark", mark]);
        return {
          start: words.x,
          apart: items[1].y - items[0].y - items[0].height,
          frame: variant.strokes.length + variant.fills.length,
          // A number ends 4 before the words; a bullet is 5 across.
          mark: wide ? sign.width : words.x - sign.x - sign.width,
        };
      },
    },
  );
{
  // The assistant's buttons (GAP-532). The ring's colours are read from the
  // stylesheet, in its order, as AISearchButton's are drawn.
  const css = fs.readFileSync(
    path.join(ROOT, "packages/styles/src/styles/owned-components.css"),
    "utf8",
  );
  const [, turn] = css.match(
    /\.kozmos-button-ai\.kozmos-button-ai::before,[\s\S]*?conic-gradient\(\s*from 90deg,([\s\S]*?)\n {4}\);/,
  );
  const ring = [...turn.matchAll(/var\((--kozmos-ai-[a-z]+)\)/g)].map(
    ([, name]) =>
      figmaNameOf.get(
        css.match(new RegExp(`${name}: var\\((--[a-z0-9-]+)\\)`))[1],
      ),
  );
  const stopsOf = (paint) =>
    ((paint && paint.gradientStops) || []).map((stop) =>
      boundVariableName({ boundVariables: stop.boundVariables }),
    );
  const mark = ring.slice(0, -1);
  // Green is mixed with the page's ink on an icon: the ramp's next step.
  mark[2] = "Colors/emotional/success/700";
  for (const [set, states, icon] of [
    ["Button", "Default|Loading", "Size=Icon, State=Default"],
    ["IconButton", "Default|Loading", "State=Default"],
    ["SplitButton", "Default|Focus", "State=Default|Focus"],
  ]) {
    const wrong = [];
    const variants = variantsOf(setOf(set), `Variant=AI, State=${states}`);
    for (const variant of variants) {
      const [paint] = visiblePaints(variant.strokes);
      const share = variant.height / variant.width;
      const got = [
        variant.fills.length,
        cornerOf(variant),
        shownNumber(variant, "strokeWeight"),
        variant.strokeAlign,
        variant.strokesIncludedInLayout,
        paint && paint.type,
        stopsOf(paint).join(" "),
        // The sweep turns by true angles, whatever the button's shape.
        paint && JSON.stringify(paint.gradientTransform),
      ].join(", ");
      const want = [
        0,
        16,
        2,
        "INSIDE",
        false,
        "GRADIENT_ANGULAR",
        ring.join(" "),
        JSON.stringify([
          [1, 0, 0],
          [0, share, (1 - share) / 2],
        ]),
      ].join(", ");
      if (got !== want) wrong.push(`${variant.name}: ${got}, not ${want}`);
    }
    ok(
      variants.length > 0 && ring.length === 7 && wrong.length === 0,
      `GAP-532: ${set}'s AI wears the ring of the stylesheet's ${ring.length - 1} colours, 2 wide inside its corner of 16, on no fill (${wrong[0] || `on ${variants.length} variant(s)`})`,
    );
    const icons = variantsOf(setOf(set), `Variant=AI, ${icon}`).flatMap(
      (variant) =>
        layersAt(
          variant,
          set === "SplitButton" ? ["Menu Trigger", "Icon"] : ["Icon"],
        ),
    );
    const drawn = icons.map((node) =>
      node
        .findAll((layer) => layer.type === "VECTOR")
        .flatMap((layer) => visiblePaints(layer.strokes))
        .map((paint) => `${paint.type} ${stopsOf(paint).join(" ")}`)
        .join("; "),
    );
    ok(
      drawn.length > 0 &&
        drawn.every((words) => words === `GRADIENT_LINEAR ${mark.join(" ")}`),
      `GAP-532: ${set}'s AI draws its icon in the same colours, its green a step deeper (${drawn[0] || "no icon"}, on ${drawn.length})`,
    );
    await hold(
      `GAP-532: ${set}'s AI disabled is the disabled pair, with no ring`,
      {
        fill: "semantics-disabled-fill",
        measures: { ring: 0 },
      },
      {
        set,
        v: "Variant=AI, State=Disabled",
        box: [],
        measures: ({ variant }) => ({ ring: variant.strokes.length }),
      },
    );
  }
  await hold(
    "GAP-532: the assistant's words are the page's",
    { words: "primitives-colors-foreground-0" },
    [
      {
        set: "Button",
        v: "Variant=AI, Size=Default|Small|Large, State=Default|Loading",
        words: ["Label Text"],
      },
      {
        set: "SplitButton",
        v: "Variant=AI, State=Default|Focus",
        words: ["Main Action", "Label Text"],
      },
    ],
  );
}

const middleOf = (box) => box.y + box.height / 2;
for (const size of ["Medium", "Large"])
  await hold(
    `GAP-327: what stands before a ${size.toLowerCase()} title is 12 before it, and its middle, the title's and the actions' are one`,
    {
      width: 40,
      height: 40,
      corner: "round",
      measures: { before: 12, title: 0, actions: 0, under: 4 },
    },
    {
      set: "PageHeader",
      v: `Size=${size}`,
      on: "Show Leading",
      box: ["Leading Avatar"],
      measures: ({ box }) => {
        const leading = box(["Leading Avatar"]);
        const title = box(["Title Text"]);
        return {
          before: title.x - leading.x - leading.width,
          title: middleOf(title) - middleOf(leading),
          actions: middleOf(box(["Primary Action"])) - middleOf(leading),
          under: box(["Description Text"]).y - leading.y - leading.height,
        };
      },
    },
  );
await hold(
  "GAP-327: with nothing before it the title starts the header, and the actions are on its middle",
  { measures: { start: 0, actions: 0 } },
  {
    set: "PageHeader",
    v: "",
    measures: ({ box }) => ({
      start: box(["Title Text"]).x - box(["Header Row"]).x,
      actions:
        middleOf(box(["Primary Action"])) - middleOf(box(["Title Text"])),
    }),
  },
);
await hold(
  "GAP-331: a long value is held to three lines, its link 44 tall under it with its words where the value's start",
  {
    height: 44,
    type: { size: 14, line: 20, weight: 500 },
    words: "components-secondary-buttons-themed-button-foreground-content-idle",
    measures: { lines: 3, value: 60, start: 0, under: 0, label: 4 },
  },
  {
    set: "DescriptionList",
    v: "",
    on: "Show Long Value",
    box: ["Read More"],
    words: ["Read More Text"],
    measures: ({ box }) => {
      const value = box(["Value 4"]);
      const label = box(["Label 4"]);
      return {
        lines: value.node.maxLines,
        value: value.height,
        start: box(["Read More Text"]).x - value.x,
        under: box(["Read More"]).y - value.y - value.height,
        label: value.y - label.y - label.height,
      };
    },
  },
);
await hold(
  "GAP-324: a hotspot is a dot of 8 in the theme's fill, with no edge, in the middle of what its ripple grows to",
  {
    width: 8,
    height: 8,
    corner: "round",
    edge: { width: 0 },
    fill: "primitives-colors-theme-500",
    measures: { across: 0, down: 0, room: 32, opacity: 1 },
  },
  {
    set: "Hotspot",
    v: "",
    box: ["Dot"],
    measures: ({ box, variant }) => {
      const dot = box(["Dot"]);
      return {
        across: dot.x + 4 - variant.width / 2,
        down: dot.y + 4 - variant.height / 2,
        room: variant.width,
        opacity: dot.node.opacity === undefined ? 1 : dot.node.opacity,
      };
    },
  },
);
await hold(
  "GAP-324: at rest its still circle is 24 across, at a quarter",
  {
    fill: "primitives-colors-theme-500 25%",
    measures: { across: 24, tall: 24, middle: 0, under: true },
  },
  {
    set: "Hotspot",
    v: "State=Rest",
    box: [],
    wash: ["Still Circle"],
    measures: ({ box, variant }) => ({
      across: box(["Still Circle"]).width,
      tall: box(["Still Circle"]).height,
      middle: box(["Still Circle"]).x + 12 - variant.width / 2,
      under: variant.children[0].name === "Still Circle",
    }),
  },
);
await hold(
  "GAP-322: TreeSelect's field is Select's, 44 with a corner of 16, and its path is in black",
  {
    height: 44,
    corner: 16,
    edge: { width: 1, role: "semantics-border-input" },
    fill: "primitives-colors-background-0",
    type: { size: 14, line: 20, weight: 400 },
    words: "primitives-colors-foreground-0",
    mark: "primitives-colors-foreground-400",
  },
  {
    set: "TreeSelect",
    v: "State=Default, Content=Selected|Open",
    box: ["Tree Select Field"],
    words: ["Value Text"],
    mark: ["Tree Select Field", "Icon"],
  },
);
await hold(
  "GAP-322: with nothing chosen it says so in the muted grey",
  { words: "primitives-colors-foreground-400" },
  {
    set: "TreeSelect",
    v: "State=Default|Focus|Error, Content=Empty",
    words: ["Placeholder Text"],
  },
);
await hold(
  "GAP-322: read only it is grey, with its path in black and its chevron as at rest",
  {
    fill: "primitives-colors-background-100",
    words: "primitives-colors-foreground-0",
    mark: "primitives-colors-foreground-400",
  },
  {
    set: "TreeSelect",
    v: "State=Readonly",
    box: ["Tree Select Field"],
    words: ["Value Text"],
    mark: ["Tree Select Field", "Icon"],
  },
);
await hold(
  "GAP-322: disabled, its fill and its words are the disabled pair, its edge as at rest",
  {
    fill: "semantics-disabled-fill",
    words: "semantics-disabled-foreground",
    mark: "semantics-disabled-foreground",
    edge: { width: 1, role: "semantics-border-input" },
  },
  {
    set: "TreeSelect",
    v: "State=Disabled",
    box: ["Tree Select Field"],
    words: [/^(Placeholder|Value) Text$/],
    mark: ["Tree Select Field", "Icon"],
  },
);
await hold(
  "GAP-322: in error its edge is the danger's, and Error Text says why 6 under it",
  {
    edge: { width: 1, role: "primitives-colors-emotional-danger-600" },
    words: "semantics-emotion-danger-text",
    measures: { over: 6 },
  },
  {
    set: "TreeSelect",
    v: "State=Error",
    on: "Show Error Text",
    box: ["Tree Select Field"],
    words: ["Error Text"],
    measures: ({ box }) => ({ over: box(["Error Text"]).y - 44 }),
  },
);
await hold(
  "GAP-322: its list is 4 under the field and as wide, a corner of 16 and 12 round its rows",
  {
    width: 320,
    corner: 16,
    edge: { width: 1, role: "semantics-border-subtle" },
    fill: "semantics-surface-0",
    measures: { under: 4, side: 12, top: 12, foot: 12, between: 0 },
  },
  {
    set: "TreeSelect",
    v: "Content=Open",
    box: ["Tree Select List"],
    measures: ({ box }) => {
      const list = box(["Tree Select List"]);
      const first = box(["Row 1"]);
      const second = box(["Row 2"]);
      const last = box(["Row 7"]);
      // From inside the list's line, as its padding is.
      return {
        under: list.y - 44,
        side: first.x - list.x - 1,
        top: first.y - list.y - 1,
        foot: list.y + list.height - 1 - last.y - last.height,
        between: second.y - first.y - first.height,
      };
    },
  },
);
await hold(
  "GAP-322: a row is 32 with a corner of 4, a level in is 20, and the chosen one is filled, its words in black and its check 8 after them at the end",
  {
    height: 32,
    corner: 4,
    fill: "primitives-colors-background-100",
    words: "primitives-colors-foreground-0",
    mark: "primitives-colors-theme-600",
    markSize: 16,
    measures: { level: 20, words: 24, before: 8, end: 8 },
  },
  {
    set: "TreeSelect",
    v: "Content=Open",
    box: ["Row 3"],
    words: ["Row 3 Text"],
    mark: ["Row 3", "Check Icon"],
    measures: ({ box }) => {
      const row = box(["Row 3"]);
      const words = box(["Row 3 Text"]);
      const check = box(["Check Icon"]);
      return {
        level: words.x - box(["Row 2 Text"]).x,
        words: words.x - box(["Row 3", "Disclosure Slot"]).x,
        before: check.x - words.x - words.width,
        end: row.x + row.width - check.x - check.width,
      };
    },
  },
);

// --- What a decision settles and no table holds ----------------------------------

section("What a decision settles and no table holds");
const FIELD_LABELS = [
  "Input",
  "PasswordInput",
  "Textarea",
  "NumberInput",
  "OTPInput",
  "Search",
  "Combobox",
  "MultiSelect",
  "DatePicker",
  "DateRangePicker",
  "TimePicker",
  "ColorPicker",
  "ChipInput",
  "FileUpload",
];
// Decisions 301 and 310: a field that cannot be used, or cannot be typed in,
// keeps its label as it is, and with a status the status's words and edge.
const FIELD_BOX = {
  OTPInput: [/^Digit \d Cell$/],
  DateRangePicker: [/^(Start|End) Date Field$/],
  FileUpload: ["FileUpload Dropzone"],
  Select: ["Select Trigger"],
};
for (const [status, ink, line] of [
  ["Default", "primitives-colors-foreground-0", null],
  ["Error", "semantics-emotion-danger-text", "danger-600"],
  ["Warning", "semantics-emotion-alert-text", "alert-800"],
  ["Success", "semantics-emotion-success-text", "success-800"],
]) {
  const places = FIELD_LABELS.filter((set) => set !== "ChipInput")
    .map((set) => ({
      set,
      v: `State=Disabled|Readonly, Status=${status}`,
      words: set === "DateRangePicker" ? [/Label Text$/] : ["Label Text"],
      box: line ? FIELD_BOX[set] || [`${set} Field`] : undefined,
      // A file shown in the drop area's place has no edge of the field's.
      some: set === "FileUpload",
    }))
    .filter(({ set, v }) => variantsOf(setOf(set), v).length > 0);
  await hold(
    `a disabled or a read-only field${line ? ` in ${status.toLowerCase()} keeps the status's label and edge` : " keeps its label's ink"}, in ${places.length} sets`,
    {
      words: ink,
      ...(line
        ? { edge: { width: 1, role: `primitives-colors-emotional-${line}` } }
        : {}),
    },
    places,
  );
}
await hold(
  "a disabled switch that is neither on nor off is filled as one that is on, its dash in the disabled foreground",
  {
    fill: "primitives-colors-background-200",
    edge: { width: 1, role: "semantics-border-subtle" },
    mark: "semantics-disabled-foreground",
  },
  {
    set: "Switch",
    v: "Checked=Mixed, State=Disabled",
    box: ["Switch Track"],
    mark: ["Mixed Dash"],
  },
);
await hold(
  "a disabled chip field keeps its label's ink",
  { words: "primitives-colors-foreground-0" },
  { set: "ChipInput", v: "State=Disabled|Readonly", words: ["Label Text"] },
);
// Decision 318, the colour picker.
await hold(
  "a colour picker's square is 24 with a corner of 6",
  {
    width: 24,
    height: 24,
    corner: 6,
    edge: { width: 1, role: "semantics-border-input" },
  },
  { set: "ColorPicker", v: "", box: ["Selected Color Swatch"] },
);
await hold(
  "a preset is 32 with a corner of 8",
  {
    width: 32,
    height: 32,
    corner: 8,
    edge: { width: 1, role: "semantics-border-input" },
  },
  { set: "ColorPicker", v: "Content=Open", box: [/^Preset Swatch \d+$/] },
);
await hold(
  "the ring round the chosen preset is 40 with a corner of 12 and a line of 2",
  {
    width: 40,
    height: 40,
    corner: 12,
    edge: { width: 2, role: "primitives-colors-theme-600" },
  },
  { set: "ColorPicker", v: "Content=Open", box: ["Preset Ring"] },
);
// Slider's control is its thumb's 20, 6 under its label.
for (const [set, steps] of [
  ["Slider", []],
  ["ColorPicker", ["Hue Slider"]],
  ["ColorPicker", ["Opacity Slider"]],
]) {
  const wrong = [];
  const variants = variantsOf(setOf(set), steps.length ? "Content=Open" : "");
  for (const variant of variants) {
    const label = layersAt(variant, [...steps, "Label Text"])[0];
    const control = layersAt(variant, [...steps, "Slider Control"])[0];
    const from = boxOf(variant, label);
    const to = boxOf(variant, control);
    const gap = to.y - from.y - from.height;
    if (shownNumber(control, "height") !== 20 || to.height !== 20 || gap !== 6)
      wrong.push(
        `${variant.name}: ${shownNumber(control, "height")} (${to.height}), ${gap}`,
      );
  }
  ok(
    wrong.length === 0,
    `${set}${steps.length ? `'s ${steps[0]}` : ""}: the control is 20 tall, 6 under its label (${wrong.length} of ${variants.length}: ${wrong[0] || "none"})`,
  );
}
// A footer's two buttons are both the ordinary Button: 16 at the label's
// sides, 44 tall, 8 apart. The main one was the large one in Dialog, 32 at the
// sides. They stay the instances the file has, only their size changes.
for (const name of FOOTERS) {
  const footers = footerActions(name);
  const was = footersBefore.get(name);
  const wrong = [];
  footers.forEach(({ variant, footer, actions }, index) => {
    const [second, main] = actions;
    if (!second || !main) {
      wrong.push(`${variant.name}: a button is missing`);
      return;
    }
    const got = actions.map((action) =>
      [
        axesOf(action.mainComponent).Size,
        shownNumber(action, "paddingLeft"),
        shownNumber(action, "paddingRight"),
        action.height,
      ].join(" "),
    );
    const apart = main.x - second.x - second.width;
    if (got.some((words) => words !== "Default 16 16 44") || apart !== 8)
      wrong.push(`${variant.name}: ${got.join(" and ")}, ${apart} apart`);
    if (main.x + main.width > footer.width)
      wrong.push(`${variant.name}: the main button leaves the footer`);
    // An Update draws the other two's footers anew, and always has.
    if (
      name === "Dialog" &&
      was[index] &&
      actions.some((action, at) => action.id !== was[index][at].id)
    )
      wrong.push(`${variant.name}: a button is another node than it was`);
    // A dialog's footer of a status is new, and was no width.
    if (!was[index]) return;
    const less = was[index][1].width - main.width;
    if (less !== (name === "Dialog" ? 32 : 0))
      wrong.push(`${variant.name}: the main button is ${less} narrower`);
  });
  ok(
    footers.length > 0 && wrong.length === 0,
    `${name}'s footer: both buttons are the default size, 16 at the sides, 44 tall and 8 apart, the main one ${name === "Dialog" ? "32 narrower and the same instance" : "as wide as it was"} (${wrong.length} in ${footers.length}: ${wrong.slice(0, 2).join("; ") || "none"})`,
  );
}
{
  const left = footerAudit();
  const large = footerAuditBefore.filter(
    (words) => words === "dialog-footer-action-size Primary Action",
  );
  ok(
    left.length === 0 && large.length === footersBefore.get("Dialog").length,
    `Dialog's audit names a main button of the large size, and none after the Update (before ${footerAuditBefore.join(", ") || "none"}; after ${left.join(", ") || "none"})`,
  );
}
// A field's chips: 8 from its outer edge, 6 apart, 28 tall.
for (const set of ["MultiSelect", "ChipInput"]) {
  const wrong = [];
  const variants = variantsOf(
    setOf(set),
    set === "ChipInput"
      ? "Content=Filled"
      : // Mixed, several places at once, shows no chip.
        "Content=Selected, State=Default|Focus|Disabled|Readonly",
  );
  for (const variant of variants) {
    const box = boxOf(variant, layersAt(variant, [`${set} Field`])[0]);
    const chips = layersAt(variant, [new RegExp(`^${set} Chip \\d$`)]).map(
      (chip) => boxOf(variant, chip),
    );
    if (chips.length < 2) {
      wrong.push(`${variant.name}: ${chips.length} chip(s)`);
      continue;
    }
    const got = [
      chips[0].x - box.x,
      chips[0].y - box.y,
      box.y + box.height - chips[0].y - chips[0].height,
      chips[1].x - chips[0].x - chips[0].width,
      chips[0].height,
      shownNumber(box.node, "itemSpacing"),
      box.node.counterAxisSpacing ?? 6,
    ].map((value) => Math.round(value * 100) / 100);
    if (got.join() !== "8,8,8,6,28,6,6")
      wrong.push(`${variant.name}: ${got.join(", ")}`);
  }
  ok(
    wrong.length === 0,
    `${set}: a chip is 8 from the field's edge, 28 tall and 6 from the next (${wrong.length} of ${variants.length}: ${wrong[0] || "none"})`,
  );
}

// --- What no table says ------------------------------------------------------------

section("What no table says");
{
  // Everything that cannot be used is grey, and nothing fades (decision 301).
  const faded = [];
  let off = 0;
  for (const { name } of SEQUENCE)
    for (const variant of setOf(name).children) {
      if (!/Disabled|Unavailable|Pending|=Full\b|Submitting/.test(variant.name))
        continue;
      off += 1;
      const walk = (node) => {
        // A wash, a glass surface's edge and a rule are layers at a strength
        // of their own, in every state.
        const own = /Wash|Tint|Glass|Edge|Divider|Ring|Band|Cone/;
        if (node.opacity !== undefined && node.opacity !== 1)
          if (!own.test(node.name))
            faded.push(
              `${name}, ${variant.name}: ${node === variant ? "all of it" : node.name} at ${node.opacity}`,
            );
        for (const child of node.children || []) walk(child);
      };
      walk(variant);
    }
  ok(
    off > 100 && faded.length === 0,
    `nothing that cannot be used is faded, in ${off} variants (${faded.length}: ${faded.slice(0, SHOW_ROWS ? 40 : 4).join("; ") || "none"})`,
  );

  // Three distances the lists settled that Figma had already.
  const [chevron] = setOf("Menu")
    .children.filter((variant) => variant.name === "Content=Submenu")
    .flatMap((variant) => layersAt(variant, ["Submenu Icon"]));
  const words = chevron?.parent.children.filter((node) => node.type === "TEXT");
  ok(
    chevron &&
      shownNumber(chevron.parent, "itemSpacing") === 8 &&
      words.length === 1 &&
      words[0].layoutGrow === 1,
    `Menu: a row that opens another keeps its chevron 8 clear of its words (${chevron && shownNumber(chevron.parent, "itemSpacing")})`,
  );
  const trails = setOf("Breadcrumb").children.map((variant) =>
    shownNumber(variant, "itemSpacing"),
  );
  ok(
    trails.length > 0 && trails.every((gap) => gap === 8),
    `Breadcrumb: 8 between a name and the next mark (${trails.join(", ")})`,
  );
  const lines = setOf("MapControlButton").children.flatMap((variant) =>
    layersAt(variant, ["Control Button", "Icon"]).flatMap((icon) =>
      icon
        .findAll((node) => node.type === "VECTOR")
        .map((vector) => `${icon.width}: ${vector.strokeWeight}`),
    ),
  );
  ok(
    lines.length > 0 && lines.every((line) => line === "24: 2"),
    `MapControlButton: the icon is 24 with a line of 2 (${[...new Set(lines)].join("; ")})`,
  );
  const cars = setOf("SaveLocationCard").children.map((variant) =>
    layersAt(variant, ["Location Disc", "Location Disc Icon"])
      .map((icon) => (icon.mainComponent ? icon.mainComponent.name : icon.type))
      .join("+"),
  );
  ok(
    cars.length === 2 && cars.every((name) => name === "Icon / car-01"),
    `SaveLocationCard: the disc holds the car (${cars.join("; ")})`,
  );
}

// packages/react/src/recipes/bottom-navigation.ts, compact, which no table
// has a row for: the bar, a tile, and the chosen one.
section("BottomNavigation, as its recipe draws it");
{
  const variants = setOf("BottomNavigation").children;
  const role = (paints) => {
    const shown = (paints || []).filter((paint) => paint.visible !== false);
    return shown.length ? shown.map((paint) => inkOf(paint)).join("+") : "none";
  };
  const every = (what, read, wanted) => {
    const seen = new Set(variants.flatMap(read).map(String));
    ok(
      variants.length === 12 && seen.size === 1 && seen.has(wanted),
      `BottomNavigation: ${what}: ${wanted} (${[...seen].join("; ") || "nothing"})`,
    );
  };
  const tiles = (variant) =>
    variant.children.filter((node) => /^Item \d$/.test(node.name));
  const chosen = (variant) =>
    /Active=(One|Two|Three|Four|Five)/.exec(variant.name)[1];
  const isOn = (variant, tile) =>
    ["One", "Two", "Three", "Four", "Five"].indexOf(chosen(variant)) ===
    Number(tile.name.slice(5)) - 1;
  const iconOf = (tile) => tile.findOne((node) => node.type === "INSTANCE");
  const lineOf = (icon) =>
    role(icon.findOne((node) => node.type === "VECTOR").strokes);
  const wordsOf = (tile) => tile.findOne((node) => node.type === "TEXT");

  every(
    "the bar is flat on the page's ground with a line at its top alone",
    (variant) =>
      [
        variant.height,
        cornerOf(variant),
        role(variant.fills),
        role(variant.strokes),
        [
          variant.strokeTopWeight,
          variant.strokeRightWeight,
          variant.strokeBottomWeight,
          variant.strokeLeftWeight,
        ].join("/"),
        (variant.effects || []).length,
        variant.strokesIncludedInLayout,
      ].join(" "),
    `64 0 Colors/background/0 Border/Subtle 1/0/0/0 0 false`,
  );
  every(
    "the tiles are 8 in from its ends and 4 apart",
    (variant) => {
      const all = tiles(variant);
      const last = all[all.length - 1];
      return [
        ...all
          .slice(1)
          .map((tile, index) => all[index].x + all[index].width + 4 - tile.x),
        all[0].x - 8,
        variant.width - last.x - last.width - 8,
      ].map((room) => Math.round(room * 100) / 100);
    },
    "0",
  );
  every(
    "a tile is as tall as the bar, its corner 16, 6 in on every side, 4 from the icon's box to the word",
    (variant) =>
      tiles(variant).map((tile) =>
        [
          tile.height,
          cornerOf(tile),
          tile.paddingTop,
          tile.paddingRight,
          tile.paddingBottom,
          tile.paddingLeft,
          tile.itemSpacing,
        ].join(" "),
      ),
    "64 16 6 6 6 6 4",
  );
  every(
    "an icon is 20 in the middle of a box of 24",
    (variant) =>
      tiles(variant).map((tile) => {
        const icon = iconOf(tile);
        const box = icon.parent;
        return [icon.width, box.width, box.height, icon.x, icon.y].join(" ");
      }),
    "20 24 24 2 2",
  );
  every(
    "the word is 11 on 14, medium",
    (variant) =>
      tiles(variant).map((tile) => {
        const words = wordsOf(tile);
        return `${words.fontSize}/${words.lineHeight.value} ${words.fontName.style}`;
      }),
    "11/14 Medium",
  );
  every(
    "the chosen tile is on the muted fill, its icon and its word in the theme's blue",
    (variant) =>
      tiles(variant)
        .filter((tile) => isOn(variant, tile))
        .map((tile) =>
          [
            role(tile.fills),
            lineOf(iconOf(tile)),
            role(wordsOf(tile).fills),
          ].join(" "),
        ),
    "Colors/background/100 Colors/theme/600 Colors/theme/600",
  );
  every(
    "any other is on nothing, its icon and its word in the ordinary ink",
    (variant) =>
      tiles(variant)
        .filter((tile) => !isOn(variant, tile))
        .map((tile) =>
          [
            role(tile.fills),
            lineOf(iconOf(tile)),
            role(wordsOf(tile).fills),
          ].join(" "),
        ),
    "none Colors/foreground/0 Colors/foreground/0",
  );
}

// --- Smooth corners --------------------------------------------------------------

section("Smooth corners");
{
  const SMOOTH = 0.6;
  const wrong = new Map();
  let fixed = 0;
  let round = 0;
  for (const { name } of SEQUENCE) {
    const set = setOf(name);
    const walk = (node, variant) => {
      // A part inside takes its corner from its own set.
      if (node.type !== "ELLIPSE" && "cornerRadius" in node) {
        const corner = cornerOf(node);
        const largest = Math.max(0, ...String(corner).split("/").map(Number));
        const least = Math.min(node.width, node.height);
        const want = largest > 0 && largest < least / 2 ? SMOOTH : 0;
        if (largest > 0) {
          if (want) fixed += 1;
          else round += 1;
          if ((node.cornerSmoothing || 0) !== want) {
            const at = `${name} / ${node === variant ? "the variant" : node.name}: ${node.cornerSmoothing || 0} at ${corner} on ${Math.round(node.width)}x${Math.round(node.height)}, not ${want}`;
            wrong.set(at, (wrong.get(at) || 0) + 1);
          }
        }
      }
      for (const child of node.children || [])
        if (node.type !== "INSTANCE") walk(child, variant);
    };
    for (const variant of set.children) walk(variant, variant);
  }
  ok(
    wrong.size === 0 && fixed > 0 && round > 0,
    `every fixed corner is ${SMOOTH * 100}% smooth and no round one is, on ${fixed} fixed and ${round} round (${wrong.size}: ${[...wrong.keys()].slice(0, 6).join("; ") || "none"})`,
  );
}

// --- What an Update must not move ------------------------------------------------

section("What an Update must not move");
{
  // Each axis at the value that draws what the set drew without it.
  const AXES_ADDED = {
    AICompanionPanel: "Header=Default",
    Dialog: "Tone=Default",
    List: "Marker=None",
    Rating: "Size=Default, ThumbsUpFirst=False",
    RouteSummary: "Layout=Estimate, LiveStatus=None",
    Tag: "Emotion=None",
  };
  const VARIANTS_ADDED = {
    AICompanionPanel: 1,
    Button: 12,
    ChipInput: 4,
    ContextMenu: 1,
    Dialog: 8,
    IconButton: 9,
    List: 2,
    Rating: 29,
    RouteSummary: 5,
    SplitButton: 9,
    Tag: 24,
  };
  const SETS_ADDED = ["ResizeHandle", "TreeSelect", "Hotspot"];
  const TREE_ADDED = ["Check Disabled", "Actions Always"];
  const ERROR_ADDED = ["Error Text", "Show Error Text"];
  const shownAndSaid = (names) =>
    names.flatMap((name) => [name, `${name} Text`]);
  const PROPERTIES_ADDED = {
    AICompanionPanel: ["Actions Slot", "Show Actions"],
    AIMessage: ["Activity Text"],
    DescriptionList: [
      "Show Long Value",
      "Label 4 Text",
      "Value 4 Text",
      "Show Read More",
      "Read More Text",
    ],
    NavigationItem: ["Rail Count", "Rail Dot", "Rail Count Text"],
    PageHeader: ["Leading Slot", "Show Leading"],
    POIResultCard: [
      "Category Text",
      ...shownAndSaid([
        "Hours Open",
        "Hours Soon",
        "Hours Closed",
        "Travel Time",
        "Nearby",
      ]),
    ],
    RouteOptionCard: ["Option Duration Text"],
    RouteSummary: [
      "End Route",
      "Destination Text",
      "Location Text",
      "Duration Text",
      "Route Distance Text",
      "Arrival Text",
      "Available Text",
      "Busy Text",
      "Unknown Text",
      "Stale Status Text",
      "Stale Time Text",
    ],
    Search: ERROR_ADDED,
    SegmentedControl: ERROR_ADDED,
    Select: ERROR_ADDED,
    Slider: ERROR_ADDED,
    Textarea: ERROR_ADDED,
    TreeChildItem: TREE_ADDED,
    TreeItem: TREE_ADDED,
    TreeParentItem: TREE_ADDED,
    WayfindingCard: ["Input Row"],
  };
  const inWords = (added) =>
    Object.keys(added)
      .sort()
      .map((name) => `${name} ${added[name]}`)
      .join("; ");
  const moved = [];
  const grown = [];
  const properties = [];
  const gone = [];
  for (const { name } of SEQUENCE) {
    const set = setOf(name);
    const was = before.get(name);
    if (!was) continue;
    // A variant keeps its place, its id and its name, which ends in the first
    // value of an axis the set has gained; what is new comes after them.
    const kept = set.children.slice(0, was.variants.length);
    const more = AXES_ADDED[name] ? `, ${AXES_ADDED[name]}` : "";
    if (
      set.id !== was.id ||
      kept.map((node) => `${node.id} ${node.name}`).join("|") !==
        was.variants.map((variant) => `${variant}${more}`).join("|")
    )
      moved.push(name);
    if (set.children.length > kept.length)
      grown.push(`${name} ${set.children.length - kept.length}`);
    const is = Object.keys(set.componentPropertyDefinitions);
    const added = is.filter((key) => !was.properties.includes(key));
    const lost = was.properties.filter((key) => !is.includes(key));
    if (added.length || lost.length)
      properties.push(
        `${name} +[${added
          .map((key) => key.split("#")[0])
          .sort()
          .join(
            ", ",
          )}]${lost.length ? ` -[${lost.map((key) => key.split("#")[0]).join(", ")}]` : ""}`,
      );
    const now = layerPaths(set);
    for (const layer of was.layers)
      if (!now.has(layer)) gone.push(`${name}${layer}`);
  }
  ok(
    moved.length === 0,
    `every set and every variant keeps its place, its node id and its name, but for the value of an axis that is new (${inWords(AXES_ADDED)}) (${moved.join(", ") || "none moved"})`,
  );
  ok(
    grown.sort().join("; ") === inWords(VARIANTS_ADDED),
    `the variants that are new are these, after the ones that were there: ${inWords(VARIANTS_ADDED)} (${grown.join("; ") || "none"})`,
  );
  ok(
    NEW_SETS.join(", ") === SETS_ADDED.join(", "),
    `the sets that are new are ${SETS_ADDED.join(", ")} (${NEW_SETS.join(", ") || "none"})`,
  );
  const wanted = Object.keys(PROPERTIES_ADDED)
    .sort()
    .map(
      (name) =>
        `${name} +[${PROPERTIES_ADDED[name].slice().sort().join(", ")}]`,
    )
    .join("; ");
  ok(
    properties.sort().join("; ") === wanted,
    `the properties that are new are these, and none is lost: ${wanted} (${properties.join("; ") || "no change"})`,
  );
  if (SHOW_ROWS) console.log(`  layers gone: ${gone.join("; ") || "none"}`);

  const rest = (node, x, y) => ({
    name: node.name,
    type: node.type,
    visible: node.visible,
    layoutMode: node.layoutMode,
    layoutPositioning: node.layoutPositioning,
    strokes: node.strokes,
    strokeWeight: node.strokeWeight,
    strokesIncludedInLayout: node.strokesIncludedInLayout,
    constraints: node.constraints,
    absoluteBoundingBox: {
      x: x + (node.x || 0),
      y: y + (node.y || 0),
      width: node.width,
      height: node.height,
    },
    children: (node.children || []).map((child) =>
      rest(child, x + (node.x || 0), y + (node.y || 0)),
    ),
  });
  // Text's Display variants are read as overlapping before the Update too: the
  // mock has no font to measure a line of 48 by.
  const verified = [];
  const audited = [];
  const context = today.createVariableContext(
    tokens.collections,
    tokens.variables,
  );
  for (const { name } of SEQUENCE) {
    const set = setOf(name);
    const drawn = rest(set, 0, 0);
    verified.push(
      ...strokeLayoutsThatDisagree(name, set),
      ...(name === "Text" ? [] : variantsThatOverlap(name, drawn)),
      ...layersShortOfTheirFrame(name, drawn),
      ...propertiesBoundToNoLayer(set).map(
        (property) => `${name}: ${property} drives no layer`,
      ),
    );
    const contrast = today.auditComponentContrast(set, set.children, context);
    if (
      contrast.byMode.length !== 2 ||
      contrast.textFailures > 0 ||
      contrast.nonTextFailures > 0
    )
      audited.push(
        `${name}: ${contrast.textFailures} texts and ${contrast.nonTextFailures} others, ${JSON.stringify(contrast.failures.slice(0, 1))}`,
      );
  }
  ok(
    verified.length === 0,
    `no edge laid out in some variants alone, no variant over another, no layer short of its frame, no property without a layer (${verified.length}: ${verified.slice(0, SHOW_ROWS ? 60 : 6).join("; ") || "none"})`,
  );
  ok(
    audited.length === 0,
    `the colour audit is clean on all ${SEQUENCE.length} sets in Light and Dark (${audited.length}: ${audited.slice(0, SHOW_ROWS ? 60 : 4).join("; ") || "no failure"})`,
  );
}

// --- Summary ---------------------------------------------------------------------

section(
  `Not drawn in Figma: ${notDrawn.length} rows or parts of one${SHOW_ROWS ? "" : " (--rows lists them)"}`,
);
if (SHOW_ROWS) for (const row of notDrawn) console.log(`  -    ${row}`);
if (SHOW_ROWS)
  for (const row of heldElsewhere) console.log(`  =    ${row} held`);
console.log(
  `\n${passes} passed, ${failures} failed — ${path.relative(ROOT, PLUGIN)}`,
);
process.exit(failures === 0 ? 0 : 1);
