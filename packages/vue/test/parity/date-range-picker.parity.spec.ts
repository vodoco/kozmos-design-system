// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { defineComponent, h, ref } from "vue";
import {
  KozmosDateRangePicker,
  KozmosThemeProvider,
  type KozmosDateRangeValue,
} from "../../src/index";
import { e, press, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element } from "./slotted";
import {
  engine,
  escape,
  hear,
  inBoth,
  keyHere,
  typeValue,
  useEngines,
  type Heard,
} from "./temporal";

/**
 * React's DateRangePicker stories, drawn in both, and the edges React's
 * tests cover (DateRangePicker.test.tsx, DatePicker.test.tsx,
 * temporal-accessibility, mixed-pickers): a group named once, helper text
 * on both fields, each end bounding the other within the range's bounds,
 * disabled and read only on both, names and placeholders, controlled ends,
 * mixed, an app's class and attributes. Then mounted in both, in each
 * engine (DateRangePicker.calendar.test.tsx): the browser's fields kept in
 * Firefox, one panel opened from either field's button, two months or one
 * (by the window, or as asked), a start then an end filling both fields and
 * closing on the end, a range chosen backwards put in order, Alt+Down Arrow
 * and F4 in either field, focus back on the button it opened from, a
 * controlled range, locked fields, the mixed reset, and v-model,
 * v-model:open, @range-change and @reset-mixed hearing what React's
 * callbacks hear, with the analytics each reports.
 */
type Props = Record<string, unknown>;
const asVue = ({ value, className, ...rest }: Props) => ({
  ...rest,
  ...(value === undefined ? {} : { modelValue: value }),
  ...(className === undefined ? {} : { class: className }),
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
const RANGE = { start: "2026-05-21", end: "2026-05-25" };

describe("KozmosDateRangePicker draws what React's DateRangePicker draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "w-[520px]" }, [
        rangePicker({
          label: "Travel window",
          helperText: "Choose a start and end date.",
          defaultValue: RANGE,
        }),
      ]),
    );
    expect(react).toContain('role="group"');
    expect(vue).toBe(react);
  });

  it("Open: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "w-[520px]", style: { height: "520px" } }, [
        rangePicker({
          label: "Date range",
          defaultValue: RANGE,
          locale: "en-US",
          today: "2026-05-22",
          defaultOpen: true,
        }),
      ]),
    );
    expect(vue).toBe(react);
  });

  it("OneMonth: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "w-80", style: { height: "480px" } }, [
        rangePicker({
          label: "Date range",
          defaultValue: RANGE,
          locale: "en-US",
          today: "2026-05-22",
          months: 1,
          defaultOpen: true,
        }),
      ]),
    );
    expect(vue).toBe(react);
  });

  it("OneLabel: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "w-[520px]" }, [
        rangePicker({
          label: "Time period",
          defaultValue: { start: "2026-05-01", end: "2026-05-31" },
          hideFieldLabels: true,
        }),
      ]),
    );
    expect(react).toContain("sr-only");
    expect(vue).toBe(react);
  });

  it("ResponsiveStack: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "w-80" }, [
        rangePicker({
          label: "Booking dates",
          helperText:
            "Fields stack when their container is too narrow for two columns.",
        }),
      ]),
    );
    expect(vue).toBe(react);
  });

  it("ValidationStates: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "grid w-[520px] gap-6" }, [
        rangePicker({ label: "Default" }),
        rangePicker({
          label: "Warning",
          status: "warning",
          helperText: "Check local blackout dates.",
        }),
        rangePicker({
          label: "Success",
          status: "success",
          helperText: "Range is available.",
        }),
        rangePicker({
          label: "Error",
          error: "End date must be after start date.",
        }),
      ]),
    );
    expect(vue).toBe(react);
  });

  it("draws what React's DateRangePicker draws", async () => {
    const { react, vue } = await both(rangePicker({ label: "Travel window" }));
    expect(vue).toBe(react);
  });

  // Decision 255: in a status a range's Start and End words are the
  // status's text role (`kozmos-field-<status>`), as its label and message
  // are, and as SwiftUI's, Compose's and Figma's range ends are; at rest
  // they are plain. They were plain in every status.
  it.each([
    ["at rest", { label: "Range" }, undefined],
    ["in error", { label: "Range", error: "Pick an end" }, "error"],
    ["warning", { label: "Range", status: "warning" }, "warning"],
    ["success", { label: "Range", status: "success" }, "success"],
  ] as const)(
    "a range's Start and End words %s take its status",
    async (_name, props, status) => {
      const { raw } = await both(rangePicker({ ...props }));
      const { react, vue } = raw;
      const classes = (html: string) => {
        const box = document.createElement("div");
        box.innerHTML = html;
        return ["Start date", "End date"].map((words) => {
          const found = [...box.querySelectorAll("label, span")].filter(
            (node) => node.children.length === 0 && node.textContent === words,
          );
          expect(found, words).toHaveLength(1);
          return [...found[0].classList].filter((c) =>
            c.startsWith("kozmos-field-"),
          );
        });
      };
      const expected = status ? [`kozmos-field-${status}`] : [];
      expect(classes(vue)).toEqual([expected, expected]);
      expect(classes(vue)).toEqual(classes(react));
    },
  );

  it.each([
    ["a controlled range", { label: "Range", value: RANGE }],
    [
      "controlled ends",
      { label: "Range", startValue: "2026-05-02", endValue: "2026-05-09" },
    ],
    [
      "each end bounding the other",
      {
        label: "Range",
        defaultValue: RANGE,
        min: "2026-05-01",
        max: "2026-06-30",
      },
    ],
    [
      "the other end outside the bounds",
      {
        label: "Range",
        defaultValue: { start: "2026-04-01", end: "2026-08-01" },
        min: "2026-05-01",
        max: "2026-06-30",
      },
    ],
    [
      "names, labels and placeholders",
      {
        label: "Range",
        startName: "from",
        endName: "to",
        startLabel: "From",
        endLabel: "To",
        startPlaceholder: "a",
        endPlaceholder: "b",
      },
    ],
    ["disabled", { label: "Range", disabled: true }],
    ["read only", { label: "Range", readOnly: true }],
    ["required", { label: "Range", required: true }],
    ["mixed", { label: "Range", mixed: true, defaultValue: RANGE }],
    ["its own id", { label: "Range", id: "trip" }],
    [
      "an app's class and attributes",
      { label: "Range", className: "kozmos-parity", "data-x": "1" },
    ],
    [
      "its wrapper's class",
      { label: "Range", wrapperClassName: "kozmos-wrapper" },
    ],
  ] as const)("a range: %s", async (_name, props) => {
    const { react, vue } = await both(rangePicker({ ...props }));
    expect(vue).toBe(react);
  });
});

const reactRange = (props: Props) => (heard: Heard) =>
  e(KozmosReact.DateRangePicker, {
    label: "Trip",
    locale: "en-US",
    today: "2026-05-22",
    onOpenChange: hear(heard, "open"),
    onValueChange: hear(heard, "value"),
    onRangeChange: hear(heard, "range"),
    ...props,
  } as never);
const vueRange = (props: Props) => (heard: Heard) =>
  h(KozmosDateRangePicker, {
    label: "Trip",
    locale: "en-US",
    today: "2026-05-22",
    "onUpdate:open": hear(heard, "open"),
    "onUpdate:modelValue": hear(heard, "value"),
    onRangeChange: hear(heard, "range"),
    ...asVue(props),
  });
const inBothRanges = (props: Props, steps: (() => unknown)[]) =>
  inBoth(reactRange(props), vueRange(props), steps);

const inputs = () => [...document.querySelectorAll<HTMLInputElement>("input")];
const triggers = () => [
  ...document.querySelectorAll<HTMLButtonElement>(
    ".kozmos-date-picker-trigger",
  ),
];
const day = (name: string) =>
  document.querySelector<HTMLElement>(`[aria-label="${name}"]`)!;
const setWidth = (width: number) =>
  Object.defineProperty(window, "innerWidth", {
    value: width,
    configurable: true,
  });

describe(
  "KozmosDateRangePicker behaves as React's DateRangePicker",
  { timeout: STEPS_TIMEOUT },
  () => {
    useOverlayPage();
    useEngines();

    it("keeps the browser's fields, as they were, where its button cannot be hidden", async () => {
      engine("firefox");
      const { react, vue } = await inBothRanges({ defaultValue: RANGE }, [
        () => typeValue(inputs()[0], "2026-05-03"),
        () => typeValue(inputs()[1], "2026-05-09"),
        () => inputs()[0].focus(),
        () => keyHere("F4"),
      ]);
      expect(react.heard.value).toEqual([
        { start: "2026-05-03", end: "2026-05-25" },
        { start: "2026-05-03", end: "2026-05-09" },
      ]);
      expect(vue).toEqual(react);
    });

    it("opens two months from either field's button, chooses a start then an end, and closes on the end, back on its button", async () => {
      setWidth(1024);
      for (const name of ["chromium", "webkit"] as const) {
        engine(name);
        const { react, vue } = await inBothRanges({}, [
          () => press(triggers()[1]),
          () => press(day("Thursday, May 14, 2026")),
          () => press(day("Tuesday, June 2, 2026")),
        ]);
        expect(react.heard.value).toEqual([
          { start: "2026-05-14", end: "" },
          { start: "2026-05-14", end: "2026-06-02" },
        ]);
        expect(react.heard.open).toEqual([true, false]);
        expect(react.results.at(-2)).toBe("Choose dates #2");
        expect(vue).toEqual(react);
      }
    });

    it("puts a range chosen backwards in order, from the start field's day", async () => {
      engine("chromium");
      const { react, vue } = await inBothRanges({ defaultValue: RANGE }, [
        () => press(triggers()[0]),
        () => press(day("Friday, May 29, 2026")),
        () => press(day("Tuesday, May 12, 2026")),
      ]);
      expect(react.heard.value).toEqual([
        { start: "2026-05-29", end: "" },
        { start: "2026-05-12", end: "2026-05-29" },
      ]);
      expect(vue).toEqual(react);
    });

    it("shows one month where the window has no room for two, or as asked", async () => {
      engine("chromium");
      setWidth(500);
      const narrow = await inBothRanges({ defaultValue: RANGE }, [
        () => press(triggers()[1]),
        escape,
      ]);
      expect(narrow.vue).toEqual(narrow.react);
      setWidth(1024);
      const asked = await inBothRanges({ defaultValue: RANGE, months: 1 }, [
        () => press(triggers()[0]),
      ]);
      expect(asked.vue).toEqual(asked.react);
    });

    it("shows as many months as the window has room for when drawn already open, or opened by its product", async () => {
      engine("chromium");
      const months = () =>
        String(document.querySelectorAll('[role="grid"]').length);
      for (const open of [{ defaultOpen: true }, { open: true }])
        for (const [width, count] of [
          [390, "1"],
          [1280, "2"],
        ] as const) {
          setWidth(width);
          const drawn: string[] = [];
          const { react, vue } = await inBothRanges(
            { defaultValue: RANGE, ...open },
            [() => void drawn.push(months())],
          );
          expect(drawn).toEqual([count, count]);
          expect(vue).toEqual(react);
        }
      setWidth(1024);
    });

    it("opens on Alt+Down Arrow and F4 in either field", async () => {
      engine("chromium");
      const { react, vue } = await inBothRanges({ defaultValue: RANGE }, [
        () => inputs()[0].focus(),
        () => keyHere("ArrowDown", { altKey: true }),
        escape,
        () => inputs()[1].focus(),
        () => keyHere("F4"),
        () => keyHere("ArrowRight"),
        escape,
      ]);
      expect(react.heard.open).toEqual([true, false, true, false]);
      expect(vue).toEqual(react);
    });

    it("is a controlled range's, and cannot open disabled or read only", async () => {
      engine("chromium");
      const ReactOwner = ({ heard }: { heard: Heard }) => {
        const [value, setValue] = React.useState<KozmosDateRangeValue>(RANGE);
        return e(KozmosReact.DateRangePicker, {
          label: "Trip",
          locale: "en-US",
          today: "2026-05-22",
          value,
          onValueChange: (next: KozmosDateRangeValue) => {
            hear(heard, "value")(next);
            setValue(next);
          },
        });
      };
      const VueOwner = defineComponent({
        props: { heard: { type: Object, required: true } },
        setup(props) {
          const value = ref<KozmosDateRangeValue>(RANGE);
          return () =>
            h(KozmosDateRangePicker, {
              label: "Trip",
              locale: "en-US",
              today: "2026-05-22",
              modelValue: value.value,
              "onUpdate:modelValue": (next: KozmosDateRangeValue) => {
                hear(props.heard as Heard, "value")(next);
                value.value = next;
              },
            });
        },
      });
      const controlled = await inBoth(
        (heard) => e(ReactOwner, { heard }),
        (heard) => h(VueOwner, { heard }),
        [
          () => press(triggers()[0]),
          () => press(day("Sunday, May 3, 2026")),
          () => press(day("Saturday, May 9, 2026")),
          () => typeValue(inputs()[1], "2026-05-30"),
        ],
      );
      expect(controlled.vue).toEqual(controlled.react);
      // A controlled end the owner never changes takes back what is typed.
      const fixed = await inBothRanges({ startValue: "2026-05-02" }, [
        () => typeValue(inputs()[0], "2026-05-07"),
      ]);
      expect(fixed.vue).toEqual(fixed.react);
      for (const locked of [{ disabled: true }, { readOnly: true }]) {
        const { react, vue } = await inBothRanges(
          { defaultOpen: true, defaultValue: RANGE, ...locked },
          [
            () => press(triggers()[0]),
            () => inputs()[0].focus(),
            () => keyHere("F4"),
          ],
        );
        expect(react.heard.open).toBeUndefined();
        expect(vue).toEqual(react);
      }
    });

    it("reports each change as date_range_changed", async () => {
      engine("chromium");
      const { react, vue } = await inBothRanges({}, [
        () => typeValue(inputs()[0], "2026-05-03"),
        () => press(triggers()[0]),
        () => press(day("Thursday, May 14, 2026")),
      ]);
      expect(
        react.events.map((event) => [event.component, event.eventName]),
      ).toEqual([
        ["DateRangePicker", "date_range_changed"],
        ["Calendar", "date_range_changed"],
        ["DateRangePicker", "date_range_changed"],
      ]);
      expect(vue.events).toEqual(react.events);
    });

    it("resetMixed fires as React's onResetMixed", async () => {
      engine("chromium");
      const reset = (heard: Heard) => hear(heard, "reset", () => "reset");
      const { react, vue } = await inBoth(
        (heard) =>
          e(KozmosReact.DateRangePicker, {
            label: "Trip",
            defaultValue: RANGE,
            onResetMixed: reset(heard),
          } as never),
        (heard) =>
          h(KozmosDateRangePicker, {
            label: "Trip",
            defaultValue: RANGE,
            onResetMixed: reset(heard),
          }),
        [() => press(document.querySelector('[data-slot="reset-mixed"]')!)],
      );
      expect(react.heard.reset).toEqual(["reset"]);
      expect(vue).toEqual(react);
    });

    it("update:modelValue fires as React's onValueChange", async () => {
      engine("firefox");
      const { react, vue } = await inBothRanges({}, [
        () => typeValue(inputs()[1], "2026-05-09"),
      ]);
      expect(react.heard.value).toEqual([{ start: "", end: "2026-05-09" }]);
      expect(vue.heard).toEqual(react.heard);
    });

    it("rangeChange fires as React's onRangeChange", async () => {
      engine("firefox");
      const { react, vue } = await inBothRanges({}, [
        () => typeValue(inputs()[0], "2026-05-03"),
      ]);
      expect(react.heard.range).toEqual([{ start: "2026-05-03", end: "" }]);
      expect(vue.heard).toEqual(react.heard);
    });

    it("update:open fires as React's onOpenChange", async () => {
      engine("chromium");
      const { react, vue } = await inBothRanges({}, [
        () => press(triggers()[0]),
      ]);
      expect(react.heard.open).toEqual([true]);
      expect(vue.heard).toEqual(react.heard);
    });
  },
);
