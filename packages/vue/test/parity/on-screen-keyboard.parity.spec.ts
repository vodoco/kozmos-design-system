// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref, type ComponentPublicInstance } from "vue";
import {
  KozmosInput,
  KozmosOnScreenKeyboard,
  KozmosSearchBar,
  KozmosThemeProvider,
  ON_SCREEN_KEYBOARD_ARABIC,
  ON_SCREEN_KEYBOARD_ENGLISH,
  ON_SCREEN_KEYBOARD_GERMAN,
  ON_SCREEN_KEYBOARD_TURKISH,
} from "../../src/index";
import {
  e,
  key,
  mountVue,
  press,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { stepsBoth } from "./steps-both";

/**
 * OnScreenKeyboard's stories in both (decision 354), mounted, as it types in
 * a field beside it: a template ref on KozmosSearchBar or KozmosInput, or a
 * plain element, where React's is a ref to the input. Then the same keys
 * pressed in each: what the field holds, what the app hears, the alphabets,
 * the arrows, and Enter.
 */
useOverlayPage();

type Instance = ComponentPublicInstance | null;
type Props = Record<string, unknown>;

const TURKISH = {
  keyboard: "Klavye",
  delete: "Sil",
  space: "Boşluk",
  numbersName: "Sayılar ve işaretler",
  lettersName: "Harfler",
};

/** A search bar and its keyboard, as the stories have them. */
const search = ({
  value = "",
  dir,
  bar = {},
  keyboard = {},
}: {
  value?: string;
  dir?: "rtl";
  bar?: Props;
  keyboard?: Props;
}) => ({
  react: (hear: (what: string) => void) =>
    function Tree() {
      const field = React.useRef<HTMLInputElement>(null);
      const [query, setQuery] = React.useState(value);
      return e(
        KozmosReact.ThemeProvider,
        { dir },
        e(KozmosReact.SearchBar, {
          ref: field,
          inputMode: "none",
          value: query,
          onChange: (next: string) => {
            hear(`"${next}"`);
            setQuery(next);
          },
          onKeyDown: (event: React.KeyboardEvent) => hear(event.key),
          ...bar,
        }),
        e(KozmosReact.OnScreenKeyboard, {
          target: field,
          onLayoutChange: (id: string) => hear(`layout ${id}`),
          ...keyboard,
        }),
      );
    },
  vue: (hear: (what: string) => void) => {
    const field = ref<Instance>(null);
    const query = ref(value);
    return () =>
      h(KozmosThemeProvider, { dir }, () => [
        h(KozmosSearchBar, {
          ref: field,
          inputmode: "none",
          modelValue: query.value,
          "onUpdate:modelValue": (next: string) => {
            hear(`"${next}"`);
            query.value = next;
          },
          onKeydown: (event: KeyboardEvent) => hear(event.key),
          ...bar,
        } as never),
        h(KozmosOnScreenKeyboard, {
          target: field.value,
          "onUpdate:layout": (id: string) => hear(`layout ${id}`),
          ...keyboard,
        }),
      ]);
  },
});

const on = (name: string) =>
  [...document.querySelectorAll<HTMLElement>(".kozmos-keyboard-key")].find(
    (k) => (k.getAttribute("aria-label") ?? k.textContent) === name,
  )!;
const tap = (name: string) => () => press(on(name));
const held = () => document.querySelector("input")!;

describe("KozmosOnScreenKeyboard is React's OnScreenKeyboard", () => {
  it(
    "Default: draws the story, types, and goes through its alphabets",
    async () => {
      const values: string[] = [];
      const look = () => void values.push(held().value);
      const { react, vue } = await stepsBoth({
        ...search({
          value: "gate",
          bar: { variant: "inline", placeholder: "Search for a place" },
          keyboard: {
            layouts: [
              ON_SCREEN_KEYBOARD_ENGLISH,
              ON_SCREEN_KEYBOARD_GERMAN,
              ON_SCREEN_KEYBOARD_ARABIC,
            ],
          },
        }),
        steps: [
          () => held().setSelectionRange(1, 1),
          tap("l"),
          tap("Space"),
          look,
          tap("Delete"),
          tap("Keyboard language, next: Deutsch"),
          tap("ß"),
          tap("Numbers and signs"),
          tap("7"),
          tap("Keyboard language, next: العربية"),
          tap("ش"),
          tap("Keyboard language, next: English"),
          look,
          tap("Search"),
        ],
      });
      expect(vue).toEqual(react);
      expect(values).toEqual(["gl ate", "glß7شate", "gl ate", "glß7شate"]);
      expect(vue.heard).toEqual([
        '"glate"',
        '"gl ate"',
        '"glate"',
        "layout de",
        '"glßate"',
        '"glß7ate"',
        "layout ar",
        '"glß7شate"',
        "layout en",
        "Enter",
      ]);
      expect(vue.events.map(({ eventName }) => eventName)).toEqual([
        "search_initiated",
      ]);
      expect(vue.drawn[0]).toContain('lang="en"');
    },
    STEPS_TIMEOUT,
  );

  it(
    "OneAlphabet: draws the story, with the page's words, and sends its form",
    async () => {
      const keyboard = {
        lang: "tr",
        layouts: [ON_SCREEN_KEYBOARD_TURKISH],
        enterLabel: "Git",
        labels: TURKISH,
      };
      const { react, vue } = await stepsBoth({
        react: (hear) =>
          function Tree() {
            const field = React.useRef<HTMLInputElement>(null);
            return e(
              "form",
              {
                onSubmit: (event: React.FormEvent) => {
                  event.preventDefault();
                  hear(`sent ${field.current!.value}`);
                },
              },
              e(KozmosReact.Input, {
                ref: field,
                label: "Kapı",
                inputMode: "none",
                defaultValue: "B",
              }),
              e(KozmosReact.OnScreenKeyboard, { target: field, ...keyboard }),
            );
          },
        vue: (hear) => {
          const field = ref<Instance>(null);
          return () =>
            h(
              "form",
              {
                onSubmit: (event: Event) => {
                  event.preventDefault();
                  hear(`sent ${held().value}`);
                },
              },
              [
                h(KozmosInput, {
                  ref: field,
                  label: "Kapı",
                  inputmode: "none",
                  defaultValue: "B",
                }),
                h(KozmosOnScreenKeyboard, { target: field.value, ...keyboard }),
              ],
            );
        },
        steps: [tap("Sayılar ve işaretler"), tap("2"), tap("Git")],
      });
      expect(vue).toEqual(react);
      expect(vue.heard).toEqual(["sent B2"]);
      expect(vue.drawn[0]).not.toContain("Keyboard language");
    },
    STEPS_TIMEOUT,
  );

  it(
    "RightToLeft: draws the story, its keys left to right",
    async () => {
      const { react, vue } = await stepsBoth({
        ...search({
          value: "بوابة",
          dir: "rtl",
          keyboard: {
            layouts: [ON_SCREEN_KEYBOARD_ARABIC, ON_SCREEN_KEYBOARD_ENGLISH],
            enterLabel: "بحث",
          },
        }),
        steps: [tap("ش")],
      });
      expect(vue).toEqual(react);
      expect(vue.drawn[0]).toMatch(
        /<div[^>]*class="kozmos-keyboard"[^>]*dir="ltr"/,
      );
    },
    STEPS_TIMEOUT,
  );

  it(
    "is English, with no language key, when it is given no alphabet",
    async () => {
      const { react, vue } = await stepsBoth({
        ...search({}),
        steps: [tap("q"), tap("Numbers and signs")],
      });
      expect(vue).toEqual(react);
      expect(vue.heard).toEqual(['"q"']);
      expect(vue.drawn[0]).not.toContain("Keyboard language");
    },
    STEPS_TIMEOUT,
  );

  it(
    "takes its own attributes, shows the alphabet kept, and hears arrows first",
    async () => {
      const { react, vue } = await stepsBoth({
        ...search({
          keyboard: {
            id: "keys",
            class: "mine",
            className: "mine",
            "aria-label": "Keys",
            style: { width: "300px" },
            layouts: [ON_SCREEN_KEYBOARD_ENGLISH, ON_SCREEN_KEYBOARD_GERMAN],
            layout: "de",
            defaultLayout: "en",
          },
        }),
        steps: [
          tap("Keyboard language, next: English"),
          () => on("q").focus(),
          () => key(on("q"), "ArrowRight"),
          () => key(document.activeElement!, "End"),
          () => (document.activeElement as HTMLElement).click(),
        ],
      });
      // React hands `class` to the element too, as it does any attribute.
      expect(vue.drawn).toEqual(react.drawn);
      expect(vue.heard).toEqual(react.heard);
      expect(vue.heard).toEqual(["layout en", '"ü"']);
    },
    STEPS_TIMEOUT,
  );

  it("types through a ref on a plain field, an element and React's ref", async () => {
    const plain = ref<HTMLInputElement | null>(null);
    const keyboard = (by: string, target: unknown) =>
      h(KozmosOnScreenKeyboard, { target, class: `by-${by}` } as never);
    await mountVue(
      () => [
        h("input", { ref: plain }),
        keyboard("ref", plain),
        keyboard("element", plain.value),
        keyboard("current", {
          get current() {
            return plain.value;
          },
        }),
        keyboard("nothing", null),
      ],
      [],
    );
    for (const by of ["ref", "element", "current", "nothing"])
      await press(document.querySelector(`.by-${by} .kozmos-keyboard-key`)!);
    expect(held().value).toBe("qqq");
  });
});
