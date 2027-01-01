// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactIcons from "@kozmos-ds/icons";
import * as VueIcons from "@kozmos-ds/icons/vue";
import { defineComponent, h, ref } from "vue";
import {
  KozmosMapControlsGroup,
  KozmosMapOverlay,
  KozmosMapStatusPill,
  KozmosThemeProvider,
} from "../../src/index";
import {
  e,
  mountReact,
  mountVue,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { renderBoth, toReact, toVue, type Drawn } from "./render";
import { element, slotted } from "./slotted";

/**
 * What the stories parity check cannot draw from its args, drawn in both:
 * React's WalkingImprovesAccuracy and NoBluetooth give a JSX mark (Vue's
 * `icon` slot), its LongNoticeIsCut, RightToLeft and OnTheMap draw the pill
 * by hand. Then
 * what React's tests cover (MapStatusPill.test.tsx): every tone's own mark,
 * the product's mark and none (React's `icon={null}`, an `icon` slot that
 * draws nothing), each `live`, an app's role winning, and nothing drawn
 * with no words; and, mounted, the region kept while it has nothing to
 * say, taking its first words in place, and the warning past 60
 * characters, once a page, every word still said (GAP-338).
 */
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const both = (...children: Drawn[]) => renderBoth(inTheme(...children));

type Child = Drawn | string;
/** A pill in both: its words, and a mark in its `icon` slot if given. */
const pill = (
  props: Record<string, unknown>,
  words: Child[],
  icon?: Child[] | null,
): Drawn => {
  const { className, ...rest } = props;
  const vueProps =
    className === undefined ? rest : { ...rest, class: className };
  if (icon === null)
    return {
      react: () =>
        e(
          KozmosReact.MapStatusPill,
          { ...props, icon: null },
          ...words.map(toReact),
        ),
      vue: defineComponent({
        setup: () => () =>
          h(KozmosMapStatusPill, vueProps, {
            icon: () => [],
            default: () => words.map(toVue),
          }),
      }),
    };
  return slotted(
    KozmosReact.MapStatusPill,
    KozmosMapStatusPill,
    props,
    { default: words, ...(icon ? { icon } : {}) },
    vueProps,
  );
};
const mark = (name: "Walking" | "BluetoothOff"): Drawn => ({
  react: ReactIcons[name],
  vue: VueIcons[name],
});
const TONES = ["neutral", "progress", "success", "danger", "warning", "info"];

useOverlayPage();

describe("KozmosMapStatusPill draws what React's MapStatusPill draws", () => {
  it("WalkingImprovesAccuracy: draws what React's story draws", async () => {
    const { react, vue } = await both(
      pill(
        { tone: "progress" },
        ["Walking improves accuracy"],
        [mark("Walking")],
      ),
    );
    expect(react).toContain("kozmos-map-status-pill-mark");
    expect(vue).toBe(react);
  });

  it("NoBluetooth: draws what React's story draws", async () => {
    const { react, vue } = await both(
      pill({ tone: "danger" }, ["No Bluetooth"], [mark("BluetoothOff")]),
    );
    expect(vue).toBe(react);
  });

  it("LongNoticeIsCut: draws what React's story draws", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { react, vue } = await both(
      element("div", { style: { width: "160px" } }, [
        pill({ tone: "info" }, [
          "The availability of Phone Pod 2.14 can no longer be confirmed. You can keep going.",
        ]),
      ]),
    );
    warn.mockRestore();
    expect(vue).toBe(react);
  });

  it("RightToLeft: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { dir: "rtl" }, [
        pill({ tone: "progress" }, ["Calculating Precise Position"]),
      ]),
    );
    expect(vue).toBe(react);
  });

  it("OnTheMap: draws what React's story draws", async () => {
    const noop = () => {};
    const { react, vue } = await both(
      element(
        "div",
        {
          className:
            "relative h-[480px] overflow-hidden rounded-container border bg-muted",
        },
        [
          {
            react: KozmosReact.MapOverlay,
            vue: KozmosMapOverlay,
            props: { position: "top-right" },
            children: [
              {
                react: KozmosReact.MapControlsGroup,
                vue: KozmosMapControlsGroup,
                props: { onMyLocation: noop, onZoomIn: noop, onZoomOut: noop },
              },
            ],
          },
          {
            react: KozmosReact.MapOverlay,
            vue: KozmosMapOverlay,
            props: { position: "bottom-center" },
            children: [
              pill({ tone: "progress" }, ["Calculating step-free route"]),
            ],
          },
        ],
      ),
    );
    expect(react).toContain('role="status"');
    expect(vue).toBe(react);
  });

  it.each(TONES)("%s: the tone's own mark", async (tone) => {
    const { react, vue } = await both(pill({ tone }, ["Updating Route"]));
    expect(vue).toBe(react);
  });

  it("no mark when told, React's icon={null}", async () => {
    const { react, vue } = await both(
      pill({ tone: "danger" }, ["Wayfinding Unavailable"], null),
    );
    expect(react).not.toContain("kozmos-map-status-pill-mark");
    expect(vue).toBe(react);
  });

  it.each(["polite", "assertive", "off"])("live %s", async (live) => {
    const { react, vue } = await both(
      pill({ live, tone: "info" }, ["Turn Back"]),
    );
    expect(vue).toBe(react);
  });

  it("an app's role, class and attributes", async () => {
    const { react, vue } = await both(
      pill({ role: "log", className: "m-2", "data-testid": "pill" }, [
        "Turn Back",
      ]),
    );
    expect(react).toContain('role="log"');
    expect(vue).toBe(react);
  });

  it.each<[string, Child[]]>([
    ["no words", []],
    ["empty words", [""]],
  ])("%s: the region alone", async (_name, words) => {
    const { react, vue } = await both(pill({ tone: "progress" }, words));
    expect(react).not.toContain("kozmos-map-status-pill-mark");
    expect(vue).toBe(react);
  });
});

describe("KozmosMapStatusPill behaves as React's", () => {
  afterEach(() => vi.restoreAllMocks());

  it(
    "keeps its region while it has nothing to say, and takes its first words in it",
    async () => {
      const seen: { kept: boolean; before: string; after: string }[] = [];
      for (const side of ["react", "vue"] as const) {
        const words = ref<string | undefined>(undefined);
        let say: (next: string) => void = () => {};
        if (side === "react") {
          const Owner = () => {
            const [text, setText] = React.useState<string | undefined>();
            say = setText;
            return e(KozmosReact.MapStatusPill, { tone: "progress" }, text);
          };
          await mountReact(() => e(Owner));
        } else {
          say = (next) => (words.value = next);
          await mountVue(() =>
            h(KozmosMapStatusPill, { tone: "progress" }, () =>
              words.value === undefined ? [] : [words.value],
            ),
          );
        }
        const region = document.querySelector('[role="status"]')!;
        const before = region.outerHTML;
        await act(async () => say("Preparing Content"));
        await settle();
        seen.push({
          kept: document.querySelector('[role="status"]') === region,
          before,
          after: document.querySelector('[role="status"]')!.outerHTML,
        });
      }
      expect(seen[0].kept).toBe(true);
      expect(seen[0].after).toContain("kozmos-map-status-pill");
      expect(seen[1]).toEqual(seen[0]);
    },
    STEPS_TIMEOUT,
  );

  it(
    "warns once a page past 60 characters, and still says every word",
    async () => {
      const short =
        "Phone Pod 2.14 might be unavailable now. You can keep going.";
      const long =
        "The availability of Phone Pod 2.14 can no longer be confirmed. You can keep going.";
      const seen: { warned: string[]; said: string }[] = [];
      for (const side of ["react", "vue"] as const) {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const draw = (words: string) =>
          side === "react"
            ? mountReact(() =>
                e(
                  KozmosReact.MapStatusPill,
                  { tone: "info" },
                  e("span", null, words),
                ),
              )
            : mountVue(() =>
                h(KozmosMapStatusPill, { tone: "info" }, () =>
                  h("span", words),
                ),
              );
        await draw(short);
        await draw(long);
        const said = document.querySelector('[role="status"]')!.textContent!;
        // Once a page: a second long notice says nothing more.
        await draw(`${long} Again.`);
        seen.push({
          warned: warn.mock.calls.map(([text]) => String(text)),
          said,
        });
        warn.mockRestore();
      }
      expect(seen[0].warned).toHaveLength(1);
      expect(seen[0].warned[0]).toContain(`${long.length} characters`);
      expect(seen[0].said).toBe(long);
      expect(seen[1]).toEqual(seen[0]);
    },
    STEPS_TIMEOUT,
  );
});
