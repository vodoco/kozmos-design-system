/**
 * DynamicIsland's recipe: the fixed anchor, the island and its three content
 * layers, the expanded regions, and the size each state draws, for every
 * framework that draws one. React's `DynamicIsland` and Vue's
 * `KozmosDynamicIsland` both build their elements from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 *
 * The sizes are Apple's (decision 240, 9 Dec 2026: GAP-343, GAP-346): the
 * HIG's Live Activities > Specifications > iOS dimensions. Compact is 36.67
 * tall (Apple gives its regions' widths, 52.33 and 62.33, not a total, so it
 * keeps 240); minimal is 36.67 tall and hugs its content from 36.67, a
 * circle, to 45, an oval; expanded is the window less 11 at each side, 371
 * on a 393 window and at most 408, and as tall as its content from 84 to 160,
 * clipped beyond, as iOS clips it.
 *
 * The motion is Kozmos's own (GAP-293): the island's width, height and corner
 * move by the owned `.kozmos-dynamic-island` transition once it has changed
 * state (`data-motion`: the first state is drawn still), and each content
 * layer enters and leaves by the owned keyframes on its `data-state`, kept
 * drawn while it leaves by Presence (Radix's in React, Reka's in Vue). Both
 * stop under `prefers-reduced-motion: reduce` and the design config's
 * reduced motion, where a layer that leaves is gone at once.
 */

export type DynamicIslandStateName = "compact" | "expanded" | "minimal";

/** The order the layers are drawn in, whichever is shown. */
export const DYNAMIC_ISLAND_STATES = [
  "compact",
  "expanded",
  "minimal",
] as const satisfies readonly DynamicIslandStateName[];

/*
 * Apple's sizes, in CSS px (iOS points), that every platform and Figma
 * draws, each its own constant, so a minifier writes the number where it is
 * used rather than shipping a table of names (decision 240's bundle trim).
 */
const COMPACT_WIDTH = 240;
const COMPACT_HEIGHT = 36.67;
const MINIMAL_MIN_WIDTH = 36.67;
const MINIMAL_MAX_WIDTH = 45;
const MINIMAL_HEIGHT = 36.67;
const EXPANDED_INSET = 11;
const EXPANDED_MAX_WIDTH = 408;
const EXPANDED_MIN_HEIGHT = 84;
const EXPANDED_MAX_HEIGHT = 160;
const EXPANDED_RADIUS = 32;
const PILL_RADIUS = 100;
/** The 16 glyph a compact leading slot may start with. */
const COMPACT_GLYPH = 16;

/**
 * Apple's sizes, by name. Read by `scripts/check-figma-painters.mjs`, which
 * resolves each name to its constant above.
 */
export const DYNAMIC_ISLAND_SIZES = {
  compactWidth: COMPACT_WIDTH,
  compactHeight: COMPACT_HEIGHT,
  minimalMinWidth: MINIMAL_MIN_WIDTH,
  minimalMaxWidth: MINIMAL_MAX_WIDTH,
  minimalHeight: MINIMAL_HEIGHT,
  expandedInset: EXPANDED_INSET,
  expandedMaxWidth: EXPANDED_MAX_WIDTH,
  expandedMinHeight: EXPANDED_MIN_HEIGHT,
  expandedMaxHeight: EXPANDED_MAX_HEIGHT,
  expandedRadius: EXPANDED_RADIUS,
  pillRadius: PILL_RADIUS,
  compactGlyph: COMPACT_GLYPH,
} as const;

/**
 * How far a 16 glyph that starts the compact leading slot sits from the
 * capsule's round end: concentric with it, (36.67 - 16) / 2 (decision 238,
 * GAP-341). Words, in either slot, keep 16. Drawn by the owned CSS, which
 * `e2e/DynamicIslandMotion.spec.tsx` holds to this.
 */
export const DYNAMIC_ISLAND_COMPACT_GLYPH_INSET =
  (COMPACT_HEIGHT - COMPACT_GLYPH) / 2;

/** The fixed box the island is centred in, at the top of the window. */
export const DYNAMIC_ISLAND_ANCHOR_CLASS =
  "fixed top-4 left-1/2 -translate-x-1/2 z-[100]";

/**
 * The island: black in both themes (it sits in a dark ThemeProvider), and
 * without a shadow, as iOS draws one.
 */
export const DYNAMIC_ISLAND_CLASS =
  "kozmos-dynamic-island bg-background text-foreground overflow-hidden relative max-w-[calc(100vw/var(--kozmos-zoom,1)-22px)]";

/**
 * Each state's content layer, laid out by owned CSS
 * (`packages/styles/src/styles/owned-components.css`), not utilities: the
 * stylesheet carries the layout once, and neither framework's JavaScript
 * does. Compact and minimal fill the island, their content centred across:
 * compact's ends 16 in from its sides, except a 16 glyph that starts the
 * leading slot, which sits concentric with the capsule's round end,
 * `DYNAMIC_ISLAND_COMPACT_GLYPH_INSET` from it (the browser suite holds the
 * owned rule to it); words, in either slot, keep 16. The expanded layer, 16
 * inside, is as wide as the expanded island (the window less 22, at most
 * 408) and as tall as its content, which is what the island's height
 * follows; the minimal layer centres its content, whose own width the
 * island's follows.
 */
export function dynamicIslandLayerClass(layer: DynamicIslandStateName) {
  return `kozmos-dynamic-island-layer kozmos-dynamic-island-${layer}`;
}

/** The two ends of the compact layer: leading and trailing. */
export const DYNAMIC_ISLAND_COMPACT_SLOT_CLASS =
  "flex items-center select-none";

/**
 * The minimal layer's content, at its own width (it never shrinks to the
 * island's; owned CSS lays it out): what the island's width hugs, from 36.67
 * to 45.
 */
export const DYNAMIC_ISLAND_MINIMAL_CONTENT_CLASS =
  "kozmos-dynamic-island-minimal-content";

/**
 * The expanded regions, ActivityKit's `DynamicIslandExpandedRegion`s:
 * leading and trailing at the two ends of a top row, center under them, and
 * bottom across the full width, last. 8 between rows and between the two
 * ends (owned CSS). Drawn in place of `expandedContent` when any is given.
 */
export type DynamicIslandRegionName =
  | "leading"
  | "trailing"
  | "center"
  | "bottom";

export const DYNAMIC_ISLAND_REGIONS_CLASS = "kozmos-dynamic-island-regions";

/** Each region's class is this and its name. */
export const DYNAMIC_ISLAND_REGION_CLASS = "kozmos-dynamic-island-region-";

/** The top row's, which holds the leading and the trailing region. */
export const DYNAMIC_ISLAND_REGION_ROW_CLASS =
  "kozmos-dynamic-island-region-row";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * The size each state draws, written on the island's `style` so a caller's
 * `style` cannot override it (framer-motion's animated values won the same
 * way). Each is a CSS length, so a framework that adds no unit to a number
 * (Vue) writes what React writes. Lengths in px so the island's transition
 * can move them: a browser does not move a size to or from `auto`.
 *
 * `expandedHeight` and `minimalWidth` are what the island measured of its
 * content: the expanded layer's height, its 16 padding included, and the
 * minimal content's width. Unmeasured (a server render, or before the first
 * layout), each state takes its least size.
 */
export function dynamicIslandSize(
  state: DynamicIslandStateName,
  expandedHeight = 0,
  minimalWidth = 0,
): {
  width: string;
  maxWidth: string;
  height: string;
  borderRadius: string;
} {
  const expanded = state === "expanded";
  const minimal = state === "minimal";
  return {
    width: expanded
      ? `calc(100vw/var(--kozmos-zoom,1) - ${2 * EXPANDED_INSET}px)`
      : `${minimal ? clamp(minimalWidth, MINIMAL_MIN_WIDTH, MINIMAL_MAX_WIDTH) : COMPACT_WIDTH}px`,
    maxWidth: `${EXPANDED_MAX_WIDTH}px`,
    height: `${expanded ? clamp(expandedHeight, EXPANDED_MIN_HEIGHT, EXPANDED_MAX_HEIGHT) : minimal ? MINIMAL_HEIGHT : COMPACT_HEIGHT}px`,
    borderRadius: `${expanded ? EXPANDED_RADIUS : PILL_RADIUS}px`,
  };
}

/**
 * A layer's `data-state`: `open` while its state is shown, `closed` while it
 * leaves. `data-motion` is set only once the island has changed state since
 * it mounted, so the first state is drawn still (framer-motion's
 * `initial={false}`) and every later one enters by its keyframes.
 */
export function dynamicIslandLayerState(
  layer: DynamicIslandStateName,
  shown: DynamicIslandStateName,
): "open" | "closed" {
  return layer === shown ? "open" : "closed";
}
