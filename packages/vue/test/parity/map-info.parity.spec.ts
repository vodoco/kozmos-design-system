// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h, type VNode } from "vue";
import { KozmosAdaptiveMapShell, KozmosMapInfo } from "../../src/index";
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
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { content, type Props } from "./map-info";
import { FakeResizeObserver } from "./map-shell";
import { run, shared, type Listen, type Step } from "./poi-results";

/**
 * KozmosMapInfo in both, from React's (MapInfoPanel.test.tsx draws its
 * dialog, and its browser check, scripts/check-map-info.mjs, works it): on
 * the server closed, open and unavailable; then, mounted, over the map and
 * beside it, with the same steps in each: what opens and closes it, where
 * focus goes, whose an Escape and a press outside are, the question left
 * open, and the map kept through all of it.
 */
/** MapInfo round a map with one control of its own. */
const reactInfo = ({ brand, extra, ...props }: Props) =>
  e(
    KozmosReact.MapInfo,
    {
      ...(props as unknown as KozmosReact.MapInfoProps),
      ...(brand ? { brand: e("span", null, brand as string) } : {}),
      ...(extra ? { extra: e("span", null, extra as string) } : {}),
    },
    e("button", { type: "button" }, "On the map"),
  );
const vueInfo = ({
  brand,
  extra,
  className,
  onOpenChange,
  ...props
}: Props): VNode =>
  h(
    KozmosMapInfo,
    {
      ...(props as { open: boolean; content: typeof content }),
      class: className,
      "onUpdate:open": onOpenChange as (open: boolean) => void,
    },
    {
      default: () => [h("button", { type: "button" }, "On the map")],
      ...(brand ? { brand: () => [h("span", brand as string)] } : {}),
      ...(extra ? { extra: () => [h("span", extra as string)] } : {}),
    },
  );

const noop = () => {};
const both = (props: Props) =>
  serverBoth(reactInfo(props), () => vueInfo(props));

/** A host with room for the information beside the map, or none. */
let room = 0;
const roomFor = (width: number) => {
  room = width;
  // jsdom computes no font size of its own; the threshold is in both.
  document.documentElement.style.fontSize = "16px";
  window.innerWidth = width || 1024;
  window.dispatchEvent(new Event("resize"));
};
Object.defineProperty(HTMLElement.prototype, "clientWidth", {
  configurable: true,
  get: () => room,
});
const WIDE = 1200;
/** An upright tablet, where the map beside it keeps 450. */
const TABLET = 834;
const NARROW = 390;

/**
 * The information at `width`, held by an owner that takes each ask, through
 * `steps`, which may set the owner's props; focus is read after each.
 */
async function info(
  width: number,
  props: Props,
  steps: (app: { set: (next: Props) => void }) => Step[],
) {
  const app = shared<Props>({ open: false, available: true, ...props });
  const focus: string[][] = [];
  const ask = (on: Listen) => (open: boolean) => {
    on("update:open")(open);
    app.set({ open });
  };
  const read = () => void focus.at(-1)!.push(focused());
  const heard = await run(
    {
      react: (on) => () =>
        reactInfo({ content, ...app.useReact(), onOpenChange: ask(on) }),
      vue: (on) => () =>
        vueInfo({ content, ...app.vue(), onOpenChange: ask(on) }),
    },
    // Each step, then where it left focus once the page is still.
    steps(app).flatMap((step) => [step, read]),
    () => {
      roomFor(width);
      app.reset();
      focus.push([]);
    },
  );
  return { ...heard, focus: { react: focus[0], vue: focus[1] } };
}

const open = async () => {
  const control = button("Information")!;
  control.focus();
  await press(control);
};
const pressOn = (name: string) => () => press(button(name)!);
const escape = () => {
  key(document.activeElement ?? document.body, "Escape");
};

describe("KozmosMapInfo hands its button to the shell inside it", () => {
  beforeEach(() => void vi.stubGlobal("ResizeObserver", FakeResizeObserver));
  /** Round a shell, with Exit building in its top end corner or none. */
  const reactShell = ({ exit, ...props }: Props) =>
    e(
      KozmosReact.MapInfo,
      {
        ...(props as unknown as KozmosReact.MapInfoProps),
        triggerPlacement: "shell",
      },
      e(KozmosReact.AdaptiveMapShell, {
        map: e("div"),
        controlsTopEnd: exit
          ? e("button", { type: "button" }, "Exit Main Mall")
          : undefined,
      }),
    );
  const vueShell = ({ exit, onOpenChange, ...props }: Props): VNode =>
    h(
      KozmosMapInfo,
      {
        ...(props as { open: boolean; content: typeof content }),
        triggerPlacement: "shell",
        "onUpdate:open": onOpenChange as (open: boolean) => void,
      },
      () =>
        h(
          KozmosAdaptiveMapShell,
          {},
          {
            map: () => [h("div")],
            ...(exit
              ? {
                  controlsTopEnd: () => [
                    h("button", { type: "button" }, "Exit Main Mall"),
                  ],
                }
              : {}),
          },
        ),
    );
  const corner = () =>
    [
      ...document.querySelectorAll<HTMLElement>(
        '[aria-label="Map top corner controls"] button',
      ),
    ].map((each) => each.getAttribute("aria-label") ?? each.textContent);

  it.each([true, false])(
    "last in its top end corner, with Exit building there: %s",
    async (exit) => {
      const app = shared<Props>({ open: false, available: true, exit });
      const seen: unknown[][] = [];
      const read = () =>
        void seen
          .at(-1)!
          .push([
            corner(),
            document.querySelector(".kozmos-map-info-trigger") === null,
            focused(),
          ]);
      const ask = (on: Listen) => (open: boolean) => {
        on("update:open")(open);
        app.set({ open });
      };
      const { react, vue } = await run(
        {
          react: (on) => () =>
            reactShell({ content, ...app.useReact(), onOpenChange: ask(on) }),
          vue: (on) => () =>
            vueShell({ content, ...app.vue(), onOpenChange: ask(on) }),
        },
        [
          read,
          open,
          read,
          pressOn("Close information"),
          read,
          () => app.set({ available: false }),
          read,
        ],
        () => {
          roomFor(WIDE);
          app.reset();
          seen.push([]);
        },
      );
      const there = exit ? ["Exit Main Mall"] : [];
      expect(seen[0]!.map((each) => (each as unknown[])[0])).toEqual([
        [...there, "Information"],
        [...there, "Information"],
        [...there, "Information"],
        there,
      ]);
      expect((seen[0]![2] as unknown[])[2]).toBe("Information");
      expect(seen[1]).toEqual(seen[0]);
      expect(vue.calls).toEqual(react.calls);
      expect(vue.pages).toEqual(react.pages);
    },
    STEPS_TIMEOUT,
  );
});

describe("KozmosMapInfo draws what React's MapInfo draws", () => {
  const drawings: Record<string, Props> = {
    "draws what React's MapInfo draws, closed": { open: false },
    "draws the map and its control on the server, open: a portal draws nothing there":
      { open: true },
    "leaves the control out when it is not available, open or not": {
      open: true,
      available: false,
    },
    "takes the control's words, a class and a style on its host": {
      open: false,
      triggerLabel: "Karteninformation",
      className: "h-[40rem]",
      style: { width: "100%" },
    },
  };
  for (const [name, props] of Object.entries(drawings))
    it(name, async () => {
      const { react, vue } = await both({
        content,
        onOpenChange: noop,
        ...props,
      });
      expect(react).toContain("On the map");
      expect(vue).toBe(react);
    });
});

describe("KozmosMapInfo does what React's does", () => {
  useOverlayPage();
  afterEach(() => roomFor(0));

  it("hands its host to a ref, as React's does, open or closed", async () => {
    const hosts: Element[] = [];
    let host: Element | undefined;
    // Vue calls a function ref again at each patch, with the same element.
    const take = (node: unknown) => {
      const element = (node as { $el?: Element } | null)?.$el ?? node;
      if (element) host = element as Element;
    };
    for (const open of [false, true]) {
      await mountReact(
        reactInfo({ content, open, onOpenChange: noop, ref: take }),
      );
      hosts.push(host!);
      await mountVue(() =>
        vueInfo({ content, open, onOpenChange: noop, ref: take }),
      );
      hosts.push(host!);
    }
    expect(hosts.map((each) => each.className)).toEqual(
      Array(4).fill("kozmos-map-info-host"),
    );
  });

  for (const [where, width] of [
    ["over the map", NARROW],
    ["beside the map", WIDE],
    ["beside an upright tablet's map", TABLET],
  ] as const) {
    it(
      `${where}: opens from its control onto its close button, and gives focus back: update:open fires as React's onOpenChange`,
      async () => {
        const drawn: string[] = [];
        const { react, vue, focus } = await info(
          width,
          { id: "about", brand: "Northfield" },
          () => [
            open,
            () => void drawn.push(body()),
            pressOn("Close information"),
          ],
        );
        expect(react.calls).toEqual([
          ["update:open", true],
          ["update:open", false],
        ]);
        expect(drawn[0]).toContain(
          `data-presentation="${width === NARROW ? "full-screen" : "side"}"`,
        );
        expect(drawn[0].includes('aria-modal="true"')).toBe(width === NARROW);
        expect(drawn[0]).toContain("Northfield");
        expect(focus.react).toEqual([
          "Close information",
          "Close information",
          "Information",
        ]);
        expect(focus.vue).toEqual(focus.react);
        expect(vue.calls).toEqual(react.calls);
        expect(vue.pages).toEqual(react.pages);
        expect(vue.events).toEqual(react.events);
      },
      STEPS_TIMEOUT,
    );

    it(
      `${where}: Escape inside it closes it`,
      async () => {
        const { react, vue, focus } = await info(width, {}, () => [
          open,
          escape,
        ]);
        expect(react.calls.at(-1)).toEqual(["update:open", false]);
        expect(focus.react.at(-1)).toBe("Information");
        expect(focus.vue).toEqual(focus.react);
        expect(vue.calls).toEqual(react.calls);
        expect(vue.pages).toEqual(react.pages);
      },
      STEPS_TIMEOUT,
    );
  }

  it(
    "beside the map, a press on it and an Escape typed there leave the information open, and focus where it is",
    async () => {
      const { react, vue, focus } = await info(WIDE, {}, () => [
        open,
        pressOn("On the map"),
        escape,
        pressOn("Close information"),
      ]);
      expect(react.calls).toEqual([
        ["update:open", true],
        ["update:open", false],
      ]);
      expect(focus.react).toEqual([
        "Close information",
        "On the map",
        "On the map",
        "Information",
      ]);
      expect(focus.vue).toEqual(focus.react);
      expect(vue.calls).toEqual(react.calls);
      expect(vue.pages).toEqual(react.pages);
    },
    STEPS_TIMEOUT,
  );

  it(
    "beside the map, focus the visitor moved to it stays there when the product closes the information",
    async () => {
      const { react, vue, focus } = await info(WIDE, {}, (app) => [
        open,
        pressOn("On the map"),
        () => app.set({ open: false }),
      ]);
      expect(react.calls).toEqual([["update:open", true]]);
      expect(focus.react.at(-1)).toBe("On the map");
      expect(focus.vue).toEqual(focus.react);
      expect(vue.pages).toEqual(react.pages);
    },
    STEPS_TIMEOUT,
  );

  it(
    "over the map, a press outside it closes it",
    async () => {
      const { react, vue, focus } = await info(NARROW, {}, () => [
        open,
        () => press(document.querySelector(".kozmos-map-info-backdrop")!),
      ]);
      expect(react.calls.at(-1)).toEqual(["update:open", false]);
      expect(focus.react.at(-1)).toBe("Information");
      expect(focus.vue).toEqual(focus.react);
      expect(vue.calls).toEqual(react.calls);
      expect(vue.pages).toEqual(react.pages);
    },
    STEPS_TIMEOUT,
  );

  it(
    "on a kiosk, at the map's end, it is modal over a dimmed map, and a press on that closes it",
    async () => {
      // jsdom zooms nothing: the kiosk's own size is set as a browser reads it.
      Object.defineProperty(HTMLElement.prototype, "currentCSSZoom", {
        configurable: true,
        get: () => 1.8,
      });
      try {
        const drawn: string[] = [];
        const { react, vue, focus } = await info(
          1920,
          { extra: "Take it with you" },
          () => [
            open,
            () => void drawn.push(body()),
            () => press(document.querySelector(".kozmos-map-info-backdrop")!),
          ],
        );
        for (const each of drawn) {
          expect(each).toContain('data-presentation="side"');
          expect(each).toContain('aria-modal="true"');
          expect(each).toContain("Take it with you");
        }
        expect(drawn).toHaveLength(2);
        expect(react.calls).toEqual([
          ["update:open", true],
          ["update:open", false],
        ]);
        expect(focus.react.at(-1)).toBe("Information");
        expect(focus.vue).toEqual(focus.react);
        expect(vue.calls).toEqual(react.calls);
        expect(vue.pages).toEqual(react.pages);
      } finally {
        delete (HTMLElement.prototype as { currentCSSZoom?: number })
          .currentCSSZoom;
      }
    },
    STEPS_TIMEOUT,
  );

  it(
    "changes from beside the map to over it while it is open, keeping the map, the question and the owner's open",
    async () => {
      const maps: Element[] = [];
      const answers: boolean[] = [];
      const see = () => {
        maps.push(button("On the map")!);
        answers.push(
          document.body.textContent!.includes("Open the floor selector"),
        );
      };
      const { react, vue, focus } = await info(WIDE, {}, () => [
        open,
        pressOn("How do I change floors?"),
        see,
        () => roomFor(NARROW),
        see,
        () => roomFor(WIDE),
        see,
      ]);
      expect(answers).toEqual([true, true, true, true, true, true]);
      expect(
        [6, 10, 14].map(
          (page) =>
            /class="kozmos-map-info-dialog"[^>]* data-presentation="([^"]*)"/.exec(
              react.pages[page],
            )?.[1],
        ),
      ).toEqual(["side", "full-screen", "side"]);
      for (const drawn of [maps.slice(0, 3), maps.slice(3)])
        expect(drawn.every((map) => map === drawn[0])).toBe(true);
      expect(react.calls).toEqual([["update:open", true]]);
      expect(vue.calls).toEqual(react.calls);
      expect(focus.vue).toEqual(focus.react);
      // React leaves an emptied `style` on the pane; Vue takes it off.
      const pages = (heard: typeof react) =>
        heard.pages.map((page) => page.replace(/ style(?=[ >])/g, ""));
      expect(pages(vue)).toEqual(pages(react));
    },
    STEPS_TIMEOUT,
  );

  it(
    "keeps the open question from one opening to the next",
    async () => {
      const { react, vue } = await info(NARROW, {}, () => [
        open,
        pressOn("How do I change floors?"),
        pressOn("Close information"),
        open,
      ]);
      expect(react.pages.at(-1)).toContain("Open the floor selector");
      expect(vue.pages).toEqual(react.pages);
    },
    STEPS_TIMEOUT,
  );

  it(
    "hands the panel its words, and names the dialog by its title, not the region in it too",
    async () => {
      const { react, vue } = await info(
        NARROW,
        {
          closeLabel: "Schließen",
          faqLabel: "Fragen",
          copyrightLabel: "Urheberrecht",
          brand: "Northfield",
        },
        () => [open],
      );
      const opened = react.pages.at(-1)!;
      for (const words of ["Schließen", "Fragen", "Urheberrecht", "Northfield"])
        expect(opened).toContain(words);
      expect(document.querySelector("section")).not.toBeNull();
      expect(document.querySelector("section[aria-labelledby]")).toBeNull();
      expect(vue.pages).toEqual(react.pages);
    },
    STEPS_TIMEOUT,
  );

  it(
    "takes its control and the information away when it is not available, and leaves the map, focused if focus was inside",
    async () => {
      const { react, vue, focus } = await info(WIDE, {}, (app) => [
        open,
        () => app.set({ available: false }),
        () => app.set({ available: true, open: false }),
      ]);
      expect(react.pages[3]).not.toContain("kozmos-map-info-trigger");
      expect(react.pages[3]).not.toContain('role="dialog"');
      expect(react.pages[3]).toContain("On the map");
      expect(focus.vue).toEqual(focus.react);
      expect(vue.calls).toEqual(react.calls);
      expect(vue.pages).toEqual(react.pages);
    },
    STEPS_TIMEOUT,
  );

  it(
    "asks and waits: an owner that refuses keeps it as it was",
    async () => {
      const heard = await run(
        {
          react: (on) => () =>
            reactInfo({
              content,
              open: true,
              onOpenChange: on("update:open"),
            }),
          vue: (on) => () =>
            vueInfo({ content, open: true, onOpenChange: on("update:open") }),
        },
        [pressOn("Close information"), escape],
        () => roomFor(NARROW),
      );
      expect(heard.react.calls).toEqual([
        ["update:open", false],
        ["update:open", false],
      ]);
      expect(heard.react.pages.at(-1)).toContain('role="dialog"');
      expect(heard.vue.calls).toEqual(heard.react.calls);
      expect(heard.vue.pages).toEqual(heard.react.pages);
    },
    STEPS_TIMEOUT,
  );
});
