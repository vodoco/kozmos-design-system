/**
 * Menu's recipe, shared with ContextMenu's (GAP-155) and SplitButton's: the
 * classes Menu's panel and rows draw with, how an `external` item reads and
 * where its new tab opens (decision 152), and how ContextMenu's keyboard
 * opens it at the focused item, for every framework that draws one. React's
 * `Menu` and `ContextMenu` parts build their elements from it, and so do
 * Vue's `KozmosMenu` and `KozmosContextMenu` parts. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

import type { ButtonSize, ButtonVariant } from "./button";
import { POPPED_LIST_CLASS } from "./popped-list";

export const menuContentClass = `z-50 min-w-32 overflow-hidden rounded-control border bg-popover p-3 ${POPPED_LIST_CLASS}`;

export const menuSubTriggerClass =
  "kozmos-menu-row flex cursor-default select-none items-center rounded-marker px-2 py-1.5 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:text-disabled-foreground";

export const menuItemClass =
  "kozmos-menu-row relative flex cursor-default select-none items-center rounded-marker px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:text-disabled-foreground";

/** A checkbox or radio item: its indicator sits in the inset at its start. */
export const menuIndicatorItemClass =
  "kozmos-menu-row relative flex cursor-default select-none items-center rounded-marker py-1.5 ps-8 pe-2 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:text-disabled-foreground";

export const menuIndicatorClass =
  "absolute start-2 flex h-3.5 w-3.5 items-center justify-center";

export const menuLabelClass = "px-2 py-1.5 text-sm font-semibold";

export const menuSeparatorClass = "-mx-1 my-1 h-px bg-border";

/** Quieter than its row by half; a disabled row is grey already (decision 301). */
export const menuShortcutClass =
  "ms-auto text-xs tracking-widest opacity-50 [[data-disabled]>&]:opacity-100";

/** A submenu row's end, as an external one's: 8 clear of the words at the least. */
export const menuSubEndClass = "ms-auto flex shrink-0 ps-2";

export const menuSubIconClass = "kozmos-rtl-mirror h-4 w-4";

/** The inset an `inset` item, label or submenu row starts at. */
export const MENU_INSET_CLASS = "ps-8";

/** A checkbox item's check, and a radio item's dot. */
export const MENU_CHECK_ICON_CLASS = "h-4 w-4";
export const MENU_RADIO_ICON_CLASS = "h-2 w-2 fill-current";

/**
 * An external item's icon, at the row's end, a gap from its words however
 * narrow the menu, pointing to the end: mirrored right to left, as Link's is.
 */
export const MENU_EXTERNAL_END_CLASS = "ms-auto flex shrink-0 ps-2";
export const MENU_EXTERNAL_ICON_CLASS = "kozmos-rtl-mirror h-4 w-4";
/** What a screen reader hears after an external item's name, by default. */
export const MENU_EXTERNAL_LABEL = "opens in a new tab";

// A target that keeps the page in this tab, as Link reads it. An empty
// target is this tab too.
const SAME_TAB = /^(?:_self|_parent|_top)?$/i;

/** Whether a caller's link `target` keeps the page in this tab. */
export function menuTargetKeepsTab(target: string | null | undefined) {
  return target != null && SAME_TAB.test(target);
}

/**
 * The keyboard's context-menu key and Shift+F10 open the menu at the item
 * that has focus, at its inline start and block end, in every browser and on
 * every system: a browser that fires `contextmenu` for them places it
 * somewhere of its own, and macOS's fire none.
 */
export function opensContextMenuFromKeyboard(event: {
  key: string;
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}) {
  return (
    event.key === "ContextMenu" ||
    (event.key === "F10" &&
      event.shiftKey &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey)
  );
}

/**
 * The reading direction the item is in: its nearest `dir` of "rtl" or
 * "ltr", else (`dir="auto"`, or none) its computed direction, which the
 * browser resolves.
 */
export function readsRightToLeft(item: HTMLElement) {
  const dir = item.closest("[dir]")?.getAttribute("dir")?.toLowerCase();
  if (dir === "rtl" || dir === "ltr") return dir === "rtl";
  return getComputedStyle(item).direction === "rtl";
}

/**
 * Opens a context menu from the keyboard at `item`: its inline start and
 * block end, as a right click there would. The primitive opens the menu at
 * a contextmenu event's point.
 */
export function openContextMenuAt(item: HTMLElement) {
  const box = item.getBoundingClientRect();
  const rtl = readsRightToLeft(item);
  item.dispatchEvent(
    new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      clientX: rtl ? box.right : box.left,
      clientY: box.bottom,
    }),
  );
}

/** SplitButton's box, its two halves and an item's icon (GAP-168). */
export const SPLIT_BUTTON_CLASS = "inline-flex";
/** Its corner is its halves', which each take their size's (decision 333). */
const splitButtonCornerClass = (size: ButtonSize | null | undefined) =>
  size === "lg"
    ? "rounded-control"
    : size === "sm"
      ? "rounded-control-sm"
      : size === "icon"
        ? "rounded-icon-control"
        : "rounded-control-md";
/**
 * The box's classes for a variant and a size. Ghost and link have no fill and no edge,
 * so the line between their halves stood alone on the page: a thin pale edge
 * goes round the pair (decision 327). The other variants have a fill, a glass
 * or an edge of their own; the assistant's colours go round the pair too, not
 * round each half (GAP-532).
 */
export const splitButtonClass = (
  variant: ButtonVariant | null | undefined,
  size: ButtonSize | null | undefined,
) => {
  const box = `${SPLIT_BUTTON_CLASS} ${splitButtonCornerClass(size)}`;
  return variant === "ghost" || variant === "link"
    ? `${box} kozmos-split-button-edge`
    : variant === "ai"
      ? `${box} kozmos-split-button-ai`
      : box;
};
/**
 * The main half. The line between the halves is its inline-end edge, on the
 * fill in the words' own colour at .32, so it shows on every variant, in
 * every emotion and while it is disabled (site GAP-73, GAP-200), as in
 * Figma. That side alone: on all four it outranked the outline variant's.
 * Said again for `disabled`, where the outline's own edge, in the full
 * disabled grey, outranks the first (GAP-595). The owned
 * `kozmos-split-button-main` keeps its padding whole beside that line, in a
 * browser without `@scope` too, where no utility is read.
 */
export const SPLIT_BUTTON_MAIN_CLASS =
  "kozmos-split-button-main rounded-e-none border-e border-e-[color-mix(in_srgb,currentColor_32%,transparent)] disabled:border-e-[color-mix(in_srgb,currentColor_32%,transparent)] focus:z-10";
/**
 * The menu half: an icon button's width in the density, 44 on touch, and no
 * edge at its start, where an outline would draw a second line. No padding
 * either, as an icon button has none: the caret is centred, and in compact 8
 * on each side of it and the outline's own edge were wider than the 32.
 */
export const SPLIT_BUTTON_MENU_CLASS =
  "w-icon-control rounded-s-none border-s-0 px-0 focus:z-10";
export const SPLIT_BUTTON_CHEVRON_CLASS = "h-4 w-4";
export const SPLIT_BUTTON_ITEM_WITH_ICON_CLASS = "gap-2";
export const SPLIT_BUTTON_ITEM_ICON_CLASS =
  "flex h-4 w-4 shrink-0 items-center justify-center [&>svg]:h-4 [&>svg]:w-4";
