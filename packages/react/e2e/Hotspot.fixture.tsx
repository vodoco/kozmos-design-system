import React from "react";
import {
  Backdrop,
  Button,
  DesignConfigProvider,
  Hotspot,
  ThemeProvider,
} from "../src";

/**
 * A control 160 by 48 at 200, 120, marked, with a button that shows and hides
 * the mark, and what a test asks for round it.
 */
export function MarkedControl({
  dir = "ltr",
  dimmed = "no",
  motion = "full",
  scrolled = false,
}: {
  dir?: "ltr" | "rtl";
  /** A Backdrop drawn before the hotspot, or one that comes after it. */
  dimmed?: "no" | "first" | "later";
  motion?: "full" | "reduced";
  /** The control in a list 200 tall that scrolls. */
  scrolled?: boolean;
}) {
  const control = React.useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = React.useState(true);
  const [dim, setDim] = React.useState(dimmed === "first");
  const [pressed, setPressed] = React.useState(0);
  const button = (
    <button
      ref={control}
      type="button"
      onClick={() => setPressed((count) => count + 1)}
      style={{
        position: "absolute",
        insetInlineStart: 200,
        top: 120,
        width: 160,
        height: 48,
      }}
    >
      Pressed {pressed}
    </button>
  );
  return (
    <DesignConfigProvider config={{ motion }}>
      <ThemeProvider dir={dir}>
        <div style={{ position: "relative", height: 400 }}>
          <Button onClick={() => setVisible(!visible)}>Mark</Button>
          <Button onClick={() => setDim(true)}>Dim</Button>
          {scrolled ? (
            <div
              data-testid="list"
              style={{ position: "relative", height: 200, overflow: "auto" }}
            >
              {button}
              <div style={{ height: 900 }} />
            </div>
          ) : (
            button
          )}
        </div>
        {dimmed === "first" ? <Backdrop target={control} /> : null}
        <Hotspot target={control} visible={visible} />
        {dimmed === "later" && dim ? <Backdrop target={control} /> : null}
      </ThemeProvider>
    </DesignConfigProvider>
  );
}
