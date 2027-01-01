/**
 * The map shell's public types that are not the product contracts', written
 * out so the package's declarations name nothing outside it but those.
 * `types.check.ts` holds them to the shared recipe's.
 */

/** What a sheet's detents are measured with: React's `PanelDetentMeasures`. */
export interface KozmosPanelDetentMeasures {
  /** The sheet's content height, for the content detent; 0 until measured. */
  contentHeight?: number;
  /** The bottom edge of the content's peek anchor from the sheet's top; 0 when none. */
  peekBottom?: number;
  /**
   * The bottom edge of the sheet's panel header from the sheet's top; 0 when
   * there is none. A floor for the collapsed detent, not an anchor.
   */
  headerBottom?: number;
  /** The content detent is the content's own height, however short it is. */
  hugs?: boolean;
}

/** What a drag that starts on the sheet does: React's `PanelDragKind`. */
export type KozmosPanelDragKind = "content" | "sheet";

/** The shares and floors the named detents are worked out from. */
export interface KozmosPanelDetentRules {
  readonly collapsed: 0.2;
  readonly medium: 0.54;
  readonly large: 0.94;
  /** A collapsed sheet still has to fit the handle and a header row. */
  readonly collapsedFloor: 112;
  /** …but never takes more than this of a short shell. */
  readonly collapsedCap: 0.4;
  /** An anchored peek stays within these shares of the shell. */
  readonly peekFloor: 0.24;
  readonly peekCap: 0.72;
  /** The margin under a peek anchor. */
  readonly peekMargin: 16;
  /** Outside this range there is either no map or no sheet worth showing. */
  readonly minFraction: 0.12;
  readonly maxFraction: 0.94;
}
