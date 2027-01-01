import React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { fn } from "@storybook/test";
import { RouteSetupPanel } from "./RouteSetupPanel";
import { RouteLocationField } from "../RouteLocationField";
import { RoutingInputGroup } from "../RoutingInputGroup";
import {
  heldRoute,
  placesFor,
  routeActions,
} from "../RoutingInputGroup/RoutingInputGroup.fixtures";
import { Button } from "../Button";
import type { ComboboxOption } from "../Combobox";

const lobby = {
  value: "lobby",
  label: "North terminal lobby",
  description: "North Terminal · Ground floor",
};
const gallery = {
  value: "gallery",
  label: "Gallery",
  description: "North Terminal · Level 2",
};
const meta = {
  id: "map-routesetuppanel",
  title: "SDK/Navigation/RouteSetupPanel",
  component: RouteSetupPanel,
  parameters: { layout: "padded" },
  args: { ready: false, onContinue: fn(), onClose: fn(), children: null },
} satisfies Meta<typeof RouteSetupPanel>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Locations: Story = {
  render: function Locations(args) {
    const [origin, setOrigin] = React.useState<ComboboxOption | null>(lobby);
    const [destination, setDestination] = React.useState<ComboboxOption | null>(
      gallery,
    );
    const [originQuery, setOriginQuery] = React.useState("");
    const [destinationQuery, setDestinationQuery] = React.useState("");
    return (
      <RouteSetupPanel
        {...args}
        ready={!!origin && !!destination}
        description="Search for a place to choose your route points."
      >
        <RouteLocationField
          label="From"
          location={origin}
          query={originQuery}
          options={[lobby, gallery]}
          disabled={args.pending}
          onQueryChange={setOriginQuery}
          onSelect={setOrigin}
          onClear={() => {
            setOrigin(null);
            setOriginQuery("");
          }}
          clearLabel="Clear origin"
        />
        <RouteLocationField
          label="To"
          location={destination}
          query={destinationQuery}
          options={[lobby, gallery]}
          disabled={args.pending}
          onQueryChange={setDestinationQuery}
          onSelect={setDestination}
          onClear={() => {
            setDestination(null);
            setDestinationQuery("");
          }}
          clearLabel="Clear destination"
        />
      </RouteSetupPanel>
    );
  },
};
export const Pending: Story = {
  ...Locations,
  args: {
    pending: true,
    continueLabel: "Calculating route…",
    closeLabel: "Cancel route calculation",
  },
};
export const MapConfirmation: Story = {
  args: {
    ready: true,
    title: "Set starting point",
    description: "Choose a level and move the map to set your starting point.",
    continueLabel: "Set starting point",
    closeLabel: "Cancel map selection",
  },
  render: (args) => (
    <RouteSetupPanel {...args}>
      <p>Selected point: North terminal lobby · Ground floor</p>
      <Button
        variant="outline"
        className="h-auto min-h-11 whitespace-normal"
        onClick={fn()}
      >
        Choose from a list instead
      </Button>
    </RouteSetupPanel>
  ),
};
export const InvalidMapPoint: Story = {
  ...MapConfirmation,
  args: {
    ...MapConfirmation.args,
    ready: false,
    description:
      "This point cannot start a route. Choose another point or choose from a list.",
  },
};
export const Standalone: Story = {
  ...Locations,
  args: { presentation: "standalone" },
};
export const LongLabels: Story = {
  args: {
    title:
      "Choose a starting point for the international departures assistance route",
    continueLabel: "Continue to available route choices",
    closeLabel: "Cancel choosing a route",
    children: "No starting point has been confirmed yet.",
  },
};

/** The points of a route, with stops: the group is hosted, as the panel is the card. */
export const Stops: Story = {
  args: {
    title: "Directions",
    continueLabel: "Show route",
    closeLabel: "Close directions",
  },
  render: function Stops({ title, onContinue, ...args }) {
    const [route, setRoute] = React.useState(() => heldRoute());
    const places = placesFor(route);
    const edited = route.points.find((point) => point.id === route.editing);
    const isNew = edited && !edited.value;
    return (
      <RouteSetupPanel
        {...args}
        title={isNew ? "Add a stop" : title}
        ready={route.points.every((point) => point.value)}
        onContinue={edited ? undefined : onContinue}
      >
        <RoutingInputGroup
          presentation="hosted"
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
          onRemovePoint={(id) =>
            setRoute((now) => routeActions.remove(now, id))
          }
          onMovePoint={(id, index) =>
            setRoute((now) => routeActions.move(now, id, index))
          }
        />
      </RouteSetupPanel>
    );
  },
};
