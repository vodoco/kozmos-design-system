import { h, type VNode } from "vue";
import {
  AI_PAINT_BOX,
  aiPaintColors,
  aiPaintFit,
  fitAIPaint,
} from "#kozmos-recipes";

/**
 * The assistant's colours as a paint for the icon beside it, as React's
 * AIPaint (GAP-532): a gradient, hidden and out of the row, which the
 * stylesheet names on the icon's lines and fills. Internal, as React's is.
 * It is fitted once it is in the page beside the icon, and at each draw.
 */
export function aiPaint(id: string) {
  const fit = (node: VNode) => fitAIPaint(node.el as Element | null);
  return h("svg", { "aria-hidden": "true", style: AI_PAINT_BOX }, [
    h(
      "linearGradient",
      {
        gradientTransform: aiPaintFit(),
        gradientUnits: "userSpaceOnUse",
        id,
        onVnodeMounted: fit,
        onVnodeUpdated: fit,
        x2: 1,
        y1: 1,
      },
      aiPaintColors().map((color, index) =>
        h("stop", {
          offset: 0.125 + index * 0.15,
          "stop-color": color,
        }),
      ),
    ),
  ]);
}
