import type { PanelDetent } from "@kozmos-ds/product-contracts";
import * as recipe from "#kozmos-recipes";
import type {
  KozmosPanelDetentMeasures,
  KozmosPanelDetentRules,
  KozmosPanelDragKind,
} from "./types";

/**
 * What React exports beside its AdaptiveMapShell, under React's names: the
 * sheet's detents and the rules that move between them, the shared recipe's
 * own (`recipes/panel-detents.ts`, `recipes/adaptive-map-shell.ts`). Each is
 * given its type here, so the package's declarations name nothing outside it
 * but the contracts.
 */

/** Marks the row the sheet's smallest detent rests on: `v-bind` it onto that element. */
export const panelPeekAnchorProps: {
  readonly "data-kozmos-peek-anchor": "";
} = recipe.panelPeekAnchorProps;

/** The detents a bottom sheet offers unless told otherwise; it rests at medium. */
export const DEFAULT_PANEL_DETENTS: readonly PanelDetent[] =
  recipe.DEFAULT_PANEL_DETENTS;

export const PANEL_DETENT_RULES: KozmosPanelDetentRules =
  recipe.PANEL_DETENT_RULES;

/** Movement below this reads as a tap rather than a drag. */
export const PANEL_DRAG_SLOP: 6 = recipe.PANEL_DRAG_SLOP;

/** The collapsed detent when the content marks a peek anchor. */
export const anchoredCollapsedHeight: (
  peekBottom: number,
  shellHeight: number,
) => number = recipe.anchoredCollapsedHeight;

/** A detent's height in a shell of `shellHeight` pixels. */
export const panelDetentHeight: (
  detent: PanelDetent,
  shellHeight: number,
  measures?: KozmosPanelDetentMeasures,
) => number = recipe.panelDetentHeight;

export const panelDetentEquals: (a: PanelDetent, b: PanelDetent) => boolean =
  recipe.panelDetentEquals;

/** The offered detents in ascending height, one per distinct height. */
export const orderPanelDetents: (
  detents: readonly PanelDetent[],
  shellHeight: number,
  measures?: KozmosPanelDetentMeasures,
) => PanelDetent[] = recipe.orderPanelDetents;

/** The offered detent closest to a height: where a drag snaps once it ends. */
export const nearestPanelDetent: (
  detents: readonly PanelDetent[],
  height: number,
  shellHeight: number,
  measures?: KozmosPanelDetentMeasures,
) => PanelDetent | undefined = recipe.nearestPanelDetent;

/**
 * What a drag on the sheet moves: a sideways move is the content's; at the
 * largest detent an upward drag scrolls the content, and a downward one
 * scrolls it back to its top before the sheet moves; below the largest
 * detent every vertical drag moves the sheet.
 */
export const decidePanelDrag: (input: {
  dx: number;
  dy: number;
  atLargestDetent: boolean;
  scrollTop: number;
}) => KozmosPanelDragKind = recipe.decidePanelDrag;

export const panelDetentDescription: (detent: PanelDetent) => string =
  recipe.panelDetentDescription;
