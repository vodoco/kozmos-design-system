import {
  AI_PAINT_BOX,
  AI_PAINT_COLORS,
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
  <svg aria-hidden="true" focusable="false" style={AI_PAINT_BOX}>
    <linearGradient
      gradientUnits="userSpaceOnUse"
      id={id}
      ref={(gradient) => fitAIPaint(gradient)}
      x1={3}
      x2={21}
      y1={21}
      y2={3}
    >
      {AI_PAINT_COLORS.map((color, index) => (
        <stop
          key={color}
          offset={index / (AI_PAINT_COLORS.length - 1)}
          stopColor={color}
        />
      ))}
    </linearGradient>
  </svg>
);
