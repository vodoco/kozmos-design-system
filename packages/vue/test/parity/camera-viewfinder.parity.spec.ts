// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h } from "vue";
import { KozmosCameraViewfinder, KozmosThemeProvider } from "../../src/index";
import { FRAMEWORKS, mountIn } from "./in-each";
import { e, useOverlayPage } from "./overlays";
import { renderBoth } from "./render";
import { element, slotted } from "./slotted";

/**
 * CameraViewfinder (GAP-246) drawn in both, as its stories draw it: Default
 * over the app's picture, and Busy with the arc on its shutter.
 * e2e/CameraViewfinder.spec.tsx reads where it all stands.
 */
const words = {
  title: "Photo of the beacon",
  closeLabel: "Close the camera without a photo",
  hint: "Frame the beacon with its label in view.",
  shutterLabel: "Take the photo",
};
const both = async (props: Record<string, unknown>) => {
  const { react, vue } = await renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [
      slotted(
        KozmosReact.CameraViewfinder,
        KozmosCameraViewfinder,
        { ...words, ...props },
        { default: [element("img", { src: "wall.png", alt: "" })] },
      ),
    ],
  });
  expect(vue).toBe(react);
  return react;
};

describe("CameraViewfinder", () => {
  it("Default: the app's picture and words, and a shutter", async () => {
    const drawn = await both({
      frameLabel: "Keep the beacon inside the square",
    });
    expect(drawn).toMatch(
      /class="kozmos-viewfinder-feed"[^>]*>\s*<img alt src="wall\.png">/,
    );
    expect(drawn).toMatch(/min\(326px/);
    expect(drawn.match(/Take the photo/g)).toHaveLength(2);
    expect(drawn.match(/<svg/g)).toHaveLength(1);
    expect(drawn).not.toMatch(/aria-busy/);
  });

  it("Busy: an arc on the shutter, which says it is busy", async () => {
    const drawn = await both({ busy: true });
    expect(drawn.match(/<svg/g)).toHaveLength(2);
    expect(drawn).toMatch(/aria-busy="true"/);
    expect(drawn).toMatch(/aria-disabled="true"/);
  });

  it("not busy, a title of rank 2, and an app's class and style", async () => {
    const own = { ...words, titleLevel: 2, busy: false } as const;
    const { react, vue } = await renderBoth({
      react: KozmosReact.CameraViewfinder,
      vue: KozmosCameraViewfinder,
      props: { ...own, className: "mine", style: { height: 600 } },
      vueProps: { ...own, class: "mine", style: "height: 600px" },
    });
    expect(react).toMatch(/<h2 [^>]*>\s*"Photo of the beacon"/);
    expect(react).toMatch(/class="mine"/);
    expect(vue).toBe(react);
  });
});

describe.each(FRAMEWORKS)("CameraViewfinder's buttons, in %s", (framework) => {
  useOverlayPage();

  it("tell the app once a press, the shutter not while busy", async () => {
    const [closed, taken] = [vi.fn(), vi.fn()];
    const each = await mountIn<{ busy: boolean }>(
      framework,
      {
        react: ({ busy }) =>
          e(KozmosReact.CameraViewfinder, {
            ...words,
            busy,
            onClose: closed,
            onShutter: taken,
          }),
        vue: ({ busy }) =>
          h(KozmosCameraViewfinder, {
            ...words,
            busy,
            onClose: closed,
            onShutter: taken,
          }),
      },
      { busy: false },
    );
    const press = (name: string) =>
      each.act(() =>
        document.querySelector<HTMLElement>(`[aria-label='${name}']`)!.click(),
      );
    await press("Take the photo");
    expect([taken, closed].map((heard) => heard.mock.calls.length)).toEqual([
      1, 0,
    ]);
    await each.set({ busy: true });
    await press("Take the photo");
    await press("Close the camera without a photo");
    expect([taken, closed].map((heard) => heard.mock.calls.length)).toEqual([
      1, 1,
    ]);
    await each.set({ busy: false });
    await press("Take the photo");
    expect(taken).toHaveBeenCalledTimes(2);
  });
});
