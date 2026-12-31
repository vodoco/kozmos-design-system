import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref } from "vue";
import { KozmosRoutingInputGroup, type KozmosRoutePoint } from "../../index";

/**
 * Vue's RoutingInputGroup: the stories React's has, with the same names and
 * args, each inside the KozmosThemeProvider the Storybook's decorator gives
 * every story. test/parity holds each to React's story of its name. Each
 * story holds its points, and listens for what its buttons are drawn for.
 */
type Args = Record<string, unknown>;

const initialPoints: KozmosRoutePoint[] = [
  {
    id: "origin",
    value: "Current location",
    placeholder: "Choose starting point",
  },
  { id: "destination", value: "Gate A12", placeholder: "Choose destination" },
];

const meta: Meta<Args> = {
  title: "Vue/SDK/Navigation/RoutingInputGroup",
  component: KozmosRoutingInputGroup,
  parameters: { layout: "centered" },
  args: { points: initialPoints, onPointChange: () => {} },
};

export default meta;
type Story = StoryObj<Args>;

const width = { width: "min(420px, calc(100vw - 32px))" };

/** The points a story starts with, each keeping the text typed in its field. */
const heldPoints = (start: KozmosRoutePoint[]) => {
  const points = ref(start);
  const onPointChange = (id: string, value: string) => {
    points.value = points.value.map((point) =>
      point.id === id ? { ...point, value } : point,
    );
  };
  return { points, onPointChange };
};

/** The Vue interaction check swaps the two points here, and adds a stop. */
export const Default: Story = {
  render: () => ({
    setup() {
      const { points, onPointChange } = heldPoints(initialPoints);
      return () =>
        h(KozmosRoutingInputGroup, {
          style: width,
          points: points.value,
          onPointChange,
          onSwap: () => {
            const [origin, destination] = points.value;
            points.value = [destination, origin];
          },
          onAddPoint: () => {
            const all = points.value;
            points.value = [
              ...all.slice(0, -1),
              {
                id: `stop-${all.length}`,
                value: "",
                placeholder: "Add stop",
              },
              all[all.length - 1],
            ];
          },
        });
    },
  }),
};

export const WithStop: Story = {
  render: () => ({
    setup() {
      const { points, onPointChange } = heldPoints([
        initialPoints[0],
        { id: "stop", value: "Coffee bar", placeholder: "Add stop" },
        initialPoints[1],
      ]);
      return () =>
        h(KozmosRoutingInputGroup, {
          style: width,
          points: points.value,
          onPointChange,
          onRemovePoint: (id: string) => {
            points.value = points.value.filter((point) => point.id !== id);
          },
        });
    },
  }),
};
