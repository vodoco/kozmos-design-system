/**
 * TimePicker's recipe: its classes, its list of times and how the arrows
 * step its time (GAP-256), for every framework. React's `TimePicker` and
 * Vue's `KozmosTimePicker` both build their field and list from it, on the
 * temporal field's recipe (`date-picker.ts`). Framework-free
 * (`recipes.framework-free.test.ts`).
 */

export const TIME_INPUT_CLASS = "kozmos-temporal-input kozmos-time-input";
/** Room for the button, as PasswordInput keeps for its toggle. */
export const TIME_INPUT_ROOM_CLASS =
  "pe-[calc(var(--density-field-height-md,2.75rem)_+_0.25rem)]";
export const TIME_PICKER_PANEL_CLASS = "kozmos-time-picker-panel";

/** `HH:MM` as minutes after midnight, or null. */
export const toMinutes = (value: unknown) => {
  const match = typeof value === "string" && /^(\d{2}):(\d{2})/.exec(value);
  return match ? +match[1] * 60 + +match[2] : null;
};
const pad = (n: number) => String(n).padStart(2, "0");
const DAY = 24 * 60;

/**
 * The time `every` minutes on or back from `time` (GAP-256), on the step's
 * grid from `first`, carrying into the hour: 08:00 back by 5 is 07:55, 08:03
 * on is 08:05. It stays between `first` and `last` when the field has a
 * `min` or `max`, and otherwise goes round midnight: 23:55 on is 00:00. An
 * empty field starts at the first time going on, at the last going back.
 */
export function stepTime(
  time: string,
  every: number,
  direction: 1 | -1,
  first: number,
  last: number,
  bounded: boolean,
) {
  const now = toMinutes(time);
  const lastOnGrid = first + Math.floor((last - first) / every) * every;
  let minutes =
    now === null
      ? direction === 1
        ? first
        : lastOnGrid
      : direction === 1
        ? first + (Math.floor((now - first) / every) + 1) * every
        : first + (Math.ceil((now - first) / every) - 1) * every;
  if (bounded) minutes = Math.min(Math.max(minutes, first), lastOnGrid);
  else minutes = ((minutes % DAY) + DAY) % DAY;
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/**
 * What the field's own `step`, `min` and `max` make of the list: every
 * `step` seconds from `min` to `max`, 30 minutes apart when it asks for
 * none, and the arrows' step in minutes, for a `step` of whole minutes only.
 */
export function timeGrid(step: unknown, min: unknown, max: unknown) {
  const seconds = Number(step);
  return {
    every: seconds >= 60 ? Math.round(seconds / 60) : 30,
    first: toMinutes(min) ?? 0,
    last: toMinutes(max) ?? 24 * 60 - 1,
    arrowStep:
      Number.isFinite(seconds) && seconds >= 60 && seconds % 60 === 0
        ? seconds / 60
        : null,
  };
}

/** The list's times, in the locale's own short time (09:30, 9:30 AM), in the clock asked for. */
export function timeOptions(
  locale: string,
  hourCycle: "h12" | "h23" | undefined,
  first: number,
  last: number,
  every: number,
) {
  const format = new Intl.DateTimeFormat(locale, {
    timeStyle: "short",
    hourCycle,
    timeZone: "UTC",
  });
  const times = [];
  for (let at = first; at <= last; at += every)
    times.push({
      value: `${pad(Math.floor(at / 60))}:${pad(at % 60)}`,
      label: format.format(at * 60_000),
    });
  return times;
}

/**
 * Whether Up or Down Arrow steps the time by the field's step (GAP-256),
 * whichever part is focused: no modifier, and a step of whole minutes.
 */
export const stepsTime = (
  event: {
    key: string;
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
  },
  arrowStep: number | null,
) =>
  arrowStep !== null &&
  (event.key === "ArrowUp" || event.key === "ArrowDown") &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.shiftKey;
