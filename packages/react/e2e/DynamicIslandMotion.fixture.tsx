import React from "react";
import { DesignConfigProvider } from "../src/context/DesignConfigContext";
import {
  DynamicIsland,
  type DynamicIslandState,
} from "../src/components/DynamicIsland/DynamicIsland";

/**
 * An island and three buttons that set its state (GAP-293): its motion is
 * the stylesheet's, so only a browser can prove it. `motion="reduced"` draws
 * it inside a design config that reduces motion.
 */
export function DynamicIslandMotionFixture({
  initial = "compact",
  motion,
}: {
  initial?: DynamicIslandState;
  motion?: "reduced";
}) {
  const [state, setState] = React.useState<DynamicIslandState>(initial);
  const island = (
    <div
      style={{ position: "relative", transform: "translateZ(0)", height: 240 }}
    >
      <DynamicIsland
        islandState={state}
        compactLeading={<span>Lead</span>}
        compactTrailing={<span>Trail</span>}
        expandedContent={<span>Expanded words</span>}
        minimalContent={<span>Min</span>}
      />
      <div style={{ position: "absolute", bottom: 0, display: "flex", gap: 8 }}>
        {(["compact", "expanded", "minimal"] as const).map((next) => (
          <button key={next} type="button" onClick={() => setState(next)}>
            {next}
          </button>
        ))}
      </div>
    </div>
  );
  return motion ? (
    <DesignConfigProvider config={{ motion: "reduced" }}>
      {island}
    </DesignConfigProvider>
  ) : (
    island
  );
}

/**
 * An island in one state with content of a given size (decision 240):
 * expanded `contentHeight` tall, free-form or in the center region, and
 * minimal `contentWidth` wide. In a browser the island measures them.
 */
export function DynamicIslandSizeFixture({
  islandState,
  contentHeight = 20,
  contentWidth = 20,
  regions = false,
}: {
  islandState: DynamicIslandState;
  contentHeight?: number;
  contentWidth?: number;
  regions?: boolean;
}) {
  const block = <div style={{ height: contentHeight }} />;
  return (
    <div
      style={{ position: "relative", transform: "translateZ(0)", height: 240 }}
    >
      <DynamicIsland
        islandState={islandState}
        expandedContent={regions ? undefined : block}
        expandedLeading={regions ? <span>Lead</span> : undefined}
        expandedCenter={regions ? block : undefined}
        minimalContent={<div style={{ width: contentWidth, height: 10 }} />}
      />
    </div>
  );
}

/**
 * An island laid out for its geometry (decision 240): compact with a glyph
 * or words starting its leading slot, expanded with every region or with
 * free-form content, and minimal, each part a box of a known size. Its layout
 * is the stylesheet's owned rules, so only a browser can prove it.
 */
export function DynamicIslandLayoutFixture({
  islandState,
  leading = "glyph",
  regions = true,
}: {
  islandState: DynamicIslandState;
  leading?: "glyph" | "words";
  regions?: boolean;
}) {
  const part = (name: string, width: number, height = 20) => (
    <div data-part={name} style={{ width, height }} />
  );
  return (
    <div
      style={{ position: "relative", transform: "translateZ(0)", height: 240 }}
    >
      <DynamicIsland
        islandState={islandState}
        compactLeading={
          leading === "glyph" ? (
            <svg data-part="leading" width={16} height={16} />
          ) : (
            <span data-part="leading">Lead</span>
          )
        }
        compactTrailing={<span data-part="trailing">Trail</span>}
        expandedContent={regions ? undefined : part("content", 60)}
        expandedLeading={regions ? part("leading", 60) : undefined}
        expandedTrailing={regions ? part("trailing", 40) : undefined}
        expandedCenter={regions ? part("center", 100) : undefined}
        expandedBottom={regions ? part("bottom", 10) : undefined}
        minimalContent={part("minimal", 20, 10)}
      />
    </div>
  );
}
