import type { VNode, VNodeChild } from "vue";

/** React's `TreeDensity`. */
export type KozmosTreeDensity = "default" | "compact";
/** React's `TreeActivationMode`. */
export type KozmosTreeActivationMode = "select" | "toggle" | "select-toggle";
/** One selected row, or a set of them with ranges (GAP-151). */
export type KozmosTreeSelectionMode = "single" | "multiple";
/** Where a row's meta goes: after the name, or on a line under it (GAP-107). */
export type KozmosTreeMetaPlacement = "inline" | "below";
/** When a row's actions are drawn: with the pointer or focus, or at rest too. */
export type KozmosTreeActionsVisibility = "auto" | "always";
/** How a checkable tree's checks above and below a row go together (GAP-277). */
export type KozmosTreeCheckRule = "exclusive" | "independent";
/** Where a row's disclosure goes: before its name, or at its end (GAP-277). */
export type KozmosTreeDisclosurePosition = "start" | "end";
/** How a row's selected and hover fills are drawn (GAP-217, decision 196). */
export type KozmosTreeRowFill = "inset" | "band";
/** A checkable row's check (GAP-279): checked, not, or `"mixed"`. */
export type KozmosTreeItemChecked = boolean | "mixed";

/** What a row's slots and render slots are given: React's `TreeItemRenderContext`. */
export interface KozmosTreeItemRenderContext {
  item: KozmosTreeItem;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
  selected: boolean;
  /** Whether a checkable tree's row is checked (GAP-277); false otherwise. */
  checked: boolean;
  /** Whether a checkable row is mixed (GAP-279, decision 211). */
  mixed: boolean;
  focused: boolean;
  disabled: boolean;
  toggle: (force?: boolean) => void;
  select: () => void;
}

/**
 * What an item draws in a slot of its row: text, a number, a VNode (an icon
 * drawn with `h`), `null` for nothing, or a function of the row's context
 * that returns one. React's `TreeItemSlot`, whose nodes are ReactNodes.
 */
export type KozmosTreeItemSlot =
  | VNodeChild
  | ((context: KozmosTreeItemRenderContext) => VNodeChild);

/**
 * One item of a Tree's `data`, as React's `TreeItem`: its id, name and
 * children, disabled, a section heading (GAP-151), the words type-ahead
 * reads, and what its row draws as its icon, count, meta and actions.
 * React's `name` and slots are ReactNodes; Vue's are text, numbers or VNodes
 * (`KozmosTreeItemSlot`), what Vue draws in a row.
 */
export interface KozmosTreeItem {
  id: string;
  name: string | number | VNode;
  children?: KozmosTreeItem[];
  disabled?: boolean;
  /**
   * In a `checkable` tree, a row whose check cannot be changed, but which
   * opens and takes focus as any row does (GAP-533): its box is drawn
   * disabled and the row is `aria-disabled`. A press, Space and Enter open
   * and close it instead. `disabled` closes the whole row.
   */
  checkDisabled?: boolean;
  section?: boolean;
  textValue?: string;
  icon?: KozmosTreeItemSlot;
  count?: KozmosTreeItemSlot;
  meta?: KozmosTreeItemSlot;
  actions?: KozmosTreeItemSlot;
  className?: string;
}
