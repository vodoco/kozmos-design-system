import React from "react";
import { SignalMeter, ThemeProvider, type SignalMeterProps } from "../src";

/** A meter 320 wide in a ThemeProvider, which carries the tokens. */
export function Meter({
  dir,
  ...props
}: Partial<SignalMeterProps> & { dir?: "ltr" | "rtl" }) {
  return (
    <ThemeProvider dir={dir}>
      <div style={{ maxWidth: 320 }}>
        <SignalMeter
          description="Strong · about 2 m away"
          label="Signal strength"
          reading="−58 dBm"
          value={78}
          valueText="strong, about 2 metres"
          {...props}
        />
      </div>
    </ThemeProvider>
  );
}
