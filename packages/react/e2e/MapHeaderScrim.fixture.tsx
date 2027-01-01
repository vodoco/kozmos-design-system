import React from "react";
import {
  DesignConfigProvider,
  MapHeaderScrim,
  ThemeProvider,
  type DesignConfig,
} from "../src";

type Theme = "light" | "dark";

/** Rooms in a map's own colours, light or dark, with pins in the way. */
const ROOMS: Record<Theme, { ground: string; rooms: string[]; pin: string }> = {
  light: {
    ground: "#e8ebef",
    rooms: ["#ffffff", "#cdd7f5", "#f3e2c0", "#d3ead9"],
    pin: "#135bec",
  },
  dark: {
    ground: "#15181c",
    rooms: ["#262b31", "#2b3a5e", "#4a3d22", "#24402f"],
    pin: "#135bec",
  },
};

/** A map 390 by 300 with the scrim over it: rooms and pins, or stripes 4 wide
 *  of black and white, and a button under the scrim that counts its presses. */
export function HeaderOnAMap({
  theme = "light",
  map = theme,
  accessibility,
  glass,
}: {
  theme?: Theme;
  map?: Theme | "stripes";
  accessibility?: DesignConfig["accessibility"];
  glass?: DesignConfig["glass"];
}) {
  const [pressed, setPressed] = React.useState(0);
  const drawn = map === "stripes" ? undefined : ROOMS[map];
  return (
    <DesignConfigProvider
      config={{
        ...(accessibility && { accessibility }),
        ...(glass && { glass }),
      }}
    >
      <ThemeProvider theme={theme}>
        <div
          data-testid="map"
          style={{
            position: "relative",
            width: 390,
            height: 300,
            overflow: "hidden",
            background:
              drawn?.ground ??
              "repeating-linear-gradient(90deg, #fff 0 4px, #000 4px 8px)",
          }}
        >
          {drawn?.rooms.map((fill, index) => (
            <div
              key={fill}
              style={{
                position: "absolute",
                left: 8 + index * 96,
                top: 8,
                width: 88,
                height: 72,
                background: fill,
              }}
            >
              <div
                style={{
                  margin: "20px 26px",
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  background: drawn.pin,
                }}
              />
            </div>
          ))}
          <button
            type="button"
            style={{ position: "absolute", left: 20, top: 120, opacity: 0 }}
            onClick={() => setPressed((count) => count + 1)}
          >
            Under it, pressed {pressed}
          </button>
          <MapHeaderScrim />
        </div>
      </ThemeProvider>
    </DesignConfigProvider>
  );
}
