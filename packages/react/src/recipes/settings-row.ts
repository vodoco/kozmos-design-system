/**
 * SettingsRow's recipe (GAP-040, decision 135): the classes its row, its
 * state tag, its disabled reason, its reset and its control's box are drawn
 * with, and how it finds the control it names, for every framework that
 * draws one. React's `SettingsRow` and Vue's `KozmosSettingsRow` draw from
 * it, on their ListItem and Tag. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { mergeAriaIds } from "../utils";

/** The row's own class on its ListItem, before a caller's. */
export const SETTINGS_ROW_CLASS = "kozmos-settings-row";
/** The state's tag beside the name. */
export const SETTINGS_ROW_STATE_CLASS = "kozmos-settings-row-state";
/** Why it cannot change, under the description. */
export const SETTINGS_ROW_REASON_CLASS = "kozmos-settings-row-reason";
/** Reset to default, the field's reset. */
export const SETTINGS_ROW_RESET_CLASS = "kozmos-reset kozmos-field-reset";
/** The box the control sits in, at the row's end. */
export const SETTINGS_ROW_CONTROL_CLASS = "kozmos-settings-row-control";

/** The tag's variant for each state. */
export function settingsRowTagVariant(state: "inherited" | "overridden") {
  return state === "overridden" ? "secondary" : "outline";
}

/** What the reset gives focus to, in the control's box, before the reset goes. */
export const SETTINGS_ROW_FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The control's field or button the row names, describes and disables. */
export const SETTINGS_ROW_FIELD =
  'input, select, textarea, button, [role="switch"], [role="checkbox"], [role="combobox"]';

/** The ids the row gives its parts, from its own id. */
export function settingsRowIds(
  baseId: string,
  has: { description: boolean; state: boolean; reason: boolean },
) {
  return {
    labelId: `${baseId}-label`,
    descriptionId: has.description ? `${baseId}-description` : "",
    stateId: has.state ? `${baseId}-state` : "",
    reasonId: has.reason ? `${baseId}-reason` : "",
  };
}

/**
 * Names, describes and disables the control's first field or button where it
 * is drawn, unless it is named already: for a control that does not take
 * the props handed to it. Disabled by the row, it is enabled again only by
 * it.
 */
export function settingsRowMarkField(
  box: HTMLElement | null | undefined,
  labelId: string,
  describedBy: string[],
  disabled: boolean | undefined,
) {
  const field = box?.querySelector<HTMLElement>(SETTINGS_ROW_FIELD);
  if (!field) return;
  if (
    !field.hasAttribute("aria-label") &&
    !field.hasAttribute("aria-labelledby")
  )
    field.setAttribute("aria-labelledby", labelId);
  const described = mergeAriaIds(
    field.getAttribute("aria-describedby") ?? undefined,
    ...describedBy,
  );
  if (described) field.setAttribute("aria-describedby", described);
  if (!("disabled" in field)) return;
  const input = field as HTMLInputElement;
  if (disabled && !input.disabled) {
    input.disabled = true;
    input.setAttribute("data-kozmos-row-disabled", "");
  } else if (!disabled && input.hasAttribute("data-kozmos-row-disabled")) {
    input.disabled = false;
    input.removeAttribute("data-kozmos-row-disabled");
  }
}
