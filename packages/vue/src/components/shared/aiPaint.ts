import { h, type VNode } from "vue";
import { AI_PAINT_BOX, AI_PAINT_COLORS, fitAIPaint } from "#kozmos-recipes";

/**
 * The assistant's colours as a paint for the icon beside it, as React's
 * AIPaint (GAP-532): a gradient, hidden and out of the row, which the
 * stylesheet names on the icon's lines and fills. Internal, as React's is.
 * It is fitted once it is in the page beside the icon, and at each draw.
 */
export function aiPaint(id: string) {
  const fit = (node: VNode) => fitAIPaint(node.el as Element | null);
  return h(
    "svg",
    { "aria-hidden": "true", focusable: "false", style: AI_PAINT_BOX },
    [
      h(
        "linearGradient",
        {
          gradientUnits: "userSpaceOnUse",
          id,
          onVnodeMounted: fit,
          onVnodeUpdated: fit,
          x1: 3,
          x2: 21,
          y1: 21,
          y2: 3,
        },
        AI_PAINT_COLORS.map((color, index) =>
          h("stop", {
            key: color,
            offset: index / (AI_PAINT_COLORS.length - 1),
            "stop-color": color,
          }),
        ),
      ),
    ],
  );
}
