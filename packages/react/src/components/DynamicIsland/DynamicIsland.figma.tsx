import figma from "@figma/code-connect";
import { DynamicIsland, type DynamicIslandProps } from "./DynamicIsland";

const dynamicIslandUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8358";

// What the caller supplies, typed from the component's own props so the
// example type-checks against them; Code Connect renders the names as written.
declare const routeGlyph: DynamicIslandProps["compactLeading"];
declare const etaLabel: DynamicIslandProps["compactTrailing"];

// Decision 240: the expanded island's four regions are SLOTs in Figma,
// ActivityKit's DynamicIslandExpandedRegions, and props of the same names.
figma.connect(DynamicIsland, dynamicIslandUrl, {
  props: {
    islandState: figma.enum("State", {
      Compact: "compact",
      Expanded: "expanded",
      Minimal: "minimal",
    }),
    expandedLeading: figma.slot("Expanded Leading Slot"),
    expandedTrailing: figma.slot("Expanded Trailing Slot"),
    expandedCenter: figma.slot("Expanded Center Slot"),
    expandedBottom: figma.slot("Expanded Bottom Slot"),
  },
  example: ({
    islandState,
    expandedLeading,
    expandedTrailing,
    expandedCenter,
    expandedBottom,
  }) => (
    <DynamicIsland
      islandState={islandState}
      compactLeading={routeGlyph}
      compactTrailing={etaLabel}
      expandedLeading={expandedLeading}
      expandedTrailing={expandedTrailing}
      expandedCenter={expandedCenter}
      expandedBottom={expandedBottom}
      minimalContent={routeGlyph}
    />
  ),
});
