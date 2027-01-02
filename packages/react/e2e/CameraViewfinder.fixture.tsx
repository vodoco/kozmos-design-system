import React from "react";
import { CameraViewfinder, ThemeProvider } from "../src";

/** A picture of one colour, wider than it is tall, as a camera's is. */
const picture = (colour: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="${colour}"/></svg>`,
  )}`;

/** A viewfinder that fills the window over a white wall. The app takes the
 *  picture for as long as `done` stays unpressed. */
export function Photo({
  dir,
  theme = "light",
  hint = "Frame the beacon fixed in place with its label in view, so it can be checked.",
  box,
}: {
  dir?: "ltr" | "rtl";
  theme?: "light" | "dark";
  hint?: string;
  /** How wide the box it stands in is. The window, otherwise. */
  box?: number;
}) {
  const [asked, setAsked] = React.useState(0);
  return (
    <ThemeProvider dir={dir} theme={theme}>
      <div style={{ position: "fixed", inset: 0, width: box }}>
        <CameraViewfinder
          data-testid="photo"
          data-asked={asked}
          title="Photo of the beacon"
          closeLabel="Close the camera without a photo"
          onClose={() => setAsked(0)}
          frameLabel="Keep the beacon inside the square"
          hint={hint}
          shutterLabel={asked ? "Taking the photo" : "Take the photo"}
          busy={asked > 0}
          onShutter={() => setAsked((times) => times + 1)}
        >
          <img data-testid="feed" alt="" src={picture("#ffffff")} />
        </CameraViewfinder>
      </div>
    </ThemeProvider>
  );
}
