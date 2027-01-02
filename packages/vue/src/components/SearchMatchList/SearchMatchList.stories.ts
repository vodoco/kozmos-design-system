import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref, type ComponentPublicInstance } from "vue";
import {
  KozmosOnScreenKeyboard,
  KozmosSearchBar,
  KozmosSearchMatchList,
  KozmosStack,
  KozmosSurface,
  KozmosThemeProvider,
  type KozmosPOIResultListItem,
} from "../../index";

/**
 * Vue's SearchMatchList: the stories React's has, with the same names and
 * args. test/parity/search-match-list.parity.spec.ts draws them in both.
 */
type Args = Record<string, unknown>;

/** A place as a search gives it, `minutes` away. */
const place = (
  resultIndex: number,
  id: string,
  name: string,
  floorLabel: string,
  minutes: number,
): KozmosPOIResultListItem => ({
  poi: { id, name, floorLabel, media: [], actions: [] },
  result: {
    poiId: id,
    resultIndex,
    selected: false,
    featured: false,
    travelEstimate: {
      durationSeconds: minutes * 60,
      durationLabel: `${minutes} min`,
    },
  },
});

const PLACES = [
  place(1, "cafe", "Harbour Café", "Level 2", 3),
  place(2, "carpark", "Car park C", "Ground floor", 6),
  place(3, "cardiology", "Outpatients cardiology and X-ray", "Level 1", 9),
  place(4, "gift", "Gift shop", "Ground floor", 2),
  place(5, "help", "Help desk", "Ground floor", 1),
  place(6, "pharmacy", "Pharmacy", "Level 1", 4),
];

const meta: Meta<Args> = {
  title: "Vue/SDK/Search and browse/SearchMatchList",
  component: KozmosSearchMatchList,
  args: {
    items: PLACES.slice(0, 3),
    query: "ca",
    onSelect: () => {},
  },
  render: (args) => ({
    setup: () => () => h(KozmosSearchMatchList, args as never),
  }),
  // The card React's decorator puts round each story.
  decorators: [
    (_story, { parameters }) => ({
      components: { KozmosSurface },
      setup: () => ({
        width: `min(${parameters.wide ? "47.5rem" : "25rem"}, 100%)`,
      }),
      template: `<KozmosSurface class="rounded-panel px-4 py-2" :style="{ width }"><story /></KozmosSurface>`,
    }),
  ],
};

export default meta;
type Story = StoryObj<Args>;

/** One under another, as on an upright kiosk or a phone. */
export const Default: Story = {};

/** Three side by side, as in a wide kiosk's low card. */
export const SideBySide: Story = {
  args: { columns: 3 },
  parameters: { wide: true },
};

/** Nothing matches: the room stays, and the words say what to try. */
export const NothingFound: Story = { args: { items: [], query: "cafq" } };

/** One that cannot be reached now takes no press, and says why. */
export const Unavailable: Story = {
  args: {
    items: [
      PLACES[0],
      {
        poi: PLACES[1].poi,
        result: {
          ...PLACES[1].result,
          available: false,
          unavailableReason: "Closed for repairs",
        },
      },
    ],
  },
};

/** An Arabic page: each name keeps its own direction, and starts at the right. */
export const RightToLeft: Story = {
  args: {
    items: [
      place(1, "cafe", "مقهى المستشفى", "الطابق 2", 3),
      place(2, "starbucks", "Starbucks", "الطابق 1", 6),
    ],
    query: "مست",
    label: "النتائج",
    countLabel: (count: number) => `النتائج: ${count}`,
  },
  render: (args, { globals }: { globals?: Record<string, unknown> } = {}) => ({
    setup: () => () =>
      h(
        KozmosThemeProvider,
        {
          dir: "rtl",
          theme: globals?.theme === "dark" ? "dark" : "light",
          density: globals?.density === "compact" ? "compact" : "touch",
        },
        () => h(KozmosSearchMatchList, { ...args, lang: "ar" } as never),
      ),
  }),
};

const plain = (words: string) =>
  words.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Each name on one line, in whichever font. */
const SHORT = PLACES.map((each) =>
  each.poi.id === "cardiology"
    ? place(3, "cardiology", "Cardiology", "Level 1", 9)
    : each,
);

/**
 * A kiosk's search: type on the screen, and the keys stay where they are as
 * the matches come and go. A match that takes a second line makes the list
 * taller: in a kiosk's map the card stands on its foot, so the keys stay then
 * too.
 */
export const WithTheKeyboard: Story = {
  render: () => ({
    setup: () => {
      const field = ref<ComponentPublicInstance | null>(null);
      const query = ref("ca");
      return () => {
        const typed = plain(query.value.trim());
        const items = typed
          ? SHORT.filter(({ poi }) => plain(poi.name).includes(typed))
          : [];
        return h(KozmosStack, { gap: 2 }, () => [
          h(KozmosSearchBar, {
            ref: field,
            variant: "inline",
            inputmode: "none",
            placeholder: "Search for a place",
            modelValue: query.value,
            "onUpdate:modelValue": (next: string) => {
              query.value = next;
            },
          }),
          h(KozmosSearchMatchList, {
            items,
            query: query.value,
            onSelect: (id: string) => {
              query.value = SHORT.find(({ poi }) => poi.id === id)!.poi.name;
            },
          }),
          h(KozmosOnScreenKeyboard, { target: field }),
        ]);
      };
    },
  }),
};
