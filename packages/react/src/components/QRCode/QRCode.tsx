import React from "react";
import {
  QR_CODE_INK,
  QR_CODE_SIZE,
  qrDrawing,
  qrTile,
  type QRErrorCorrection,
} from "../../recipes/qr-code";
import { screenPixelRatio } from "../../recipes/sprite-icon";

export type { QRErrorCorrection };

export interface QRCodeProps extends Omit<
  React.SVGAttributes<SVGSVGElement>,
  "children" | "height" | "viewBox" | "width"
> {
  /** What the code holds, usually a web address. Keep it short: a longer one
   *  makes more and smaller squares. With none, nothing is drawn. */
  value: string;
  /** What the code opens, in your words: "Opens the route on your phone". A
   *  screen reader finds one image with this name. */
  label: string;
  /** How wide and tall the white tile is, in pixels. */
  size?: number;
  /** How much of the code can be covered or dirty and still be read: about
   *  7 (`low`), 15 (`medium`), 25 (`quartile`) or 30 % (`high`). More of it
   *  makes more and smaller squares. */
  errorCorrection?: QRErrorCorrection;
}

/** A page's zoom changes its pixels' size, and is heard as a resize. */
const onResize = (changed: () => void) => {
  window.addEventListener("resize", changed);
  return () => window.removeEventListener("resize", changed);
};

/**
 * A text, usually a web address, as a code to scan: black squares on a white
 * tile in every theme, never mirrored, every square the same whole number of
 * the screen's pixels. It is an image, not a control.
 *
 * A text no code can hold (over 2,331 bytes, or 1,273 to 2,953 by
 * `errorCorrection`) draws nothing, and development warns.
 */
const QRCode = React.forwardRef<SVGSVGElement, QRCodeProps>(
  (
    {
      value,
      label,
      size = QR_CODE_SIZE,
      errorCorrection = "medium",
      style,
      ...props
    },
    ref,
  ) => {
    const ratio = React.useSyncExternalStore(
      onResize,
      screenPixelRatio,
      () => 1,
    );
    const { across, path, problem } = React.useMemo(
      () => qrDrawing(value, errorCorrection),
      [value, errorCorrection],
    );
    React.useEffect(() => {
      if (problem && process.env.NODE_ENV !== "production")
        console.warn(problem);
    }, [problem]);
    if (!path) return null;
    const tile = qrTile(across, size, ratio);
    return (
      <svg
        ref={ref}
        aria-label={label}
        height={size}
        role="img"
        shapeRendering="crispEdges"
        style={{ ...tile.style, ...style }}
        viewBox={tile.viewBox}
        width={size}
        {...props}
      >
        <path d={path} fill={QR_CODE_INK} transform={tile.transform} />
      </svg>
    );
  },
);
QRCode.displayName = "QRCode";

export { QRCode };
