/**
 * Calendar's recipe: the calendar's arithmetic, the locale's names, its
 * keyboard and its classes, for Calendar (and the pickers that open it) in
 * every framework. React's `Calendar` and Vue's `KozmosCalendar` both build
 * their grid from it. Framework-free (`recipes.framework-free.test.ts`).
 *
 * A day is a whole number: days since 1970-01-01, so a step is +1 and an
 * order is <. Every date is read and written as UTC, so no time zone or
 * daylight-saving change moves a day; the reader's own today is the one
 * local read (`localToday`).
 */

const DAY_MS = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_MONTH = /^(\d{4})-(\d{2})$/;

/** `YYYY-MM-DD` as a day, or null for anything that is not a real date. */
export function toDay(value: string | null | undefined): number | null {
  const match = value ? ISO_DATE.exec(value) : null;
  if (!match) return null;
  const day = Date.UTC(+match[1], +match[2] - 1, +match[3]) / DAY_MS;
  // Date.UTC rolls 2026-02-31 into March and month 13 into the next year;
  // a date that rolled is not one.
  return toIso(day) === value ? day : null;
}

/** A day as `YYYY-MM-DD`. */
export const toIso = (day: number) =>
  new Date(day * DAY_MS).toISOString().slice(0, 10);

/** A month as one number, year × 12 + its index, so a step is ±1. */
export const monthOf = (day: number) => {
  const date = new Date(day * DAY_MS);
  return date.getUTCFullYear() * 12 + date.getUTCMonth();
};

/** `YYYY-MM` as a month, or null. */
export function toMonth(value: string | null | undefined): number | null {
  const match = value ? ISO_MONTH.exec(value) : null;
  if (!match || +match[2] < 1 || +match[2] > 12) return null;
  return +match[1] * 12 + +match[2] - 1;
}

/** A month as `YYYY-MM`. */
export const toMonthIso = (month: number) =>
  toIso(firstOfMonth(month)).slice(0, 7);

export const firstOfMonth = (month: number) =>
  Date.UTC(Math.floor(month / 12), month % 12, 1) / DAY_MS;

export const weekdayOf = (day: number) => new Date(day * DAY_MS).getUTCDay();

/** The same date `months` later, on the month's last day where it has fewer. */
export function addMonths(day: number, months: number) {
  const target = monthOf(day) + months;
  const length = firstOfMonth(target + 1) - firstOfMonth(target);
  return (
    firstOfMonth(target) +
    Math.min(new Date(day * DAY_MS).getUTCDate(), length) -
    1
  );
}

/** The 42 days a month's grid shows: six weeks from its first week's start. */
export function monthGrid(month: number, firstDay: number) {
  const first = firstOfMonth(month);
  const start = first - ((weekdayOf(first) - firstDay + 7) % 7);
  return Array.from({ length: 42 }, (_, index) => start + index);
}

/** The reader's today, from their own clock and time zone. */
export function localToday(now = new Date()) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS;
}

// CLDR's first day of the week, for an engine without Intl.Locale's week
// information (Firefox 146 has none). Regions that start on Sunday or on
// Saturday; the Maldives start on Friday, and the rest of the world on
// Monday. Read from Chromium 145's getWeekInfo() on 21 Oct 2026, region by
// region; WebKit 26.0 ships older data (AE, DZ and JO on Saturday, CN and IS
// on Sunday).
const SUNDAY_FIRST =
  "AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW";
const SATURDAY_FIRST = "AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY";

/** The first day of the week in a region, 0 for Sunday to 6 for Saturday. */
export function regionFirstDay(region: string | undefined) {
  if (!region) return 1;
  if (SUNDAY_FIRST.includes(region)) return 0;
  if (SATURDAY_FIRST.includes(region)) return 6;
  return region === "MV" ? 5 : 1;
}

type WeekInfoLocale = Intl.Locale & {
  getWeekInfo?: () => { firstDay: number };
  weekInfo?: { firstDay: number };
};

/** The locale's first day of the week, 0 for Sunday to 6 for Saturday. */
export function firstDayOfWeek(locale: string) {
  try {
    const tag = new Intl.Locale(locale) as WeekInfoLocale;
    // Intl counts Monday 1 to Sunday 7; Date counts Sunday 0.
    const info = tag.getWeekInfo?.() ?? tag.weekInfo;
    if (info?.firstDay) return info.firstDay % 7;
    return regionFirstDay(tag.maximize().region);
  } catch {
    return 1;
  }
}

export const CALENDAR_CLASS = "kozmos-reset kozmos-calendar";
export const CALENDAR_MONTH_CLASS = "kozmos-reset kozmos-calendar-month";
export const CALENDAR_HEADER_CLASS = "kozmos-reset kozmos-calendar-header";
export const CALENDAR_TITLE_CLASS = "kozmos-reset kozmos-calendar-title";
export const CALENDAR_NAV_CLASS = "kozmos-reset kozmos-calendar-nav";
export const CALENDAR_NAV_BUTTON_CLASS =
  "kozmos-reset kozmos-calendar-nav-button";
export const CALENDAR_NAV_ICON_CLASS =
  "kozmos-rtl-mirror kozmos-calendar-nav-icon";
export const CALENDAR_GRID_CLASS = "kozmos-reset kozmos-calendar-grid";
export const CALENDAR_WEEKDAY_CLASS = "kozmos-reset kozmos-calendar-weekday";
export const CALENDAR_DAY_CLASS = "kozmos-reset kozmos-calendar-day";

/** The keys that move the calendar's focus, as the WAI-ARIA grid's. */
export const CALENDAR_NAVIGATION_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);

/** A month, a first and a last day, each as a day number, or null. */
export const withinDays = (
  day: number,
  low: number | null,
  high: number | null,
) => (low === null || day >= low) && (high === null || day <= high);

/** What a calendar names in its locale: its months, its days and its digits. */
export function calendarNames(locale: string) {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, {
      calendar: "gregory",
      timeZone: "UTC",
      ...options,
    });
  const firstDay = firstDayOfWeek(locale);
  const weekday = format({ weekday: "short" });
  return {
    firstDay,
    title: format({ month: "long", year: "numeric" }),
    full: format({ dateStyle: "full" }),
    number: new Intl.NumberFormat(locale, { useGrouping: false }),
    // 1970-01-04 was a Sunday: day 3.
    weekdays: Array.from({ length: 7 }, (_, index) =>
      weekday.format(((firstDay + index) % 7) * DAY_MS + 3 * DAY_MS),
    ),
  };
}

/**
 * The day a navigation key moves to from `from`: the arrows a day or a
 * week (left and right as the page reads, `rtl`), Home and End the week's
 * ends from the locale's first day, Page Up and Page Down a month, with
 * Shift a year.
 */
export function calendarKeyTarget(
  key: string,
  shiftKey: boolean,
  from: number,
  firstDay: number,
  rtl: boolean,
) {
  const back = rtl ? 1 : -1;
  const weekStart = from - ((weekdayOf(from) - firstDay + 7) % 7);
  return key === "ArrowLeft"
    ? from + back
    : key === "ArrowRight"
      ? from - back
      : key === "ArrowUp"
        ? from - 7
        : key === "ArrowDown"
          ? from + 7
          : key === "Home"
            ? weekStart
            : key === "End"
              ? weekStart + 6
              : addMonths(
                  from,
                  (key === "PageUp" ? -1 : 1) * (shiftKey ? 12 : 1),
                );
}

/** The day of a cell an event happened in (`[data-day]`), or null outside the month. */
export function calendarDayOf(target: EventTarget | null) {
  const day = (target as Element | null)
    ?.closest?.("[data-day]")
    ?.getAttribute("data-day");
  return toDay(day);
}
