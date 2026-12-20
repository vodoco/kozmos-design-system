import { FIELD_REQUIRED_CLASS } from "../../recipes/field";

/**
 * The required mark drawn after a label's words (decision 265): FieldWrapper's
 * own, and Checkbox's and Switch's beside their label. Hidden from assistive
 * technology: the control says it is required itself (`required`,
 * `aria-required`), so the mark is never read as part of its name.
 */
export function RequiredMark() {
  return (
    <span
      aria-hidden="true"
      className={FIELD_REQUIRED_CLASS}
      data-slot="required-mark"
    >
      *
    </span>
  );
}
