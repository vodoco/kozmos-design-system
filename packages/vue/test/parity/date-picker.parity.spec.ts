// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { defineComponent, h, ref } from "vue";
import {
  KozmosDatePicker,
  KozmosDateRangePicker,
  KozmosThemeProvider,
} from "../../src/index";
import { e, press, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element } from "./slotted";
import {
  engine,
  focusedName,
  hear,
  inBoth,
  escape,
  keyHere,
  typeValue,
  useEngines,
  type Heard,
} from "./temporal";

/**
 * React's DatePicker stories, drawn in both (on a server, where the field
 * is the browser's until the engine is known, as React's), and the edges
 * React's tests cover (DatePicker.test.tsx, temporal-accessibility,
 * mixed-pickers): its label, helper, error and description, a caller's
 * guidance and invalid state merged, disabled, read only, required, mixed,
 * an app's class and attributes. Then mounted in both, in each engine
 * (DatePicker.calendar.test.tsx): the browser's field kept where its button
 * cannot be hidden (Firefox), Kozmos's calendar opened from the button on
 * the field's day or today, from Alt+Down Arrow and F4, not when a caller
 * took the keys, closed on Escape with nothing changed, a choice typed into
 * the field, closing, focus back on the button, its bounds, closed days and
 * labels taken to the calendar, controlled value and open state, locked
 * fields that cannot open, the reset of a mixed field, and v-model,
 * v-model:open and @reset-mixed hearing what React's callbacks hear, with
 * the analytics each reports.
 */
type Props = Record<string, unknown>;

/** React's props as Vue's: `value` is `modelValue`, `className` is `class`. */
const asVue = ({
  value,
  className,
  description: _description,
  ...rest
}: Props) => ({
  ...rest,
  ...(value === undefined ? {} : { modelValue: value }),
  ...(className === undefined ? {} : { class: className }),
});
const picker = (props: Props): Drawn => ({
  react: KozmosReact.DatePicker,
  vue: KozmosDatePicker,
  props,
  vueProps: asVue(props),
  ...(typeof props.description === "string"
    ? { vueSlots: { description: props.description } }
    : {}),
});
const rangePicker = (props: Props): Drawn => ({
  react: KozmosReact.DateRangePicker,
  vue: KozmosDateRangePicker,
  props,
  vueProps: asVue(props),
});
const both = (tree: Drawn) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [tree],
  });

describe("KozmosDatePicker draws what React's DatePicker draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "w-80" }, [
        picker({
          label: "Start date",
          helperText: "Use local calendar dates.",
        }),
      ]),
    );
    expect(react).toContain('type="date"');
    expect(vue).toBe(react);
  });

  it("Open: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "w-80", style: { height: "440px" } }, [
        picker({
          label: "Date",
          defaultValue: "2026-05-25",
          locale: "en-US",
          today: "2026-05-22",
          defaultOpen: true,
        }),
      ]),
    );
    expect(vue).toBe(react);
  });

  it("DateRange: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "w-[520px]" }, [
        rangePicker({
          label: "Travel window",
          helperText: "Choose a start and end date.",
        }),
      ]),
    );
    expect(vue).toBe(react);
  });

  it("ValidationStates: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "grid w-80 gap-4" }, [
        picker({ label: "Default" }),
        picker({
          label: "Warning",
          status: "warning",
          helperText: "Check this date.",
        }),
        picker({
          label: "Success",
          status: "success",
          helperText: "Date available.",
        }),
        picker({ label: "Error", error: "Choose a future date." }),
      ]),
    );
    expect(react).toContain('role="alert"');
    expect(vue).toBe(react);
  });

  it("draws what React's DatePicker draws", async () => {
    const { react, vue } = await both(picker({ label: "Visit date" }));
    expect(vue).toBe(react);
  });

  it.each([
    ["a value", { label: "Date", value: "2026-05-25" }],
    ["a default value", { label: "Date", defaultValue: "2026-05-25" }],
    ["a description", { label: "Date", description: "Your local date." }],
    [
      "a description and an error",
      { label: "Date", description: "Local.", error: "Wrong." },
    ],
    ["an empty error", { label: "Date", error: "", helperText: "Help." }],
    [
      "a caller's guidance merged",
      { label: "Date", error: "Wrong.", "aria-describedby": "outside" },
    ],
    ["a caller's invalid kept", { label: "Date", "aria-invalid": "grammar" }],
    ["its own id", { label: "Date", id: "visit" }],
    ["disabled", { label: "Date", disabled: true }],
    ["read only", { label: "Date", readOnly: true }],
    ["required", { label: "Date", required: true }],
    [
      "min, max and name",
      { label: "Date", min: "2026-01-01", max: "2026-12-31", name: "visit" },
    ],
    ["mixed, controlled", { label: "Date", mixed: true, value: "2026-05-25" }],
    [
      "mixed, uncontrolled",
      {
        label: "Date",
        mixed: true,
        defaultValue: "2026-05-25",
        mixedLabel: "Several",
      },
    ],
    [
      "an app's class and attributes",
      { label: "Date", className: "kozmos-parity", "data-x": "1" },
    ],
    [
      "its wrapper's class",
      { label: "Date", wrapperClassName: "kozmos-wrapper" },
    ],
  ] as const)("a date field: %s", async (_name, props) => {
    const { react, vue } = await both(picker({ ...props }));
    expect(vue).toBe(react);
  });
});

/** React's DatePicker and Vue's, each heard by its owner. */
const reactPicker = (props: Props) => (heard: Heard) =>
  e(KozmosReact.DatePicker, {
    label: "Visit date",
    locale: "en-US",
    today: "2026-05-22",
    onOpenChange: hear(heard, "open"),
    onChange: hear(
      heard,
      "value",
      (event) => (event as { target: HTMLInputElement }).target.value,
    ),
    ...props,
  } as never);
const vuePicker = (props: Props) => (heard: Heard) =>
  h(KozmosDatePicker, {
    label: "Visit date",
    locale: "en-US",
    today: "2026-05-22",
    "onUpdate:open": hear(heard, "open"),
    "onUpdate:modelValue": hear(heard, "value"),
    ...asVue(props),
  });
const inBothPickers = (props: Props, steps: (() => unknown)[]) =>
  inBoth(reactPicker(props), vuePicker(props), steps);

const input = () => document.querySelector<HTMLInputElement>("input")!;
const trigger = () =>
  document.querySelector<HTMLButtonElement>(".kozmos-date-picker-trigger")!;
const day = (name: string) =>
  document.querySelector<HTMLElement>(`[aria-label="${name}"]`)!;

describe(
  "KozmosDatePicker behaves as React's DatePicker",
  { timeout: STEPS_TIMEOUT },
  () => {
    useOverlayPage();
    useEngines();

    it("keeps the browser's field, untouched, where its button cannot be hidden", async () => {
      engine("firefox");
      const { react, vue } = await inBothPickers(
        { defaultValue: "2026-05-25" },
        [
          () => input().focus(),
          () => keyHere("ArrowDown", { altKey: true }),
          () => keyHere("F4"),
        ],
      );
      expect(react.results[1]).not.toContain("kozmos-date-picker-trigger");
      expect(vue).toEqual(react);
    });

    it("opens the calendar from its button, on the field's day, and closes on a choice, back on the button", async () => {
      for (const name of ["chromium", "webkit"] as const) {
        engine(name);
        const { react, vue } = await inBothPickers(
          { defaultValue: "2026-05-25" },
          [
            () => press(trigger()),
            () => keyHere("ArrowRight"),
            () => keyHere("Enter"),
          ],
        );
        expect(react.results[3]).toBe("Monday, May 25, 2026");
        expect(react.heard).toEqual({
          open: [true, false],
          value: ["2026-05-26"],
        });
        expect(react.results.at(-2)).toBe("Choose date");
        expect(vue).toEqual(react);
      }
    });

    it("hears no change when the day chosen is the field's own, as React's onChange", async () => {
      engine("chromium");
      const { react, vue } = await inBothPickers(
        { defaultValue: "2026-05-25" },
        [() => press(trigger()), () => keyHere("Enter")],
      );
      expect(react.heard).toEqual({ open: [true, false] });
      expect(react.events.map((event) => event.component)).toEqual([
        "Calendar",
      ]);
      expect(vue).toEqual(react);
    });

    it("opens on today when the field is empty, and Escape closes it, changing nothing", async () => {
      engine("chromium");
      const { react, vue } = await inBothPickers({}, [
        () => press(trigger()),
        escape,
      ]);
      expect(react.results[3]).toBe("Friday, May 22, 2026");
      expect(react.heard).toEqual({ open: [true, false] });
      expect(vue).toEqual(react);
    });

    it("opens on Alt+Down Arrow and F4 in the field, instead of the browser's picker", async () => {
      engine("chromium");
      const { react, vue } = await inBothPickers(
        { defaultValue: "2026-05-25" },
        [
          () => input().focus(),
          () => keyHere("ArrowDown", { altKey: true }),
          escape,
          () => input().focus(),
          () => keyHere("F4"),
          () => press(day("Thursday, May 14, 2026")),
        ],
      );
      expect(react.heard.value).toEqual(["2026-05-14"]);
      expect(vue).toEqual(react);
    });

    it("leaves the keys alone when the caller has taken them", async () => {
      engine("chromium");
      const take = (event: KeyboardEvent | React.KeyboardEvent) =>
        event.preventDefault();
      const { react, vue } = await inBoth(
        reactPicker({ onKeyDown: take }),
        vuePicker({ onKeydown: take }),
        [() => input().focus(), () => keyHere("F4")],
      );
      expect(react.heard.open).toBeUndefined();
      expect(vue).toEqual(react);
    });

    it("takes its bounds, closed days and labels to the calendar", async () => {
      engine("chromium");
      const props = {
        defaultValue: "2026-05-25",
        min: "2026-05-10",
        max: "2026-07-20",
        isDateUnavailable: (date: string) => date === "2026-05-26",
        previousMonthLabel: "Back",
        nextMonthLabel: "On",
        chooseDateLabel: "Pick",
      };
      const { react, vue } = await inBothPickers(props, [
        () => press(trigger()),
        () => keyHere("ArrowRight"),
        () => keyHere("Enter"),
        () => keyHere("PageDown"),
        () => keyHere("PageDown", { shiftKey: true }),
      ]);
      expect(react.heard.value).toBeUndefined();
      expect(vue).toEqual(react);
    });

    it("is a controlled field's: the caller's value, and its open state", async () => {
      engine("chromium");
      const ReactOwner = ({ heard }: { heard: Heard }) => {
        const [value, setValue] = React.useState("2026-05-25");
        const [open, setOpen] = React.useState(false);
        return e(
          "div",
          null,
          e(KozmosReact.DatePicker, {
            label: "Visit date",
            locale: "en-US",
            today: "2026-05-22",
            value,
            open,
            onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
              hear(heard, "value")(event.target.value);
              setValue(event.target.value);
            },
            onOpenChange: (next: boolean) => {
              hear(heard, "open")(next);
              setOpen(next);
            },
          }),
          e("button", { onClick: () => setOpen(true) }, "Owner opens"),
        );
      };
      const VueOwner = defineComponent({
        props: { heard: { type: Object, required: true } },
        setup(props) {
          const value = ref("2026-05-25");
          const open = ref(false);
          return () =>
            h("div", null, [
              h(KozmosDatePicker, {
                label: "Visit date",
                locale: "en-US",
                today: "2026-05-22",
                modelValue: value.value,
                open: open.value,
                "onUpdate:modelValue": (next: string) => {
                  hear(props.heard as Heard, "value")(next);
                  value.value = next;
                },
                "onUpdate:open": (next: boolean) => {
                  hear(props.heard as Heard, "open")(next);
                  open.value = next;
                },
              }),
              h(
                "button",
                { onClick: () => (open.value = true) },
                "Owner opens",
              ),
            ]);
        },
      });
      const owner = () =>
        [...document.querySelectorAll("button")].find(
          (b) => b.textContent === "Owner opens",
        )!;
      const { react, vue } = await inBoth(
        (heard) => e(ReactOwner, { heard }),
        (heard) => h(VueOwner, { heard }),
        [
          () => press(owner()),
          () => press(day("Wednesday, May 6, 2026")),
          () => typeValue(input(), "2026-07-01"),
          () => press(trigger()),
          () => focusedName(),
        ],
      );
      expect(react.heard.value).toEqual(["2026-05-06", "2026-07-01"]);
      expect(vue).toEqual(react);
    });

    it("cannot open disabled or read only", async () => {
      engine("chromium");
      for (const locked of [{ disabled: true }, { readOnly: true }]) {
        const { react, vue } = await inBothPickers(
          { defaultOpen: true, ...locked },
          [() => press(trigger()), () => input().focus(), () => keyHere("F4")],
        );
        expect(react.heard.open).toBeUndefined();
        expect(vue).toEqual(react);
      }
    });

    it("reports what is typed and chosen as date_selected", async () => {
      engine("chromium");
      const { react, vue } = await inBothPickers({}, [
        () => typeValue(input(), "2026-05-03"),
        () => press(trigger()),
        () => press(day("Thursday, May 14, 2026")),
      ]);
      expect(
        react.events.map((event) => [event.component, event.eventName]),
      ).toEqual([
        ["DatePicker", "date_selected"],
        ["Calendar", "date_selected"],
        ["DatePicker", "date_selected"],
      ]);
      expect(vue.events).toEqual(react.events);
    });

    it("resetMixed fires as React's onResetMixed, the field emptied and focused", async () => {
      engine("chromium");
      const reset = (heard: Heard) => hear(heard, "reset", () => "reset");
      const { react, vue } = await inBoth(
        (heard) =>
          e(KozmosReact.DatePicker, {
            label: "Visit date",
            defaultValue: "2026-05-25",
            onResetMixed: reset(heard),
          } as never),
        (heard) =>
          h(KozmosDatePicker, {
            label: "Visit date",
            defaultValue: "2026-05-25",
            onResetMixed: reset(heard),
          }),
        [() => press(document.querySelector('[data-slot="reset-mixed"]')!)],
      );
      expect(react.heard.reset).toEqual(["reset"]);
      expect(vue).toEqual(react);
    });

    it("update:open fires as React's onOpenChange", async () => {
      engine("chromium");
      const { react, vue } = await inBothPickers({}, [() => press(trigger())]);
      expect(react.heard.open).toEqual([true]);
      expect(vue.heard).toEqual(react.heard);
    });

    it("update:modelValue fires as React's onChange", async () => {
      engine("chromium");
      const { react, vue } = await inBothPickers({}, [
        () => typeValue(input(), "2026-05-03"),
      ]);
      expect(react.heard.value).toEqual(["2026-05-03"]);
      expect(vue.heard).toEqual(react.heard);
    });
  },
);
