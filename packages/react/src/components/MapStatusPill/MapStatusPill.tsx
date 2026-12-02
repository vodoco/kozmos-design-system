import React from "react";
import { AlertTriangle, Check, InfoCircle, TurnBack } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { SpinnerArc } from "../Spinner/SpinnerArc";
import { DensityScope } from "../../theme/DensityScope";

export interface MapStatusPillProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * How the pill reads (decision 39). Written out rather than named, so the
   * variant-parity check can read the axis.
   *
   * - `neutral`: the words alone, for a status with nothing to mark.
   * - `progress`: the system's arc turning in the theme's blue — "Calculating
   *   Precise Position", "Preparing Content", "Calculating step-free route";
   *   "Walking improves accuracy" puts the SDK's walking figure in its place.
   * - `success`: a check, and the words, in the success colour —
   *   "Established", "Up-to-date".
   * - `danger`: a warning triangle in the danger colour; the words stay ink —
   *   "Failed to Calculate Precise Position".
   * - `warning`: the surface fills with Emotion/alert/fill, the SDK's bright
   *   amber, under its ink, Emotion/alert/onFill, black in both themes, and
   *   the mark is the `turn-back` direction glyph — "Turn Back".
   * - `info`: a route notice while navigating (GAP-338): the surface fills
   *   with Emotion/informative/surface under its ink, informative/onSurface,
   *   with an info circle — "Phone Pod 2.14 might be unavailable now. You can
   *   keep going." Keep a notice to 60 characters in English (see
   *   `MAP_STATUS_PILL_MAX_CHARACTERS`).
   *
   * The product chooses the tone and when it shows; the pill only draws it.
   */
  tone?: "neutral" | "progress" | "success" | "danger" | "warning" | "info";
  /**
   * Replaces the tone's own mark: "No Bluetooth" passes `BluetoothOff`, and
   * "Walking improves accuracy" `Walking`, both from `@kozmos-ds/icons`. It is
   * drawn at the pill's 20px mark size in the tone's colour and never
   * announced — the words say it.
   * `null` draws no mark at all.
   */
  icon?: React.ReactNode;
  /**
   * How loudly a change is announced: Alert's and Notice's three values.
   *
   * `polite`, the default and right for every tone, is `role="status"`: read
   * when the screen reader next pauses, so a change of state never cuts across
   * a route instruction being read. `assertive` is `role="alert"`, for a state
   * that cannot wait; `off` announces nothing, for words said elsewhere.
   */
  live?: "off" | "polite" | "assertive";
}

const ROLE = { polite: "status", assertive: "alert" } as const;

/**
 * The most a pill should say, in characters of its English source (GAP-338,
 * 1 Dec 2026): three lines of the pill's 12/15 text in the 216pt between a
 * 360pt phone's bottom corners hold about 66, and translations run longer.
 * Past it the pill still draws, clamped to three lines with "…", and the full
 * words are still announced; in development it warns once.
 */
export const MAP_STATUS_PILL_MAX_CHARACTERS = 60;

let warnedLongStatus = false;

/** The plain text a node says: strings and numbers, through arrays and elements. */
function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node))
    return textOf(node.props.children);
  return "";
}

const MARK: Partial<Record<string, React.ReactNode>> = {
  progress: <SpinnerArc />,
  success: <Check />,
  danger: <AlertTriangle />,
  warning: <TurnBack />,
  info: <InfoCircle />,
};

/**
 * One map status: a compact pill over the map, in one of six tones (decision
 * 39). PositionStatus, Downloading Content and Turn Back are all this part,
 * and so are the step-free route being calculated (GAP-102) and a route
 * notice while navigating (GAP-338).
 *
 * It wears the map controls' surface (decision 40): the page's own, opaque,
 * with the Control corner, no edge, the map controls' three shadows and the
 * SDK's 32px blur, at least 48px tall. Its words are 12/15 beside a 20px
 * mark, and run to three lines at most, ending in "…"; the whole of them is
 * still announced. The surface and the tones are owned CSS
 * (`styles/owned-map-controls.css`), keyed to `data-tone`.
 *
 * With no words it draws nothing and keeps its live region, so a product that
 * keeps it rendered where it shows has its first words read too.
 */
const MapStatusPill = React.forwardRef<HTMLDivElement, MapStatusPillProps>(
  (
    { className, tone = "neutral", icon, live = "polite", children, ...props },
    ref,
  ) => {
    const mark = icon === undefined ? MARK[tone] : icon;
    const says = children != null && children !== false && children !== "";
    const length = textOf(children).length;
    React.useEffect(() => {
      if (
        process.env.NODE_ENV === "production" ||
        warnedLongStatus ||
        length <= MAP_STATUS_PILL_MAX_CHARACTERS
      )
        return;
      warnedLongStatus = true;
      console.warn(
        `Kozmos MapStatusPill: ${length} characters is more than the ${MAP_STATUS_PILL_MAX_CHARACTERS} a status should say; it is cut to three lines on screen.`,
      );
    }, [length]);
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          // `kozmos-reset`, as the Button recipe carries it: without it the
          // scoped compiler defaults, nearer by scope, reset the elevation the
          // owned surface rule sets, and the pill cast no shadow.
          className={cn(
            says && "kozmos-reset kozmos-map-status-pill",
            className,
          )}
          data-tone={tone}
          role={live === "off" ? undefined : ROLE[live]}
          // Said as well as implied by the role: an open Select or Menu
          // hides every box not marked aria-live (GAP-193).
          aria-live={live === "off" ? undefined : live}
          {...props}
        >
          {says && mark != null && mark !== false && (
            <span
              aria-hidden="true"
              className="kozmos-reset kozmos-map-status-pill-mark"
            >
              {mark}
            </span>
          )}
          {says && (
            <span className="kozmos-reset kozmos-map-status-pill-words">
              {children}
            </span>
          )}
        </div>
      </DensityScope>
    );
  },
);
MapStatusPill.displayName = "MapStatusPill";

export { MapStatusPill };
