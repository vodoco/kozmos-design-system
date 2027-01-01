import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref } from "vue";
import {
  KozmosRoutingInputGroup,
  type KozmosComboboxOption,
  type KozmosRoutePoint,
} from "../../index";
import {
  heldRoute,
  placesFor,
  routeActions,
  type HeldRoute,
} from "../../../../react/src/components/RoutingInputGroup/RoutingInputGroup.fixtures";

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

/** The points as places, each in a field of its own, held by the small app React's stories hold them in. */
const places = (start: () => HeldRoute): Story => ({
  render: () => ({
    setup() {
      const route = ref(start());
      const does = (next: HeldRoute) => {
        route.value = next;
      };
      return () => {
        const offered = placesFor(route.value);
        return h(KozmosRoutingInputGroup, {
          style: { width: "min(402px, calc(100vw - 32px))" },
          points: route.value.points,
          onEditPoint: (id: string) => does(routeActions.edit(route.value, id)),
          editingPointId: route.value.editing,
          query: route.value.query,
          onPointChange: (_: string, words: string) =>
            does(routeActions.type(route.value, words)),
          options: offered,
          statusText: offered.length ? undefined : "No place has that name.",
          onSelectPlace: (id: string, place: KozmosComboboxOption) =>
            does(routeActions.choose(route.value, id, place.value)),
          onCancelEdit: (id: string) =>
            does(routeActions.cancel(route.value, id)),
          onSwap: () => does(routeActions.swap(route.value)),
          onAddPoint: () => does(routeActions.add(route.value)),
          onRemovePoint: (id: string) =>
            does(routeActions.remove(route.value, id)),
          onMovePoint: (id: string, index: number) =>
            does(routeActions.move(route.value, id, index)),
        });
      };
    },
  }),
});

/** Two places. A press on a field changes its place, and the two can be swapped. */
export const TwoPlaces: Story = places(() => heldRoute());

/** A stop's place being looked for, with what is on the way offered under the points. */
export const ChoosingAStop: Story = places(() => routeActions.add(heldRoute()));

/** With stops, each can be taken out, and every point has a handle that moves it. */
export const PlacesWithStops: Story = places(() =>
  heldRoute("coffee", "library"),
);
