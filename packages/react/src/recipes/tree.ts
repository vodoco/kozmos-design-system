/**
 * Tree's recipe: the classes its rows, section headings, disclosure, check,
 * count, meta and actions are drawn with, and the rules of its rows (the
 * rows drawn, their sets, checks and mixed parents, type-ahead, paging and
 * a virtualised tree's offsets), for every framework that draws one.
 * React's `Tree` and its rows build their elements from it, and so do Vue's
 * `KozmosTree` and its rows. Framework-free
 * (`recipes.framework-free.test.ts`): an item's name and slots are the
 * framework's own, so the rules read only what every framework's item has.
 */

/** What the rules read of a tree's item, in every framework. */
export interface TreeRecipeItem {
  id: string;
  name?: unknown;
  children?: TreeRecipeItem[];
  disabled?: boolean;
  checkDisabled?: boolean;
  section?: boolean;
  textValue?: string;
  meta?: unknown;
}

/** One row drawn, or a section's heading, with its place in its set. */
export interface TreeVisibleItem<T extends TreeRecipeItem = TreeRecipeItem> {
  item: T;
  depth: number;
  /** The nearest row above it, past any section. */
  parentId?: string;
  /** The innermost section it is in. */
  sectionId?: string;
  section: boolean;
  /** Its place in its set of rows, from 1, and the set's size. */
  posInSet: number;
  setSize: number;
}

// ---- Classes ---------------------------------------------------------------

/** The tree. */
export const TREE_CLASS = "w-full text-sm";
/** A virtualised tree: a column round the box that scrolls it. */
export const TREE_VIRTUALIZED_CLASS = "relative flex flex-col";
/** A virtualised tree's scroller. */
export const TREE_SCROLLER_CLASS = "relative min-h-0 flex-auto overflow-y-auto";
/** A row's or a heading's count. */
export const TREE_COUNT_PILL_CLASS =
  "inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-pill border border-border bg-muted px-1.5 text-xs font-medium leading-none text-foreground group-data-[disabled]/treeitem:text-disabled-foreground";

/** A row's own classes, before a caller's, in the order React's `cn` takes them. */
export const treeItemRowClasses = ({
  band,
  compact,
  ringInside,
  selected,
  focusVisible,
  disabled,
  inert,
}: {
  band: boolean;
  compact: boolean;
  ringInside: boolean;
  selected: boolean;
  focusVisible: boolean;
  disabled: boolean;
  /** A row a press does nothing on: a leaf that cannot be checked (GAP-533). */
  inert: boolean;
}) => [
  "group/treeitem flex w-full cursor-pointer items-center gap-2 px-2 text-start outline-none transition-colors",
  !band && "rounded-control",
  // On touch a row is 44 at either density (kozmos-tree-row, GAP-313), else
  // 40, or 32 compact.
  "kozmos-tree-row",
  compact ? "py-1 [--kozmos-tree-row:2rem]" : "py-1.5",
  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  // Divided, the ring is drawn inside the row: outside it, the next row's
  // surface covered it, and a panel's edge could cut it.
  ringInside && "focus-visible:ring-inset focus-visible:ring-offset-0",
  // Selected, the hover fill at full strength, under the pointer too; the
  // hover's half step is for the rows not selected (decision 173). A band's
  // fills are its box's, across the bleed (GAP-217).
  band
    ? selected && "text-foreground"
    : selected
      ? "bg-hover-fill text-foreground"
      : "hover:bg-hover-fill/50",
  focusVisible &&
    (ringInside
      ? "ring-2 ring-inset ring-ring"
      : "ring-2 ring-ring ring-offset-2 ring-offset-background"),
  inert && "cursor-default",
  disabled && "cursor-not-allowed text-disabled-foreground",
];

/**
 * The box round a divided or band row (GAP-201, GAP-217): the stroke under
 * it, an open parent's surface, and a band's fills, reaching the Tree's
 * bleed past it. Decision 207: a selected row's stroke is drawn in no
 * colour. In a divided tree a selected band also has a mark at its start
 * (`kozmos-tree-marked`, GAP-329): its fill alone stands 1.13:1 from an open
 * row's surface in light.
 */
export const treeRowBoxClasses = ({
  divided,
  band,
  selected,
  open,
}: {
  divided: boolean;
  band: boolean;
  selected: boolean;
  /** It has children, and shows them. */
  open: boolean;
}) => [
  divided && "border-b",
  divided && (selected ? "border-transparent" : "border-border"),
  band && selected
    ? "bg-hover-fill"
    : divided && open && "bg-[var(--primitives-colors-background-50)]",
  divided && band && selected && "kozmos-tree-marked",
  band && !selected && "transition-colors hover:bg-hover-fill/50",
];
/** The box's reach past the row, to the Tree's bleed. */
export const TREE_ROW_BOX_STYLE = {
  marginInline: "calc(var(--kozmos-tree-bleed, 0px) * -1)",
  paddingInline: "var(--kozmos-tree-bleed, 0px)",
} as const;
/** A virtualised scroller's reach past the tree, when divided or a band. */
export const TREE_SCROLLER_BLEED_STYLE = {
  marginInline: "calc(var(--kozmos-tree-bleed) * -1)",
  paddingInline: "var(--kozmos-tree-bleed)",
} as const;

export const TREE_DISCLOSURE_CLASS =
  "flex h-4 w-4 shrink-0 items-center justify-center text-muted-foreground";
export const TREE_GLYPH_CLASS = "h-4 w-4";
/** The closed disclosure's chevron, mirrored right to left. */
export const TREE_CHEVRON_CLOSED_CLASS = "kozmos-rtl-mirror h-4 w-4";

/**
 * A checkable row's box (GAP-277): mixed is painted as checked (#566). In a
 * disabled row, or one that opens but cannot be checked (GAP-533), it is
 * drawn as a disabled Checkbox (decision 301).
 */
export const treeCheckClasses = (
  checked: boolean | "mixed" | undefined,
  checkDisabled?: boolean,
) => [
  "flex h-5 w-5 shrink-0 items-center justify-center rounded-marker border group-data-[disabled]/treeitem:border-border",
  checked
    ? "border-theme-fill bg-theme-fill text-theme-fill-foreground group-data-[disabled]/treeitem:bg-disabled group-data-[disabled]/treeitem:text-disabled-foreground"
    : "border-input",
  checkDisabled && "border-border",
  checkDisabled && checked && "bg-disabled text-disabled-foreground",
];

export const TREE_ICON_CLASS =
  "flex h-4 w-4 shrink-0 items-center justify-center text-muted-foreground group-data-[disabled]/treeitem:text-disabled-foreground";
/** The name and count; the name truncates. */
export const TREE_NAME_ROW_CLASS = "flex min-w-0 flex-1 items-center gap-1.5";
export const TREE_NAME_CLASS = "min-w-0 truncate";
/**
 * GAP-107: below, the name and the meta in a column, one step of space, 4,
 * between them at every density (GAP-505): a Tag under the name touched it.
 */
export const TREE_META_BELOW_CLASS = "flex min-w-0 flex-1 flex-col gap-1";
export const TREE_META_BELOW_NAME_ROW_CLASS =
  "flex min-w-0 items-center gap-1.5";
export const TREE_META_BELOW_TEXT_CLASS =
  "min-w-0 truncate text-xs text-muted-foreground";
export const TREE_META_INLINE_CLASS = "shrink-0 text-xs text-muted-foreground";

/**
 * A row's actions: shown on hover, focus and selection, or always. They reach
 * over the row's own padding (`treeItemRowClasses`), so a small IconButton, 44,
 * leaves the row as tall as the ones beside it (GAP-607).
 */
export const treeActionsClasses = (
  visibility: "auto" | "always",
  compact: boolean,
) => [
  "kozmos-tree-actions ms-auto flex shrink-0 items-center transition-opacity",
  compact ? "-my-1" : "-my-1.5",
  visibility === "auto" &&
    "opacity-0 group-hover/treeitem:opacity-100 group-focus-within/treeitem:opacity-100 group-data-[focus-visible=true]/treeitem:opacity-100 group-data-[selected=true]/treeitem:opacity-100 motion-reduce:transition-none",
  visibility === "always" && "opacity-100",
];

/** A section's heading (GAP-151). */
export const treeSectionRowClasses = (compact: boolean) => [
  "flex w-full items-center gap-1.5 px-2 text-[11px] font-medium leading-[14px] text-primary",
  compact ? "min-h-6" : "min-h-8",
];

/** A row's or a heading's start padding: its depth's indent, and 8. */
export const treeRowIndent = (depth: number, indent: number) =>
  depth * indent + 8;

/** The `--kozmos-tree-bleed` a tree writes for its `bleed`. */
export const treeBleed = (bleed: number | string, scrollsItself: boolean) =>
  scrollsItself ? "0px" : typeof bleed === "number" ? `${bleed}px` : bleed;

// ---- Words -----------------------------------------------------------------

/** The locale a server render and the first client render share. */
export const TREE_RENDER_LOCALE = "en-US";

/** The page's language, for a tree given no `locale`. */
export const treeDocumentLocale = () =>
  (typeof document !== "undefined" && document.documentElement.lang) ||
  undefined;

/**
 * A number count as the app's language writes it, grouped: 13,031 in
 * en-US, 13.031 in de-DE. The same on screen as a screen reader hears it.
 */
export const formatTreeCount = (count: number, locale: string | undefined) => {
  try {
    return count.toLocaleString(locale);
  } catch {
    return count.toLocaleString(TREE_RENDER_LOCALE);
  }
};

/** A row's words, for type-ahead and a section's group name. */
export const treeItemText = (item: TreeRecipeItem) =>
  item.textValue ??
  (typeof item.name === "string" || typeof item.name === "number"
    ? String(item.name)
    : "");

/**
 * A section's group name: its words and its count, "POI, 3,257", so a
 * screen reader hears the count the heading shows. `count` is the count as
 * given, a slot already read: a number is written in the tree's locale, a
 * string as it is, anything else not read.
 */
export const treeSectionLabel = (
  item: TreeRecipeItem,
  count: unknown,
  locale: string | undefined,
) => {
  const text = treeItemText(item);
  let words = "";
  if (typeof count === "number") words = formatTreeCount(count, locale);
  else if (typeof count === "string") words = count;
  return [text, words].filter(Boolean).join(", ") || undefined;
};

// ---- Rows ------------------------------------------------------------------

export const isEnabledTreeRow = (visible: TreeVisibleItem) =>
  !visible.section && !visible.item.disabled;

/** Whether a checkable tree's reader can check this row. */
const canCheck = (item: TreeRecipeItem) =>
  !item.section && !item.disabled && !item.checkDisabled;

/**
 * The rows drawn, in order: every root, the children of each open row, and
 * every section's items, at the section's own depth. Each row's set is the
 * rows beside it, apart from sections, or a section's items.
 */
export const flattenTreeItems = <T extends TreeRecipeItem>(
  items: T[],
  expandedSet: Set<string>,
  depth = 0,
  parentId?: string,
  sectionId?: string,
  out: TreeVisibleItem<T>[] = [],
): TreeVisibleItem<T>[] => {
  const setSize = items.reduce(
    (size, item) => (item.section ? size : size + 1),
    0,
  );
  let posInSet = 0;
  for (const item of items) {
    const children = item.children as T[] | undefined;
    if (item.section) {
      out.push({
        item,
        depth,
        parentId,
        sectionId,
        section: true,
        posInSet: 0,
        setSize: 0,
      });
      if (children?.length)
        flattenTreeItems(children, expandedSet, depth, parentId, item.id, out);
      continue;
    }
    posInSet += 1;
    out.push({
      item,
      depth,
      parentId,
      sectionId,
      section: false,
      posInSet,
      setSize,
    });
    if (children?.length && expandedSet.has(item.id))
      flattenTreeItems(
        children,
        expandedSet,
        depth + 1,
        item.id,
        sectionId,
        out,
      );
  }
  return out;
};

/** The item with `id`, anywhere in `items`. */
export const findTreeItem = <T extends TreeRecipeItem>(
  items: T[],
  id: string,
): T | undefined => {
  for (const item of items) {
    if (item.id === id) return item;
    const found = item.children
      ? findTreeItem(item.children as T[], id)
      : undefined;
    if (found) return found;
  }
  return undefined;
};

/** The ids of the rows above `id`, nearest first, past any section. */
export const treeAncestorIds = (
  items: TreeRecipeItem[],
  id: string,
): string[] => {
  const walk = (
    level: TreeRecipeItem[],
    path: string[],
  ): string[] | undefined => {
    for (const item of level) {
      if (item.id === id) return path;
      if (!item.children) continue;
      const found = walk(
        item.children,
        item.section ? path : [item.id, ...path],
      );
      if (found) return found;
    }
    return undefined;
  };
  return walk(items, []) ?? [];
};

export const EMPTY_TREE_IDS: Set<string> = new Set();

/**
 * The rows under `item` that can be checked, open or not, past any section
 * (GAP-279): not a disabled one, nor one whose check is (GAP-533).
 */
export const enabledDescendantIds = (item: TreeRecipeItem): string[] => {
  const out: string[] = [];
  const walk = (children: TreeRecipeItem[] | undefined) => {
    for (const child of children ?? []) {
      if (canCheck(child)) out.push(child.id);
      walk(child.children);
    }
  };
  walk(item.children);
  return out;
};

/**
 * The rows some but not all of whose rows that can be checked are, open or not,
 * past any section (GAP-279, decision 211): a checkable tree's mixed
 * parents under the independent rule.
 */
export const collectMixedIds = (
  items: TreeRecipeItem[],
  checked: Set<string>,
) => {
  const mixed = new Set<string>();
  // The rows under each item that can be checked, and how many of them are.
  const walk = (children: TreeRecipeItem[] | undefined): [number, number] => {
    let total = 0;
    let on = 0;
    for (const child of children ?? []) {
      const [below, belowOn] = walk(child.children);
      if (!child.section && below > 0 && belowOn > 0 && belowOn < below)
        mixed.add(child.id);
      total += below;
      on += belowOn;
      if (canCheck(child)) {
        total += 1;
        if (checked.has(child.id)) on += 1;
      }
    }
    return [total, on];
  };
  walk(items);
  return mixed;
};

/** Every id under `item`, open or not. */
export const collectDescendantIds = (
  item: TreeRecipeItem,
  into: Set<string>,
) => {
  for (const child of item.children ?? []) {
    into.add(child.id);
    collectDescendantIds(child, into);
  }
};

export const findFirstEnabledTreeItemId = (
  items: TreeRecipeItem[],
): string | undefined => {
  for (const item of items) {
    // A section is never a row: its items are, at its own place.
    if (item.section) {
      const id = item.children
        ? findFirstEnabledTreeItemId(item.children)
        : undefined;
      if (id) return id;
      continue;
    }
    if (!item.disabled) return item.id;
    const childId = item.children
      ? findFirstEnabledTreeItemId(item.children)
      : undefined;
    if (childId) return childId;
  }
  return undefined;
};

/**
 * The selection after a check under a checkable tree's rule (GAP-277,
 * GAP-279), or, unchecked, a multiple tree's toggle of one row.
 */
export const treeToggledSelection = ({
  selected,
  item,
  data,
  checkable,
  checkRule,
  mixed,
}: {
  selected: Set<string>;
  item: TreeRecipeItem;
  data: TreeRecipeItem[];
  checkable: boolean;
  checkRule: "exclusive" | "independent";
  mixed: Set<string>;
}) => {
  const next = new Set(selected);
  if (checkable && checkRule === "independent" && mixed.has(item.id)) {
    // A mixed parent: it and every enabled row under it, checked.
    next.add(item.id);
    for (const id of enabledDescendantIds(item)) next.add(id);
  } else if (next.has(item.id)) {
    next.delete(item.id);
    // A checked parent, cleared with every enabled row under it.
    if (checkable && checkRule === "independent")
      for (const id of enabledDescendantIds(item)) next.delete(id);
  } else {
    next.add(item.id);
    // GAP-277, exclusive: a row and the rows above or below it are never
    // checked together, drawn or not.
    if (checkable && checkRule === "exclusive") {
      const related = new Set(treeAncestorIds(data, item.id));
      collectDescendantIds(item, related);
      // GAP-533: a check the reader cannot change stays as the app has it.
      for (const id of related)
        if (next.has(id) && !findTreeItem(data, id)?.checkDisabled)
          next.delete(id);
    }
  }
  return next;
};

/** The enabled rows from `anchorId` to `toId`, in the order drawn. */
export const treeRangeIds = (
  visibleItems: TreeVisibleItem[],
  anchorId: string | undefined,
  toId: string,
) => {
  const from = visibleItems.findIndex(
    (visible) => visible.item.id === (anchorId ?? toId),
  );
  const to = visibleItems.findIndex((visible) => visible.item.id === toId);
  if (to < 0) return [];
  const [start, end] =
    from < 0 ? [to, to] : from < to ? [from, to] : [to, from];
  return visibleItems
    .slice(start, end + 1)
    .filter(isEnabledTreeRow)
    .map((visible) => visible.item.id);
};

/**
 * The selected rows a collapse hides, from the expanded sets before and
 * after it: every row under a row that closed, unless it is still drawn
 * (under another open path).
 */
export const treeHiddenByCollapse = (
  data: TreeRecipeItem[],
  before: Set<string>,
  after: Set<string>,
  drawn: Iterable<string>,
) => {
  const hidden = new Set<string>();
  for (const id of before) {
    if (after.has(id)) continue;
    const item = findTreeItem(data, id);
    if (item) collectDescendantIds(item, hidden);
  }
  for (const id of drawn) hidden.delete(id);
  return hidden;
};

/** What type-ahead has typed, and when it is forgotten. */
export interface TreeTypeahead {
  text: string;
  timer: number;
}

/**
 * Type-ahead: the next enabled row whose words start with what was typed,
 * `key` added to it, or undefined when there is none or it is `item`
 * itself. One letter, or the same letter again, moves on from this row;
 * more letters keep to it while it still matches. The text is forgotten
 * half a second after the last key.
 */
export const treeTypeAheadTarget = (
  state: TreeTypeahead,
  visibleItems: TreeVisibleItem[],
  itemId: string,
  key: string,
): string | undefined => {
  window.clearTimeout(state.timer);
  state.text += key.toLowerCase();
  state.timer = window.setTimeout(() => {
    state.text = "";
  }, 500);
  const rows = visibleItems.filter(isEnabledTreeRow);
  const current = rows.findIndex((visible) => visible.item.id === itemId);
  const repeated = Array.from(state.text).every(
    (letter) => letter === state.text[0],
  );
  const search = repeated ? state.text[0] : state.text;
  const start = repeated ? current + 1 : current;
  for (let step = 0; step < rows.length; step += 1) {
    const candidate = rows[(start + step + rows.length) % rows.length];
    if (treeItemText(candidate.item).toLowerCase().startsWith(search)) {
      if (candidate.item.id === itemId) return undefined;
      return candidate.item.id;
    }
  }
  return undefined;
};

/**
 * Whether a key is type-ahead's: a printable key with no Ctrl, Cmd or Alt,
 * never + - or *, which a tree's keys may mean, and a Space only inside a
 * word.
 */
export const isTreeTypeAheadKey = (
  event: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean },
  typed: string,
) =>
  event.key.length === 1 &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.altKey &&
  !"+-*".includes(event.key) &&
  !(event.key === " " && typed === "");

/** A row's height at a density, under a mouse: what one is before any is drawn. */
export const treeRowHeight = (compact: boolean): number => (compact ? 32 : 40);

/**
 * The least height of a drawn row, which on touch is 44 at either density:
 * the stylesheet's, so it is read from the row.
 */
export const treeDrawnRowHeight = (
  row: Element | null | undefined,
  compact: boolean,
) =>
  (row && parseFloat(getComputedStyle(row).minHeight)) ||
  treeRowHeight(compact);

/**
 * A page of rows for PageUp and PageDown: the rows that fit the view, less
 * one, at the height of a row and a divided row's stroke.
 */
export const treePageSize = (
  view: number,
  rowHeight: number,
  divided: boolean | undefined,
) => Math.max(1, Math.floor(view / (rowHeight + (divided ? 1 : 0))) - 1);

/**
 * A virtualised tree's row offsets: each row's height, measured once drawn,
 * else estimated from what it shows, summed so a row out of view still has
 * its place.
 */
export const treeVirtualOffsets = (
  visibleItems: TreeVisibleItem[],
  measured: Map<string, number>,
  {
    compact,
    rowHeight,
    divided,
    metaBelow,
    renderMeta,
  }: {
    compact: boolean;
    /** A row's height, from a drawn one (`treeDrawnRowHeight`). */
    rowHeight: number;
    divided: boolean | undefined;
    metaBelow: boolean;
    /** A meta for every row, given by the tree. */
    renderMeta: boolean;
  },
) => {
  const sums = new Array<number>(visibleItems.length + 1);
  sums[0] = 0;
  visibleItems.forEach((visible, index) => {
    let height = measured.get(visible.item.id);
    if (height === undefined) {
      if (visible.section) {
        height = compact ? 24 : 32;
      } else {
        const hasMeta = visible.item.meta !== undefined || renderMeta;
        // The name's line, 20, the 4 under it and the meta's, 16, in the
        // row's padding: 52, or 48 compact, unless a row is taller.
        height =
          (metaBelow && hasMeta
            ? Math.max(rowHeight, 40 + (compact ? 8 : 12))
            : rowHeight) + (divided ? 1 : 0);
      }
    }
    sums[index + 1] = sums[index] + height;
  });
  return sums;
};

/** The row at `offset`: the last whose top is at or above it. */
export const findTreeOffsetIndex = (offsets: number[], offset: number) => {
  let low = 0;
  let high = offsets.length - 2;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (offsets[middle] <= offset) low = middle;
    else high = middle - 1;
  }
  return Math.max(0, low);
};

/**
 * The rows of a virtualised tree to draw: those in view and `overscan` past
 * each edge, and the focused row wherever it is, in order.
 */
export const treeVirtualIndices = ({
  count,
  offsets,
  scrollTop,
  viewportHeight,
  overscan,
  focusedIndex,
}: {
  count: number;
  offsets: number[];
  scrollTop: number;
  viewportHeight: number;
  overscan: number;
  focusedIndex: number;
}) => {
  // With no layout to read yet, a view of 400.
  const view = viewportHeight > 0 ? viewportHeight : 400;
  const first = Math.max(0, findTreeOffsetIndex(offsets, scrollTop) - overscan);
  const last = Math.min(
    count - 1,
    findTreeOffsetIndex(offsets, scrollTop + view) + overscan,
  );
  const indices: number[] = [];
  if (focusedIndex >= 0 && focusedIndex < first) indices.push(focusedIndex);
  for (let index = first; index <= last; index += 1) indices.push(index);
  if (focusedIndex > last) indices.push(focusedIndex);
  return indices;
};

/** The scroll that brings rows `top` to `bottom` into a view of `view`. */
export const treeScrollToShow = (
  scrollTop: number,
  top: number,
  bottom: number,
  view: number,
) =>
  top < scrollTop ? top : bottom > scrollTop + view ? bottom - view : scrollTop;

/** Rows past which a virtualized tree with no height of its own warns. */
export const TREE_UNBOUNDED_WARNING_ROWS = 100;
export const treeUnboundedWarning = (rows: number) =>
  `Tree: a virtualized tree of ${rows} rows has no height of its own, so it is as tall as its rows and draws every one. Give it a height (style={{ height: 480 }} or a class), or, in a flex column, flex: 1 with min-height: 0 (min-h-0), so it scrolls itself.`;
