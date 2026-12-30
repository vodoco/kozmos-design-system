/**
 * DatePicker's and DateRangePicker's recipe, and what TimePicker shares with
 * them (the temporal field): their classes, which engines can give the
 * browser's picker button way to Kozmos's, the mixed state's value, and
 * typing a chosen date into the field, for every framework. React's
 * `DatePicker`, `DateRangePicker` and `TimePicker` and Vue's
 * `KozmosDatePicker`, `KozmosDateRangePicker` and `KozmosTimePicker` all
 * build their fields from it, on Input's recipe. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** The box a temporal field's icon, input, mixed label and button sit in. */
export const TEMPORAL_FIELD_CLASS = "kozmos-reset kozmos-temporal-field";
export const TEMPORAL_ICON_CLASS = "kozmos-reset kozmos-temporal-icon";
export const TEMPORAL_INPUT_CLASS = "kozmos-temporal-input";
/** The mixed label drawn over the empty segments, hidden from readers. */
export const TEMPORAL_MIXED_CLASS = "kozmos-temporal-mixed";
/**
 * A date field whose picker is Kozmos's: room for the button, as
 * PasswordInput keeps for its toggle.
 */
export const DATE_INPUT_CLASS =
  "kozmos-date-input pe-[calc(var(--density-field-height-md,2.75rem)_+_0.25rem)]";
/** The button inside the field's end that opens the calendar or the list. */
export const DATE_PICKER_TRIGGER_CLASS =
  "kozmos-reset kozmos-field-action kozmos-date-picker-trigger";
export const DATE_PICKER_PANEL_CLASS = "kozmos-date-picker-panel";
/**
 * The panel keeps 8 from the screen's edges, as the field popups' do
 * (`FIELD_POPUP_PLACEMENT`): on a phone a range's panel narrows to the
 * room left, rather than touching both edges.
 */
export const DATE_PICKER_COLLISION_PADDING = 8;
export const DATE_RANGE_CLASS = "kozmos-reset kozmos-date-range";
export const DATE_RANGE_LABEL_CLASS = "kozmos-reset kozmos-date-range-label";
/**
 * A range end's own words, "Start date" or "End date": plain at rest, in a
 * status the status's text role, as the range's label and message are
 * (decision 255), and as SwiftUI's, Compose's and Figma's range ends are.
 * Hidden (`hideFieldLabels`), they are for screen readers only.
 */
export function dateRangeEndLabelClass(
  hidden: boolean | undefined,
  status: "default" | "error" | "warning" | "success" = "default",
): string {
  return [
    "kozmos-reset",
    status !== "default" && `kozmos-field-${status}`,
    hidden && "sr-only",
  ]
    .filter(Boolean)
    .join(" ");
}

/** The two months the range panel shows side by side, 12 apart, 12 inside. */
export const TWO_MONTHS_WIDTH = 2 * (7 * 40 + 6 * 4) + 12 + 2 * 12 + 2;

/**
 * Whether the browser's own date picker button can give way to Kozmos's, read
 * from what the engine's CSS supports, not from its name: an engine with
 * `::-webkit-calendar-picker-indicator` draws its button there and Kozmos
 * hides it (Chromium); one with WebKit's segmented editor
 * (`::-webkit-datetime-edit`) and no such button draws none (Safari); one
 * with neither (Firefox 146) draws a button no page can hide. Firefox moves
 * over by itself the day it supports the pseudo-element (Mozilla bug
 * 2051201).
 */
export function canReplaceDatePicker() {
  const css = globalThis.CSS;
  if (typeof css?.supports !== "function") return false;
  return (
    css.supports("selector(::-webkit-calendar-picker-indicator)") ||
    css.supports("selector(::-webkit-datetime-edit)")
  );
}

/**
 * A mixed date or time field (GAP-255) holds none of its own: a controlled
 * one is given "", an uncontrolled one drops its default (and is emptied as
 * it turns mixed, by useMixedField). No placeholder: a date or time input
 * draws none, so the mixed label is drawn over its empty segments
 * (`.kozmos-temporal-mixed`, hidden from screen readers) and said once, as
 * the field's description.
 */
export function mixedTemporalValue(
  mixed: boolean,
  props: { value?: unknown; defaultValue?: unknown },
): { value?: ""; defaultValue?: undefined; "data-mixed"?: "" } {
  if (!mixed) return {};
  return props.value !== undefined
    ? { value: "", "data-mixed": "" }
    : { defaultValue: undefined, "data-mixed": "" };
}

const watched = new WeakSet<Node>();

/** The form is about to put back what each of its fields began with. */
function onReset(event: Event) {
  if (event.defaultPrevented) return;
  for (const field of (event.target as HTMLFormElement).elements)
    if (watched.has(field))
      field.toggleAttribute(
        "data-empty",
        !(field as HTMLInputElement).defaultValue,
      );
}

/**
 * Keeps `data-empty` on a date or time field while it holds nothing, so its
 * "dd/mm/yyyy" is in the hint's grey (GAP-580): no selector tells an empty
 * one, whose words the browser draws in the field's colour. A date typed in
 * part is not empty. It follows what is typed, a form's reset, and a value
 * set by code, which fires no event: the field's `value` is read through as
 * it is set, as React's own tracker does. Called again, it changes nothing.
 */
export function markWhileEmpty(input: HTMLInputElement | null) {
  if (!input || watched.has(input)) return;
  watched.add(input);
  const mark = () =>
    input.toggleAttribute(
      "data-empty",
      !input.value && !input.validity.badInput,
    );
  const value =
    Object.getOwnPropertyDescriptor(input, "value") ??
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value");
  if (value?.set)
    Object.defineProperty(input, "value", {
      ...value,
      set(next) {
        value.set!.call(input, next);
        mark();
      },
    });
  // A part typed or taken out says nothing but its key.
  for (const event of ["input", "change", "keyup"])
    input.addEventListener(event, mark);
  const root = input.getRootNode();
  if (!watched.has(root)) {
    watched.add(root);
    root.addEventListener("reset", onReset);
  }
  mark();
}

/** Sets a field's value as typing would, so React's onChange and a form's change listeners hear it. */
export function typeInto(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

/**
 * The keys that open Kozmos's picker from the field, where Chromium opens
 * its own, button hidden or not: Alt+Down Arrow and F4.
 */
export const opensTemporalPicker = (event: { altKey: boolean; key: string }) =>
  (event.altKey && event.key === "ArrowDown") || event.key === "F4";

/** What a temporal field's aria-describedby names: its description, then its error or its helper. */
export function temporalDescribedBy({
  description,
  descriptionId,
  error,
  errorId,
  helperId,
  helperText,
}: {
  description?: unknown;
  descriptionId?: string;
  error?: boolean | string;
  errorId?: string;
  helperId?: string;
  helperText?: string;
}) {
  return [
    description ? descriptionId : null,
    error && typeof error === "string" ? errorId : helperText ? helperId : null,
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * A range field's own bounds: the start no later than the end (or `max`),
 * the end no earlier than the start (or `min`), each kept inside the
 * range's bounds.
 */
export function dateRangeFieldBounds(
  end: boolean,
  range: { start: string; end: string },
  min: string | undefined,
  max: string | undefined,
) {
  return {
    max: end
      ? max
      : range.end && max
        ? range.end < max
          ? range.end
          : max
        : range.end || max,
    min: end
      ? range.start && min
        ? range.start > min
          ? range.start
          : min
        : range.start || min
      : min,
  };
}
