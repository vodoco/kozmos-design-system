// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import * as KozmosReactDashboard from "@kozmos-ds/react/dashboard";
import { h } from "vue";
import {
  DEFAULT_OPENING_HOURS,
  KozmosOpeningHoursEditor,
  KozmosPropertyField,
  WEEKDAYS,
  type KozmosOpeningHours,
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
 * OpeningHoursEditor's stories, which React's meta draws in a PropertyField,
 * drawn in both, on the server and mounted, and React's own tests
 * (OpeningHoursEditor.test.tsx), run on both: Cloud's default week, the
 * days in the locale's words from the week start asked for, every choice by
 * keyboard with a day's own times given back, the times stepped by the
 * step, round midnight, overnight hours said as such, and mixed days with
 * their way back. Then days in a script of its own, right to left.
 */
const PAIR: Pair = {
  react: KozmosReactDashboard.OpeningHoursEditor,
  vue: KozmosOpeningHoursEditor,
};
const week = (days: Partial<KozmosOpeningHours> = {}): KozmosOpeningHours => ({
  ...DEFAULT_OPENING_HOURS,
  ...days,
});
/** Each day's choice is a group named by the day; its row holds the rest. */
const choices = (name: string) => one("radiogroup", name);
const day = (name: string) =>
  choices(name).closest<HTMLElement>(".kozmos-opening-hours-day")!;
const choice = (name: string, option: string) =>
  one("radio", option, choices(name));
const chosen = (name: string) =>
  all("radio", undefined, choices(name))
    .filter((radio) => radio.getAttribute("aria-checked") === "true")
    .map(nameOf);
/**
 * A server's HTML with each time list's button read without its ids: Reka's
 * trigger writes one of its own there, which Vue's takes off once mounted
 * (time-picker.parity.spec.ts). The mounted drawing compares it whole.
 */
const untie = (html: string) =>
  html.replace(/<button [^>]*kozmos-date-picker-trigger[^>]*>/g, (tag) =>
    tag.replace(/ (id|aria-controls)="[^"]*"/g, ""),
  );
const noTime = (label: string) => all("input", label).length === 0;

const STORIES: Record<string, Record<string, unknown>> = {
  Default: { locale: "en-GB" },
  Overnight: {
    locale: "en-GB",
    defaultValue: week({
      friday: { open: "18:00", close: "02:00" },
      saturday: { open: "18:00", close: "03:00" },
      sunday: { alwaysOpen: true },
    }),
  },
  Localised: {
    locale: "de",
    weekStart: "sunday",
    hoursLabel: "Öffnungszeiten",
    closedLabel: "Geschlossen",
    alwaysOpenLabel: "Immer geöffnet",
  },
  Mixed: { locale: "en-GB", mixedDays: ["saturday", "sunday"] },
};
const FRAME = { name: "Opening Hours", onRemove: () => {} };

describe("KozmosOpeningHoursEditor draws what React's OpeningHoursEditor draws", () => {
  useOverlayPage();

  for (const [name, args] of Object.entries(STORIES))
    it(`${name}: in its property's frame, on the server and mounted`, async () => {
      const react = () =>
        e(
          KozmosReactDashboard.PropertyField,
          FRAME,
          e(KozmosReactDashboard.OpeningHoursEditor, args),
        );
      const vue = () =>
        h(KozmosPropertyField, FRAME, () => h(KozmosOpeningHoursEditor, args));
      const server = await serverBoth(react(), vue, untie);
      expect(server.react).toContain("kozmos-opening-hours");
      expect(server.vue).toBe(server.react);
      const drawn = await mountReact(react);
      expect(await mountVue(vue)).toBe(drawn);
    });

  it("starts as Cloud's new field: Monday to Friday 08:00–22:00, the weekend closed", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ locale: "en-GB" });
      expect(all("radiogroup").map(nameOf)).toEqual([
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ]);
      for (const name of ["Monday", "Friday"]) {
        expect(chosen(name)).toEqual(["Hours"]);
        expect(input(`${name} opening time`).value).toBe("08:00");
        expect(input(`${name} closing time`).value).toBe("22:00");
      }
      for (const name of ["Saturday", "Sunday"]) {
        expect(chosen(name)).toEqual(["Closed"]);
        expect(noTime(`${name} opening time`)).toBe(true);
        expect(day(name).querySelector("input")).toBeNull();
      }
    }));

  it("names the days in the locale's words, from the week start asked for", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ locale: "de", weekStart: "sunday" });
      expect(all("radiogroup").map(nameOf)).toEqual([
        "Sonntag",
        "Montag",
        "Dienstag",
        "Mittwoch",
        "Donnerstag",
        "Freitag",
        "Samstag",
      ]);
      expect(input("Montag opening time").value).toBe("08:00");
      // Both follow the app.
      await page.set({ locale: "en-GB", weekStart: "saturday" });
      expect(all("radiogroup").map(nameOf).slice(0, 3)).toEqual([
        "Saturday",
        "Sunday",
        "Monday",
      ]);
    }));

  it("names the days in a script of its own, in a right-to-left page", () =>
    inBoth(PAIR, async (page) => {
      const around = { tag: "div", props: { dir: "rtl" } };
      await page.mount(
        {
          locale: "ar-EG",
          weekStart: "saturday",
          timeLabel: (name: string, edge: string) =>
            edge === "open" ? `فتح ${name}` : `إغلاق ${name}`,
          chooseTimeLabel: (field: string) => `اختر ${field}`,
        },
        undefined,
        around,
      );
      expect(nameOf(all("radiogroup")[0])).toBe("السبت");
      // The value stays the 24-hour clock's, whatever digits the list shows.
      expect(input("فتح الاثنين").value).toBe("08:00");
      await page.step(() => press(one("button", "اختر فتح الاثنين")));
      const times = all("option").map((option) => option.textContent);
      expect(times.length).toBeGreaterThan(100);
      expect(times[0]).toMatch(/[٠-٩]/);
    }));

  it(
    "is reached and changed by keyboard: Closed, Always open, and Hours with the day's own times back",
    { timeout: STEPS_TIMEOUT },
    () =>
      inBoth(PAIR, async (page) => {
        const onValueChange = vi.fn();
        const monday = { open: "09:30", close: "17:00" };
        await page.mount({
          locale: "en-GB",
          defaultValue: week({ monday }),
          onValueChange,
        });
        // The first tab stop is Monday's choice: Cloud's editor had none.
        // The group's stop hands focus to the choice made.
        expect(tabStops()[0]).toBe(choices("Monday"));
        await page.step(() => choices("Monday").focus());
        expect(document.activeElement).toBe(choice("Monday", "Hours"));
        const go = async (key: string) => {
          await page.step(() => keyboard(key));
          await page.step(() => keyboard("Enter"));
        };
        await go("ArrowRight");
        expect(onValueChange).toHaveBeenLastCalledWith(
          week({ monday: { closed: true } }),
          "monday",
        );
        expect(noTime("Monday opening time")).toBe(true);
        await go("ArrowRight");
        expect(onValueChange).toHaveBeenLastCalledWith(
          week({ monday: { alwaysOpen: true } }),
          "monday",
        );
        await go("Home");
        expect(onValueChange).toHaveBeenLastCalledWith(
          week({ monday }),
          "monday",
        );
        // Then into the times, each a tab stop.
        const stops = tabStops();
        expect(stops[stops.indexOf(choice("Monday", "Hours")) + 1]).toBe(
          input("Monday opening time"),
        );
      }),
  );

  it("reports the whole week and the day edited, and changes no other", async () => {
    const heard = vi.fn();
    const held = week();
    await mountVue(() =>
      h(KozmosOpeningHoursEditor, {
        locale: "en-GB",
        modelValue: held,
        "onUpdate:modelValue": heard,
      }),
    );
    await press(choice("Friday", "Closed"));
    await settle();
    expect(heard.mock.calls).toEqual([
      [{ ...DEFAULT_OPENING_HOURS, friday: { closed: true } }, "friday"],
    ]);
    // The app holds it: until it gives the new week, the old one stands.
    expect(chosen("Friday")).toEqual(["Hours"]);
    expect(held).toEqual(DEFAULT_OPENING_HOURS);
    expect(Object.keys(held)).toEqual([...WEEKDAYS]);
  });

  it("steps the times by five minutes in the list, carrying into the hour (decision 179)", () =>
    inBoth(PAIR, async (page) => {
      const onValueChange = vi.fn();
      await page.mount({ locale: "en-GB", onValueChange });
      await page.step(() => press(one("button", "Choose Monday opening time")));
      expect(document.activeElement).toBe(
        one("listbox", "Choose Monday opening time"),
      );
      // 08:00, back one step: 07:55, not Cloud's 08:55.
      await page.step(() => keyboard("ArrowUp"));
      await page.step(() => keyboard("Enter"));
      expect(onValueChange).toHaveBeenLastCalledWith(
        week({ monday: { open: "07:55", close: "22:00" } }),
        "monday",
      );
    }));

  it(
    "steps the time fields' own arrows by the step, carrying and wrapping, not the browser's one",
    { timeout: STEPS_TIMEOUT },
    () =>
      inBoth(PAIR, async (page) => {
        const onValueChange = vi.fn();
        const tuesday = { open: "08:03", close: "23:55" };
        await page.mount({
          locale: "en-GB",
          defaultValue: week({ tuesday }),
          onValueChange,
        });
        const arrow = async (label: string, key: string) => {
          input(label).focus();
          let prevented = false;
          await page.step(() => {
            prevented = keyboard(key).defaultPrevented;
          });
          // The arrows are the editor's: the browser's default is prevented.
          expect(prevented, `${label} ${key}`).toBe(true);
          return input(label).value;
        };
        // 08:00 back one step carries into the hour: 07:55.
        expect(await arrow("Monday opening time", "ArrowDown")).toBe("07:55");
        expect(onValueChange).toHaveBeenLastCalledWith(
          week({ tuesday, monday: { open: "07:55", close: "22:00" } }),
          "monday",
        );
        // One step a press: the field's own stepping never adds another.
        expect(onValueChange).toHaveBeenCalledTimes(1);
        await arrow("Monday opening time", "ArrowUp");
        expect(await arrow("Monday opening time", "ArrowUp")).toBe("08:05");
        // Off the grid, a step lands on it: 08:03 up is 08:05.
        expect(await arrow("Tuesday opening time", "ArrowUp")).toBe("08:05");
        // Round midnight: 23:55 on is 00:00, an overnight close.
        expect(await arrow("Tuesday closing time", "ArrowUp")).toBe("00:00");
        expect(onValueChange.mock.lastCall).toEqual([
          expect.objectContaining({
            tuesday: { open: "08:05", close: "00:00" },
          }),
          "tuesday",
        ]);
        expect(withText("+1 day", day("Tuesday"))).toHaveLength(1);
        // Alt+Down Arrow still opens the list.
        input("Thursday opening time").focus();
        await page.step(() => keyboard("ArrowDown", { altKey: true }));
        expect(all("listbox", "Choose Thursday opening time")).toHaveLength(1);
        expect(input("Thursday opening time").value).toBe("08:00");
      }),
  );

  it("steps by the minutes asked for", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ locale: "en-GB", stepMinutes: 15 });
      input("Monday opening time").focus();
      await page.step(() => keyboard("ArrowUp"));
      expect(input("Monday opening time").value).toBe("08:15");
    }));

  it('does not say "+1 day" for a cleared or partial closing time', () =>
    inBoth(PAIR, async (page) => {
      await page.mount({
        locale: "en-GB",
        value: week({
          monday: { open: "08:00", close: "" },
          tuesday: { open: "", close: "02:00" },
        }),
      });
      expect(withText("+1 day")).toEqual([]);
      expect(
        input("Monday closing time").hasAttribute("aria-describedby"),
      ).toBe(false);
    }));

  it('allows overnight hours, and says "+1 day" beside the close, to the field too', () =>
    inBoth(PAIR, async (page) => {
      await page.mount({
        locale: "en-GB",
        value: week({ friday: { open: "18:00", close: "02:00" } }),
      });
      expect(withText("+1 day", day("Friday"))).toHaveLength(1);
      expect(describedBy(input("Friday closing time"))).toContain("+1 day");
      expect(withText("+1 day", day("Thursday"))).toEqual([]);
      await page.set({ locale: "en-GB", value: week() });
      expect(withText("+1 day")).toEqual([]);
      expect(
        input("Friday closing time").hasAttribute("aria-describedby"),
      ).toBe(false);
    }));

  it("shows a mixed day as no choice and its label, until one is chosen, and offers the reset", () =>
    inBoth(PAIR, async (page) => {
      const onValueChange = vi.fn();
      const reset = vi.fn();
      const given = { locale: "en-GB", value: week() };
      await page.mount({ ...given, mixedDays: ["monday"], onValueChange });
      expect(chosen("Monday")).toEqual([]);
      expect(withText("Multiple values", day("Monday"))).toHaveLength(1);
      expect(noTime("Monday opening time")).toBe(true);
      await page.step(() => press(choice("Monday", "Hours")));
      expect(onValueChange).toHaveBeenLastCalledWith(
        week({ monday: { open: "08:00", close: "22:00" } }),
        "monday",
      );
      await page.set({ ...given, onResetMixed: { monday: reset } });
      // Only the day that was mixed has a way back.
      const back = one("button", "Reset to multiple values");
      expect(day("Monday").contains(back)).toBe(true);
      await page.step(() => press(back));
      expect(reset).toHaveBeenCalledTimes(1);
      // Disabled, it offers none, and no control is a tab stop.
      await page.set({
        ...given,
        onResetMixed: { monday: reset },
        disabled: true,
      });
      expect(all("button", "Reset to multiple values")).toEqual([]);
      expect(
        tabStops().filter((stop) => stop.matches("button, input")),
      ).toEqual([]);
    }));
});
