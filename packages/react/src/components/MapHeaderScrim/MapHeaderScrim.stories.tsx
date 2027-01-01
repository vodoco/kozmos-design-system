import type { Meta, StoryObj } from "@storybook/react";
import { Settings01 } from "@kozmos-ds/icons";
import { MapHeaderScrim } from "./MapHeaderScrim";
import { AdaptiveMapShell } from "../AdaptiveMapShell";
import { DesignConfigProvider } from "../../context/DesignConfigContext";
import { Heading } from "../Heading";
import { LocationPin } from "../LocationPin";
import { MapControlButton } from "../MapControlButton";
import { MapView } from "../MapView";
import { Stack } from "../Stack";
import { Text } from "../Text";

const meta: Meta<typeof MapHeaderScrim> = {
  id: "sdk-map-controls-mapheaderscrim",
  title: "SDK/Map controls/MapHeaderScrim",
  component: MapHeaderScrim,
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<typeof MapHeaderScrim>;

/** A stand-in for the map: rooms in rows, some of them marked. */
const Rooms = () => (
  <div
    aria-hidden="true"
    style={{
      position: "absolute",
      inset: 0,
      display: "grid",
      gridTemplateColumns: "repeat(3, 1fr)",
      gridAutoRows: 72,
      gap: 12,
      padding: 12,
      overflow: "hidden",
      background: "var(--primitives-colors-background-200)",
    }}
  >
    {Array.from({ length: 18 }, (_, index) => (
      <div
        key={index}
        style={{
          borderRadius: 4,
          padding: 8,
          background:
            index % 4 === 1
              ? "var(--semantics-emotion-themed-surface)"
              : "var(--primitives-colors-background-0)",
        }}
      >
        <Text size="xs">{`Room ${index + 1}`}</Text>
      </div>
    ))}
  </div>
);

const Pins = () => (
  <>
    {[
      { left: "24%", top: 74 },
      { left: "61%", top: 52 },
      { left: "44%", top: 250 },
    ].map((at, index) => (
      <div key={index} style={{ position: "absolute", ...at }}>
        <LocationPin label={`Beacon ${index + 1}`} number={index + 1} />
      </div>
    ))}
  </>
);

/** The header an app puts over it: its words in the text ink, and its action
 *  on a surface of its own. */
const Header = () => (
  <Stack
    direction="row"
    justify="between"
    align="center"
    className="p-4"
    style={{ position: "relative" }}
  >
    <Stack gap={1}>
      <Text size="sm">North building · Level 1</Text>
      <Heading level={3} as="h2">
        Installation
      </Heading>
    </Stack>
    <MapControlButton
      icon={<Settings01 />}
      label="Settings"
      onClick={() => undefined}
    />
  </Stack>
);

const HeaderOnTheMap = () => (
  <div style={{ position: "relative", height: 360 }}>
    <Rooms />
    <Pins />
    <MapHeaderScrim />
    <Header />
  </div>
);

/** Over the map and under the header's words. */
export const Default: Story = { render: () => <HeaderOnTheMap /> };

/** In AdaptiveMapShell: the scrim after the map, in `map`, and the words in
 *  `topBar`. */
export const InTheMapShell: Story = {
  render: () => (
    <AdaptiveMapShell
      className="h-[42rem]"
      map={
        <>
          <MapView variant="fill" mapLabel="North building, Level 1">
            <Rooms />
            <Pins />
          </MapView>
          <MapHeaderScrim />
        </>
      }
      topBar={<Header />}
    />
  ),
};

/** With transparency reduced, a plain fade of surface 0. */
export const ReducedTransparency: Story = {
  render: () => (
    <DesignConfigProvider
      config={{
        accessibility: { reduceMotion: false, reduceTransparency: true },
      }}
    >
      <HeaderOnTheMap />
    </DesignConfigProvider>
  ),
};
