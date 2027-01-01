// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref } from "vue";
import * as React from "react";
import {
  KozmosOnScreenKeyboard,
  KozmosSearchBar,
  KozmosSearchMatchList,
  KozmosStack,
  KozmosThemeProvider,
} from "../../src/index";
import { e, press, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { renderBoth } from "./render";
import { stepsBoth } from "./steps-both";

/**
 * SearchMatchList in both (decision 354): its stories, whose kiosk is a
 * search, the matches and the keyboard under them, and what React's tests
 * cover: a press reported and told once, the room of the matches there are
 * not, a place that cannot be reached, and its words as a search runs, finds
 * nothing and finds some.
 */
useOverlayPage();

type Props = Record<string, unknown>;

const place = (
  resultIndex: number,
  id: string,
  name: string,
  floorLabel: string,
  result: Props = {},
) => ({
  poi: { id, name, floorLabel, media: [], actions: [] },
  result: {
    poiId: id,
    resultIndex,
    selected: false,
    featured: false,
    travelEstimate: { durationSeconds: 180, durationLabel: "3 min" },
    ...result,
  },
});
const CAFE = place(1, "cafe", "Harbour Café", "Level 2");
const PARK = place(2, "park", "Car park C", "Ground floor");
const XRAY = place(3, "xray", "Outpatients cardiology and X-ray", "Level 1");

const both = (props: Props, provider: Props = {}) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    props: provider,
    children: [
      {
        react: KozmosReact.SearchMatchList,
        vue: KozmosSearchMatchList,
        props: { onSelect: () => {}, ...props },
      },
    ],
  } as never);

const rows = () => [...document.querySelectorAll("button")];

/** The list, its props changed by what each step says. */
const held = (first: Props) => {
  let setReact: (props: Props) => void;
  const now = ref<Props>(first);
  return {
    give: (props: Props) => () => {
      setReact?.(props);
      now.value = props;
    },
    react: (hear: (what: string) => void) =>
      function Tree() {
        const [props, set] = React.useState(first);
        setReact = set;
        return e(
          KozmosReact.ThemeProvider,
          null,
          e(KozmosReact.SearchMatchList, {
            onSelect: (id: string) => hear(id),
            ...props,
          } as never),
        );
      },
    vue: (hear: (what: string) => void) => () =>
      h(KozmosThemeProvider, () =>
        h(KozmosSearchMatchList, {
          onSelect: (id: string) => hear(id),
          ...now.value,
        } as never),
      ),
  };
};

describe("KozmosSearchMatchList draws what React's SearchMatchList draws", () => {
  it.each<[string, Props, Props?]>([
    ["Default", { items: [CAFE, PARK, XRAY], query: "ca" }],
    ["SideBySide", { items: [CAFE, PARK, XRAY], query: "ca", columns: 3 }],
    ["NothingFound", { items: [], query: "cafq" }],
    [
      "Unavailable",
      {
        items: [
          CAFE,
          place(2, "park", "Car park C", "Ground floor", {
            available: false,
            unavailableReason: "Closed for repairs",
          }),
        ],
        query: "ca",
      },
    ],
    [
      "RightToLeft",
      {
        items: [
          place(1, "cafe", "مقهى المستشفى", "الطابق 2"),
          place(2, "starbucks", "Starbucks", "الطابق 1"),
        ],
        query: "مست",
        label: "النتائج",
        countLabel: (count: number) => `النتائج: ${count}`,
        lang: "ar",
      },
      { dir: "rtl" },
    ],
    ["a search that runs", { query: "ca" }],
    ["nothing typed", { items: [], query: " " }],
    [
      "more than it has room for, in the app's own words",
      {
        items: [
          place(1, "a", "カフェ", "2階", {
            nameLanguage: "ja",
            unitLabel: "214",
            travelEstimate: {
              durationSeconds: 60,
              durationLabel: "1 min",
              band: "nearby",
            },
          }),
          PARK,
          XRAY,
        ],
        query: "カ",
        max: 2,
        travelTimeBandLabels: { nearby: "近く" },
        id: "matches",
        style: { marginTop: "4px" },
      },
    ],
    [
      "nothing found, in the app's own words",
      {
        items: [],
        query: " x ",
        noMatchLabel: (query: string) => `Nichts heißt „${query}“.`,
        noMatchHint: "Weniger Buchstaben versuchen.",
      },
    ],
  ])("%s", async (_, props, provider) => {
    const { react, vue } = await both(props, provider);
    expect(react).toContain("kozmos-matches");
    expect(vue).toBe(react);
  });

  it(
    "tells of a press once, with its analytics, and not of one it does not take",
    async () => {
      const closed = place(3, "xray", "X-ray", "Level 1", { available: false });
      const { react, vue } = await stepsBoth({
        ...held({ items: [CAFE, PARK, closed], query: "ca" }),
        steps: [() => press(rows()[1]), () => press(rows()[2])],
      });
      expect(react.heard).toEqual(["park"]);
      expect(react.events).toEqual([
        {
          component: "SearchMatchList",
          eventName: "poi_result_selected",
          properties: { poiId: "park", resultIndex: 2, featured: false },
        },
      ]);
      expect(vue).toEqual(react);
    },
    STEPS_TIMEOUT,
  );

  it(
    "goes from a search that runs to none, to some, to others",
    async () => {
      const page = held({ query: "c" });
      const { react, vue } = await stepsBoth({
        ...page,
        steps: [
          page.give({ items: [], query: "cq" }),
          page.give({ items: [CAFE], query: "ca" }),
          page.give({ items: [PARK, CAFE], query: "car" }),
          page.give({ query: "car " }),
        ],
      });
      const said = react.drawn.map((drawn) => {
        const page = document.createElement("div");
        page.innerHTML = drawn;
        return (
          page
            .querySelector("[role=status]")!
            // The document is drawn with each stretch of text in quotes.
            .textContent!.replace(/"?\s+"?|^"|"$/g, " ")
            .trim()
            .replace(/ +/g, " ")
        );
      });
      expect(said).toEqual([
        "",
        "Nothing called “cq”. Try fewer letters.",
        "1 match",
        "2 matches",
        "",
      ]);
      expect(vue).toEqual(react);
    },
    STEPS_TIMEOUT,
  );

  it(
    "WithTheKeyboard: the matches follow the keys, and one fills the search",
    async () => {
      const among = (query: string) =>
        [CAFE, PARK, XRAY].filter(({ poi }) =>
          poi.name.toLowerCase().includes(query),
        );
      const field = ref(null);
      const words = ref("ca");
      const bar = { variant: "inline", placeholder: "Search for a place" };
      const named = (id: string) =>
        [CAFE, PARK, XRAY].find(({ poi }) => poi.id === id)!.poi.name;
      const key = (name: string) => () =>
        press(
          [...document.querySelectorAll(".kozmos-keyboard-key")].find(
            (one) =>
              (one.getAttribute("aria-label") ?? one.textContent) === name,
          )!,
        );
      const { react, vue } = await stepsBoth({
        react: (hear) =>
          function Tree() {
            const input = React.useRef<HTMLInputElement>(null);
            const [query, setQuery] = React.useState("ca");
            return e(
              KozmosReact.ThemeProvider,
              null,
              e(
                KozmosReact.Stack,
                { gap: 2 },
                e(KozmosReact.SearchBar, {
                  ...bar,
                  ref: input,
                  inputMode: "none",
                  value: query,
                  onChange: setQuery,
                } as never),
                e(KozmosReact.SearchMatchList, {
                  items: among(query) as never,
                  query,
                  onSelect: (id: string) => {
                    hear(id);
                    setQuery(named(id));
                  },
                }),
                e(KozmosReact.OnScreenKeyboard, { target: input }),
              ),
            );
          },
        vue: (hear) => () =>
          h(KozmosThemeProvider, () =>
            h(KozmosStack, { gap: 2 }, () => [
              h(KozmosSearchBar, {
                ...bar,
                ref: field,
                inputmode: "none",
                modelValue: words.value,
                "onUpdate:modelValue": (next: string) => {
                  words.value = next;
                },
              } as never),
              h(KozmosSearchMatchList, {
                items: among(words.value) as never,
                query: words.value,
                onSelect: (id: string) => {
                  hear(id);
                  words.value = named(id);
                },
              }),
              h(KozmosOnScreenKeyboard, { target: field.value }),
            ]),
          ),
        steps: [
          key("r"),
          key("x"),
          key("Delete"),
          () => press(document.querySelector(".kozmos-match")!),
        ],
      });
      expect(react.heard).toEqual(["park"]);
      expect(
        react.drawn.map(
          (drawn) =>
            drawn.split('class="kozmos-reset kozmos-quiet-hover kozmos-match"')
              .length - 1,
        ),
      ).toEqual([3, 2, 0, 2, 0]);
      expect(vue).toEqual(react);
    },
    STEPS_TIMEOUT,
  );
});
