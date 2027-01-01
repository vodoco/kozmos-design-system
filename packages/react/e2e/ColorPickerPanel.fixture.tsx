import * as React from "react";
import { ColorPicker } from "../src/components/ColorPicker";
import { Input } from "../src/components/Input";
import { ThemeProvider } from "../src/components/ThemeProvider";
import { AnalyticsProvider } from "../src/utils/analytics";

/**
 * An open picker, held by its owner, in a page tall enough to scroll, beside
 * a plain Input to compare a focus ring with. What analytics and the owner
 * hear is written under it.
 */
export function ColorPickerPanelFixture({
  format,
}: {
  format?: "hex" | "rgb" | "hsl";
}) {
  const [value, setValue] = React.useState("#135BEC");
  const [heard, setHeard] = React.useState<string[]>([]);
  const [events, setEvents] = React.useState<string[]>([]);
  return (
    <ThemeProvider>
      <AnalyticsProvider
        batchDelayMs={0}
        onDispatch={(batch) =>
          setEvents((all) => [
            ...all,
            ...batch
              .filter(({ component }) => component === "ColorPicker")
              .map(
                ({ eventName, properties }) =>
                  `${eventName} ${properties?.value}`,
              ),
          ])
        }
      >
        <div style={{ width: 320, padding: 16, height: 2000 }}>
          <Input label="Plain" />
          <ColorPicker
            label="Accent"
            open
            defaultFormat={format}
            value={value}
            onValueChange={(next) => {
              setValue(next);
              setHeard((all) => [...all, next]);
            }}
          />
          <output data-testid="value">{value}</output>
          <output data-testid="heard">{heard.join(" ")}</output>
          <output data-testid="events">{events.join("|")}</output>
        </div>
      </AnalyticsProvider>
    </ThemeProvider>
  );
}
