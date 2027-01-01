import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, onMounted, ref, type PropType } from "vue";
import { KozmosMapChartLegend } from "../../../../packages/charts/src/vue";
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

/** The legend, once the page can say what its theme's colours are. */
const Legend = defineComponent({
  props: {
    label: { type: String, required: true },
    stepLabel: { type: String, default: undefined },
    valueLabel: { type: String, default: undefined },
    view: { type: String as PropType<"chart" | "table">, default: "chart" },
    /** Reckons the chart in the page's own colours. */
    reckon: {
      type: Function as PropType<(colours: MapChartColours) => MapChart>,
      required: true,
    },
  },
  setup(props) {
    const page = ref<HTMLElement>();
    const colours = ref<MapChartColours>();
    onMounted(() => (colours.value = pageColours(page.value!)));
    return () =>
      h("div", { ref: page, style: { maxWidth: "24rem" } }, [
        colours.value &&
          h(KozmosMapChartLegend, {
            label: props.label,
            stepLabel: props.stepLabel,
            valueLabel: props.valueLabel,
            view: props.view,
            chart: props.reckon(colours.value),
          }),
      ]);
  },
});

/**
 * Vue's MapChartLegend: the stories React's has, with the same names and args.
 * packages/charts/e2e/same.spec.ts holds Vue's charts to React's.
 */
const meta: Meta<typeof Legend> = {
  title: "Vue/Charts/MapChartLegend",
  component: Legend,
  // The page's colours are the theme's: read them again when it changes.
  render: (args, { globals }) => ({
    components: { Legend },
    setup: () => ({ args, theme: globals.theme }),
    template: `<Legend :key="theme" v-bind="args" />`,
  }),
  parameters: { controls: { exclude: ["reckon"] } },
};

export default meta;
type Story = StoryObj<typeof Legend>;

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
