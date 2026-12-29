import React from "react";
import { DirectionStep, RouteSummary, ThemeProvider } from "../src/index";

export type SymbolPart =
  | "estimate"
  | "estimate-end"
  | "estimate-wrapped"
  | "step"
  | "step-one-line";

/** An app's own transport icon, at the size apps have passed it at. */
const Bus = () => (
  <svg
    className="h-5 w-5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
  >
    <rect x="3" y="3" width="18" height="18" />
  </svg>
);

/** A card whose first mark is a direction's symbol. */
export function DirectionSymbol({
  part,
  theme,
  dir,
}: {
  part: SymbolPart;
  theme: "light" | "dark";
  dir: "ltr" | "rtl";
}) {
  return (
    <ThemeProvider theme={theme} dir={dir}>
      <div style={{ padding: 16, width: 360 }}>
        {part === "step" || part === "step-one-line" ? (
          <DirectionStep
            data-testid="card"
            type="straight"
            instruction="Head North"
            distance={part === "step" ? "100 m" : undefined}
          />
        ) : (
          <RouteSummary
            data-testid="card"
            etaText="Head North"
            distanceText="1.8 km"
            transportModeIcon={
              part === "estimate-wrapped" ? (
                <span>
                  <Bus />
                </span>
              ) : (
                <Bus />
              )
            }
            onEndRoute={part === "estimate-end" ? () => {} : undefined}
          />
        )}
      </div>
    </ThemeProvider>
  );
}
