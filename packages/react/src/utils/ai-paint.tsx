import {
  AI_PAINT_BOX,
  aiPaintColors,
  aiPaintFit,
  fitAIPaint,
} from "../recipes/ai-colors";

/**
 * The assistant's colours as a paint for the icon beside it (GAP-532): a
 * gradient, hidden and out of the row, which the stylesheet names on the
 * icon's lines and fills. Not exported from the package: Button's `ai`
 * variant and NavigationItem's draw it. The ref is made again at each draw,
 * so another icon's box is read as it comes.
 */
export const AIPaint = ({ id }: { id: string }) => (
  <svg aria-hidden="true" style={AI_PAINT_BOX}>
    <linearGradient
      gradientTransform={aiPaintFit()}
      gradientUnits="userSpaceOnUse"
      id={id}
      ref={(gradient) => fitAIPaint(gradient)}
      x2={1}
      y1={1}
    >
      {aiPaintColors().map((color, index) => (
        <stop key={color} offset={0.125 + index * 0.15} stopColor={color} />
      ))}
    </linearGradient>
  </svg>
);
