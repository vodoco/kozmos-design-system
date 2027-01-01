import { useLayoutEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import {
  MapChartLegend,
  type MapChartLegendProps,
} from "../../../../packages/charts/src";
import {
  flows,
  heatmap,
  pageColours,
  placesByValue,
  spacesByValue,
  type MapChart,
  type MapChartColours,
} from "../../../../packages/charts/src/map";
import * as sample from "../../../../packages/charts/fixtures/samples";

type LegendArgs = Omit<MapChartLegendProps, "chart"> & {
  /** Reckons the chart in the page's own colours. */
  reckon: (colours: MapChartColours) => MapChart;
};

/** The legend, once the page can say what its theme's colours are. */
function Legend({ reckon, ...props }: LegendArgs) {
  const page = useRef<HTMLDivElement>(null);
  const [colours, setColours] = useState<MapChartColours>();
  useLayoutEffect(() => setColours(pageColours(page.current!)), []);
  return (
    <div ref={page} style={{ maxWidth: "24rem" }}>
      {colours && <MapChartLegend {...props} chart={reckon(colours)} />}
    </div>
  );
}

const meta: Meta<LegendArgs> = {
  id: "charts-mapchartlegend",
  title: "Charts/MapChartLegend",
  component: MapChartLegend,
  // The page's colours are the theme's: read them again when it changes.
  render: (args, { globals }) => <Legend key={globals.theme} {...args} />,
  parameters: { controls: { exclude: ["reckon"] } },
};

export default meta;
type Story = StoryObj<LegendArgs>;

/** `spacesByValue`: each space filled by its value, one hue from light to dark. */
export const Steps: Story = {
  args: {
    label: "Visits by space",
    stepLabel: "Space",
    valueLabel: "Visits",
    reckon: (colours) =>
      spacesByValue({
        id: "visits",
        source: "map",
        idProperty: "fid",
        spaces: sample.spaces,
        limits: [50, 100, 200, 400],
        colours,
      }),
  },
};

/** `heatmap`: where people gather, from many points. */
export const Warmth: Story = {
  args: {
    label: "Where people gather",
    stepLabel: "Area",
    valueLabel: "Visits",
    reckon: (colours) =>
      heatmap({
        id: "warmth",
        points: sample.spaces.map(({ lngLat }) => ({ lngLat })),
        rows: sample.spaces,
        colours,
      }),
  },
};

/** `placesByValue`: a circle on each place, its area its value. */
export const Circles: Story = {
  args: {
    label: "Visits by place",
    stepLabel: "Place",
    valueLabel: "Visits",
    reckon: (colours) =>
      placesByValue({ id: "places", places: sample.spaces, colours }),
  },
};

/** `flows`: how many went from place to place. */
export const Flows: Story = {
  args: {
    label: "Walks between places",
    stepLabel: "Walk",
    valueLabel: "People",
    reckon: (colours) => flows({ id: "walks", flows: sample.walks, colours }),
  },
};

/** The map's places as a table, for whoever can't read them off the map. */
export const AsATable: Story = {
  args: { ...Steps.args, view: "table" },
};
