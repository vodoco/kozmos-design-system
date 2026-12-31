import {
  computed,
  defineComponent,
  h,
  nextTick,
  normalizeClass,
  onMounted,
  onUpdated,
  ref,
  shallowRef,
  useId,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { ChevronLeft, ChevronRight } from "@kozmos-ds/icons/vue";
import {
  addMonths,
  CALENDAR_CLASS,
  CALENDAR_DAY_CLASS,
  CALENDAR_GRID_CLASS,
  CALENDAR_HEADER_CLASS,
  CALENDAR_MONTH_CLASS,
  CALENDAR_NAV_BUTTON_CLASS,
  CALENDAR_NAV_CLASS,
  CALENDAR_NAV_ICON_CLASS,
  CALENDAR_NAVIGATION_KEYS,
  CALENDAR_TITLE_CLASS,
  CALENDAR_WEEKDAY_CLASS,
  calendarDayOf,
  calendarKeyTarget,
  calendarNames,
  cn,
  firstOfMonth,
  localToday,
  monthGrid,
  monthOf,
  resolveLocale,
  toDay,
  toIso,
  toMonth,
  toMonthIso,
  withinDays,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import type { KozmosDateRangeValue } from "./types";

const DAY_MS = 86_400_000;

/**
 * Vue's counterpart of React's Calendar: a month grid, one or two months
 * side by side, to choose a day or a range in (decision 104), the `<div>`
 * React's draws, from the same recipe (`recipes/calendar.ts`). Days are
 * `YYYY-MM-DD` strings, as DatePicker's are. The keyboard follows the
 * WAI-ARIA date picker dialog's grid: the arrows move a day or a week, Home
 * and End to the week's ends, Page Up and Page Down a month, with Shift a
 * year, and Enter or Space chooses. Right to left, the arrows follow the
 * page. It draws no surface of its own: DatePicker opens it in a Popover,
 * and a page can set it on a Card.
 *
 * `v-model` is React's `value` and `onValueChange`: a day, or with `mode`
 * range `{ start }` and then `{ start, end }`; unbound, it starts with
 * `default-value`. `v-model:month` is React's `month` and `onMonthChange`,
 * the first month shown, `YYYY-MM`.
 */
export const KozmosCalendar = defineComponent({
  name: "KozmosCalendar",
  inheritAttrs: false,
  props: {
    /** One day (the default), or a range of them. */
    mode: { type: String as PropType<"single" | "range">, default: "single" },
    /** The chosen day, or range, `v-model`: React's `value`. */
    modelValue: {
      type: [String, Object] as PropType<string | null | KozmosDateRangeValue>,
      default: undefined,
    },
    defaultValue: {
      type: [String, Object] as PropType<string | KozmosDateRangeValue>,
      default: undefined,
    },
    /** How many months show side by side: one, or two. */
    months: { type: Number as PropType<1 | 2>, default: 1 },
    /** The first month shown, `YYYY-MM`, `v-model:month`. */
    month: { type: String, default: undefined },
    /** The first month shown at first: by default the value's, else today's. */
    defaultMonth: { type: String, default: undefined },
    /** The earliest day that can be chosen, `YYYY-MM-DD`. */
    min: { type: String, default: undefined },
    /** The latest day that can be chosen, `YYYY-MM-DD`. */
    max: { type: String, default: undefined },
    /** A day this returns true for can be reached but not chosen. */
    isDateUnavailable: {
      type: Function as PropType<(date: string) => boolean>,
      default: undefined,
    },
    /**
     * The BCP 47 locale that names the months and the days and picks the
     * first day of the week. Defaults to the document's language, then the
     * browser's.
     */
    locale: { type: String, default: undefined },
    /** The day drawn as today, `YYYY-MM-DD`. Defaults to the reader's own. */
    today: { type: String, default: undefined },
    /** Nothing can be chosen or reached. */
    disabled: { type: Boolean, default: undefined },
    /** The days can be reached and read, not chosen. */
    readOnly: { type: Boolean, default: undefined },
    /** Focuses the day that takes focus, once it mounts. */
    autoFocus: { type: Boolean, default: undefined },
    previousMonthLabel: { type: String, default: "Previous month" },
    nextMonthLabel: { type: String, default: "Next month" },
  },
  emits: {
    /**
     * React's onValueChange: the day each time one is chosen, the chosen
     * one included; in a range `{ start }` for a first day, and
     * `{ start, end }`, in order, for the second.
     */
    "update:modelValue": (_value: string | KozmosDateRangeValue) => true,
    /** React's onMonthChange: the first month shown, `YYYY-MM`, as it changes. */
    "update:month": (_month: string) => true,
  },
  slots: Object as SlotsType<{
    /** Taken and not drawn: React's Calendar draws its months over its children. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const { trackEvent } = useKozmosAnalytics();
    const id = useId();
    const root = shallowRef<HTMLElement | null>(null);
    const range = () => props.mode === "range";
    const names = computed(() => calendarNames(resolveLocale(props.locale)));

    const uncontrolledValue = ref(props.defaultValue as unknown);
    const value = () =>
      props.modelValue !== undefined
        ? props.modelValue
        : (uncontrolledValue.value as typeof props.modelValue);
    const single = () =>
      range() ? null : toDay(value() as string | null | undefined);
    const start = () =>
      range()
        ? toDay((value() as KozmosDateRangeValue | undefined)?.start)
        : null;
    const end = () =>
      range()
        ? toDay((value() as KozmosDateRangeValue | undefined)?.end)
        : null;

    const lowest = () => toDay(props.min);
    const highest = () => toDay(props.max);
    const today = () => toDay(props.today) ?? localToday();
    const unavailable = (day: number) =>
      !withinDays(day, lowest(), highest()) ||
      !!props.isDateUnavailable?.(toIso(day));

    // The first month shown can be no later than leaves the last one on
    // the latest day's month.
    const lowMonth = () => {
      const low = lowest();
      return low === null ? null : monthOf(low);
    };
    const highMonth = () => {
      const high = highest();
      return high === null ? null : monthOf(high) - props.months + 1;
    };
    const clampMonth = (month: number) =>
      Math.max(lowMonth() ?? month, Math.min(highMonth() ?? month, month));
    const uncontrolledMonth = ref(
      clampMonth(
        toMonth(props.defaultMonth) ??
          monthOf(single() ?? start() ?? end() ?? today()),
      ),
    );
    const first = () => toMonth(props.month) ?? uncontrolledMonth.value;
    const firstShown = () => firstOfMonth(first());
    const lastShown = () => firstOfMonth(first() + props.months) - 1;
    const setFirstMonth = (month: number) => {
      const next = clampMonth(month);
      if (next === first()) return;
      uncontrolledMonth.value = next;
      emit("update:month", toMonthIso(next));
    };

    // The day that takes focus: the one the keyboard last reached, while it
    // is shown; else the chosen day, today, or the first month's first day.
    const focusedDay = ref<number | null>(null);
    const shown = (day: number | null): day is number =>
      day !== null && day >= firstShown() && day <= lastShown();
    const activeDay = () => {
      const preferred = [focusedDay.value, single(), start(), today()].find(
        shown,
      );
      return Math.max(
        lowest() ?? -Infinity,
        Math.min(highest() ?? Infinity, preferred ?? firstShown()),
      );
    };

    // While a range has a start and no end, the day under the pointer or
    // the focus shows where it would end.
    const pointerDay = ref<number | null>(null);
    const gridFocused = ref(false);

    onMounted(() => {
      // Only on mounting, as an input's autoFocus.
      if (props.autoFocus)
        root.value
          ?.querySelector<HTMLElement>('[data-day][tabindex="0"]')
          ?.focus();
    });

    onUpdated(() => {
      // The button that reached the last month is disabled under the focus it
      // holds, and a disabled button drops it: the day takes it, as React's
      // does (GAP-332).
      const held = root.value?.ownerDocument.activeElement;
      if (
        !props.disabled &&
        held instanceof HTMLButtonElement &&
        held.disabled &&
        root.value?.contains(held)
      )
        root.value
          .querySelector<HTMLElement>(`[data-day="${toIso(activeDay())}"]`)
          ?.focus();
    });

    const choose = (day: number) => {
      if (props.disabled || props.readOnly || unavailable(day)) return;
      const controlled = props.modelValue !== undefined;
      if (range()) {
        const from = start();
        const to = end();
        const next: KozmosDateRangeValue =
          from === null || to !== null
            ? { start: toIso(day) }
            : {
                start: toIso(Math.min(from, day)),
                end: toIso(Math.max(from, day)),
              };
        if (!controlled) uncontrolledValue.value = next;
        trackEvent("Calendar", "date_range_changed", { ...next });
        emit("update:modelValue", next);
      } else {
        const next = toIso(day);
        if (!controlled) uncontrolledValue.value = next;
        trackEvent("Calendar", "date_selected", { value: next });
        emit("update:modelValue", next);
      }
    };

    const focusDay = (day: number) => {
      const target = Math.max(
        lowest() ?? -Infinity,
        Math.min(highest() ?? Infinity, day),
      );
      if (target < firstShown()) setFirstMonth(monthOf(target));
      else if (target > lastShown())
        setFirstMonth(monthOf(target) - props.months + 1);
      focusedDay.value = target;
      // The keyboard moved last, so its day shows where a range would end.
      pointerDay.value = null;
      // Once drawn, as React's layout effect moves it.
      void nextTick(() =>
        root.value
          ?.querySelector<HTMLElement>(`[data-day="${toIso(activeDay())}"]`)
          ?.focus(),
      );
    };

    const onGridKeyDown = (event: KeyboardEvent) => {
      const { key, shiftKey } = event;
      // From the day that has focus: a reader's cursor can put it on any.
      const from = calendarDayOf(event.target) ?? activeDay();
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        choose(from);
        return;
      }
      if (!CALENDAR_NAVIGATION_KEYS.has(key)) return;
      event.preventDefault();
      focusDay(
        calendarKeyTarget(
          key,
          shiftKey,
          from,
          names.value.firstDay,
          getComputedStyle(event.currentTarget as Element).direction === "rtl",
        ),
      );
    };

    const step = (by: number) => {
      const day = activeDay();
      setFirstMonth(first() + by);
      // Focus stays on the button; the day that takes focus moves with it.
      focusedDay.value = addMonths(day, by);
    };

    return () => {
      const { class: className, ...rest } = attrs;
      const isRange = range();
      const disabled = props.disabled;
      const chosenDay = single();
      const from = start();
      const to = end();
      const todayDay = today();
      const active = activeDay();
      const previewEnd =
        isRange && from !== null && to === null
          ? (pointerDay.value ?? (gridFocused.value ? active : null))
          : null;
      const rangeLow =
        from === null ? null : Math.min(from, to ?? previewEnd ?? from);
      const rangeHigh =
        from === null ? null : Math.max(from, to ?? previewEnd ?? from);
      const low = lowMonth();
      const high = highMonth();
      const firstMonth = first();
      const canGoBack = low === null || firstMonth > low;
      const canGoForward = high === null || firstMonth < high;
      const { firstDay, title, full, number, weekdays } = names.value;

      return h(
        "div",
        {
          ref: root,
          class: cn(CALENDAR_CLASS, normalizeClass(className)),
          "data-mode": props.mode,
          "data-disabled": disabled ? "true" : undefined,
          ...rest,
        },
        Array.from({ length: props.months }, (_, offset) => {
          const month = firstMonth + offset;
          const grid = monthGrid(month, firstDay);
          const titleId = `${id}-${offset}`;
          // By its place, not its month, as React's: the pressed button, the
          // focus on it and the title's live region stay (GAP-332).
          return h("div", { key: offset, class: CALENDAR_MONTH_CLASS }, [
            h("div", { class: CALENDAR_HEADER_CLASS }, [
              h(
                "div",
                {
                  id: titleId,
                  class: CALENDAR_TITLE_CLASS,
                  "aria-live": "polite",
                },
                title.format(firstOfMonth(month) * DAY_MS),
              ),
              offset === props.months - 1
                ? h(
                    "div",
                    { class: CALENDAR_NAV_CLASS },
                    (
                      [
                        [-1, props.previousMonthLabel, ChevronLeft, canGoBack],
                        [1, props.nextMonthLabel, ChevronRight, canGoForward],
                      ] as const
                    ).map(([by, label, Chevron, can]) =>
                      h(
                        "button",
                        {
                          key: by,
                          type: "button",
                          class: CALENDAR_NAV_BUTTON_CLASS,
                          "aria-label": label,
                          disabled: disabled || !can,
                          onClick: () => step(by),
                        },
                        [
                          h(Chevron, {
                            "aria-hidden": "true",
                            class: CALENDAR_NAV_ICON_CLASS,
                          }),
                        ],
                      ),
                    ),
                  )
                : null,
            ]),
            h(
              "table",
              {
                role: "grid",
                "aria-labelledby": titleId,
                "aria-multiselectable": isRange ? "true" : undefined,
                "aria-readonly": props.readOnly ? "true" : undefined,
                "aria-disabled": disabled ? "true" : undefined,
                class: CALENDAR_GRID_CLASS,
                onKeydown: onGridKeyDown,
                onClick: (event: MouseEvent) => {
                  const day = calendarDayOf(event.target);
                  if (day === null || props.disabled) return;
                  focusedDay.value = day;
                  choose(day);
                },
                onMouseover: isRange
                  ? (event: MouseEvent) =>
                      (pointerDay.value = calendarDayOf(event.target))
                  : undefined,
                onMouseleave: isRange
                  ? () => (pointerDay.value = null)
                  : undefined,
                onFocusin: (event: FocusEvent) => {
                  // The tab stop follows focus, wherever it was put.
                  const day = calendarDayOf(event.target);
                  if (day !== null) focusedDay.value = day;
                  if (range()) gridFocused.value = true;
                },
                onFocusout: isRange
                  ? () => (gridFocused.value = false)
                  : undefined,
              },
              [
                // Every day's name says its weekday, so a reader hears the
                // columns' names once, there.
                h("thead", { "aria-hidden": "true" }, [
                  h(
                    "tr",
                    weekdays.map((weekday, index) =>
                      h(
                        "th",
                        {
                          key: index,
                          scope: "col",
                          class: CALENDAR_WEEKDAY_CLASS,
                        },
                        weekday,
                      ),
                    ),
                  ),
                ]),
                h(
                  "tbody",
                  Array.from({ length: 6 }, (_, week) =>
                    h(
                      "tr",
                      { key: week },
                      grid.slice(week * 7, week * 7 + 7).map((day) => {
                        const digits = number.format(
                          new Date(day * DAY_MS).getUTCDate(),
                        );
                        if (monthOf(day) !== month)
                          return h(
                            "td",
                            {
                              key: day,
                              role: "gridcell",
                              class: CALENDAR_DAY_CLASS,
                              "data-outside": "",
                            },
                            [h("span", { "aria-hidden": "true" }, digits)],
                          );
                        const ends = isRange
                          ? day === from || day === to
                          : day === chosenDay;
                        const inRange =
                          isRange &&
                          rangeLow !== null &&
                          rangeHigh !== null &&
                          day >= rangeLow &&
                          day <= rangeHigh;
                        const chosen = isRange
                          ? from !== null &&
                            to !== null &&
                            day >= from &&
                            day <= to
                          : ends;
                        const closed = !disabled && unavailable(day);
                        return h(
                          "td",
                          {
                            key: day,
                            role: "gridcell",
                            class: CALENDAR_DAY_CLASS,
                            "data-day": toIso(day),
                            // Disabled, no day takes focus, by key or pointer.
                            tabindex: disabled
                              ? undefined
                              : day === active
                                ? 0
                                : -1,
                            "aria-label": full.format(day * DAY_MS),
                            "aria-selected": String(chosen || ends),
                            "aria-current":
                              day === todayDay ? "date" : undefined,
                            "aria-disabled": closed ? "true" : undefined,
                            "data-selected": ends ? "true" : undefined,
                            "data-in-range":
                              inRange && !ends ? "true" : undefined,
                            "data-today": day === todayDay ? "true" : undefined,
                          },
                          digits,
                        );
                      }),
                    ),
                  ),
                ),
              ],
            ),
          ]);
        }),
      );
    };
  },
});
