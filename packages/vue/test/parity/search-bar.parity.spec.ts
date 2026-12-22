// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { createCommentVNode, h, ref } from "vue";
import {
  KozmosAISearchButton,
  KozmosMapOverlay,
  KozmosSearchBar,
  KozmosThemeProvider,
} from "../../src/index";
import { keyOn, typeInto } from "./mounted-both";
import { button, e, press, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";
import { stepsBoth } from "./steps-both";

/**
 * SearchBar in both: its three stories, which React draws by hand, and the
 * part with its own attributes, names, states and row, on a server; and,
 * mounted, what React's tests cover (SearchBar.test.tsx): typing heard by
 * v-model as React's onChange, text the app refuses taken back, the clear's
 * order (the focus back in the field before the model empties, then
 * `clear`), a host moving the focus on, one event a press, Enter's search
 * reported with its query once the app's keydown left it alone and no
 * input method is composing, no form submitted, no press on a disabled or
 * read-only bar, and the field live after its row comes or goes.
 */
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const both = (...children: Drawn[]) => renderBoth(inTheme(...children));
const noop = () => {};

/** The bar in both: React's `value` is Vue's `modelValue`. */
const bar = (
  props: Record<string, unknown>,
  slots: Record<string, (Drawn | string)[]> = {},
) => {
  const { className, value, readOnly, onChange: _onChange, ...rest } = props;
  return slotted(KozmosReact.SearchBar, KozmosSearchBar, props, slots, {
    ...rest,
    ...("value" in props ? { modelValue: value } : {}),
    ...(readOnly === undefined ? {} : { readonly: readOnly }),
    ...(className === undefined ? {} : { class: className }),
  });
};
const assistant: Drawn = {
  react: KozmosReact.AISearchButton,
  vue: KozmosAISearchButton,
};

useOverlayPage();

describe("KozmosSearchBar draws what React's SearchBar draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "w-[400px]" }, [
        bar({ value: "", onChange: noop, placeholder: "Where to?" }),
      ]),
    );
    expect(react).toContain('placeholder="Where to?"');
    expect(vue).toBe(react);
  });

  it("DisabledAndReadOnly: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element(
        "div",
        { className: "flex w-[400px] max-w-full flex-col gap-3" },
        [
          bar({
            "aria-label": "Search, disabled",
            value: "Gate B12",
            onChange: noop,
            disabled: true,
          }),
          bar({
            "aria-label": "Search, read only",
            value: "Gate B12",
            onChange: noop,
            readOnly: true,
          }),
        ],
      ),
    );
    // Each clear is drawn and inert.
    expect(react.match(/aria-label="Clear search"/g)).toHaveLength(2);
    expect(vue).toBe(react);
  });

  it("FloatingOverlay: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element(
        "div",
        {
          className:
            "relative w-full min-w-0 md:min-w-[800px] h-[500px] bg-muted rounded-panel overflow-hidden border",
        },
        [
          element(
            "span",
            {
              className:
                "absolute inset-0 flex items-center justify-center text-muted-foreground font-mono",
            },
            ["Map rendering simulation"],
          ),
          {
            react: KozmosReact.MapOverlay,
            vue: KozmosMapOverlay,
            props: { position: "top-center" },
            children: [
              bar({
                variant: "floating",
                value: "",
                onChange: noop,
                placeholder: "Search buildings or places...",
              }),
            ],
          },
        ],
      ),
    );
    expect(react).toContain("Search buildings or places...");
    expect(vue).toBe(react);
  });

  it.each<[string, Record<string, unknown>]>([
    ["nothing given: its own placeholder names it", {}],
    [
      "an app's own attributes and classes, on the input, the bar and no row",
      {
        className: "m-2",
        containerClassName: "w-72",
        rowClassName: "gap-6",
        id: "places",
        name: "query",
        "data-testid": "field",
        autoComplete: "off",
        maxLength: 40,
        "aria-describedby": "hint",
      },
    ],
    [
      "a name over the placeholder's, a type and a clear in its language",
      {
        value: "Müze",
        onChange: noop,
        "aria-label": "Ara",
        placeholder: "Nereye?",
        type: "text",
        clearLabel: "Aramayı temizle",
      },
    ],
    [
      "inline",
      { variant: "inline", value: "Museum", onChange: noop, required: true },
    ],
    ["uncontrolled, no clear drawn", { defaultValue: "Museum" }],
  ])("%s", async (_name, props) => {
    const { autoComplete, maxLength, ...rest } = props;
    const { react, vue } = await both({
      ...bar(rest),
      react: () => e(KozmosReact.SearchBar, props),
      vue: {
        setup: () => () => {
          const { className, value, onChange: _change, ...own } = rest;
          return h(KozmosSearchBar, {
            ...own,
            ...("value" in props ? { modelValue: String(value) } : {}),
            ...(className === undefined ? {} : { class: className }),
            ...(autoComplete === undefined
              ? {}
              : { autocomplete: autoComplete }),
            ...(maxLength === undefined ? {} : { maxlength: maxLength }),
          });
        },
      },
    });
    expect(react).toContain('role="search"');
    expect(vue).toBe(react);
  });

  it("the trailing slot, in the part's own row, with the row's classes", async () => {
    const { react, vue } = await both(
      bar(
        {
          value: "Gate",
          onChange: noop,
          rowClassName: "gap-6",
          containerClassName: "m-1",
        },
        { trailing: [assistant] },
      ),
    );
    expect(react).toContain('aria-label="AI search"');
    expect(react).toContain("gap-6");
    expect(vue).toBe(react);
  });

  it("an empty trailing slot is no row, as React's null", async () => {
    const { react } = await both(bar({ value: "", onChange: noop }));
    const { vue } = await both({
      react: "div",
      vue: {
        setup: () => () =>
          h(
            KozmosSearchBar,
            { modelValue: "" },
            // What a template's v-if leaves.
            { trailing: () => [createCommentVNode("v-if")] },
          ),
      },
    });
    expect(vue).toBe(react);
  });

  it("a model bound to nothing yet is an empty bar, as the bridge drew it", async () => {
    const { react } = await both(bar({ value: "", onChange: noop }));
    for (const modelValue of [undefined, null]) {
      const { vue } = await both({
        react: "div",
        vue: {
          setup: () => () =>
            h(KozmosSearchBar, { modelValue: modelValue as never }),
        },
      });
      expect(vue).toBe(react);
    }
  });
});

const field = () => document.querySelector<HTMLInputElement>("input")!;
const clearIt = () => press(button("Clear search")!);
/** Where the focus is and what the field and the model hold, as heard. */
const seen = () =>
  `${document.activeElement === field() ? "field" : "elsewhere"} ${JSON.stringify(field().value)}`;

/** A bar held by an owner, its row given or not by the owner's button. */
const owner = (
  options: {
    start?: string;
    /** The owner passes nothing back. */
    refuses?: boolean;
    props?: Record<string, unknown>;
    vueProps?: Record<string, unknown>;
    /** What the owner does as it hears the clear. */
    onClear?: () => void;
    keydown?: "prevents" | "listens";
  } = {},
) => ({
  react: (hear: (what: string) => void) => () => {
    const [query, setQuery] = React.useState(options.start ?? "");
    const [row, setRow] = React.useState(false);
    return e(
      "form",
      {
        onSubmit: (event: React.FormEvent) => {
          event.preventDefault();
          hear("submit");
        },
      },
      e(KozmosReact.SearchBar, {
        ...options.props,
        value: query,
        onChange: (next: string) => {
          hear(`change ${JSON.stringify(next)}, ${seen()}`);
          if (!options.refuses) setQuery(next);
        },
        onClear: () => {
          hear(`clear, ${seen()}`);
          options.onClear?.();
        },
        ...(options.keydown
          ? {
              onKeyDown: (event: React.KeyboardEvent) => {
                hear(`keydown ${event.key}`);
                if (options.keydown === "prevents") event.preventDefault();
              },
            }
          : {}),
        trailing: row ? e("span", null, "Filters") : null,
      }),
      e("button", { type: "button", onClick: () => setRow(!row) }, "Row"),
      e("button", { type: "button" }, "Map"),
    );
  },
  vue: (hear: (what: string) => void) => {
    const query = ref(options.start ?? "");
    const row = ref(false);
    return () =>
      h(
        "form",
        {
          onSubmit: (event: Event) => {
            event.preventDefault();
            hear("submit");
          },
        },
        [
          h(
            KozmosSearchBar,
            {
              ...(options.vueProps ?? options.props),
              modelValue: query.value,
              "onUpdate:modelValue": (next: string) => {
                hear(`change ${JSON.stringify(next)}, ${seen()}`);
                if (!options.refuses) query.value = next;
              },
              onClear: () => {
                hear(`clear, ${seen()}`);
                options.onClear?.();
              },
              ...(options.keydown
                ? {
                    onKeydown: (event: KeyboardEvent) => {
                      hear(`keydown ${event.key}`);
                      if (options.keydown === "prevents")
                        event.preventDefault();
                    },
                  }
                : {}),
            },
            row.value ? { trailing: () => h("span", "Filters") } : {},
          ),
          h(
            "button",
            { type: "button", onClick: () => (row.value = !row.value) },
            "Row",
          ),
          h("button", { type: "button" }, "Map"),
        ],
      );
  },
});

describe(
  "KozmosSearchBar's model, clear and search, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    it("typing is heard by v-model as React's onChange, and draws the clear", async () => {
      const { react, vue } = await stepsBoth({
        ...owner(),
        steps: [
          () => field().focus(),
          () => typeInto(field(), "G"),
          () => typeInto(field(), ""),
        ],
      });
      expect(react.heard).toEqual([
        'change "G", field "G"',
        'change "", field ""',
      ]);
      expect(
        react.drawn.map((html) => html.includes('aria-label="Clear search"')),
      ).toEqual([false, false, true, false]);
      expect(vue).toEqual(react);
    });

    it("text the app refuses is taken back", async () => {
      const values: string[] = [];
      const { react, vue } = await stepsBoth({
        ...owner({ start: "Gate", refuses: true }),
        steps: [
          () => typeInto(field(), "Gates"),
          () => void values.push(field().value),
        ],
      });
      expect(react.heard).toEqual(['change "Gates", elsewhere "Gates"']);
      expect(vue).toEqual(react);
      expect(values).toEqual(["Gate", "Gate"]);
    });

    it("a press on the clear puts the focus in the field, empties the model, then says clear; one event, no query in it, no form submitted", async () => {
      const values: string[] = [];
      const { react, vue } = await stepsBoth({
        ...owner({ start: "Museum" }),
        steps: [clearIt, () => void values.push(seen())],
      });
      expect(react.heard).toEqual([
        'change "", field "Museum"',
        'clear, field "Museum"',
      ]);
      expect(vue).toEqual(react);
      expect(values).toEqual(['field ""', 'field ""']);
      expect(react.events.map((event) => event.eventName)).toEqual([
        "search_cleared",
      ]);
      expect(JSON.stringify(vue.events)).not.toContain("Museum");
    });

    it("the host may move the focus on as it hears the clear", async () => {
      const focused: (string | undefined)[] = [];
      const { react, vue } = await stepsBoth({
        ...owner({ start: "Museum", onClear: () => button("Map")!.focus() }),
        steps: [
          clearIt,
          () =>
            void focused.push(document.activeElement?.textContent ?? undefined),
        ],
      });
      expect(vue).toEqual(react);
      expect(focused).toEqual(["Map", "Map"]);
    });

    it("Enter reports the search with its query, after the app's keydown; other keys none", async () => {
      const { react, vue } = await stepsBoth({
        ...owner({ start: "Museum", keydown: "listens" }),
        steps: [() => keyOn(field(), "a"), () => keyOn(field(), "Enter")],
      });
      expect(react.heard).toEqual(["keydown a", "keydown Enter"]);
      expect(
        react.events.map(({ component, eventName, properties }) => ({
          component,
          eventName,
          properties,
        })),
      ).toEqual([
        {
          component: "SearchBar",
          eventName: "search_initiated",
          properties: { query: "Museum" },
        },
      ]);
      expect(vue).toEqual(react);
    });

    it("no search is reported for an Enter the app prevented, or one an input method is composing", async () => {
      const prevented = await stepsBoth({
        ...owner({ start: "Museum", keydown: "prevents" }),
        steps: [() => keyOn(field(), "Enter")],
      });
      expect(prevented.react.events).toEqual([]);
      expect(prevented.vue).toEqual(prevented.react);
      const composing = await stepsBoth({
        ...owner({ start: "Museum" }),
        steps: [() => keyOn(field(), "Enter", { isComposing: true })],
      });
      expect(composing.react.events).toEqual([]);
      expect(composing.vue).toEqual(composing.react);
    });

    it("a disabled or read-only bar's clear takes no press", async () => {
      for (const [props, vueProps] of [
        [{ disabled: true }, { disabled: true }],
        [{ disabled: true }, { disabled: "" }],
        [{ readOnly: true }, { readonly: true }],
        [{ readOnly: true }, { "read-only": true }],
      ]) {
        const { react, vue } = await stepsBoth({
          ...owner({ start: "Museum", props, vueProps }),
          // The browser's own click, which a disabled button is never sent.
          steps: [() => button("Clear search")!.click()],
        });
        expect(react.drawn[0]).toContain('aria-label="Clear search"');
        expect(react.heard).toEqual([]);
        expect(vue).toEqual(react);
      }
    });

    it("its row comes and goes: the field is live in each, and the clear finds it", async () => {
      const live: string[] = [];
      const { react, vue } = await stepsBoth({
        ...owner({ start: "Museum" }),
        steps: [
          () => press(button("Row")!),
          clearIt,
          () => void live.push(seen()),
          () => typeInto(field(), "Gallery"),
          () => press(button("Row")!),
          clearIt,
          () => void live.push(seen()),
        ],
      });
      expect(react.drawn[1]).toContain("Filters");
      expect(react.drawn[5]).not.toContain("Filters");
      expect(react.heard.filter((what) => what.startsWith("clear"))).toEqual([
        'clear, field "Museum"',
        'clear, field "Gallery"',
      ]);
      expect(vue).toEqual(react);
      expect(live).toEqual(Array(4).fill('field ""'));
    });

    it("an uncontrolled bar keeps what is typed, says each change, and draws no clear", async () => {
      const values: string[] = [];
      const { react, vue } = await stepsBoth({
        react: (hear) => () =>
          e(KozmosReact.SearchBar, {
            defaultValue: "Mus",
            onChange: (next: string) => hear(next),
          }),
        vue: (hear) => () =>
          h(KozmosSearchBar, {
            defaultValue: "Mus",
            "onUpdate:modelValue": (next: string) => hear(next),
          }),
        steps: [
          () => typeInto(field(), "Museum"),
          () => keyOn(field(), "Enter"),
          () => void values.push(field().value),
        ],
      });
      expect(react.heard).toEqual(["Museum"]);
      expect(react.drawn.at(-1)).not.toContain("Clear search");
      expect(vue).toEqual(react);
      expect(values).toEqual(["Museum", "Museum"]);
    });
  },
);
