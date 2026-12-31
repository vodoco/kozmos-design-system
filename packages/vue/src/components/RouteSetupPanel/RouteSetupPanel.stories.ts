import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref } from "vue";
import {
  KozmosButton,
  KozmosRouteLocationField,
  KozmosRouteSetupPanel,
  type KozmosComboboxOption,
} from "../../index";

/**
 * Vue's RouteSetupPanel: the stories React's has, with the same names and
 * args, each inside the KozmosThemeProvider the Storybook's decorator gives
 * every story. test/parity holds each to React's story of its name. React's
 * `children` is the default slot.
 */
type Args = Record<string, unknown>;

const lobby: KozmosComboboxOption = {
  value: "lobby",
  label: "North terminal lobby",
  description: "North Terminal · Ground floor",
};
const gallery: KozmosComboboxOption = {
  value: "gallery",
  label: "Gallery",
  description: "North Terminal · Level 2",
};

const meta: Meta<Args> = {
  title: "Vue/SDK/Navigation/RouteSetupPanel",
  component: KozmosRouteSetupPanel,
  parameters: { layout: "padded" },
  args: { ready: false, onContinue: () => {}, onClose: () => {} },
  render: ({ children, ...args }) => ({
    setup: () => () =>
      h(KozmosRouteSetupPanel, args as never, () => children as string),
  }),
};

export default meta;
type Story = StoryObj<Args>;

/** One of the route's points: its place, and the search for another. */
const point = (label: string, clearLabel: string, start: typeof lobby) => {
  const location = ref<KozmosComboboxOption | null>(start);
  const query = ref("");
  return {
    location,
    field: (disabled: boolean | undefined) =>
      h(KozmosRouteLocationField, {
        label,
        location: location.value,
        query: query.value,
        options: [lobby, gallery],
        disabled,
        "onUpdate:query": (text: string) => {
          query.value = text;
        },
        onSelect: (place: KozmosComboboxOption) => {
          location.value = place;
        },
        onClear: () => {
          location.value = null;
          query.value = "";
        },
        clearLabel,
      }),
  };
};

/** The Vue interaction check clears a place here, and finds it again. */
export const Locations: Story = {
  render: ({ children: _children, ...args }) => ({
    setup() {
      const origin = point("From", "Clear origin", lobby);
      const destination = point("To", "Clear destination", gallery);
      const pending = args.pending as boolean | undefined;
      return () =>
        h(
          KozmosRouteSetupPanel,
          {
            ...args,
            ready: !!origin.location.value && !!destination.location.value,
            description: "Search for a place to choose your route points.",
          },
          () => [origin.field(pending), destination.field(pending)],
        );
    },
  }),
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
  render: ({ children: _children, ...args }) => ({
    setup: () => () =>
      h(KozmosRouteSetupPanel, args as never, () => [
        h("p", null, "Selected point: North terminal lobby · Ground floor"),
        h(
          KozmosButton,
          {
            variant: "outline",
            class: "h-auto min-h-11 whitespace-normal",
            onClick: () => {},
          },
          () => "Choose from a list instead",
        ),
      ]),
  }),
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
