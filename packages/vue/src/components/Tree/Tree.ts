import {
  Comment,
  Fragment,
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  isRef,
  isVNode,
  normalizeClass,
  normalizeStyle,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  provide,
  ref,
  shallowRef,
  watch,
  type InjectionKey,
  type PropType,
  type Ref,
  type SlotsType,
  type VNode,
  type VNodeArrayChildren,
  type VNodeChild,
} from "vue";
import {
  Check,
  ChevronDown,
  ChevronRight,
  File01 as File,
  Folder,
  Minus,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  collectMixedIds,
  EMPTY_TREE_IDS,
  findFirstEnabledTreeItemId,
  flattenTreeItems,
  formatTreeCount,
  isEnabledTreeRow,
  isTreeTypeAheadKey,
  TREE_CHEVRON_CLOSED_CLASS,
  TREE_CLASS,
  TREE_COUNT_PILL_CLASS,
  TREE_DISCLOSURE_CLASS,
  TREE_GLYPH_CLASS,
  TREE_ICON_CLASS,
  TREE_META_BELOW_CLASS,
  TREE_META_BELOW_NAME_ROW_CLASS,
  TREE_META_BELOW_TEXT_CLASS,
  TREE_META_INLINE_CLASS,
  TREE_NAME_CLASS,
  TREE_NAME_ROW_CLASS,
  TREE_RENDER_LOCALE,
  TREE_ROW_BOX_STYLE,
  TREE_SCROLLER_BLEED_STYLE,
  TREE_SCROLLER_CLASS,
  TREE_UNBOUNDED_WARNING_ROWS,
  TREE_VIRTUALIZED_CLASS,
  treeActionsClasses,
  treeBleed,
  treeCheckClasses,
  treeDocumentLocale,
  treeHiddenByCollapse,
  treeItemRowClasses,
  treeDrawnRowHeight,
  treePageSize,
  treeRowHeight,
  treeRangeIds,
  treeRowBoxClasses,
  treeRowIndent,
  treeScrollToShow,
  treeSectionLabel,
  treeSectionRowClasses,
  treeToggledSelection,
  treeTypeAheadTarget,
  treeUnboundedWarning,
  treeVirtualIndices,
  treeVirtualOffsets,
  type TreeTypeahead,
  zoomOf,
} from "#kozmos-recipes";
import { keptNode } from "../drawn";
import { useListens } from "../FieldWrapper/fieldModel";
import { callAll } from "../shared/listeners";
import type {
  KozmosTreeActionsVisibility,
  KozmosTreeActivationMode,
  KozmosTreeCheckRule,
  KozmosTreeDensity,
  KozmosTreeDisclosurePosition,
  KozmosTreeItem,
  KozmosTreeItemChecked,
  KozmosTreeItemRenderContext,
  KozmosTreeItemSlot,
  KozmosTreeMetaPlacement,
  KozmosTreeRowFill,
  KozmosTreeSelectionMode,
} from "./types";

type RenderSlot = (context: KozmosTreeItemRenderContext) => VNode[];

/**
 * What a Tree gives the rows drawn in it, its own and an app's composed
 * ones: React's contexts, one per value, read as getters.
 */
interface TreeRowContext {
  divided: () => boolean;
  rowFill: () => KozmosTreeRowFill | undefined;
  metaPlacement: () => KozmosTreeMetaPlacement | undefined;
  actionsVisibility: () => KozmosTreeActionsVisibility;
  disclosurePosition: () => KozmosTreeDisclosurePosition | undefined;
  /** In a virtualised tree, which clips what reaches past it. */
  inScroller: () => boolean;
  /** The locale counts are written in; en-US outside a Tree. */
  locale: () => string;
}
const TREE_ROWS: InjectionKey<TreeRowContext> = Symbol("KozmosTreeRows");
const OUTSIDE_TREE: TreeRowContext = {
  divided: () => false,
  rowFill: () => undefined,
  metaPlacement: () => undefined,
  actionsVisibility: () => "auto",
  disclosurePosition: () => undefined,
  inScroller: () => false,
  locale: () => TREE_RENDER_LOCALE,
};

// ---- What a row draws ------------------------------------------------------

/**
 * A row's node, as React's prop holds it: undefined when not given, null for
 * none, else what it draws. A number count is grouped in the tree's locale.
 */
type Node = VNodeChild | undefined;

/** Whether a slot drew nothing: no nodes, or only comments. */
const drewNothing = (nodes: VNode[]): boolean =>
  nodes.every(
    (node) =>
      !isVNode(node) ||
      node.type === Comment ||
      (node.type === Fragment &&
        Array.isArray(node.children) &&
        drewNothing(node.children as VNode[])),
  );

/**
 * A composed row's slot as React's prop: not given is undefined; given and
 * drawing nothing (`<template #icon />`) is null, as React's `icon={null}`.
 */
const slotNode = (slot: (() => VNode[]) | undefined): Node => {
  if (!slot) return undefined;
  const nodes = slot();
  return drewNothing(nodes) ? null : nodes;
};

/**
 * A composed row's count, as React's `count`: a number only when the slot's
 * own function returns one (`count: () => 1204` in a render function), which
 * is grouped in the tree's locale as React's `count={1204}` is; words, a
 * template's text among them (`<template #count>1204</template>`), are drawn
 * as given, as React's `count="1204"` is.
 */
function useCountSlot() {
  const instance = getCurrentInstance();
  return (slot: (() => VNode[]) | undefined): Node => {
    const raw = (instance?.vnode.children as Record<string, unknown> | null)
      ?.count;
    if (typeof raw === "function") {
      const given = (raw as () => unknown)();
      if (typeof given === "number") return given;
    }
    return slotNode(slot);
  };
}

/** A count as drawn: a number grouped in the tree's locale, else as given. */
const shownCount = (count: Node, locale: string) =>
  typeof count === "number" ? formatTreeCount(count, locale) : count;

/** A node as an element's children: Vue's h takes an array of any child. */
const kids = (node: Node): VNodeArrayChildren => [
  isVNode(node) ? keptNode(node) : (node as VNodeChild),
];

const given = (node: Node) => node !== undefined && node !== null;

interface RowDrawing {
  name: Node;
  actions: Node;
  actionsVisibility: KozmosTreeActionsVisibility | undefined;
  checked: KozmosTreeItemChecked | undefined;
  checkDisabled: boolean | undefined;
  count: Node;
  density: KozmosTreeDensity;
  depth: number;
  disabled: boolean;
  disclosurePosition: KozmosTreeDisclosurePosition | undefined;
  divided: boolean | undefined;
  expanded: boolean;
  focusVisible: boolean;
  hasChildren: boolean;
  icon: Node;
  indent: number;
  meta: Node;
  metaPlacement: KozmosTreeMetaPlacement | undefined;
  rowFill: KozmosTreeRowFill | undefined;
  selected: boolean;
  onDisclosureClick?: (event: MouseEvent) => void;
}

const stopPropagation = (event: Event) => event.stopPropagation();

/**
 * One row of a tree, and its treeitem, as React's TreeItemRow draws it:
 * the row's own attributes, then an app's (`attrs`), so its `role` and
 * `aria-*` win; with another role the row adds no tree state.
 */
function drawTreeItemRow(
  row: RowDrawing,
  tree: TreeRowContext,
  attrs: Record<string, unknown>,
) {
  const {
    class: className,
    style,
    role: roleAttr,
    ...rest
  } = attrs as Record<string, unknown> & { role?: string };
  const role = roleAttr ?? "treeitem";
  const divided = row.divided ?? tree.divided();
  const band = (row.rowFill ?? tree.rowFill()) === "band";
  const ringInside = divided || tree.inScroller() || band;
  const hasMeta = given(row.meta);
  // GAP-107: below, the meta has a line of its own.
  const metaBelow =
    hasMeta && (row.metaPlacement ?? tree.metaPlacement()) === "below";
  const countPill = given(row.count)
    ? h(
        "span",
        { class: TREE_COUNT_PILL_CLASS },
        kids(shownCount(row.count, tree.locale())),
      )
    : null;
  const treeitem = role === "treeitem";
  const checkableRow = row.checked !== undefined;
  // GAP-533: a check that cannot be changed, on a row that opens.
  const checkOff = checkableRow && row.checkDisabled === true;
  const mixed = row.checked === "mixed";
  const disclosureAtEnd =
    (row.disclosurePosition ?? tree.disclosurePosition()) === "end";
  const disclosure = h(
    "span",
    {
      "aria-hidden": "true",
      "data-tree-disclosure": disclosureAtEnd ? "end" : "start",
      class: TREE_DISCLOSURE_CLASS,
      onClick: row.onDisclosureClick,
    },
    row.hasChildren
      ? row.expanded
        ? h(ChevronDown, { "aria-hidden": "true", class: TREE_GLYPH_CLASS })
        : h(ChevronRight, {
            "aria-hidden": "true",
            class: TREE_CHEVRON_CLOSED_CLASS,
          })
      : undefined,
  );
  const name = h("span", { class: TREE_NAME_CLASS }, kids(row.name));
  const element = h(
    "div",
    {
      role,
      "aria-level": treeitem ? row.depth + 1 : undefined,
      "aria-expanded": treeitem && row.hasChildren ? row.expanded : undefined,
      "aria-selected": treeitem && !checkableRow ? row.selected : undefined,
      "aria-checked":
        treeitem && checkableRow ? (mixed ? "mixed" : row.checked) : undefined,
      "aria-disabled":
        treeitem && (row.disabled || checkOff) ? true : undefined,
      "data-depth": row.depth,
      "data-expanded": row.hasChildren ? row.expanded : undefined,
      "data-selected": row.selected || undefined,
      "data-checked": row.checked === true || undefined,
      "data-mixed": mixed || undefined,
      "data-focus-visible": row.focusVisible || undefined,
      "data-disabled": row.disabled || undefined,
      class: cn(
        ...treeItemRowClasses({
          band,
          compact: row.density === "compact",
          ringInside,
          selected: row.selected,
          focusVisible: row.focusVisible,
          disabled: row.disabled,
          inert: checkOff && !row.hasChildren,
        }),
        normalizeClass(className),
      ),
      style: [
        { paddingInlineStart: `${treeRowIndent(row.depth, row.indent)}px` },
        normalizeStyle(style),
      ],
      ...rest,
    },
    [
      !disclosureAtEnd ? disclosure : null,
      checkableRow
        ? // Checkbox's box and mark, drawn for the eye: the row is the
          // control, and its aria-checked is what a screen reader hears.
          h(
            "span",
            {
              "aria-hidden": "true",
              "data-tree-check": mixed
                ? "mixed"
                : row.checked
                  ? "checked"
                  : "unchecked",
              class: cn(...treeCheckClasses(row.checked, checkOff)),
            },
            mixed
              ? h(Minus, { "aria-hidden": "true", class: TREE_GLYPH_CLASS })
              : row.checked
                ? h(Check, { "aria-hidden": "true", class: TREE_GLYPH_CLASS })
                : undefined,
          )
        : null,
      row.icon !== null
        ? h("span", { class: TREE_ICON_CLASS }, kids(row.icon))
        : null,
      ...(metaBelow
        ? [
            h(
              "span",
              {
                "data-tree-meta-placement": "below",
                class: TREE_META_BELOW_CLASS,
              },
              [
                h("span", { class: TREE_META_BELOW_NAME_ROW_CLASS }, [
                  name,
                  countPill,
                ]),
                h(
                  "span",
                  { class: TREE_META_BELOW_TEXT_CLASS },
                  kids(row.meta),
                ),
              ],
            ),
          ]
        : [
            h("span", { class: TREE_NAME_ROW_CLASS }, [name, countPill]),
            hasMeta
              ? h("span", { class: TREE_META_INLINE_CLASS }, kids(row.meta))
              : null,
          ]),
      given(row.actions)
        ? h(
            "span",
            {
              class: cn(
                ...treeActionsClasses(
                  row.actionsVisibility ?? tree.actionsVisibility(),
                  row.density === "compact",
                ),
              ),
              onClick: stopPropagation,
              onDblclick: stopPropagation,
              onKeydown: stopPropagation,
              onPointerdown: stopPropagation,
            },
            kids(row.actions),
          )
        : null,
      disclosureAtEnd ? disclosure : null,
    ],
  );
  // Divided (GAP-201) or a band (GAP-217): the stroke, an open parent's
  // surface and a band's fills on a box reaching the Tree's bleed past it.
  return divided || band
    ? h(
        "div",
        {
          "data-tree-divider": divided ? "" : undefined,
          "data-tree-band": band ? "" : undefined,
          class: cn(
            ...treeRowBoxClasses({
              divided: !!divided,
              band,
              selected: row.selected,
              open: row.hasChildren && row.expanded,
            }),
          ),
          style: TREE_ROW_BOX_STYLE,
        },
        [element],
      )
    : element;
}

/** A section's heading, as React's TreeSectionRow draws it. */
function drawTreeSectionRow(
  section: {
    name: Node;
    count: Node;
    density: KozmosTreeDensity;
    depth: number;
    indent: number;
  },
  tree: TreeRowContext,
  attrs: Record<string, unknown>,
) {
  const { class: className, style, ...rest } = attrs;
  return h(
    "div",
    {
      "aria-hidden": "true",
      "data-tree-section": "",
      class: cn(
        ...treeSectionRowClasses(section.density === "compact"),
        normalizeClass(className),
      ),
      style: [
        {
          paddingInlineStart: `${treeRowIndent(section.depth, section.indent)}px`,
        },
        normalizeStyle(style),
      ],
      ...rest,
    },
    [
      h("span", { class: TREE_NAME_CLASS }, kids(section.name)),
      given(section.count)
        ? h(
            "span",
            { class: TREE_COUNT_PILL_CLASS },
            kids(shownCount(section.count, tree.locale())),
          )
        : null,
    ],
  );
}

// ---- The composed rows -----------------------------------------------------

const rowProps = {
  /** As Tree's `actions-visibility`; defaults to the Tree's, else `"auto"`. */
  actionsVisibility: {
    type: String as PropType<KozmosTreeActionsVisibility>,
    default: undefined,
  },
  density: {
    type: String as PropType<KozmosTreeDensity>,
    default: "default",
  },
  /** How deep the row is, 0 at the top: its indent, and its `aria-level`, one more. */
  depth: { type: Number, default: 0 },
  /** Draws the row in the disabled grey, and is its `aria-disabled`. */
  disabled: { type: Boolean, default: false },
  /** As Tree's `divided`; defaults to the Tree's. */
  divided: { type: Boolean, default: undefined },
  /** As Tree's `row-fill`; defaults to the Tree's, else `"inset"`. */
  rowFill: {
    type: String as PropType<KozmosTreeRowFill>,
    default: undefined,
  },
  /** As Tree's `meta-placement`; defaults to the Tree's, else `"inline"`. */
  metaPlacement: {
    type: String as PropType<KozmosTreeMetaPlacement>,
    default: undefined,
  },
  focusVisible: { type: Boolean, default: false },
  /**
   * A checkbox before the row's icon, and the row's `aria-checked`
   * (GAP-277), with no `aria-selected`; `"mixed"` draws the mixed mark
   * (GAP-279).
   */
  checked: {
    type: [Boolean, String] as PropType<KozmosTreeItemChecked>,
    default: undefined,
  },
  /**
   * With `checked`: the check cannot be changed, though the row opens
   * (GAP-533). Draws the box disabled and the rest of the row as it is, and
   * is the row's `aria-disabled`.
   */
  checkDisabled: { type: Boolean, default: false },
  /** As Tree's `disclosure-position`; defaults to the Tree's, else `"start"`. */
  disclosurePosition: {
    type: String as PropType<KozmosTreeDisclosurePosition>,
    default: undefined,
  },
  indent: { type: Number, default: 20 },
  /** Its `aria-selected`, and the selected fill. */
  selected: { type: Boolean, default: false },
} as const;

/**
 * The parent's and the child's props: the row's, defaulting to nothing, as
 * React's forward theirs to TreeItemRow, which defaults them.
 */
const forwardedRowProps = Object.fromEntries(
  Object.entries(rowProps).map(([name, option]) => [
    name,
    { ...option, default: undefined },
  ]),
) as unknown as {
  [K in keyof typeof rowProps]: {
    type: (typeof rowProps)[K]["type"];
    default: undefined;
  };
};

const rowSlots = Object as SlotsType<{
  /** The row's name. */
  name: () => VNode[];
  actions?: () => VNode[];
  count?: () => VNode[];
  icon?: () => VNode[];
  meta?: () => VNode[];
  /** Taken and not drawn, as React's row draws its own children. */
  default?: () => VNode[];
}>;

const rowEmits = {
  /** React's onDisclosureClick: the disclosure was pressed. */
  disclosureClick: (_event: MouseEvent) => true,
};

/** A composed row's props, as the three rows take them. */
interface ComposedRowProps {
  actionsVisibility?: KozmosTreeActionsVisibility;
  density?: KozmosTreeDensity;
  depth?: number;
  disabled?: boolean;
  divided?: boolean;
  rowFill?: KozmosTreeRowFill;
  metaPlacement?: KozmosTreeMetaPlacement;
  focusVisible?: boolean;
  checked?: KozmosTreeItemChecked;
  checkDisabled?: boolean;
  disclosurePosition?: KozmosTreeDisclosurePosition;
  indent?: number;
  selected?: boolean;
}

/** A composed row's drawing, from its props and slots. */
const composedRow =
  (state: () => { hasChildren: boolean; expanded: boolean | undefined }) =>
  (
    props: ComposedRowProps,
    {
      attrs,
      emit,
      slots,
    }: {
      attrs: Record<string, unknown>;
      emit: (event: "disclosureClick", value: MouseEvent) => void;
      slots: {
        name?: () => VNode[];
        actions?: () => VNode[];
        count?: () => VNode[];
        icon?: () => VNode[];
        meta?: () => VNode[];
      };
    },
  ) => {
    const tree = inject(TREE_ROWS, OUTSIDE_TREE);
    const listens = useListens("onDisclosureClick");
    const countOf = useCountSlot();
    return () =>
      drawTreeItemRow(
        {
          name: slotNode(slots.name),
          actions: slotNode(slots.actions),
          actionsVisibility: props.actionsVisibility,
          checked: props.checked,
          checkDisabled: props.checkDisabled,
          count: countOf(slots.count),
          density: props.density ?? "default",
          depth: props.depth ?? 0,
          disabled: props.disabled ?? false,
          disclosurePosition: props.disclosurePosition,
          divided: props.divided,
          hasChildren: state().hasChildren,
          expanded: state().expanded ?? false,
          focusVisible: props.focusVisible ?? false,
          icon: slotNode(slots.icon),
          indent: props.indent ?? 20,
          meta: slotNode(slots.meta),
          metaPlacement: props.metaPlacement,
          rowFill: props.rowFill,
          selected: props.selected ?? false,
          onDisclosureClick: listens()
            ? (event) => emit("disclosureClick", event)
            : undefined,
        },
        tree,
        attrs,
      );
  };

/**
 * One row of a tree, and its treeitem, as React's TreeItemRow: `depth`
 * gives its `aria-level`, `expanded` its `aria-expanded` when it
 * `has-children`, `selected` its `aria-selected`, `checked` its
 * `aria-checked` and `disabled` its `aria-disabled`. Its name, icon, count,
 * meta and actions are slots; a slot given and drawing nothing is React's
 * `null` (`<template #icon />` draws no icon box), and a count the slot
 * returns as a number (`count: () => 1204`) is grouped in the tree's locale,
 * as React's `count={1204}` is; words are drawn as written. A caller's own `role` or `aria-*`
 * wins; with another role the row adds no tree state.
 *
 * KozmosTree draws these rows itself from `data`. To compose a tree, put
 * rows in a KozmosTree's default slot, and a parent's children in a
 * `<div role="group">` right after its row. A composed tree has no keyboard
 * of its own, as React's.
 */
export const KozmosTreeItemRow = defineComponent({
  name: "KozmosTreeItemRow",
  inheritAttrs: false,
  props: {
    ...rowProps,
    /** Whether a row with children shows them: its `aria-expanded`. */
    expanded: { type: Boolean, default: false },
    /** Draws the disclosure, and gives the row `aria-expanded`. */
    hasChildren: { type: Boolean, default: false },
  },
  emits: rowEmits,
  slots: rowSlots,
  setup(props, context) {
    return composedRow(() => ({
      hasChildren: props.hasChildren,
      expanded: props.expanded,
    }))(props, context);
  },
});

/**
 * A row with children, as KozmosTreeItemRow with `has-children`: when it is
 * `expanded`, put its children in a `<div role="group">` right after it, at
 * `depth` one more.
 */
export const KozmosTreeParentItemRow = defineComponent({
  name: "KozmosTreeParentItemRow",
  inheritAttrs: false,
  props: {
    ...forwardedRowProps,
    /** Whether it shows its children: its `aria-expanded`. */
    expanded: { type: Boolean, default: undefined },
  },
  emits: rowEmits,
  slots: rowSlots,
  setup(props, context) {
    return composedRow(() => ({
      hasChildren: true,
      expanded: props.expanded,
    }))(props, context);
  },
});

/** A row with no children: no disclosure and no `aria-expanded`. */
export const KozmosTreeChildItemRow = defineComponent({
  name: "KozmosTreeChildItemRow",
  inheritAttrs: false,
  props: forwardedRowProps,
  emits: rowEmits,
  slots: rowSlots,
  setup(props, context) {
    return composedRow(() => ({ hasChildren: false, expanded: false }))(
      props,
      context,
    );
  },
});

/**
 * A section's heading (GAP-151): its name in the theme's colour, with a
 * count, over the items it heads. Hidden from a screen reader: put the
 * section's items in a `<div role="group">` named by `aria-label`, as
 * KozmosTree does from `data`.
 */
export const KozmosTreeSectionRow = defineComponent({
  name: "KozmosTreeSectionRow",
  inheritAttrs: false,
  props: {
    density: {
      type: String as PropType<KozmosTreeDensity>,
      default: "default",
    },
    /** The depth of the items it heads: its indent. */
    depth: { type: Number, default: 0 },
    indent: { type: Number, default: 20 },
  },
  slots: Object as SlotsType<{
    name: () => VNode[];
    count?: () => VNode[];
    /** Taken and not drawn, as React's heading draws its own children. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const tree = inject(TREE_ROWS, OUTSIDE_TREE);
    const countOf = useCountSlot();
    return () =>
      drawTreeSectionRow(
        {
          name: slotNode(slots.name),
          count: countOf(slots.count),
          density: props.density,
          depth: props.depth,
          indent: props.indent,
        },
        tree,
        attrs,
      );
  },
});

// ---- The tree --------------------------------------------------------------

const resolveSlot = (
  slot: KozmosTreeItemSlot | undefined,
  context: KozmosTreeItemRenderContext,
): Node => {
  if (slot === undefined) return undefined;
  return typeof slot === "function"
    ? (slot as (context: KozmosTreeItemRenderContext) => VNodeChild)(context)
    : slot;
};

/** What a section's slots are given: it is open, and never selected. */
const sectionContext = (
  item: KozmosTreeItem,
  depth: number,
): KozmosTreeItemRenderContext => ({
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

const sectionGroupLabel = (
  item: KozmosTreeItem,
  depth: number,
  locale: string,
) =>
  treeSectionLabel(
    item,
    typeof item.count === "function"
      ? (item.count as (context: KozmosTreeItemRenderContext) => VNodeChild)(
          sectionContext(item, depth),
        )
      : item.count,
    locale,
  );

/** A render slot's nodes as React's render prop's return: none is null. */
const renderSlot = (
  slot: RenderSlot | undefined,
  context: KozmosTreeItemRenderContext,
): Node => {
  if (!slot) return undefined;
  const nodes = slot(context);
  return drewNothing(nodes) ? null : nodes;
};

/**
 * Vue's counterpart of React's Tree: a `role="tree"` of rows drawn from
 * `data`, or of rows composed in its default slot, from the same recipe
 * (`recipes/tree.ts`), which holds its rules too: the rows drawn, their
 * sets, checks, ranges, type-ahead and paging.
 *
 * Its keyboard is React's: the arrows move and open, Home, End, PageUp and
 * PageDown move, `*` opens a row's siblings, Enter and Space activate
 * (`activation-mode`), and a printable key types ahead. One row is the tab
 * stop. `selection-mode="multiple"` holds a set (GAP-151), with Shift and
 * Ctrl or Cmd ranges, Space and Ctrl or Cmd+A; `checkable` draws a box on
 * each row (GAP-277, GAP-279, `check-rule`). `virtualized` draws only the
 * rows in view (GAP-151): give it a height.
 *
 * Its models: `v-model:selected-ids` is a multiple or checkable tree's set
 * (React's `onSelectedIdsChange`); `v-model:selected-id` a single tree's
 * row, by id, and `v-model:expanded-ids` the open rows, React's controlled
 * pairs with `onSelectionChange` and `onExpandedChange`. Each update comes
 * just before React's `@selection-change` (the row itself) and
 * `@expanded-change`, which a Vue app may listen to instead. `@item-context-menu`
 * hears a right click or the menu key on a row (GAP-155). `#render-icon`,
 * `#render-meta` and `#render-actions` are React's render props, given the
 * row's context.
 */
export const KozmosTree = defineComponent({
  name: "KozmosTree",
  inheritAttrs: false,
  props: {
    data: {
      type: Array as PropType<KozmosTreeItem[]>,
      default: () => [],
    },
    /** The tree's name: "Tree" by default. */
    ariaLabel: { type: String, default: "Tree" },
    density: {
      type: String as PropType<KozmosTreeDensity>,
      default: "default",
    },
    /** A stroke under every row, and an open parent on a surface (GAP-201). */
    divided: { type: Boolean, default: undefined },
    /** How far the strokes and band fills reach past the tree; a number is pixels. */
    bleed: {
      type: [Number, String] as PropType<number | string>,
      default: undefined,
    },
    rowFill: {
      type: String as PropType<KozmosTreeRowFill>,
      default: undefined,
    },
    indent: { type: Number, default: 20 },
    activationMode: {
      type: String as PropType<KozmosTreeActivationMode>,
      default: "select-toggle",
    },
    selectionMode: {
      type: String as PropType<KozmosTreeSelectionMode>,
      default: "single",
    },
    /** A multiple or checkable tree's selected rows, controlled. */
    selectedIds: { type: Array as PropType<string[]>, default: undefined },
    /** The rows a multiple or checkable tree starts with selected. */
    defaultSelectedIds: {
      type: Array as PropType<string[]>,
      default: undefined,
    },
    checkable: { type: Boolean, default: false },
    checkRule: {
      type: String as PropType<KozmosTreeCheckRule>,
      default: "exclusive",
    },
    disclosurePosition: {
      type: String as PropType<KozmosTreeDisclosurePosition>,
      default: undefined,
    },
    metaPlacement: {
      type: String as PropType<KozmosTreeMetaPlacement>,
      default: undefined,
    },
    /**
     * When each row's actions are drawn: `auto` while it is under a pointer,
     * holds the focus or is selected, `always` at rest too (GAP-608). Rows
     * composed in the default slot take it from here.
     */
    actionsVisibility: {
      type: String as PropType<KozmosTreeActionsVisibility>,
      default: "auto",
    },
    virtualized: { type: Boolean, default: false },
    /** Rows drawn past each edge of the view when virtualized. */
    overscan: { type: Number, default: 8 },
    /** The locale counts are written in; the page's `lang` after mount, else en-US. */
    locale: { type: String, default: undefined },
    /**
     * The box that scrolls a virtualized tree: given a ref or a function, as
     * React's `scrollerRef` is given a ref.
     */
    scrollerRef: {
      type: [Object, Function] as PropType<
        Ref<HTMLDivElement | null> | ((element: HTMLDivElement | null) => void)
      >,
      default: undefined,
    },
    defaultExpandedIds: {
      type: Array as PropType<string[]>,
      default: () => [],
    },
    expandedIds: { type: Array as PropType<string[]>, default: undefined },
    defaultSelectedId: { type: String, default: undefined },
    selectedId: { type: String, default: undefined },
  },
  emits: {
    /** React's onSelectedIdsChange: a multiple or checkable tree's set. */
    "update:selectedIds": (_ids: string[]) => true,
    /** React's onItemContextMenu: a right click or the menu key on a row. */
    itemContextMenu: (_item: KozmosTreeItem, _event: MouseEvent) => true,
    /**
     * v-model:expanded-ids: React's expandedIds with onExpandedChange, a
     * controlled pair, emitted with the same ids just before expandedChange.
     */
    "update:expandedIds": (_ids: string[]) => true,
    /** React's onExpandedChange: the open rows. */
    expandedChange: (_ids: string[]) => true,
    /**
     * v-model:selected-id: React's selectedId with onSelectionChange, a
     * controlled pair: the chosen row's id, emitted just before
     * selectionChange, which carries the row itself.
     */
    "update:selectedId": (_id: string) => true,
    /** React's onSelectionChange: the row chosen. */
    selectionChange: (_item: KozmosTreeItem) => true,
  },
  slots: Object as SlotsType<{
    /** Composed rows, in place of `data`. */
    default?: () => VNode[];
    /** React's renderIcon: a row's icon, given its context. */
    renderIcon?: (context: KozmosTreeItemRenderContext) => VNode[];
    /** React's renderMeta: a row's meta, given its context. */
    renderMeta?: (context: KozmosTreeItemRenderContext) => VNode[];
    /** React's renderActions: a row's actions, given its context. */
    renderActions?: (context: KozmosTreeItemRenderContext) => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const listensContextMenu = useListens("onItemContextMenu");
    // A checkable tree's checks are a multiple tree's set (GAP-277).
    const multiple = () =>
      props.selectionMode === "multiple" || props.checkable;
    const internalExpandedIds = shallowRef(new Set(props.defaultExpandedIds));
    const internalSelectedId = ref(props.defaultSelectedId);
    const internalSelectedIds = shallowRef(new Set(props.defaultSelectedIds));
    const focusedId = ref<string | undefined>(
      (multiple() ? props.defaultSelectedIds?.[0] : props.defaultSelectedId) ??
        findFirstEnabledTreeItemId(props.data),
    );
    const itemRefs = new Map<string, HTMLElement>();
    const expandedSet = computed(
      () => new Set(props.expandedIds ?? Array.from(internalExpandedIds.value)),
    );
    const currentSelectedId = computed(
      () => props.selectedId ?? internalSelectedId.value,
    );
    const selectedSet = computed(() =>
      multiple()
        ? new Set(props.selectedIds ?? Array.from(internalSelectedIds.value))
        : new Set(
            currentSelectedId.value === undefined
              ? []
              : [currentSelectedId.value],
          ),
    );
    const visibleItems = computed(() =>
      flattenTreeItems(props.data, expandedSet.value),
    );
    const visibleById = computed(
      () =>
        new Map(
          visibleItems.value.map((visible) => [visible.item.id, visible]),
        ),
    );
    // Where a range starts: the row last chosen, or moved to without Shift.
    let anchorId: string | undefined = focusedId.value;
    const typeahead: TreeTypeahead = { text: "", timer: 0 };
    let pendingFocusId: string | undefined;
    const root = shallowRef<HTMLDivElement | null>(null);
    const scroller = shallowRef<HTMLDivElement | null>(null);
    // The page's language, read after mount: a server has none to read.
    const pageLocale = ref(TREE_RENDER_LOCALE);
    const locale = () => props.locale ?? pageLocale.value;

    const setExpandedSet = (next: Set<string>) => {
      if (props.expandedIds === undefined) internalExpandedIds.value = next;
      const ids = Array.from(next);
      emit("update:expandedIds", ids);
      emit("expandedChange", ids);
    };
    const setSelectedSet = (next: Set<string>) => {
      if (props.selectedIds === undefined) internalSelectedIds.value = next;
      emit("update:selectedIds", Array.from(next));
    };
    const toggleExpanded = (item: KozmosTreeItem, force?: boolean) => {
      if (!item.children?.length || item.disabled || item.section) return;
      const next = new Set(expandedSet.value);
      const shouldExpand = force ?? !next.has(item.id);
      if (shouldExpand) next.add(item.id);
      else next.delete(item.id);
      setExpandedSet(next);
    };

    // A multiple tree lets go of the rows a collapse hides, in one change,
    // once the collapse has taken effect, from the expanded set drawn. A
    // checkable tree keeps its checks (GAP-277); a single tree its one row.
    watch(expandedSet, (after, before) => {
      if (!multiple() || props.checkable || before === after) return;
      if (Array.from(before).every((id) => after.has(id))) return;
      const hidden = treeHiddenByCollapse(
        props.data,
        before,
        after,
        visibleById.value.keys(),
      );
      const current = selectedSet.value;
      if (Array.from(current).some((id) => hidden.has(id)))
        setSelectedSet(
          new Set(Array.from(current).filter((id) => !hidden.has(id))),
        );
      if (anchorId && hidden.has(anchorId)) anchorId = undefined;
    });

    const selectItem = (item: KozmosTreeItem) => {
      if (
        item.disabled ||
        item.section ||
        (props.checkable && item.checkDisabled)
      )
        return;
      anchorId = item.id;
      if (multiple()) setSelectedSet(new Set([item.id]));
      else if (props.selectedId === undefined)
        internalSelectedId.value = item.id;
      emit("update:selectedId", item.id);
      emit("selectionChange", item);
    };
    const selectRange = (toId: string, add = false) => {
      const next = new Set(add ? selectedSet.value : []);
      for (const id of treeRangeIds(visibleItems.value, anchorId, toId))
        next.add(id);
      setSelectedSet(next);
    };
    // GAP-279 (decision 211): the independent rule's mixed parents.
    const mixedSet = computed(() =>
      props.checkable && props.checkRule === "independent"
        ? collectMixedIds(props.data, selectedSet.value)
        : EMPTY_TREE_IDS,
    );
    const toggleSelected = (item: KozmosTreeItem) => {
      // GAP-533: what would check a row opens one that cannot be checked.
      if (props.checkable && item.checkDisabled) {
        toggleExpanded(item);
        return;
      }
      anchorId = item.id;
      setSelectedSet(
        treeToggledSelection({
          selected: selectedSet.value,
          item,
          data: props.data,
          checkable: props.checkable,
          checkRule: props.checkRule,
          mixed: mixedSet.value,
        }),
      );
    };

    // ---- Virtualisation (GAP-151) ----------------------------------------
    const measuredHeights = new Map<string, number>();
    let rowHeight = treeRowHeight(props.density === "compact");
    const measureVersion = ref(0);
    const scrollTop = ref(0);
    const viewportHeight = ref(0);
    const offsets = computed(() => {
      void measureVersion.value; // a new measurement moves the offsets
      if (!props.virtualized) return [];
      return treeVirtualOffsets(visibleItems.value, measuredHeights, {
        compact: props.density === "compact",
        rowHeight,
        divided: props.divided,
        metaBelow: props.metaPlacement === "below",
        renderMeta: slots.renderMeta !== undefined,
      });
    });
    const scrollRowIntoView = (id: string) => {
      const box = scroller.value;
      if (!props.virtualized || !box) return;
      const index = visibleItems.value.findIndex(
        (visible) => visible.item.id === id,
      );
      if (index < 0) return;
      const view = box.clientHeight || viewportHeight.value;
      const next = treeScrollToShow(
        box.scrollTop,
        offsets.value[index],
        offsets.value[index + 1],
        view,
      );
      if (next !== box.scrollTop) {
        box.scrollTop = next;
        scrollTop.value = next;
      }
    };
    const focusItem = (id: string) => {
      focusedId.value = id;
      scrollRowIntoView(id);
      const node = itemRefs.get(id);
      if (node) node.focus();
      // Out of view, the row is drawn in the next update: focus it then.
      else pendingFocusId = id;
    };

    const activateItem = (item: KozmosTreeItem, event?: MouseEvent) => {
      if (item.disabled || item.section) return;
      // A checkable row's click checks or clears it (GAP-277).
      if (props.checkable) {
        focusedId.value = item.id;
        toggleSelected(item);
        return;
      }
      if (
        multiple() &&
        event &&
        (event.shiftKey || event.ctrlKey || event.metaKey)
      ) {
        focusedId.value = item.id;
        if (event.shiftKey)
          selectRange(item.id, event.ctrlKey || event.metaKey);
        else toggleSelected(item);
        return;
      }
      if (
        props.activationMode === "select" ||
        props.activationMode === "select-toggle"
      )
        selectItem(item);
      if (
        (props.activationMode === "toggle" ||
          props.activationMode === "select-toggle") &&
        item.children?.length
      )
        toggleExpanded(item);
    };

    const handleItemContextMenu = (item: KozmosTreeItem, event: MouseEvent) => {
      if (item.disabled || item.section) return;
      // A checkable tree's menu leaves its checks as they are.
      if (!props.checkable && !selectedSet.value.has(item.id)) selectItem(item);
      focusedId.value = item.id;
      emit("itemContextMenu", item, event);
    };

    const typeAhead = (item: KozmosTreeItem, key: string): boolean => {
      const target = treeTypeAheadTarget(
        typeahead,
        visibleItems.value,
        item.id,
        key,
      );
      if (target === undefined) return false;
      focusItem(target);
      anchorId = target;
      return true;
    };

    const handleItemKeyDown = (item: KozmosTreeItem, event: KeyboardEvent) => {
      if (item.disabled) return;
      const visible = visibleItems.value;
      const currentIndex = visible.findIndex(
        (entry) => entry.item.id === item.id,
      );
      const enabledItems = visible.filter(isEnabledTreeRow);
      const currentEnabledIndex = enabledItems.findIndex(
        (entry) => entry.item.id === item.id,
      );
      const hasChildren = Boolean(item.children?.length);
      const isOpen = expandedSet.value.has(item.id);
      const command = event.ctrlKey || event.metaKey;
      const extend = multiple() && !props.checkable && event.shiftKey;
      const moveTo = (id: string | undefined) => {
        if (!id) return;
        focusItem(id);
        if (extend) selectRange(id);
        else anchorId = id;
      };

      if (
        multiple() &&
        !props.checkable &&
        command &&
        !event.altKey &&
        event.key.toLowerCase() === "a"
      ) {
        event.preventDefault();
        setSelectedSet(new Set(enabledItems.map((entry) => entry.item.id)));
        return;
      }
      // A Space while a word is being typed is type-ahead's.
      if (event.key === " " && typeahead.text !== "") return;

      if (event.key === "*" && !command && !event.altKey) {
        event.preventDefault();
        const here = visible[currentIndex];
        const next = new Set(expandedSet.value);
        for (const entry of visible)
          if (
            isEnabledTreeRow(entry) &&
            entry.parentId === here.parentId &&
            entry.depth === here.depth &&
            entry.item.children?.length
          )
            next.add(entry.item.id);
        if (next.size !== expandedSet.value.size) setExpandedSet(next);
        return;
      }

      if (event.key === "PageDown" || event.key === "PageUp") {
        event.preventDefault();
        const view = props.virtualized
          ? scroller.value?.clientHeight || viewportHeight.value || 400
          : typeof window === "undefined"
            ? 400
            : window.innerHeight / zoomOf(event.currentTarget);
        const [row] = itemRefs.values();
        const page = treePageSize(
          view,
          treeDrawnRowHeight(row, props.density === "compact"),
          props.divided,
        );
        const target =
          event.key === "PageDown"
            ? Math.min(enabledItems.length - 1, currentEnabledIndex + page)
            : Math.max(0, currentEnabledIndex - page);
        moveTo(enabledItems[target]?.item.id);
        return;
      }

      if (props.checkable && (event.key === " " || event.key === "Enter")) {
        event.preventDefault();
        toggleSelected(item);
        return;
      }
      if (event.key === " " && multiple()) {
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
          const depth = visible[currentIndex].depth;
          for (const next of visible.slice(currentIndex + 1)) {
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
        const parentId = visible[currentIndex]?.parentId;
        if (parentId) moveTo(parentId);
      }
    };

    // The tab stop moves off an item that is no longer drawn, or can no
    // longer be used, in the update that says so (GAP-231): to the chosen
    // item if it is drawn and enabled, else the first enabled one.
    const isTabStop = (id: string | undefined) => {
      const visible = id === undefined ? undefined : visibleById.value.get(id);
      return Boolean(visible && isEnabledTreeRow(visible));
    };
    const tabStopId = computed(() => {
      if (isTabStop(focusedId.value)) return focusedId.value;
      const chosen = multiple()
        ? visibleItems.value.find(
            (visible) =>
              isEnabledTreeRow(visible) &&
              selectedSet.value.has(visible.item.id),
          )?.item.id
        : currentSelectedId.value;
      return isTabStop(chosen)
        ? chosen
        : visibleItems.value.find(isEnabledTreeRow)?.item.id;
    });
    watch(
      tabStopId,
      (id) => {
        if (id !== focusedId.value) focusedId.value = id;
      },
      // At once, as React's render sets it, so a tab stop moved while its
      // row was hidden stays moved when the row is drawn again.
      { flush: "sync", immediate: true },
    );

    // After each update: a row waiting for focus, and, virtualised, the rows
    // in view measured, the view's height, and one warning in development
    // for a tree with no height of its own.
    const rowBoxes = new Map<string, HTMLElement>();
    let warnedUnbounded = false;
    const afterUpdate = () => {
      if (pendingFocusId !== undefined) {
        const node = itemRefs.get(pendingFocusId);
        if (node) {
          pendingFocusId = undefined;
          node.focus();
        }
      }
      if (!props.virtualized) return;
      const box = scroller.value;
      if (box && box.clientHeight !== viewportHeight.value)
        viewportHeight.value = box.clientHeight;
      const [row] = itemRefs.values();
      const least = treeDrawnRowHeight(row, props.density === "compact");
      let changed = rowHeight !== least;
      rowHeight = least;
      rowBoxes.forEach((element, id) => {
        const height = element.offsetHeight;
        // 0 is a box with no layout (hidden, or a test's DOM): keep the
        // estimate.
        if (height > 0 && measuredHeights.get(id) !== height) {
          measuredHeights.set(id, height);
          changed = true;
        }
      });
      if (changed) measureVersion.value += 1;
      if (
        process.env.NODE_ENV !== "production" &&
        box &&
        !warnedUnbounded &&
        visibleItems.value.length > TREE_UNBOUNDED_WARNING_ROWS &&
        box.clientHeight > 0 &&
        box.clientHeight >= box.scrollHeight
      ) {
        warnedUnbounded = true;
        console.warn(treeUnboundedWarning(visibleItems.value.length));
      }
    };

    // A tree that scrolls itself, not virtualized, takes no bleed: its
    // strokes would scroll it sideways (GAP-201).
    const scrollsItself = ref(false);
    const readScrollsItself = () => {
      scrollsItself.value =
        !!root.value &&
        !props.virtualized &&
        props.bleed !== undefined &&
        /auto|scroll/.test(getComputedStyle(root.value).overflowY);
    };

    let observer: ResizeObserver | undefined;
    let resizeTimer = 0;
    const observe = () => {
      observer?.disconnect();
      observer = undefined;
      const box = scroller.value;
      if (!props.virtualized || !box || typeof ResizeObserver === "undefined")
        return;
      // In a task after the observer's delivery, as React's state update
      // from it renders: Vue's update would land inside the delivery, and a
      // view whose rows move its size would be a ResizeObserver loop.
      observer = new ResizeObserver(() => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          viewportHeight.value = box.clientHeight;
        });
      });
      observer.observe(box);
    };

    onMounted(() => {
      const lang = treeDocumentLocale();
      if (lang) pageLocale.value = lang;
      afterUpdate();
      readScrollsItself();
      observe();
      watch(
        [
          () => props.virtualized,
          () => props.bleed,
          () => attrs.class,
          () => attrs.style,
        ],
        readScrollsItself,
        { flush: "post" },
      );
      watch(() => props.virtualized, observe, { flush: "post" });
    });
    onUpdated(afterUpdate);
    onBeforeUnmount(() => {
      window.clearTimeout(typeahead.timer);
      window.clearTimeout(resizeTimer);
      observer?.disconnect();
    });

    const setScroller = (element: unknown) => {
      const node = (element as HTMLDivElement | null) ?? null;
      scroller.value = node;
      const target = props.scrollerRef;
      if (typeof target === "function") target(node);
      else if (isRef(target)) target.value = node;
    };

    // The rows this tree draws, and those composed in it, read its values.
    const own: TreeRowContext = {
      divided: () => !!props.divided,
      rowFill: () => props.rowFill,
      metaPlacement: () => props.metaPlacement,
      actionsVisibility: () => props.actionsVisibility,
      disclosurePosition: () => props.disclosurePosition,
      inScroller: () => props.virtualized,
      locale,
    };
    provide(TREE_ROWS, own);

    const sectionHeading = (item: KozmosTreeItem, depth: number) =>
      drawTreeSectionRow(
        {
          name: item.name,
          count: resolveSlot(item.count, sectionContext(item, depth)),
          density: props.density,
          depth,
          indent: props.indent,
        },
        own,
        item.className === undefined ? {} : { class: item.className },
      );

    const nodeRow = (item: KozmosTreeItem, depth: number) => {
      const hasChildren = Boolean(item.children?.length);
      const isOpen = expandedSet.value.has(item.id);
      const isSelected = selectedSet.value.has(item.id);
      const isMixed = props.checkable && mixedSet.value.has(item.id);
      const isFocused = tabStopId.value === item.id;
      const isDisabled = Boolean(item.disabled);
      const visible = visibleById.value.get(item.id);
      const context: KozmosTreeItemRenderContext = {
        item,
        depth,
        hasChildren,
        expanded: isOpen,
        selected: isSelected,
        checked: props.checkable && isSelected && !isMixed,
        mixed: isMixed,
        focused: isFocused,
        disabled: isDisabled,
        toggle: (force) => toggleExpanded(item, force),
        select: () => selectItem(item),
      };
      const itemIcon = resolveSlot(item.icon, context);
      const rendered = renderSlot(slots.renderIcon, context);
      const icon =
        itemIcon !== undefined
          ? itemIcon
          : (rendered ??
            h(hasChildren ? Folder : File, {
              "aria-hidden": "true",
              class: TREE_GLYPH_CLASS,
            }));
      const itemMeta = resolveSlot(item.meta, context);
      const itemActions = resolveSlot(item.actions, context);
      return drawTreeItemRow(
        {
          name: item.name,
          actions:
            itemActions !== undefined
              ? itemActions
              : renderSlot(slots.renderActions, context),
          actionsVisibility: undefined,
          checked: props.checkable
            ? isMixed
              ? "mixed"
              : isSelected
            : undefined,
          checkDisabled: props.checkable && item.checkDisabled,
          count: resolveSlot(item.count, context),
          density: props.density,
          depth,
          disabled: isDisabled,
          disclosurePosition: undefined,
          divided: props.divided,
          expanded: isOpen,
          focusVisible: false,
          hasChildren,
          icon,
          indent: props.indent,
          meta:
            itemMeta !== undefined
              ? itemMeta
              : renderSlot(slots.renderMeta, context),
          metaPlacement: props.metaPlacement,
          rowFill: undefined,
          selected: !props.checkable && isSelected,
          onDisclosureClick: (event) => {
            if (!hasChildren) return;
            event.stopPropagation();
            toggleExpanded(item);
          },
        },
        own,
        {
          ref: (element: unknown) => {
            if (element) itemRefs.set(item.id, element as HTMLElement);
            else itemRefs.delete(item.id);
          },
          tabindex: isDisabled ? -1 : isFocused ? 0 : -1,
          "aria-setsize": visible?.setSize,
          "aria-posinset": visible?.posInSet,
          "data-tree-id": item.id,
          class: item.className,
          onClick: (event: MouseEvent) => activateItem(item, event),
          onContextmenu: listensContextMenu()
            ? (event: MouseEvent) => handleItemContextMenu(item, event)
            : undefined,
          onFocus: () => {
            focusedId.value = item.id;
          },
          onKeydown: (event: KeyboardEvent) => handleItemKeyDown(item, event),
        },
      );
    };

    const treeNode = (item: KozmosTreeItem, depth: number): VNodeChild[] => {
      // A section: its heading, then its items in a group named by it, at
      // its own depth.
      if (item.section)
        return [
          sectionHeading(item, depth),
          item.children?.length
            ? h(
                "div",
                {
                  role: "group",
                  "aria-label": sectionGroupLabel(item, depth, locale()),
                },
                item.children.flatMap((child) => treeNode(child, depth)),
              )
            : null,
        ];
      const isOpen = expandedSet.value.has(item.id);
      return [
        nodeRow(item, depth),
        isOpen && item.children?.length
          ? h(
              "div",
              { role: "group" },
              item.children.flatMap((child) => treeNode(child, depth + 1)),
            )
          : null,
      ];
    };

    /**
     * The rows of a virtualised tree in view, and the focused row wherever
     * it is, with spacers for the rows between them (GAP-151). A section's
     * items drawn together are in a group named by it, keyed by it, so a
     * row keeps its element (and its focus) as the view moves.
     */
    const virtualRows = (): VNodeChild[] | null => {
      const visibleList = visibleItems.value;
      const count = visibleList.length;
      if (count === 0) return null;
      const focused =
        tabStopId.value === undefined
          ? undefined
          : visibleById.value.get(tabStopId.value);
      const indices = treeVirtualIndices({
        count,
        offsets: offsets.value,
        scrollTop: scrollTop.value,
        viewportHeight: viewportHeight.value,
        overscan: props.overscan,
        focusedIndex: focused ? visibleList.indexOf(focused) : -1,
      });
      const at = offsets.value;
      const out: VNodeChild[] = [];
      let block: VNodeChild[] = out;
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
        const section = visibleById.value.get(sectionId);
        const children: VNodeChild[] = [];
        block = children;
        out.push(
          h(
            "div",
            {
              key: `group-${sectionId}-${occurrence}`,
              role: "group",
              "aria-label": section
                ? sectionGroupLabel(section.item, section.depth, locale())
                : undefined,
            },
            children,
          ),
        );
      };
      let previous = -1;
      for (const index of indices) {
        const visible = visibleList[index];
        if (previous === -1 || visible.sectionId !== blockSection)
          openBlock(visible.sectionId);
        const gap = at[index] - at[previous + 1];
        if (gap > 0)
          block.push(
            h("div", {
              key: `gap-${visible.item.id}`,
              "aria-hidden": "true",
              "data-tree-spacer": "",
              style: { height: `${gap}px` },
            }),
          );
        const id = visible.item.id;
        block.push(
          h(
            "div",
            {
              key: id,
              "data-tree-row-box": "",
              ref: (element: unknown) => {
                if (element) rowBoxes.set(id, element as HTMLElement);
                else rowBoxes.delete(id);
              },
            },
            [
              visible.section
                ? sectionHeading(visible.item, visible.depth)
                : nodeRow(visible.item, visible.depth),
            ],
          ),
        );
        previous = index;
      }
      const rest = at[count] - at[previous + 1];
      if (rest > 0)
        out.push(
          h("div", {
            key: "gap-end",
            "aria-hidden": "true",
            "data-tree-spacer": "",
            style: { height: `${rest}px` },
          }),
        );
      return out;
    };

    const onRootKeydown = (event: KeyboardEvent) => {
      callAll(attrs.onKeydown, event);
      if (event.defaultPrevented) return;
      // Type-ahead, on a row of this tree's own.
      const target = event.target as HTMLElement;
      const id = target.getAttribute?.("data-tree-id");
      const visible = id === null ? undefined : visibleById.value.get(id);
      if (
        !visible ||
        !isEnabledTreeRow(visible) ||
        !isTreeTypeAheadKey(event, typeahead.text)
      )
        return;
      // A Space inside a word is always the word's.
      if (typeAhead(visible.item, event.key) || event.key === " ")
        event.preventDefault();
    };

    return () => {
      // The app's keydown is heard first, in onRootKeydown, which takes
      // its place below.
      const { class: className, style, onScroll, ...rest } = attrs;
      const composed = slots.default?.();
      let content: VNodeChild;
      if (composed !== undefined) content = composed;
      else if (props.virtualized) content = virtualRows();
      else content = props.data.flatMap((item) => treeNode(item, 0));
      return h(
        "div",
        {
          ref: (element: unknown) => {
            root.value = element as HTMLDivElement | null;
          },
          role: "tree",
          "aria-label": props.ariaLabel,
          "aria-multiselectable": multiple() || undefined,
          "data-virtualized": props.virtualized || undefined,
          class: cn(
            TREE_CLASS,
            props.virtualized && TREE_VIRTUALIZED_CLASS,
            normalizeClass(className),
          ),
          ...rest,
          onKeydown: onRootKeydown,
          onScroll: props.virtualized ? undefined : onScroll,
          ...(props.bleed === undefined
            ? style === undefined
              ? {}
              : { style }
            : {
                style: [
                  {
                    "--kozmos-tree-bleed": treeBleed(
                      props.bleed,
                      scrollsItself.value,
                    ),
                  },
                  normalizeStyle(style),
                ],
              }),
        },
        props.virtualized
          ? [
              h(
                "div",
                {
                  ref: setScroller,
                  "data-tree-scroller": "",
                  // Out of the Tab order, as React's (GAP-312): Firefox made
                  // the scroll box a Tab stop of its own, before the rows.
                  // Focusable, it is the group its rows sit in, as React's,
                  // so the tree owns no bare box (axe).
                  role: "group",
                  tabindex: "-1",
                  class: TREE_SCROLLER_CLASS,
                  ...((props.divided || props.rowFill === "band") &&
                  props.bleed !== undefined
                    ? { style: TREE_SCROLLER_BLEED_STYLE }
                    : {}),
                  onScroll: (event: Event) => {
                    scrollTop.value = (
                      event.currentTarget as HTMLElement
                    ).scrollTop;
                    callAll(onScroll, event);
                  },
                },
                content as VNode[],
              ),
            ]
          : (content as VNode[]),
      );
    };
  },
});
