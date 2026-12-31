/** The days of the week, Monday first, as the value names them. */
export const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;
export type Weekday = (typeof WEEKDAYS)[number];

/**
 * One day's hours: closed all day, open all day, or open from `open` to
 * `close`, each `HH:MM` on the 24-hour clock. A `close` before `open` is
 * the next day's (decision 179): 18:00 to 02:00 closes at 2 in the night.
 */
export type OpeningHoursDay =
  | { closed: true }
  | { alwaysOpen: true }
  | { open: string; close: string };

/** A week's hours, one entry per day. */
export type OpeningHours = Record<Weekday, OpeningHoursDay>;

const HOURS: OpeningHoursDay = { open: "08:00", close: "22:00" };
const CLOSED: OpeningHoursDay = { closed: true };

/**
 * A new Opening Hours property's week, Pointr Cloud's: Monday to Friday
 * 08:00 to 22:00, Saturday and Sunday closed.
 */
export const DEFAULT_OPENING_HOURS: OpeningHours = {
  monday: HOURS,
  tuesday: HOURS,
  wednesday: HOURS,
  thursday: HOURS,
  friday: HOURS,
  saturday: CLOSED,
  sunday: CLOSED,
};

/** The days' names in a language, Monday first. */
export function weekdayNames(locale: string | undefined) {
  const format = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    timeZone: "UTC",
  });
  // 1 January 2024 was a Monday.
  return WEEKDAYS.map((_, index) =>
    format.format(Date.UTC(2024, 0, 1 + index)),
  );
}

/** The week from the day it starts on, each day with its place in WEEKDAYS. */
export const weekFrom = (start: Weekday) =>
  WEEKDAYS.map((_, offset) => {
    const index = (WEEKDAYS.indexOf(start) + offset) % 7;
    return { day: WEEKDAYS[index], index };
  });

/** A complete `HH:MM` (seconds allowed), not a cleared or partial field. */
const complete = (time: string) =>
  /^\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(time);

const DAY = 24 * 60;
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The time `step` minutes on or back from `time`, on the step's grid,
 * carrying into the hour and round midnight: 08:00 back is 07:55, 08:03 on
 * is 08:05, 23:55 on is 00:00. An empty field starts at midnight going on,
 * at the last step going back.
 */
function stepTime(time: string, step: number, direction: 1 | -1) {
  const match = /^(\d{2}):(\d{2})/.exec(time);
  let minutes: number;
  if (!match) minutes = direction === 1 ? 0 : DAY - step;
  else {
    const now = +match[1] * 60 + +match[2];
    minutes =
      direction === 1
        ? (Math.floor(now / step) + 1) * step
        : (Math.ceil(now / step) - 1) * step;
  }
  minutes = ((minutes % DAY) + DAY) % DAY;
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** What a day is, one at a time: hours, closed, or always open. */
export type OpeningHoursMode = "hours" | "closed" | "alwaysOpen";
/** Which end of a day's hours a time is. */
export type OpeningHoursEdge = "open" | "close";

/** A day read for its row: what it is, its times, and whether they go past midnight. */
export function readOpeningHours(day: OpeningHoursDay) {
  const mode: OpeningHoursMode =
    "closed" in day ? "closed" : "alwaysOpen" in day ? "alwaysOpen" : "hours";
  const open = "open" in day ? day.open : "";
  const close = "close" in day ? day.close : "";
  return {
    mode,
    open,
    close,
    // Only two whole times compare: a cleared close is not overnight.
    overnight: complete(open) && complete(close) && close < open,
  };
}

/** A day's hours with one end moved to `time`. */
export const withTime = (
  { open, close }: { open: string; close: string },
  edge: OpeningHoursEdge,
  time: string,
): OpeningHoursDay =>
  edge === "open" ? { open: time, close } : { open, close: time };

/** The day a choice makes: the hours it last had, or Cloud's, when it opens. */
export const dayOf = (
  mode: string,
  last: OpeningHoursDay | undefined,
): OpeningHoursDay =>
  mode === "hours"
    ? (last ?? HOURS)
    : mode === "closed"
      ? CLOSED
      : { alwaysOpen: true };

/**
 * The time a key steps a field to, or undefined for a key that is not the
 * editor's: Up and Down Arrow step by `stepMinutes` (Alt+Down Arrow still
 * opens the list), never in a field that is read only.
 */
export function steppedTime(
  event: Pick<KeyboardEvent, "key" | "altKey" | "ctrlKey" | "metaKey">,
  field: { readOnly: boolean },
  time: string,
  stepMinutes: number,
) {
  if (
    (event.key !== "ArrowUp" && event.key !== "ArrowDown") ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    field.readOnly
  )
    return undefined;
  return stepTime(time, stepMinutes, event.key === "ArrowUp" ? 1 : -1);
}
