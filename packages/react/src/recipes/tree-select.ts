/**
 * TreeSelect's recipe (GAP-322): the path its closed field shows, the rows
 * and the open branch its list starts with, the panel, and the row focus
 * goes to as it opens, for every framework that draws one. The field is
 * Select's (recipes/select.ts), the list is Tree's (recipes/tree.ts) in a
 * Popover's panel. Framework-free (`recipes.framework-free.test.ts`).
 */
import { inertOutside } from "./modal-inert";
import { OPTION_CHECK_CLASS } from "./option";
import {
  findTreeItem,
  treeAncestorIds,
  treeItemText,
  treeScrollToShow,
  type TreeRecipeItem,
} from "./tree";

/** Between two names of the path: said by the words round it, so not read. */
export const TREE_SELECT_SEPARATOR = "›";

/**
 * Read only and not disabled, Select's field has the grey of every read-only
 * field, its edge and its words as they are (decision 310).
 */
export const TREE_SELECT_READ_ONLY_CLASS = "bg-muted";
/**
 * Round the path: its words' own width when there is room for it, and none
 * asked for, so a long path never widens the grid or row the field is in.
 */
export const TREE_SELECT_ROOM_STYLE = {
  display: "grid",
  gridTemplateColumns: "minmax(0, max-content)",
} as const;
/**
 * The path's box: one line, cut at its end, which is the path's start, as the
 * box runs against the interface's direction and the path in it does not. Each
 * name is a `bdi` of its own: names in letters that run the other way would
 * otherwise join into one run, with the choice at the end that is cut.
 */
export const TREE_SELECT_PATH_CLASS = "truncate";
export const treeSelectPathDir = (dir: "ltr" | "rtl") =>
  dir === "rtl" ? "ltr" : "rtl";

/** The names from the top of the tree to `value`, or none when it is not in it. */
export function treeSelectPath(items: TreeRecipeItem[], value: string) {
  const item = value ? findTreeItem(items, value) : undefined;
  if (!item) return [];
  const above = treeAncestorIds(items, value).reverse();
  return [...above.map((id) => findTreeItem(items, id)!), item].map(
    treeItemText,
  );
}

/**
 * The list's rows: the items, with an icon only where the item has one, as a
 * navigation tree's folder and file say nothing about a choice, and at each
 * row's end `end`: the item's meta, then the check's place.
 */
export function treeSelectRows<
  T extends TreeRecipeItem & {
    icon?: unknown;
    meta?: unknown;
    children?: T[];
  },
>(items: T[], end: (meta: T["meta"]) => T["meta"]): T[] {
  return items.map((item) => ({
    ...item,
    icon: item.icon === undefined ? null : item.icon,
    meta: end(item.meta),
    children: item.children && treeSelectRows(item.children, end),
  }));
}

/**
 * A row's end. The check is Select's, in the place Select keeps for it on
 * every row (`SELECT_ITEM_CHECK_SLOT_CLASS`), so no words move as the choice
 * does. It is for the eye: the row says it is selected.
 */
export const TREE_SELECT_ROW_END_CLASS = "flex items-center gap-2";
export const TREE_SELECT_CHECK_CLASS = `${OPTION_CHECK_CLASS} group-data-[disabled]/treeitem:text-disabled-foreground`;

/** Whether a press on this row chooses it, or opens it. */
export const treeSelectChooses = (item: TreeRecipeItem, leavesOnly: boolean) =>
  !leavesOnly || !item.children?.length;

/** The panel: its rows' corner fits its own (owned-components.css). */
export const TREE_SELECT_PANEL_CLASS = "kozmos-tree-select-list";
const ROOM = "calc(var(--primitives-layout-spacing-150) * 1px)";
/**
 * The panel: 12 round its rows (decision 326), as wide as the field and never
 * under 256, no taller than Select's list or the room there is. It scrolls,
 * and keeps the same 12 past the row it scrolls to, for that row's ring.
 */
export const TREE_SELECT_PANEL_STYLE = {
  position: "relative",
  boxSizing: "border-box",
  width:
    "max(16rem, var(--radix-popover-trigger-width) / var(--kozmos-zoom, 1))",
  maxWidth:
    "calc(var(--radix-popover-content-available-width) / var(--kozmos-zoom, 1))",
  maxHeight:
    "min(24rem, var(--radix-popover-content-available-height) / var(--kozmos-zoom, 1))",
  overflowY: "auto",
  overscrollBehavior: "contain",
  padding: ROOM,
  scrollPadding: ROOM,
} as const;

/** The panel keeps 8 from the window's edges, as the other fields' do. */
export const TREE_SELECT_COLLISION_PADDING = 8;

/** The keys that open the list from the field, beside a press. */
export const opensTreeSelect = (key: string) =>
  key === "ArrowDown" || key === "ArrowUp";

/**
 * As the list opens: focus on the tree's one tab stop, the chosen row or the
 * first, with the page left where it is, and that row in view, now and
 * whenever the panel's height changes, as it does once it is placed; and the
 * page behind it out of reach, as Select's is (GAP-193). Returns what stops
 * it, for the moment it closes, before focus goes back.
 */
export function openTreeSelect(panel: HTMLElement) {
  const show = () => {
    const row = panel.querySelector<HTMLElement>(
      "[data-tree-id][tabindex='0']",
    );
    if (!row) return;
    const room = parseFloat(getComputedStyle(panel).paddingTop) || 0;
    panel.scrollTop = treeScrollToShow(
      panel.scrollTop,
      row.offsetTop - room,
      row.offsetTop + row.offsetHeight + room,
      panel.clientHeight,
    );
    return row;
  };
  show()?.focus({ preventScroll: true });
  const release = inertOutside(panel, { mirrorAriaHidden: true });
  if (typeof ResizeObserver === "undefined") return release;
  const observer = new ResizeObserver(() => void show());
  observer.observe(panel);
  return () => {
    observer.disconnect();
    release();
  };
}

/**
 * The form's own field: a native select nobody sees, whose one option is the
 * choice, so `name` is sent and `required` holds the form back, as Select's
 * does. Focus the browser gives it to say so goes to the field.
 */
export const TREE_SELECT_NATIVE_CLASS = "kozmos-field-hidden";
