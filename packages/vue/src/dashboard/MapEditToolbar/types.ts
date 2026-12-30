import type { KozmosIconComponent } from "@kozmos-ds/icons/vue";

/** What a tool or an action shows and says. */
interface KozmosMapEditToolbarControl {
  /** The product's id for it: what `v-model` and `action` carry. */
  id: string;
  /** The words under the icon, and its accessible name. */
  label: string;
  /** A named export of `@kozmos-ds/icons/vue` (decision 121), drawn at 24. */
  icon: KozmosIconComponent;
  /**
   * Unavailable now. As every Kozmos button, a disabled item is skipped by
   * the keyboard and the pointer. It is drawn as Pointr Cloud draws it, its
   * words and icon lighter with no fill: the toolbar is decision 197's
   * exception to the disabled fill (decision 226).
   */
  disabled?: boolean;
  /**
   * Why a disabled item is unavailable ("Select two areas to merge them"),
   * decision 217 (GAP-284). With it, the disabled item stays in the arrow-key
   * order and under the pointer, says so with `aria-disabled` rather than
   * `disabled`, does nothing when pressed, and shows the reason as its
   * tooltip and accessible description. Without it a disabled item is
   * skipped and shows nothing. Read only with `disabled`; in the More menu
   * it is a disabled entry, as any.
   */
  disabledReason?: string;
  /**
   * More than the label says, shown on hover and keyboard focus ("Double
   * click to finish drawing"). Leave it unset where it would repeat the
   * label: the label is always drawn. A disabled item shows none; one with
   * a `disabledReason` shows the reason instead.
   */
  tooltip?: string;
}

/**
 * A tool: a mode the map is in while it is chosen (Polygon, Adjust, Split).
 * One tool at most is chosen at a time; it is a KozmosToggleButton, pressed.
 */
export interface KozmosMapEditToolbarTool extends KozmosMapEditToolbarControl {
  type: "tool";
}

/** An action: done once when pressed (Undo, Clear, Straighten). */
export interface KozmosMapEditToolbarAction extends KozmosMapEditToolbarControl {
  type: "action";
}

/** A line between two groups of items. */
export interface KozmosMapEditToolbarDivider {
  type: "divider";
}

export type KozmosMapEditToolbarItem =
  | KozmosMapEditToolbarTool
  | KozmosMapEditToolbarAction
  | KozmosMapEditToolbarDivider;
