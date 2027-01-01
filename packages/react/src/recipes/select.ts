/**
 * Select's recipe: the classes its trigger, list, rows, labels and
 * separators are drawn with, and how a row with a count is named, for every
 * framework that draws one. React's `Select` parts build their elements from
 * it, and so do Vue's `KozmosSelect` parts. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

import { POPPED_LIST_CLASS } from "./popped-list";

/**
 * The closed field: the trigger, bordered by default. `kozmos-select-trigger`
 * draws its placeholder in foreground/400 (owned CSS, keyed off Radix's and
 * Reka's `data-placeholder`). A long value is cut 8 before the chevron.
 */
export const SELECT_TRIGGER_CLASS =
  "kozmos-select-trigger flex h-field w-full items-center justify-between gap-2 rounded-control border border-input bg-background px-3 py-2 text-start text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground [&:disabled>svg]:text-disabled-foreground [&>span]:line-clamp-1";
/**
 * `ghost`: no edge and no fill at rest, as wide as its words, the hover
 * fill under the pointer and while open (decision 151, CLOUD-UI-009).
 */
export const SELECT_TRIGGER_GHOST_CLASS =
  "w-auto max-w-full self-start justify-start gap-2 border-transparent bg-transparent hover:bg-hover-fill data-[state=open]:bg-hover-fill";
/**
 * The trigger in error: the danger edge and ring. Its value, placeholder and
 * chevron stay as at rest (decision 255); the message is in the role.
 */
export const SELECT_TRIGGER_ERROR_CLASS =
  "border-destructive focus:ring-destructive";
/**
 * The trigger's chevron, in the muted foreground, as every other field's,
 * and never squeezed by a long value.
 */
export const SELECT_ICON_CLASS = "h-4 w-4 shrink-0 text-muted-foreground";

export const SELECT_SCROLL_BUTTON_CLASS =
  "flex cursor-default items-center justify-center py-1";
export const SELECT_SCROLL_ICON_CLASS = "h-4 w-4";

/** The open list's panel. */
export const SELECT_CONTENT_CLASS = `relative z-50 max-h-96 min-w-32 overflow-hidden rounded-control border bg-popover ${POPPED_LIST_CLASS}`;
/**
 * The panel placed beside the trigger (`position="popper"`, the default):
 * no taller than the room the popper gives it on the side it opens to
 * (Radix's available height; Vue maps Reka's to it), 384 at most, so a
 * list on a phone's short screen stays on it and scrolls inside (GAP-314).
 * It replaces the content's own 384 cap (cn keeps the later max-height).
 */
export const SELECT_CONTENT_POPPER_CLASS =
  "max-h-[min(24rem,var(--radix-select-content-available-height)/var(--kozmos-zoom,1))] data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1";
export const SELECT_VIEWPORT_CLASS = "p-3";
export const SELECT_VIEWPORT_POPPER_CLASS =
  "h-[calc(var(--radix-select-trigger-height)/var(--kozmos-zoom,1))] w-full min-w-[calc(var(--radix-select-trigger-width)/var(--kozmos-zoom,1))]";

export const SELECT_LABEL_CLASS = "px-3 py-1.5 text-sm font-semibold";

/**
 * Combobox's row (owned-selection.css): the words, then the check at the
 * end, a light row under the pointer or the keyboard.
 */
export const SELECT_ITEM_CLASS =
  "kozmos-reset kozmos-option select-none data-[disabled]:pointer-events-none";
/** The count's Counter (GAP-164). */
export const SELECT_ITEM_COUNT_CLASS = "shrink-0";
/**
 * The check's place, kept on every row, so counts form one column that a
 * new choice never moves (decision 1).
 */
export const SELECT_ITEM_CHECK_SLOT_CLASS =
  "flex h-4 w-4 shrink-0 items-center justify-center";

export const SELECT_SEPARATOR_CLASS = "-mx-1 my-1 h-px bg-muted";

/** A count given at all: anything but nothing or false. */
export const hasSelectCount = (count: unknown) =>
  count !== undefined && count !== null && count !== false;

/**
 * A number in the app's grouping, as SwiftUI and Compose write it: "1,234",
 * "1.234" in German. Anything else is drawn as it is given.
 */
export function selectCountText<T>(count: T, locale: string): T | string {
  return typeof count === "number"
    ? new Intl.NumberFormat(locale).format(count)
    : count;
}

/** Words or a count a row can name itself by without drawing them first. */
export const isPlainText = (node: unknown): node is string | number =>
  typeof node === "string" || typeof node === "number";

/**
 * How a row is named. Radix names the option by its item text alone,
 * through aria-labelledby, which would beat a caller's aria-label: that
 * label wins. With a count, the name is the words, then the count: "POI,
 * 96", from `name` when it is known, else from the words' and the count's
 * ids. Null leaves the primitive's naming as it is.
 */
export function selectItemNaming({
  callerLabel,
  callerLabelledBy,
  hasCount,
  name,
  textId,
  countId,
}: {
  callerLabel: string | undefined;
  callerLabelledBy: string | undefined;
  hasCount: boolean;
  name: string | null;
  textId: string;
  countId: string;
}): Record<string, string | undefined> | null {
  if (callerLabel !== undefined && callerLabelledBy === undefined)
    return { "aria-labelledby": undefined };
  if (hasCount && callerLabelledBy === undefined)
    return name
      ? { "aria-label": name, "aria-labelledby": undefined }
      : { "aria-labelledby": `${textId} ${countId}` };
  return null;
}
