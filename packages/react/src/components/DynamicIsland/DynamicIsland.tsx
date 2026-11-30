import React from "react";
import { Presence } from "@radix-ui/react-presence";
import { cn } from "../../utils";
import { ThemeProvider } from "../ThemeProvider";
import {
  DYNAMIC_ISLAND_ANCHOR_CLASS,
  DYNAMIC_ISLAND_CLASS,
  DYNAMIC_ISLAND_COMPACT_SLOT_CLASS,
  DYNAMIC_ISLAND_LAYER_CLASSES,
  DYNAMIC_ISLAND_STATES,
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
  expandedContent?: React.ReactNode;
  minimalContent?: React.ReactNode;
}

const DynamicIsland = React.forwardRef<HTMLDivElement, DynamicIslandProps>(
  (
    {
      className,
      style,
      islandState = "compact",
      compactLeading,
      compactTrailing,
      expandedContent,
      minimalContent,
      ...props
    },
    ref,
  ) => {
    // The first state is drawn still, and every state after it moves in
    // (framer-motion's `initial={false}` until GAP-293): the layers carry
    // `data-motion` from the first change on.
    const [firstState] = React.useState(islandState);
    const [moved, setMoved] = React.useState(false);
    if (!moved && islandState !== firstState) setMoved(true);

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
      expanded: expandedContent,
      minimal: minimalContent,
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
            style={{ ...style, ...dynamicIslandSize(islandState) }}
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
