import React from "react";
import { QRCode, ThemeProvider, type QRCodeProps } from "../src";

/** A code on the theme's pale grey, off the page's whole pixels by `at`. */
export function Code({
  at = 0,
  dir,
  theme = "light",
  ...props
}: Partial<QRCodeProps> & {
  at?: number;
  dir?: "ltr" | "rtl";
  theme?: "light" | "dark";
}) {
  return (
    <ThemeProvider defaultTheme={theme} dir={dir}>
      <div
        style={{
          background: "var(--primitives-colors-background-50)",
          padding: 16 + at,
        }}
      >
        <QRCode
          label="Opens the route on your phone"
          value="https://example.com/r/4x9k2"
          {...props}
        />
      </div>
    </ThemeProvider>
  );
}
