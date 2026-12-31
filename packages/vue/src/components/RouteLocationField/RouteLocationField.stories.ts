import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref } from "vue";
import {
  KozmosRouteLocationField,
  type KozmosComboboxOption,
} from "../../index";

/**
 * Vue's RouteLocationField: the stories React's has, with the same names and
 * args, each inside the KozmosThemeProvider the Storybook's decorator gives
 * every story. test/parity holds each to React's story of its name.
 */
type Args = Record<string, unknown>;

const lobby: KozmosComboboxOption = {
  value: "lobby",
  label: "North terminal lobby",
  description: "North Terminal · Ground floor",
};

const field = (args: Args) => h(KozmosRouteLocationField, args as never);

const meta: Meta<Args> = {
  title: "Vue/SDK/Navigation/RouteLocationField",
  component: KozmosRouteLocationField,
  parameters: { layout: "padded" },
  // React's `fn()` callbacks: listened for, the map is one of the options.
  args: {
    label: "From",
    location: null,
    query: "",
    options: [lobby],
    "onUpdate:query": () => {},
    onSelect: () => {},
    onClear: () => {},
    onChooseMap: () => {},
  },
  render: (args) => ({ setup: () => () => field(args) }),
};

export default meta;
type Story = StoryObj<Args>;

/** A search that keeps its query and the place chosen, as an app's does. */
const searching: Story["render"] = (args) => ({
  setup() {
    const query = ref(String(args.query));
    const location = ref<KozmosComboboxOption | null>(null);
    return () =>
      field({
        ...args,
        query: query.value,
        location: location.value,
        "onUpdate:query": (text: string) => {
          query.value = text;
        },
        onSelect: (place: KozmosComboboxOption) => {
          location.value = { ...place, description: place.description ?? "" };
        },
        onClear: () => {
          location.value = null;
          query.value = "";
        },
      });
  },
});

/** The Vue interaction check searches here, with the keyboard and by touch. */
export const Search: Story = { render: searching };

export const Resolved: Story = { args: { location: lobby } };

export const WithCurrentPosition: Story = {
  render: searching,
  args: {
    currentPosition: {
      value: "position-fix-17",
      label: "Current position",
      description: "North Terminal · Ground floor",
    },
  },
};

export const HostFiltered: Story = {
  render: searching,
  args: {
    query: "lift",
    filterMode: "host",
    options: [
      { value: "elevator-1", label: "Elevator", description: "Ground floor" },
    ],
  },
};

export const Loading: Story = { args: { query: "North", status: "loading" } };

export const Empty: Story = {
  args: { query: "Gallery", status: "empty", options: [] },
};

export const Error: Story = {
  args: {
    query: "Lobby",
    status: "error",
    statusText: "Search is unavailable. Choose a place on the map.",
  },
};

export const Disabled: Story = { args: { location: lobby, disabled: true } };

export const LongLocation: Story = {
  args: {
    location: {
      value: "assistance",
      label:
        "International departures assistance and accessible transport meeting point",
      description: "Upper departures level · International Terminal East",
    },
  },
};
