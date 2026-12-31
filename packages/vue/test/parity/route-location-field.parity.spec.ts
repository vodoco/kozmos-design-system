// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref } from "vue";
import {
  KozmosRouteLocationField,
  KozmosThemeProvider,
  type KozmosComboboxOption,
} from "../../src/index";
import { keyOn, pointerMovedLast, typeInto } from "./mounted-both";
import {
  button,
  e,
  focused,
  mountVue,
  press,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { renderBoth } from "./render";
import { stepsBoth, type Side } from "./steps-both";

/**
 * RouteLocationField in both: each of its stories, what each listener draws
 * and an app's own attributes, on a server; and, mounted, what React's
 * tests cover (RouteLocationField.test.tsx) and what its stories do: a
 * search typed, filtered or left as the host ranked it, a place, the blue
 * dot's place and the map chosen by pointer and by keyboard, a search
 * cleared and given up without losing the field's focus, and a place
 * changed or cleared. The document is compared after each step, its open
 * options among it, with what was heard, in its order, and what was
 * reported, never the place's identity.
 */
const both = (
  props: Record<string, unknown>,
  vueProps: Record<string, unknown> = props,
) => {
  const own = {
    label: "From",
    location: null,
    query: "",
    options: [lobby],
  };
  return renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [
      {
        react: KozmosReact.RouteLocationField,
        vue: KozmosRouteLocationField,
        props: {
          ...own,
          onQueryChange: noop,
          onSelect: noop,
          onClear: noop,
          ...props,
        },
        vueProps: { ...own, ...vueProps },
      },
    ],
  });
};
const noop = () => {};
const lobby: KozmosComboboxOption = {
  value: "lobby",
  label: "North terminal lobby",
  description: "North Terminal · Ground floor",
};
const elevator: KozmosComboboxOption = {
  value: "elevator-1",
  label: "Elevator",
  description: "Ground floor",
};
const position: KozmosComboboxOption = {
  value: "position-fix-17",
  label: "Current position",
  description: "North Terminal · Ground floor",
};

useOverlayPage();

describe("KozmosRouteLocationField draws what React's RouteLocationField draws", () => {
  it.each<[string, Record<string, unknown>, string[], string[]]>([
    [
      "Search",
      { onChooseMap: noop },
      ['role="combobox"', "Search for a place"],
      ["Clear search"],
    ],
    [
      "Resolved",
      { location: lobby },
      ["Clear location", "North terminal lobby"],
      ['role="combobox"'],
    ],
    ["WithCurrentPosition", { currentPosition: position }, ["From"], []],
    [
      "HostFiltered",
      { query: "lift", filterMode: "host", options: [elevator] },
      ["Clear search"],
      [],
    ],
    [
      "Loading",
      { query: "North", status: "loading" },
      ["Searching locations…"],
      [],
    ],
    [
      "Empty",
      { query: "Gallery", status: "empty", options: [] },
      ["No locations found"],
      [],
    ],
    [
      "Error",
      {
        query: "Lobby",
        status: "error",
        statusText: "Search is unavailable. Choose a place on the map.",
      },
      ["Search is unavailable.", 'aria-invalid="true"'],
      ["Locations are unavailable"],
    ],
    [
      "an error in the field's own words",
      { status: "error" },
      ["Locations are unavailable"],
      [],
    ],
    ["Disabled", { location: lobby, disabled: true }, ["disabled"], []],
    [
      "LongLocation",
      {
        location: {
          value: "assistance",
          label:
            "International departures assistance and accessible transport meeting point",
          description: "Upper departures level · International Terminal East",
        },
      },
      ["overflow-wrap:anywhere"],
      [],
    ],
    [
      "a place with no description, and the query it was found by left out",
      { location: { value: "gate", label: "Gate 42" }, query: "gat" },
      ["Gate 42"],
      ["gat<", '"gat"'],
    ],
    [
      "a place, its change listened for",
      { location: lobby, onEdit: noop },
      ['aria-label="Change From"'],
      ["Clear location"],
    ],
    [
      "a place, its change in the app's words",
      { location: lobby, onEdit: noop, changeLabel: "Ändern" },
      ['aria-label="Ändern From"'],
      [],
    ],
    [
      "a place's clear in the app's words",
      { location: lobby, clearLabel: "Clear origin" },
      ["Clear origin"],
      [],
    ],
    [
      "a search, its giving up listened for",
      { onCancelEdit: noop },
      ['aria-label="Cancel From"'],
      ["Clear search"],
    ],
    [
      "a disabled search, in the app's words",
      {
        query: "Lob",
        disabled: true,
        onCancelEdit: noop,
        cancelEditLabel: "Abbrechen",
        clearSearchLabel: "Leeren",
        placeholder: "Ort suchen",
        openLabel: "Öffnen",
      },
      ['aria-label="Abbrechen From"', "Leeren", "Ort suchen", "Öffnen"],
      [],
    ],
  ])("%s", async (_name, props, shows, hides) => {
    const { react, vue } = await both(props);
    for (const what of shows) expect(react).toContain(what);
    for (const what of hides) expect(react).not.toContain(what);
    expect(vue).toBe(react);
  });

  it("an app's own attributes, on the field", async () => {
    const own = { id: "origin", role: "group", "aria-label": "Origin" };
    const { react, vue } = await both(
      { ...own, className: "gap-4" },
      { ...own, class: "gap-4" },
    );
    expect(react).toContain('aria-label="Origin"');
    expect(vue).toBe(react);
  });

  it("the label names the search, whatever the app names the field", async () => {
    const { raw } = await both({ id: "origin" });
    const document = new DOMParser().parseFromString(raw.vue, "text/html");
    const input = document.querySelector("input")!;
    expect(input.id).not.toBe("origin");
    expect(document.querySelector("label")!.htmlFor).toBe(input.id);
  });
});

const field = () => document.querySelector<HTMLInputElement>("input")!;
const options = () =>
  [...document.querySelectorAll('[role="option"]')].map(
    (each) => each.textContent!,
  );
const option = (words: string) =>
  [...document.querySelectorAll('[role="option"]')].find((each) =>
    each.textContent!.includes(words),
  )!;
const events = (side: Side) =>
  side.events.map(({ component, eventName }) => `${component} ${eventName}`);

/**
 * A search held by the page, as React's Search story holds it: the query
 * and the place chosen, unless it `takes` none. `props` add to it; what is
 * heard is said with it.
 */
const search = (
  { takes = true, ...props }: Record<string, unknown>,
  steps: (() => unknown)[],
  listens: string[] = [],
) =>
  stepsBoth({
    react: (hear) => () => {
      const [query, setQuery] = React.useState(String(props.query ?? ""));
      const [location, setLocation] =
        React.useState<KozmosReact.ComboboxOption | null>(
          (props.location ?? null) as KozmosReact.ComboboxOption | null,
        );
      return e(
        "form",
        { onSubmit: () => hear("submit") },
        e(KozmosReact.RouteLocationField, {
          label: "From",
          options: [lobby, elevator] as KozmosReact.ComboboxOption[],
          ...props,
          query,
          location,
          onQueryChange: (text: string) => {
            hear(`query "${text}"`);
            setQuery(text);
          },
          onSelect: (place: KozmosReact.ComboboxOption) => {
            hear(`select ${JSON.stringify(place)}`);
            if (takes) setLocation(place);
          },
          onClear: () => {
            hear("clear");
            setLocation(null);
            setQuery("");
          },
          ...Object.fromEntries(
            listens.map((name) => [name, () => hear(name)]),
          ),
        }),
      );
    },
    vue: (hear) => {
      const query = ref(String(props.query ?? ""));
      const location = ref((props.location ?? null) as typeof lobby | null);
      return () =>
        h("form", { onSubmit: () => hear("submit") }, [
          h(KozmosRouteLocationField, {
            label: "From",
            options: [lobby, elevator],
            ...props,
            query: query.value,
            location: location.value,
            "onUpdate:query": (text: string) => {
              hear(`query "${text}"`);
              query.value = text;
            },
            onSelect: (place: KozmosComboboxOption) => {
              hear(`select ${JSON.stringify(place)}`);
              if (takes) location.value = place;
            },
            onClear: () => {
              hear("clear");
              location.value = null;
              query.value = "";
            },
            // Bound to nothing, none is listened for, as React's undefined.
            onEdit: listens.includes("onEdit")
              ? () => hear("onEdit")
              : undefined,
            onCancelEdit: listens.includes("onCancelEdit")
              ? () => hear("onCancelEdit")
              : undefined,
            onChooseMap: listens.includes("onChooseMap")
              ? () => hear("onChooseMap")
              : undefined,
          }),
        ]);
    },
    steps: [pointerMovedLast, ...steps],
  });
/** What a step saw, React's run and then Vue's, which are to be the same. */
function seen() {
  const all: unknown[] = [];
  return {
    see: (what: () => unknown) => () => void all.push(what()),
    both: () => {
      const half = all.length / 2;
      expect(all.slice(half)).toEqual(all.slice(0, half));
      return all.slice(0, half);
    },
  };
}

describe(
  "KozmosRouteLocationField's search, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    it("typing says the query and never a place; a place chosen is given whole, and reported without its identity", async () => {
      const { see, both } = seen();
      const { react, vue } = await search({}, [
        () => field().focus(),
        () => typeInto(field(), "North"),
        see(options),
        () => press(option("North terminal lobby")),
        see(() => document.querySelector("input")),
      ]);
      expect(both()).toEqual([[expect.stringContaining("North")], null]);
      expect(react.heard).toEqual([
        'query "North"',
        'query "North terminal lobby"',
        `select ${JSON.stringify(lobby)}`,
      ]);
      expect(events(react)).toEqual(["Combobox option_selected"]);
      expect(JSON.stringify(react.events)).not.toMatch(/lobby/i);
      expect(vue).toEqual(react);
    });

    it("a place the host did not take is not the one chosen when the options open again", async () => {
      const { see, both } = seen();
      const { react, vue } = await search({ takes: false }, [
        () => field().focus(),
        () => keyOn(field(), "ArrowDown"),
        () => press(option("Elevator")),
        () => typeInto(field(), ""),
        see(() =>
          [...document.querySelectorAll('[role="option"]')].map((each) =>
            each.getAttribute("aria-selected"),
          ),
        ),
      ]);
      expect(both()).toEqual([["false", "false"]]);
      expect(react.heard).toContain(`select ${JSON.stringify(elevator)}`);
      expect(vue).toEqual(react);
    });

    it("the keyboard opens the options, moves over the map and the blue dot, chooses and closes", async () => {
      const { see, both } = seen();
      const active = () =>
        document.getElementById(field().getAttribute("aria-activedescendant")!)
          ?.textContent;
      const { react, vue } = await search(
        { currentPosition: position },
        [
          () => field().focus(),
          () => keyOn(field(), "Escape"),
          see(options),
          () => keyOn(field(), "ArrowDown"),
          see(options),
          () => keyOn(field(), "End"),
          see(active),
          () => keyOn(field(), "ArrowUp"),
          see(active),
          () => keyOn(field(), "Enter"),
        ],
        ["onChooseMap"],
      );
      const [closed, open, last, before] = both();
      expect(closed).toEqual([]);
      expect(open).toHaveLength(4);
      expect(last).toBe("Select from the map");
      expect(before).toBe("Current position");
      expect(react.heard).toEqual([`select ${JSON.stringify(position)}`]);
      expect(vue).toEqual(react);
    });

    it("Enter on a place that is not there chooses neither the blue dot nor the map", async () => {
      const { react, vue } = await search(
        { currentPosition: position },
        [
          () => field().focus(),
          () => typeInto(field(), "Gate 99"),
          () => keyOn(field(), "Enter"),
        ],
        ["onChooseMap"],
      );
      expect(react.heard).toEqual(['query "Gate 99"']);
      expect(vue).toEqual(react);
    });

    it("the map is chosen from the options while a search is out, its stale places gone", async () => {
      const { see, both } = seen();
      const { react, vue } = await search(
        { status: "loading", statusText: "Searching places", query: "North" },
        [
          () => field().focus(),
          () => keyOn(field(), "ArrowDown"),
          see(options),
          () => press(option("Select from the map")),
        ],
        ["onChooseMap"],
      );
      expect(both()).toEqual([["Select from the map"]]);
      expect(react.heard).toEqual(["onChooseMap"]);
      expect(vue).toEqual(react);
    });

    it.each<[string, Record<string, unknown>, unknown[]]>([
      [
        "a synonym the host found is filtered out unless the host filters",
        { query: "lift" },
        [],
      ],
      [
        "and kept, as the host ranked it, when it does",
        { query: "lift", filterMode: "host" },
        [
          expect.stringContaining("North terminal lobby"),
          expect.stringContaining("Elevator"),
        ],
      ],
      [
        "a place whose identity another has is left out",
        { options: [lobby, { ...lobby, label: "Other lobby" }, elevator] },
        [expect.stringContaining("Elevator")],
      ],
      [
        "a place with a blank identity is left out",
        { options: [{ ...lobby, value: " " }, elevator] },
        [expect.stringContaining("Elevator")],
      ],
      [
        "the blue dot's place is offered whatever is searched for",
        { query: "no match", currentPosition: position },
        ["Current position"],
      ],
      [
        "but not with a blank identity",
        { query: "no match", currentPosition: { ...position, value: " " } },
        [],
      ],
      [
        "nor while it is disabled",
        { query: "no match", currentPosition: { ...position, disabled: true } },
        [],
      ],
      ["nor when it is not known", { query: "x", currentPosition: null }, []],
      [
        "no place is offered after an error",
        { status: "error", query: "" },
        [],
      ],
    ])("%s", async (_name, props, offered) => {
      const { see, both } = seen();
      const { react, vue } = await search(props, [
        () => field().focus(),
        () => keyOn(field(), "ArrowDown"),
        see(options),
      ]);
      expect(both()).toEqual([offered]);
      expect(vue).toEqual(react);
    });

    it("the options come and go as the host's search does", async () => {
      const { see, both } = seen();
      const states = ["ready", "loading", "ready"] as const;
      const { react, vue } = await stepsBoth({
        react: () => () => {
          const [at, setAt] = React.useState(0);
          return e(
            "div",
            null,
            e(KozmosReact.RouteLocationField, {
              label: "From",
              location: null,
              query: "",
              options: [lobby] as KozmosReact.ComboboxOption[],
              status: states[at],
              onQueryChange: noop,
              onSelect: noop,
              onClear: noop,
            }),
            e("button", { onClick: () => setAt(at + 1) }, "Next"),
          );
        },
        vue: () => {
          const at = ref(0);
          return () =>
            h("div", [
              h(KozmosRouteLocationField, {
                label: "From",
                location: null,
                query: "",
                options: [lobby],
                status: states[at.value],
              }),
              h("button", { onClick: () => at.value++ }, "Next"),
            ]);
        },
        steps: [
          pointerMovedLast,
          () => field().focus(),
          () => keyOn(field(), "ArrowDown"),
          see(() => options().length),
          // The browser's own click, which moves no focus.
          () => button("Next")!.click(),
          see(() => options().length),
          () => button("Next")!.click(),
          see(() => options().length),
        ],
      });
      expect(both()).toEqual([1, 0, 1]);
      expect(vue).toEqual(react);
    });

    it("clearing a search and giving it up keep the field's focus and are heard once", async () => {
      const { see, both } = seen();
      const { react, vue } = await search(
        { query: "draft" },
        [
          () => field().focus(),
          () => press(button("Cancel From")!),
          see(focused),
          () => press(button("Clear search")!),
          see(focused),
          see(() => field().value),
          see(() => !!button("Clear search")),
        ],
        ["onCancelEdit"],
      );
      expect(both()).toEqual(["From", "From", "", false]);
      expect(react.heard).toEqual(["onCancelEdit", "clear"]);
      expect(events(react)).toEqual([
        "Button button_clicked",
        "Button button_clicked",
      ]);
      expect(vue).toEqual(react);
    });

    it("a place is changed, not cleared, while its change is listened for", async () => {
      const changing = await search(
        { location: lobby },
        [() => press(button("Change From")!)],
        ["onEdit"],
      );
      expect(changing.react.heard).toEqual(["onEdit"]);
      expect(changing.vue).toEqual(changing.react);
      const clearing = await search({ location: lobby, query: "lob" }, [
        () => press(button("Clear location")!),
        () => expect(field().value).toBe(""),
      ]);
      expect(clearing.react.heard).toEqual(["clear"]);
      expect(clearing.vue).toEqual(clearing.react);
    });

    it("disabled, it takes no press and opens nothing", async () => {
      const { see, both } = seen();
      const { react, vue } = await search(
        { disabled: true, query: "North" },
        [
          () => button("Clear search")!.click(),
          () => button("Cancel From")!.click(),
          () => button("Open options")!.click(),
          () => keyOn(field(), "ArrowDown"),
          see(options),
        ],
        ["onCancelEdit", "onChooseMap"],
      );
      expect(both()).toEqual([[]]);
      expect(react.heard).toEqual([]);
      expect(vue).toEqual(react);
    });
  },
);

describe("KozmosRouteLocationField's v-model:query", () => {
  it("bound to nothing yet is an empty search the app holds", async () => {
    const query = ref<string | undefined>(undefined);
    await mountVue(() =>
      h(KozmosRouteLocationField, {
        label: "From",
        location: null,
        query: query.value as string,
        "onUpdate:query": (text: string) => {
          query.value = text;
        },
        options: [lobby],
      }),
    );
    expect(field().value).toBe("");
    typeInto(field(), "Lob");
    await settle();
    expect(query.value).toBe("Lob");
    expect(button("Clear search")).toBeTruthy();
    query.value = undefined;
    await settle();
    expect(field().value).toBe("");
  });
});
