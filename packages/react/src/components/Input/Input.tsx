import React from "react";
import { type VariantProps } from "class-variance-authority";
import { Check, Copy01, Pencil01 } from "@kozmos-ds/icons";
import { cn, mergeAriaIds } from "../../utils";
import { FieldWrapper, type MixedValueProps } from "../FieldWrapper";
import {
  mixedFieldValue,
  useFieldRef,
  useMixedField,
} from "../FieldWrapper/mixedValue";
import {
  resolveCharacterCount,
  useUncontrolledValue,
  type CharacterCount,
} from "../FieldWrapper/characterCount";
import { inputVariants, type InputStatus } from "./inputVariants";
import {
  FIELD_ACTION_ICON_CLASS,
  INPUT_ACTION_CLASS,
  INPUT_ACTION_FIELD_CLASS,
  INPUT_CONTROL_CLASS,
  INPUT_COPIED_MS,
  INPUT_WITH_ACTION_CLASS,
  inputActionLabel,
  inputCopiedSaid,
} from "../../recipes/input";

export { inputVariants, type InputStatus };

/**
 * A button inside the field's end (GAP-154), drawn as PasswordInput's reveal
 * is: as tall as the field, its ring its own; hovered, a fill inside it, 4 in
 * from its edges, its corners the field's less 4.
 *
 * - `copy` copies the field's value and says so: "Copied" in a polite live
 *   region, and a check in place of the copy icon for two seconds. For a
 *   read-only value a product shows and never edits, a feature's ID.
 * - `toggle` is a pressed button with its own name, as the reveal is: the
 *   Featured star at a field's end. `icon` is the product's; pressed, it is
 *   drawn as a pressed ToggleButton is, the theme fill under the icon in the
 *   hover fill's shape, so the state is a shape and not a colour alone.
 * - `edit` is a pencil that calls `onEdit` (GAP-212, decision 224): what
 *   editing means is the product's, a dialog or making the field editable.
 *   For a read-only value with an editor elsewhere, Map Personas' ID and Map
 *   Style; read only does not disable it, only a disabled field does.
 */
export type InputAction =
  | {
      kind: "copy";
      /** The button's name. Default "Copy". */
      label?: string;
      /** What is announced once the value is copied. Default "Copied". */
      copiedLabel?: string;
      onCopy?: (value: string) => void;
    }
  | {
      kind: "toggle";
      label: string;
      icon: React.ReactNode;
      pressed: boolean;
      onPressedChange: (pressed: boolean) => void;
    }
  | {
      kind: "edit";
      /** The button's name. Default "Edit". */
      label?: string;
      onEdit: () => void;
    };

export interface InputProps
  extends
    React.InputHTMLAttributes<HTMLInputElement>,
    Omit<VariantProps<typeof inputVariants>, "error" | "status">,
    MixedValueProps {
  error?: boolean | string;
  helperText?: string;
  label?: string;
  status?: InputStatus;
  wrapperClassName?: string;
  /**
   * Draw a character count under the field, and say when it is wrong.
   *
   * `limit` is a soft maximum: going over is an error the visitor is told
   * about, not a keystroke the browser swallows.
   */
  count?: CharacterCount;
  /** A copy, toggle or edit button inside the field's end (GAP-154, GAP-212). */
  action?: InputAction;
}

/**
 * The button at the field's end: a copy, with the live region that says it
 * copied, a pressed toggle, or an edit.
 */
function FieldAction({
  action,
  disabled,
}: {
  action: InputAction;
  disabled?: boolean;
}) {
  const [said, setSaid] = React.useState("");
  React.useEffect(() => {
    if (!said) return;
    const timer = setTimeout(setSaid, INPUT_COPIED_MS, "");
    return () => clearTimeout(timer);
  }, [said]);
  const copy = action.kind === "copy";
  const edit = action.kind === "edit";
  const icon = FIELD_ACTION_ICON_CLASS;
  return (
    <>
      <button
        type="button"
        aria-label={inputActionLabel(action)}
        aria-pressed={action.kind === "toggle" ? action.pressed : undefined}
        className={INPUT_ACTION_CLASS}
        disabled={disabled}
        onClick={async (event) => {
          if (action.kind === "edit") return action.onEdit();
          if (action.kind === "toggle")
            return action.onPressedChange(!action.pressed);
          const value = (
            event.currentTarget.previousElementSibling as HTMLInputElement
          ).value;
          try {
            await navigator.clipboard.writeText(value);
          } catch {
            return;
          }
          const copied = action.copiedLabel ?? "Copied";
          // The same words twice are not read twice: a second copy changes
          // them by a no-break space.
          setSaid((previous) => inputCopiedSaid(previous, copied));
          action.onCopy?.(value);
        }}
      >
        {edit ? (
          <Pencil01 className={icon} aria-hidden="true" />
        ) : !copy ? (
          action.icon
        ) : said ? (
          <Check className={icon} aria-hidden="true" />
        ) : (
          <Copy01 className={icon} aria-hidden="true" />
        )}
      </button>
      {/* In the page from the start, so the change is read. */}
      {copy ? (
        <span className="sr-only" role="status" aria-live="polite">
          {said}
        </span>
      ) : null}
    </>
  );
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type,
      error,
      helperText,
      label,
      status = "default",
      wrapperClassName,
      count,
      action,
      mixed = false,
      mixedLabel = "Multiple values",
      onResetMixed,
      resetMixedLabel,
      "aria-describedby": callerDescribedBy,
      "aria-invalid": callerInvalid,
      ...props
    },
    ref,
  ) => {
    const errorId = React.useId();
    const helperId = React.useId();
    const countId = React.useId();
    const mirror = useUncontrolledValue(props.value, props.defaultValue);
    const counted = resolveCharacterCount(count, mirror.value);
    // A caller's own error wins: it knows something the count does not.
    const resolvedError = error || counted?.message;
    const hasError = !!resolvedError;
    const resolvedStatus: InputStatus = hasError ? "error" : status;
    const isInvalid = resolvedStatus === "error";
    const describedBy =
      hasError && typeof resolvedError === "string"
        ? errorId
        : helperText
          ? helperId
          : counted
            ? countId
            : undefined;

    const defaultInputId = React.useId();
    const inputId = props.id || defaultInputId;
    const mixedField = useMixedField(mixed, props.value, mirror.clear);
    const fieldRef = useFieldRef(mixedField.field, ref);
    const field = (
      <input
        type={type}
        id={inputId}
        className={cn(
          inputVariants({ status: resolvedStatus }),
          // Room for the action, as PasswordInput keeps for its toggle: the
          // utility beats a caller's px-*, the owned rule holds in WebKit.
          action && INPUT_WITH_ACTION_CLASS,
          className,
        )}
        ref={fieldRef}
        aria-invalid={isInvalid ? true : callerInvalid}
        aria-describedby={mergeAriaIds(callerDescribedBy, describedBy)}
        {...props}
        {...mixedFieldValue(mixed, mixedLabel, props)}
        onInput={(event) => {
          mirror.onInput?.(event);
          props.onInput?.(event);
        }}
      />
    );

    return (
      <FieldWrapper
        error={resolvedError}
        errorId={errorId}
        count={counted?.text}
        countId={countId}
        helperId={helperId}
        helperText={helperText}
        label={label}
        inputId={inputId}
        // The mark beside the label; the <input> keeps `required` too.
        required={props.required}
        status={resolvedStatus}
        className={wrapperClassName}
        mixed={mixed}
        onResetMixed={
          onResetMixed && !props.disabled && !props.readOnly
            ? () => {
                mixedField.clear();
                onResetMixed();
              }
            : undefined
        }
        resetMixedLabel={resetMixedLabel}
      >
        {/* One wrapper, with an action or without, so the input keeps its
            place in the tree as an action comes and goes: a new parent made
            React draw a new input, losing the focus and a typed value.
            Without an action the wrapper draws no box of its own. */}
        <div
          className={action ? INPUT_ACTION_FIELD_CLASS : INPUT_CONTROL_CLASS}
        >
          {field}
          {action ? (
            <FieldAction
              action={action}
              // Mixed (GAP-153), there is no value of its own to copy: the
              // copy is disabled, never "Copied" over nothing.
              disabled={props.disabled || (mixed && action.kind === "copy")}
            />
          ) : null}
        </div>
      </FieldWrapper>
    );
  },
);

Input.displayName = "Input";
