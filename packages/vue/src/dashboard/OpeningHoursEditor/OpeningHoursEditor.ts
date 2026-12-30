import {
  computed,
  defineComponent,
  h,
  shallowRef,
  useId,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import * as recipe from "#kozmos-dashboard-recipes";
import { KozmosButton } from "../../components/Button/Button";
import { KozmosSegmentedControl } from "../../components/SegmentedControl/SegmentedControl";
import { KozmosText } from "../../components/Text/Text";
import { KozmosTimePicker } from "../../components/TimePicker/TimePicker";
import type {
  KozmosOpeningHours,
  KozmosOpeningHoursDay,
  KozmosWeekday,
} from "./types";

/** The days of the week, Monday first, as the value names them. */
export const WEEKDAYS: readonly [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] = recipe.WEEKDAYS;

/**
 * A new Opening Hours property's week, Pointr Cloud's: Monday to Friday
 * 08:00 to 22:00, Saturday and Sunday closed.
 */
export const DEFAULT_OPENING_HOURS: KozmosOpeningHours =
  recipe.DEFAULT_OPENING_HOURS;

/**
 * Vue's counterpart of React's OpeningHoursEditor, the Opening Hours
 * property's editor (CLOUD-UI-004): the seven days, each Hours, Closed or
 * Always open (a KozmosSegmentedControl named by the day), and for Hours its
 * opening and closing time (KozmosTimePicker, typed or chosen from its
 * list). A closing time before the opening time is the next day's (decision
 * 179), and "+1 day" says so beside it, and to a screen reader with the
 * field. Up and Down Arrow step a time by `step-minutes`, carrying into the
 * hour and round midnight.
 *
 * `v-model` is the whole week, as React's `value` and `onValueChange`,
 * whose second argument, the day edited, `update:modelValue` gives too;
 * without one the editor holds its own, from `default-value`. `mixed-days`
 * are the days whose hours differ across a multi-selection (GAP-153), and
 * `on-reset-mixed`, as React's `onResetMixed`, gives each day that was its
 * way back: a function per day, not an event.
 *
 * A Dashboard module (decision 183): import it from
 * `@kozmos-ds/vue/dashboard`, with `@kozmos-ds/styles/dashboard.css` after
 * the package's style.css.
 */
export const KozmosOpeningHoursEditor = defineComponent({
  name: "KozmosOpeningHoursEditor",
  inheritAttrs: false,
  props: {
    /** The week, `v-model`: React's `value`. */
    modelValue: {
      type: Object as PropType<KozmosOpeningHours>,
      default: undefined,
    },
    /** The week an editor that holds its own starts with. Cloud's default. */
    defaultValue: {
      type: Object as PropType<KozmosOpeningHours>,
      default: () => DEFAULT_OPENING_HOURS,
    },
    /** Names the days, through Intl; by default the browser's language. */
    locale: { type: String, default: undefined },
    /** The day listed first. Default Monday, the value's own order. */
    weekStart: { type: String as PropType<KozmosWeekday>, default: "monday" },
    /**
     * The minutes between the times the list of times offers, and the step
     * a time field's Up and Down Arrow keys take. Default 5, Cloud's.
     */
    stepMinutes: { type: Number, default: 5 },
    /** Days whose hours differ across a multi-selection (GAP-153). */
    mixedDays: {
      type: Array as unknown as PropType<readonly KozmosWeekday[]>,
      default: () => [],
    },
    mixedLabel: { type: String, default: "Multiple values" },
    /** Per day, going back to the several hours: give it for a day that was. */
    onResetMixed: {
      type: Object as PropType<Partial<Record<KozmosWeekday, () => void>>>,
      default: undefined,
    },
    resetMixedLabel: { type: String, default: "Reset to multiple values" },
    /** The choices' words. */
    hoursLabel: { type: String, default: "Hours" },
    closedLabel: { type: String, default: "Closed" },
    alwaysOpenLabel: { type: String, default: "Always open" },
    /** Drawn beside a close time before the open time. */
    nextDayLabel: { type: String, default: "+1 day" },
    /** Names a time field. Default `<day> opening time`, `<day> closing time`. */
    timeLabel: {
      type: Function as PropType<
        (day: string, edge: "open" | "close") => string
      >,
      default: (day: string, edge: "open" | "close") =>
        `${day} ${edge === "open" ? "opening" : "closing"} time`,
    },
    /** Names a time field's list button. Default `Choose <time field>`. */
    chooseTimeLabel: {
      type: Function as PropType<(field: string) => string>,
      default: (field: string) => `Choose ${field}`,
    },
    disabled: { type: Boolean, default: undefined },
  },
  emits: {
    /** The whole week after each edit, and the day edited: React's onValueChange. */
    "update:modelValue": (_value: KozmosOpeningHours, _day: KozmosWeekday) =>
      true,
  },
  slots: Object as SlotsType<{
    /** Taken and not drawn: React's editor draws its days there. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const held = shallowRef(props.defaultValue);
    const value = () => props.modelValue ?? held.value;
    // The hours a day had before it was closed, given back when it opens.
    const last: Partial<Record<KozmosWeekday, KozmosOpeningHoursDay>> = {};
    const id = useId();
    const names = computed(() => recipe.weekdayNames(props.locale));
    const set = (day: KozmosWeekday, next: KozmosOpeningHoursDay) => {
      const week = { ...value(), [day]: next };
      if (props.modelValue === undefined) held.value = week;
      emit("update:modelValue", week, day);
    };

    const row = (day: KozmosWeekday, name: string) => {
      const { disabled, stepMinutes } = props;
      const hours = value()[day];
      const mixed = props.mixedDays.includes(day);
      const { mode, open, close, overnight } = recipe.readOpeningHours(hours);
      const nameId = `${id}-${day}`;
      const nextDayId = `${id}-${day}-next`;
      const reset = props.onResetMixed?.[day];
      const time = (edge: "open" | "close") => {
        const label = props.timeLabel(name, edge);
        const move = (next: string) =>
          set(day, recipe.withTime({ open, close }, edge, next));
        return h(KozmosTimePicker, {
          "aria-label": label,
          chooseTimeLabel: props.chooseTimeLabel(label),
          "aria-describedby":
            edge === "close" && overnight ? nextDayId : undefined,
          locale: props.locale,
          step: stepMinutes * 60,
          modelValue: edge === "open" ? open : close,
          disabled,
          // Up and Down Arrow step the time by `step-minutes` (Alt+Down
          // Arrow still opens the list), before the field's own keys.
          onKeydown: (event: KeyboardEvent) => {
            const next = recipe.steppedTime(
              event,
              event.currentTarget as HTMLInputElement,
              edge === "open" ? open : close,
              stepMinutes,
            );
            if (next === undefined) return;
            event.preventDefault();
            move(next);
          },
          "onUpdate:modelValue": move,
        });
      };
      // The day's choice is named by the day, and its times carry the day in
      // theirs: a group round them would say the day twice. The name and the
      // choice share a line while both fit; in a narrow column the choice
      // goes under the name.
      return h("div", { key: day, class: "kozmos-opening-hours-day" }, [
        h("div", { class: "kozmos-opening-hours-head" }, [
          h(
            KozmosText,
            { id: nameId, as: "span", size: "sm", weight: "medium" },
            () => name,
          ),
          h(KozmosSegmentedControl, {
            size: "sm",
            "aria-labelledby": nameId,
            items: [
              { value: "hours", label: props.hoursLabel },
              { value: "closed", label: props.closedLabel },
              { value: "alwaysOpen", label: props.alwaysOpenLabel },
            ],
            modelValue: mixed ? null : mode,
            disabled,
            "onUpdate:modelValue": (next: string | undefined) => {
              if (!next || (next === mode && !mixed)) return;
              if (mode === "hours") last[day] = hours;
              set(day, recipe.dayOf(next, last[day]));
            },
          }),
        ]),
        mixed
          ? h(
              KozmosText,
              { size: "sm", color: "muted" },
              () => props.mixedLabel,
            )
          : mode === "hours"
            ? h("div", { class: "kozmos-opening-hours-times" }, [
                time("open"),
                time("close"),
                overnight
                  ? h(
                      KozmosText,
                      { id: nextDayId, as: "span", size: "xs", color: "muted" },
                      () => props.nextDayLabel,
                    )
                  : null,
              ])
            : null,
        reset && !mixed && !disabled
          ? h(
              KozmosButton,
              {
                type: "button",
                variant: "link",
                size: "sm",
                class: "kozmos-opening-hours-reset",
                onClick: () => reset(),
              },
              () => props.resetMixedLabel,
            )
          : null,
      ]);
    };

    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "div",
        { class: ["kozmos-opening-hours", className], ...rest },
        recipe
          .weekFrom(props.weekStart)
          .map(({ day, index }) => row(day, names.value[index])),
      );
    };
  },
});
