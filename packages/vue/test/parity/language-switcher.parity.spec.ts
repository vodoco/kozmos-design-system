// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
// The shell's popup region is React's own context, not exported: React's
// part is drawn from its source here, beside the context it reads.
import { LanguageSwitcher as ReactLanguageSwitcher } from "../../../react/src/components/LanguageSwitcher/LanguageSwitcher";
import { MapPopupRegionContext } from "../../../react/src/components/AdaptiveMapShell/map-popup-region";
import { ThemeProvider as ReactThemeProvider } from "../../../react/src/components/ThemeProvider/ThemeProvider";
import { defineComponent, h, ref } from "vue";
import { KozmosLanguageSwitcher, KozmosThemeProvider } from "../../src/index";
import {
  provideMapPopupRegion,
  type MapPopupRegion,
} from "../../src/components/shared/mapShell";
import {
  body,
  button,
  e,
  focused,
  key,
  mountReact,
  mountVue,
  press,
  serverBoth,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";

/**
 * LanguageSwitcher in both, beyond what its stories draw (the stories
 * parity checks draw those): its states on a server; then, mounted, what
 * React's tests cover (LanguageSwitcher.test.tsx): a choice asked of the
 * host with `locale-request`, as React's onLocaleRequest, never the
 * committed language nor a closed one; focus kept on the trigger while
 * the host applies it (pending), which refuses further changes; one status
 * region, mounted throughout; Retry, heard as React's onRetry, held back
 * while pending; and the map's popup region (the shell's key, given as
 * React's context is, with no shell yet: S9) that leaves nowhere to show
 * the list. React's EmbeddedMap story draws the shell, which Vue draws
 * from SDK S9: story-renders.parity.spec.ts's NOT_DRAWN names it.
 */
type Props = Record<string, unknown>;

const languages = [
  { id: "en", label: "English" },
  { id: "de", label: "Deutsch" },
  { id: "fr", label: "Français", disabled: true },
  { id: "ar", label: "العربية", direction: "rtl" as const },
];

const asVue = ({ className, ...rest }: Props) => ({
  ...rest,
  ...(className === undefined ? {} : { class: className }),
});

useOverlayPage();

describe("KozmosLanguageSwitcher draws what React's LanguageSwitcher draws", () => {
  it.each<[string, Props]>([
    ["the committed language", { languages, selectedLocale: "en" }],
    ["a language read right to left", { languages, selectedLocale: "ar" }],
    [
      "an unknown locale, as its id, never an invented choice",
      { languages, selectedLocale: "pt" },
    ],
    [
      "no languages: the placeholder, unavailable",
      { languages: [], selectedLocale: "", placeholder: "Choose a language" },
    ],
    [
      "one language, already chosen: unavailable",
      { languages: [languages[0]], selectedLocale: "en" },
    ],
    [
      "one language, not the committed one: available",
      { languages: [languages[0]], selectedLocale: "missing" },
    ],
    [
      "pending, in the product's words",
      {
        languages,
        selectedLocale: "en",
        pending: true,
        pendingLabel: "Applying…",
      },
    ],
    ["disabled", { languages, selectedLocale: "en", disabled: true }],
    [
      "a failure, with no Retry while none is listened for",
      { languages, selectedLocale: "en", error: "Could not change language" },
    ],
    [
      "a failure with its Retry, held back while pending",
      {
        languages,
        selectedLocale: "en",
        error: "Could not change language",
        pending: true,
        onRetry: () => {},
        retryLabel: "Erneut",
      },
    ],
    [
      "right to left, its own name and class",
      {
        languages,
        selectedLocale: "ar",
        dir: "rtl",
        label: "اللغة",
        className: "m-2",
      },
    ],
  ])("%s, on a server", async (_name, props) => {
    const { react, vue } = await serverBoth(
      e(KozmosReact.LanguageSwitcher, {
        onLocaleRequest: () => {},
        ...(props as never),
      }),
      () => h(KozmosLanguageSwitcher, asVue(props) as never),
    );
    expect(vue).toBe(react);
  });
});

/** Both parts, each with what it asked of its host and its host's state. */
function harness(props: Props, host: "commits" | "pends" = "commits") {
  const heard = { react: [] as unknown[], vue: [] as unknown[] };
  let commit = { react: () => {}, vue: () => {} };
  const React_ = () => {
    const [locale, setLocale] = React.useState(props.selectedLocale as string);
    const [pending, setPending] = React.useState(false);
    return e(KozmosReact.LanguageSwitcher, {
      ...(props as never),
      selectedLocale: locale,
      pending,
      onLocaleRequest: (next: string) => {
        heard.react.push(["localeRequest", next]);
        if (host === "commits") return setLocale(next);
        setPending(true);
        commit.react = () => {
          setLocale(next);
          setPending(false);
        };
      },
      onRetry: () => heard.react.push(["retry"]),
    });
  };
  const Vue_ = defineComponent({
    setup() {
      const locale = ref(props.selectedLocale as string);
      const pending = ref(false);
      return () =>
        h(KozmosLanguageSwitcher, {
          ...(asVue(props) as never),
          selectedLocale: locale.value,
          pending: pending.value,
          onLocaleRequest: (next: string) => {
            heard.vue.push(["localeRequest", next]);
            if (host === "commits") return void (locale.value = next);
            pending.value = true;
            commit.vue = () => {
              locale.value = next;
              pending.value = false;
            };
          },
          onRetry: () => heard.vue.push(["retry"]),
        });
    },
  });
  return {
    heard,
    commit: (side: "react" | "vue") => commit[side](),
    reset: () => (commit = { react: () => {}, vue: () => {} }),
    react: () => mountReact(() => e(React_)),
    vue: () => mountVue(() => h(Vue_)),
  };
}

const trigger = () =>
  document.querySelector<HTMLButtonElement>('[role="combobox"]')!;
const option = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(
    (row) => row.textContent === name,
  )!;

/** Opens the list from the keyboard, as React's tests do. */
async function openList() {
  trigger().focus();
  key(trigger(), "Enter");
  await settle();
}

describe("KozmosLanguageSwitcher asks its host as React's does", () => {
  it(
    "a choice is asked, the list closes and focus stays on the trigger, which names the committed language",
    async () => {
      const both = harness({ languages, selectedLocale: "en" });
      const drawn: { open: string; after: string; focus: string }[] = [];
      for (const side of ["react", "vue"] as const) {
        await both[side]();
        await openList();
        const open = body();
        await act(async () => {
          key(option("العربية"), "Enter");
        });
        await settle();
        drawn.push({ open, after: body(), focus: focused() });
      }
      expect(drawn[0].open).toContain('role="listbox"');
      expect(drawn[0].after).toContain('aria-label="Language, العربية"');
      expect(drawn[0].focus).toBe("Language, العربية");
      expect(drawn[1]).toEqual(drawn[0]);
      expect(both.heard.vue).toEqual(both.heard.react);
      expect(both.heard.react).toEqual([["localeRequest", "ar"]]);
    },
    STEPS_TIMEOUT,
  );

  it.each<[string, string]>([
    ["the committed language", "English"],
    ["a closed language", "Français"],
  ])(
    "%s is never asked for",
    async (_name, name) => {
      const both = harness({ languages, selectedLocale: "en" });
      const drawn: string[] = [];
      for (const side of ["react", "vue"] as const) {
        await both[side]();
        await openList();
        await act(async () => {
          key(option(name), "Enter");
        });
        await settle();
        drawn.push(body());
      }
      expect(drawn[1]).toBe(drawn[0]);
      expect(both.heard.react).toEqual([]);
      expect(both.heard.vue).toEqual([]);
    },
    STEPS_TIMEOUT,
  );

  it(
    "pending keeps focus on the trigger, busy and aria-disabled, refuses another change, and the commit names the new language",
    async () => {
      const both = harness({ languages, selectedLocale: "en" }, "pends");
      const drawn: {
        pending: string;
        refused: string;
        after: string;
        focus: string;
      }[] = [];
      for (const side of ["react", "vue"] as const) {
        both.reset();
        await both[side]();
        await openList();
        await act(async () => {
          key(option("Deutsch"), "Enter");
        });
        await settle();
        const pending = body();
        // Another change, refused while the host applies the first.
        key(trigger(), "Enter");
        key(trigger(), "a");
        await settle();
        const refused = body();
        await act(async () => both.commit(side));
        await settle();
        drawn.push({ pending, refused, after: body(), focus: focused() });
      }
      expect(drawn[0].pending).toContain('aria-busy="true"');
      expect(drawn[0].pending).toContain('aria-disabled="true"');
      expect(drawn[0].pending).toContain("Changing language…");
      expect(drawn[0].refused).not.toContain('role="listbox"');
      expect(drawn[0].focus).toBe("Language, Deutsch");
      expect(drawn[1]).toEqual(drawn[0]);
      expect(both.heard.vue).toEqual(both.heard.react);
      expect(both.heard.react).toEqual([["localeRequest", "de"]]);
    },
    STEPS_TIMEOUT,
  );

  it(
    "keeps one status region mounted, empty until pending",
    async () => {
      const pending = ref(false);
      const reactPending: { set: (next: boolean) => void } = { set: () => {} };
      const drawn: { before: string; same: boolean; after: string }[] = [];
      const React_ = () => {
        const [on, setOn] = React.useState(false);
        reactPending.set = setOn;
        return e(KozmosReact.LanguageSwitcher, {
          languages,
          selectedLocale: "en",
          pending: on,
          onLocaleRequest: () => {},
        });
      };
      for (const side of ["react", "vue"] as const) {
        if (side === "react") await mountReact(() => e(React_));
        else
          await mountVue(() =>
            h(KozmosLanguageSwitcher, {
              languages,
              selectedLocale: "en",
              pending: pending.value,
            }),
          );
        const status = document.querySelector('[role="status"]');
        const before = body();
        if (side === "react") await act(async () => reactPending.set(true));
        else pending.value = true;
        await settle();
        drawn.push({
          before,
          same: document.querySelector('[role="status"]') === status,
          after: body(),
        });
      }
      expect(drawn[0].same).toBe(true);
      // Empty: no text on the line after it.
      expect(drawn[0].before).toMatch(
        /<p aria-live="polite" class="sr-only" id="id-\d+" role="status">\n(?!\s*")/,
      );
      expect(drawn[0].after).toContain('"Changing language…"');
      expect(drawn[1]).toEqual(drawn[0]);
    },
    STEPS_TIMEOUT,
  );

  it(
    "Retry is heard as React's onRetry, without asking for a language",
    async () => {
      const both = harness({
        languages,
        selectedLocale: "en",
        error: "Could not change language",
      });
      const drawn: string[] = [];
      for (const side of ["react", "vue"] as const) {
        await both[side]();
        await act(async () => {
          await press(button("Retry")!);
        });
        await settle();
        drawn.push(body());
      }
      // The trigger is described by the failure.
      expect(drawn[0]).toMatch(
        /aria-describedby="(id-\d+)"[\s\S]*role="alert"/,
      );
      const [, described] = drawn[0].match(/aria-describedby="(id-\d+)"/)!;
      expect(drawn[0]).toContain(`id="${described}" role="alert"`);
      expect(drawn[1]).toBe(drawn[0]);
      expect(both.heard.react).toEqual([["retry"]]);
      expect(both.heard.vue).toEqual(both.heard.react);
    },
    STEPS_TIMEOUT,
  );
});

describe("KozmosLanguageSwitcher in the map's popup region behaves as React's", () => {
  /** Each part in a region the test gives, as the shell gives its own. */
  function inRegion(region: MapPopupRegion) {
    const reactTree = () =>
      e(
        ReactThemeProvider,
        null,
        e(
          MapPopupRegionContext.Provider,
          { value: region as never },
          e(ReactLanguageSwitcher, {
            languages,
            selectedLocale: "en",
            onLocaleRequest: () => {},
          }),
        ),
      );
    const Region = defineComponent({
      setup(_, { slots }) {
        provideMapPopupRegion(() => region);
        return () => slots.default?.();
      },
    });
    const vueTree = () =>
      h(KozmosThemeProvider, null, () =>
        h(Region, null, () =>
          h(KozmosLanguageSwitcher, { languages, selectedLocale: "en" }),
        ),
      );
    return { reactTree, vueTree };
  }

  it(
    "with no room, the trigger is unavailable and the list stays shut",
    async () => {
      const both = inRegion({
        boundary: null,
        available: false,
        focusFallback: () => {},
      });
      const drawn: string[] = [];
      await mountReact(both.reactTree);
      await openList();
      drawn.push(body());
      await mountVue(both.vueTree);
      await openList();
      drawn.push(body());
      expect(drawn[0]).not.toContain('role="listbox"');
      expect(drawn[0]).toContain("disabled");
      expect(drawn[1]).toBe(drawn[0]);
    },
    STEPS_TIMEOUT,
  );

  it(
    "with room, the list opens",
    async () => {
      const both = inRegion({
        boundary: null,
        available: true,
        focusFallback: () => {},
      });
      const drawn: string[] = [];
      await mountReact(both.reactTree);
      await openList();
      drawn.push(body());
      await mountVue(both.vueTree);
      await openList();
      drawn.push(body());
      expect(drawn[0]).toContain('role="listbox"');
      expect(drawn[1]).toBe(drawn[0]);
    },
    STEPS_TIMEOUT,
  );
});
