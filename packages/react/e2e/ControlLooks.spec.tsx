import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import {
  ControlLook,
  DisabledWords,
  RedToast,
  TenStars,
} from "./ControlLooks.fixture";

// How every control and field looks when it is disabled, read only or in
// error, held to one table (decisions 301, 310 and 311): SwiftUI's and
// Compose's tests read the same file. Each row is read in both themes, then
// once more with every role it may name in a colour of its own, so a part
// that draws the right grey from the wrong token fails too.

interface Row {
  height?: number;
  corner?: number | "round";
  edge?: { width: number; role?: string };
  fill?: string;
  words?: string;
  mark?: string;
  apart?: number;
}

const { parts } = JSON.parse(
  readFileSync(
    join(__dirname, "../../../scripts/component-looks/controls.json"),
    "utf8",
  ),
) as { parts: Record<string, Record<string, Row>> };

/** Where a part draws each thing: a selector, and what paints a mark. */
interface Where {
  box: string;
  words?: string;
  mark?: string;
  paints?: "color" | "background-color";
}

const input = { box: "input", words: "input" };
const inField = (mark: string): Where => ({ ...input, mark });
const chipIn = (field: string): Where => ({
  box: `${field} .rounded-pill.border`,
  words: `${field} .truncate`,
  mark: `${field} .kozmos-chip-remove`,
});

const WHERE: Record<string, Where | ((state: string) => Where)> = {
  Input: input,
  PasswordInput: inField("button svg"),
  Textarea: { box: "textarea", words: "textarea" },
  NumberInput: input,
  "NumberInput step": { box: "button", mark: "button svg" },
  OTPInput: input,
  Search: inField("svg"),
  SearchBar: { box: ".shadow-floating", words: "input", mark: "svg" },
  Select: { box: "button", words: "button > span", mark: "button svg" },
  Combobox: inField(".kozmos-combobox-action:last-child svg"),
  MultiSelect: {
    box: ".kozmos-multiselect-field",
    words: "input",
    mark: ".kozmos-combobox-action:last-child svg",
  },
  "MultiSelect chip": chipIn(".kozmos-multiselect-field"),
  ChipInput: { box: ".kozmos-chip-input", words: "input" },
  "ChipInput chip": chipIn(".kozmos-chip-input"),
  DatePicker: inField(".kozmos-date-picker-trigger svg"),
  DateRangePicker: inField(".kozmos-date-picker-trigger svg"),
  TimePicker: inField(".kozmos-date-picker-trigger svg"),
  ColorPicker: {
    box: "input[type=text]",
    words: "input[type=text]",
    mark: "button svg",
  },
  FileUpload: {
    box: "button",
    words: "button span span",
    mark: "button svg",
  },
  Checkbox: { box: "button", words: "label", mark: "button svg" },
  Radio: { box: "button", words: "label", mark: "button svg" },
  "Radio card": {
    box: "button",
    words: "button .font-medium",
    mark: "button svg",
  },
  "Radio tile": {
    box: "button",
    words: "button .font-medium",
    mark: "button svg",
  },
  Switch: {
    box: "button",
    words: "label",
    mark: "button > span",
    paints: "background-color",
  },
  Chip: {
    box: ".rounded-pill.border",
    words: ".truncate",
    mark: "svg",
  },
  SegmentedControl: {
    box: ":has(> .kozmos-segment)",
    words: "[data-state=off]",
  },
  "SegmentedControl chosen": {
    box: "[data-state=on]",
    words: "[data-state=on]",
  },
  "SegmentedControl one segment": {
    box: "[data-state=off]",
    words: "[data-state=off]",
  },
  ToggleButton: { box: "button", words: "button", mark: "button svg" },
  "Slider track": { box: ".h-2" },
  "Slider range": { box: ".h-2 > span" },
  "Slider thumb": { box: "[role=slider]" },
  "Listbox option": {
    // The last: the list's first option is its active one, in the hover fill.
    box: "[role=option]:last-child",
    words: "[role=option]:last-child .kozmos-option-label",
    mark: ".kozmos-option-check",
  },
  "Rating star": (state) => ({
    box: state === "rest" ? ".kozmos-rating-option" : "svg",
    mark: "svg",
  }),
  "Tabs tab": {
    box: "[role=tab][aria-selected=false]",
    words: "[role=tab][aria-selected=false]",
  },
  NavigationItem: {
    box: "button",
    words: "button .truncate",
    mark: "button svg",
  },
  "NavigationItem rail": {
    box: "button",
    words: "button .line-clamp-2",
    mark: "button svg",
  },
  "Menu item": { box: "[role=menuitem]", words: "[role=menuitem]" },
  "Menu shortcut": { box: "[role=menuitem]", words: "[role=menuitem] > span" },
  "Tree row": {
    box: "[role=treeitem]",
    words: "[role=treeitem] .truncate",
    mark: "[role=treeitem] > .text-muted-foreground:not(:empty), [role=treeitem] > :nth-child(3)",
  },
  "Tree check": { box: "[data-tree-check]", mark: "[data-tree-check] svg" },
  "Calendar day": (state) => {
    const day =
      state === "disabled-on"
        ? "[data-day='2026-12-10']"
        : "[data-day='2026-12-23']";
    return { box: day, words: day };
  },
  // December is the first month, so there is none before it: the button at
  // its end is off in a calendar that is not.
  "Calendar month button": (state) => ({
    box: `.kozmos-calendar-nav-button:${state === "rest" ? "enabled" : "disabled"}`,
    mark: `.kozmos-calendar-nav-button:${state === "rest" ? "enabled" : "disabled"} svg`,
  }),
  "Calendar month button at its limit": {
    box: ".kozmos-calendar-nav-button:disabled",
    mark: ".kozmos-calendar-nav-button:disabled svg",
  },
  "DateRangePicker month button at its limit": {
    box: ".kozmos-calendar-nav-button:disabled",
    mark: ".kozmos-calendar-nav-button:disabled svg",
  },
  CategoryTile: {
    box: ".kozmos-category-tile-square",
    words: "button > :nth-child(2)",
    mark: "svg",
  },
  RouteOptionCard: { box: "button", words: "button .truncate", mark: "svg" },
  "Toast action": { box: "li button", words: "li button" },
  LocationPin: {
    box: ".kozmos-location-pin-pill",
    words: ".kozmos-location-pin-pill",
  },
  "LocationPin featured": { box: ".kozmos-location-pin-tile", mark: "svg" },
  "Accordion trigger": { box: "button", words: "button" },
};

/**
 * What of a row the part does not draw, in words. A colour is what the page
 * shows: a part with no fill of its own shows the one behind it, and one
 * under any opacity is faded, whatever its colours say.
 */
const unlike = (root: Locator, row: Row, where: Where) =>
  root.evaluate(
    (look, { row, where }) => {
      const wrong: string[] = [];
      // A menu fades in: read as it comes to rest.
      for (const motion of document.getAnimations()) motion.finish();
      // Menus and toasts are drawn in the provider's own layer.
      const scope = look.closest("[data-kozmos-root]") ?? document.body;
      const probe = document.createElement("i");
      look.append(probe);
      const role = (name: string) => {
        probe.style.color = `var(--${name})`;
        return getComputedStyle(probe).color;
      };
      const find = (selector: string) => {
        const found =
          look.querySelector(selector) ??
          scope.querySelector(selector) ??
          document.querySelector(selector);
        if (!found) wrong.push(`nothing at ${selector}`);
        return found;
      };
      const compare = (what: string, got: unknown, want: unknown) => {
        if (got !== want) wrong.push(`${what} ${got}, not ${want}`);
      };
      const colour = (what: string, got: string, name: string) => {
        if (got !== role(name)) wrong.push(`${what} ${got}, not ${name}`);
      };
      const unfaded = (what: string, element: Element) => {
        let opacity = 1;
        for (let at: Element | null = element; at; at = at.parentElement)
          opacity *= Number(getComputedStyle(at).opacity);
        compare(`${what}'s opacity`, opacity, 1);
      };

      const box = find(where.box);
      if (box) {
        const style = getComputedStyle(box);
        const { height } = box.getBoundingClientRect();
        unfaded("the part", box);
        if (row.height !== undefined)
          compare("height", Math.round(height * 10) / 10, row.height);
        if (row.corner !== undefined) {
          const corner = parseFloat(style.borderTopLeftRadius);
          if (row.corner === "round")
            compare("round", corner >= height / 2, true);
          else compare("corner", corner, row.corner);
        }
        if (row.edge) {
          compare("edge", parseFloat(style.borderTopWidth), row.edge.width);
          if (row.edge.role)
            colour("edge", style.borderTopColor, row.edge.role);
        }
        if (row.fill) {
          let at: Element | null = box;
          while (
            at &&
            getComputedStyle(at).backgroundColor === "rgba(0, 0, 0, 0)"
          )
            at = at.parentElement;
          colour(
            "fill",
            at ? getComputedStyle(at).backgroundColor : "none",
            row.fill,
          );
        }
        if (row.apart !== undefined && box.nextElementSibling)
          compare(
            "apart",
            box.nextElementSibling.getBoundingClientRect().left -
              box.getBoundingClientRect().left,
            row.apart,
          );
      }
      if (row.words && where.words) {
        const words = find(where.words);
        if (words) {
          const style = getComputedStyle(words);
          unfaded("the words", words);
          colour("words", style.color, row.words);
          // WebKit paints text in its own property where one is set.
          colour(
            "words painted",
            style.getPropertyValue("-webkit-text-fill-color"),
            row.words,
          );
        }
      }
      if (row.mark && where.mark) {
        const mark = find(where.mark);
        if (mark) {
          unfaded("the mark", mark);
          colour(
            "mark",
            getComputedStyle(mark).getPropertyValue(where.paints ?? "color"),
            row.mark,
          );
        }
      }
      probe.remove();
      return wrong;
    },
    { row, where },
  );

// Each role in a colour of its own, whatever the theme gives it.
const roles = [
  ...new Set(
    Object.values(parts)
      .flatMap((states) => Object.values(states))
      .flatMap((row) => [row.fill, row.words, row.mark, row.edge?.role])
      .filter((name): name is string => Boolean(name)),
  ),
].sort();
const roleColours = Object.fromEntries(
  roles.map((name, index) => [`--${name}`, `rgb(200, 40, ${index * 9})`]),
);

test("every part of the table is drawn here", () => {
  expect(Object.keys(WHERE).sort()).toEqual(Object.keys(parts).sort());
});

for (const [part, states] of Object.entries(parts))
  test(`${part} looks as the table says`, async ({ mount, page }) => {
    const found: string[] = [];
    for (const [state, row] of Object.entries(states)) {
      const at = WHERE[part];
      const where = typeof at === "function" ? at(state) : at;
      for (const [name, theme, tokens] of [
        ["light", "light", undefined],
        ["dark", "dark", undefined],
        ["by role", "light", roleColours],
      ] as const) {
        const look = await mount(
          <ControlLook
            part={part}
            state={state}
            theme={theme}
            tokens={tokens}
          />,
        );
        for (const wrong of await unlike(page.getByTestId("look"), row, where))
          found.push(`${state}, ${name}: ${wrong}`);
        await look.unmount();
      }
    }
    expect(found).toEqual([]);
  });

// Windows' high contrast mode repaints every colour that is not one of its
// own, so a grey says nothing there. The disabled pair becomes the system's
// GrayText on its Canvas: without it, a disabled row, chip or option that is
// not a native control reads as one that works (decision 301 took the fading
// that told them apart).
test("in forced colours what is disabled is the system's grey", async ({
  mount,
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "forced colours are emulated in Chromium",
  );
  await page.emulateMedia({ forcedColors: "active" });
  const found: string[] = [];
  let read = 0;
  for (const [part, states] of Object.entries(parts))
    for (const [state, row] of Object.entries(states)) {
      const at = WHERE[part];
      const { words } = typeof at === "function" ? at(state) : at;
      if (!state.startsWith("disabled") || !row.words || !words) continue;
      const look = await mount(
        <ControlLook part={part} state={state} theme="light" />,
      );
      const drawn = await page.getByTestId("look").evaluate((root, words) => {
        const element =
          root.querySelector(words) ?? document.querySelector(words);
        const probe = document.createElement("i");
        probe.style.color = "GrayText";
        root.append(probe);
        const grey = getComputedStyle(probe).color;
        probe.remove();
        return { grey, ink: element && getComputedStyle(element).color };
      }, words);
      read += 1;
      if (drawn.ink !== drawn.grey)
        found.push(`${part}, ${state}: ${drawn.ink}, not ${drawn.grey}`);
      await look.unmount();
    }
  expect(found).toEqual([]);
  expect(read).toBeGreaterThan(30);
});

test("every word of a disabled part follows the disabled foreground", async ({
  mount,
  page,
}) => {
  const ink = "rgb(200, 40, 9)";
  await mount(
    <DisabledWords tokens={{ "--semantics-disabled-foreground": ink }} />,
  );
  const words = await page.getByTestId("look").evaluate((root) => {
    const found: Record<string, string> = {};
    const text = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (text.nextNode()) {
      const at = text.currentNode.parentElement!;
      const said = text.currentNode.textContent!.trim();
      const off = at.closest(
        ":disabled, [aria-disabled='true']:not([data-outside])",
      );
      if (said && off && at.getBoundingClientRect().width > 1)
        found[said] = getComputedStyle(at).color;
    }
    return found;
  });
  expect(Object.keys(words)).toEqual(
    expect.arrayContaining(["Select a fruit", "PNG, 2 MB", "4"]),
  );
  expect(Object.entries(words).filter(([, colour]) => colour !== ink)).toEqual(
    [],
  );
});

test("a disabled action reads on a toast of the app's own red", async ({
  mount,
  page,
}) => {
  await mount(<RedToast />);
  const action = page.getByRole("button", { name: "Undo" });
  await expect(action).toBeDisabled();
  const { fill, want } = await action.evaluate((button) => {
    const probe = document.createElement("i");
    probe.style.color = "var(--semantics-disabled-fill)";
    button.append(probe);
    const want = getComputedStyle(probe).color;
    probe.remove();
    return { fill: getComputedStyle(button).backgroundColor, want };
  });
  expect(fill).toBe(want);
});

test("ten stars wrap in a narrow page, each still 44", async ({
  mount,
  page,
}) => {
  await mount(<TenStars />);
  const stars = page.getByRole("radio");
  await expect(stars).toHaveCount(10);
  const room = (await page.getByTestId("look").boundingBox())!;
  for (const star of await stars.all()) {
    const box = (await star.boundingBox())!;
    expect([box.width, box.height]).toEqual([44, 44]);
    expect(box.x + box.width).toBeLessThanOrEqual(room.x + room.width);
  }
});
