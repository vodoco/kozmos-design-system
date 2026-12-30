import React from "react";
import { clsx } from "clsx";
import { Button } from "../../components/Button/Button";
import { SegmentedControl } from "../../components/SegmentedControl/SegmentedControl";
import { Text } from "../../components/Text/Text";
import { TimePicker } from "../../components/TimePicker/TimePicker";
import {
  dayOf,
  DEFAULT_OPENING_HOURS,
  readOpeningHours,
  steppedTime,
  weekdayNames,
  weekFrom,
  withTime,
  type OpeningHours,
  type OpeningHoursDay,
  type Weekday,
} from "../recipes/opening-hours-editor";

export {
  DEFAULT_OPENING_HOURS,
  WEEKDAYS,
} from "../recipes/opening-hours-editor";
export type {
  OpeningHours,
  OpeningHoursDay,
  Weekday,
} from "../recipes/opening-hours-editor";

export interface OpeningHoursEditorProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "defaultValue" | "onChange"
> {
  /** The week, for a product that holds it. */
  value?: OpeningHours;
  /** The week an editor that holds its own starts with. Cloud's default. */
  defaultValue?: OpeningHours;
  /** Called with the whole week after each edit, and the day edited. */
  onValueChange?: (value: OpeningHours, day: Weekday) => void;
  /** Names the days, through Intl; by default the browser's language. */
  locale?: string;
  /** The day listed first. Default Monday, the value's own order. */
  weekStart?: Weekday;
  /**
   * The minutes between the times the list of times offers, and the step a
   * time field's Up and Down Arrow keys take, whichever part of the time is
   * focused, on that grid, carrying into the hour and round midnight: 5 from
   * 08:00 back is 07:55, from 23:55 on is 00:00. The browser's own arrows
   * step one part by one and never carry, so the editor takes them over.
   * Default 5, Cloud's.
   */
  stepMinutes?: number;
  /**
   * Days whose hours differ across a multi-selection (GAP-153): no choice
   * is drawn, and `mixedLabel` says so, until the visitor chooses one.
   */
  mixedDays?: readonly Weekday[];
  /** Default "Multiple values". */
  mixedLabel?: string;
  /**
   * Per day, going back to the multi-selection's several hours: drawn
   * under the day while it is not mixed. Give it for a day that was.
   */
  onResetMixed?: Partial<Record<Weekday, () => void>>;
  /** Default "Reset to multiple values". */
  resetMixedLabel?: string;
  /** The choices' words. Defaults "Hours", "Closed", "Always open". */
  hoursLabel?: string;
  closedLabel?: string;
  alwaysOpenLabel?: string;
  /** Drawn beside a close time before the open time. Default "+1 day". */
  nextDayLabel?: string;
  /** Names a time field. Default `<day> opening time`, `<day> closing time`. */
  timeLabel?: (day: string, edge: "open" | "close") => string;
  /** Names a time field's list button. Default `Choose <time field>`. */
  chooseTimeLabel?: (field: string) => string;
  disabled?: boolean;
}

/**
 * The Opening Hours property's editor (CLOUD-UI-004): the seven days, each
 * Hours, Closed or Always open, and for Hours its opening and closing time.
 * Every control is reached by Tab (Cloud's had no tab stop). Overnight hours
 * are allowed (decision 179): a closing time before the opening time is the
 * next day's, and "+1 day" says so beside it, and to a screen reader with
 * the field.
 *
 * Built from SegmentedControl, for the three states a day can be in, one at
 * a time (two switches, Cloud's, can both be on), and TimePicker, typed or
 * chosen from its list. A Dashboard module (decision 183).
 */
const OpeningHoursEditor = React.forwardRef<
  HTMLDivElement,
  OpeningHoursEditorProps
>(
  (
    {
      className,
      value: valueProp,
      defaultValue = DEFAULT_OPENING_HOURS,
      onValueChange,
      locale,
      weekStart = "monday",
      stepMinutes = 5,
      mixedDays = [],
      mixedLabel = "Multiple values",
      onResetMixed,
      resetMixedLabel = "Reset to multiple values",
      hoursLabel = "Hours",
      closedLabel = "Closed",
      alwaysOpenLabel = "Always open",
      nextDayLabel = "+1 day",
      timeLabel = (day, edge) =>
        `${day} ${edge === "open" ? "opening" : "closing"} time`,
      chooseTimeLabel = (field) => `Choose ${field}`,
      disabled,
      ...props
    },
    ref,
  ) => {
    const [held, setHeld] = React.useState(defaultValue);
    const value = valueProp ?? held;
    // The hours a day had before it was closed, given back when it opens.
    const last = React.useRef<Partial<Record<Weekday, OpeningHoursDay>>>({});
    const id = React.useId();
    const names = React.useMemo(() => weekdayNames(locale), [locale]);
    const items = [
      { value: "hours", label: hoursLabel },
      { value: "closed", label: closedLabel },
      { value: "alwaysOpen", label: alwaysOpenLabel },
    ];

    const set = (day: Weekday, next: OpeningHoursDay) => {
      const week = { ...value, [day]: next };
      if (valueProp === undefined) setHeld(week);
      onValueChange?.(week, day);
    };

    return (
      <div
        ref={ref}
        className={clsx("kozmos-opening-hours", className)}
        {...props}
      >
        {weekFrom(weekStart).map(({ day, index }) => {
          const name = names[index];
          const hours = value[day];
          const mixed = mixedDays.includes(day);
          const { mode, open, close, overnight } = readOpeningHours(hours);
          const nameId = `${id}-${day}`;
          const nextDayId = `${id}-${day}-next`;
          const reset = onResetMixed?.[day];
          // Up and Down Arrow step the time by stepMinutes (Alt+Down Arrow
          // still opens the list).
          const arrows =
            (edge: "open" | "close") =>
            (event: React.KeyboardEvent<HTMLInputElement>) => {
              const next = steppedTime(
                event,
                event.currentTarget,
                edge === "open" ? open : close,
                stepMinutes,
              );
              if (next === undefined) return;
              event.preventDefault();
              set(day, withTime({ open, close }, edge, next));
            };
          return (
            // The day's choice is named by the day, and its times carry the
            // day in theirs: a group round them would say the day twice.
            // The name and the choice share a line while both fit; in a
            // narrow column the choice goes under the name.
            <div key={day} className="kozmos-opening-hours-day">
              <div className="kozmos-opening-hours-head">
                <Text id={nameId} as="span" size="sm" weight="medium">
                  {name}
                </Text>
                <SegmentedControl
                  size="sm"
                  aria-labelledby={nameId}
                  items={items}
                  value={mixed ? null : mode}
                  disabled={disabled}
                  onValueChange={(next) => {
                    if (!next || (next === mode && !mixed)) return;
                    if (mode === "hours") last.current[day] = hours;
                    set(day, dayOf(next, last.current[day]));
                  }}
                />
              </div>
              {mixed ? (
                <Text size="sm" color="muted">
                  {mixedLabel}
                </Text>
              ) : mode === "hours" ? (
                <div className="kozmos-opening-hours-times">
                  <TimePicker
                    aria-label={timeLabel(name, "open")}
                    chooseTimeLabel={chooseTimeLabel(timeLabel(name, "open"))}
                    locale={locale}
                    step={stepMinutes * 60}
                    value={open}
                    disabled={disabled}
                    onKeyDown={arrows("open")}
                    onChange={(event) =>
                      set(
                        day,
                        withTime({ open, close }, "open", event.target.value),
                      )
                    }
                  />
                  <TimePicker
                    aria-label={timeLabel(name, "close")}
                    chooseTimeLabel={chooseTimeLabel(timeLabel(name, "close"))}
                    aria-describedby={overnight ? nextDayId : undefined}
                    locale={locale}
                    step={stepMinutes * 60}
                    value={close}
                    disabled={disabled}
                    onKeyDown={arrows("close")}
                    onChange={(event) =>
                      set(
                        day,
                        withTime({ open, close }, "close", event.target.value),
                      )
                    }
                  />
                  {overnight ? (
                    <Text id={nextDayId} as="span" size="xs" color="muted">
                      {nextDayLabel}
                    </Text>
                  ) : null}
                </div>
              ) : null}
              {reset && !mixed && !disabled ? (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="kozmos-opening-hours-reset"
                  onClick={reset}
                >
                  {resetMixedLabel}
                </Button>
              ) : null}
            </div>
          );
        })}
      </div>
    );
  },
);
OpeningHoursEditor.displayName = "OpeningHoursEditor";

export { OpeningHoursEditor };
