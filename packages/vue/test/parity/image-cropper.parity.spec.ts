// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as KozmosReact from "@kozmos-ds/react";
import { createApp, h, nextTick, ref, type App } from "vue";
import {
  KozmosButton,
  KozmosImageCropper,
  KozmosText,
  KozmosThemeProvider,
  type KozmosImageCropperCrop,
} from "../../src/index";
import { keyOn, standIns } from "./mounted-both";
import { normalizeHtml } from "./normalize-html";
import { STEPS_TIMEOUT } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element } from "./slotted";

/**
 * ImageCropper's stories, each in React's 320 px column (its meta's
 * decorator), drawn in both: Default, Landscape, CropResult, InADialog
 * (its trigger; the dialog itself is Dialog's, dialog.parity.spec.ts),
 * WithoutZoomControls and Disabled, and the edges React's tests cover
 * (ImageCropper.test.tsx) as rendered. Then mounted in both, a 1600 × 1200
 * image loaded: the starting frame handed to `imageLoad`, never `crop`;
 * the arrow keys' moves, physical in right to left too, and plus and minus
 * zooming about the middle, each said in the live region; the zoom
 * buttons, unavailable but focusable at the limits; the zoom Slider, in
 * percent and quiet; a drag and a pinch, said once let go; a frame given,
 * held to the ratio and the image; a controlled frame and a null one; a
 * new image framed anew; disabled; the product's words; and
 * `v-model:value` hearing exactly what `onCrop` hears, just before `crop`.
 */

const PICTURE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1600' height='1200'%3E%3C/svg%3E";
const story = { src: PICTURE, alt: "Acme Airports logo" };

const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const both = async (tree: Drawn, keepIds: string[] = []) => {
  const { react, vue } = await renderBoth(inTheme(tree), { keepIds });
  // React's hoisted image preload is taken off by normalize-html.ts.
  return { react, vue };
};
const cropper = (props: Record<string, unknown>): Drawn => {
  const { className, ...rest } = props;
  return {
    react: KozmosReact.ImageCropper,
    vue: KozmosImageCropper,
    props,
    vueProps: className === undefined ? rest : { ...rest, class: className },
  };
};
/** React's meta decorator: a 320 px column. */
const column = (...children: Drawn[]): Drawn => ({
  react: "div",
  vue: "div",
  props: { style: { maxInlineSize: 320 } },
  vueProps: { style: { maxInlineSize: "320px" } },
  children,
});

describe("KozmosImageCropper draws what React's ImageCropper draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await both(column(cropper(story)));
    expect(react).toContain('role="application"');
    expect(react).toContain("visibility:hidden");
    expect(vue).toBe(react);
  });

  it("Landscape: draws what React's story draws", async () => {
    const { react, vue } = await both(
      column(
        cropper({
          ...story,
          aspectRatio: 16 / 9,
          defaultValue: { x: 0.2, y: 0.2, width: 0.6, height: 0.45 },
        }),
      ),
    );
    expect(react).toContain("aspect-ratio:1.7777777777777777");
    expect(vue).toBe(react);
  });

  it("CropResult: draws what React's story draws", async () => {
    const { react, vue } = await both(
      column({
        ...element("div", { style: { display: "grid", gap: 12 } }),
        vueProps: { style: { display: "grid", gap: "12px" } },
        children: [
          cropper(story),
          {
            react: KozmosReact.Text,
            vue: KozmosText,
            props: { size: "sm", color: "muted" },
            children: ["Loading the image"],
          },
        ],
      }),
    );
    expect(react).toContain("Loading the image");
    expect(vue).toBe(react);
  });

  it("InADialog: draws what React's story draws, its dialog closed", async () => {
    const { react, vue } = await both(
      column({
        react: KozmosReact.Button,
        vue: KozmosButton,
        children: ["Frame the logo"],
      }),
    );
    expect(react).toContain("Frame the logo");
    expect(vue).toBe(react);
  });

  it("WithoutZoomControls: draws what React's story draws", async () => {
    const { react, vue } = await both(
      column(cropper({ ...story, showZoomControls: false })),
    );
    expect(react).not.toContain("image-cropper-zoom");
    expect(vue).toBe(react);
  });

  it("Disabled: draws what React's story draws", async () => {
    const { react, vue } = await both(
      column(cropper({ ...story, disabled: true })),
    );
    expect(react).toContain('tabindex="-1"');
    expect(vue).toBe(react);
  });

  it("draws what React's ImageCropper draws", async () => {
    const { react, vue } = await both(cropper(story));
    expect(vue).toBe(react);
  });

  it.each([
    ["its own ratio", { aspectRatio: 4 / 3 }],
    ["one zoom only", { maxZoom: 1 }],
    ["a zoom under one, as one", { maxZoom: 0.5 }],
    ["a frame given", { value: { x: 0, y: 0, width: 0.375, height: 0.5 } }],
    ["a null frame", { value: null }],
    [
      "the product's words",
      {
        label: "Logo çerçevesi",
        instructions: "Görseli sürükleyin.",
        zoomInLabel: "Yakınlaştır",
        zoomOutLabel: "Uzaklaştır",
        zoomLabel: "Yakınlık",
      },
    ],
    ["the caller's attributes", { id: "logo", "aria-busy": "true" }],
    ["an app's class", { className: "max-w-xs" }],
  ] as const)("%s", async (_name, props) => {
    const { react, vue } = await both(
      cropper({ ...story, ...(props as Record<string, unknown>) }),
      ["logo"],
    );
    expect(vue).toBe(react);
  });
});

describe(
  "KozmosImageCropper, mounted, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    let reactRoot: Root | undefined;
    let vueApp: App | undefined;
    (
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    const proto = HTMLImageElement.prototype;
    const rect = HTMLElement.prototype.getBoundingClientRect;
    let width = 1600;
    beforeEach(() => {
      standIns();
      width = 1600;
      // A 1600 × 1200 image, once it loads; the frame 320 × 240 at the origin.
      Object.defineProperty(proto, "naturalWidth", {
        configurable: true,
        get: () => width,
      });
      Object.defineProperty(proto, "naturalHeight", {
        configurable: true,
        get: () => 1200,
      });
      HTMLElement.prototype.getBoundingClientRect = function (
        this: HTMLElement,
      ) {
        return this.dataset.slot === "image-cropper-frame"
          ? DOMRect.fromRect({ x: 0, y: 0, width: 320, height: 180 })
          : rect.call(this);
      };
    });
    afterEach(() => {
      act(() => reactRoot?.unmount());
      vueApp?.unmount();
      reactRoot = undefined;
      vueApp = undefined;
      document.body.replaceChildren();
      delete (proto as { naturalWidth?: number }).naturalWidth;
      delete (proto as { naturalHeight?: number }).naturalHeight;
      HTMLElement.prototype.getBoundingClientRect = rect;
    });

    type Heard = {
      crop: unknown[][];
      model: unknown[][];
      loaded: unknown[][];
      order: string[];
    };
    const fresh = (): Heard => ({ crop: [], model: [], loaded: [], order: [] });

    /**
     * Both, uncontrolled unless `controlled`, when each holds its frame as
     * an app would: React's in state, Vue's in a ref given as `value`
     * (`v-model:value`). `refuse` holds it and never takes a change. `set`
     * gives each new props later.
     */
    async function drawBoth(
      props: Record<string, unknown>,
      {
        controlled = false,
        refuse = false,
        start = undefined as KozmosImageCropperCrop | null | undefined,
      } = {},
    ) {
      const heard = { react: fresh(), vue: fresh() };
      let setReact: (next: Record<string, unknown>) => void = () => {};
      function Owner() {
        const [value, setValue] = React.useState(start);
        const [extra, setExtra] = React.useState<Record<string, unknown>>({});
        setReact = (next) => setExtra((current) => ({ ...current, ...next }));
        return React.createElement(KozmosReact.ImageCropper, {
          ...props,
          ...(controlled ? { value } : {}),
          onCrop: (...args: unknown[]) => {
            heard.react.crop.push(args);
            heard.react.order.push("crop");
            if (controlled && !refuse)
              setValue(args[0] as KozmosImageCropperCrop);
          },
          onImageLoad: (...args: unknown[]) => heard.react.loaded.push(args),
          ...extra,
        } as never);
      }
      const reactHost = document.body.appendChild(
        document.createElement("div"),
      );
      reactRoot = createRoot(reactHost);
      await act(async () => reactRoot!.render(React.createElement(Owner)));
      const value = ref(start);
      const extra = ref<Record<string, unknown>>({});
      const vueHost = document.body.appendChild(document.createElement("div"));
      vueApp = createApp({
        render: () =>
          h(KozmosImageCropper, {
            ...props,
            ...(controlled ? { value: value.value } : {}),
            "onUpdate:value": (...args: unknown[]) => {
              heard.vue.model.push(args);
              heard.vue.order.push("update:value");
              if (controlled && !refuse)
                value.value = args[0] as KozmosImageCropperCrop;
            },
            onCrop: (...args: unknown[]) => {
              heard.vue.crop.push(args);
              heard.vue.order.push("crop");
            },
            onImageLoad: (...args: unknown[]) => heard.vue.loaded.push(args),
            ...extra.value,
          }),
      });
      vueApp.mount(vueHost);
      await nextTick();
      const hosts = {
        heard,
        reactHost,
        vueHost,
        set: async (next: Record<string, unknown>) => {
          await act(async () => setReact(next));
          extra.value = { ...extra.value, ...next };
          await nextTick();
        },
      };
      return hosts;
    }
    type Hosts = Awaited<ReturnType<typeof drawBoth>>;
    const inBoth = async (hosts: Hosts, fn: (root: HTMLElement) => void) => {
      await act(async () => fn(hosts.reactHost));
      fn(hosts.vueHost);
      await nextTick();
      await nextTick();
    };
    const frame = (root: HTMLElement) =>
      root.querySelector<HTMLElement>("[role=application]")!;
    const status = (root: HTMLElement) =>
      root.querySelector("[role=status]")!.textContent;
    const button = (root: HTMLElement, label: string) =>
      root.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
    const thumb = (root: HTMLElement) =>
      root.querySelector<HTMLElement>("[role=slider]");
    const load = (root: HTMLElement) =>
      frame(root).querySelector("img")!.dispatchEvent(new Event("load"));
    /**
     * What each draws that is the cropper's own: its frame and image, its
     * live region, its zoom buttons, and what its Slider says (whose
     * elements are Slider's, slider.parity.spec.ts).
     */
    const drawnOf = (root: HTMLElement) => {
      const slider = thumb(root);
      return {
        frame: normalizeHtml(frame(root).outerHTML),
        said: status(root),
        buttons: [...root.querySelectorAll("button")].map((b) =>
          normalizeHtml(b.outerHTML),
        ),
        slider: slider
          ? [
              "aria-label",
              "aria-valuemin",
              "aria-valuemax",
              "aria-valuenow",
              "aria-valuetext",
              "data-disabled",
            ].map((name) => slider.getAttribute(name))
          : null,
      };
    };
    const alike = (hosts: Hosts) =>
      expect(drawnOf(hosts.vueHost)).toEqual(drawnOf(hosts.reactHost));
    const heardAlike = (hosts: Hosts) => {
      expect(hosts.heard.vue.crop).toEqual(hosts.heard.react.crop);
      expect(hosts.heard.vue.loaded).toEqual(hosts.heard.react.loaded);
    };
    const pointer = (
      target: Element,
      type: string,
      init: { pointerId: number; clientX?: number; clientY?: number },
    ) => {
      const event = new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        button: 0,
        ...init,
      });
      Object.defineProperty(event, "pointerId", { value: init.pointerId });
      target.dispatchEvent(event);
    };
    const keys = async (hosts: Hosts, ...names: string[]) => {
      for (const key of names) {
        await inBoth(hosts, (root) => keyOn(frame(root), key));
        alike(hosts);
      }
    };

    it("is one named, described tab stop with a quiet live region, hidden until its image loads", async () => {
      const drawn = await drawBoth({ src: "logo.png", alt: "Pointr logo" });
      alike(drawn);
      expect(frame(drawn.vueHost).querySelector("img")!.style.visibility).toBe(
        "hidden",
      );
      expect(drawn.heard.react.loaded).toEqual([]);
      await inBoth(drawn, load);
      alike(drawn);
      // A square of 1200 in 1600: 0.75 wide and the whole height, centred.
      expect(drawn.heard.react.loaded).toEqual([
        [{ x: 0.125, y: 0, width: 0.75, height: 1 }],
      ]);
      expect(drawn.heard.react.crop).toEqual([]);
      expect(drawn.heard.vue.model).toEqual([]);
      heardAlike(drawn);
    });

    it("reads an image already loaded as it mounts", async () => {
      const complete = Object.getOwnPropertyDescriptor(proto, "complete");
      Object.defineProperty(proto, "complete", {
        configurable: true,
        get: () => true,
      });
      try {
        const drawn = await drawBoth({ src: "logo.png", alt: "" });
        alike(drawn);
        expect(drawn.heard.react.loaded.length).toBe(1);
        heardAlike(drawn);
      } finally {
        if (complete) Object.defineProperty(proto, "complete", complete);
        else delete (proto as { complete?: boolean }).complete;
      }
    });

    it("moves the frame by arrow keys and zooms by plus and minus, saying each change", async () => {
      const drawn = await drawBoth({
        src: "logo.png",
        alt: "",
        aspectRatio: 16 / 9,
      });
      await inBoth(drawn, load);
      await keys(drawn, "ArrowDown");
      expect(status(drawn.vueHost)).toBe(
        "Frame 0% from the left, 20% from the top, zoom 100%.",
      );
      // At the left edge already: it stays there, and says so.
      await keys(drawn, "ArrowLeft", "+", "ArrowRight", "-", "=", "_", "a");
      await keys(drawn, "ArrowUp", "ArrowUp", "ArrowUp");
      heardAlike(drawn);
      expect(drawn.heard.react.crop.length).toBe(9);
    });

    it("moves the frame left on ArrowLeft right to left too: an image does not mirror", async () => {
      const drawn = await drawBoth({ src: "logo.png", alt: "" });
      drawn.reactHost.setAttribute("dir", "rtl");
      drawn.vueHost.setAttribute("dir", "rtl");
      await inBoth(drawn, load);
      await keys(drawn, "ArrowLeft");
      expect(status(drawn.vueHost)).toBe(
        "Frame 5% from the left, 0% from the top, zoom 100%.",
      );
      heardAlike(drawn);
    });

    it("zooms with buttons between 1 and maxZoom, unavailable but focusable at the limits", async () => {
      const drawn = await drawBoth({ src: "logo.png", alt: "", maxZoom: 2 });
      await inBoth(drawn, load);
      alike(drawn);
      for (let i = 0; i < 5; i += 1) {
        await inBoth(drawn, (root) => button(root, "Zoom in").click());
        alike(drawn);
      }
      expect(
        button(drawn.vueHost, "Zoom in").getAttribute("aria-disabled"),
      ).toBe("true");
      expect(button(drawn.vueHost, "Zoom in").disabled).toBe(false);
      for (let i = 0; i < 5; i += 1) {
        await inBoth(drawn, (root) => button(root, "Zoom out").click());
        alike(drawn);
      }
      heardAlike(drawn);
    });

    it("has a zoom Slider in percent that zooms about the middle and leaves the live region to it", async () => {
      const drawn = await drawBoth({ src: "logo.png", alt: "" });
      await inBoth(drawn, load);
      alike(drawn);
      expect(drawnOf(drawn.vueHost).slider).toEqual([
        "Zoom",
        "100",
        "400",
        "100",
        "100%",
        null,
      ]);
      for (const key of ["PageUp", "ArrowRight", "End", "Home"]) {
        await inBoth(drawn, (root) => keyOn(thumb(root)!, key));
        alike(drawn);
      }
      expect(status(drawn.vueHost)).toBe("");
      expect(drawn.heard.react.crop.length).toBe(4);
      heardAlike(drawn);
    });

    it("can leave the zoom row out", async () => {
      const drawn = await drawBoth({
        src: "logo.png",
        alt: "",
        showZoomControls: false,
      });
      await inBoth(drawn, load);
      alike(drawn);
      expect(thumb(drawn.vueHost)).toBeNull();
      // One zoom (max-zoom 1) is drawn in the server render above: mounted,
      // jsdom's CSS parser refuses the NaN place a 100-to-100 Slider writes.
    });

    it("moves the frame when the image is dragged, and says where once it lets go", async () => {
      const drawn = await drawBoth({
        src: "logo.png",
        alt: "",
        aspectRatio: 16 / 9,
      });
      await inBoth(drawn, load);
      await inBoth(drawn, (root) =>
        pointer(frame(root), "pointerdown", {
          pointerId: 1,
          clientX: 100,
          clientY: 100,
        }),
      );
      await inBoth(drawn, (root) =>
        pointer(frame(root), "pointermove", {
          pointerId: 1,
          clientX: 100,
          clientY: 82,
        }),
      );
      alike(drawn);
      expect(status(drawn.vueHost)).toBe("");
      // A pointer the cropper never took moves nothing.
      await inBoth(drawn, (root) =>
        pointer(frame(root), "pointermove", {
          pointerId: 9,
          clientX: 0,
          clientY: 0,
        }),
      );
      await inBoth(drawn, (root) =>
        pointer(frame(root), "pointerup", { pointerId: 1 }),
      );
      alike(drawn);
      expect(status(drawn.vueHost)).toBe(
        "Frame 0% from the left, 20% from the top, zoom 100%.",
      );
      heardAlike(drawn);
    });

    it("zooms when two pointers pinch, a third is not taken, and a cancel ends it", async () => {
      const drawn = await drawBoth({ src: "logo.png", alt: "" });
      await inBoth(drawn, load);
      const at = (pointerId: number, clientX: number, type: string) =>
        inBoth(drawn, (root) =>
          pointer(frame(root), type, { pointerId, clientX, clientY: 100 }),
        );
      await at(1, 80, "pointerdown");
      await at(2, 120, "pointerdown");
      await at(3, 150, "pointerdown");
      await at(1, 60, "pointermove");
      await at(2, 140, "pointermove");
      alike(drawn);
      await at(3, 10, "pointermove");
      await at(1, 60, "pointerup");
      await at(2, 140, "pointercancel");
      alike(drawn);
      expect(status(drawn.vueHost)).toContain("zoom 200%");
      heardAlike(drawn);
    });

    it("opens on the frame it is given, held to the ratio and the image", async () => {
      const drawn = await drawBoth({
        src: "logo.png",
        alt: "",
        aspectRatio: 16 / 9,
        defaultValue: { x: 0.1, y: 0.2, width: 0.5, height: 0.375 },
      });
      await inBoth(drawn, load);
      alike(drawn);
      await keys(drawn, "ArrowUp");
      expect(status(drawn.vueHost)).toBe(
        "Frame 10% from the left, 16% from the top, zoom 200%.",
      );
      heardAlike(drawn);
    });

    it("follows a controlled frame, and draws it until its owner passes the new one", async () => {
      const drawn = await drawBoth(
        { src: "logo.png", alt: "" },
        {
          controlled: true,
          refuse: true,
          start: { x: 0, y: 0, width: 0.375, height: 0.5 },
        },
      );
      await inBoth(drawn, load);
      alike(drawn);
      await keys(drawn, "ArrowRight", "ArrowRight");
      expect(frame(drawn.vueHost).querySelector("img")!.style.left).toBe("0%");
      await drawn.set({
        value: { x: 0.0375, y: 0, width: 0.375, height: 0.5 },
      });
      alike(drawn);
      expect(frame(drawn.vueHost).querySelector("img")!.style.left).toBe(
        "-10%",
      );
      heardAlike(drawn);
    });

    it("frames the middle when a controlled frame is null, and again when it is null once more", async () => {
      const drawn = await drawBoth(
        { src: "logo.png", alt: "" },
        { controlled: true, start: null },
      );
      await inBoth(drawn, load);
      alike(drawn);
      await keys(drawn, "ArrowRight");
      expect(frame(drawn.vueHost).querySelector("img")!.style.left).toBe(
        "-26.6667%",
      );
      await drawn.set({ value: null });
      alike(drawn);
      expect(frame(drawn.vueHost).querySelector("img")!.style.left).toBe(
        "-16.6667%",
      );
      heardAlike(drawn);
    });

    it("v-model:value hears exactly what onCrop hears, just before crop", async () => {
      const drawn = await drawBoth(
        { src: "logo.png", alt: "" },
        { controlled: true, start: undefined },
      );
      await inBoth(drawn, load);
      await keys(drawn, "ArrowRight", "+");
      await inBoth(drawn, (root) => button(root, "Zoom out").click());
      alike(drawn);
      expect(drawn.heard.react.crop.length).toBe(3);
      expect(drawn.heard.vue.model).toEqual(drawn.heard.react.crop);
      expect(drawn.heard.vue.crop).toEqual(drawn.heard.react.crop);
      expect(drawn.heard.vue.order).toEqual([
        "update:value",
        "crop",
        "update:value",
        "crop",
        "update:value",
        "crop",
      ]);
    });

    it("re-frames an uncontrolled cropper when its ratio changes, at the same zoom about the same middle, and reports the new frame once (GAP-320, decision 287)", async () => {
      const drawn = await drawBoth({
        src: "logo.png",
        alt: "",
        aspectRatio: 1,
      });
      await inBoth(drawn, load);
      const drawnAt = () =>
        [drawn.reactHost, drawn.vueHost].map((root) => {
          const { width, height, left, top } =
            frame(root).querySelector("img")!.style;
          return `${width} × ${height} at ${left}, ${top}`;
        });
      // 1600 × 1200 at 1:1: the middle 0.75 × 1 of the image.
      expect(drawnAt()).toEqual([
        "133.3333% × 100% at -16.6667%, 0%",
        "133.3333% × 100% at -16.6667%, 0%",
      ]);
      await drawn.set({ aspectRatio: 16 / 9 });
      // At 16:9 the middle 1 × 0.75, drawn unstretched.
      expect(drawnAt()).toEqual([
        "100% × 133.3333% at 0%, -16.6667%",
        "100% × 133.3333% at 0%, -16.6667%",
      ]);
      alike(drawn);
      // The new frame is reported once (decision 287): the middle 1 × 0.75.
      const middle = { x: 0, y: 0.125, width: 1, height: 0.75 };
      expect([drawn.heard.react.crop, drawn.heard.vue.crop]).toEqual([
        [[middle]],
        [[middle]],
      ]);
      expect(drawn.heard.vue.model).toEqual([[middle]]);
      await drawn.set({ aspectRatio: 16 / 9 });
      expect(drawn.heard.vue.crop).toHaveLength(1);
      // Zoomed and moved, a new ratio keeps that zoom about that middle.
      await keys(drawn, "+", "ArrowRight");
      const before = drawn.heard.react.crop.length;
      await drawn.set({ aspectRatio: 1 });
      alike(drawn);
      expect(drawnAt()[1]).toMatch(/^166\.6667% × 125% at /);
      expect(drawn.heard.react.crop).toHaveLength(before + 1);
      heardAlike(drawn);
      expect(drawn.heard.vue.model).toEqual(drawn.heard.vue.crop);
    });

    it("tells a controlled cropper, once, the frame its value is held to on a new ratio (decision 287)", async () => {
      const drawn = await drawBoth(
        { src: "logo.png", alt: "", aspectRatio: 1 },
        { controlled: true, start: null },
      );
      await inBoth(drawn, load);
      expect(drawn.heard.react.crop).toEqual([]);
      expect(drawn.heard.vue.crop).toEqual([]);
      await drawn.set({ aspectRatio: 16 / 9 });
      const middle = { x: 0, y: 0.125, width: 1, height: 0.75 };
      expect([drawn.heard.react.crop, drawn.heard.vue.crop]).toEqual([
        [[middle]],
        [[middle]],
      ]);
      expect(drawn.heard.vue.order).toEqual(["update:value", "crop"]);
      await drawn.set({ aspectRatio: 16 / 9 });
      alike(drawn);
      expect(drawn.heard.react.crop).toHaveLength(1);
      heardAlike(drawn);
    });

    it("re-frames a controlled value on a new ratio as an uncontrolled frame is: the same zoom about the same middle (GAP-320)", async () => {
      // 1600 × 1200 at 1:1, the frame 0.75 × 1 a quarter of its way in: off
      // centre, at zoom 1.
      const drawn = await drawBoth(
        { src: "logo.png", alt: "", aspectRatio: 1 },
        { controlled: true, start: { x: 0.125, y: 0, width: 0.75, height: 1 } },
      );
      await inBoth(drawn, load);
      await drawn.set({ aspectRatio: 16 / 9 });
      // Its middle (0.5, 0.5) at zoom 1, at 16:9: the middle 1 × 0.75, as an
      // uncontrolled cropper draws it, not 0.75 × 0.5625 at its old corner.
      const middle = { x: 0, y: 0.125, width: 1, height: 0.75 };
      expect([drawn.heard.react.crop, drawn.heard.vue.crop]).toEqual([
        [[middle]],
        [[middle]],
      ]);
      expect(
        frame(drawn.vueHost).querySelector("img")!.getAttribute("style"),
      ).toContain("width: 100%; height: 133.3333%; left: 0%; top: -16.6667%");
      alike(drawn);
      // A value already in the new ratio's shape is held as it is.
      await drawn.set({ value: { x: 0, y: 0.2, width: 0.75, height: 0.5625 } });
      expect(
        frame(drawn.vueHost).querySelector("img")!.getAttribute("style"),
      ).toContain(
        "width: 133.3333%; height: 177.7778%; left: 0%; top: -35.5556%",
      );
      alike(drawn);
    });

    it("frames a controlled cropper as an uncontrolled one, there and back again (GAP-320)", async () => {
      // Each zoomed in and moved off centre at 1:1, then taken to 16:9 and
      // back, the controlled one's owner committing each frame it reports.
      const start = { x: 0.3, y: 0.1, width: 0.6, height: 0.8 };
      const trip = async (drawn: Hosts) => {
        await inBoth(drawn, load);
        await drawn.set({ aspectRatio: 16 / 9 });
        await drawn.set({ aspectRatio: 1 });
        return drawn.heard;
      };
      const free = await trip(
        await drawBoth({
          src: "logo.png",
          alt: "",
          aspectRatio: 1,
          defaultValue: start,
        }),
      );
      act(() => reactRoot?.unmount());
      vueApp?.unmount();
      document.body.replaceChildren();
      const held = await trip(
        await drawBoth(
          { src: "logo.png", alt: "", aspectRatio: 1 },
          { controlled: true, start },
        ),
      );
      for (const side of ["react", "vue"] as const) {
        expect(held[side].crop).toHaveLength(2);
        expect(free[side].crop).toHaveLength(2);
        for (const [index, [crop]] of held[side].crop.entries())
          for (const key of ["x", "y", "width", "height"] as const) {
            const freeCrop = free[side].crop[index]![0] as typeof start;
            expect((crop as typeof start)[key]).toBeCloseTo(freeCrop[key], 9);
          }
        // Back at 1:1, both frame what they began with.
        const back = held[side].crop[1]![0] as typeof start;
        for (const key of ["x", "y", "width", "height"] as const)
          expect(back[key]).toBeCloseTo(start[key], 9);
      }
    });

    it("reports a new image and a new ratio, changed together, by imageLoad alone (decision 287)", async () => {
      const drawn = await drawBoth({
        src: "logo.png",
        alt: "",
        aspectRatio: 1,
      });
      await inBoth(drawn, load);
      await drawn.set({ src: "other.png", aspectRatio: 16 / 9 });
      await inBoth(drawn, load);
      alike(drawn);
      expect(drawn.heard.react.loaded).toHaveLength(2);
      expect(drawn.heard.react.loaded.at(-1)).toEqual([
        { x: 0, y: 0.125, width: 1, height: 0.75 },
      ]);
      expect(drawn.heard.react.crop).toEqual([]);
      heardAlike(drawn);
      expect(drawn.heard.vue.model).toEqual([]);
    });

    it("frames a new image anew", async () => {
      const drawn = await drawBoth({
        src: "logo.png",
        alt: "",
        defaultValue: { x: 0, y: 0, width: 0.375, height: 0.5 },
      });
      await inBoth(drawn, load);
      width = 1200;
      await drawn.set({ src: "other.png", defaultValue: undefined });
      alike(drawn);
      expect(frame(drawn.vueHost).querySelector("img")!.style.visibility).toBe(
        "hidden",
      );
      await inBoth(drawn, load);
      alike(drawn);
      expect(drawn.heard.react.loaded.at(-1)).toEqual([
        { x: 0, y: 0, width: 1, height: 1 },
      ]);
      heardAlike(drawn);
    });

    it("does nothing while disabled", async () => {
      const drawn = await drawBoth({
        src: "logo.png",
        alt: "",
        disabled: true,
      });
      await inBoth(drawn, load);
      alike(drawn);
      await keys(drawn, "ArrowDown", "+");
      await inBoth(drawn, (root) =>
        pointer(frame(root), "pointerdown", { pointerId: 1, clientX: 0 }),
      );
      await inBoth(drawn, (root) =>
        pointer(frame(root), "pointermove", { pointerId: 1, clientX: 50 }),
      );
      alike(drawn);
      expect(drawn.heard.react.crop).toEqual([]);
      heardAlike(drawn);
    });

    it("takes the product's words", async () => {
      const statusLabel = ({
        left,
        top,
        zoom,
      }: {
        left: number;
        top: number;
        zoom: number;
      }) => `Soldan %${left}, üstten %${top}, yakınlık %${zoom}.`;
      const drawn = await drawBoth({
        src: "logo.png",
        alt: "",
        label: "Logo çerçevesi",
        instructions: "Görseli sürükleyin.",
        zoomInLabel: "Yakınlaştır",
        zoomOutLabel: "Uzaklaştır",
        zoomLabel: "Yakınlık",
        statusLabel,
      });
      await inBoth(drawn, load);
      await inBoth(drawn, (root) => button(root, "Yakınlaştır").click());
      alike(drawn);
      expect(status(drawn.vueHost)).toBe(
        "Soldan %20, üstten %10, yakınlık %125.",
      );
      heardAlike(drawn);
    });
  },
);
