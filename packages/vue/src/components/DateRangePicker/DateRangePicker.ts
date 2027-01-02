import {
  defineComponent,
  h,
  nextTick,
  normalizeClass,
  ref,
  shallowRef,
  useId,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronUp,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  DATE_INPUT_CLASS,
  DATE_PICKER_COLLISION_PADDING,
  DATE_PICKER_PANEL_CLASS,
  DATE_PICKER_TRIGGER_CLASS,
  DATE_RANGE_CLASS,
  DATE_RANGE_LABEL_CLASS,
  dateRangeEndLabelClass,
  dateRangeFieldBounds,
  FIELD_ACTION_ICON_CLASS,
  inputVariants,
  mergeAriaIds,
  opensTemporalPicker,
  TEMPORAL_FIELD_CLASS,
  TEMPORAL_ICON_CLASS,
  TEMPORAL_INPUT_CLASS,
  TEMPORAL_MIXED_CLASS,
  temporalDescribedBy,
  TWO_MONTHS_WIDTH,
  densityDistance,
} from "#kozmos-recipes";
import { useKozmosDensity } from "../../theme/injection";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosCalendar } from "../Calendar/Calendar";
import type { KozmosDateRangeValue } from "../Calendar/types";
import {
  useCanReplaceDatePicker,
  useEmptyMark,
} from "../DatePicker/DatePicker";
import { KozmosFieldWrapper } from "../FieldWrapper/FieldWrapper";
import { useListens } from "../FieldWrapper/fieldModel";
import type { KozmosInputStatus } from "../Input/types";
import {
  KozmosPopover,
  KozmosPopoverAnchor,
  KozmosPopoverContent,
  KozmosPopoverTrigger,
} from "../Popover/Popover";
import { afterScopeUnmount } from "../shared/layers";

type End = "start" | "end";

/**
 * Vue's counterpart of React's DateRangePicker: two date fields, a start
 * and an end, the `<div>` React's draws inside a KozmosFieldWrapper named
 * as a group, on Input's recipe and the temporal field's
 * (`recipes/date-picker.ts`). Each field keeps to the other: the start no
 * later than the end, the end no earlier than the start. Where the browser's
 * own picker button can give way (Chromium, Edge, Safari), each field's
 * button opens one modal KozmosPopover for the range, two months where the
 * window has room, on that field's day, as Alt+Down Arrow or F4 in a field
 * do: the first day chosen starts the range, the second ends it and closes
 * it, and focus returns to the button of the field it opened from. Where it
 * cannot (Firefox 146), the fields are the browser's.
 *
 * `v-model` is React's `value` and `onValueChange`, the range
 * `{ start, end }`; `start-value` and `end-value` control one end each, and
 * `@range-change` hears each change as React's `onRangeChange`.
 * `v-model:open` is React's `open` and `onOpenChange`. `hide-field-labels`
 * reads the fields' labels without showing them, for a one-line filter bar
 * (GAP-051). Every other attribute and listener reaches the fields' box;
 * `wrapper-class-name` reaches the field around it.
 */
export const KozmosDateRangePicker = defineComponent({
  name: "KozmosDateRangePicker",
  inheritAttrs: false,
  props: {
    defaultValue: {
      type: Object as PropType<KozmosDateRangeValue>,
      default: undefined,
    },
    disabled: { type: Boolean, default: undefined },
    endLabel: { type: String, default: "End date" },
    endName: { type: String, default: undefined },
    endPlaceholder: { type: String, default: undefined },
    endValue: { type: String, default: undefined },
    error: {
      type: [String, Boolean] as PropType<boolean | string>,
      default: undefined,
    },
    helperText: { type: String, default: undefined },
    label: { type: String, default: undefined },
    max: { type: String, default: undefined },
    min: { type: String, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    startLabel: { type: String, default: "Start date" },
    startName: { type: String, default: undefined },
    startPlaceholder: { type: String, default: undefined },
    startValue: { type: String, default: undefined },
    status: {
      type: String as PropType<KozmosInputStatus>,
      default: "default",
    },
    /** The range, `v-model`: React's `value`. */
    modelValue: {
      type: Object as PropType<KozmosDateRangeValue>,
      default: undefined,
    },
    wrapperClassName: { type: String, default: undefined },
    /** The fields' labels are read, not shown: the range's `label` names it (GAP-051). */
    hideFieldLabels: { type: Boolean, default: undefined },
    /** Whether Kozmos's range calendar is open, `v-model:open`. */
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: undefined },
    /** Names each field's button, which the field's label describes. */
    chooseDatesLabel: { type: String, default: "Choose dates" },
    /** Two months side by side, or one; by default two where the window has room. */
    months: { type: Number as PropType<1 | 2>, default: undefined },
    /** The calendar's locale; the browser's still formats the typed dates. */
    locale: { type: String, default: undefined },
    /** Days the calendar shows but cannot start or end the range on. */
    isDateUnavailable: {
      type: Function as PropType<(date: string) => boolean>,
      default: undefined,
    },
    today: { type: String, default: undefined },
    previousMonthLabel: { type: String, default: undefined },
    nextMonthLabel: { type: String, default: undefined },
    mixed: { type: Boolean, default: false },
    mixedLabel: { type: String, default: "Multiple values" },
    resetMixedLabel: { type: String, default: undefined },
  },
  emits: {
    /** React's onValueChange: the range, as either end changes. */
    "update:modelValue": (_value: KozmosDateRangeValue) => true,
    /** React's onOpenChange: the calendar asks to open or to close. */
    "update:open": (_open: boolean) => true,
    /** React's onRangeChange: the range, as either end changes, after `update:modelValue`. */
    rangeChange: (_value: KozmosDateRangeValue) => true,
    /** The reset was pressed: set `mixed` again (React's `onResetMixed`). */
    resetMixed: () => true,
  },
  slots: Object as SlotsType<{
    /** Supporting guidance under the label, as React's `description`. */
    description?: () => VNode[];
    /** Taken and not drawn: React's DateRangePicker draws its two fields over its children. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const listensForReset = useListens("onResetMixed");
    const defaultFieldId = useId();
    const descriptionId = useId();
    const errorId = useId();
    const helperId = useId();
    const startId = useId();
    const endId = useId();
    const mixedId = useId();
    const labelIds = { start: useId(), end: useId() };
    const kozmos = useCanReplaceDatePicker();
    const group = shallowRef<HTMLElement | null>(null);
    const calendar = shallowRef<{ $el?: Element } | null>(null);
    const inputs: Record<End, HTMLInputElement | null> = {
      start: null,
      end: null,
    };
    useEmptyMark(
      () => inputs.start,
      () => inputs.end,
    );

    const startControlled = () =>
      props.modelValue?.start !== undefined || props.startValue !== undefined;
    const endControlled = () =>
      props.modelValue?.end !== undefined || props.endValue !== undefined;
    const uncontrolledRange = ref<KozmosDateRangeValue>(
      props.mixed
        ? {}
        : props.defaultValue || {
            end: props.endValue,
            start: props.startValue,
          },
    );
    // Mixed (GAP-255), the range is the several features' own and shows
    // neither end: a range it held is dropped as it turns mixed, never
    // shown again when it stops being mixed.
    watch(
      () => props.mixed,
      (mixed) => {
        if (mixed) uncontrolledRange.value = {};
      },
    );
    const range = () =>
      props.mixed
        ? { end: "", start: "" }
        : {
            end:
              props.modelValue?.end ??
              props.endValue ??
              uncontrolledRange.value.end ??
              "",
            start:
              props.modelValue?.start ??
              props.startValue ??
              uncontrolledRange.value.start ??
              "",
          };

    const setRange = (next: KozmosDateRangeValue) => {
      const current = uncontrolledRange.value;
      uncontrolledRange.value = {
        end: endControlled() ? current.end : next.end,
        start: startControlled() ? current.start : next.start,
      };
      trackEvent("DateRangePicker", "date_range_changed", { ...next });
      emit("update:modelValue", next);
      emit("rangeChange", next);
      // A controlled end the parent kept shows what it was given, as
      // React's controlled input takes a refused change back.
      void nextTick(() => {
        const shown = range();
        for (const end of ["start", "end"] as const) {
          const input = inputs[end];
          if (input && input.value !== shown[end]) input.value = shown[end];
        }
      });
    };

    const uncontrolledOpen = ref(!!props.defaultOpen);
    // The field whose button or keys opened it, which focus returns to.
    const from = ref<End>("start");
    const roomy = ref(true);
    const locked = () => !!props.disabled || !!props.readOnly;
    const isOpen = () =>
      kozmos.value && !locked() && (props.open ?? uncontrolledOpen.value);
    // Whether the window has room for two months, read each time the
    // calendar opens, whoever opens it: its own button, `open`, or
    // `defaultOpen`, before the fields are drawn. It is never open on a
    // server, so there is a window to read.
    const density = useKozmosDensity();
    watch(
      isOpen,
      (open) => {
        if (open)
          roomy.value =
            (group.value?.ownerDocument.defaultView ?? window).innerWidth >=
            densityDistance(TWO_MONTHS_WIDTH + 16, density?.value);
      },
      { immediate: true },
    );
    const setOpen = (next: boolean) => {
      if (props.open === undefined) uncontrolledOpen.value = next;
      emit("update:open", next);
    };

    return () => {
      const { class: className, autofocus, autoFocus, ...rest } = attrs;
      const fieldId = (attrs.id as string | undefined) || defaultFieldId;
      const canReplace = kozmos.value;
      const open = isOpen();
      const mixed = props.mixed;
      const isLocked = locked();
      const shown = range();
      const resolvedStatus: KozmosInputStatus = props.error
        ? "error"
        : props.status;
      const describedBy = temporalDescribedBy({
        description: slots.description,
        descriptionId,
        error: props.error,
        errorId,
        helperId,
        helperText: props.helperText,
      });
      const focusFirst = autofocus ?? autoFocus;

      const field = (end: boolean) => {
        const which: End = end ? "end" : "start";
        const fieldLabel = end ? props.endLabel : props.startLabel;
        const inputId = end ? endId : startId;
        const input = h("input", {
          ref: (element: unknown) => {
            inputs[which] = element as HTMLInputElement | null;
          },
          id: inputId,
          type: "date",
          "aria-describedby": mergeAriaIds(
            describedBy,
            mixed ? mixedId : undefined,
          ),
          "aria-invalid": resolvedStatus === "error" ? "true" : undefined,
          class: cn(
            inputVariants({ status: resolvedStatus }),
            TEMPORAL_INPUT_CLASS,
            canReplace && DATE_INPUT_CLASS,
          ),
          "data-picker": canReplace ? "kozmos" : undefined,
          "data-mixed": mixed ? "" : undefined,
          disabled: props.disabled,
          ...dateRangeFieldBounds(end, shown, props.min, props.max),
          name: end ? props.endName : props.startName,
          placeholder: end ? props.endPlaceholder : props.startPlaceholder,
          readonly: props.readOnly,
          required: props.required,
          autofocus:
            !end && focusFirst !== undefined && focusFirst !== false
              ? true
              : undefined,
          value: end ? shown.end : shown.start,
          onInput: (event: Event) =>
            setRange({
              ...range(),
              [which]: (event.target as HTMLInputElement).value,
            }),
          onKeydown: (event: KeyboardEvent) => {
            // Chromium opens its own picker on these, button hidden or not.
            if (kozmos.value && !locked() && opensTemporalPicker(event)) {
              event.preventDefault();
              from.value = which;
              setOpen(true);
            }
          },
        });
        const box = h(
          "div",
          {
            class: TEMPORAL_FIELD_CLASS,
            "data-mixed": mixed ? "" : undefined,
          },
          [
            h(CalendarIcon, {
              "aria-hidden": "true",
              class: TEMPORAL_ICON_CLASS,
            }),
            input,
            mixed
              ? h(
                  "span",
                  { "aria-hidden": "true", class: TEMPORAL_MIXED_CLASS },
                  props.mixedLabel,
                )
              : null,
            canReplace
              ? h(KozmosPopoverTrigger, { asChild: true }, () =>
                  h(
                    "button",
                    {
                      type: "button",
                      "aria-label": props.chooseDatesLabel,
                      "aria-describedby": labelIds[which],
                      class: DATE_PICKER_TRIGGER_CLASS,
                      disabled: isLocked,
                      // The popover toggles on click; the field it opened
                      // from is the one focus returns to.
                      onPointerdown: () => (from.value = which),
                      onKeydown: () => (from.value = which),
                    },
                    [
                      h(
                        open && from.value === which ? ChevronUp : ChevronDown,
                        {
                          "aria-hidden": "true",
                          class: FIELD_ACTION_ICON_CLASS,
                        },
                      ),
                    ],
                  ),
                )
              : null,
          ],
        );
        // Hidden, the label is out of the grid's rows, so no gap stays
        // above the field; in a status it is the status's text role
        // (decision 255). The browser's fields (Firefox) keep the markup
        // they always had; a button cannot sit inside a <label>, so
        // Kozmos's fields label their input beside it.
        const hidden = dateRangeEndLabelClass(
          props.hideFieldLabels,
          resolvedStatus,
        );
        return canReplace
          ? h("div", { class: DATE_RANGE_LABEL_CLASS }, [
              h(
                "label",
                { id: labelIds[which], class: hidden, for: inputId },
                fieldLabel,
              ),
              box,
            ])
          : h("label", { class: DATE_RANGE_LABEL_CLASS, for: inputId }, [
              h("span", { id: labelIds[which], class: hidden }, fieldLabel),
              box,
            ]);
      };

      const fields = h(
        "div",
        {
          ref: group,
          id: fieldId,
          class: cn(DATE_RANGE_CLASS, normalizeClass(className)),
          ...rest,
        },
        [field(false), field(true)],
      );
      const opened = from.value === "end" ? shown.end : shown.start;
      const months = props.months ?? (roomy.value ? 2 : 1);

      return h(
        KozmosFieldWrapper,
        {
          class: props.wrapperClassName,
          descriptionId,
          error: props.error,
          errorId,
          helperId,
          helperText: props.helperText,
          group: true,
          label: props.label,
          required: props.required,
          status: resolvedStatus,
          // One mixed state for the range: both ends are said with it, and
          // the reset hands focus to the start.
          inputId: startId,
          mixed,
          mixedLabel: props.mixedLabel,
          mixedId,
          onResetMixed:
            listensForReset() && !isLocked
              ? () => {
                  uncontrolledRange.value = {};
                  emit("resetMixed");
                }
              : undefined,
          resetMixedLabel: props.resetMixedLabel,
        },
        {
          ...(slots.description ? { description: slots.description } : {}),
          default: () =>
            canReplace
              ? h(
                  KozmosPopover,
                  {
                    open,
                    modal: true, // A locked field's button is disabled, which React's
                    // pointer events never reach: nothing asks it to open.
                    "onUpdate:open": (next: boolean) => {
                      if (!next || !locked()) setOpen(next);
                    },
                  },
                  () => [
                    h(KozmosPopoverAnchor, { asChild: true }, () => fields),
                    h(
                      KozmosPopoverContent,
                      {
                        align: "start",
                        sideOffset: 6,
                        collisionPadding: DATE_PICKER_COLLISION_PADDING,
                        "aria-label": props.label || props.chooseDatesLabel,
                        "aria-modal": "true",
                        class: DATE_PICKER_PANEL_CLASS,
                        onOpenAutoFocus: (event: Event) => {
                          // The day of the field it opened from, else the
                          // range's tab stop.
                          const panel = calendar.value?.$el;
                          const day = (panel?.querySelector?.(
                            `[data-day="${opened}"]`,
                          ) ??
                            panel?.querySelector?.(
                              '[data-day][tabindex="0"]',
                            )) as HTMLElement | null | undefined;
                          if (!day) return;
                          event.preventDefault();
                          day.focus();
                        },
                        onCloseAutoFocus: (event: Event) => {
                          // Back to the button of the field it opened from.
                          const button =
                            group.value?.querySelectorAll<HTMLElement>(
                              ".kozmos-date-picker-trigger",
                            )[from.value === "end" ? 1 : 0];
                          if (!button) return;
                          event.preventDefault();
                          // Reka's modal panel gives its last trigger focus
                          // as it closes, prevented or not, where Radix's
                          // gives none once a handler prevents it: this
                          // comes after, as Radix tells it, a task later.
                          afterScopeUnmount(() => button.focus());
                        },
                      },
                      () =>
                        h(KozmosCalendar, {
                          ref: calendar,
                          mode: "range",
                          months,
                          modelValue: {
                            start: shown.start || undefined,
                            end: shown.end || undefined,
                          },
                          defaultMonth:
                            months === 1 && opened
                              ? opened.slice(0, 7)
                              : undefined,
                          min: props.min,
                          max: props.max,
                          isDateUnavailable: props.isDateUnavailable,
                          locale: props.locale,
                          today: props.today,
                          previousMonthLabel: props.previousMonthLabel,
                          nextMonthLabel: props.nextMonthLabel,
                          "onUpdate:modelValue": (chosen: unknown) => {
                            const next = chosen as KozmosDateRangeValue;
                            setRange({
                              start: next.start ?? "",
                              end: next.end ?? "",
                            });
                            if (next.end) setOpen(false);
                          },
                        }),
                    ),
                  ],
                )
              : fields,
        },
      );
    };
  },
});
