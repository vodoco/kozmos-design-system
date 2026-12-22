import React from "react";
// The mark is `stars-01` in the Pointr Icon Library, which is what the Figma
// painter draws and what `@kozmos-ds/icons` names it. It drew lucide's
// `Sparkles` until 2026-09-23, when every registry name gained its real Pointr
// outline; the test beside this file failed the moment it did, which is what it
// was written to do. This imports the component directly rather than through
// `getIconComponent`, which would pull the whole registry into every consumer
// that touches this button — measured at 20 kB gzip against one icon's 19.
import { Stars01 } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { DensityScope } from "../../theme/DensityScope";
import {
  AI_SEARCH_BUTTON_CLASS,
  AI_SEARCH_DISC_CLASS,
  AI_SEARCH_MARK_CLASS,
  AI_SEARCH_RING_CLASS,
} from "../../recipes/ai-search-button";

export interface AISearchButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** What assistive technology hears; the button shows an icon alone. */
  label?: string;
}

/**
 * The AI search, the prototype's: a 48 circle whose gradient ring is a band
 * two and a half wide around a 43 white disc, with a 16 icon. The ring is a
 * rainbow of the data colours, drawn by `.kozmos-ai-search-ring` in the owned
 * CSS: red, yellow, green, teal, blue, purple and back to red (it once ran
 * through the theme's ramp, 300 to 600 and back). The band is cut out by a
 * radial mask rather than left over between two stacked circles — which is
 * how it came to measure 1.83px on one side and 3.14 on the other in Chromium.
 */
const AISearchButton = React.forwardRef<HTMLButtonElement, AISearchButtonProps>(
  ({ className, label = "AI search", type = "button", ...props }, ref) => (
    // The SDK's touch geometry under any density (decision 89).
    <DensityScope density="touch" asChild>
      <button
        ref={ref}
        type={type}
        aria-label={label}
        className={cn(AI_SEARCH_BUTTON_CLASS, className)}
        {...props}
      >
        <span aria-hidden="true" className={AI_SEARCH_DISC_CLASS} />
        <span aria-hidden="true" className={AI_SEARCH_RING_CLASS} />
        <Stars01 aria-hidden="true" className={AI_SEARCH_MARK_CLASS} />
      </button>
    </DensityScope>
  ),
);
AISearchButton.displayName = "AISearchButton";

export { AISearchButton };
