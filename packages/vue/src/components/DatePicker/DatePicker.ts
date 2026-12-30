import {
  defineComponent,
  getCurrentInstance,
  h,
  normalizeClass,
  onMounted,
  onUpdated,
  ref,
  shallowRef,
  useId,
  type PropType,
  type Ref,
  type SlotsType,
  type VNode,
} from "vue";
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronUp,
} from "@kozmos-ds/icons/vue";
import {
  canReplaceDatePicker,
  cn,
  DATE_INPUT_CLASS,
  DATE_PICKER_COLLISION_PADDING,
  DATE_PICKER_PANEL_CLASS,
  DATE_PICKER_TRIGGER_CLASS,
  FIELD_ACTION_ICON_CLASS,
  inputVariants,
  markWhileEmpty,
  mergeAriaIds,
  opensTemporalPicker,
  TEMPORAL_FIELD_CLASS,
  TEMPORAL_ICON_CLASS,
  TEMPORAL_INPUT_CLASS,
  TEMPORAL_MIXED_CLASS,
  temporalDescribedBy,
  typeInto,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosCalendar } from "../Calendar/Calendar";
import { KozmosFieldWrapper } from "../FieldWrapper/FieldWrapper";
import {
  attributeFlag,
  defaultValueOf,
  listeners,
  readOnlyOf,
  useListens,
  useTextModel,
  without,
  withoutModelAttributes,
} from "../FieldWrapper/fieldModel";
import type { KozmosInputStatus } from "../Input/types";
import {
  KozmosPopover,
  KozmosPopoverAnchor,
  KozmosPopoverContent,
  KozmosPopoverTrigger,
} from "../Popover/Popover";

/**
 * Whether the browser's own date picker button gives way to Kozmos's
 * (recipes/date-picker.ts), as React's useCanReplaceDatePicker: false on the
 * server and while hydrating, the engine's answer once mounted; drawn on
 * the client from the start, the engine's answer from the first drawing.
 * Internal: the package exports none of it.
 */
export function useCanReplaceDatePicker() {
  const hydrating = !!getCurrentInstance()?.vnode.el;
  const can = ref(
    typeof window !== "undefined" && !hydrating && canReplaceDatePicker(),
  );
  onMounted(() => {
    can.value = canReplaceDatePicker();
  });
  return can;
}

/**
 * Whether an input event changed the field's value, as React's value
 * tracker decides before it calls onChange: an event that leaves the value
 * as it was (a day chosen that the field holds, a step held at its bound)
 * is no change, and the model and the analytics hear nothing. The value is
 * read again after each drawing, as React's tracker follows the value it
 * sets. Internal.
 */
export function useChangeTracker(
  field: Ref<HTMLInputElement | HTMLTextAreaElement | null>,
) {
  let last: string | null = null;
  const sync = () => {
    if (field.value) last = field.value.value;
  };
  onMounted(sync);
  onUpdated(sync);
  return (event: Event) => {
    const value = (event.target as HTMLInputElement).value;
    if (value === last) return false;
    last = value;
    return true;
  };
}

/**
 * Marks the fields while they hold nothing (recipes/date-picker.ts), as
 * React's refs do: once mounted, in their page, and one drawn anew after
 * hydration too. Internal.
 */
export function useEmptyMark(
  ...fields: (() => HTMLInputElement | HTMLTextAreaElement | null)[]
) {
  const mark = () => {
    for (const field of fields)
      markWhileEmpty(field() as HTMLInputElement | null);
  };
  onMounted(mark);
  onUpdated(mark);
}

/** The listeners of one name an app gave, in order, without the part's own. */
export const callerListeners = (theirs: unknown) =>
  (theirs ? [theirs].flat() : []) as ((event: Event) => void)[];

/**
 * Vue's counterpart of React's DatePicker: a date field, the
 * `<input type="date">` React's draws inside a KozmosFieldWrapper, on
 * Input's recipe and the temporal field's (`recipes/date-picker.ts`). Where
 * the browser's own picker button can give way (Chromium, Edge, Safari), a
 * button inside the field's end opens Kozmos's calendar, a KozmosCalendar in
 * a modal KozmosPopover, as do Alt+Down Arrow and F4 in the field: focus
 * goes to the field's day, or today, stays in the calendar, and returns to
 * the button on Escape or a choice, which is typed into the field. Where it
 * cannot (Firefox 146), the field is the browser's, its picker with it.
 *
 * `v-model` is the field's value, as React's `value` and `onChange`;
 * `v-model:open` whether the calendar is open, as React's `open` and
 * `onOpenChange`. `mixed` (GAP-255) shows no date, the mixed label drawn
 * over the empty field, and a `@reset-mixed` listener draws the reset.
 * Every other attribute and listener reaches the `<input>`;
 * `wrapper-class-name` reaches the field around it.
 */
export const KozmosDatePicker = defineComponent({
  name: "KozmosDatePicker",
  inheritAttrs: false,
  props: {
    /** The field's value, `YYYY-MM-DD`, `v-model`: React's `value`. */
    modelValue: {
      type: [String, Number] as PropType<string | number>,
      default: undefined,
    },
    error: {
      type: [String, Boolean] as PropType<boolean | string>,
      default: undefined,
    },
    helperText: { type: String, default: undefined },
    label: { type: String, default: undefined },
    status: {
      type: String as PropType<KozmosInputStatus>,
      default: "default",
    },
    wrapperClassName: { type: String, default: undefined },
    /** Whether Kozmos's calendar is open, `v-model:open`. */
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: undefined },
    /** Names the button that opens the calendar, and the calendar. */
    chooseDateLabel: { type: String, default: "Choose date" },
    /** The calendar's locale; the browser's still formats the typed date. */
    locale: { type: String, default: undefined },
    /** Days the calendar shows but cannot choose. Typing is the caller's to check. */
    isDateUnavailable: {
      type: Function as PropType<(date: string) => boolean>,
      default: undefined,
    },
    /** The day the calendar draws as today, `YYYY-MM-DD`. */
    today: { type: String, default: undefined },
    previousMonthLabel: { type: String, default: undefined },
    nextMonthLabel: { type: String, default: undefined },
    /** The field stands for several dates that differ, and shows none (GAP-255). */
    mixed: { type: Boolean, default: false },
    mixedLabel: { type: String, default: "Multiple values" },
    resetMixedLabel: { type: String, default: undefined },
  },
  emits: {
    /** React's onOpenChange: the calendar asks to open or to close. */
    "update:open": (_open: boolean) => true,
    /** The date typed or chosen, as React's `onChange` hears it in `event.target.value`. */
    "update:modelValue": (_value: string) => true,
    /** The reset was pressed: set `mixed` again (React's `onResetMixed`). */
    resetMixed: () => true,
  },
  slots: Object as SlotsType<{
    /** Supporting guidance under the label, as React's `description`. */
    description?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const listensForReset = useListens("onResetMixed");
    const defaultInputId = useId();
    const descriptionId = useId();
    const errorId = useId();
    const helperId = useId();
    const mixedId = useId();
    const kozmos = useCanReplaceDatePicker();
    const model = useTextModel({
      model: () => props.modelValue,
      attrs,
      mixed: () => props.mixed,
      emit: (text) => emit("update:modelValue", text),
    });
    const changed = useChangeTracker(model.field);
    useEmptyMark(() => model.field.value);
    const calendar = shallowRef<{ $el?: Element } | null>(null);
    const uncontrolledOpen = ref(!!props.defaultOpen);
    const locked = () => attributeFlag(attrs.disabled) || readOnlyOf(attrs);
    const isOpen = () =>
      kozmos.value && !locked() && (props.open ?? uncontrolledOpen.value);
    const setOpen = (next: boolean) => {
      if (props.open === undefined) uncontrolledOpen.value = next;
      emit("update:open", next);
    };

    return () => {
      const {
        class: className,
        "aria-describedby": callerDescribedBy,
        "aria-invalid": callerInvalid,
        onInput,
        onChange,
        onKeydown,
        ...rest
      } = without(
        withoutModelAttributes(attrs),
        "type",
        "disabled",
        "required",
      );
      const disabled = attributeFlag(attrs.disabled);
      const required = attributeFlag(attrs.required);
      const readOnly = readOnlyOf(attrs);
      const isLocked = disabled || readOnly;
      const canReplace = kozmos.value;
      const open = isOpen();
      const mixed = props.mixed;
      const inputId = (attrs.id as string | undefined) || defaultInputId;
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
      const value = model.value();
      const field = h(
        "div",
        { class: TEMPORAL_FIELD_CLASS, "data-mixed": mixed ? "" : undefined },
        [
          h(CalendarIcon, {
            "aria-hidden": "true",
            class: TEMPORAL_ICON_CLASS,
          }),
          h("input", {
            ref: model.field,
            id: inputId,
            type: "date",
            "aria-describedby": mergeAriaIds(
              callerDescribedBy as string | undefined,
              describedBy,
              mixed ? mixedId : undefined,
            ),
            "aria-invalid":
              resolvedStatus === "error" ? "true" : (callerInvalid as string),
            class: cn(
              inputVariants({ status: resolvedStatus }),
              TEMPORAL_INPUT_CLASS,
              // Room for the button, as PasswordInput keeps for its toggle.
              canReplace && DATE_INPUT_CLASS,
              normalizeClass(className),
            ),
            "data-picker": canReplace ? "kozmos" : undefined,
            disabled,
            required,
            ...rest,
            ...(value === undefined ? {} : { value }),
            ...(mixed ? { "data-mixed": "" } : {}),
            onInput: listeners((event: Event) => {
              if (!changed(event)) return;
              trackEvent("DatePicker", "date_selected", {
                value: (event.target as HTMLInputElement).value,
              });
              model.onInput(event);
            }, onInput),
            onChange: listeners(model.onChange, onChange),
            onKeydown: (event: KeyboardEvent) => {
              for (const listener of callerListeners(onKeydown))
                listener(event);
              // Chromium opens its own picker on these, button hidden or not.
              if (
                kozmos.value &&
                !locked() &&
                !event.defaultPrevented &&
                opensTemporalPicker(event)
              ) {
                event.preventDefault();
                setOpen(true);
              }
            },
          }),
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
                    "aria-label": props.chooseDateLabel,
                    class: DATE_PICKER_TRIGGER_CLASS,
                    disabled: isLocked,
                  },
                  [
                    h(open ? ChevronUp : ChevronDown, {
                      "aria-hidden": "true",
                      class: FIELD_ACTION_ICON_CLASS,
                    }),
                  ],
                ),
              )
            : null,
        ],
      );
      // Mixed, the calendar opens on no day.
      const current = () =>
        mixed
          ? ""
          : ((model.field.value as HTMLInputElement | null)?.value ??
            String(props.modelValue ?? defaultValueOf(attrs) ?? ""));
      const min = typeof attrs.min === "string" ? attrs.min : undefined;
      const max = typeof attrs.max === "string" ? attrs.max : undefined;

      return h(
        KozmosFieldWrapper,
        {
          class: props.wrapperClassName,
          descriptionId,
          error: props.error,
          errorId,
          helperId,
          helperText: props.helperText,
          inputId,
          label: props.label,
          required,
          status: resolvedStatus,
          mixed,
          mixedLabel: props.mixedLabel,
          mixedId,
          onResetMixed:
            listensForReset() && !isLocked
              ? () => {
                  model.clear();
                  emit("resetMixed");
                }
              : undefined,
          resetMixedLabel: props.resetMixedLabel,
        },
        {
          ...(slots.description ? { description: slots.description } : {}),
          default: () =>
            canReplace
              ? // A modal dialog, as the WAI-ARIA date picker dialog is:
                // focus goes to the chosen day, or today, stays in the
                // calendar, and returns to the button on Escape or a choice.
                h(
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
                    h(KozmosPopoverAnchor, { asChild: true }, () => field),
                    h(
                      KozmosPopoverContent,
                      {
                        align: "start",
                        sideOffset: 6,
                        collisionPadding: DATE_PICKER_COLLISION_PADDING,
                        "aria-label": props.label || props.chooseDateLabel,
                        "aria-modal": "true",
                        class: DATE_PICKER_PANEL_CLASS,
                        onOpenAutoFocus: (event: Event) => {
                          const day = calendar.value?.$el?.querySelector?.(
                            '[data-day][tabindex="0"]',
                          ) as HTMLElement | null | undefined;
                          if (!day) return;
                          event.preventDefault();
                          day.focus();
                        },
                      },
                      () =>
                        h(KozmosCalendar, {
                          ref: calendar,
                          modelValue: current() || null,
                          min,
                          max,
                          isDateUnavailable: props.isDateUnavailable,
                          locale: props.locale,
                          today: props.today,
                          previousMonthLabel: props.previousMonthLabel,
                          nextMonthLabel: props.nextMonthLabel,
                          "onUpdate:modelValue": (chosen: unknown) => {
                            const input = model.field.value;
                            if (input instanceof HTMLInputElement)
                              typeInto(input, String(chosen));
                            setOpen(false);
                          },
                        }),
                    ),
                  ],
                )
              : field,
        },
      );
    };
  },
});
