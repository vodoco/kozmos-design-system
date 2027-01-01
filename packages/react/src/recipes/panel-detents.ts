// The bottom sheet's detents and the rules that move between them: the
// prototype's, driven and measured (docs/pointr-prototype-initial-sheet-
// 2026-09-20.md §1–§2), shared with the iOS and Compose shells. Pure, so
// every rule is tested without a pointer, and framework-free, so Vue's shell
// builds it in (recipes/index.ts).

import type { PanelDetent } from "@kozmos-ds/product-contracts";

// Where the bottom sheet can rest: a shared contract
// (`@kozmos-ds/product-contracts`), so Vue's shell and its v-model name the
// same type. React re-exports it unchanged.
export type { PanelDetent };

export const PANEL_DETENT_RULES = {
  collapsed: 0.2,
  medium: 0.54,
  large: 0.94,
  /** A collapsed sheet still has to fit the handle and a header row. */
  collapsedFloor: 112,
  /** …but never takes more than this of a short shell. */
  collapsedCap: 0.4,
  /** An anchored peek stays within these shares of the shell. */
  peekFloor: 0.24,
  peekCap: 0.72,
  /** The margin under a peek anchor. */
  peekMargin: 16,
  /** Outside this range there is either no map or no sheet worth showing. */
  minFraction: 0.12,
  maxFraction: 0.94,
} as const;

export interface PanelDetentMeasures {
  /** The sheet's content height, for the content detent; 0 until measured. */
  contentHeight?: number;
  /** The bottom edge of the content's peek anchor from the sheet's top; 0 when none. */
  peekBottom?: number;
  /**
   * The bottom edge of the sheet's panel header from the sheet's top; 0 when
   * there is none. A floor for the collapsed detent, not an anchor: see
   * `panelDetentHeight`.
   */
  headerBottom?: number;
  /** Put away or fitted, the sheet is never taller than its content. */
  hugs?: boolean;
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

/** The collapsed detent when the content marks a peek anchor. */
export function anchoredCollapsedHeight(
  peekBottom: number,
  shellHeight: number,
): number {
  return clamp(
    peekBottom + PANEL_DETENT_RULES.peekMargin,
    shellHeight * PANEL_DETENT_RULES.peekFloor,
    shellHeight * PANEL_DETENT_RULES.peekCap,
  );
}

/** A detent's height in a shell of `shellHeight` pixels. */
export function panelDetentHeight(
  detent: PanelDetent,
  shellHeight: number,
  measures: PanelDetentMeasures = {},
): number {
  const rules = PANEL_DETENT_RULES;
  const largest = shellHeight * rules.large;
  if (detent === "collapsed" && measures.hugs && measures.contentHeight)
    return Math.min(
      measures.contentHeight,
      panelDetentHeight(detent, shellHeight, { ...measures, hugs: false }),
    );
  if (detent === "collapsed") {
    if (measures.peekBottom && measures.peekBottom > 0)
      return anchoredCollapsedHeight(measures.peekBottom, shellHeight);
    const resting = Math.min(
      Math.max(shellHeight * rules.collapsed, rules.collapsedFloor),
      shellHeight * rules.collapsedCap,
    );
    // A panel header stays put above the content, so a collapsed sheet has to
    // show all of it. It raises the resting height only when it would not
    // fit: treated as an anchor, its quarter-of-the-shell floor lifted every
    // search sheet with a small header above the prototype's fifth (row 73).
    if (measures.headerBottom && measures.headerBottom > 0)
      return Math.max(
        resting,
        Math.min(
          measures.headerBottom + rules.peekMargin,
          shellHeight * rules.peekCap,
        ),
      );
    return resting;
  }
  if (detent === "medium") return shellHeight * rules.medium;
  if (detent === "large") return largest;
  if (detent === "content") {
    if (!measures.contentHeight || measures.contentHeight <= 0)
      return shellHeight * rules.medium;
    return clamp(
      measures.contentHeight,
      measures.hugs ? 0 : panelDetentHeight("collapsed", shellHeight, measures),
      largest,
    );
  }
  if ("fraction" in detent)
    return (
      shellHeight * clamp(detent.fraction, rules.minFraction, rules.maxFraction)
    );
  return clamp(detent.height, 0, largest);
}

export function panelDetentKey(detent: PanelDetent): string {
  if (typeof detent === "string") return detent;
  return "fraction" in detent
    ? `fraction:${detent.fraction}`
    : `height:${detent.height}`;
}

export function panelDetentEquals(a: PanelDetent, b: PanelDetent): boolean {
  return panelDetentKey(a) === panelDetentKey(b);
}

/**
 * The offered detents in ascending height, one per distinct height, to the
 * pixel. Of two as tall as a content the sheet hugs it is the content's own,
 * which lays the content out at its own height: under any other it fills the
 * sheet, and would read as tall as the sheet when it shrank.
 */
export function orderPanelDetents(
  detents: readonly PanelDetent[],
  shellHeight: number,
  measures: PanelDetentMeasures = {},
): PanelDetent[] {
  const seen = new Set<number>();
  const heightOf = (detent: PanelDetent) =>
    panelDetentHeight(detent, shellHeight, measures);
  return [...detents]
    .sort(
      (a, b) =>
        Math.round(heightOf(a)) - Math.round(heightOf(b)) ||
        (measures.hugs ? +(b === "content") - +(a === "content") : 0) ||
        heightOf(a) - heightOf(b),
    )
    .filter((detent) => {
      const height = Math.round(heightOf(detent));
      if (seen.has(height)) return false;
      seen.add(height);
      return true;
    });
}

/** The offered detent closest to a height: where a drag snaps once it ends. */
export function nearestPanelDetent(
  detents: readonly PanelDetent[],
  height: number,
  shellHeight: number,
  measures: PanelDetentMeasures = {},
): PanelDetent | undefined {
  let best: PanelDetent | undefined;
  let bestDistance = Infinity;
  for (const detent of orderPanelDetents(detents, shellHeight, measures)) {
    const distance = Math.abs(
      panelDetentHeight(detent, shellHeight, measures) - height,
    );
    if (distance < bestDistance) {
      best = detent;
      bestDistance = distance;
    }
  }
  return best;
}

/** What a drag that starts on the sheet does, decided once at its first move. */
export type PanelDragKind = "content" | "sheet";

/**
 * The prototype's rule: a sideways move is the content's; at the largest
 * detent an upward drag scrolls the content, and a downward one scrolls it
 * back to its top before the sheet moves; below the largest detent every
 * vertical drag moves the sheet.
 */
export function decidePanelDrag(input: {
  dx: number;
  dy: number;
  atLargestDetent: boolean;
  scrollTop: number;
}): PanelDragKind {
  if (Math.abs(input.dx) > Math.abs(input.dy)) return "content";
  if (input.atLargestDetent && (input.dy < 0 || input.scrollTop > 0))
    return "content";
  return "sheet";
}

/** Movement below this reads as a tap rather than a drag. */
export const PANEL_DRAG_SLOP = 6;

export function panelDetentDescription(detent: PanelDetent): string {
  if (detent === "collapsed") return "Collapsed";
  if (detent === "medium") return "Half height";
  if (detent === "large") return "Expanded";
  if (detent === "content") return "Fitted to content";
  if ("fraction" in detent)
    return `${Math.round(detent.fraction * 100)} percent`;
  return `${Math.round(detent.height)} pixels`;
}
