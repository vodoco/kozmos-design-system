// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
// The shell's attribution context is React's own, not exported: React's part
// is drawn from its source here, beside the context it reads.
import { MapAttribution as ReactMapAttribution } from "../../../react/src/components/MapAttribution/MapAttribution";
import { MapShellAttributionCompactContext } from "../../../react/src/components/AdaptiveMapShell/map-shell-attribution";
import {
  MapShellPresentationContext,
  MapShellScreenContext,
} from "../../../react/src/components/AdaptiveMapShell/map-shell-presentation";
import { defineComponent, h, ref, type PropType, type VNode } from "vue";
import { KozmosMapAttribution, KozmosThemeProvider } from "../../src/index";
import {
  provideMapShellAttributionCompact,
  provideMapShellPresentation,
  provideMapShellScreen,
  type MapShellPresentation,
  type MapShellScreen,
} from "../../src/components/shared/mapShell";
import {
  body,
  e,
  mountReact,
  mountVue,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";

/**
 * What the stories parity check cannot draw from its args, drawn in both:
 * React's OverMap, Narrow, LongCredit and RightToLeft draw the part by hand,
 * and its Branded and WhiteLabel give a JSX brand (Vue's `brand` slot). Then
 * the edges React's tests cover (MapAttribution.test.tsx): the bundled
 * Pointr logo and its replacement, credits kept when branding is hidden,
 * unsafe or credentialed links drawn as text, nothing for an empty input;
 * and, mounted, the shell's compact rule without the shell (the real one
 * gives it in adaptive-map-shell-keys.parity.spec.ts), given by the
 * attribution-compact key directly as React's context is: the brand
 * gives way, unseen and out of reach, the whole region with no credits, and
 * back in flow once it fits; and the credit line a named tab stop only
 * while it overflows. Then, given the presentation key as React's context
 * is, a phone's (decision 246): the logo alone unless `showCredits` is on,
 * and the logo with the credits under it giving way whole; with the brand
 * hidden, the credits unless `showCredits` is off. Beside a panel and apart
 * from the map (`side`, `separated`), the credits unless it is off.
 */
const credits = [
  { id: "indoor", label: "© Example indoor data" },
  {
    id: "outdoor",
    label: "Outdoor contributors",
    href: "https://example.com/credits",
  },
];
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const attribution = (
  props: Record<string, unknown>,
  brand?: (Drawn | string)[],
) => {
  const { className, ...rest } = props;
  return slotted(
    KozmosReact.MapAttribution,
    KozmosMapAttribution,
    props,
    brand ? { brand } : {},
    className === undefined ? rest : { ...rest, class: className },
  );
};
const both = (...children: Drawn[]) => renderBoth(inTheme(...children));
const venue = () => [element("span", {}, ["Example venue"])];

describe("KozmosMapAttribution draws what React's MapAttribution draws", () => {
  it("OverMap: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element(
        "div",
        {
          style: {
            padding: "24px",
            backgroundImage:
              "repeating-linear-gradient(35deg, var(--primitives-colors-background-300) 0 30px, var(--primitives-colors-background-700) 30px 36px, var(--primitives-colors-background-100) 36px 70px)",
          },
        },
        [attribution({ credits })],
      ),
    );
    expect(react).toContain('alt="Pointr"');
    expect(vue).toBe(react);
  });

  it("Narrow: draws what React's story draws", async () => {
    const { react, vue } = await both(
      attribution({ credits, style: { width: "240px" } }),
    );
    expect(react).toContain("width:240px");
    expect(vue).toBe(react);
  });

  it("LongCredit: draws what React's story draws", async () => {
    const { react, vue } = await both(
      attribution({
        credits: [
          {
            id: "long",
            label:
              "Indoor and outdoor map data supplied by the venue and its contributing mapping partners",
            href: "https://example.com",
          },
        ],
        style: { width: "240px" },
      }),
    );
    expect(react).toContain('href="https://example.com"');
    expect(vue).toBe(react);
  });

  it("RightToLeft: draws what React's story draws", async () => {
    const { react, vue } = await both(
      attribution({
        label: "إسناد الخريطة",
        credits: [
          { id: "indoor", label: "بيانات الخرائط الداخلية" },
          {
            id: "outdoor",
            label: "مساهمو الخرائط",
            href: "https://example.com",
          },
        ],
        dir: "rtl",
        style: { width: "240px" },
      }),
    );
    expect(react).toContain('dir="rtl"');
    expect(react).toContain("<bdi>");
    expect(vue).toBe(react);
  });

  it("Branded: draws what React's story draws", async () => {
    const { react, vue } = await both(attribution({ credits }, venue()));
    expect(react).toContain("Example venue");
    expect(react).not.toContain('alt="Pointr"');
    expect(vue).toBe(react);
  });

  it("WhiteLabel: draws what React's story draws", async () => {
    const { react, vue } = await both(
      attribution({ credits, showBrand: false }, venue()),
    );
    expect(react).not.toContain("Example venue");
    expect(react).toContain("Outdoor contributors");
    expect(vue).toBe(react);
  });

  it.each([
    ["on a surface", { credits, appearance: "surface" }],
    ["named", { credits, label: "Kartenquellen" }],
    ["the brand alone", { credits: [] }],
    ["the credits alone", { credits, showBrand: false }],
    [
      "unsafe and HTML-like credits as text",
      {
        credits: [
          { id: "script", label: "<b>Bold</b>", href: "javascript:alert(1)" },
          { id: "relative", label: "Relative", href: "/credits" },
          { id: "mail", label: "Mail", href: "mailto:maps@example.com" },
        ],
      },
    ],
    [
      "no link behind credentials or whitespace",
      {
        credits: [
          {
            id: "credentials",
            label: "Credentials",
            href: "https://maps.example@evil.example",
          },
          { id: "space", label: "Space", href: "https://example.com/a b" },
          { id: "tab", label: "Tab", href: "https://exa\tmple.com" },
          { id: "fine", label: "Fine", href: "http://example.com" },
        ],
      },
    ],
    [
      "an app's attributes, class and style on the region",
      {
        credits,
        id: "kozmos-parity",
        className: "kozmos-parity",
        "data-parity": "",
        style: { marginTop: "1px" },
      },
    ],
  ])("%s", async (_name, props) => {
    const { react, vue } = await both(attribution(props));
    expect(react).toContain("kozmos-map-attribution");
    expect(vue).toBe(react);
  });

  it("draws nothing for an empty input", async () => {
    const { react, vue } = await both(
      attribution({ credits: [], showBrand: false }),
    );
    expect(react).not.toContain("<section");
    expect(vue).toBe(react);
  });
});

// --------------------------------------------------------------------------
// Mounted: the shell's compact rule, and the credit line's tab stop.
// --------------------------------------------------------------------------

/**
 * React's part in React's attribution context, and Vue's under the
 * attribution-compact key (shared/mapShell.ts), each set to `compact`.
 */
const ReactCompact = (props: {
  compact: boolean;
  part: Record<string, unknown>;
}) =>
  e(
    MapShellAttributionCompactContext.Provider,
    { value: props.compact },
    e(ReactMapAttribution, props.part as never),
  );
const VueCompact = defineComponent({
  props: {
    compact: { type: Boolean, required: true },
    part: { type: Object, required: true },
  },
  setup(props) {
    provideMapShellAttributionCompact(() => props.compact);
    return (): VNode =>
      h(KozmosMapAttribution, props.part as { credits: typeof credits });
  },
});

describe("KozmosMapAttribution's brand gives way in a shell, as React's does (GAP-135)", () => {
  useOverlayPage();

  it(
    "keeps the brand measurable but unseen, out of flow and out of reach, and draws it again once it fits",
    { timeout: STEPS_TIMEOUT },
    async () => {
      for (const part of [
        { credits },
        { credits: [] },
        { credits, showBrand: false },
        { credits: [], showBrand: false },
      ]) {
        const reactPages: string[] = [];
        let setReact: (compact: boolean) => void = () => {};
        function Host() {
          const [compact, setCompact] = React.useState(true);
          setReact = setCompact;
          return e(ReactCompact, { compact, part });
        }
        reactPages.push(await mountReact(() => e(Host)));
        await act(async () => setReact(false));
        await settle();
        reactPages.push(body());
        await act(async () => setReact(true));
        await settle();
        reactPages.push(body());

        const compact = ref(true);
        const vuePages = [
          await mountVue(() => h(VueCompact, { compact: compact.value, part })),
        ];
        compact.value = false;
        await settle();
        vuePages.push(body());
        compact.value = true;
        await settle();
        vuePages.push(body());

        if (part.credits.length && part.showBrand !== false) {
          expect(reactPages[0]).toMatch(
            /<div aria-hidden="true"[^>]*data-kozmos-attribution-brand inert style="[^"]*visibility:hidden/,
          );
          expect(reactPages[1]).not.toContain("inert");
        }
        if (!part.credits.length && part.showBrand !== false)
          expect(reactPages[0]).toMatch(
            /<section aria-hidden="true"[^>]*data-kozmos-attribution-brand[^>]*inert style="[^"]*visibility:hidden/,
          );
        expect(vuePages).toEqual(reactPages);
      }
    },
  );
});

/**
 * React's part in React's presentation, screen and attribution contexts, and
 * Vue's under the same three keys, as a shell's.
 */
const ReactInShell = (props: {
  presentation: MapShellPresentation;
  screen: MapShellScreen;
  compact: boolean;
  part: Record<string, unknown>;
}) =>
  e(
    MapShellPresentationContext.Provider,
    { value: props.presentation },
    e(
      MapShellScreenContext.Provider,
      { value: props.screen },
      e(ReactCompact, { compact: props.compact, part: props.part }),
    ),
  );
const VueInShell = defineComponent({
  props: {
    presentation: {
      type: String as PropType<MapShellPresentation>,
      required: true,
    },
    screen: { type: String as PropType<MapShellScreen>, required: true },
    compact: { type: Boolean, required: true },
    part: { type: Object, required: true },
  },
  setup(props) {
    provideMapShellPresentation(() => props.presentation);
    provideMapShellScreen(() => props.screen);
    return (): VNode =>
      h(VueCompact, { compact: props.compact, part: props.part });
  },
});

describe("KozmosMapAttribution on a phone draws what React's draws (decision 246)", () => {
  useOverlayPage();

  it(
    "draws the logo alone unless the credits are turned on, and never gives the logo way to them",
    { timeout: STEPS_TIMEOUT },
    async () => {
      // A phone upright and on its side, a tablet upright with a sheet, and
      // the panel beside or apart from a wide map.
      for (const [presentation, screen] of [
        ["bottom", "phone"],
        ["side", "phone"],
        ["bottom", "tablet"],
        ["side", "tablet"],
        ["separated", "desktop"],
      ] as const)
        for (const part of [
          { credits },
          { credits, showCredits: true },
          { credits, showCredits: false },
          { credits, showBrand: false },
          { credits, showBrand: false, showCredits: true },
          { credits, showBrand: false, showCredits: false },
        ]) {
          const reactPages: string[] = [];
          let setReact: (compact: boolean) => void = () => {};
          function Host() {
            const [compact, setCompact] = React.useState(false);
            setReact = setCompact;
            return e(ReactInShell, { presentation, screen, compact, part });
          }
          reactPages.push(await mountReact(() => e(Host)));
          await act(async () => setReact(true));
          await settle();
          reactPages.push(body());
          await act(async () => setReact(false));
          await settle();
          reactPages.push(body());

          const compact = ref(false);
          const vuePages = [
            await mountVue(() =>
              h(VueInShell, {
                presentation,
                screen,
                compact: compact.value,
                part,
              }),
            ),
          ];
          compact.value = true;
          await settle();
          vuePages.push(body());
          compact.value = false;
          await settle();
          vuePages.push(body());

          // With no brand drawn (white label) an unset showCredits draws the credits on a phone
          // too.
          const phone = presentation === "bottom" || screen === "phone";
          const shown =
            (part.showCredits ?? (part.showBrand === false || !phone))
              ? "Outdoor contributors"
              : null;
          if (shown) expect(reactPages[0]).toContain(shown);
          else expect(reactPages[0]).not.toContain("Outdoor contributors");
          // On a phone the logo and the credits under it give way whole.
          if (phone && part.showBrand !== false && part.showCredits)
            expect(reactPages[1]).toMatch(
              /<section aria-hidden="true"[^>]*data-kozmos-attribution-brand[^>]*inert style="[^"]*visibility:hidden/,
            );
          expect(vuePages).toEqual(reactPages);
        }
    },
  );
});

describe("KozmosMapAttribution's credit line is a tab stop only while it overflows", () => {
  useOverlayPage();
  afterEach(() => vi.restoreAllMocks());

  it("adds no tab stop while it fits", async () => {
    const react = await mountReact(() =>
      e(KozmosReact.MapAttribution, { credits }),
    );
    const vue = await mountVue(() => h(KozmosMapAttribution, { credits }));
    expect(react).toMatch(/kozmos-map-attribution-scroll"[^>]*tabindex="-1"/);
    expect(vue).toBe(react);
  });

  it("is a named tab stop when it overflows, so a keyboard can scroll it", async () => {
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(200);
    const react = await mountReact(() =>
      e(KozmosReact.MapAttribution, { credits, label: "Credits" }),
    );
    const vue = await mountVue(() =>
      h(KozmosMapAttribution, { credits, label: "Credits" }),
    );
    expect(react).toMatch(
      /aria-label="Credits"[^>]*class="kozmos-map-attribution-scroll"[^>]*role="group"[^>]*tabindex="0"/,
    );
    expect(vue).toBe(react);
  });
});
