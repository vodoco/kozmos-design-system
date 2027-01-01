import React from "react";
import { QRCode, ScanCard, ThemeProvider, type ScanCardProps } from "../src";

/** A card with its code, as wide as it is given. */
export function Card({
  code = 96,
  dir,
  theme = "light",
  width,
  ...props
}: Partial<ScanCardProps> & {
  code?: number;
  dir?: "ltr" | "rtl";
  theme?: "light" | "dark";
  width?: number;
}) {
  return (
    <ThemeProvider defaultTheme={theme} dir={dir}>
      <div style={{ width }}>
        <ScanCard
          data-testid="card"
          description="Scan to open the route on your phone."
          title="Take it with you"
          {...props}
        >
          <QRCode
            label="Opens the route on your phone"
            size={code}
            value="https://example.com/r/4x9k2"
          />
        </ScanCard>
      </div>
    </ThemeProvider>
  );
}
