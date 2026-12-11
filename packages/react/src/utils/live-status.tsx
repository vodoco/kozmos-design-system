import {
  liveStatusTone,
  type LiveStatusPresentation,
} from "@kozmos-ds/product-contracts";
import { cn } from "../utils";

/**
 * A place's live status in words with its emotion (decision 241, GAP-348):
 * POIResultCard's line under the opening hours, and RouteSummary's under its
 * destination. The tone is the contract's rule, `liveStatusTone`, and its
 * colour an owned rule, `.kozmos-live-status`, so it holds where the parts'
 * utilities do not. Out of date, the stale time follows the label, "Busy ·
 * As of 09:36", drawn and said together. A status with no words draws
 * nothing: the colour is never the only signal.
 */
export function LiveStatusText({
  status,
  className,
  as: Tag = "span",
}: {
  status: LiveStatusPresentation | undefined;
  className?: string;
  as?: "span" | "p";
}) {
  if (!status?.label) return null;
  return (
    <Tag
      className={cn("kozmos-live-status", className)}
      data-tone={liveStatusTone(status)}
    >
      {status.staleLabel
        ? `${status.label} · ${status.staleLabel}`
        : status.label}
    </Tag>
  );
}
