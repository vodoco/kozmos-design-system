// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactIcons from "@kozmos-ds/icons";
import * as VueIcons from "@kozmos-ds/icons/vue";
import { h } from "vue";
import {
  KozmosBadge,
  KozmosButton,
  KozmosIconButton,
  KozmosMapOverlay,
  KozmosPOICard,
  KozmosTag,
  KozmosThemeProvider,
} from "../../src/index";
import type { KozmosAnalyticsEvent } from "../../src/theme/injection";
import {
  body,
  button,
  e,
  mountReact,
  mountVue,
  press,
  read,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";

/**
 * What the stories parity check cannot draw from its args, drawn in both:
 * React's Default and WithHeroImage give JSX badges and actions (Vue's
 * `badges` and `actions` slots), and its InsideMapOverlay draws two cards
 * in a MapOverlay by hand. Then the part with its own attributes, an
 * image's text alternative and no description; and, mounted, what React's
 * tests cover (POICard.test.tsx): with a click listener, the card's
 * identity a button named by `selection-label`, its press heard as React's
 * onClick (Vue's handler given the native MouseEvent, React's its
 * synthetic one: an exception) after `poi_selected` is reported, and an
 * action's press never heard as the card's.
 */
type Child = Drawn | string;

const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const both = (...children: Drawn[]) => renderBoth(inTheme(...children));

const icon = (name: "NavigationPointer01" | "Share01" | "Star01"): Drawn => ({
  react: ReactIcons[name],
  vue: VueIcons[name],
  props: { className: "w-4 h-4" },
  vueProps: { class: "w-4 h-4" },
});
const part = (
  react: React.ElementType,
  vue: Drawn["vue"],
  props: Record<string, unknown>,
  children: Child[],
): Drawn => {
  const { className, ...rest } = props;
  return {
    react,
    vue,
    props,
    vueProps: className === undefined ? rest : { ...rest, class: className },
    children,
  };
};
/** React's Default badges: open now, and the café's category. */
const badges = (): Child[] => [
  part(KozmosReact.Tag, KozmosTag, { emotion: "success" }, ["Open Now"]),
  part(KozmosReact.Badge, KozmosBadge, { variant: "secondary" }, ["Café"]),
];
/** React's Default actions: navigate, then share and save as icon buttons. */
const actions = (): Child[] => [
  part(KozmosReact.Button, KozmosButton, { className: "flex-1", size: "sm" }, [
    icon("NavigationPointer01"),
    " Navigate",
  ]),
  part(
    KozmosReact.IconButton,
    KozmosIconButton,
    { variant: "outline", "aria-label": "Share location" },
    [icon("Share01")],
  ),
  part(
    KozmosReact.IconButton,
    KozmosIconButton,
    { variant: "outline", "aria-label": "Save location" },
    [icon("Star01")],
  ),
];

const defaults = {
  title: "Starbucks Coffee",
  subtitle: "Floor 1 • Terminal A",
  className: "w-[380px] max-w-full",
  description:
    "Cozy Seattle-based coffeehouse chain known for its signature roasts, light bites, and free WiFi availability.",
};
const hero =
  "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=2000&auto=format&fit=crop";

/** A card from a story's args, its JSX in Vue's slots. */
const card = (props: Record<string, unknown>) => {
  const { className, description, ...rest } = props;
  const slots: Record<string, Child[]> = {
    badges: badges(),
    actions: actions(),
  };
  if (description !== undefined) slots.description = [String(description)];
  return slotted(
    KozmosReact.POICard,
    KozmosPOICard,
    { ...rest, className },
    slots,
    { ...rest, class: className },
  );
};

useOverlayPage();

describe("KozmosPOICard draws what React's POICard draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await both(card(defaults));
    expect(react).toContain("Open Now");
    expect(vue).toBe(react);
  });

  it("WithHeroImage: draws what React's story draws", async () => {
    const { react, vue } = await both(card({ ...defaults, imageUrl: hero }));
    expect(react).toContain('alt="Starbucks Coffee"');
    expect(vue).toBe(react);
  });

  it("InsideMapOverlay: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element(
        "div",
        {
          className:
            "relative w-full min-w-0 h-[500px] bg-muted rounded-panel overflow-hidden border",
          // React's 800 is Vue's "800px".
          style: { width: "800px", maxWidth: "100%" },
        },
        [
          element(
            "span",
            {
              className:
                "absolute inset-0 flex items-center justify-center text-muted-foreground font-mono",
            },
            ["Simulated Map Environment"],
          ),
          {
            react: KozmosReact.MapOverlay,
            vue: KozmosMapOverlay,
            props: {
              position: "top-left",
              width: "md",
              style: { maxHeight: "calc(100% - 2rem)" },
            },
            children: [
              card({ ...defaults, className: "w-full shrink-0" }),
              card({
                ...defaults,
                title: "Secondary result",
                className: "w-full shrink-0",
              }),
            ],
          },
        ],
      ),
    );
    expect(react).toContain("Secondary result");
    expect(vue).toBe(react);
  });

  it.each<[string, Record<string, unknown>]>([
    ["the title alone", { title: "Coffee Shop" }],
    [
      "its own attributes, an app's role winning",
      {
        title: "Coffee Shop",
        subtitle: "Food & Drink",
        className: "m-2",
        "data-testid": "poi",
        role: "region",
        "aria-label": "Coffee Shop details",
      },
    ],
    [
      "an image with its own text alternative",
      { title: "Coffee Shop", imageUrl: hero, imageAlt: "The counter" },
    ],
  ])("%s", async (_name, props) => {
    const { className, ...rest } = props;
    const { react, vue } = await both({
      react: KozmosReact.POICard,
      vue: KozmosPOICard,
      props,
      vueProps: className === undefined ? rest : { ...rest, class: className },
    });
    expect(vue).toBe(react);
  });
});

describe("KozmosPOICard's selection is heard as React's", () => {
  it(
    "the identity is one button named by selection-label; its press is heard after poi_selected, an action's never",
    async () => {
      const heard = { react: [] as string[], vue: [] as string[] };
      const events = {
        react: [] as KozmosAnalyticsEvent[],
        vue: [] as KozmosAnalyticsEvent[],
      };
      const drawn: string[] = [];
      const steps = async (side: "react" | "vue") => {
        await act(async () => {
          await press(button("Bookmark")!);
        });
        await settle();
        await act(async () => {
          await press(button("Open Coffee Shop")!);
        });
        await settle();
        drawn.push(body());
        expect(heard[side]).toEqual(["bookmark", "click MouseEvent"]);
      };
      await mountReact(
        () =>
          e(KozmosReact.POICard, {
            title: "Coffee Shop",
            subtitle: "Food & Drink",
            selectionLabel: "Open Coffee Shop",
            onClick: (event: { nativeEvent: Event }) =>
              heard.react.push(`click ${event.nativeEvent.constructor.name}`),
            actions: e(
              "button",
              { onClick: () => heard.react.push("bookmark"), type: "button" },
              "Bookmark",
            ),
          }),
        events.react,
      );
      await steps("react");
      await mountVue(
        () =>
          h(
            KozmosPOICard,
            {
              title: "Coffee Shop",
              subtitle: "Food & Drink",
              selectionLabel: "Open Coffee Shop",
              onClick: (event: MouseEvent) =>
                heard.vue.push(`click ${event.constructor.name}`),
            },
            {
              actions: () =>
                h(
                  "button",
                  { onClick: () => heard.vue.push("bookmark"), type: "button" },
                  "Bookmark",
                ),
            },
          ),
        events.vue,
      );
      await steps("vue");
      expect(drawn[0]).toContain('aria-label="Open Coffee Shop"');
      expect(drawn[1]).toBe(drawn[0]);
      expect(read(events.react)).toEqual([
        {
          component: "POICard",
          eventName: "poi_selected",
          properties: { title: "Coffee Shop", subtitle: "Food & Drink" },
        },
      ]);
      expect(read(events.vue)).toEqual(read(events.react));
    },
    STEPS_TIMEOUT,
  );
});
