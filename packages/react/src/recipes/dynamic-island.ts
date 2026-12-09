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

/**
 * Apple's sizes, in CSS px (iOS points), that every platform and Figma
 * draws. Read by `scripts/check-figma-painters.mjs`.
 */
export const DYNAMIC_ISLAND_SIZES = {
  compactWidth: 240,
  compactHeight: 36.67,
  minimalMinWidth: 36.67,
  minimalMaxWidth: 45,
  minimalHeight: 36.67,
  expandedInset: 11,
  expandedMaxWidth: 408,
  expandedMinHeight: 84,
  expandedMaxHeight: 160,
  expandedRadius: 32,
  pillRadius: 100,
  /** The 16 glyph a compact leading slot may start with. */
  compactGlyph: 16,
} as const;

/**
 * How far a 16 glyph that starts the compact leading slot sits from the
 * capsule's round end: concentric with it, (36.67 - 16) / 2 (decision 238,
 * GAP-341). Words, in either slot, keep 16.
 */
export const DYNAMIC_ISLAND_COMPACT_GLYPH_INSET =
  (DYNAMIC_ISLAND_SIZES.compactHeight - DYNAMIC_ISLAND_SIZES.compactGlyph) / 2;

/** The fixed box the island is centred in, at the top of the window. */
export const DYNAMIC_ISLAND_ANCHOR_CLASS =
  "fixed top-4 left-1/2 -translate-x-1/2 z-[100]";

/** The island: black in both themes (it sits in a dark ThemeProvider). */
export const DYNAMIC_ISLAND_CLASS =
  "kozmos-dynamic-island bg-background text-foreground overflow-hidden shadow-overlay relative max-w-[calc(100vw-22px)]";

/**
 * Each state's content layer. A compact leading slot that starts with a 16
 * glyph sits it concentric with the capsule's round end,
 * `--kozmos-dynamic-island-glyph-inset` from it (the island's style writes
 * it from the height); words, in either slot, keep 16. The expanded layer is
 * as wide as the expanded island and as tall as its content, which is what
 * the island's height follows; the minimal layer centres its content, whose
 * own width the island's follows.
 */
export const DYNAMIC_ISLAND_LAYER_CLASSES = {
  compact:
    "kozmos-dynamic-island-layer kozmos-dynamic-island-compact absolute inset-0 flex items-center justify-between px-4 has-[>:first-child>svg:first-child]:ps-[var(--kozmos-dynamic-island-glyph-inset)]",
  expanded:
    "kozmos-dynamic-island-layer kozmos-dynamic-island-expanded absolute start-0 top-0 w-[min(calc(100vw-22px),408px)] p-4",
  minimal:
    "kozmos-dynamic-island-layer kozmos-dynamic-island-minimal absolute inset-0 flex items-center justify-center",
} as const satisfies Record<DynamicIslandStateName, string>;

/** The two ends of the compact layer: leading and trailing. */
export const DYNAMIC_ISLAND_COMPACT_SLOT_CLASS =
  "flex items-center select-none";

/**
 * The minimal layer's content, at its own width (it never shrinks to the
 * island's): what the island's width hugs, from 36.67 to 45.
 */
export const DYNAMIC_ISLAND_MINIMAL_CONTENT_CLASS =
  "kozmos-dynamic-island-minimal-content flex shrink-0 items-center justify-center";

/**
 * The expanded regions, ActivityKit's `DynamicIslandExpandedRegion`s:
 * leading and trailing at the two ends of a top row, center under them, and
 * bottom across the full width, last. 8 between rows and between the two
 * ends. Drawn in place of `expandedContent` when any is given.
 */
export type DynamicIslandRegionName =
  | "leading"
  | "trailing"
  | "center"
  | "bottom";

export const DYNAMIC_ISLAND_REGIONS_CLASS =
  "kozmos-dynamic-island-regions flex flex-col gap-2";

/** The top row, holding the leading and the trailing region. */
export const DYNAMIC_ISLAND_REGION_ROW_CLASS =
  "kozmos-dynamic-island-region-row flex items-center justify-between gap-2";

export const DYNAMIC_ISLAND_REGION_CLASSES = {
  leading:
    "kozmos-dynamic-island-region-leading flex min-w-0 items-center justify-start",
  trailing:
    "kozmos-dynamic-island-region-trailing flex min-w-0 items-center justify-end",
  center:
    "kozmos-dynamic-island-region-center flex min-w-0 items-center justify-center",
  bottom: "kozmos-dynamic-island-region-bottom min-w-0",
} as const satisfies Record<DynamicIslandRegionName, string>;

/**
 * What the island measured of its content: the expanded layer's height, its
 * 16 padding included, and the minimal content's width. Unmeasured (a server
 * render, or before the first layout), each state takes its least size.
 */
export interface DynamicIslandMeasured {
  expandedHeight?: number;
  minimalWidth?: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * The size each state draws, written on the island's `style` so a caller's
 * `style` cannot override it (framer-motion's animated values won the same
 * way). Each is a CSS length, so a framework that adds no unit to a number
 * (Vue) writes what React writes. Lengths in px so the island's transition
 * can move them: a browser does not move a size to or from `auto`.
 */
export function dynamicIslandSize(
  state: DynamicIslandStateName,
  measured: DynamicIslandMeasured = {},
): {
  width: string;
  maxWidth: string;
  height: string;
  borderRadius: string;
  "--kozmos-dynamic-island-glyph-inset": string;
} {
  const s = DYNAMIC_ISLAND_SIZES;
  const width =
    state === "expanded"
      ? `calc(100vw - ${2 * s.expandedInset}px)`
      : state === "minimal"
        ? `${clamp(measured.minimalWidth ?? 0, s.minimalMinWidth, s.minimalMaxWidth)}px`
        : `${s.compactWidth}px`;
  const height =
    state === "expanded"
      ? `${clamp(measured.expandedHeight ?? 0, s.expandedMinHeight, s.expandedMaxHeight)}px`
      : state === "minimal"
        ? `${s.minimalHeight}px`
        : `${s.compactHeight}px`;
  return {
    width,
    maxWidth: `${s.expandedMaxWidth}px`,
    height,
    borderRadius: `${state === "expanded" ? s.expandedRadius : s.pillRadius}px`,
    "--kozmos-dynamic-island-glyph-inset": `${DYNAMIC_ISLAND_COMPACT_GLYPH_INSET}px`,
  };
}

/**
 * Whether two measures are the same, so a framework re-renders only when
 * the content's size has changed.
 */
export function dynamicIslandMeasuredEqual(
  a: DynamicIslandMeasured,
  b: DynamicIslandMeasured,
): boolean {
  return (
    a.expandedHeight === b.expandedHeight && a.minimalWidth === b.minimalWidth
  );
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
