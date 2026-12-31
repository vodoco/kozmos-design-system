/** What the toolbar reads of a tool or an action; each framework adds its icon. */
export interface MapEditToolbarEntry {
  type: "tool" | "action";
  id: string;
  label: string;
  disabled?: boolean;
  disabledReason?: string;
  tooltip?: string;
}
type Divider = { type: "divider" };

/** The More button's place among the arrow keys' stops: no product's id. */
export const MAP_EDIT_TOOLBAR_MORE = "\u0000more";

/** A disabled item with a reason (decision 217): focusable, inert, explained. */
export const mapEditToolbarExplained = (item: MapEditToolbarEntry) =>
  Boolean(item.disabled && item.disabledReason);

/** The words over an item and in its description: why not, or what more. */
export const mapEditToolbarHint = (item: MapEditToolbarEntry) =>
  mapEditToolbarExplained(item)
    ? item.disabledReason
    : item.disabled
      ? undefined
      : item.tooltip;

/**
 * What the items are, as a key: a product that passes a new array of the
 * same items on every render is not measured again.
 */
export const mapEditToolbarSignature = (
  items: Array<MapEditToolbarEntry | Divider>,
) =>
  items
    .map((item) =>
      item.type === "divider" ? "|" : `${item.type}:${item.id}:${item.label}`,
    )
    .join("\n");

const px = (value: string) => Number.parseFloat(value) || 0;

/**
 * How many items fit in `available`: all of them, or as many from the start
 * as leave room for the More button after them. A divider counts as an
 * item; the toolbar drops one left at the end.
 */
export function fitMapEditToolbarItems(
  widths: number[],
  available: number,
  moreWidth: number,
  gap: number,
): number {
  const total = (count: number) =>
    widths.slice(0, count).reduce((sum, width) => sum + width, 0) +
    Math.max(0, count - 1) * gap;
  if (total(widths.length) <= available) return widths.length;
  let count = widths.length - 1;
  while (count > 0 && total(count) + gap + moreWidth > available) count--;
  return count;
}

/**
 * Each item's width, read from the row while every item is drawn. An item
 * takes its box and its inline margins (the divider's 4 + 4): the box alone
 * let the strip run past the card.
 */
export const mapEditToolbarWidths = (row: Element, count: number) =>
  Array.from(row.children, (child) => {
    const margins = getComputedStyle(child);
    return (
      child.getBoundingClientRect().width +
      px(margins.marginLeft) +
      px(margins.marginRight)
    );
  }).slice(0, count);

/**
 * How many items the map has room for: the frame's width, less the card's
 * padding and border and the field before the items, never ending on a
 * divider. More is as wide as an item.
 */
export function mapEditToolbarCount(
  items: Array<MapEditToolbarEntry | Divider>,
  widths: number[],
  {
    frame,
    card,
    row,
    field,
  }: { frame: Element; card: Element; row: Element; field: Element | null },
) {
  const style = getComputedStyle(card);
  const chrome =
    px(style.paddingInlineStart || style.paddingLeft) +
    px(style.paddingInlineEnd || style.paddingRight) +
    px(style.borderInlineStartWidth || style.borderLeftWidth) +
    px(style.borderInlineEndWidth || style.borderRightWidth);
  const fieldWidth = field
    ? field.getBoundingClientRect().width + px(style.columnGap)
    : 0;
  const firstControl = items.findIndex((item) => item.type !== "divider");
  let count = fitMapEditToolbarItems(
    widths,
    frame.clientWidth - chrome - fieldWidth,
    firstControl >= 0 ? widths[firstControl] : 0,
    px(getComputedStyle(row).columnGap),
  );
  while (count > 0 && items[count - 1].type === "divider") count--;
  return count;
}

/**
 * The items in the row and those in the More menu, `overflowing` while the
 * menu holds one. A divider is between two groups: none leads the menu, none
 * doubles.
 */
export function mapEditToolbarSplit<Item extends MapEditToolbarEntry | Divider>(
  items: Item[],
  shown: number,
) {
  const rest = items.slice(shown);
  const hidden = rest.filter(
    (item, index) =>
      item.type !== "divider" ||
      (index > 0 &&
        rest[index - 1].type !== "divider" &&
        index < rest.length - 1),
  );
  return {
    visible: items.slice(0, shown),
    hidden,
    overflowing: hidden.some((item) => item.type !== "divider"),
  };
}

/** The ids the More menu holds, for `mapEditToolbarFind`: its button's `data-items`. */
export const mapEditToolbarHeld = (
  hidden: Array<MapEditToolbarEntry | Divider>,
) =>
  hidden.flatMap((item) => (item.type === "divider" ? [] : item.id)).join("\n");

/**
 * An item's button in a drawn toolbar, or the More button while the item is in
 * its menu (GAP-328); null where the toolbar has no such item now.
 */
export const mapEditToolbarFind = (
  toolbar: Element | null | undefined,
  id: string,
): HTMLElement | null =>
  Array.from(toolbar?.querySelectorAll<HTMLElement>("[data-item]") ?? []).find(
    ({ dataset }) => (dataset.items ?? dataset.item)?.split("\n").includes(id),
  ) ?? null;

/** What the arrow keys move between: every item that can take focus, then More. */
export function mapEditToolbarStops(
  visible: Array<MapEditToolbarEntry | Divider>,
  overflowing: boolean,
) {
  const stops: string[] = [];
  for (const item of visible)
    if (
      item.type !== "divider" &&
      (!item.disabled || mapEditToolbarExplained(item))
    )
      stops.push(item.id);
  if (overflowing) stops.push(MAP_EDIT_TOOLBAR_MORE);
  return stops;
}

/** The toolbar's one tab stop: what has or had focus, the chosen tool, or the first. */
export const mapEditToolbarTabStop = (
  stops: string[],
  focused: string | null,
  value: string | null,
) =>
  focused !== null && stops.includes(focused)
    ? focused
    : value !== null && stops.includes(value)
      ? value
      : (stops[0] ?? null);

/**
 * The stop a key moves to, or null for a key the toolbar leaves alone. Left
 * and right are the writing direction's: right to left, the first item is on
 * the right, and ArrowLeft goes forward.
 */
export function mapEditToolbarMove(
  key: string,
  stops: string[],
  current: string,
  row: Element | null,
) {
  const rtl =
    !!row &&
    (row.closest("[dir]")?.getAttribute("dir") === "rtl" ||
      getComputedStyle(row).direction === "rtl");
  const index = stops.indexOf(current);
  switch (key) {
    case rtl ? "ArrowLeft" : "ArrowRight":
      return stops[(index + 1) % stops.length];
    case rtl ? "ArrowRight" : "ArrowLeft":
      return stops[(index - 1 + stops.length) % stops.length];
    case "Home":
      return stops[0];
    case "End":
      return stops[stops.length - 1];
    default:
      return null;
  }
}
