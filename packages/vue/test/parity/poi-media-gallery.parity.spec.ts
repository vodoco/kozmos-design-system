// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref } from "vue";
import { KozmosPOIMediaGallery, KozmosThemeProvider } from "../../src/index";
import { e, key, serverBoth, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { $, buttonNamed, run, shared, type Step } from "./poi-results";

/**
 * What the stories parity check cannot draw from React's args, drawn in
 * both on the server: React's Default, whose meta's position words and
 * index listener the reader cannot read. Then each state React's tests
 * draw (POIMediaGallery.test.tsx): an index held to the photos there are,
 * the buttons' group named from the gallery's label or the product's
 * words, one photo with no buttons, none with nothing drawn, and right to
 * left. Then, mounted, on a strip laid out as a browser lays it (wave S4's
 * risks): the keys in the reading direction and only on the strip, the
 * buttons, a scroll that lands on a photo, a held index that only asks
 * (`v-model:activeIndex`, as the bridge bound it), the strip lined up again
 * when the parent refuses or the photos change, a photo that fails and one
 * that replaces it, and the count said politely.
 */
type Props = Record<string, unknown>;
const image = (label: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" fill="${color}"/><text x="320" y="240" text-anchor="middle" dominant-baseline="middle" font-family="system-ui" font-size="28" fill="#17191c">${label}</text></svg>`,
  )}`;
const storyMedia = [
  { id: "entrance", src: image("Entrance", "#dff3ef"), alt: "Main entrance" },
  { id: "counter", src: image("Counter", "#f4e6ff"), alt: "Service counter" },
];
const media = [
  { id: "one", src: "/one.jpg", alt: "Shop entrance" },
  { id: "two", src: "/two.jpg", alt: "Accessible service counter" },
  { id: "three", src: "/three.jpg", alt: "Seating" },
];
const positionLabel = (current: number, total: number) =>
  `Image ${current} of ${total}`;

/** The gallery in both: `className` is Vue's `class`. */
const gallery = ({ className, ...props }: Props) =>
  serverBoth(
    e(KozmosReact.POIMediaGallery, {
      positionLabel,
      ...props,
      className,
    } as KozmosReact.POIMediaGalleryProps),
    () =>
      h(KozmosPOIMediaGallery, {
        positionLabel,
        ...(props as never),
        class: className,
      }),
  );

describe("KozmosPOIMediaGallery draws what React's POIMediaGallery draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await gallery({
      className: "w-full max-w-[26rem]",
      label: "Place photos",
      media: storyMedia,
      onActiveIndexChange: () => {},
    });
    expect(react).toContain('"Image 1 of 2"');
    expect(react).toContain('aria-label="Place photos controls"');
    expect(vue).toBe(react);
  });
});

describe("KozmosPOIMediaGallery draws each state as React's does", () => {
  const drawn = async (props: Props) => {
    const { react, vue } = await gallery({ label: "Photos", media, ...props });
    expect(vue).toBe(react);
    return react;
  };

  it("holds an index to the photos there are", async () => {
    for (const activeIndex of [NaN, Infinity, -2, 1.8, 100, 2])
      await drawn({ activeIndex });
    for (const defaultActiveIndex of [1, 7, -1])
      await drawn({ defaultActiveIndex });
  });

  it("names the buttons' group from its label, or in the product's words", async () => {
    expect(await drawn({ label: "Burger King photos" })).toContain(
      'aria-label="Burger King photos controls"',
    );
    await drawn({
      controlsLabel: "Actions des photos",
      previousLabel: "Précédente",
      nextLabel: "Suivante",
      unavailableLabel: "Image indisponible",
    });
  });

  it("draws one photo without buttons, and nothing without photos", async () => {
    expect(await drawn({ media: [media[0]] })).not.toContain("<button");
    const { react, vue } = await serverBoth(
      e(KozmosReact.POIMediaGallery, {
        label: "Photos",
        media: [],
        positionLabel,
      }),
      () =>
        h(KozmosPOIMediaGallery, { label: "Photos", media: [], positionLabel }),
    );
    expect(react).not.toContain("<section");
    expect(vue).toBe(react);
  });

  it("draws right to left", async () => {
    const { react, vue } = await serverBoth(
      e(
        KozmosReact.ThemeProvider,
        { dir: "rtl" },
        e(KozmosReact.POIMediaGallery, { label: "صور", media, positionLabel }),
      ),
      () =>
        h(KozmosThemeProvider, { dir: "rtl" }, () => [
          h(KozmosPOIMediaGallery, { label: "صور", media, positionLabel }),
        ]),
    );
    expect(vue).toBe(react);
  });
});

// --------------------------------------------------------------------------
// Mounted, on a strip laid out by prototype: a 200px view, each photo 200px
// wide, side by side, moved by what scrolls it.
// --------------------------------------------------------------------------

describe("KozmosPOIMediaGallery does what React's POIMediaGallery does", () => {
  useOverlayPage();
  /** How far the strip has scrolled, and each scroll it was asked for. */
  let offset = 0;
  let asked: number[] = [];
  let restore: (() => void)[] = [];
  const isStrip = (node: Element | null) =>
    !!node?.classList.contains("kozmos-poi-gallery-list");
  const layOut = () => {
    const original = HTMLElement.prototype.scrollBy;
    HTMLElement.prototype.scrollBy = function (this: HTMLElement, options) {
      if (!isStrip(this)) return;
      const left = (options as ScrollToOptions).left ?? 0;
      asked.push(left);
      offset += left;
    } as typeof original;
    const spy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        if (isStrip(this)) return new DOMRect(0, 0, 200, 100);
        if (isStrip(this.parentElement)) {
          const index = [...this.parentElement!.children].indexOf(this);
          return new DOMRect(index * 200 - offset, 0, 200, 100);
        }
        return new DOMRect(0, 0, 0, 0);
      });
    restore.push(() => {
      HTMLElement.prototype.scrollBy = original;
      spy.mockRestore();
    });
  };
  afterEach(() => {
    for (const undo of restore) undo();
    restore = [];
  });
  const strip = () => $("ul.kozmos-poi-gallery-list");
  const shown = () => document.querySelector("p[aria-live]")?.textContent ?? "";
  /** A finger's scroll: the strip moved, then its scroll event. */
  const scrollTo = (left: number) => () => {
    offset = left;
    strip().dispatchEvent(new Event("scroll"));
  };
  const press = (name: string) => () => buttonNamed(name).click();
  const keyOn = (name: string) => () => void key(strip(), name);

  /**
   * The gallery in both from the state each step sets, with an index
   * listener; what it said and was asked to scroll after each step.
   */
  const gallery = async (
    initial: Props,
    steps: (Props | Step)[],
    listening = true,
  ) => {
    const state = shared<Props>(initial);
    const seen: string[] = [];
    const mark = () => void seen.push(`${shown()} ${JSON.stringify(asked)}`);
    const { react, vue } = await run(
      {
        react: (on) =>
          function Gallery() {
            const props = state.useReact();
            return e(KozmosReact.POIMediaGallery, {
              label: "Photos",
              media,
              positionLabel,
              onActiveIndexChange: listening
                ? on("update:activeIndex")
                : undefined,
              ...props,
            } as KozmosReact.POIMediaGalleryProps);
          },
        vue: (on) => () =>
          h(KozmosPOIMediaGallery, {
            label: "Photos",
            media,
            positionLabel,
            "onUpdate:activeIndex": listening
              ? on("update:activeIndex")
              : undefined,
            ...(state.vue() as never),
          }),
      },
      [
        mark,
        ...steps.flatMap((step) => [
          typeof step === "function" ? step : () => state.set(step),
          mark,
        ]),
      ],
      () => {
        state.reset();
        offset = 0;
        asked = [];
      },
    );
    const half = seen.length / 2;
    return {
      react: { ...react, seen: seen.slice(0, half) },
      vue: { ...vue, seen: seen.slice(half) },
    };
  };

  it(
    "steps by the arrows, Home and End on the strip, lining it up, and tells each change",
    { timeout: STEPS_TIMEOUT },
    async () => {
      layOut();
      const { react, vue } = await gallery({}, [
        keyOn("End"),
        keyOn("Home"),
        keyOn("ArrowRight"),
        keyOn("ArrowRight"),
        keyOn("ArrowRight"),
        keyOn("ArrowLeft"),
        // Pressed on the first photo already shown: lined up, nothing told.
        keyOn("Home"),
        keyOn("Home"),
      ]);
      expect(react.calls).toEqual(
        [2, 0, 1, 2, 1, 0].map((index) => ["update:activeIndex", index]),
      );
      expect(react.seen.at(-1)).toMatch(/^Image 1 of 3/);
      expect(vue).toEqual(react);
    },
  );

  it(
    "leaves a key with a modifier, or one pressed inside the strip, alone, and steps back with ArrowRight right to left",
    { timeout: STEPS_TIMEOUT },
    async () => {
      layOut();
      const modified = () => {
        strip().dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "End",
            shiftKey: true,
            bubbles: true,
            cancelable: true,
          }),
        );
      };
      const inside = () => void key($("ul.kozmos-poi-gallery-list li"), "End");
      const rtl = () => strip().closest("section")!.setAttribute("dir", "rtl");
      const { react, vue } = await gallery({ defaultActiveIndex: 1 }, [
        modified,
        inside,
        () => {
          rtl();
          strip().style.direction = "rtl";
        },
        keyOn("ArrowRight"),
        keyOn("ArrowLeft"),
      ]);
      expect(react.calls).toEqual([
        ["update:activeIndex", 0],
        ["update:activeIndex", 1],
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "pages with its buttons, each disabled at its end",
    { timeout: STEPS_TIMEOUT },
    async () => {
      layOut();
      const disabled = () =>
        ["Previous image", "Next image"]
          .map((name) => (buttonNamed(name).disabled ? "off" : "on"))
          .join(" ");
      const states: string[] = [];
      const read = () => void states.push(disabled());
      const { react, vue } = await gallery({}, [
        read,
        press("Next image"),
        press("Next image"),
        read,
        press("Next image"),
        press("Previous image"),
        read,
      ]);
      expect(states).toEqual([
        "off on",
        "on off",
        "on on",
        "off on",
        "on off",
        "on on",
      ]);
      expect(react.calls.map(([, index]) => index)).toEqual([1, 2, 1]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "follows a finger's scroll without fighting it, and tells it once",
    { timeout: STEPS_TIMEOUT },
    async () => {
      layOut();
      const { react, vue } = await gallery({}, [
        scrollTo(200),
        scrollTo(400),
        scrollTo(390),
      ]);
      expect(react.calls).toEqual([
        ["update:activeIndex", 1],
        ["update:activeIndex", 2],
      ]);
      // Nothing was asked to scroll: the finger did it.
      expect(react.seen.at(-1)).toBe("Image 3 of 3 []");
      expect(vue).toEqual(react);
    },
  );

  it(
    "only asks while its index is held, and lines up again each time the parent refuses",
    { timeout: STEPS_TIMEOUT },
    async () => {
      layOut();
      const { react, vue } = await gallery({ activeIndex: 0 }, [
        keyOn("End"),
        scrollTo(200),
        scrollTo(200),
        { activeIndex: 1 },
        press("Next image"),
      ]);
      expect(react.calls).toEqual(
        [2, 1, 1, 2].map((index) => ["update:activeIndex", index]),
      );
      expect(react.seen).toEqual([
        "Image 1 of 3 []",
        "Image 1 of 3 []",
        // Refused, the strip goes back to the first photo.
        "Image 1 of 3 [-200]",
        "Image 1 of 3 [-200,-200]",
        "Image 2 of 3 [-200,-200,200]",
        "Image 2 of 3 [-200,-200,200]",
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "holds v-model:activeIndex as a template binds it, unset showing defaultActiveIndex, as the bridge did",
    { timeout: STEPS_TIMEOUT },
    async () => {
      layOut();
      const index = ref<number>();
      const { react, vue } = await run(
        {
          // React's part as the bridge drove it: controlled, at
          // defaultActiveIndex while the model is unset.
          react: () =>
            function Bound() {
              const [active, setActive] = React.useState<number>();
              return e(KozmosReact.POIMediaGallery, {
                label: "Photos",
                media,
                positionLabel,
                defaultActiveIndex: 2,
                activeIndex: active ?? 2,
                onActiveIndexChange: setActive,
              });
            },
          vue: () => () =>
            h(KozmosPOIMediaGallery, {
              label: "Photos",
              media,
              positionLabel,
              defaultActiveIndex: 2,
              activeIndex: index.value,
              "onUpdate:activeIndex": (next: number) => {
                index.value = next;
              },
            }),
        },
        [press("Previous image"), keyOn("Home")],
        () => {
          index.value = undefined;
          offset = 0;
          asked = [];
        },
      );
      expect(react.pages[0]).toContain('"Image 3 of 3"');
      expect(vue).toEqual(react);
      expect(index.value).toBe(0);
    },
  );

  it(
    "stays at defaultActiveIndex while a bound model is unset and its parent refuses, as the bridge did",
    { timeout: STEPS_TIMEOUT },
    async () => {
      layOut();
      const { react, vue } = await run(
        {
          // The bridge gave React's part defaultActiveIndex while the
          // model was unset, and held it there.
          react: (on) => () =>
            e(KozmosReact.POIMediaGallery, {
              label: "Photos",
              media,
              positionLabel,
              defaultActiveIndex: 1,
              activeIndex: 1,
              onActiveIndexChange: on("update:activeIndex"),
            }),
          vue: (on) => () =>
            h(KozmosPOIMediaGallery, {
              label: "Photos",
              media,
              positionLabel,
              defaultActiveIndex: 1,
              activeIndex: undefined,
              "onUpdate:activeIndex": on("update:activeIndex"),
            }),
        },
        [press("Next image"), keyOn("Home")],
        () => {
          offset = 0;
          asked = [];
        },
      );
      expect(react.calls).toEqual([
        ["update:activeIndex", 2],
        ["update:activeIndex", 0],
      ]);
      expect(react.pages.at(-1)).toContain('"Image 2 of 3"');
      expect(vue).toEqual(react);
    },
  );

  it("keeps its own index with no model, from defaultActiveIndex", async () => {
    layOut();
    const { react, vue } = await gallery(
      { defaultActiveIndex: 1 },
      [press("Next image"), keyOn("Home")],
      false,
    );
    expect(react.seen.map((line) => line.slice(0, 12))).toEqual([
      "Image 2 of 3",
      "Image 3 of 3",
      "Image 1 of 3",
    ]);
    expect(vue).toEqual(react);
  });

  it(
    "holds the photo shown to the photos left when they shrink or empty, and lines up for new ones",
    { timeout: STEPS_TIMEOUT },
    async () => {
      layOut();
      const { react, vue } = await gallery({ defaultActiveIndex: 1 }, [
        { media: [media[0]] },
        { media },
        { media: [] },
        { media },
        { media: [media[2], media[1], media[0]] },
      ]);
      expect(react.seen.map((line) => line.split(" [")[0])).toEqual([
        "Image 2 of 3",
        "Image 1 of 1",
        "Image 1 of 3",
        "",
        "Image 1 of 3",
        "Image 1 of 3",
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "says a photo that fails is unavailable, named for what it showed, and tries a new source afresh",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const fail = (alt: string) => () =>
        void $(`img[alt="${alt}"]`).dispatchEvent(new Event("error"));
      const { react, vue } = await gallery(
        {
          unavailableLabel: "Photo unavailable",
          media: [media[0], { ...media[1], alt: "" }],
        },
        [
          fail("Shop entrance"),
          fail(""),
          {
            media: [
              { ...media[0], src: "/replacement.jpg" },
              { ...media[1], alt: "" },
            ],
          },
        ],
      );
      // The page after each step, between the marks' reads.
      const [, , named, , unnamed, , replaced] = react.pages;
      expect(named).toContain('aria-label="Shop entrance: Photo unavailable"');
      expect(unnamed).toContain('aria-label="Photo unavailable"');
      expect(replaced).toContain('src="/replacement.jpg"');
      expect(replaced).toContain('aria-label="Photo unavailable"');
      expect(vue).toEqual(react);
    },
  );
});
