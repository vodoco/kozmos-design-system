/**
 * DynamicIsland's recipe: the fixed anchor, the island and its three content
 * layers, and the size each state draws, for every framework that draws one.
 * React's `DynamicIsland` and Vue's `KozmosDynamicIsland` both build their
 * elements from it. Framework-free (`recipes.framework-free.test.ts`).
 *
 * The motion is Kozmos's own (GAP-293): the island's width, height and corner
 * move by the owned `.kozmos-dynamic-island` transition, and each content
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

/** The fixed box the island is centred in, at the top of the window. */
export const DYNAMIC_ISLAND_ANCHOR_CLASS =
  "fixed top-4 left-1/2 -translate-x-1/2 z-[100]";

/** The island: black in both themes (it sits in a dark ThemeProvider). */
export const DYNAMIC_ISLAND_CLASS =
  "kozmos-dynamic-island bg-background text-foreground overflow-hidden shadow-overlay relative max-w-[calc(100vw-32px)]";

/**
 * Each state's content layer. A compact leading slot that starts with a 16
 * glyph sits it concentric with the capsule's round end, (44 - 16) / 2 = 14
 * from it (GAP-341, decision 238); words, in either slot, keep 16.
 */
export const DYNAMIC_ISLAND_LAYER_CLASSES = {
  compact:
    "kozmos-dynamic-island-layer kozmos-dynamic-island-compact absolute inset-0 flex items-center justify-between px-4 has-[>:first-child>svg:first-child]:ps-3.5",
  expanded:
    "kozmos-dynamic-island-layer kozmos-dynamic-island-expanded absolute inset-0 p-4",
  minimal:
    "kozmos-dynamic-island-layer kozmos-dynamic-island-minimal absolute inset-0 flex items-center justify-center",
} as const satisfies Record<DynamicIslandStateName, string>;

/** The two ends of the compact layer: leading and trailing. */
export const DYNAMIC_ISLAND_COMPACT_SLOT_CLASS =
  "flex items-center select-none";

/**
 * The size each state draws, written on the island's `style` so a caller's
 * `style` cannot override it (framer-motion's animated values won the same
 * way). Expanded fills the window less 16 on each side, up to 360. Each is
 * a CSS length, so a framework that adds no unit to a number (Vue) writes
 * what React writes.
 */
export function dynamicIslandSize(state: DynamicIslandStateName): {
  width: string;
  maxWidth: string;
  height: string;
  borderRadius: string;
} {
  return {
    width:
      state === "expanded"
        ? "calc(100vw - 32px)"
        : state === "minimal"
          ? "56px"
          : "240px",
    maxWidth: "360px",
    height:
      state === "expanded" ? "160px" : state === "minimal" ? "56px" : "44px",
    borderRadius: state === "expanded" ? "32px" : "100px",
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
