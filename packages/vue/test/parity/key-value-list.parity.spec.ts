// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import * as React from "react";
import * as KozmosReactDashboard from "@kozmos-ds/react/dashboard";
import { h, shallowRef } from "vue";
import {
  KozmosKeyValueList,
  KozmosPropertyField,
  type KozmosKeyValueRow,
} from "../../src/dashboard/index";
import {
  all,
  describedBy,
  inBoth,
  input,
  keyboard,
  nameOf,
  one,
  tabStops,
  withText,
  type Pair,
} from "./dashboard";
import { typeInto } from "./mounted-both";
import {
  e,
  mountReact,
  mountVue,
  press,
  serverBoth,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";

/**
 * KeyValueList's stories, which React's meta draws in a PropertyField, drawn
 * in both, on the server and mounted, and React's own tests
 * (KeyValueList.test.tsx), run on both: every control named for its row,
 * rows added and deleted by keyboard with focus where the next edit is,
 * a type changed with its value carried over, JSON that does not parse,
 * mixed rows and their way back, a decimal in a form, and a product that
 * commits a new row a tick later.
 */
const PAIR: Pair = {
  react: KozmosReactDashboard.KeyValueList,
  vue: KozmosKeyValueList,
};
type Rows = KozmosKeyValueRow[];
const ROWS: Rows = [
  { id: "a", name: "vendor", type: "text", value: "Acme" },
  { id: "b", name: "floors", type: "number", value: 3 },
  { id: "c", name: "public", type: "boolean", value: true },
];
/** Ids counted from one in each framework, so both rows' are the same. */
const counted = () => {
  let next = 0;
  return () => `new-${next++}`;
};
/** The kept rows a call reported, with the fields a test names. */
const reported = (heard: ReturnType<typeof vi.fn>) =>
  heard.mock.lastCall![0] as Rows;

const STORIES: Record<string, { defaultValue?: Rows }> = {
  Default: {
    defaultValue: [
      { id: "a", name: "vendor", type: "text", value: "Acme" },
      { id: "b", name: "meta", type: "json", value: '{"zone":"B2"}' },
      { id: "c", name: "floors", type: "number", value: 3 },
      { id: "d", name: "public", type: "boolean", value: true },
    ],
  },
  Empty: {},
  Mixed: {
    defaultValue: [
      { id: "a", name: "vendor", type: "text", value: "", mixed: true },
      { id: "c", name: "floors", type: "number", value: null, mixed: true },
      { id: "d", name: "public", type: "boolean", value: false, mixed: true },
    ],
  },
};
const FRAME = {
  name: "Extra Data (Custom Integration)",
  onRemove: () => {},
};

describe("KozmosKeyValueList draws what React's KeyValueList draws", () => {
  useOverlayPage();

  for (const [name, args] of Object.entries(STORIES))
    it(`${name}: in its property's frame, on the server and mounted`, async () => {
      const react = () =>
        e(
          KozmosReactDashboard.PropertyField,
          FRAME,
          e(KozmosReactDashboard.KeyValueList, args),
        );
      const vue = () =>
        h(KozmosPropertyField, FRAME, () => h(KozmosKeyValueList, args));
      const server = await serverBoth(react(), vue);
      expect(server.react).toContain("kozmos-key-value-list");
      expect(server.vue).toBe(server.react);
      const drawn = await mountReact(react);
      expect(await mountVue(vue)).toBe(drawn);
    });

  it("names every control for its row", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ defaultValue: ROWS });
      expect(all("group").map(nameOf)).toEqual([
        "Field 1",
        "Field 2",
        "Field 3",
      ]);
      expect(input("Field 1 name").value).toBe("vendor");
      expect(one("combobox", "Field 1 type").textContent).toContain("Text");
      expect(input("Field 1 value").value).toBe("Acme");
      // A number is a number field (Cloud's was text), a boolean a switch.
      expect(input("Field 2 value").type).toBe("number");
      expect(input("Field 2 value").value).toBe("3");
      expect(one("switch", "Field 3 value").getAttribute("aria-checked")).toBe(
        "true",
      );
      expect(all("button").map(nameOf)).toEqual([
        "Remove Field 1",
        "Remove Field 2",
        "Remove Field 3",
        "Add field",
      ]);
    }));

  it("says each control in the product's words", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({
        defaultValue: ROWS.slice(0, 1),
        addLabel: "Feld hinzufügen",
        rowLabel: (index: number) => `Feld ${index + 1}`,
        removeLabel: (row: string) => `${row} entfernen`,
        typeLabels: { text: "Wörter" },
      });
      expect(all("group").map(nameOf)).toEqual(["Feld 1"]);
      expect(all("button").map(nameOf)).toEqual([
        "Feld 1 entfernen",
        "Feld hinzufügen",
      ]);
      expect(one("combobox", "Feld 1 type").textContent).toContain("Wörter");
    }));

  it("adds a row by keyboard, with focus in its name", async () => {
    await inBoth(PAIR, async (page) => {
      const onValueChange = vi.fn();
      await page.mount({ createId: counted(), onValueChange });
      const add = one("button", "Add field");
      expect(tabStops()).toEqual([add]);
      add.focus();
      await page.step(() => keyboard("Enter"));
      expect(document.activeElement).toBe(input("Field 1 name"));
      await page.step(() => typeInto(input("Field 1 name"), "vendor"));
      expect(reported(onValueChange)).toEqual([
        { id: "new-0", name: "vendor", type: "text", value: "" },
      ]);
      // Two tab stops on, its value.
      const stops = tabStops();
      const value = stops[stops.indexOf(input("Field 1 name")) + 2];
      expect(value).toBe(input("Field 1 value"));
      await page.step(() => typeInto(input("Field 1 value"), "Acme"));
      expect(reported(onValueChange)).toEqual([
        expect.objectContaining({ name: "vendor", value: "Acme" }),
      ]);
      // A second row's focus is its own name.
      await page.step(() => press(add));
      expect(document.activeElement).toBe(input("Field 2 name"));
    });
    // As an app writes it.
    const heard = vi.fn();
    await mountVue(() =>
      h(KozmosKeyValueList, {
        modelValue: ROWS,
        "onUpdate:modelValue": heard,
      }),
    );
    typeInto(input("Field 1 name"), "maker");
    await settle();
    expect(heard.mock.calls).toEqual([
      [[{ ...ROWS[0], name: "maker" }, ROWS[1], ROWS[2]]],
    ]);
  });

  it("gives a new row an id of its own when it is given no way to", () =>
    inBoth(PAIR, async (page) => {
      const onValueChange = vi.fn();
      await page.mount({ onValueChange });
      await page.step(() => press(one("button", "Add field")));
      await page.step(() => press(one("button", "Add field")));
      const ids = reported(onValueChange).map((row) => row.id);
      expect(new Set(ids).size).toBe(2);
      for (const id of ids) expect(id).toBeTruthy();
    }));

  it("deletes a row by keyboard, with focus on the next row's name, or on Add after the last", () =>
    inBoth(PAIR, async (page) => {
      const onValueChange = vi.fn();
      await page.mount({ defaultValue: ROWS, onValueChange });
      one("button", "Remove Field 1").focus();
      await page.step(() => keyboard("Enter"));
      expect(reported(onValueChange)).toEqual(ROWS.slice(1));
      expect(input("Field 1 name").value).toBe("floors");
      expect(document.activeElement).toBe(input("Field 1 name"));
      one("button", "Remove Field 2").focus();
      await page.step(() => keyboard("Enter"));
      expect(document.activeElement).toBe(one("button", "Add field"));
    }));

  it("changes a row's type by keyboard, carrying its value over", () =>
    inBoth(PAIR, async (page) => {
      const onValueChange = vi.fn();
      await page.mount({
        defaultValue: [{ id: "a", name: "floors", type: "text", value: "12" }],
        onValueChange,
      });
      one("combobox", "Field 1 type").focus();
      await page.step(() => keyboard("Enter"));
      expect(all("option").map(nameOf)).toEqual([
        "Text",
        "JSON",
        "Number",
        "Boolean",
      ]);
      await page.step(() => keyboard("ArrowDown"));
      await page.step(() => keyboard("ArrowDown"));
      await page.step(() => keyboard("Enter"));
      expect(reported(onValueChange)).toEqual([
        expect.objectContaining({ type: "number", value: 12 }),
      ]);
      expect(input("Field 1 value").type).toBe("number");
      expect(input("Field 1 value").value).toBe("12");
    }));

  it("says when a JSON value does not parse", () =>
    inBoth(PAIR, async (page) => {
      const json = (value: string) => ({
        value: [{ id: "a", name: "meta", type: "json", value }],
      });
      await page.mount(json("{oops"));
      expect(input("Field 1 value").getAttribute("aria-invalid")).toBe("true");
      expect(describedBy(input("Field 1 value"))).toContain("Not valid JSON.");
      await page.set(json('{"a":1}'));
      expect(input("Field 1 value").hasAttribute("aria-invalid")).toBe(false);
    }));

  it("shows a mixed value's label and no value, and offers the row's reset", () =>
    inBoth(PAIR, async (page) => {
      const reset = vi.fn();
      await page.mount({ value: [{ ...ROWS[0], value: "", mixed: true }] });
      expect(input("Field 1 value").placeholder).toBe("Multiple values");
      await page.set({ value: ROWS, onResetMixed: { a: reset } });
      // Only the row that was mixed has a way back.
      await page.step(() => press(one("button", "Reset to multiple values")));
      expect(reset).toHaveBeenCalledTimes(1);
    }));

  it("places the value and the delete button by class, inside a form too", () =>
    inBoth(PAIR, async (page) => {
      // In a <form> a Select adds a hidden native select after its trigger:
      // the value is no longer the row's third child, nor the delete button
      // its fourth, so the sheet must not place them by position.
      await page.mount({ defaultValue: ROWS }, undefined, { tag: "form" });
      const row = one("group", "Field 1");
      expect(row.querySelector("select")).not.toBeNull();
      const children = [...row.children];
      const value = row.querySelector(":scope > .kozmos-key-value-value")!;
      const remove = row.querySelector(":scope > .kozmos-key-value-remove")!;
      expect(value.contains(input("Field 1 value"))).toBe(true);
      expect(remove).toBe(one("button", "Remove Field 1"));
      expect(children.indexOf(value)).toBe(3);
      expect(children.indexOf(remove)).toBe(4);
      expect(document.querySelectorAll(".kozmos-key-value-value")).toHaveLength(
        3,
      );
    }));

  it("takes a decimal Number value without blocking the form", () =>
    inBoth(PAIR, async (page) => {
      const onValueChange = vi.fn();
      await page.mount(
        {
          defaultValue: [{ id: "a", name: "ratio", type: "number", value: 1 }],
          onValueChange,
        },
        undefined,
        { tag: "form" },
      );
      const field = input("Field 1 value");
      await page.step(() => typeInto(field, ""));
      expect(reported(onValueChange)[0].value).toBeNull();
      await page.step(() => typeInto(field, "2.5"));
      expect(reported(onValueChange)[0].value).toBe(2.5);
      expect(field.value).toBe("2.5");
      expect(field.validity.valid).toBe(true);
      expect(field.form!.checkValidity()).toBe(true);
      // No steppers that a step of "any" would leave dead.
      expect(all("button", /increase|decrease/i)).toEqual([]);
    }));

  it("says a mixed Boolean is mixed, beside its switch", () =>
    inBoth(PAIR, async (page) => {
      const onValueChange = vi.fn();
      await page.mount({
        defaultValue: [
          {
            id: "a",
            name: "public",
            type: "boolean",
            value: false,
            mixed: true,
          },
        ],
        mixedLabel: "Several values",
        onValueChange,
      });
      const toggle = one("switch", "Field 1 value");
      expect(describedBy(toggle)).toBe("Several values");
      await page.step(() => press(toggle));
      expect(reported(onValueChange)).toEqual([
        expect.objectContaining({ value: true, mixed: false }),
      ]);
      expect(withText("Several values")).toEqual([]);
    }));

  it("keeps focus for a new row a product commits a tick later", async () => {
    const add = async () => {
      await press(one("button", "Add field"));
      await settle();
      await settle();
      return document.activeElement === input("Field 1 name");
    };
    function Host() {
      const [value, setValue] = React.useState<Rows>([]);
      return e(KozmosReactDashboard.KeyValueList, {
        value,
        createId: counted(),
        onValueChange: (next: Rows) => setTimeout(() => setValue(next), 5),
      });
    }
    await mountReact(() => e(Host));
    expect(await add()).toBe(true);
    const value = shallowRef<Rows>([]);
    await mountVue(() =>
      h(KozmosKeyValueList, {
        modelValue: value.value,
        createId: counted(),
        "onUpdate:modelValue": (next: Rows) =>
          setTimeout(() => (value.value = next), 5),
      }),
    );
    expect(await add()).toBe(true);
  });

  it(
    "is disabled whole, in a right-to-left page too",
    { timeout: STEPS_TIMEOUT },
    () =>
      inBoth(PAIR, async (page) => {
        await page.mount({ defaultValue: ROWS, disabled: true }, undefined, {
          tag: "div",
          props: { dir: "rtl" },
        });
        expect(tabStops()).toEqual([]);
        await page.set({ defaultValue: ROWS });
        expect(tabStops().length).toBeGreaterThan(9);
      }),
  );
});
