/** A day of the week, as the week's value names it. */
export type KozmosWeekday =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

/**
 * One day's hours: closed all day, open all day, or open from `open` to
 * `close`, each `HH:MM` on the 24-hour clock. A `close` before `open` is
 * the next day's (decision 179): 18:00 to 02:00 closes at 2 in the night.
 */
export type KozmosOpeningHoursDay =
  | { closed: true }
  | { alwaysOpen: true }
  | { open: string; close: string };

/** A week's hours, one entry per day. */
export type KozmosOpeningHours = Record<KozmosWeekday, KozmosOpeningHoursDay>;
