// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h } from "vue";
import { KozmosCalendar, KozmosThemeProvider } from "../../src/index";
import {
  body,
  e,
  mountReact,
  mountVue,
  press,
  read,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element } from "./slotted";

/**
 * React's Calendar stories, drawn in both (each draws it on the panel its
 * stories set it on), and the edges React's tests cover (Calendar.test.tsx):
 * locales and their first day of the week, bounds, closed days, a range
 * with its start alone, two months, disabled, read only, a controlled
 * month, an app's class and attributes. Then, mounted in both: the
 * keyboard's moves (arrows, Home and End from the locale's week, Page Up
 * and Down, with Shift a year), right to left, Enter and Space, a press,
 * a range chosen in order and started again, a closed day reached and not
 * chosen, the month buttons and their bounds, and v-model and
 * v-model:month hearing what onValueChange and onMonthChange hear, with
 * the analytics each reports.
 */
const TODAY = "2026-05-22";
const PANEL =
  "inline-block rounded-control border bg-popover p-3 text-popover-foreground shadow-overlay";
const weekends = (date: string) =>
  [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());

/** React's props as Vue's: `value` is `modelValue`, `className` is `class`. */
const vueProps = (props: Record<string, unknown>) => {
  const { value, className, month, ...rest } = props;
  return {
    ...rest,
    ...(value === undefined ? {} : { modelValue: value }),
    ...(month === undefined ? {} : { month }),
    ...(className === undefined ? {} : { class: className }),
  };
};
const calendar = (props: Record<string, unknown>): Drawn => ({
  react: KozmosReact.Calendar,
  vue: KozmosCalendar,
  props,
  vueProps: vueProps(props),
});
const panel = (props: Record<string, unknown>) =>
  element("div", { className: PANEL }, [calendar(props)]);
const both = (tree: Drawn) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [tree],
  });
const rtl = (tree: Drawn): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  props: { dir: "rtl", theme: "light" },
  children: [tree],
});

describe("KozmosCalendar draws what React's Calendar draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await both(
      panel({ defaultValue: "2026-05-25", locale: "en-US", today: TODAY }),
    );
    expect(react).toContain('aria-label="Monday, May 25, 2026"');
    expect(vue).toBe(react);
  });

  it("Range: draws what React's story draws", async () => {
    const { react, vue } = await both(
      panel({
        mode: "range",
        defaultValue: { start: "2026-05-21", end: "2026-05-25" },
        locale: "en-US",
        today: TODAY,
      }),
    );
    expect(react).toContain("data-in-range");
    expect(vue).toBe(react);
  });

  it("TwoMonths: draws what React's story draws", async () => {
    const { react, vue } = await both(
      panel({
        mode: "range",
        months: 2,
        defaultValue: { start: "2026-05-21", end: "2026-05-25" },
        locale: "en-US",
        today: TODAY,
      }),
    );
    expect(react).toContain("June 2026");
    expect(vue).toBe(react);
  });

  it("Bounds: draws what React's story draws", async () => {
    const { react, vue } = await both(
      panel({
        defaultValue: "2026-05-25",
        min: "2026-05-10",
        max: "2026-06-20",
        locale: "en-US",
        today: TODAY,
      }),
    );
    expect(react).toContain('aria-disabled="true"');
    expect(vue).toBe(react);
  });

  it("Unavailable: draws what React's story draws", async () => {
    const { react, vue } = await both(
      panel({
        defaultValue: "2026-05-25",
        isDateUnavailable: weekends,
        locale: "en-US",
        today: TODAY,
      }),
    );
    expect(vue).toBe(react);
  });

  it("RightToLeft: draws what React's story draws", async () => {
    const { react, vue } = await both(
      rtl(
        panel({
          mode: "range",
          months: 2,
          defaultValue: { start: "2026-05-21", end: "2026-05-25" },
          locale: "ar-EG",
          today: TODAY,
          previousMonthLabel: "الشهر السابق",
          nextMonthLabel: "الشهر التالي",
        }),
      ),
    );
    expect(react).toContain("الشهر التالي");
    expect(vue).toBe(react);
  });

  it("Locale: draws what React's story draws", async () => {
    const { react, vue } = await both(
      panel({
        defaultValue: "2026-05-25",
        locale: "de-DE",
        today: TODAY,
        previousMonthLabel: "Vorheriger Monat",
        nextMonthLabel: "Nächster Monat",
      }),
    );
    expect(react).toContain("Mai 2026");
    expect(vue).toBe(react);
  });

  it("draws what React's Calendar draws", async () => {
    const { react, vue } = await both(
      calendar({ defaultValue: "2026-05-25", locale: "en-US", today: TODAY }),
    );
    expect(vue).toBe(react);
  });

  it.each([
    ["no value: today's month, today the tab stop", {}],
    ["controlled, a day", { value: "2026-05-03" }],
    ["controlled, null", { value: null }],
    ["a controlled month", { month: "2026-08" }],
    ["a default month", { defaultMonth: "2027-02" }],
    [
      "a month past max, clamped",
      { defaultMonth: "2026-09", max: "2026-06-20" },
    ],
    [
      "a range, its start alone",
      { mode: "range", defaultValue: { start: "2026-05-21" } },
    ],
    [
      "a range, controlled",
      { mode: "range", value: { start: "2026-05-02", end: "2026-05-09" } },
    ],
    ["two months of one day", { months: 2, defaultValue: "2026-05-31" }],
    ["disabled", { disabled: true, defaultValue: "2026-05-25" }],
    ["read only", { readOnly: true, defaultValue: "2026-05-25" }],
    ["British English, from Monday", { locale: "en-GB" }],
    ["Arabic (Egypt), from Saturday", { locale: "ar-EG" }],
    ["Japanese", { locale: "ja-JP" }],
    ["Hebrew, from Sunday", { locale: "he-IL" }],
    ["its own labels", { previousMonthLabel: "Back", nextMonthLabel: "On" }],
    [
      "an app's class and attributes",
      { className: "kozmos-parity", "data-x": "1", "data-mode": "app" },
    ],
  ] as const)("a calendar: %s", async (_name, props) => {
    const { react, vue } = await both(
      calendar({ locale: "en-US", today: TODAY, ...props }),
    );
    expect(vue).toBe(react);
  });
});

/** The day named so, as a reader hears it. */
const cell = (name: string) =>
  document.querySelector<HTMLElement>(`[aria-label="${name}"]`)!;
const focusedName = () =>
  document.activeElement?.getAttribute("aria-label") ??
  document.activeElement?.tagName ??
  "the page";
const keyOn = async (name: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", {
    key: name,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  (document.activeElement ?? document.body).dispatchEvent(event);
  await settle();
};
const grids = () => [
  ...document.querySelectorAll<HTMLElement>('[role="grid"]'),
];

type Heard = { values: unknown[]; months: unknown[] };
type Step = (heard: Heard) => Promise<unknown>;

/**
 * The same steps on React's calendar, then on Vue's, each mounted alone
 * with the props given (React's spelling), every step's result, the page
 * after it, and what each heard and reported.
 */
async function inBoth(
  props: Record<string, unknown>,
  steps: Step[],
  wrap?: "rtl",
) {
  const run = async (framework: "react" | "vue") => {
    const heard: Heard = { values: [], months: [] };
    const events: Parameters<typeof mountVue>[1] = [];
    const onValueChange = (value: unknown) => heard.values.push(value);
    const onMonthChange = (month: unknown) => heard.months.push(month);
    if (framework === "react") {
      const part = e(
        KozmosReact.Calendar as never,
        {
          ...props,
          onValueChange,
          onMonthChange,
        } as never,
      );
      await mountReact(
        wrap ? e(KozmosReact.ThemeProvider, { dir: "rtl" }, part) : part,
        events,
      );
    } else {
      const part = () =>
        h(KozmosCalendar, {
          ...vueProps(props),
          "onUpdate:modelValue": onValueChange,
          "onUpdate:month": onMonthChange,
        });
      await mountVue(
        () => (wrap ? h(KozmosThemeProvider, { dir: "rtl" }, part) : part()),
        events,
      );
    }
    if (wrap) for (const grid of grids()) grid.style.direction = "rtl";
    const results: unknown[] = [];
    for (const step of steps) {
      results.push(await step(heard));
      results.push(focusedName(), body());
    }
    return { results, heard, events: read(events) };
  };
  const react = await run("react");
  const vue = await run("vue");
  return { react, vue };
}

const focusDay = (name: string) => async () => {
  cell(name).focus();
  await settle();
};

describe(
  "KozmosCalendar behaves as React's Calendar",
  { timeout: STEPS_TIMEOUT },
  () => {
    useOverlayPage();
    const base = { locale: "en-US", today: TODAY };

    it("moves by day, week, the week's ends, month and year from the keyboard", async () => {
      const { react, vue } = await inBoth(
        { ...base, defaultValue: "2026-05-25", autoFocus: true },
        [
          async () => focusedName(),
          () => keyOn("ArrowRight"),
          () => keyOn("ArrowDown"),
          () => keyOn("ArrowLeft"),
          () => keyOn("ArrowUp"),
          () => keyOn("Home"),
          () => keyOn("End"),
          () => keyOn("PageDown"),
          () => keyOn("PageUp"),
          () => keyOn("PageDown", { shiftKey: true }),
          () => keyOn("PageUp", { shiftKey: true }),
          () => keyOn("Tab"),
        ],
      );
      expect(react.results[0]).toBe("Monday, May 25, 2026");
      expect(react.heard.months).toEqual([
        "2026-06",
        "2026-05",
        "2026-06",
        "2026-05",
        "2027-05",
        "2026-05",
      ]);
      expect(vue).toEqual(react);
    });

    it("starts the week where the locale does for Home and End", async () => {
      for (const locale of ["en-GB", "ar-EG", "en-US"]) {
        const { react, vue } = await inBoth(
          { locale, today: TODAY, defaultValue: "2026-05-20", autoFocus: true },
          [() => keyOn("Home"), () => keyOn("End")],
        );
        expect(vue).toEqual(react);
      }
    });

    it("keeps the date in a shorter month on the month's last day", async () => {
      const { react, vue } = await inBoth(
        { ...base, defaultValue: "2026-01-31", autoFocus: true },
        [() => keyOn("PageDown"), () => keyOn("PageDown")],
      );
      expect(react.results.at(-2)).toBe("Saturday, March 28, 2026");
      expect(vue).toEqual(react);
    });

    it("follows the page's direction with the arrows, right to left", async () => {
      const { react, vue } = await inBoth(
        { ...base, defaultValue: "2026-05-25", autoFocus: true },
        [() => keyOn("ArrowLeft"), () => keyOn("ArrowRight")],
        "rtl",
      );
      expect(react.results[1]).toBe("Tuesday, May 26, 2026");
      expect(vue).toEqual(react);
    });

    it("chooses with a press, Enter and Space, uncontrolled", async () => {
      const { react, vue } = await inBoth(
        { ...base, defaultValue: "2026-05-25" },
        [
          () => press(cell("Thursday, May 14, 2026")),
          () => keyOn("ArrowRight"),
          () => keyOn("Enter"),
          () => keyOn("ArrowRight"),
          () => keyOn(" "),
          // Outside the month: nothing.
          () => press(document.querySelector("[data-outside]")!),
        ],
      );
      expect(react.heard.values).toEqual([
        "2026-05-14",
        "2026-05-15",
        "2026-05-16",
      ]);
      expect(react.events.map((event) => event.eventName)).toEqual([
        "date_selected",
        "date_selected",
        "date_selected",
      ]);
      expect(vue).toEqual(react);
    });

    it("is a controlled value's: it reports and draws only what it is given", async () => {
      const { react, vue } = await inBoth({ ...base, value: "2026-05-25" }, [
        () => press(cell("Thursday, May 14, 2026")),
      ]);
      expect(react.heard.values).toEqual(["2026-05-14"]);
      expect(vue).toEqual(react);
    });

    it("chooses a range: a start, then an end, in order, and starts again, the pointer showing the end", async () => {
      const hover = (name: string) => async () => {
        cell(name).dispatchEvent(
          new MouseEvent("mouseover", { bubbles: true }),
        );
        await settle();
      };
      // As a browser leaves an element: mouseout, which React's onMouseLeave
      // is drawn from, then mouseleave.
      const leave = async () => {
        const grid = grids()[0];
        grid.dispatchEvent(
          new MouseEvent("mouseout", {
            bubbles: true,
            relatedTarget: document.body,
          }),
        );
        grid.dispatchEvent(new MouseEvent("mouseleave"));
        await settle();
      };
      const { react, vue } = await inBoth({ ...base, mode: "range" }, [
        () => press(cell("Thursday, May 21, 2026")),
        hover("Sunday, May 17, 2026"),
        leave,
        focusDay("Wednesday, May 13, 2026"),
        () => press(cell("Sunday, May 17, 2026")),
        () => press(cell("Monday, May 25, 2026")),
        () => keyOn("ArrowRight"),
        () => keyOn("Enter"),
      ]);
      expect(react.heard.values).toEqual([
        { start: "2026-05-21" },
        { start: "2026-05-17", end: "2026-05-21" },
        { start: "2026-05-25" },
        { start: "2026-05-25", end: "2026-05-26" },
      ]);
      expect(react.events.map((event) => event.eventName)).toEqual(
        Array(4).fill("date_range_changed"),
      );
      expect(vue).toEqual(react);
    });

    it("keeps to its bounds, by key and by button, and reaches a closed day without choosing it", async () => {
      const { react, vue } = await inBoth(
        {
          ...base,
          defaultValue: "2026-05-11",
          min: "2026-05-10",
          max: "2026-06-20",
          isDateUnavailable: weekends,
          autoFocus: true,
        },
        [
          () => keyOn("ArrowUp"),
          () => keyOn("Enter"),
          () => keyOn("ArrowLeft"),
          () => keyOn("PageDown", { shiftKey: true }),
          () => keyOn("ArrowRight"),
          () => press(cell("Saturday, June 13, 2026")),
          () => press(document.querySelector('[aria-label="Previous month"]')!),
          () => press(document.querySelector('[aria-label="Next month"]')!),
        ],
      );
      // 10 May, the earliest day, is a Sunday: reached, never chosen.
      expect(react.heard.values).toEqual([]);
      expect(vue).toEqual(react);
    });

    it("goes to the previous and next month from its buttons, the tab stop with it", async () => {
      const { react, vue } = await inBoth(
        { ...base, defaultValue: "2026-05-25", months: 2 },
        [
          () => press(document.querySelector('[aria-label="Next month"]')!),
          () => press(document.querySelector('[aria-label="Next month"]')!),
          () => press(document.querySelector('[aria-label="Previous month"]')!),
        ],
      );
      expect(react.heard.months).toEqual(["2026-06", "2026-07", "2026-06"]);
      expect(vue).toEqual(react);
    });

    it("keeps focus on the month button pressed, and gives it to the day at the last month (GAP-332)", async () => {
      const { react, vue } = await inBoth(
        { ...base, defaultValue: "2026-05-25", max: "2026-07-20" },
        [
          () => press(document.querySelector('[aria-label="Next month"]')!),
          () => press(document.querySelector('[aria-label="Next month"]')!),
        ],
      );
      // Each step's result, then what holds focus, then the page.
      expect([react.results[1], react.results[4]]).toEqual([
        "Next month",
        "Monday, July 20, 2026",
      ]);
      expect(vue).toEqual(react);
    });

    it("shows a controlled month and reports the next one", async () => {
      const { react, vue } = await inBoth({ ...base, month: "2026-08" }, [
        () => press(document.querySelector('[aria-label="Next month"]')!),
        focusDay("Saturday, August 1, 2026"),
        () => keyOn("ArrowUp"),
      ]);
      expect(react.heard.months).toEqual(["2026-09", "2026-07"]);
      expect(vue).toEqual(react);
    });

    it("disabled: nothing to press; read only: reached, not chosen", async () => {
      for (const flag of [{ disabled: true }, { readOnly: true }]) {
        const { react, vue } = await inBoth(
          { ...base, defaultValue: "2026-05-25", ...flag },
          [
            () => press(cell("Thursday, May 14, 2026")),
            () => keyOn("ArrowRight"),
            () => keyOn("Enter"),
          ],
        );
        expect(react.heard.values).toEqual([]);
        expect(vue).toEqual(react);
      }
    });

    it("update:modelValue fires as React's onValueChange", async () => {
      const { react, vue } = await inBoth({ ...base }, [
        () => press(cell("Friday, May 22, 2026")),
      ]);
      expect(react.heard.values).toEqual(["2026-05-22"]);
      expect(vue.heard).toEqual(react.heard);
    });

    it("update:month fires as React's onMonthChange", async () => {
      const { react, vue } = await inBoth({ ...base }, [
        () => press(document.querySelector('[aria-label="Previous month"]')!),
      ]);
      expect(react.heard.months).toEqual(["2026-04"]);
      expect(vue.heard).toEqual(react.heard);
    });
  },
);
