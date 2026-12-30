import {
  computed,
  defineComponent,
  h,
  normalizeClass,
  ref,
  shallowRef,
  useId,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { ChevronDown, ChevronUp, Clock } from "@kozmos-ds/icons/vue";
import {
  cn,
  DATE_PICKER_TRIGGER_CLASS,
  FIELD_ACTION_ICON_CLASS,
  inputVariants,
  mergeAriaIds,
  opensTemporalPicker,
  resolveLocale,
  stepsTime,
  stepTime,
  TEMPORAL_FIELD_CLASS,
  TEMPORAL_ICON_CLASS,
  TEMPORAL_MIXED_CLASS,
  temporalDescribedBy,
  TIME_INPUT_CLASS,
  TIME_INPUT_ROOM_CLASS,
  TIME_PICKER_PANEL_CLASS,
  timeGrid,
  timeOptions,
  typeInto,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import {
  callerListeners,
  useChangeTracker,
  useEmptyMark,
} from "../DatePicker/DatePicker";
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
import { KozmosListbox } from "../Listbox/Listbox";
import {
  KozmosPopover,
  KozmosPopoverAnchor,
  KozmosPopoverContent,
  KozmosPopoverTrigger,
} from "../Popover/Popover";

/**
 * Vue's counterpart of React's TimePicker: a time field, the
 * `<input type="time">` React's draws inside a KozmosFieldWrapper, on
 * Input's recipe and the temporal field's (`recipes/time-picker.ts`), with a
 * button inside its end that opens a KozmosListbox of times in a
 * KozmosPopover, in every engine: every `step` seconds from `min` to `max`,
 * 30 minutes apart when it asks for none, in the locale's clock or
 * `hour-cycle`'s. Alt+Down Arrow and F4 open it too; a time chosen is typed
 * into the field, and focus returns to the button. Up and Down Arrow step
 * the time by a `step` of whole minutes, carrying into the hour (GAP-256).
 *
 * `v-model` is the field's value, as React's `value` and `onChange`;
 * `v-model:open` whether the list is open, as React's `open` and
 * `onOpenChange`. `mixed` (GAP-255) shows no time. Every other attribute and
 * listener reaches the `<input>`; `wrapper-class-name` reaches the field
 * around it.
 */
export const KozmosTimePicker = defineComponent({
  name: "KozmosTimePicker",
  inheritAttrs: false,
  props: {
    /** The field's value, `HH:MM`, `v-model`: React's `value`. */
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
    /** Whether Kozmos's list of times is open, `v-model:open`. */
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: undefined },
    /** Names the button that opens the list, and the list. */
    chooseTimeLabel: { type: String, default: "Choose time" },
    /** The list's clock, 12 or 24 hours; by default the locale's. */
    hourCycle: { type: String as PropType<"h12" | "h23">, default: undefined },
    /** The list's locale; the browser's still formats the typed time. */
    locale: { type: String, default: undefined },
    mixed: { type: Boolean, default: false },
    mixedLabel: { type: String, default: "Multiple values" },
    resetMixedLabel: { type: String, default: undefined },
  },
  emits: {
    /** React's onOpenChange: the list asks to open or to close. */
    "update:open": (_open: boolean) => true,
    /** The time typed or chosen, as React's `onChange` hears it in `event.target.value`. */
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
    const model = useTextModel({
      model: () => props.modelValue,
      attrs,
      mixed: () => props.mixed,
      emit: (text) => emit("update:modelValue", text),
    });
    const changed = useChangeTracker(model.field);
    useEmptyMark(() => model.field.value);
    const list = shallowRef<{ $el?: Element } | null>(null);
    const uncontrolledOpen = ref(!!props.defaultOpen);
    const locked = () => attributeFlag(attrs.disabled) || readOnlyOf(attrs);
    const isOpen = () => !locked() && (props.open ?? uncontrolledOpen.value);
    const setOpen = (next: boolean) => {
      if (props.open === undefined) uncontrolledOpen.value = next;
      emit("update:open", next);
    };
    // Every `step` seconds from `min` to `max` (the input's own), 30
    // minutes apart when it asks for none, in the locale's clock.
    const grid = computed(() => timeGrid(attrs.step, attrs.min, attrs.max));
    const options = computed(() => {
      const { first, last, every } = grid.value;
      return timeOptions(
        resolveLocale(props.locale),
        props.hourCycle,
        first,
        last,
        every,
      );
    });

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
      const isLocked = locked();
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
      // Mixed, the list opens on no time.
      const current = () =>
        mixed
          ? ""
          : String(
              (model.field.value as HTMLInputElement | null)?.value ??
                props.modelValue ??
                defaultValueOf(attrs) ??
                "",
            ).slice(0, 5);

      const field = h(
        "div",
        { class: TEMPORAL_FIELD_CLASS, "data-mixed": mixed ? "" : undefined },
        [
          h(Clock, { "aria-hidden": "true", class: TEMPORAL_ICON_CLASS }),
          h("input", {
            ref: model.field,
            id: inputId,
            type: "time",
            "aria-describedby": mergeAriaIds(
              callerDescribedBy as string | undefined,
              describedBy,
              mixed ? mixedId : undefined,
            ),
            "aria-invalid":
              resolvedStatus === "error" ? "true" : (callerInvalid as string),
            class: cn(
              inputVariants({ status: resolvedStatus }),
              TIME_INPUT_CLASS,
              // Room for the button, as PasswordInput keeps for its toggle.
              TIME_INPUT_ROOM_CLASS,
              normalizeClass(className),
            ),
            "data-picker": "kozmos",
            disabled,
            required,
            ...rest,
            ...(value === undefined ? {} : { value }),
            ...(mixed ? { "data-mixed": "" } : {}),
            onInput: listeners((event: Event) => {
              if (!changed(event)) return;
              trackEvent("TimePicker", "time_selected", {
                value: (event.target as HTMLInputElement).value,
              });
              model.onInput(event);
            }, onInput),
            onChange: listeners(model.onChange, onChange),
            onKeydown: (event: KeyboardEvent) => {
              for (const listener of callerListeners(onKeydown))
                listener(event);
              const { arrowStep, first, last } = grid.value;
              // Up and Down Arrow step the time by `step`, whichever part
              // is focused, carrying into the hour (GAP-256): the
              // browser's own step one segment by one. Only a step of
              // whole minutes is Kozmos's; a field with none, or one in
              // seconds, keeps the browser's arrows.
              if (
                !locked() &&
                !event.defaultPrevented &&
                stepsTime(event, arrowStep)
              ) {
                event.preventDefault();
                const input = event.currentTarget as HTMLInputElement;
                typeInto(
                  input,
                  stepTime(
                    input.value,
                    arrowStep!,
                    event.key === "ArrowUp" ? 1 : -1,
                    first,
                    last,
                    attrs.min != null || attrs.max != null,
                  ),
                );
                return;
              }
              // Chromium opens its own picker on these.
              if (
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
          h(KozmosPopoverTrigger, { asChild: true }, () =>
            h(
              "button",
              {
                type: "button",
                "aria-label": props.chooseTimeLabel,
                "aria-haspopup": "listbox",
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
          ),
        ],
      );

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
            h(
              KozmosPopover,
              {
                open, // A locked field's button is disabled, which React's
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
                    class: TIME_PICKER_PANEL_CLASS,
                    onOpenAutoFocus: (event: Event) => {
                      // Into the list, on the field's time, in view.
                      event.preventDefault();
                      const element = list.value?.$el as
                        | HTMLElement
                        | undefined;
                      element?.focus?.();
                      element
                        ?.querySelector?.('[data-active="true"]')
                        ?.scrollIntoView?.({ block: "nearest" });
                    },
                  },
                  () =>
                    h(KozmosListbox, {
                      ref: list,
                      "aria-label": props.label || props.chooseTimeLabel,
                      options: options.value,
                      modelValue: current(),
                      "onUpdate:modelValue": (chosen: unknown) => {
                        const input = model.field.value;
                        if (input instanceof HTMLInputElement)
                          typeInto(input, String(chosen));
                        setOpen(false);
                      },
                    }),
                ),
              ],
            ),
        },
      );
    };
  },
});
