import type { Meta, StoryObj } from "@storybook/react";
import { fn } from "@storybook/test";
import { useState } from "react";
import { RoutingInputGroup, type RoutePoint } from "./RoutingInputGroup";
import {
  heldRoute,
  placesFor,
  routeActions,
  type HeldRoute,
} from "./RoutingInputGroup.fixtures";

const initialPoints: RoutePoint[] = [
  {
    id: "origin",
    value: "Current location",
    placeholder: "Choose starting point",
  },
  { id: "destination", value: "Gate A12", placeholder: "Choose destination" },
];

const meta = {
  id: "map-routinginputgroup",
  title: "SDK/Navigation/RoutingInputGroup",
  component: RoutingInputGroup,
  parameters: { layout: "centered" },
  args: { points: initialPoints, onPointChange: fn() },
} satisfies Meta<typeof RoutingInputGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => {
    const [points, setPoints] = useState(initialPoints);

    return (
      <RoutingInputGroup
        style={{ width: "min(420px, calc(100vw - 32px))" }}
        points={points}
        onPointChange={(id, value) =>
          setPoints((current) =>
            current.map((point) =>
              point.id === id ? { ...point, value } : point,
            ),
          )
        }
        onSwap={() =>
          setPoints(([origin, destination]) => [destination, origin])
        }
        onAddPoint={() =>
          setPoints((current) => [
            ...current.slice(0, -1),
            {
              id: `stop-${current.length}`,
              value: "",
              placeholder: "Add stop",
            },
            current[current.length - 1],
          ])
        }
      />
    );
  },
};

export const WithStop: Story = {
  render: () => {
    const [points, setPoints] = useState<RoutePoint[]>([
      initialPoints[0],
      { id: "stop", value: "Coffee bar", placeholder: "Add stop" },
      initialPoints[1],
    ]);

    return (
      <RoutingInputGroup
        style={{ width: "min(420px, calc(100vw - 32px))" }}
        points={points}
        onPointChange={(id, value) =>
          setPoints((current) =>
            current.map((point) =>
              point.id === id ? { ...point, value } : point,
            ),
          )
        }
        onRemovePoint={(id) =>
          setPoints((current) => current.filter((point) => point.id !== id))
        }
      />
    );
  },
};

/** The points as places, each in a field of its own, held by a small app (`RoutingInputGroup.fixtures.ts`). */
const Places = ({ start }: { start: HeldRoute }) => {
  const [route, setRoute] = useState(start);
  const places = placesFor(route);
  return (
    <RoutingInputGroup
      style={{ width: "min(402px, calc(100vw - 32px))" }}
      points={route.points}
      onEditPoint={(id) => setRoute((now) => routeActions.edit(now, id))}
      editingPointId={route.editing}
      query={route.query}
      onPointChange={(_, words) =>
        setRoute((now) => routeActions.type(now, words))
      }
      options={places}
      statusText={places.length ? undefined : "No place has that name."}
      onSelectPlace={(id, place) =>
        setRoute((now) => routeActions.choose(now, id, place.value))
      }
      onCancelEdit={(id) => setRoute((now) => routeActions.cancel(now, id))}
      onSwap={() => setRoute(routeActions.swap)}
      onAddPoint={() => setRoute(routeActions.add)}
      onRemovePoint={(id) => setRoute((now) => routeActions.remove(now, id))}
      onMovePoint={(id, index) =>
        setRoute((now) => routeActions.move(now, id, index))
      }
    />
  );
};

/** Two places. A press on a field changes its place, and the two can be swapped. */
export const TwoPlaces: Story = {
  render: () => <Places start={heldRoute()} />,
};

/** A stop's place being looked for, with what is on the way offered under the points. */
export const ChoosingAStop: Story = {
  render: () => <Places start={routeActions.add(heldRoute())} />,
};

/** With stops, each can be taken out, and every point has a handle that moves it. */
export const PlacesWithStops: Story = {
  render: () => <Places start={heldRoute("coffee", "library")} />,
};
