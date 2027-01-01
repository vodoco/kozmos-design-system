// @vitest-environment jsdom
import { hydrateRoot } from "react-dom/client";
import { renderToString as reactToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import {
  Accessibility as ReactAccessibility,
  Calendar as ReactCalendar,
  Map01 as ReactMap01,
  Wifi as ReactWifi,
} from "@kozmos-ds/icons";
import {
  Accessibility as VueAccessibility,
  Calendar as VueCalendar,
  Map01 as VueMap01,
  Wifi as VueWifi,
} from "@kozmos-ds/icons/vue";
import type {
  POIAction,
  POIDetailsPresentation,
  POIPresentation,
} from "@kozmos-ds/product-contracts";
import { createCommentVNode, createSSRApp, h, type VNode } from "vue";
import { renderToString as vueToString } from "vue/server-renderer";
import {
  entranceDetails,
  entrancePOI,
  fullFieldDetails,
  longContentDetails,
  longContentPOI,
  restaurantDetails,
  restaurantPOI,
  retailDetails,
  retailPOI,
} from "../../../react/src/components/POIDetailPanel/POIDetailPanel.fixtures";
import { KozmosPOIDetailPanel } from "../../src/index";
import {
  e,
  key,
  mountReact,
  mountVue,
  serverBoth,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { $, buttonNamed, run, shared } from "./poi-results";

/**
 * What the stories parity check cannot draw from React's args, drawn in
 * both on the server: every one of React's POIDetailPanel stories, whose
 * meta gives `fn()` callbacks its reader cannot read. Then each state
 * React's tests draw (POIDetailPanel.test.tsx, .hostActions, .iconFallback
 * and .tagIcons): the venues, the summary's cap, prices and tones, hours
 * with and without rows, what Go's estimate includes, waits, messages,
 * icons given and not given (decision 290), unsafe and monochrome pictures,
 * the translated words, and the product's own content. Then, mounted, what
 * each press asks for with its analytics; the regions that stay as their
 * words change; a picture that fails; Read more; and what another place
 * starts again.
 */
type Props = Record<string, unknown>;

const actionLabels: Record<POIAction, string> = {
  navigate: "Go",
  favourite: "Favourite",
  bookmark: "Bookmark",
  share: "Share",
  order: "Order",
};
const poi: POIPresentation = {
  id: "burger-king",
  name: "Burger King",
  categoryLabel: "Dining",
  floorId: "1",
  floorLabel: "First floor",
  buildingLabel: "Building A",
  media: [],
  availability: "open",
  availabilityLabel: "Open",
  description: "Flame-grilled burgers, fries and shakes.",
  services: [
    { id: "dine-in", label: "Dine-in" },
    { id: "takeout", label: "Takeout" },
  ],
  actions: ["navigate", "favourite", "bookmark", "share", "order"],
};
const noop = () => {};

/** Each framework's own components for the same names. */
const ICONS = {
  react: {
    "map-01": ReactMap01,
    calendar: ReactCalendar,
    wifi: ReactWifi,
    accessibility: ReactAccessibility,
  },
  vue: {
    "map-01": VueMap01,
    calendar: VueCalendar,
    wifi: VueWifi,
    accessibility: VueAccessibility,
  },
};

/**
 * The panel in both, for `poi` with a close: `className` is Vue's `class`,
 * `icons` each framework's own (ICONS), `own` the product's content.
 */
const reactPanel = ({ icons, own, ...props }: Props) =>
  e(
    KozmosReact.POIDetailPanel,
    {
      poi,
      actionLabels,
      onAction: noop,
      onClose: noop,
      ...props,
      ...(icons ? { icons: ICONS.react } : {}),
    } as unknown as KozmosReact.POIDetailPanelProps,
    own ? e("p", null, own as string) : undefined,
  );
const vuePanel = ({ icons, own, className, ...props }: Props): VNode =>
  h(
    KozmosPOIDetailPanel,
    {
      poi,
      actionLabels,
      onAction: noop,
      onClose: noop,
      ...props,
      ...(icons ? { icons: ICONS.vue } : {}),
      class: className,
    } as never,
    own ? { default: () => [h("p", own as string)] } : undefined,
  );
const both = (props: Props) =>
  serverBoth(reactPanel(props), () => vuePanel(props));

const walk: POIDetailsPresentation = {
  travelEstimate: {
    durationSeconds: 240,
    durationLabel: "4 min",
    distanceLabel: "300 m",
  },
};
const withSecurity: POIDetailsPresentation = {
  travelEstimate: {
    ...walk.travelEstimate!,
    breakdown: [
      {
        kind: "securityQueue",
        durationSeconds: 120,
        label: "Includes security (about 2 min)",
      },
    ],
  },
};
const picture = "https://example.com/wifi.svg";
const booking: POIDetailsPresentation = {
  supplementaryActions: [
    { action: "book", label: "Book a table" },
    { action: "call", label: "Call" },
  ],
  hostActions: [
    { id: "reserve", label: "Reserve a table", iconName: "calendar" },
    { id: "app", label: "Open in the app", iconName: "not-given" },
    { id: "closed", label: "Order ahead", disabled: true },
  ],
};

describe("KozmosPOIDetailPanel draws what React's POIDetailPanel draws", () => {
  const stories: Record<string, Props> = {
    Inline: { className: "h-[34rem] w-full max-w-[25rem]" },
    Sheet: { presentation: "sheet" },
    DesktopPanel: { presentation: "panel" },
    PartialData: {
      poi: {
        ...poi,
        availability: "unknown",
        availabilityLabel: "Hours unavailable",
        description: undefined,
        services: [],
        actions: ["navigate", "bookmark"],
      },
    },
    GoFindingYourLocation: {
      details: walk,
      actionStates: {
        navigate: { loading: true, loadingLabel: "Finding your location…" },
      },
    },
    GoFindingYourRoute: {
      details: walk,
      actionStates: {
        navigate: { loading: true, loadingLabel: "Finding your route…" },
      },
    },
    GoNoIndoorPosition: {
      details: walk,
      actionStates: {
        navigate: {
          message: "We couldn't find your location indoors. Try again.",
          messageTone: "error",
        },
      },
    },
    HostActions: {
      onHostAction: noop,
      icons: true,
      poi: { ...poi, actions: ["navigate", "favourite", "share"] },
      details: {
        hostActions: [
          {
            id: "open-in-app",
            label: "Get live directions in Pointr Express",
            iconName: "map-01",
          },
        ],
      },
    },
  };
  for (const [name, props] of Object.entries(stories))
    it(`${name}: draws what React's story draws`, async () => {
      const { react, vue } = await both(props);
      expect(react).toContain("kozmos-poi-detail");
      expect(vue).toBe(react);
    });

  const states: Record<string, [Props, string]> = {
    "a restaurant, everything it says": [
      { poi: restaurantPOI, details: restaurantDetails },
      "kozmos-poi-summary",
    ],
    "an entrance, which has little to say": [
      { poi: entrancePOI, details: entranceDetails },
      "kozmos-poi-detail",
    ],
    "a shop": [{ poi: retailPOI, details: retailDetails }, "kozmos-poi-detail"],
    "every field, with the icons given": [
      { poi: restaurantPOI, details: fullFieldDetails, icons: true },
      "kozmos-poi-detail",
    ],
    "long content": [
      { poi: longContentPOI, details: longContentDetails },
      "kozmos-poi-detail",
    ],
    "headings a level down": [
      { titleLevel: 3, details: restaurantDetails },
      "<h4",
    ],
    "no close button without a listener": [
      { onClose: undefined },
      'aria-label="Favourite"',
    ],
    "what Go's estimate includes, under the strip and in its name": [
      { details: withSecurity },
      "Includes security (about 2 min)",
    ],
    "Go waiting with no estimate, its words alone": [
      {
        actionStates: {
          navigate: { loading: true, loadingLabel: "Finding your location…" },
        },
      },
      "Finding your location…",
    ],
    "Go loading without words, its estimate as before": [
      { details: walk, actionStates: { navigate: { loading: true } } },
      "kozmos-button-loader",
    ],
    "blank words as none": [
      {
        details: walk,
        actionStates: { navigate: { loading: true, loadingLabel: "   " } },
      },
      "4 min",
    ],
    "header toggles pressed, waiting and disabled": [
      {
        actionStates: {
          favourite: { pressed: true, disabled: true },
          bookmark: { loading: true, loadingLabel: "Saving…" },
        },
      },
      "Bookmark Saving…",
    ],
    "messages of both tones for each kind of action": [
      {
        details: booking,
        onSupplementaryAction: noop,
        onHostAction: noop,
        actionStates: {
          share: { message: "Link copied." },
          order: { message: "Ordering is unavailable.", messageTone: "error" },
        },
        supplementaryActionStates: {
          book: { message: "Booking failed.", messageTone: "error" },
          call: { loading: true, loadingLabel: "Calling…" },
        },
        hostActionStates: {
          reserve: { loading: true, loadingLabel: "Opening…" },
          app: { message: "The app is not installed." },
        },
      },
      "Booking failed.",
    ],
    "further actions disabled without a listener": [
      { details: booking, icons: true },
      "disabled",
    ],
    "an icon for each name the product gave, and none for the others": [
      {
        icons: true,
        details: {
          ...booking,
          groups: [
            {
              id: "amenities",
              heading: "Amenities",
              items: [
                { id: "wifi", label: "Wi-Fi", iconName: "wifi" },
                { id: "other", label: "Prayer room", iconName: "not-given" },
              ],
            },
            { id: "none", heading: "Nothing here", items: [] },
          ],
          tags: [
            { id: "step-free", label: "Step-free", iconName: "accessibility" },
          ],
        },
        onHostAction: noop,
      },
      "Amenities",
    ],
    "no icon by name without icons": [
      {
        details: {
          tags: [{ id: "wifi", label: "Wi-Fi", iconName: "wifi" }],
        },
      },
      "Wi-Fi",
    ],
    "a picture for an item, masked when it is monochrome": [
      {
        icons: true,
        details: {
          tags: [
            { id: "a", label: "Photo", iconUrl: picture },
            { id: "b", label: "Mono", iconUrl: picture, iconMonochrome: true },
            {
              id: "c",
              label: "Unsafe",
              iconUrl: "javascript:alert(1)",
              iconName: "wifi",
            },
            { id: "d", label: "Unsafe alone", iconUrl: "http://example.com/a" },
          ],
        },
      },
      "mask-image",
    ],
    "three facts at most, with tones, prices, details and kinds": [
      {
        details: {
          summary: [
            {
              id: "rating",
              kind: "rating",
              label: "Rating",
              value: "4.5",
              detail: "(120)",
            },
            {
              id: "price",
              kind: "price",
              label: "Price",
              value: "Moderate",
              priceLevel: 2,
            },
            {
              id: "crowd",
              kind: "crowd",
              label: "Crowding",
              value: "Busy",
              tone: "warning",
              iconUrl: picture,
              iconMonochrome: true,
            },
            {
              id: "over",
              kind: "property",
              label: "Fourth",
              value: "Left out",
            },
          ],
        },
      },
      "Moderate",
    ],
    "hours with rows and a note": [
      {
        details: {
          openingHours: {
            label: "Opening hours",
            summary: "Open until 22:00",
            note: "Holidays differ.",
            rows: [
              { id: "mon", day: "Monday", hours: "09:00–22:00" },
              { id: "tue", day: "Tuesday", hours: "Closed" },
            ],
          },
        },
      },
      "<details",
    ],
    "hours without rows, a line with its note": [
      {
        details: {
          openingHours: {
            label: "Opening hours",
            summary: "Hours vary",
            note: "Ask at the desk.",
            rows: [],
          },
        },
      },
      "Ask at the desk.",
    ],
    "an access restriction": [
      {
        poi: {
          ...poi,
          accessRestrictions: "present",
          accessRestrictionsLabel: "Staff only",
        },
        accessRestrictionsHeading: "Zugang",
      },
      "Staff only",
    ],
    "a logo and photos, with the product's words for them": [
      {
        poi: {
          ...poi,
          logo: { src: "https://example.com/logo.png", alt: "Venue logo" },
          media: [
            { id: "1", src: "https://example.com/1.jpg", alt: "The counter" },
            { id: "2", src: "https://example.com/2.jpg", alt: "The terrace" },
          ],
        },
        mediaLabel: "Fotos",
        mediaPositionLabel: (current: number, total: number) =>
          `${current} von ${total}`,
        mediaPreviousLabel: "Zurück",
        mediaNextLabel: "Weiter",
        mediaUnavailableLabel: "Nicht verfügbar",
        mediaControlsLabel: "Fotosteuerung",
      },
      "Fotos",
    ],
    "photos named for the place, with no words given": [
      {
        poi: {
          ...poi,
          media: [
            { id: "1", src: "https://example.com/1.jpg", alt: "The counter" },
            { id: "2", src: "https://example.com/2.jpg", alt: "The terrace" },
          ],
        },
      },
      "Burger King photos",
    ],
    "translated words": [
      {
        details: {
          ...restaurantDetails,
          description: { preview: "Kurz.", full: "Kurz, und dann länger." },
        },
        actionsLabel: "Aktionen",
        closeLabel: "Schließen",
        servicesHeading: "Leistungen",
        readMoreLabel: "Mehr lesen",
        readLessLabel: "Weniger lesen",
        tagsLabel: "Merkmale",
      },
      "Mehr lesen",
    ],
    "the product's content last in the body, with the rest and alone": [
      { own: "A QR code", details: restaurantDetails },
      "A QR code",
    ],
    "a body for the product's content alone": [
      {
        poi: { ...poi, services: [], description: undefined },
        own: "A QR code",
      },
      "kozmos-poi-body",
    ],
    "two columns, what is under the facts beside them": [
      { columns: 2, details: restaurantDetails, own: "A QR code" },
      "kozmos-poi-main",
    ],
    "attributes on the article": [
      { id: "place", "data-place": "burger-king", tabIndex: -1, dir: "rtl" },
      'data-place="burger-king"',
    ],
  };
  for (const [name, [props, holds]] of Object.entries(states))
    it(`draws ${name}`, async () => {
      const { react, vue } = await both(props);
      expect(react).toContain(holds);
      expect(vue).toBe(react);
    });

  it("draws no body when there is nothing to say, as React's", async () => {
    const { react, vue } = await both({
      poi: { ...poi, services: [], description: undefined },
    });
    expect(react).not.toContain("kozmos-poi-body");
    expect(vue).toBe(react);
  });

  it("keeps one column when there is nothing to put in the second", async () => {
    const { react, vue } = await both({
      poi: { ...poi, services: [], description: undefined },
      columns: 2,
    });
    expect(react).not.toContain("kozmos-poi-columns");
    expect(vue).toBe(react);
  });

  // Empty, it kept the body's gap over it, 20 under whatever was last.
  it("draws no box of sections when its details hold none, as React's", async () => {
    const { react, vue } = await both({
      details: { groups: [{ id: "none", heading: "None", items: [] }] },
    });
    expect(react).toContain("kozmos-poi-body");
    expect(react).not.toContain("kozmos-poi-sections");
    expect(vue).toBe(react);
  });

  // What `v-if` leaves in a slot while it is false, and what a render
  // function's `condition && h(…)` leaves (GAP-572).
  it.each([
    ["a comment", false, createCommentVNode("v-if")],
    ["false", false, false],
    ["null", null, null],
    ["an empty string", "", ""],
  ])(
    "draws no body for %s, as React's with no content",
    async (_name, child, node) => {
      const bare = { ...poi, services: [], description: undefined };
      const { react, vue } = await serverBoth(
        e(KozmosReact.POIDetailPanel, {
          poi: bare,
          actionLabels,
          onAction: noop,
          children: child,
        }),
        () =>
          h(
            KozmosPOIDetailPanel,
            { poi: bare, actionLabels, onAction: noop },
            { default: () => [node as VNode] },
          ),
      );
      expect(react).not.toContain("kozmos-poi-body");
      expect(vue).toBe(react);
    },
  );
});

/** The panel with an owner's props through `steps`, everything heard. */
function panel(
  props: Props,
  steps: (app: { set: (next: Props) => void }) => (() => void)[] = () => [],
) {
  const app = shared<Props>(props);
  return run(
    {
      react: (on) => () =>
        reactPanel({
          onAction: on("action"),
          onSupplementaryAction: on("supplementaryAction"),
          onHostAction: on("hostAction"),
          onClose: () => on("close")(),
          ...app.useReact(),
        }),
      vue: (on) => () =>
        vuePanel({
          onAction: on("action"),
          onSupplementaryAction: on("supplementaryAction"),
          onHostAction: on("hostAction"),
          onClose: on("close"),
          ...app.vue(),
        }),
    },
    steps(app),
    app.reset,
  );
}
const strip = () => $("[role=group]");
/** Where an element is, as jsdom, which lays nothing out, cannot say. */
const across = (element: Element, left: number, right: number) => {
  element.getBoundingClientRect = () =>
    DOMRect.fromRect({ x: left, width: right - left });
};

describe("KozmosPOIDetailPanel does what React's does", () => {
  useOverlayPage();

  it(
    "action fires as React's onAction, supplementaryAction as its onSupplementaryAction, hostAction as its onHostAction and close as its onClose, each with its analytics",
    async () => {
      const press = (name: string) => () => buttonNamed(name).click();
      const { react, vue } = await run(
        {
          react: (on) => () =>
            reactPanel({
              details: booking,
              onAction: on("action"),
              onSupplementaryAction: on("supplementaryAction"),
              onHostAction: on("hostAction"),
              onClose: () => on("close")(),
            }),
          vue: (on) => () =>
            h(KozmosPOIDetailPanel, {
              poi,
              actionLabels,
              details: booking,
              onAction: on("action"),
              onSupplementaryAction: on("supplementaryAction"),
              onHostAction: on("hostAction"),
              onClose: on("close"),
            }),
        },
        [
          press("Go"),
          press("Favourite"),
          press("Share"),
          press("Book a table"),
          press("Reserve a table"),
          press("Order ahead"),
          press("Close details"),
        ],
      );
      expect(react.calls).toEqual([
        ["action", "navigate", "burger-king"],
        ["action", "favourite", "burger-king"],
        ["action", "share", "burger-king"],
        ["supplementaryAction", "book", "burger-king"],
        ["hostAction", "reserve", "burger-king"],
        ["close"],
      ]);
      expect(vue.calls).toEqual(react.calls);
      expect(vue.pages).toEqual(react.pages);
      expect(vue.events).toEqual(react.events);
    },
    STEPS_TIMEOUT,
  );

  it(
    "keeps each action's regions as Go's wait changes and ends, the words in them",
    async () => {
      const regions: Element[][] = [];
      const see = () =>
        void regions.push([...document.querySelectorAll("[role=status]")]);
      const wait = (loadingLabel?: string) => ({
        actionStates: loadingLabel
          ? { navigate: { loading: true, loadingLabel } }
          : {
              navigate: {
                message: "Try again.",
                messageTone: "error" as const,
              },
            },
      });
      const { react, vue } = await panel({ details: walk }, (app) => [
        see,
        () => app.set(wait("Finding your location…")),
        see,
        () => app.set(wait("Finding your route…")),
        () => app.set(wait()),
        see,
      ]);
      for (const seen of [regions.slice(0, 3), regions.slice(3)]) {
        expect(seen[0]).toHaveLength(5);
        expect(seen[1]).toEqual(seen[0]);
        expect(seen[2]).toEqual(seen[0]);
      }
      expect(react.pages.at(-1)).toContain("Try again.");
      expect(vue.pages).toEqual(react.pages);
    },
    STEPS_TIMEOUT,
  );

  it("opens the whole description and closes it, and another place starts at its preview", async () => {
    const description = { preview: "Short.", full: "Short, then the rest." };
    const { react, vue } = await panel({ details: { description } }, (app) => [
      () => buttonNamed("Read more").click(),
      () => app.set({ poi: { ...poi, name: "Renamed" } }),
      () => app.set({ poi: { ...poi, id: "another" } }),
    ]);
    expect(
      react.pages.map((page) => page.includes("Short, then the rest.")),
    ).toEqual([false, true, true, false]);
    expect(react.pages[1]).toContain("Read less");
    expect(vue.pages).toEqual(react.pages);
    expect(vue.events).toEqual(react.events);
  });

  it("shows the preview again when an open description loses its rest", async () => {
    const { react, vue } = await panel(
      { details: { description: { preview: "Short.", full: "All of it." } } },
      (app) => [
        () => buttonNamed("Read more").click(),
        () => app.set({ details: { description: { preview: "Short." } } }),
      ],
    );
    expect(react.pages[1]).toContain("All of it.");
    expect(react.pages[2]).toContain("Short.");
    expect(vue.pages).toEqual(react.pages);
  });

  it("drops a logo that fails, and tries another", async () => {
    const logo = (src: string) => ({
      poi: { ...poi, logo: { src, alt: "Venue logo" } },
    });
    const { react, vue } = await panel(logo("/bad.png"), (app) => [
      () => void $("img").dispatchEvent(new Event("error")),
      () => app.set(logo("/good.png")),
    ]);
    expect(react.pages.map((page) => page.includes("Venue logo"))).toEqual([
      true,
      false,
      true,
    ]);
    expect(vue.pages).toEqual(react.pages);
  });

  it("draws the given icon once an item's picture fails, masked or not, and tries a new picture", async () => {
    const tags = (iconUrl: string) => ({
      details: {
        tags: [
          { id: "a", label: "Wi-Fi", iconUrl, iconName: "wifi" },
          {
            id: "b",
            label: "Step-free",
            iconUrl,
            iconName: "accessibility",
            iconMonochrome: true,
          },
          { id: "c", label: "No icon given", iconUrl, iconName: "not-given" },
        ],
      },
    });
    const { react, vue } = await panel(
      { icons: true, ...tags(picture) },
      (app) => [
        () => {
          for (const image of document.querySelectorAll("li img"))
            image.dispatchEvent(new Event("error"));
        },
        () => app.set(tags("https://example.com/new.svg")),
      ],
    );
    expect(react.pages.map((page) => page.match(/<img/g)?.length ?? 0)).toEqual(
      [3, 0, 3],
    );
    expect(vue.pages).toEqual(react.pages);
  });

  it("draws a fact's kind icon once its picture fails", async () => {
    const { react, vue } = await panel(
      {
        details: {
          summary: [
            {
              id: "rating",
              kind: "rating",
              label: "Rating",
              value: "4.5",
              iconUrl: picture,
            },
          ],
        },
      },
      () => [() => void $("dl img").dispatchEvent(new Event("error"))],
    );
    expect(react.pages[1]).not.toContain("<img");
    expect(vue.pages).toEqual(react.pages);
  });

  it("scrolls only its strip to an action that takes focus, and with its keys when the strip has them", async () => {
    const scrolled: Record<string, unknown[]> = { react: [], vue: [] };
    let into: unknown[] = [];
    let mounts = 0;
    const lay = () => {
      into = scrolled[mounts++ ? "vue" : "react"];
      const box = strip();
      box.scrollBy = ((options: unknown) =>
        void into.push(["by", options])) as typeof box.scrollBy;
      box.scrollTo = ((options: unknown) =>
        void into.push(["to", options])) as typeof box.scrollTo;
      Object.defineProperties(box, {
        scrollWidth: { value: 600 },
        clientWidth: { value: 300 },
      });
      across(box, 0, 100);
    };
    await panel({}, () => [
      lay,
      () => {
        across(buttonNamed("Share"), 80, 140);
        buttonNamed("Share").focus();
      },
      () => {
        across(buttonNamed("Go"), -20, 40);
        buttonNamed("Go").focus();
      },
      // A button's own key is its own.
      () => void key(buttonNamed("Go"), "End"),
      () => {
        strip().focus();
        key(strip(), "End");
      },
    ]);
    expect(scrolled.react).toEqual([
      ["by", { left: 44, behavior: "auto" }],
      ["by", { left: -24, behavior: "auto" }],
      ["to", { left: 300, behavior: "auto" }],
    ]);
    expect(scrolled.vue).toEqual(scrolled.react);
  });

  it("starts another place at its top and its strip's first action, and keeps both as the same place changes", async () => {
    const seen: number[][] = [];
    const see = () =>
      void seen.push([$("article").scrollTop, strip().scrollLeft]);
    const { react, vue } = await panel({}, (app) => [
      () => {
        $("article").scrollTop = 300;
        strip().scrollLeft = 90;
      },
      () => app.set({ poi: { ...poi, name: "Renamed" } }),
      see,
      () => app.set({ poi: { ...poi, id: "another" } }),
      see,
    ]);
    expect(seen).toEqual([
      [300, 90],
      [0, 0],
      [300, 90],
      [0, 0],
    ]);
    expect(vue.pages).toEqual(react.pages);
  });

  it("starts another place's photos afresh, and keeps the same place's", async () => {
    const photos = [1, 2].map((n) => ({
      id: `${n}`,
      src: `/${n}.png`,
      alt: `Photo ${n}`,
    }));
    const galleries: Element[] = [];
    const see = () => void galleries.push($("ul.kozmos-poi-gallery-list"));
    const { react, vue } = await panel(
      { poi: { ...poi, media: photos } },
      (app) => [
        see,
        () => app.set({ poi: { ...poi, media: photos, name: "Renamed" } }),
        see,
        () => app.set({ poi: { ...poi, media: photos, id: "another" } }),
        see,
      ],
    );
    expect(react.pages[0]).toContain("Burger King photos");
    expect(react.pages[0]).toContain("Image 1 of 2");
    for (const [first, renamed, another] of [
      galleries.slice(0, 3),
      galleries.slice(3),
    ]) {
      expect(renamed).toBe(first);
      expect(another).not.toBe(first);
    }
    expect(vue.pages).toEqual(react.pages);
  });

  it("starts at its top once it hydrates, wherever the page was scrolled before", async () => {
    const app = () => createSSRApp({ render: () => vuePanel({}) });
    const tops: number[] = [];
    for (const [html, hydrate] of [
      [
        reactToString(reactPanel({})),
        (box: Element) => void hydrateRoot(box, reactPanel({})),
      ],
      [await vueToString(app()), (box: Element) => void app().mount(box)],
    ] as const) {
      const box = document.body.appendChild(document.createElement("div"));
      box.innerHTML = html;
      const article = box.querySelector("article")!;
      article.scrollTop = 120;
      expect(article.scrollTop).toBe(120);
      hydrate(box);
      await settle();
      // The server's own article, taken over and not drawn again.
      expect(box.querySelector("article")).toBe(article);
      tops.push(article.scrollTop);
      box.remove();
    }
    expect(tops).toEqual([0, 0]);
  });

  it("hands its article to a ref, as React's does", async () => {
    let article: Element | undefined;
    const take = (node: unknown) => {
      const element = (node as { $el?: Element } | null)?.$el ?? node;
      if (element) article = element as Element;
    };
    await mountReact(reactPanel({ ref: take }));
    expect(article).toBe($("article"));
    await mountVue(() => vuePanel({ ref: take }));
    expect(article).toBe($("article"));
  });
});
