import React from "react";
import { Presence } from "@radix-ui/react-presence";
import { cn } from "../../utils";
import { ThemeProvider } from "../ThemeProvider";
import {
  DYNAMIC_ISLAND_ANCHOR_CLASS,
  DYNAMIC_ISLAND_CLASS,
  DYNAMIC_ISLAND_COMPACT_SLOT_CLASS,
  DYNAMIC_ISLAND_LAYER_CLASSES,
  DYNAMIC_ISLAND_MINIMAL_CONTENT_CLASS,
  DYNAMIC_ISLAND_REGION_CLASSES,
  DYNAMIC_ISLAND_REGION_ROW_CLASS,
  DYNAMIC_ISLAND_REGIONS_CLASS,
  DYNAMIC_ISLAND_STATES,
  dynamicIslandLayerState,
  dynamicIslandMeasuredEqual,
  dynamicIslandSize,
  type DynamicIslandMeasured,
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
 * A ref that keeps `box` on the element and the observer on it, as Presence
 * mounts and unmounts the layer, and measures the element as it arrives:
 * Presence mounts a layer in a render of its own, after the island's.
 */
function observedRef(
  box: React.MutableRefObject<HTMLDivElement | null>,
  observer: React.MutableRefObject<ResizeObserver | null>,
  measure: () => void,
) {
  return (node: HTMLDivElement | null) => {
    if (box.current && box.current !== node)
      observer.current?.unobserve(box.current);
    box.current = node;
    if (node) {
      observer.current?.observe(node);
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
    const [measured, setMeasured] = React.useState<DynamicIslandMeasured>({});
    const expandedLayer = React.useRef<HTMLDivElement | null>(null);
    const minimalContentBox = React.useRef<HTMLDivElement | null>(null);
    const measure = React.useCallback(() => {
      setMeasured((last) => {
        const next = {
          expandedHeight:
            expandedLayer.current?.offsetHeight ?? last.expandedHeight,
          minimalWidth:
            minimalContentBox.current?.offsetWidth ?? last.minimalWidth,
        };
        return dynamicIslandMeasuredEqual(last, next) ? last : next;
      });
    }, []);
    useIsomorphicLayoutEffect(measure);
    const observer = React.useRef<ResizeObserver | null>(null);
    React.useEffect(() => {
      if (typeof ResizeObserver === "undefined") return undefined;
      const watching = new ResizeObserver(measure);
      observer.current = watching;
      for (const box of [expandedLayer.current, minimalContentBox.current])
        if (box) watching.observe(box);
      return () => {
        watching.disconnect();
        observer.current = null;
      };
    }, [measure]);
    const expandedRef = React.useMemo(
      () => observedRef(expandedLayer, observer, measure),
      [measure],
    );
    const minimalRef = React.useMemo(
      () => observedRef(minimalContentBox, observer, measure),
      [measure],
    );

    const regions =
      given(expandedLeading) ||
      given(expandedTrailing) ||
      given(expandedCenter) ||
      given(expandedBottom);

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
      expanded: regions ? (
        <div className={DYNAMIC_ISLAND_REGIONS_CLASS}>
          {given(expandedLeading) || given(expandedTrailing) ? (
            <div className={DYNAMIC_ISLAND_REGION_ROW_CLASS}>
              <div className={DYNAMIC_ISLAND_REGION_CLASSES.leading}>
                {expandedLeading}
              </div>
              <div className={DYNAMIC_ISLAND_REGION_CLASSES.trailing}>
                {expandedTrailing}
              </div>
            </div>
          ) : null}
          {given(expandedCenter) ? (
            <div className={DYNAMIC_ISLAND_REGION_CLASSES.center}>
              {expandedCenter}
            </div>
          ) : null}
          {given(expandedBottom) ? (
            <div className={DYNAMIC_ISLAND_REGION_CLASSES.bottom}>
              {expandedBottom}
            </div>
          ) : null}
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
            {...props}
            data-motion={moved ? "" : undefined}
            style={{
              ...style,
              ...(dynamicIslandSize(
                islandState,
                measured,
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
                  className={DYNAMIC_ISLAND_LAYER_CLASSES[layer]}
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
