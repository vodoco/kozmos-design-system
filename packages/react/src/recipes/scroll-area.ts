/**
 * ScrollArea's recipe: the classes its outer box and its scrolling,
 * keyboard-focusable viewport are drawn with, for every framework that
 * draws one. React's `ScrollArea` and Vue's `KozmosScrollArea` draw from it.
 * Framework-free (`recipes.framework-free.test.ts`).
 */

export type ScrollAreaOrientation = "vertical" | "horizontal" | "both";
export type ScrollAreaSnap = "none" | "x" | "y" | "both";

/**
 * The outer box. A vertical scroller needs a bounded height or it has
 * nothing to scroll. A horizontal one does not, and assuming `h-full` for
 * both meant that inside an auto-height column — a `Stack`, say — the
 * height resolved to 0 and the content vanished. Found while rebuilding the
 * SDK's POI detail card, whose action row scrolls sideways and disappeared
 * entirely.
 */
export function scrollAreaClasses(orientation: ScrollAreaOrientation) {
  return [
    "relative w-full overflow-hidden",
    ...(orientation !== "horizontal" ? ["h-full"] : []),
  ];
}

/**
 * The viewport: it scrolls, takes focus and draws the ring when the
 * keyboard reaches it. A hidden scrollbar uses the standard property, and
 * the WebKit pseudo-element for the floor's Chromium before 121 and Safari
 * before 18.2. (IE's -ms-overflow-style is gone: no browser that runs
 * @scope read it.)
 */
export function scrollAreaViewportClasses(
  orientation: ScrollAreaOrientation,
  hideScrollbar: boolean,
  snap: ScrollAreaSnap,
) {
  return [
    "w-full rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
    ...(orientation !== "horizontal" ? ["h-full"] : []),
    ...(orientation === "vertical"
      ? ["overflow-y-auto overflow-x-hidden"]
      : []),
    ...(orientation === "horizontal"
      ? ["overflow-x-auto overflow-y-hidden text-nowrap"]
      : []),
    ...(orientation === "both" ? ["overflow-auto"] : []),
    ...(hideScrollbar
      ? ["[&::-webkit-scrollbar]:hidden [scrollbar-width:none]"]
      : []),
    ...(snap === "x" ? ["snap-x snap-mandatory"] : []),
    ...(snap === "y" ? ["snap-y snap-mandatory"] : []),
    ...(snap === "both" ? ["snap-both snap-mandatory"] : []),
  ];
}
