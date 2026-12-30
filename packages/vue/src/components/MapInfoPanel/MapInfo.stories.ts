import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref } from "vue";
import {
  KozmosMapInfo,
  KozmosSearchBar,
  type KozmosMapInfoContent,
} from "../../index";

/**
 * Vue's own story: React has none for MapInfo, whose checks draw its map
 * browse example (scripts/check-map-info.mjs). It is what a browser needs to
 * hold KozmosMapInfo to React's: a map with a search on it, and what the map
 * says about itself, beside it where there is room and over it where there is
 * not. scripts/check-vue-interactions.mjs opens and closes it with a real
 * pointer and keyboard at both widths; test/parity/map-info.parity.spec.ts
 * runs the same steps in React and Vue in jsdom.
 */
const content: KozmosMapInfoContent = {
  title: "About this map",
  introduction: "Explore the venue and find the places and services you need.",
  faqs: [
    {
      id: "floors",
      question: "How do I change floors?",
      answer: "Open the floor selector and choose a level.",
    },
  ],
  credits: [{ id: "owner", label: "Indoor map data © Example venue" }],
  links: [
    {
      id: "support",
      label: "Contact support",
      href: "mailto:support@example.com",
    },
  ],
  versions: [{ id: "app", label: "App version", value: "Example" }],
};

const meta: Meta = {
  title: "Vue/SDK/Map controls/MapInfo",
  component: KozmosMapInfo,
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj;

/** A map with a search, and the information its control opens. */
export const Default: Story = {
  render: () => ({
    setup() {
      const open = ref(false);
      return () =>
        h(
          KozmosMapInfo,
          {
            open: open.value,
            "onUpdate:open": (next: boolean) => {
              open.value = next;
            },
            content,
            style: { width: "100%", height: "42rem" },
          },
          () =>
            h("div", { class: "h-full bg-muted p-4" }, [
              // Clear of the information's control, on a phone too.
              h(
                "div",
                { style: { maxWidth: "min(20rem, calc(100% - 4rem))" } },
                [
                  h(KozmosSearchBar, {
                    "aria-label": "Search this building",
                    placeholder: "Search",
                  }),
                ],
              ),
            ]),
        );
    },
  }),
};
