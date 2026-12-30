import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, ref, useId, type PropType } from "vue";
import type { POIAction, POIPresentation } from "@kozmos-ds/product-contracts";
// The venues are one set of data, React's stories' own, which names no React:
// the two Storybooks show the same places.
import {
  entranceDetails,
  entrancePOI,
  fitnessDetails,
  fitnessPOI,
  fullFieldDetails,
  longContentDetails,
  longContentPOI,
  parkingDetails,
  parkingPOI,
  poiActionLabels,
  restaurantDetails,
  restaurantPOI,
  retailDetails,
  retailPOI,
} from "../../../../react/src/components/POIDetailPanel/POIDetailPanel.fixtures";
import {
  KozmosAdaptiveMapShell,
  KozmosButton,
  KozmosPOIDetailPanel,
  KozmosText,
  type KozmosPOIActionState,
} from "../../index";

/**
 * Vue's venue scenarios: the stories React's POIDetailExamples has, with the
 * same names and args, each a place's details as a product holds them, its
 * toggles, its close and its messages working, on its own or in
 * KozmosAdaptiveMapShell. test/parity/story-renders.parity.spec.ts draws each
 * in both and holds Vue's render to React's.
 */
type Args = Record<string, unknown> & { poi: POIPresentation };

/** A Kozmos part's element, for the focus this example moves. */
const focusOn = (part: { $el?: unknown } | null) =>
  requestAnimationFrame(() => (part?.$el as HTMLElement | undefined)?.focus());

const Example = defineComponent({
  name: "PlaceDetailsExample",
  props: {
    args: { type: Object as PropType<Args>, required: true },
    map: { type: Boolean, default: false },
  },
  setup(props) {
    const favourite = ref(false);
    const bookmark = ref(false);
    const message = ref("");
    const open = ref(true);
    const expanded = ref(false);
    const bottom = ref(true);
    let opener: { $el?: unknown } | null = null;
    let panel: { $el?: unknown } | null = null;
    const panelId = useId();
    const onAction = (action: POIAction) => {
      if (action === "favourite") favourite.value = !favourite.value;
      else if (action === "bookmark") bookmark.value = !bookmark.value;
      else
        message.value =
          action === "navigate"
            ? "Demo route requested. No route has been calculated."
            : `Demo ${action} requested. No external action was performed.`;
    };
    const reopen = () => {
      open.value = true;
      requestAnimationFrame(() => focusOn(panel));
    };
    const close = () => {
      open.value = false;
      requestAnimationFrame(() => focusOn(opener));
    };
    const reopenButton = (variant?: "outline") =>
      h(
        KozmosButton,
        {
          ref: (instance: unknown) => {
            opener = instance as typeof opener;
          },
          variant,
          onClick: reopen,
        },
        () => ["View ", props.args.poi.name],
      );
    const details = () => {
      if (!open.value) return null;
      const { map, args } = props;
      const states: Partial<Record<POIAction, KozmosPOIActionState>> = {
        favourite: { pressed: favourite.value },
        bookmark: { pressed: bookmark.value },
        ...(args.actionStates as object | undefined),
      };
      return h(
        "div",
        {
          style: {
            display: "flex",
            flexDirection: "column",
            height: map ? "100%" : undefined,
            minHeight: "0",
          },
        },
        [
          map && bottom.value
            ? h(
                KozmosButton,
                {
                  variant: "ghost",
                  type: "button",
                  "aria-expanded": expanded.value,
                  "aria-controls": panelId,
                  onClick: () => {
                    expanded.value = !expanded.value;
                  },
                },
                () => (expanded.value ? "Show more map" : "Show more details"),
              )
            : null,
          h(KozmosPOIDetailPanel, {
            ...(args as never),
            ref: (instance: unknown) => {
              panel = instance as typeof panel;
            },
            id: panelId,
            tabindex: -1,
            style: {
              width: "100%",
              flex: map ? "1" : undefined,
              minHeight: "0",
            },
            // Hosted in the shell, sheet or side panel alike, the card paints
            // no surface of its own and sits on the panel's (GAP-083); "panel"
            // is for a card that is the desktop panel itself.
            presentation: map ? "sheet" : "inline",
            actionStates: states,
            onAction,
            onClose: close,
            onSupplementaryAction: (action: string) => {
              message.value = `Demo ${action} requested. No external action was performed.`;
            },
          }),
        ],
      );
    };
    const shell = () =>
      h(
        KozmosAdaptiveMapShell,
        {
          style: { flex: "1", minHeight: "0" },
          panelLabel: "Place details",
          panelFraction: expanded.value ? 0.88 : 0.55,
          onLayoutChange: (layout: { presentation: string }) => {
            bottom.value = layout.presentation === "bottom";
          },
        },
        {
          ...(open.value ? { panel: () => [details()!] } : {}),
          map: () =>
            h(
              "div",
              {
                style: {
                  display: "grid",
                  placeContent: "start",
                  height: "100%",
                  padding: "1rem",
                  gap: "1rem",
                },
              },
              [
                h(
                  KozmosText,
                  { size: "sm", color: "muted" },
                  () => "Map renderer placeholder",
                ),
                open.value ? null : reopenButton("outline"),
              ],
            ),
        } as never,
      );
    return () =>
      h(
        "div",
        {
          style: {
            display: "flex",
            flexDirection: "column",
            height: props.map ? "100dvh" : undefined,
            minHeight: "0",
          },
        },
        [
          h("div", { style: { padding: "0.75rem 1rem", flexShrink: "0" } }, [
            h(
              KozmosText,
              { size: "sm", color: "muted" },
              () =>
                "SDK reference example · illustrative data, no live map or external actions. Photos and logos not supplied.",
            ),
            h(KozmosText, { size: "sm", role: "status" }, () => message.value),
          ]),
          props.map
            ? shell()
            : h(
                "div",
                {
                  style: {
                    width: "100%",
                    maxWidth: "25rem",
                    marginInline: "auto",
                    padding: "0.75rem",
                  },
                },
                [open.value ? null : reopenButton(), details()],
              ),
        ],
      );
  },
});

const meta: Meta<Args> = {
  title: "Vue/Examples/Place details/Venue scenarios",
  component: KozmosPOIDetailPanel,
  parameters: { layout: "fullscreen" },
  args: {
    poi: restaurantPOI,
    details: restaurantDetails,
    actionLabels: poiActionLabels,
  },
  render: (args) => ({
    setup: () => () => h(Example, { key: args.poi.id, args }),
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Restaurant: Story = {};
export const Entrance: Story = {
  args: { poi: entrancePOI, details: entranceDetails },
};
export const Retail: Story = {
  args: { poi: retailPOI, details: retailDetails },
};
export const Fitness: Story = {
  args: { poi: fitnessPOI, details: fitnessDetails },
};
export const Parking: Story = {
  args: { poi: parkingPOI, details: parkingDetails },
};
export const FullFieldCatalogue: Story = {
  args: {
    poi: {
      ...restaurantPOI,
      id: "catalogue",
      name: "POI field catalogue",
      description: "Synthetic all-fields stress test. Not a real venue.",
    },
    details: fullFieldDetails,
  },
};
export const OnMap: Story = {
  render: (args) => ({
    setup: () => () => h(Example, { key: args.poi.id, args, map: true }),
  }),
};
export const MissingData: Story = {
  args: {
    poi: {
      ...entrancePOI,
      availability: "unknown",
      availabilityLabel: "Hours unavailable",
      buildingLabel: undefined,
      actions: ["navigate", "share"],
    },
    details: { groups: [{ id: "empty", heading: "Amenities", items: [] }] },
  },
};
export const FailedMedia: Story = {
  args: {
    poi: {
      ...restaurantPOI,
      media: [
        {
          id: "failed",
          src: "data:image/png;base64,broken",
          alt: "Il Forno dining room",
        },
      ],
    },
  },
};
export const ActionStates: Story = {
  args: {
    actionStates: {
      navigate: {
        disabled: true,
        message: "Route unavailable. Select a starting point.",
        messageTone: "error",
      },
    },
    supplementaryActionStates: {
      book: {
        loading: true,
        message: "Booking request in progress (example state).",
      },
    },
  },
};
export const LongContent: Story = {
  args: { poi: longContentPOI, details: longContentDetails },
};
