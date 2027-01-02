import React from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Minus,
  File01 as File,
  Folder,
} from "@kozmos-ds/icons";
import { cn } from "../../utils";
import {
  collectMixedIds,
  EMPTY_TREE_IDS as EMPTY_IDS,
  findFirstEnabledTreeItemId,
  flattenTreeItems,
  formatTreeCount,
  isEnabledTreeRow as isEnabledRow,
  isTreeTypeAheadKey,
  TREE_CHEVRON_CLOSED_CLASS,
  TREE_CLASS,
  TREE_COUNT_PILL_CLASS as countPillClass,
  TREE_DISCLOSURE_CLASS,
  TREE_GLYPH_CLASS,
  TREE_ICON_CLASS,
  TREE_META_BELOW_CLASS,
  TREE_META_BELOW_NAME_ROW_CLASS,
  TREE_META_BELOW_TEXT_CLASS,
  TREE_META_INLINE_CLASS,
  TREE_NAME_CLASS,
  TREE_NAME_ROW_CLASS,
  TREE_RENDER_LOCALE as RENDER_LOCALE,
  TREE_ROW_BOX_STYLE,
  TREE_SCROLLER_BLEED_STYLE,
  TREE_SCROLLER_CLASS,
  TREE_UNBOUNDED_WARNING_ROWS as UNBOUNDED_WARNING_ROWS,
  TREE_VIRTUALIZED_CLASS,
  treeActionsClasses,
  treeBleed,
  treeCheckClasses,
  treeDocumentLocale as documentLocale,
  treeHiddenByCollapse,
  treeItemRowClasses,
  treeDrawnRowHeight,
  treePageSize,
  treeRowHeight,
  treeRangeIds,
  treeRowBoxClasses,
  treeRowIndent,
  treeScrollToShow,
  treeSectionLabel as recipeSectionLabel,
  treeSectionRowClasses,
  treeToggledSelection,
  treeTypeAheadTarget,
  treeUnboundedWarning,
  treeVirtualIndices,
  treeVirtualOffsets,
  type TreeVisibleItem,
} from "../../recipes/tree";
import { zoomOf } from "../../recipes/kiosk";

export type TreeDensity = "default" | "compact";
export type TreeActivationMode = "select" | "toggle" | "select-toggle";
/** One selected row, or a set of them with ranges (GAP-151). */
export type TreeSelectionMode = "single" | "multiple";
/** Where a row's meta goes: after the name, or on a line under it (GAP-107). */
export type TreeMetaPlacement = "inline" | "below";
/** When a row's actions are drawn: see `TreeProps.actionsVisibility`. */
export type TreeActionsVisibility = "auto" | "always";
/**
 * How a checkable tree's checks on a row and the rows under it go together
 * (GAP-277). `"exclusive"`: a row and the rows above or below it are never
 * checked together, so checking a row clears its ancestors' and its
 * descendants' checks. `"independent"`: every row's check is its own.
 */
export type TreeCheckRule = "exclusive" | "independent";
/** Where a row's disclosure goes: before its name, or at its end (GAP-277). */
export type TreeDisclosurePosition = "start" | "end";
/**
 * How a row's selected and hover fills are drawn (GAP-217, decision 196):
 * `"inset"`, a pill with the control's corners inside the row, as a
 * navigation tree has them; `"band"`, a band with no corners across the
 * tree's full width, as the Dashboard's Map Content tree draws them.
 */
export type TreeRowFill = "inset" | "band";
/**
 * A checkable row's check (GAP-279): checked, not, or `"mixed"`, a parent
 * some but not all of whose rows are checked.
 */
export type TreeItemChecked = boolean | "mixed";

export interface TreeItemRenderContext {
  item: TreeItem;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
  selected: boolean;
  /** Whether a checkable tree's row is checked (GAP-277); false otherwise. */
  checked: boolean;
  /**
   * Whether a checkable row is mixed (GAP-279, decision 211): under
   * `checkRule="independent"`, a parent some but not all of whose enabled
   * rows are checked. A mixed row is not `checked`.
   */
  mixed: boolean;
  focused: boolean;
  disabled: boolean;
  toggle: (force?: boolean) => void;
  select: () => void;
}

export type TreeItemSlot =
  | React.ReactNode
  | ((context: TreeItemRenderContext) => React.ReactNode);

export interface TreeItem {
  id: string;
  name: React.ReactNode;
  children?: TreeItem[];
  disabled?: boolean;
  /**
   * In a `checkable` tree, a row whose check cannot be changed, but which
   * opens and takes focus as any row does (GAP-533): a client that already
   * has a role, whose sites can still be checked. Its box is drawn disabled
   * and the row is `aria-disabled`, with its `aria-checked` as the app has
   * it. A press, Space and Enter open and close it instead, and neither a
   * parent's mixed state nor the checking of its rows counts it. Say why in
   * its `meta`. `disabled` closes the whole row.
   */
  checkDisabled?: boolean;
  /**
   * A section heading (GAP-151): its name and count drawn as a heading over
   * its `children`, which are the section's items, at the section's own depth.
   * A section is always open, and is never focused, selected or counted as a
   * row; its items are a set of their own, in a group named by it.
   */
  section?: boolean;
  /**
   * The item's words, for type-ahead and a section's group name, where
   * `name` is not plain text.
   */
  textValue?: string;
  icon?: TreeItemSlot;
  count?: TreeItemSlot;
  meta?: TreeItemSlot;
  actions?: TreeItemSlot;
  className?: string;
}

export interface TreeProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "onSelect"
> {
  data?: TreeItem[];
  children?: React.ReactNode;
  ariaLabel?: string;
  density?: TreeDensity;
  /**
   * A stroke under every row and an open parent row on a surface of its own
   * (GAP-201): a list of records, as Pointr Cloud's Map Content tree draws
   * its buildings and levels, rather than a navigation tree. The stroke sits
   * under the row, so a divided row is a pixel taller; the hover and
   * selected fills keep their corners, inside the stroke and over the
   * surface, and the focus ring is drawn inside the row. A selected row's
   * stroke is drawn in no colour (decision 207): its fill is the stroke's
   * own colour in dark. Rows composed as children take it from here too.
   */
  divided?: boolean;
  /**
   * How far a divided row's stroke and an open row's surface reach past the
   * tree on each side, so they run to the panel's edges while the rows stay
   * where they are: the panel's own inline padding, 16 in a
   * `Container inset="panel"`. A number is pixels. 0 by default, the tree's
   * own edges.
   */
  bleed?: number | string;
  /**
   * How the selected and hover fills are drawn (GAP-217, decision 196):
   * `"inset"` (the default), a pill with the control's corners inside the
   * row, for a navigation tree; `"band"`, a band with no corners that runs
   * the tree's full width, and its `bleed` past it, for a list of records
   * such as the Dashboard's Map Content tree. Selected is the hover fill at
   * full strength and hover is half of it (decision 173), as inset. With
   * `divided`, a selected band has a mark at its start too, so it is told
   * from an open row (GAP-329). Rows composed as children take it from here
   * too.
   */
  rowFill?: TreeRowFill;
  indent?: number;
  activationMode?: TreeActivationMode;
  /**
   * `"multiple"` holds a set of rows (GAP-151): a click selects one row,
   * Ctrl or Cmd with a click adds or takes away a row, and Shift with a click
   * selects the rows from the last one chosen; Shift with the arrows, Home
   * and End selects as focus moves, Space adds or takes away the focused row
   * and Ctrl or Cmd+A selects every row. Ranges pass over disabled rows and
   * section headings. `"single"`, the default, is one `selectedId`.
   */
  selectionMode?: TreeSelectionMode;
  /** The selected rows of a `"multiple"` tree, controlled. */
  selectedIds?: string[];
  /** The rows a `"multiple"` tree starts with selected. */
  defaultSelectedIds?: string[];
  /** Every change to a `"multiple"` tree's selected rows. */
  onSelectedIdsChange?: (ids: string[]) => void;
  /**
   * A checkbox on every row (GAP-277): the tree is a set of rows, as
   * `selectionMode="multiple"` is, held in `selectedIds` (or
   * `defaultSelectedIds`) and `onSelectedIdsChange`, and each row's check is
   * its `aria-checked`, with no `aria-selected`. A click on a row, Space or
   * Enter checks or clears it; the disclosure, and the Right and Left
   * arrows, open and close it. Shift ranges and Ctrl or Cmd+A do not apply,
   * and closing a parent leaves its rows' checks as they are.
   */
  checkable?: boolean;
  /**
   * How a row's check and the checks above and below it go together:
   * `"exclusive"` (the default) clears a row's ancestors and descendants
   * when it is checked, so a client and its sites are never checked
   * together; `"independent"` leaves every other row as it is, but a parent
   * some but not all of whose enabled rows are checked is drawn mixed and
   * is `aria-checked="mixed"` (GAP-279, decision 211). Checking a mixed
   * parent checks it and all its enabled rows; clearing a checked parent
   * clears them; checking a parent that is not mixed checks it alone.
   */
  checkRule?: TreeCheckRule;
  /**
   * Where each row's disclosure goes: `"start"`, before its name (the
   * default), or `"end"`, at the row's end, after its meta and actions
   * (GAP-277). Rows composed as children take it from here too.
   */
  disclosurePosition?: TreeDisclosurePosition;
  /**
   * Where each row's meta goes: `"inline"`, after the name (the default), or
   * `"below"`, on a line of its own under it, so the name keeps the row's
   * width (GAP-107). Rows composed as children take it from here too.
   */
  metaPlacement?: TreeMetaPlacement;
  /**
   * When each row's actions are drawn: `"auto"`, the default, while the row
   * is under a pointer, holds the focus or is selected; `"always"`, at rest
   * too, so an action nobody hovers over is still seen (GAP-608). Rows
   * composed as children take it from here too.
   */
  actionsVisibility?: TreeActionsVisibility;
  /**
   * Draws only the rows in view (GAP-151), for a tree of thousands: the Tree
   * scrolls itself, so give it a height. The focused row is always drawn, and
   * every row's level, place in its set and type-ahead come from `data`, so
   * the keyboard and a screen reader reach rows out of view.
   */
  virtualized?: boolean;
  /** Rows drawn past each edge of the view when `virtualized`: 8 by default. */
  overscan?: number;
  /**
   * A right click, or the keyboard's menu key, on a row: the row takes focus
   * and, if it is not selected, the selection, then this runs. Wrap the Tree
   * in a `ContextMenuTrigger` for the menu itself (GAP-155).
   */
  onItemContextMenu?: (item: TreeItem, event: React.MouseEvent) => void;
  /**
   * The locale a section's count is written in for a screen reader ("POI,
   * 3,257"). Without it, the page's `lang`, read once the tree has mounted;
   * until then, and on a server render, en-US, so a server and its client
   * write the same words and hydration never disagrees.
   */
  locale?: string;
  /**
   * The element that scrolls a `virtualized` tree: a box inside the tree,
   * which `ref` is not. Use it to read or set the scroll position. Without
   * `virtualized` the tree does not scroll itself, and this stays null.
   */
  scrollerRef?: React.Ref<HTMLDivElement>;
  defaultExpandedIds?: string[];
  expandedIds?: string[];
  onExpandedChange?: (ids: string[]) => void;
  defaultSelectedId?: string;
  selectedId?: string;
  onSelectionChange?: (item: TreeItem) => void;
  renderIcon?: (context: TreeItemRenderContext) => React.ReactNode;
  renderMeta?: (context: TreeItemRenderContext) => React.ReactNode;
  renderActions?: (context: TreeItemRenderContext) => React.ReactNode;
}

export interface TreeItemRowProps extends React.HTMLAttributes<HTMLDivElement> {
  name: React.ReactNode;
  actions?: React.ReactNode;
  /** As Tree's `actionsVisibility`, which the row takes when left out. */
  actionsVisibility?: TreeActionsVisibility;
  count?: React.ReactNode;
  density?: TreeDensity;
  /** How deep the row is, 0 at the top: its indent, and its `aria-level`, one more. */
  depth?: number;
  /** Draws the row in the disabled grey, and is its `aria-disabled`. */
  disabled?: boolean;
  /**
   * As Tree's `divided`: a stroke under the row, and an open parent row on a
   * surface, both reaching the Tree's `bleed` past it. Defaults to the
   * Tree's.
   */
  divided?: boolean;
  /**
   * As Tree's `rowFill`: `"band"` draws the selected and hover fills as a
   * band with no corners across the row's full width and the Tree's `bleed`
   * (GAP-217). Defaults to the Tree's, else `"inset"`.
   */
  rowFill?: TreeRowFill;
  /** Whether a row with children shows them: its `aria-expanded`. */
  expanded?: boolean;
  /**
   * As Tree's `metaPlacement`: `"below"` draws `meta` on a line under the
   * name (GAP-107). Defaults to the Tree's, else `"inline"`.
   */
  metaPlacement?: TreeMetaPlacement;
  focusVisible?: boolean;
  /** Draws the disclosure, and gives the row `aria-expanded`. */
  hasChildren?: boolean;
  /**
   * A checkbox before the row's icon, and the row's `aria-checked`
   * (GAP-277): given, the row is a checkable tree's and has no
   * `aria-selected`. The box is drawn for the eye; the row is what a
   * screen reader hears as checked. `"mixed"` draws Checkbox's mixed mark
   * and is `aria-checked="mixed"` (GAP-279).
   */
  checked?: TreeItemChecked;
  /**
   * With `checked`: the check cannot be changed, though the row opens
   * (GAP-533). Draws the box disabled and the rest of the row as it is, and
   * is the row's `aria-disabled`.
   */
  checkDisabled?: boolean;
  /**
   * As Tree's `disclosurePosition`: `"end"` draws the disclosure at the
   * row's end. Defaults to the Tree's, else `"start"`.
   */
  disclosurePosition?: TreeDisclosurePosition;
  icon?: React.ReactNode;
  indent?: number;
  meta?: React.ReactNode;
  onDisclosureClick?: (event: React.MouseEvent<HTMLSpanElement>) => void;
  /** Its `aria-selected`, and the selected fill. */
  selected?: boolean;
}

export interface TreeSectionRowProps extends React.HTMLAttributes<HTMLDivElement> {
  name: React.ReactNode;
  count?: React.ReactNode;
  density?: TreeDensity;
  /** The depth of the items it heads: its indent. */
  depth?: number;
  indent?: number;
}

type VisibleTreeItem = TreeVisibleItem<TreeItem>;

// A layout effect in the browser, an effect on a server render.
const useTreeLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/** A Tree's `divided`, for the rows composed in it as children. */
const TreeDividedContext = React.createContext(false);
/** A Tree's `rowFill`, for the rows composed in it as children. */
const TreeRowFillContext = React.createContext<TreeRowFill | undefined>(
  undefined,
);
/**
 * The locale a Tree writes its counts in: its `locale`, else the page's
 * `lang` after mount; en-US on a server render, the first client render and
 * a row outside a Tree.
 */
const TreeLocaleContext = React.createContext("en-US");
/**
 * Whether the rows are in a virtualised Tree, which scrolls itself and so
 * clips whatever reaches past it: their focus ring is drawn inside them.
 */
const TreeScrollerContext = React.createContext(false);
/** A Tree's `metaPlacement`, for the rows composed in it as children. */
const TreeMetaPlacementContext = React.createContext<
  TreeMetaPlacement | undefined
>(undefined);
/** A Tree's `actionsVisibility`, for its rows and those composed in it. */
const TreeActionsVisibilityContext =
  React.createContext<TreeActionsVisibility>("auto");
/** A Tree's `disclosurePosition`, for the rows composed in it as children. */
const TreeDisclosurePositionContext = React.createContext<
  TreeDisclosurePosition | undefined
>(undefined);

/**
 * A section's group name: its words and its count, "POI, 3,257", so a
 * screen reader hears the count the heading shows.
 */
const treeSectionLabel = (
  item: TreeItem,
  depth: number,
  locale: string | undefined,
) =>
  // A count given as a slot is read for what it returns; a number is
  // written in the tree's locale, a string as it is, anything else not read.
  recipeSectionLabel(
    item,
    typeof item.count === "function"
      ? item.count(sectionContext(item, depth))
      : item.count,
    locale,
  );

/** A count as drawn: a number grouped in the tree's locale, else as given. */
const useTreeCount = (count: React.ReactNode) => {
  const locale = React.useContext(TreeLocaleContext);
  return typeof count === "number" ? formatTreeCount(count, locale) : count;
};

/** What a section's slots are given: it is open, and never selected. */
const sectionContext = (
  item: TreeItem,
  depth: number,
): TreeItemRenderContext => ({
  item,
  depth,
  hasChildren: Boolean(item.children?.length),
  expanded: true,
  selected: false,
  checked: false,
  mixed: false,
  focused: false,
  disabled: Boolean(item.disabled),
  toggle: () => undefined,
  select: () => undefined,
});

const Tree = React.forwardRef<HTMLDivElement, TreeProps>(
  (
    {
      ariaLabel = "Tree",
      activationMode = "select-toggle",
      children,
      className,
      data = [],
      density = "default",
      divided,
      bleed,
      rowFill,
      defaultExpandedIds = [],
      expandedIds,
      indent = 20,
      onExpandedChange,
      defaultSelectedId,
      selectedId,
      onSelectionChange,
      selectionMode = "single",
      selectedIds,
      defaultSelectedIds,
      onSelectedIdsChange,
      checkable = false,
      checkRule = "exclusive",
      disclosurePosition,
      metaPlacement,
      actionsVisibility = "auto",
      virtualized = false,
      overscan = 8,
      onItemContextMenu,
      locale,
      scrollerRef: scrollerRefProp,
      renderIcon,
      renderMeta,
      renderActions,
      ...props
    },
    ref,
  ) => {
    // A checkable tree's checks are a multiple tree's set (GAP-277).
    const multiple = selectionMode === "multiple" || checkable;
    const [internalExpandedIds, setInternalExpandedIds] = React.useState(
      () => new Set(defaultExpandedIds),
    );
    const [internalSelectedId, setInternalSelectedId] =
      React.useState(defaultSelectedId);
    const [internalSelectedIds, setInternalSelectedIds] = React.useState(
      () => new Set(defaultSelectedIds),
    );
    const [focusedId, setFocusedId] = React.useState(
      () =>
        (multiple ? defaultSelectedIds?.[0] : defaultSelectedId) ??
        findFirstEnabledTreeItemId(data),
    );
    const itemRefs = React.useRef(new Map<string, HTMLDivElement>());
    const expandedSet = React.useMemo(
      () => new Set(expandedIds ?? Array.from(internalExpandedIds)),
      [expandedIds, internalExpandedIds],
    );
    const currentSelectedId = selectedId ?? internalSelectedId;
    const selectedSet = React.useMemo(
      () =>
        multiple
          ? new Set(selectedIds ?? Array.from(internalSelectedIds))
          : new Set(currentSelectedId === undefined ? [] : [currentSelectedId]),
      [multiple, selectedIds, internalSelectedIds, currentSelectedId],
    );
    const visibleItems = React.useMemo(
      () => flattenTreeItems(data, expandedSet),
      [data, expandedSet],
    );
    const visibleById = React.useMemo(
      () => new Map(visibleItems.map((visible) => [visible.item.id, visible])),
      [visibleItems],
    );
    // Where a range starts: the row last chosen, or moved to without Shift.
    const anchorId = React.useRef<string | undefined>(focusedId);
    // What has been typed for type-ahead, and when it is forgotten.
    const typeahead = React.useRef({ text: "", timer: 0 });
    const pendingFocusId = React.useRef<string | undefined>();
    const scrollerRef = React.useRef<HTMLDivElement | null>(null);
    // The page's language, read after mount: a server has none to read, so
    // its render and the client's first are both en-US.
    const [pageLocale, setPageLocale] = React.useState(RENDER_LOCALE);
    React.useEffect(() => {
      const lang = documentLocale();
      if (lang) setPageLocale(lang);
    }, []);
    const setScrollerRef = React.useCallback(
      (node: HTMLDivElement | null) => {
        scrollerRef.current = node;
        if (typeof scrollerRefProp === "function") scrollerRefProp(node);
        else if (scrollerRefProp)
          (
            scrollerRefProp as React.MutableRefObject<HTMLDivElement | null>
          ).current = node;
      },
      [scrollerRefProp],
    );

    const setExpandedSet = React.useCallback(
      (next: Set<string>) => {
        if (expandedIds === undefined) {
          setInternalExpandedIds(next);
        }
        onExpandedChange?.(Array.from(next));
      },
      [expandedIds, onExpandedChange],
    );

    // The selection as last set, so two changes in one event (select, then
    // collapse) build on each other rather than on the render's.
    const latestSelected = React.useRef(selectedSet);
    latestSelected.current = selectedSet;

    const setSelectedSet = React.useCallback(
      (next: Set<string>) => {
        latestSelected.current = next;
        if (selectedIds === undefined) setInternalSelectedIds(next);
        onSelectedIdsChange?.(Array.from(next));
      },
      [onSelectedIdsChange, selectedIds],
    );

    const toggleExpanded = React.useCallback(
      (item: TreeItem, force?: boolean) => {
        if (!item.children?.length || item.disabled || item.section) return;

        const next = new Set(expandedSet);
        const shouldExpand = force ?? !next.has(item.id);

        if (shouldExpand) {
          next.add(item.id);
        } else {
          next.delete(item.id);
        }

        setExpandedSet(next);
      },
      [expandedSet, setExpandedSet],
    );

    // A multiple tree lets go of the rows a collapse hides, in one change,
    // once the collapse has taken effect: from the expanded set the tree
    // draws, so a controlled `expandedIds` that keeps a row open keeps its
    // rows selected. A single tree keeps its one row, which a product's
    // editor shows, wherever it is.
    const drawnExpanded = React.useRef(expandedSet);
    React.useEffect(() => {
      const before = drawnExpanded.current;
      drawnExpanded.current = expandedSet;
      // A checkable tree keeps its checks through a collapse (GAP-277).
      if (!multiple || checkable || before === expandedSet) return;
      if (Array.from(before).every((id) => expandedSet.has(id))) return;
      // A row still drawn (under another open path) is not hidden.
      const hidden = treeHiddenByCollapse(
        data,
        before,
        expandedSet,
        visibleById.keys(),
      );
      const current = latestSelected.current;
      if (Array.from(current).some((id) => hidden.has(id))) {
        setSelectedSet(
          new Set(Array.from(current).filter((id) => !hidden.has(id))),
        );
      }
      if (anchorId.current && hidden.has(anchorId.current))
        anchorId.current = undefined;
      // Runs when the drawn expanded set changes, and only then.
    }, [expandedSet]);

    const selectItem = React.useCallback(
      (item: TreeItem) => {
        if (item.disabled || item.section || (checkable && item.checkDisabled))
          return;

        anchorId.current = item.id;
        if (multiple) {
          setSelectedSet(new Set([item.id]));
        } else if (selectedId === undefined) {
          setInternalSelectedId(item.id);
        }
        onSelectionChange?.(item);
      },
      [checkable, multiple, onSelectionChange, selectedId, setSelectedSet],
    );

    /** The enabled rows from the anchor to `toId`, in the order drawn. */
    const rangeIds = React.useCallback(
      (toId: string) => treeRangeIds(visibleItems, anchorId.current, toId),
      [visibleItems],
    );

    const selectRange = React.useCallback(
      (toId: string, add = false) => {
        const next = new Set(add ? selectedSet : []);
        for (const id of rangeIds(toId)) next.add(id);
        setSelectedSet(next);
      },
      [rangeIds, selectedSet, setSelectedSet],
    );

    // GAP-279 (decision 211): under the independent rule, the parents some
    // but not all of whose enabled rows are checked, open or not.
    const mixedSet = React.useMemo(
      () =>
        checkable && checkRule === "independent"
          ? collectMixedIds(data, selectedSet)
          : EMPTY_IDS,
      [checkable, checkRule, data, selectedSet],
    );

    const toggleSelected = React.useCallback(
      (item: TreeItem) => {
        // GAP-533: what would check a row opens one that cannot be checked.
        if (checkable && item.checkDisabled) {
          toggleExpanded(item);
          return;
        }
        anchorId.current = item.id;
        setSelectedSet(
          treeToggledSelection({
            selected: selectedSet,
            item,
            data,
            checkable,
            checkRule,
            mixed: mixedSet,
          }),
        );
      },
      [
        checkable,
        checkRule,
        data,
        mixedSet,
        selectedSet,
        setSelectedSet,
        toggleExpanded,
      ],
    );

    // ---- Virtualisation (GAP-151) ----------------------------------------
    // Each row's height: measured once drawn, else estimated from what it
    // shows and what a drawn row's least is. The offsets are their running
    // sum, so a row out of view still has its place.
    const measuredHeights = React.useRef(new Map<string, number>());
    const rowHeight = React.useRef(treeRowHeight(density === "compact"));
    const [measureVersion, bumpMeasureVersion] = React.useReducer(
      (version: number) => version + 1,
      0,
    );
    const [scrollTop, setScrollTop] = React.useState(0);
    const [viewportHeight, setViewportHeight] = React.useState(0);
    const offsets = React.useMemo(() => {
      if (!virtualized) return [];
      return treeVirtualOffsets(visibleItems, measuredHeights.current, {
        compact: density === "compact",
        rowHeight: rowHeight.current,
        divided,
        metaBelow: metaPlacement === "below",
        renderMeta: renderMeta !== undefined,
      });
      // measureVersion: a new measurement moves the offsets.
    }, [
      virtualized,
      visibleItems,
      density,
      divided,
      metaPlacement,
      renderMeta,
      measureVersion,
    ]);

    const scrollRowIntoView = React.useCallback(
      (id: string) => {
        const scroller = scrollerRef.current;
        if (!virtualized || !scroller) return;
        const index = visibleItems.findIndex(
          (visible) => visible.item.id === id,
        );
        if (index < 0) return;
        const top = offsets[index];
        const bottom = offsets[index + 1];
        const view = scroller.clientHeight || viewportHeight;
        const next = treeScrollToShow(scroller.scrollTop, top, bottom, view);
        if (next !== scroller.scrollTop) {
          scroller.scrollTop = next;
          setScrollTop(next);
        }
      },
      [offsets, viewportHeight, virtualized, visibleItems],
    );

    const focusItem = React.useCallback(
      (id: string) => {
        setFocusedId(id);
        scrollRowIntoView(id);
        const node = itemRefs.current.get(id);
        if (node) node.focus();
        // Out of view, the row is drawn in the next commit: focus it then.
        else pendingFocusId.current = id;
      },
      [scrollRowIntoView],
    );

    useTreeLayoutEffect(() => {
      const id = pendingFocusId.current;
      if (id === undefined) return;
      const node = itemRefs.current.get(id);
      if (node) {
        pendingFocusId.current = undefined;
        node.focus();
      }
    });

    const activateItem = React.useCallback(
      (item: TreeItem, event?: React.MouseEvent) => {
        if (item.disabled || item.section) return;

        // A checkable row's click checks or clears it; its disclosure opens
        // it (GAP-277).
        if (checkable) {
          setFocusedId(item.id);
          toggleSelected(item);
          return;
        }

        if (
          multiple &&
          event &&
          (event.shiftKey || event.ctrlKey || event.metaKey)
        ) {
          setFocusedId(item.id);
          if (event.shiftKey)
            selectRange(item.id, event.ctrlKey || event.metaKey);
          else toggleSelected(item);
          return;
        }

        if (activationMode === "select" || activationMode === "select-toggle") {
          selectItem(item);
        }

        if (
          (activationMode === "toggle" || activationMode === "select-toggle") &&
          item.children?.length
        ) {
          toggleExpanded(item);
        }
      },
      [
        activationMode,
        checkable,
        multiple,
        selectItem,
        selectRange,
        toggleExpanded,
        toggleSelected,
      ],
    );

    const handleItemContextMenu = React.useCallback(
      (item: TreeItem, event: React.MouseEvent) => {
        if (!onItemContextMenu || item.disabled || item.section) return;
        // A checkable tree's menu leaves its checks as they are.
        if (!checkable && !selectedSet.has(item.id)) selectItem(item);
        setFocusedId(item.id);
        onItemContextMenu(item, event);
      },
      [checkable, onItemContextMenu, selectItem, selectedSet],
    );

    /** Type-ahead: the next row whose words start with what was typed. */
    const typeAhead = React.useCallback(
      (item: TreeItem, key: string): boolean => {
        const target = treeTypeAheadTarget(
          typeahead.current,
          visibleItems,
          item.id,
          key,
        );
        if (target === undefined) return false;
        focusItem(target);
        anchorId.current = target;
        return true;
      },
      [focusItem, visibleItems],
    );

    const handleItemKeyDown = React.useCallback(
      (item: TreeItem, event: React.KeyboardEvent<HTMLDivElement>) => {
        if (item.disabled) return;

        const currentIndex = visibleItems.findIndex(
          (visible) => visible.item.id === item.id,
        );
        const enabledItems = visibleItems.filter(isEnabledRow);
        const currentEnabledIndex = enabledItems.findIndex(
          (visible) => visible.item.id === item.id,
        );
        const hasChildren = Boolean(item.children?.length);
        const isOpen = expandedSet.has(item.id);
        const command = event.ctrlKey || event.metaKey;
        const extend = multiple && !checkable && event.shiftKey;
        // Focus moves to `id`: with Shift in a multiple tree, the range from
        // the anchor goes with it; without, the anchor does.
        const moveTo = (id: string | undefined) => {
          if (!id) return;
          focusItem(id);
          if (extend) selectRange(id);
          else anchorId.current = id;
        };

        if (
          multiple &&
          !checkable &&
          command &&
          !event.altKey &&
          event.key.toLowerCase() === "a"
        ) {
          event.preventDefault();
          setSelectedSet(
            new Set(enabledItems.map((visible) => visible.item.id)),
          );
          return;
        }

        // Type-ahead is the tree's, after the product's own onKeyDown: a
        // Space while a word is being typed is part of it.
        if (event.key === " " && typeahead.current.text !== "") return;

        // `*` opens every row beside this one that has rows of its own.
        if (event.key === "*" && !command && !event.altKey) {
          event.preventDefault();
          const here = visibleItems[currentIndex];
          const next = new Set(expandedSet);
          for (const visible of visibleItems) {
            if (
              isEnabledRow(visible) &&
              visible.parentId === here.parentId &&
              visible.depth === here.depth &&
              visible.item.children?.length
            )
              next.add(visible.item.id);
          }
          if (next.size !== expandedSet.size) setExpandedSet(next);
          return;
        }

        // A page of rows: as many as the view holds, less one to keep.
        if (event.key === "PageDown" || event.key === "PageUp") {
          event.preventDefault();
          const view = virtualized
            ? scrollerRef.current?.clientHeight || viewportHeight || 400
            : typeof window === "undefined"
              ? 400
              : window.innerHeight / zoomOf(event.currentTarget);
          // One rule on every platform: the rows that fit the view, less
          // one, at a row's height and a divided row's stroke.
          const [row] = itemRefs.current.values();
          const page = treePageSize(
            view,
            treeDrawnRowHeight(row, density === "compact"),
            divided,
          );
          const target =
            event.key === "PageDown"
              ? Math.min(enabledItems.length - 1, currentEnabledIndex + page)
              : Math.max(0, currentEnabledIndex - page);
          moveTo(enabledItems[target]?.item.id);
          return;
        }

        // A checkable row: Space and Enter check or clear it (GAP-277).
        if (checkable && (event.key === " " || event.key === "Enter")) {
          event.preventDefault();
          toggleSelected(item);
          return;
        }

        if (event.key === " " && multiple) {
          event.preventDefault();
          if (event.shiftKey) selectRange(item.id);
          else toggleSelected(item);
          return;
        }

        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          activateItem(item);
          return;
        }

        if (event.key === "ArrowDown") {
          event.preventDefault();
          moveTo(enabledItems[currentEnabledIndex + 1]?.item.id);
          return;
        }

        if (event.key === "ArrowUp") {
          event.preventDefault();
          moveTo(enabledItems[currentEnabledIndex - 1]?.item.id);
          return;
        }

        if (event.key === "Home") {
          event.preventDefault();
          moveTo(enabledItems[0]?.item.id);
          return;
        }

        if (event.key === "End") {
          event.preventDefault();
          moveTo(enabledItems[enabledItems.length - 1]?.item.id);
          return;
        }

        if (event.key === "ArrowRight" && hasChildren) {
          event.preventDefault();
          if (!isOpen) {
            toggleExpanded(item, true);
          } else {
            // Its first child: past a section's heading, if it opens with one.
            const depth = visibleItems[currentIndex].depth;
            for (const next of visibleItems.slice(currentIndex + 1)) {
              if (next.depth <= depth && !next.section) break;
              if (next.section) continue;
              if (next.depth > depth) moveTo(next.item.id);
              break;
            }
          }
          return;
        }

        if (event.key === "ArrowLeft") {
          event.preventDefault();
          if (hasChildren && isOpen) {
            toggleExpanded(item, false);
            return;
          }

          const parentId = visibleItems[currentIndex]?.parentId;
          if (parentId) moveTo(parentId);
        }
      },
      [
        activateItem,
        checkable,
        density,
        divided,
        expandedSet,
        focusItem,
        multiple,
        selectRange,
        setExpandedSet,
        setSelectedSet,
        toggleExpanded,
        toggleSelected,
        viewportHeight,
        virtualized,
        visibleItems,
      ],
    );

    React.useEffect(() => {
      const state = typeahead.current;
      return () => window.clearTimeout(state.timer);
    }, []);

    // The tab stop moves off an item that is no longer drawn, or can no
    // longer be used, in the render that says so, so every commit has one
    // (GAP-231): to the chosen item if it is drawn and enabled, else the
    // first enabled one.
    const isTabStop = (id: string | undefined) =>
      id !== undefined &&
      Boolean(visibleById.get(id) && isEnabledRow(visibleById.get(id)!));
    if (!isTabStop(focusedId)) {
      const chosen = multiple
        ? visibleItems.find(
            (visible) =>
              isEnabledRow(visible) && selectedSet.has(visible.item.id),
          )?.item.id
        : currentSelectedId;
      const nextFocusedId = isTabStop(chosen)
        ? chosen
        : visibleItems.find(isEnabledRow)?.item.id;
      if (nextFocusedId !== focusedId) setFocusedId(nextFocusedId);
    }

    // Virtualised, the rows in view, measured after each commit, and the
    // view's own height.
    const rowBoxes = React.useRef(new Map<string, HTMLElement>());
    const warnedUnbounded = React.useRef(false);
    useTreeLayoutEffect(() => {
      if (!virtualized) return;
      const scroller = scrollerRef.current;
      if (scroller && scroller.clientHeight !== viewportHeight) {
        setViewportHeight(scroller.clientHeight);
      }
      const [row] = itemRefs.current.values();
      const least = treeDrawnRowHeight(row, density === "compact");
      let changed = rowHeight.current !== least;
      rowHeight.current = least;
      rowBoxes.current.forEach((box, id) => {
        const height = box.offsetHeight;
        // 0 is a box with no layout (hidden, or a test's DOM): keep the
        // estimate.
        if (height > 0 && measuredHeights.current.get(id) !== height) {
          measuredHeights.current.set(id, height);
          changed = true;
        }
      });
      if (changed) bumpMeasureVersion();
      // With no height to hold it, the tree is as tall as its rows and draws
      // every one: say so once, in development.
      if (
        process.env.NODE_ENV !== "production" &&
        scroller &&
        !warnedUnbounded.current &&
        visibleItems.length > UNBOUNDED_WARNING_ROWS &&
        scroller.clientHeight > 0 &&
        scroller.clientHeight >= scroller.scrollHeight
      ) {
        warnedUnbounded.current = true;
        console.warn(treeUnboundedWarning(visibleItems.length));
      }
    });
    React.useEffect(() => {
      const scroller = scrollerRef.current;
      if (!virtualized || !scroller || typeof ResizeObserver === "undefined")
        return;
      const observer = new ResizeObserver(() =>
        setViewportHeight(scroller.clientHeight),
      );
      observer.observe(scroller);
      return () => observer.disconnect();
    }, [virtualized]);

    const [rootNode, setRootNode] = React.useState<HTMLDivElement | null>(null);
    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        setRootNode(node);
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );
    // A tree that scrolls itself, by the product's height and overflow and
    // not `virtualized`, is the box that clips its rows: the strokes and
    // band fills reaching the bleed past it scrolled it sideways by the
    // bleed (GAP-201). Its rows take no bleed then, as a scroller would clip
    // them at its edges anyway. A virtualized tree's scroller takes the
    // bleed, and a tree in a scrolling panel reaches into the panel's padding.
    const [scrollsItself, setScrollsItself] = React.useState(false);
    const scrollStyle = props.style;
    useTreeLayoutEffect(() => {
      setScrollsItself(
        !!rootNode &&
          !virtualized &&
          bleed !== undefined &&
          /auto|scroll/.test(getComputedStyle(rootNode).overflowY),
      );
    }, [rootNode, virtualized, bleed, className, scrollStyle]);

    const nodeProps: TreeNodeSharedProps = {
      checkable,
      density,
      locale: locale ?? pageLocale,
      divided,
      expandedSet,
      mixedSet,
      focusedId,
      indent,
      itemRefs,
      metaPlacement,
      selectedSet,
      visibleById,
      onActivate: activateItem,
      onContextMenu: onItemContextMenu ? handleItemContextMenu : undefined,
      onFocusItem: setFocusedId,
      onKeyDown: handleItemKeyDown,
      onSelect: selectItem,
      onToggle: toggleExpanded,
      renderActions,
      renderIcon,
      renderMeta,
    };

    let content: React.ReactNode;
    if (children !== undefined && children !== null) {
      content = children;
    } else if (virtualized) {
      content = renderVirtualRows({
        visibleItems,
        visibleById,
        offsets,
        scrollTop,
        viewportHeight,
        overscan,
        focusedId,
        rowBoxes,
        nodeProps,
      });
    } else {
      content = data.map((item) => (
        <TreeNode key={item.id} item={item} depth={0} {...nodeProps} />
      ));
    }

    return (
      <div
        ref={setRefs}
        role="tree"
        aria-label={ariaLabel}
        aria-multiselectable={multiple || undefined}
        data-virtualized={virtualized || undefined}
        className={cn(
          TREE_CLASS,
          virtualized && TREE_VIRTUALIZED_CLASS,
          className,
        )}
        {...props}
        onKeyDown={(event) => {
          props.onKeyDown?.(event);
          if (event.defaultPrevented) return;
          // Type-ahead, on a row of this tree's own: a printable key with no
          // Ctrl, Cmd or Alt, never + - or *, which a tree's keys may mean.
          const target = event.target as HTMLElement;
          const id = target.getAttribute?.("data-tree-id");
          const visible = id === null ? undefined : visibleById.get(id);
          if (
            !visible ||
            !isEnabledRow(visible) ||
            !isTreeTypeAheadKey(event, typeahead.current.text)
          )
            return;
          // A Space inside a word is always the word's, so the page under
          // it never scrolls, whether or not focus moves.
          if (typeAhead(visible.item, event.key) || event.key === " ")
            event.preventDefault();
        }}
        onScroll={virtualized ? undefined : props.onScroll}
        style={
          bleed === undefined
            ? props.style
            : ({
                "--kozmos-tree-bleed": treeBleed(bleed, scrollsItself),
                ...props.style,
              } as React.CSSProperties)
        }
      >
        <TreeActionsVisibilityContext.Provider value={actionsVisibility}>
          <TreeDividedContext.Provider value={!!divided}>
            <TreeRowFillContext.Provider value={rowFill}>
              <TreeMetaPlacementContext.Provider value={metaPlacement}>
                <TreeDisclosurePositionContext.Provider
                  value={disclosurePosition}
                >
                  <TreeScrollerContext.Provider value={virtualized}>
                    <TreeLocaleContext.Provider value={locale ?? pageLocale}>
                      {virtualized ? (
                        // The scroller is inside the tree, so the product's width,
                        // margin and height classes stay the tree's own. A scroller
                        // clips what reaches past it: divided with a bleed, this one
                        // reaches the bleed past the tree on each side, and keeps the
                        // rows in place inside its padding, where each stroke meets
                        // its edges with no sideways scroll.
                        // Out of the Tab order: Firefox makes a scroll box a Tab
                        // stop of its own, before the rows, and its End then
                        // scrolled the box, not the tree (GAP-312). The rows
                        // hold the tree's one stop and scroll it themselves.
                        // Focusable, a bare box inside a tree is a child no
                        // tree may own (axe's aria-required-children): it is
                        // the group its rows sit in, which each row's own
                        // aria-level, aria-setsize and aria-posinset leave as
                        // they are.
                        <div
                          ref={setScrollerRef}
                          data-tree-scroller=""
                          role="group"
                          tabIndex={-1}
                          className={TREE_SCROLLER_CLASS}
                          style={
                            (divided || rowFill === "band") &&
                            bleed !== undefined
                              ? TREE_SCROLLER_BLEED_STYLE
                              : undefined
                          }
                          onScroll={(event) => {
                            setScrollTop(event.currentTarget.scrollTop);
                            props.onScroll?.(event);
                          }}
                        >
                          {content}
                        </div>
                      ) : (
                        content
                      )}
                    </TreeLocaleContext.Provider>
                  </TreeScrollerContext.Provider>
                </TreeDisclosurePositionContext.Provider>
              </TreeMetaPlacementContext.Provider>
            </TreeRowFillContext.Provider>
          </TreeDividedContext.Provider>
        </TreeActionsVisibilityContext.Provider>
      </div>
    );
  },
);
Tree.displayName = "Tree";

interface TreeNodeSharedProps {
  /** A checkable tree's rows draw their selection as a check. */
  checkable: boolean;
  density: TreeDensity;
  /** The locale a section's count is written in, for its group's name. */
  locale?: string;
  divided?: boolean;
  expandedSet: Set<string>;
  /** A checkable, independent tree's mixed parents (GAP-279). */
  mixedSet: Set<string>;
  focusedId?: string;
  indent: number;
  itemRefs: React.MutableRefObject<Map<string, HTMLDivElement>>;
  metaPlacement?: TreeMetaPlacement;
  selectedSet: Set<string>;
  visibleById: Map<string, VisibleTreeItem>;
  onActivate: (item: TreeItem, event?: React.MouseEvent) => void;
  onContextMenu?: (item: TreeItem, event: React.MouseEvent) => void;
  onFocusItem: (id: string) => void;
  onKeyDown: (
    item: TreeItem,
    event: React.KeyboardEvent<HTMLDivElement>,
  ) => void;
  onSelect: (item: TreeItem) => void;
  onToggle: (item: TreeItem, force?: boolean) => void;
  renderIcon?: (context: TreeItemRenderContext) => React.ReactNode;
  renderMeta?: (context: TreeItemRenderContext) => React.ReactNode;
  renderActions?: (context: TreeItemRenderContext) => React.ReactNode;
}

interface TreeNodeProps extends TreeNodeSharedProps {
  item: TreeItem;
  depth: number;
}

/** A section's heading, drawn by Tree from `data`. */
const TreeSectionHeading = ({
  item,
  depth,
  density,
  indent,
}: Pick<TreeNodeProps, "item" | "depth" | "density" | "indent">) => {
  const context = sectionContext(item, depth);
  return (
    <TreeSectionRow
      name={item.name}
      count={resolveTreeSlot(item.count, context)}
      depth={depth}
      density={density}
      indent={indent}
      className={item.className}
    />
  );
};

/** One row of a tree drawn from `data`, without its children. */
const TreeNodeRow = ({
  item,
  depth,
  checkable,
  density,
  divided,
  expandedSet,
  mixedSet,
  focusedId,
  indent,
  itemRefs,
  metaPlacement,
  selectedSet,
  visibleById,
  onActivate,
  onContextMenu,
  onFocusItem,
  onKeyDown,
  onSelect,
  onToggle,
  renderIcon,
  renderMeta,
  renderActions,
}: TreeNodeProps) => {
  const hasChildren = Boolean(item.children?.length);
  const isOpen = expandedSet.has(item.id);
  const isSelected = selectedSet.has(item.id);
  const isMixed = checkable && mixedSet.has(item.id);
  const isFocused = focusedId === item.id;
  const isDisabled = Boolean(item.disabled);
  const visible = visibleById.get(item.id);

  const select = () => {
    onSelect(item);
  };

  const toggle = (force?: boolean) => {
    onToggle(item, force);
  };

  const context: TreeItemRenderContext = {
    item,
    depth,
    hasChildren,
    expanded: isOpen,
    selected: isSelected,
    checked: checkable && isSelected && !isMixed,
    mixed: isMixed,
    focused: isFocused,
    disabled: isDisabled,
    toggle,
    select,
  };
  const itemIcon = resolveTreeSlot(item.icon, context);
  const icon =
    itemIcon !== undefined
      ? itemIcon
      : (renderIcon?.(context) ??
        (hasChildren ? (
          <Folder aria-hidden="true" className="h-4 w-4" />
        ) : (
          <File aria-hidden="true" className="h-4 w-4" />
        )));
  const count = resolveTreeSlot(item.count, context);
  const itemMeta = resolveTreeSlot(item.meta, context);
  const meta = itemMeta !== undefined ? itemMeta : renderMeta?.(context);
  const itemActions = resolveTreeSlot(item.actions, context);
  const actions =
    itemActions !== undefined ? itemActions : renderActions?.(context);
  const registerItem = (node: HTMLDivElement | null) => {
    if (node) {
      itemRefs.current.set(item.id, node);
    } else {
      itemRefs.current.delete(item.id);
    }
  };

  return (
    // The row is the treeitem: its level and state come from the props
    // below, as a composed row's do; its place in its set from the data, so
    // it is right when the rows round it are not drawn.
    <TreeItemRow
      ref={registerItem}
      tabIndex={isDisabled ? -1 : isFocused ? 0 : -1}
      aria-setsize={visible?.setSize}
      aria-posinset={visible?.posInSet}
      data-tree-id={item.id}
      actions={actions}
      checked={checkable ? (isMixed ? "mixed" : isSelected) : undefined}
      checkDisabled={checkable && item.checkDisabled}
      count={count}
      density={density}
      depth={depth}
      disabled={isDisabled}
      divided={divided}
      expanded={isOpen}
      hasChildren={hasChildren}
      icon={icon}
      indent={indent}
      meta={meta}
      metaPlacement={metaPlacement}
      name={item.name}
      selected={!checkable && isSelected}
      className={item.className}
      onClick={(event) => onActivate(item, event)}
      onContextMenu={
        onContextMenu ? (event) => onContextMenu(item, event) : undefined
      }
      onDisclosureClick={(event) => {
        if (!hasChildren) return;
        event.stopPropagation();
        onToggle(item);
      }}
      onFocus={() => onFocusItem(item.id)}
      onKeyDown={(event) => onKeyDown(item, event)}
    />
  );
};

const TreeNode = (props: TreeNodeProps) => {
  const { item, depth, expandedSet } = props;

  // A section: its heading, then its items in a group named by it, at its
  // own depth. The heading is for the eye; the group's name is what a screen
  // reader hears.
  if (item.section) {
    return (
      <>
        <TreeSectionHeading {...props} />
        {Boolean(item.children?.length) && (
          <div
            role="group"
            aria-label={treeSectionLabel(item, depth, props.locale)}
          >
            {item.children?.map((child) => (
              <TreeNode key={child.id} {...props} item={child} depth={depth} />
            ))}
          </div>
        )}
      </>
    );
  }

  const isOpen = expandedSet.has(item.id);
  return (
    <>
      <TreeNodeRow {...props} />
      {isOpen && Boolean(item.children?.length) && (
        <div role="group">
          {item.children?.map((child) => (
            <TreeNode
              key={child.id}
              {...props}
              item={child}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </>
  );
};

/**
 * The rows of a virtualised tree in view, and the focused row wherever it
 * is, with spacers for the rows between them (GAP-151). A section's items
 * drawn together are in a group named by it.
 */
const renderVirtualRows = ({
  visibleItems,
  visibleById,
  offsets,
  scrollTop,
  viewportHeight,
  overscan,
  focusedId,
  rowBoxes,
  nodeProps,
}: {
  visibleItems: VisibleTreeItem[];
  visibleById: Map<string, VisibleTreeItem>;
  offsets: number[];
  scrollTop: number;
  viewportHeight: number;
  overscan: number;
  focusedId?: string;
  rowBoxes: React.MutableRefObject<Map<string, HTMLElement>>;
  nodeProps: TreeNodeSharedProps;
}) => {
  const count = visibleItems.length;
  if (count === 0) return null;
  const focused =
    focusedId === undefined ? undefined : visibleById.get(focusedId);
  const indices = treeVirtualIndices({
    count,
    offsets,
    scrollTop,
    viewportHeight,
    overscan,
    focusedIndex: focused ? visibleItems.indexOf(focused) : -1,
  });

  // Rows go in their section's group, keyed by the section, so a row keeps
  // its element (and its focus) as the view moves; a section drawn again
  // after a section inside it gets a second group.
  const out: React.ReactNode[] = [];
  let block: React.ReactNode[] = out;
  let blockSection: string | undefined;
  const seen = new Map<string, number>();
  const openBlock = (sectionId: string | undefined) => {
    blockSection = sectionId;
    if (sectionId === undefined) {
      block = out;
      return;
    }
    const occurrence = seen.get(sectionId) ?? 0;
    seen.set(sectionId, occurrence + 1);
    const section = visibleById.get(sectionId);
    block = [];
    out.push(
      <div
        key={`group-${sectionId}-${occurrence}`}
        role="group"
        aria-label={
          section &&
          treeSectionLabel(section.item, section.depth, nodeProps.locale)
        }
      >
        {block}
      </div>,
    );
  };
  let previous = -1;
  for (const index of indices) {
    const visible = visibleItems[index];
    if (previous === -1 || visible.sectionId !== blockSection) {
      openBlock(visible.sectionId);
    }
    const gap = offsets[index] - offsets[previous + 1];
    if (gap > 0) {
      block.push(
        <div
          key={`gap-${visible.item.id}`}
          aria-hidden="true"
          data-tree-spacer=""
          style={{ height: gap }}
        />,
      );
    }
    const id = visible.item.id;
    block.push(
      <div
        key={id}
        data-tree-row-box=""
        ref={(node) => {
          if (node) rowBoxes.current.set(id, node);
          else rowBoxes.current.delete(id);
        }}
      >
        {visible.section ? (
          <TreeSectionHeading
            item={visible.item}
            depth={visible.depth}
            density={nodeProps.density}
            indent={nodeProps.indent}
          />
        ) : (
          <TreeNodeRow
            {...nodeProps}
            item={visible.item}
            depth={visible.depth}
          />
        )}
      </div>,
    );
    previous = index;
  }
  const rest = offsets[count] - offsets[previous + 1];
  if (rest > 0) {
    out.push(
      <div
        key="gap-end"
        aria-hidden="true"
        data-tree-spacer=""
        style={{ height: rest }}
      />,
    );
  }
  return out;
};

/**
 * One row of a tree, and its treeitem: `depth` gives its `aria-level`,
 * `expanded` its `aria-expanded` when it has children, `selected` its
 * `aria-selected` and `disabled` its `aria-disabled`.
 *
 * Tree draws these rows itself from `data`. To compose a tree, put the rows
 * in a `Tree` with children, which is the `role="tree"` container, and a
 * parent's children in a `<div role="group">` right after its row. A composed
 * tree has no keyboard of its own: Tree moves focus with the arrow keys only
 * through `data`.
 *
 * A caller's own `role` or `aria-*` wins. With another role, such as `"none"`
 * inside a treeitem of the caller's own, the row adds no tree state.
 */
const TreeItemRow = React.forwardRef<HTMLDivElement, TreeItemRowProps>(
  (
    {
      actions,
      actionsVisibility,
      checked,
      checkDisabled = false,
      className,
      count,
      density = "default",
      depth = 0,
      disabled = false,
      disclosurePosition: disclosurePositionProp,
      divided: dividedProp,
      expanded = false,
      focusVisible = false,
      hasChildren = false,
      icon,
      indent = 20,
      meta,
      metaPlacement: metaPlacementProp,
      name,
      onDisclosureClick,
      role = "treeitem",
      rowFill: rowFillProp,
      selected = false,
      style,
      ...props
    },
    ref,
  ) => {
    const stopActionPropagation = (event: React.SyntheticEvent) => {
      event.stopPropagation();
    };
    const treeDivided = React.useContext(TreeDividedContext);
    const divided = dividedProp ?? treeDivided;
    // Divided, or in a tree that scrolls itself, the ring is drawn inside
    // the row, where nothing covers or clips it.
    const inScroller = React.useContext(TreeScrollerContext);
    // GAP-217: a band's fills run the row's full width, with no corners.
    const treeRowFill = React.useContext(TreeRowFillContext);
    const band = (rowFillProp ?? treeRowFill) === "band";
    const ringInside = divided || inScroller || band;
    const treeMetaPlacement = React.useContext(TreeMetaPlacementContext);
    const treeActionsVisibility = React.useContext(
      TreeActionsVisibilityContext,
    );
    const hasMeta = meta !== undefined && meta !== null;
    // GAP-107: below, the meta has a line of its own, so the name keeps the
    // row's width.
    const metaBelow =
      hasMeta && (metaPlacementProp ?? treeMetaPlacement) === "below";
    const shownCount = useTreeCount(count);
    const countPill = count !== undefined && count !== null && (
      <span className={countPillClass}>{shownCount}</span>
    );
    // GAP-204: the row is a treeitem whose level and state are the props it
    // already takes. A caller's own role or aria-* wins; with another role,
    // the row adds no tree state to it.
    const treeitem = role === "treeitem";
    // GAP-277: a check, and the disclosure at the start or the end.
    const checkableRow = checked !== undefined;
    // GAP-533: a check that cannot be changed, on a row that opens.
    const checkOff = checkableRow && checkDisabled;
    // GAP-279: a parent some but not all of whose rows are checked.
    const mixed = checked === "mixed";
    const treeDisclosurePosition = React.useContext(
      TreeDisclosurePositionContext,
    );
    const disclosureAtEnd =
      (disclosurePositionProp ?? treeDisclosurePosition) === "end";
    const disclosure = (
      <span
        aria-hidden="true"
        data-tree-disclosure={disclosureAtEnd ? "end" : "start"}
        className={TREE_DISCLOSURE_CLASS}
        onClick={onDisclosureClick}
      >
        {hasChildren ? (
          expanded ? (
            <ChevronDown aria-hidden="true" className={TREE_GLYPH_CLASS} />
          ) : (
            <ChevronRight
              aria-hidden="true"
              className={TREE_CHEVRON_CLOSED_CLASS}
            />
          )
        ) : null}
      </span>
    );

    const row = (
      <div
        ref={ref}
        role={role}
        aria-level={treeitem ? depth + 1 : undefined}
        aria-expanded={treeitem && hasChildren ? expanded : undefined}
        aria-selected={treeitem && !checkableRow ? selected : undefined}
        aria-checked={
          treeitem && checkableRow ? (mixed ? "mixed" : checked) : undefined
        }
        aria-disabled={treeitem && (disabled || checkOff) ? true : undefined}
        data-depth={depth}
        data-expanded={hasChildren ? expanded : undefined}
        data-selected={selected || undefined}
        data-checked={checked === true || undefined}
        data-mixed={mixed || undefined}
        data-focus-visible={focusVisible || undefined}
        data-disabled={disabled || undefined}
        className={cn(
          ...treeItemRowClasses({
            band,
            compact: density === "compact",
            ringInside,
            selected,
            focusVisible,
            disabled,
            inert: checkOff && !hasChildren,
          }),
          className,
        )}
        style={{ paddingInlineStart: treeRowIndent(depth, indent), ...style }}
        {...props}
      >
        {!disclosureAtEnd && disclosure}
        {checkableRow && (
          // Checkbox's box and mark, drawn for the eye: the row is the
          // control, and its aria-checked is what a screen reader hears.
          <span
            aria-hidden="true"
            data-tree-check={
              mixed ? "mixed" : checked ? "checked" : "unchecked"
            }
            // Mixed is painted as checked, with Checkbox's dash (#566).
            className={cn(...treeCheckClasses(checked, checkOff))}
          >
            {mixed ? (
              <Minus aria-hidden="true" className={TREE_GLYPH_CLASS} />
            ) : (
              checked && (
                <Check aria-hidden="true" className={TREE_GLYPH_CLASS} />
              )
            )}
          </span>
        )}
        {icon !== null && <span className={TREE_ICON_CLASS}>{icon}</span>}
        {metaBelow ? (
          <span
            data-tree-meta-placement="below"
            className={TREE_META_BELOW_CLASS}
          >
            <span className={TREE_META_BELOW_NAME_ROW_CLASS}>
              <span className={TREE_NAME_CLASS}>{name}</span>
              {countPill}
            </span>
            <span className={TREE_META_BELOW_TEXT_CLASS}>{meta}</span>
          </span>
        ) : (
          <>
            <span className={TREE_NAME_ROW_CLASS}>
              <span className={TREE_NAME_CLASS}>{name}</span>
              {countPill}
            </span>
            {hasMeta && <span className={TREE_META_INLINE_CLASS}>{meta}</span>}
          </>
        )}
        {actions !== undefined && actions !== null && (
          <span
            className={cn(
              ...treeActionsClasses(
                actionsVisibility ?? treeActionsVisibility,
                density === "compact",
              ),
            )}
            onClick={stopActionPropagation}
            onDoubleClick={stopActionPropagation}
            onKeyDown={stopActionPropagation}
            onPointerDown={stopActionPropagation}
          >
            {actions}
          </span>
        )}
        {disclosureAtEnd && disclosure}
      </div>
    );
    // Divided (GAP-201): the stroke under the row and an open parent's
    // surface, on a box that reaches the Tree's bleed past it on each side,
    // to the panel's edges, while the row and its fills stay where they are.
    // The stroke is outside the row's height: a row and its stroke, as the
    // design draws a row and a separator.
    // A band (GAP-217) draws the selected and hover fills on the same box,
    // so they reach the bleed too, with no corners.
    // Decision 207 (GAP-250): a selected row's stroke is drawn in no colour.
    // The selected fill is the divider's own colour in dark, so it could not
    // be seen there; its 1px stays, so no row moves when the selection does.
    return divided || band ? (
      <div
        data-tree-divider={divided ? "" : undefined}
        data-tree-band={band ? "" : undefined}
        className={cn(
          ...treeRowBoxClasses({
            divided: !!divided,
            band,
            selected,
            open: hasChildren && expanded,
          }),
        )}
        style={TREE_ROW_BOX_STYLE}
      >
        {row}
      </div>
    ) : (
      row
    );
  },
);
TreeItemRow.displayName = "TreeItemRow";

type TreeParentItemRowProps = Omit<TreeItemRowProps, "hasChildren">;

/**
 * A row with children, as `TreeItemRow` with `hasChildren`: a treeitem whose
 * `expanded` is its `aria-expanded`. When it is expanded, put its children in
 * a `<div role="group">` right after it, at `depth` one more.
 */
const TreeParentItemRow = React.forwardRef<
  HTMLDivElement,
  TreeParentItemRowProps
>((props, ref) => <TreeItemRow ref={ref} {...props} hasChildren />);
TreeParentItemRow.displayName = "TreeParentItemRow";

type TreeChildItemRowProps = Omit<TreeItemRowProps, "hasChildren" | "expanded">;

/**
 * A row with no children: a treeitem with no disclosure and no
 * `aria-expanded`.
 */
const TreeChildItemRow = React.forwardRef<
  HTMLDivElement,
  TreeChildItemRowProps
>((props, ref) => (
  <TreeItemRow ref={ref} {...props} hasChildren={false} expanded={false} />
));
TreeChildItemRow.displayName = "TreeChildItemRow";

/**
 * A section's heading (GAP-151): its name in the theme's colour, with a
 * count, over the items it heads. It is for the eye, and hidden from a
 * screen reader: put the section's items in a `<div role="group">` named by
 * `aria-label`, as Tree does from `data`.
 */
const TreeSectionRow = React.forwardRef<HTMLDivElement, TreeSectionRowProps>(
  (
    {
      className,
      count,
      density = "default",
      depth = 0,
      indent = 20,
      name,
      style,
      ...props
    },
    ref,
  ) => {
    const shownCount = useTreeCount(count);
    return (
      <div
        ref={ref}
        aria-hidden="true"
        data-tree-section=""
        className={cn(
          ...treeSectionRowClasses(density === "compact"),
          className,
        )}
        style={{ paddingInlineStart: treeRowIndent(depth, indent), ...style }}
        {...props}
      >
        <span className={TREE_NAME_CLASS}>{name}</span>
        {count !== undefined && count !== null && (
          <span className={countPillClass}>{shownCount}</span>
        )}
      </div>
    );
  },
);
TreeSectionRow.displayName = "TreeSectionRow";

const resolveTreeSlot = (
  slot: TreeItemSlot | undefined,
  context: TreeItemRenderContext,
): React.ReactNode | undefined => {
  if (slot === undefined) return undefined;
  return typeof slot === "function" ? slot(context) : slot;
};

export {
  Tree,
  TreeChildItemRow,
  TreeItemRow,
  TreeParentItemRow,
  TreeSectionRow,
};
export type { TreeChildItemRowProps, TreeParentItemRowProps };
