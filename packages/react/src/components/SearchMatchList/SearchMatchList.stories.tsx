import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { SearchMatchList } from "./SearchMatchList";
import { OnScreenKeyboard } from "../OnScreenKeyboard";
import type { POIResultListItem } from "../POIResultList";
import { SearchBar } from "../SearchBar/SearchBar";
import { Stack } from "../Stack/Stack";
import { Surface } from "../Surface/Surface";
import { ThemeProvider } from "../ThemeProvider/ThemeProvider";

/** A place as a search gives it, `minutes` away. */
const place = (
  resultIndex: number,
  id: string,
  name: string,
  floorLabel: string,
  minutes: number,
): POIResultListItem => ({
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

const meta: Meta<typeof SearchMatchList> = {
  id: "product-sdk-searchmatchlist",
  title: "SDK/Search and browse/SearchMatchList",
  component: SearchMatchList,
  args: {
    items: PLACES.slice(0, 3),
    query: "ca",
    onSelect: () => {},
  },
  decorators: [
    (Story, { parameters }) => (
      <Surface
        className="rounded-panel px-4 py-2"
        style={{
          width: `min(${parameters.wide ? "47.5rem" : "25rem"}, 100%)`,
        }}
      >
        <Story />
      </Surface>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof SearchMatchList>;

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
  render: (args, { globals }) => (
    <ThemeProvider
      dir="rtl"
      theme={globals.theme === "dark" ? "dark" : "light"}
    >
      <SearchMatchList {...args} lang="ar" />
    </ThemeProvider>
  ),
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
  render: function WithTheKeyboard() {
    const field = React.useRef<HTMLInputElement>(null);
    const [query, setQuery] = React.useState("ca");
    const typed = plain(query.trim());
    const items = typed
      ? SHORT.filter(({ poi }) => plain(poi.name).includes(typed))
      : [];
    return (
      <Stack gap={2}>
        <SearchBar
          ref={field}
          variant="inline"
          inputMode="none"
          placeholder="Search for a place"
          value={query}
          onChange={setQuery}
        />
        <SearchMatchList
          items={items}
          query={query}
          onSelect={(id) =>
            setQuery(SHORT.find(({ poi }) => poi.id === id)!.poi.name)
          }
        />
        <OnScreenKeyboard target={field} />
      </Stack>
    );
  },
};
