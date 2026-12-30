import React from "react";
import { Anchor as PopoverAnchor } from "@radix-ui/react-popover";
import { ChevronDown, ChevronUp, Clock } from "@kozmos-ds/icons";
import { cn, mergeAriaIds } from "../../utils";
import { useKozmosAnalytics } from "../../utils/analytics";
import { resolveLocale } from "../../recipes/locale";
import { FieldWrapper, type MixedValueProps } from "../FieldWrapper";
import { useTemporalRef } from "../DatePicker/date-picker-engine";
import { useMixedField } from "../FieldWrapper/mixedValue";
import {
  DATE_PICKER_TRIGGER_CLASS,
  mixedTemporalValue,
  opensTemporalPicker,
  TEMPORAL_FIELD_CLASS,
  TEMPORAL_ICON_CLASS,
  TEMPORAL_MIXED_CLASS,
  temporalDescribedBy,
  typeInto,
} from "../../recipes/date-picker";
import {
  stepsTime,
  stepTime,
  TIME_INPUT_CLASS,
  TIME_INPUT_ROOM_CLASS,
  TIME_PICKER_PANEL_CLASS,
  timeGrid,
  timeOptions,
} from "../../recipes/time-picker";
import { inputVariants, type InputStatus } from "../Input/inputVariants";
import { Listbox } from "../Listbox/Listbox";
import { Popover, PopoverContent, PopoverTrigger } from "../Popover/Popover";

export interface TimePickerProps
  extends
    Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">,
    MixedValueProps {
  description?: React.ReactNode;
  error?: boolean | string;
  helperText?: string;
  label?: string;
  status?: InputStatus;
  wrapperClassName?: string;
  /**
   * Whether Kozmos's list of times is open, with `onOpenChange`. The field's
   * button opens it, as Alt+Down Arrow or F4 in the field do, in every
   * engine: none draws a time picker button a page cannot hide.
   */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Names the button that opens the list, and the list. */
  chooseTimeLabel?: string;
  /** The list's clock, 12 or 24 hours; by default the locale's. */
  hourCycle?: "h12" | "h23";
  /** The list's locale; the browser's still formats the typed time. */
  locale?: string;
}

const TimePicker = React.forwardRef<HTMLInputElement, TimePickerProps>(
  (
    {
      chooseTimeLabel = "Choose time",
      className,
      defaultOpen,
      description,
      disabled,
      error,
      helperText,
      hourCycle,
      id,
      label,
      locale,
      mixed = false,
      mixedLabel = "Multiple values",
      onChange,
      onKeyDown,
      onOpenChange,
      onResetMixed,
      open: openProp,
      readOnly,
      required,
      resetMixedLabel,
      status = "default",
      wrapperClassName,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    const defaultInputId = React.useId();
    const descriptionId = React.useId();
    const errorId = React.useId();
    const helperId = React.useId();
    const mixedId = React.useId();
    const inputId = id || defaultInputId;
    const resolvedStatus: InputStatus = error ? "error" : status;
    const describedBy = temporalDescribedBy({
      description,
      descriptionId,
      error,
      errorId,
      helperId,
      helperText,
    });
    // Mixed (GAP-255), the field holds no time: a controlled one is given
    // "", an uncontrolled one is emptied as it turns mixed, and on reset.
    const mixedField = useMixedField(mixed, props.value);
    const input = mixedField.field;
    const list = React.useRef<HTMLDivElement>(null);
    const [uncontrolledOpen, setUncontrolledOpen] =
      React.useState(!!defaultOpen);
    const locked = disabled || readOnly;
    const open = !locked && (openProp ?? uncontrolledOpen);
    const setOpen = (next: boolean) => {
      if (openProp === undefined) setUncontrolledOpen(next);
      onOpenChange?.(next);
    };
    const setRef = useTemporalRef(input, ref);

    // Every `step` seconds from `min` to `max` (the input's own), 30 minutes
    // apart when it asks for none, in the locale's clock.
    const resolvedLocale = resolveLocale(locale);
    // The arrows' step, in minutes: a `step` of whole minutes only.
    const { every, first, last, arrowStep } = timeGrid(
      props.step,
      props.min,
      props.max,
    );
    const options = React.useMemo(
      () => timeOptions(resolvedLocale, hourCycle, first, last, every),
      [resolvedLocale, hourCycle, first, last, every],
    );
    // Mixed, the list opens on no time.
    const current = mixed
      ? ""
      : String(
          input.current?.value ?? props.value ?? props.defaultValue ?? "",
        ).slice(0, 5);

    return (
      <FieldWrapper
        className={wrapperClassName}
        description={description}
        descriptionId={descriptionId}
        error={error}
        errorId={errorId}
        helperId={helperId}
        helperText={helperText}
        inputId={inputId}
        label={label}
        required={required}
        status={resolvedStatus}
        mixed={mixed}
        mixedLabel={mixedLabel}
        mixedId={mixedId}
        onResetMixed={
          onResetMixed && !locked
            ? () => {
                mixedField.clear();
                onResetMixed();
              }
            : undefined
        }
        resetMixedLabel={resetMixedLabel}
      >
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverAnchor asChild>
            <div
              className={TEMPORAL_FIELD_CLASS}
              data-mixed={mixed ? "" : undefined}
            >
              <Clock aria-hidden="true" className={TEMPORAL_ICON_CLASS} />
              <input
                ref={setRef}
                id={inputId}
                type="time"
                aria-describedby={mergeAriaIds(
                  ariaDescribedBy,
                  describedBy,
                  mixed ? mixedId : undefined,
                )}
                aria-invalid={resolvedStatus === "error" ? true : ariaInvalid}
                className={cn(
                  inputVariants({ status: resolvedStatus }),
                  TIME_INPUT_CLASS,
                  // Room for the button, as PasswordInput keeps for its toggle.
                  TIME_INPUT_ROOM_CLASS,
                  className,
                )}
                data-picker="kozmos"
                disabled={disabled}
                readOnly={readOnly}
                required={required}
                onChange={(event) => {
                  trackEvent("TimePicker", "time_selected", {
                    value: event.target.value,
                  });
                  onChange?.(event);
                }}
                onKeyDown={(event) => {
                  onKeyDown?.(event);
                  // Up and Down Arrow step the time by `step`, whichever
                  // part is focused, carrying into the hour (GAP-256): the
                  // browser's own step one segment by one. Only a step of
                  // whole minutes is Kozmos's; a field with none, or one in
                  // seconds, keeps the browser's arrows.
                  if (
                    !locked &&
                    !event.defaultPrevented &&
                    stepsTime(event, arrowStep)
                  ) {
                    event.preventDefault();
                    typeInto(
                      event.currentTarget,
                      stepTime(
                        event.currentTarget.value,
                        arrowStep!,
                        event.key === "ArrowUp" ? 1 : -1,
                        first,
                        last,
                        props.min != null || props.max != null,
                      ),
                    );
                    return;
                  }
                  // Chromium opens its own picker on these.
                  if (
                    !locked &&
                    !event.defaultPrevented &&
                    opensTemporalPicker(event)
                  ) {
                    event.preventDefault();
                    setOpen(true);
                  }
                }}
                {...props}
                {...mixedTemporalValue(mixed, props)}
              />
              {mixed ? (
                <span aria-hidden="true" className={TEMPORAL_MIXED_CLASS}>
                  {mixedLabel}
                </span>
              ) : null}
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={chooseTimeLabel}
                  aria-haspopup="listbox"
                  className={DATE_PICKER_TRIGGER_CLASS}
                  disabled={locked}
                >
                  {open ? (
                    <ChevronUp
                      aria-hidden="true"
                      className="kozmos-reset kozmos-field-action-icon"
                    />
                  ) : (
                    <ChevronDown
                      aria-hidden="true"
                      className="kozmos-reset kozmos-field-action-icon"
                    />
                  )}
                </button>
              </PopoverTrigger>
            </div>
          </PopoverAnchor>
          <PopoverContent
            align="start"
            sideOffset={6}
            className={TIME_PICKER_PANEL_CLASS}
            onOpenAutoFocus={(event) => {
              // Into the list, on the field's time, in view.
              event.preventDefault();
              list.current?.focus();
              list.current
                ?.querySelector('[data-active="true"]')
                ?.scrollIntoView?.({ block: "nearest" });
            }}
          >
            <Listbox
              ref={list}
              aria-label={label || chooseTimeLabel}
              options={options}
              value={current}
              onValueChange={(value) => {
                if (input.current) typeInto(input.current, String(value));
                setOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
      </FieldWrapper>
    );
  },
);
TimePicker.displayName = "TimePicker";

export { TimePicker };
