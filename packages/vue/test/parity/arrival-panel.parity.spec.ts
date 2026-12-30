// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h, type VNode } from "vue";
import { KozmosArrivalPanel } from "../../src/index";
import { e, focused, serverBoth, useOverlayPage } from "./overlays";
import { $, buttonNamed, run, shared } from "./poi-results";

/**
 * What the stories parity check cannot draw from React's args (its meta's
 * callback, and the stories that build on another's args), and what React's
 * tests ask (ArrivalPanel.test.tsx and NavigationActions.test.tsx): only the
 * actual figures it is given, Done as the product's to answer and refused
 * while pending, never a form's submit, no announcement and no focus taken,
 * and the destination's photo, which gives way to a mark when it fails.
 */
type Props = Record<string, unknown>;

const base: Props = {
  destination: "Northfield Bakery",
  locationText: "Level 2 · Terminal 2",
};
const metrics: Props = {
  ...base,
  actualDurationText: "6 min",
  actualDistanceText: "202 m",
};
const noop = () => {};
const PHOTO = "/gate-4.png";

const reactPanel = (props: Props) =>
  e(KozmosReact.ArrivalPanel, { onDone: noop, ...props } as never);
const vuePanel = (props: Props): VNode =>
  h(KozmosArrivalPanel, { onDone: noop, ...props } as never);
const both = (props: Props) =>
  serverBoth(reactPanel(props), () => vuePanel(props));

describe("KozmosArrivalPanel draws what React's ArrivalPanel draws", () => {
  /** Each drawing, with how many figures it draws. */
  const drawings: Record<string, [Props, number]> = {
    "Hosted: is hosted, with no figure of its own making": [base, 0],
    "ActualMetrics: draws the figures it is given": [metrics, 2],
    "ZeroDuration: draws one alone, a zero too": [
      { ...base, actualDurationText: "0 min" },
      1,
    ],
    "Standalone: draws its own surface": [
      { ...metrics, presentation: "standalone" },
      2,
    ],
    "stands on glass where asked": [
      { ...metrics, presentation: "standalone", surface: "glass" },
      2,
    ],
    "Pending: its Done is refused while the product answers": [
      { ...metrics, pending: true },
      2,
    ],
    "LongDestination: with a message of the product's": [
      {
        destination:
          "International departures assistance and accessible transport meeting point",
        locationText: "Upper departures level · International Terminal East",
        message: "Your destination is on this level.",
      },
      0,
    ],
    "MissingImage: a photo, before it is known to be missing": [
      { ...base, destinationImage: "/missing-destination-photo.png" },
      0,
    ],
    "Arabic: takes every word of the product's": [
      {
        dir: "rtl",
        title: "لقد وصلت",
        destination: "نقطة المساعدة في صالة المغادرة",
        actualDurationText: "٦ دقائق",
        actualDistanceText: "٢٠٢ م",
        durationLabel: "وقت الرحلة",
        distanceLabel: "المسافة المقطوعة",
        doneLabel: "تم",
      },
      2,
    ],
    "takes the product's attributes": [
      { ...base, id: "arrived", "data-place": "bakery" },
      0,
    ],
  };
  for (const [name, [props, figures]] of Object.entries(drawings))
    it(name, async () => {
      const { react, vue } = await both(props);
      expect(react.split("<dt").length - 1).toBe(figures);
      expect(react).not.toContain("aria-live");
      expect(react).toContain(
        `data-presentation="${props.presentation ?? "hosted"}"`,
      );
      expect(vue).toBe(react);
    });
});

describe("KozmosArrivalPanel does what React's does", () => {
  useOverlayPage();
  afterEach(() => vi.restoreAllMocks());

  it("done fires as React's onDone, once, with focus not moved, and not at all while pending", async () => {
    const app = shared({ pending: false });
    const focus: string[] = [];
    const { react, vue } = await run(
      {
        react: (on) => () =>
          reactPanel({
            ...base,
            pending: app.useReact().pending,
            onDone: () => on("done")(),
          }),
        vue: (on) => () =>
          h(KozmosArrivalPanel, {
            destination: "Northfield Bakery",
            locationText: "Level 2 · Terminal 2",
            pending: app.vue().pending,
            onDone: on("done"),
          }),
      },
      [
        () => void focus.push(focused()),
        () => buttonNamed("Done").click(),
        () => app.set({ pending: true }),
        () => buttonNamed("Done").click(),
      ],
      app.reset,
    );
    expect(focus).toEqual(["the page", "the page"]);
    expect(react.calls).toEqual([["done"]]);
    expect(vue).toEqual(react);
  });

  it("never submits a form it is in", async () => {
    const { react, vue } = await run(
      {
        react: (on) => () =>
          e(
            "form",
            { onSubmit: on("submit") as never },
            reactPanel({ ...base, onDone: () => on("done")() }),
          ),
        vue: (on) => () =>
          h("form", { onSubmit: on("submit") }, [
            vuePanel({ ...base, onDone: on("done") }),
          ]),
      },
      [() => buttonNamed("Done").click()],
    );
    expect(react.calls).toEqual([["done"]]);
    expect(vue.calls).toEqual(react.calls);
  });

  it("draws a mark where the photo fails, and tries the next photo", async () => {
    const app = shared({ destinationImage: "/missing.png" });
    const { react, vue } = await run(
      {
        react: () => () => reactPanel({ ...base, ...app.useReact() }),
        vue: () => () => vuePanel({ ...base, ...app.vue() }),
      },
      [
        () => void $("img").dispatchEvent(new Event("error")),
        () => app.set({ destinationImage: PHOTO }),
      ],
      app.reset,
    );
    expect(react.pages.map((page) => page.includes("<img"))).toEqual([
      true,
      false,
      true,
    ]);
    expect(react.pages[1]).toContain('data-destination-media="fallback"');
    expect(vue.pages).toEqual(react.pages);
  });

  it("draws the mark for a photo that failed before the page could hear it", async () => {
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(
      true,
    );
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(
      0,
    );
    const props = { ...base, destinationImage: "/missing.png" };
    const { react, vue } = await run({
      react: () => () => reactPanel(props),
      vue: () => () => vuePanel(props),
    });
    expect(react.pages[0]).toContain('data-destination-media="fallback"');
    expect(vue.pages).toEqual(react.pages);
  });
});
