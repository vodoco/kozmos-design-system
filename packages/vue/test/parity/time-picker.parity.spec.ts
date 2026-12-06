// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { defineComponent, h, ref } from "vue";
import { KozmosThemeProvider, KozmosTimePicker } from "../../src/index";
import { e, press, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { normalizeHtml } from "./normalize-html";
import { renderBoth, type Drawn } from "./render";
import { element } from "./slotted";
import {
  escape,
  focusedName,
  hear,
  inBoth,
  keyHere,
  typeValue,
  type Heard,
} from "./temporal";

/**
 * React's TimePicker stories, drawn in both, and the edges React's tests
 * cover (TimePicker.test.tsx, temporal-accessibility, mixed-pickers): its
 * helper, error and description, a caller's guidance merged, disabled,
 * read only, required, mixed, an app's class and attributes. Then mounted
 * in both (TimePicker.list.test.tsx): the list of times opened from its
 * button on the field's time, a time chosen typed into the field, closing
 * with focus back, Escape changing nothing, min, max and step kept, 12 or
 * 24 hours, Alt+Down Arrow and F4 unless a caller took them, Up and Down
 * Arrow stepping by a whole-minute step and carrying into the hour, round
 * midnight or held by the bounds (GAP-256), a controlled field, locked
 * fields, the mixed reset, and v-model, v-model:open and @reset-mixed
 * hearing what React's callbacks hear, with the analytics each reports.
 */
type Props = Record<string, unknown>;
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
  react: KozmosReact.TimePicker,
  vue: KozmosTimePicker,
  props,
  vueProps: asVue(props),
  ...(typeof props.description === "string"
    ? { vueSlots: { description: props.description } }
    : {}),
});
/**
 * Both server renders, the popover's trigger read without its ids: Reka's
 * trigger writes an id of its own as it draws and names the panel only
 * while open, and Vue's takes the one off and names the panel once mounted
 * (popover.parity.spec.ts's "Default, closed"), so a server's HTML still
 * has the one and lacks the other. The mounted specs below compare the
 * trigger whole.
 */
const both = async (tree: Drawn) => {
  const { raw } = await renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [tree],
  });
  const untie = (html: string) =>
    html.replace(/<button [^>]*kozmos-date-picker-trigger[^>]*>/g, (tag) =>
      tag.replace(/ (id|aria-controls)="[^"]*"/g, ""),
    );
  return {
    react: normalizeHtml(untie(raw.react)),
    vue: normalizeHtml(untie(raw.vue)),
  };
};

describe("KozmosTimePicker draws what React's TimePicker draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "w-80" }, [
        picker({ label: "Start time", helperText: "Use local time." }),
      ]),
    );
    expect(react).toContain('type="time"');
    expect(vue).toBe(react);
  });

  it("Open: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "w-80", style: { height: "320px" } }, [
        picker({
          label: "Time",
          defaultValue: "09:30",
          min: "08:00",
          max: "09:30",
          locale: "en-GB",
          defaultOpen: true,
        }),
      ]),
    );
    expect(vue).toBe(react);
  });

  it("Error: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "w-80" }, [
        picker({
          label: "Cutoff time",
          error: "Choose a time before closing.",
        }),
      ]),
    );
    expect(react).toContain('role="alert"');
    expect(vue).toBe(react);
  });

  it("draws what React's TimePicker draws", async () => {
    const { react, vue } = await both(picker({ label: "Start time" }));
    expect(vue).toBe(react);
  });

  it.each([
    ["a value", { label: "Time", value: "09:30" }],
    ["a description", { label: "Time", description: "Local time." }],
    [
      "a caller's guidance merged",
      { label: "Time", error: "Wrong.", "aria-describedby": "outside" },
    ],
    ["an empty error", { label: "Time", error: "", helperText: "Help." }],
    ["disabled", { label: "Time", disabled: true }],
    ["read only", { label: "Time", readOnly: true }],
    ["required", { label: "Time", required: true }],
    [
      "min, max and step",
      { label: "Time", min: "08:00", max: "18:00", step: 900 },
    ],
    ["mixed", { label: "Time", mixed: true, defaultValue: "09:30" }],
    ["its own labels", { label: "Time", chooseTimeLabel: "Pick" }],
    [
      "an app's class and attributes",
      { label: "Time", className: "kozmos-parity", "data-x": "1" },
    ],
  ] as const)("a time field: %s", async (_name, props) => {
    const { react, vue } = await both(picker({ ...props }));
    expect(vue).toBe(react);
  });
});

const reactPicker = (props: Props) => (heard: Heard) =>
  e(KozmosReact.TimePicker, {
    label: "Start time",
    locale: "en-GB",
    onOpenChange: hear(heard, "open"),
    onChange: hear(
      heard,
      "value",
      (event) => (event as { target: HTMLInputElement }).target.value,
    ),
    ...props,
  } as never);
const vuePicker = (props: Props) => (heard: Heard) =>
  h(KozmosTimePicker, {
    label: "Start time",
    locale: "en-GB",
    "onUpdate:open": hear(heard, "open"),
    "onUpdate:modelValue": hear(heard, "value"),
    ...asVue(props),
  });
const inBothPickers = (props: Props, steps: (() => unknown)[]) =>
  inBoth(reactPicker(props), vuePicker(props), steps);

const input = () => document.querySelector<HTMLInputElement>("input")!;
const trigger = () =>
  document.querySelector<HTMLButtonElement>(".kozmos-date-picker-trigger")!;
const option = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(
    (row) => row.textContent?.trim() === label,
  )!;

describe(
  "KozmosTimePicker behaves as React's TimePicker",
  { timeout: STEPS_TIMEOUT },
  () => {
    useOverlayPage();

    it("opens a list of times from its button, on the field's time, and types the time chosen, closing, focus back", async () => {
      const { react, vue } = await inBothPickers({ defaultValue: "09:30" }, [
        () => press(trigger()),
        () => keyHere("ArrowDown"),
        () => keyHere("Enter"),
        () => press(trigger()),
        () => press(option("11:00")),
      ]);
      expect(react.heard.value).toEqual(["10:00", "11:00"]);
      expect(react.results.at(-2)).toBe("Choose time");
      expect(vue).toEqual(react);
    });

    it("closes on Escape with nothing changed", async () => {
      const { react, vue } = await inBothPickers({ defaultValue: "09:30" }, [
        () => press(trigger()),
        escape,
        () => focusedName(),
      ]);
      expect(react.heard).toEqual({ open: [true, false] });
      expect(vue).toEqual(react);
    });

    it("keeps to min, max and step, the field's own, in 12 or 24 hours", async () => {
      for (const props of [
        { min: "08:00", max: "10:00", step: 900 },
        { step: 30 },
        { hourCycle: "h12", min: "11:00", max: "13:00" },
        { locale: "en-US" },
        { locale: "en-US", hourCycle: "h23", max: "02:00" },
      ]) {
        const { react, vue } = await inBothPickers(props, [
          () => press(trigger()),
        ]);
        expect(vue).toEqual(react);
      }
    });

    it("opens on Alt+Down Arrow and F4, unless the caller has taken them", async () => {
      const open = await inBothPickers({}, [
        () => input().focus(),
        () => keyHere("ArrowDown", { altKey: true }),
        escape,
        () => input().focus(),
        () => keyHere("F4"),
      ]);
      expect(open.react.heard.open).toEqual([true, false, true]);
      expect(open.vue).toEqual(open.react);
      const take = (event: KeyboardEvent | React.KeyboardEvent) =>
        event.preventDefault();
      const taken = await inBoth(
        reactPicker({ onKeyDown: take }),
        vuePicker({ onKeydown: take }),
        [() => input().focus(), () => keyHere("F4")],
      );
      expect(taken.react.heard.open).toBeUndefined();
      expect(taken.vue).toEqual(taken.react);
    });

    it("steps the time by a whole-minute step with Up and Down Arrow, carrying into the hour (GAP-256)", async () => {
      for (const [props, steps] of [
        [
          { step: 300, defaultValue: "08:03" },
          ["ArrowUp", "ArrowDown", "ArrowDown"],
        ],
        [{ step: 300, defaultValue: "23:55" }, ["ArrowUp", "ArrowUp"]],
        [{ step: 300 }, ["ArrowDown"]],
        [
          { step: 900, min: "08:00", max: "09:00", defaultValue: "08:50" },
          ["ArrowUp", "ArrowUp", "ArrowDown"],
        ],
        // No step, or one in seconds: the browser's own arrows.
        [{ defaultValue: "08:00" }, ["ArrowUp"]],
        [{ step: 90, defaultValue: "08:00" }, ["ArrowUp"]],
      ] as const) {
        const { react, vue } = await inBothPickers(props, [
          () => input().focus(),
          ...steps.map((name) => () => keyHere(name)),
          () => keyHere("ArrowUp", { shiftKey: true }),
        ]);
        expect(vue).toEqual(react);
      }
    });

    it("is a controlled field's, and cannot open disabled or read only", async () => {
      const ReactOwner = ({ heard }: { heard: Heard }) => {
        const [value, setValue] = React.useState("09:00");
        return e(KozmosReact.TimePicker, {
          label: "Start time",
          locale: "en-GB",
          value,
          onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
            hear(heard, "value")(event.target.value);
            setValue(event.target.value);
          },
        });
      };
      const VueOwner = defineComponent({
        props: { heard: { type: Object, required: true } },
        setup(props) {
          const value = ref("09:00");
          return () =>
            h(KozmosTimePicker, {
              label: "Start time",
              locale: "en-GB",
              modelValue: value.value,
              "onUpdate:modelValue": (next: string) => {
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
          () => press(trigger()),
          () => press(option("12:30")),
          () => typeValue(input(), "07:15"),
          () => press(trigger()),
        ],
      );
      expect(controlled.react.heard.value).toEqual(["12:30", "07:15"]);
      expect(controlled.vue).toEqual(controlled.react);
      for (const locked of [{ disabled: true }, { readOnly: true }]) {
        const { react, vue } = await inBothPickers(
          { defaultOpen: true, step: 300, defaultValue: "09:00", ...locked },
          [
            () => press(trigger()),
            () => input().focus(),
            () => keyHere("F4"),
            () => keyHere("ArrowUp"),
          ],
        );
        expect(react.heard.open).toBeUndefined();
        expect(vue).toEqual(react);
      }
    });

    it("reports what is typed and chosen as time_selected", async () => {
      const { react, vue } = await inBothPickers({}, [
        () => typeValue(input(), "07:15"),
        () => press(trigger()),
        () => press(option("10:00")),
      ]);
      expect(react.events.map((event) => event.eventName)).toEqual([
        "time_selected",
        "time_selected",
      ]);
      expect(vue.events).toEqual(react.events);
    });

    it("resetMixed fires as React's onResetMixed", async () => {
      const reset = (heard: Heard) => hear(heard, "reset", () => "reset");
      const { react, vue } = await inBoth(
        (heard) =>
          e(KozmosReact.TimePicker, {
            label: "Start time",
            defaultValue: "09:30",
            onResetMixed: reset(heard),
          } as never),
        (heard) =>
          h(KozmosTimePicker, {
            label: "Start time",
            defaultValue: "09:30",
            onResetMixed: reset(heard),
          }),
        [() => press(document.querySelector('[data-slot="reset-mixed"]')!)],
      );
      expect(react.heard.reset).toEqual(["reset"]);
      expect(vue).toEqual(react);
    });

    it("update:open fires as React's onOpenChange", async () => {
      const { react, vue } = await inBothPickers({}, [() => press(trigger())]);
      expect(react.heard.open).toEqual([true]);
      expect(vue.heard).toEqual(react.heard);
    });

    it("update:modelValue fires as React's onChange", async () => {
      const { react, vue } = await inBothPickers({}, [
        () => typeValue(input(), "07:15"),
      ]);
      expect(react.heard.value).toEqual(["07:15"]);
      expect(vue.heard).toEqual(react.heard);
    });
  },
);
