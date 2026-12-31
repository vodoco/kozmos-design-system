import React from "react";
import { Presence } from "@radix-ui/react-presence";
import { cn } from "../../utils";
import { ThemeProvider } from "../ThemeProvider";
import {
  DYNAMIC_ISLAND_ANCHOR_CLASS,
  DYNAMIC_ISLAND_CLASS,
  DYNAMIC_ISLAND_COMPACT_SLOT_CLASS,
  DYNAMIC_ISLAND_MINIMAL_CONTENT_CLASS,
  DYNAMIC_ISLAND_REGION_CLASS,
  DYNAMIC_ISLAND_REGION_ROW_CLASS,
  DYNAMIC_ISLAND_REGIONS_CLASS,
  DYNAMIC_ISLAND_STATES,
  dynamicIslandLayerClass,
  dynamicIslandLayerState,
  dynamicIslandSize,
} from "../../recipes/dynamic-island";

export type DynamicIslandState = "compact" | "expanded" | "minimal";

export interface DynamicIslandProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  islandState?: DynamicIslandState;
  compactLeading?: React.ReactNode;
  compactTrailing?: React.ReactNode;
  /**
   * The expanded island's content, laid out freely. Drawn when no expanded
   * region is given.
   */
  expandedContent?: React.ReactNode;
  /**
   * The expanded island's leading region, ActivityKit's
   * `DynamicIslandExpandedRegion(.leading)`: the start of a top row. Any
   * region given draws the regions in place of `expandedContent`.
   */
  expandedLeading?: React.ReactNode;
  /** The trailing region: the end of the top row. */
  expandedTrailing?: React.ReactNode;
  /** The center region: under the top row, centred. */
  expandedCenter?: React.ReactNode;
  /** The bottom region: across the full width, last. */
  expandedBottom?: React.ReactNode;
  minimalContent?: React.ReactNode;
}

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * A ref that keeps `box` on the element, as Presence mounts and unmounts the
 * layer, with a ResizeObserver of its own that measures whenever the element
 * resizes, and measures the element as it arrives: Presence mounts a layer
 * in a render of its own, after the island's. The observer goes when the
 * element does: React hands the ref null then, the island's unmount too.
 */
function observedRef(
  box: React.MutableRefObject<HTMLDivElement | null>,
  measure: () => void,
) {
  let observer: ResizeObserver | undefined;
  return (node: HTMLDivElement | null) => {
    observer?.disconnect();
    box.current = node;
    if (node) {
      if (typeof ResizeObserver !== "undefined")
        (observer = new ResizeObserver(measure)).observe(node);
      measure();
    }
  };
}

const given = (node: React.ReactNode) =>
  node !== undefined && node !== null && node !== false;

const DynamicIsland = React.forwardRef<HTMLDivElement, DynamicIslandProps>(
  (
    {
      className,
      style,
      islandState = "compact",
      compactLeading,
      compactTrailing,
      expandedContent,
      expandedLeading,
      expandedTrailing,
      expandedCenter,
      expandedBottom,
      minimalContent,
      ...props
    },
    ref,
  ) => {
    // The first state is drawn still, and every state after it moves in
    // (framer-motion's `initial={false}` until GAP-293): the island and its
    // layers carry `data-motion` from the first change on.
    const [firstState] = React.useState(islandState);
    const [moved, setMoved] = React.useState(false);
    if (!moved && islandState !== firstState) setMoved(true);

    // Expanded is as tall as its content and minimal as wide (decision 240):
    // the island measures both after each layout, before the browser paints,
    // and again when either resizes, and writes the size in px, which its
    // transition can move.
    // Each is a number, so React skips the render when a measure is the same.
    const [expandedHeight, setExpandedHeight] = React.useState<number>();
    const [minimalWidth, setMinimalWidth] = React.useState<number>();
    const expandedLayer = React.useRef<HTMLDivElement | null>(null);
    const minimalContentBox = React.useRef<HTMLDivElement | null>(null);
    const measure = React.useCallback(() => {
      // A layer that is not drawn keeps its last measure.
      if (expandedLayer.current)
        setExpandedHeight(expandedLayer.current.offsetHeight);
      if (minimalContentBox.current)
        setMinimalWidth(minimalContentBox.current.offsetWidth);
    }, []);
    useIsomorphicLayoutEffect(measure);
    const expandedRef = React.useMemo(
      () => observedRef(expandedLayer, measure),
      [measure],
    );
    const minimalRef = React.useMemo(
      () => observedRef(minimalContentBox, measure),
      [measure],
    );

    // The regions, drawn in place of `expandedContent` when any is given.
    const region = (name: string, node?: React.ReactNode) => (
      <div className={DYNAMIC_ISLAND_REGION_CLASS + name}>{node}</div>
    );
    const top = given(expandedLeading) || given(expandedTrailing);

    const content: Record<DynamicIslandState, React.ReactNode> = {
      compact: (
        <>
          <div className={DYNAMIC_ISLAND_COMPACT_SLOT_CLASS}>
            {compactLeading}
          </div>
          <div className={DYNAMIC_ISLAND_COMPACT_SLOT_CLASS}>
            {compactTrailing}
          </div>
        </>
      ),
      expanded:
        top || given(expandedCenter) || given(expandedBottom) ? (
          <div className={DYNAMIC_ISLAND_REGIONS_CLASS}>
            {top ? (
              <div className={DYNAMIC_ISLAND_REGION_ROW_CLASS}>
                {region("leading", expandedLeading)}
                {region("trailing", expandedTrailing)}
              </div>
            ) : null}
            {given(expandedCenter) ? region("center", expandedCenter) : null}
            {given(expandedBottom) ? region("bottom", expandedBottom) : null}
          </div>
        ) : (
          expandedContent
        ),
      minimal: (
        <div className={DYNAMIC_ISLAND_MINIMAL_CONTENT_CLASS} ref={minimalRef}>
          {minimalContent}
        </div>
      ),
    };

    return (
      <div className={DYNAMIC_ISLAND_ANCHOR_CLASS} ref={ref}>
        {/* The island is black in both themes, as the device's is, so it and
            what sits in it take the dark theme: a nested provider, as SwiftUI
            scopes its island to the dark scheme and Compose to the dark
            palette. It was bg-foreground until 2026-09-22, which turned
            light in dark mode. */}
        <ThemeProvider theme="dark">
          <div
            className={cn(DYNAMIC_ISLAND_CLASS, className)}
            // It stands away from focus, so its new state is said (GAP-333):
            // the layer that comes in, by itself. Words that change in place,
            // a distance counting down, are not. An app that says the turns
            // itself passes `aria-live="off"`.
            role="status"
            aria-live="polite"
            aria-relevant="additions"
            aria-atomic="false"
            {...props}
            data-motion={moved ? "" : undefined}
            style={{
              ...style,
              ...(dynamicIslandSize(
                islandState,
                expandedHeight,
                minimalWidth,
              ) as React.CSSProperties),
            }}
          >
            {/* Each layer stays drawn while it leaves (Presence waits for
                its exit animation), so the old and new content cross as
                they did under framer-motion's AnimatePresence. */}
            {DYNAMIC_ISLAND_STATES.map((layer) => (
              <Presence key={layer} present={islandState === layer}>
                <div
                  data-state={dynamicIslandLayerState(layer, islandState)}
                  data-motion={moved ? "" : undefined}
                  className={dynamicIslandLayerClass(layer)}
                  ref={layer === "expanded" ? expandedRef : undefined}
                >
                  {content[layer]}
                </div>
              </Presence>
            ))}
          </div>
        </ThemeProvider>
      </div>
    );
  },
);

DynamicIsland.displayName = "DynamicIsland";

export { DynamicIsland };
