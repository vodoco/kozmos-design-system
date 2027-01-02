import React from "react";
import { Button, ScannerViewfinder, ThemeProvider } from "../src";

/** A picture of one colour, wider than it is tall, as a camera's is. */
const picture = (colour: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="${colour}"/></svg>`,
  )}`;

/** A viewfinder that fills the window over a white wall, and says so when its
 *  link is pressed: a code is read. */
export function Scan({
  dir,
  theme = "light",
  title = "Scan a code",
  hint = "Point the camera at the code on the wall, and hold it inside the square.",
  box,
}: {
  dir?: "ltr" | "rtl";
  theme?: "light" | "dark";
  title?: string;
  hint?: string;
  /** How wide the box it stands in is. The window, otherwise. */
  box?: number;
}) {
  const [read, setRead] = React.useState(false);
  return (
    <ThemeProvider dir={dir} theme={theme}>
      <div style={{ position: "fixed", inset: 0, width: box }}>
        <ScannerViewfinder
          data-testid="scan"
          title={title}
          closeLabel="Close the scanner"
          onClose={() => {}}
          frameLabel="Hold the code inside the square"
          hint={read ? "Code found." : hint}
          detected={read}
          action={
            <Button variant="link" onClick={() => setRead(!read)}>
              Enter a code instead
            </Button>
          }
        >
          <img data-testid="feed" alt="" src={picture("#ffffff")} />
        </ScannerViewfinder>
      </div>
    </ThemeProvider>
  );
}
