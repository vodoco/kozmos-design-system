import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import {
  DynamicIslandLayoutFixture,
  DynamicIslandMotionFixture,
  DynamicIslandSizeFixture,
} from "./DynamicIslandMotion.fixture";
import { DYNAMIC_ISLAND_COMPACT_GLYPH_INSET } from "../src/recipes/dynamic-island";

// GAP-293, in a browser: DynamicIsland moves with the stylesheet's motion,
// not framer-motion's, so jsdom cannot prove it. The island's size and
// corner move in the standard duration on the emphasised easing; a layer
// that leaves stays drawn, closed, until its animation ends, while the next
// enters; the first state is drawn still; under reduced motion, from the
// media query or the design config, nothing moves and a leaving layer goes
// at once.

type Host = Awaited<
  ReturnType<Parameters<Parameters<typeof test>[1]>[0]["mount"]>
>;

const EMPHASISED = "cubic-bezier(0.34, 1.56, 0.64, 1)";
const STANDARD = "cubic-bezier(0.4, 0, 0.2, 1)";

function read(host: Host) {
  return host.evaluate((root) => {
    const island = root.querySelector(".kozmos-dynamic-island") as HTMLElement;
    const style = getComputedStyle(island);
    const box = island.getBoundingClientRect();
    return {
      transition: {
        property: style.transitionProperty,
        duration: style.transitionDuration,
        timing: style.transitionTimingFunction,
      },
      island: [
        ...new Set(
          island
            .getAnimations()
            .map((a) =>
              (a as CSSTransition).transitionProperty.replace(
                /^border-.*-radius$/,
                "border-radius",
              ),
            ),
        ),
      ].sort(),
      layers: Array.from(
        island.querySelectorAll<HTMLElement>(".kozmos-dynamic-island-layer"),
      ).map((layer) => {
        const s = getComputedStyle(layer);
        return {
          layer: [...layer.classList]
            .find((c) =>
              /^kozmos-dynamic-island-(compact|expanded|minimal)$/.test(c),
            )!
            .replace("kozmos-dynamic-island-", ""),
          state: layer.dataset.state,
          animation: s.animationName,
          duration: s.animationDuration,
          delay: s.animationDelay,
          timing: s.animationTimingFunction,
          running: layer
            .getAnimations()
            .filter((a) => a.playState === "running").length,
        };
      }),
      width: Math.round(box.width),
      height: Math.round(box.height),
      radius: style.borderTopLeftRadius,
    };
  });
}

/** Lets every transition and animation finish. */
async function settle(host: Host) {
  await host.evaluate((root) =>
    Promise.all(
      root
        .querySelectorAll("*")
        .values()
        .flatMap((el) => el.getAnimations())
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
}

// Apple's sizes (decision 240), rounded: compact 240 × 36.67; minimal 36.67
// tall and as wide as its "Min", which is narrower than 36.67; expanded the
// window less 22, at most 408, and as tall as its one line and 16 above and
// below, at least 84.
const SIZE = {
  compact: { width: 240, height: 37, radius: "100px" },
  minimal: { width: 37, height: 37, radius: "100px" },
  expanded: { width: 408, height: 84, radius: "32px" },
} as const;

test("the island moves its size and corner in the standard duration, on the emphasised easing, once it has changed state", async ({
  mount,
  page,
}) => {
  const host = await mount(<DynamicIslandMotionFixture />);
  const first = await read(host);
  // The first state is drawn still: no transition, and nothing runs on
  // mount.
  expect(first.transition.duration).toBe("0s");
  expect(first).toMatchObject({ ...SIZE.compact, island: [] });
  expect(first.layers).toEqual([
    expect.objectContaining({
      layer: "compact",
      state: "open",
      animation: "none",
      running: 0,
    }),
  ]);
  await page.getByRole("button", { name: "expanded", exact: true }).click();
  expect((await read(host)).transition).toEqual({
    property: "width, height, border-radius",
    duration: "0.28s, 0.28s, 0.28s",
    timing: `${EMPHASISED}, ${EMPHASISED}, ${EMPHASISED}`,
  });
});

for (const [from, to] of [
  ["compact", "expanded"],
  ["expanded", "minimal"],
  ["minimal", "compact"],
  ["compact", "minimal"],
  ["minimal", "expanded"],
  ["expanded", "compact"],
] as const) {
  test(`${from} to ${to}: the old layer leaves while the new one enters, then the island rests at ${to}'s size`, async ({
    mount,
    page,
  }) => {
    const host = await mount(<DynamicIslandMotionFixture initial={from} />);
    await settle(host);
    await page.getByRole("button", { name: to, exact: true }).click();
    const moving = await read(host);
    // Every move changes the width; the height and the corner too, to or
    // from expanded. Compact and minimal are both 36.67 tall.
    expect(moving.island).toEqual(
      from === "expanded" || to === "expanded"
        ? ["border-radius", "height", "width"]
        : ["width"],
    );
    const leaving = moving.layers.find((l) => l.layer === from);
    const entering = moving.layers.find((l) => l.layer === to);
    expect(leaving).toMatchObject({
      state: "closed",
      animation:
        from === "expanded"
          ? "kozmos-dynamic-island-rise-leave"
          : "kozmos-dynamic-island-leave",
      duration: from === "expanded" ? "0.28s" : "0.15s",
      delay: from === "expanded" ? "0.15s" : "0s",
      timing: STANDARD,
      running: 1,
    });
    expect(entering).toMatchObject({
      state: "open",
      animation:
        to === "expanded"
          ? "kozmos-dynamic-island-rise-enter"
          : "kozmos-dynamic-island-enter",
      duration: to === "expanded" ? "0.28s" : "0.15s",
      delay: to === "expanded" ? "0.15s" : "0s",
      timing: STANDARD,
      running: 1,
    });
    await settle(host);
    await expect(host.locator(".kozmos-dynamic-island-layer")).toHaveCount(1);
    const rest = await read(host);
    expect(rest).toMatchObject({ ...SIZE[to], island: [] });
    expect(rest.layers).toEqual([
      expect.objectContaining({ layer: to, state: "open", running: 0 }),
    ]);
  });
}

for (const how of ["media", "config"] as const) {
  test(`under reduced motion (${how === "media" ? "prefers-reduced-motion" : "the design config"}), nothing moves and a leaving layer goes at once`, async ({
    mount,
    page,
  }) => {
    if (how === "media") await page.emulateMedia({ reducedMotion: "reduce" });
    const host = await mount(
      <DynamicIslandMotionFixture
        motion={how === "config" ? "reduced" : undefined}
      />,
    );
    expect((await read(host)).transition.property).toMatch(/^(all|none)$/);
    expect((await read(host)).transition.duration).toBe("0s");
    for (const to of ["expanded", "minimal", "compact"] as const) {
      await page.getByRole("button", { name: to, exact: true }).click();
      const now = await read(host);
      expect(now).toMatchObject({ ...SIZE[to], island: [] });
      expect(now.layers).toEqual([
        expect.objectContaining({
          layer: to,
          state: "open",
          animation: "none",
          running: 0,
        }),
      ]);
    }
  });
}

// Decision 240, in a browser, where the island measures its content: minimal
// as wide as it from 36.67 to 45, expanded as tall as it, and its 16 above
// and below, from 84 to 160, the rest clipped.
const box = (host: Host) =>
  host.evaluate((root) => {
    const island = root.querySelector(".kozmos-dynamic-island") as HTMLElement;
    const { width, height } = island.getBoundingClientRect();
    return { width, height };
  });

for (const [contentWidth, width] of [
  [20, 36.67],
  [40, 40],
  [60, 45],
] as const)
  test(`minimal around ${contentWidth} of content is ${width} wide and 36.67 tall`, async ({
    mount,
  }) => {
    const host = await mount(
      <DynamicIslandSizeFixture
        islandState="minimal"
        contentWidth={contentWidth}
      />,
    );
    const drawn = await box(host);
    expect(drawn.width).toBeCloseTo(width, 1);
    expect(drawn.height).toBeCloseTo(36.67, 1);
  });

for (const regions of [false, true])
  for (const [contentHeight, height] of [
    [20, 84],
    [100, 132],
    [300, 160],
  ] as const)
    test(`expanded around ${contentHeight} of ${regions ? "center region" : "content"} is ${height} tall`, async ({
      mount,
      page,
    }) => {
      const host = await mount(
        <DynamicIslandSizeFixture
          islandState="expanded"
          contentHeight={contentHeight}
          regions={regions}
        />,
      );
      const drawn = await box(host);
      // A center region sits 8 under the top row's line: these clamp, at 84
      // and at 160, whatever the line's height.
      const expected = regions
        ? Math.min(160, Math.max(84, contentHeight + 32 + 24 + 8))
        : height;
      expect(drawn.height).toBeCloseTo(expected, 1);
      const window = await page.evaluate(() => innerWidth);
      expect(drawn.width).toBeCloseTo(Math.min(408, window - 22), 1);
    });

// The island's layout is the stylesheet's owned rules (decision 240's bundle
// trim moved it out of utilities), so it is held here, in a browser: where
// each part sits in the island.
type Rect = { left: number; right: number; top: number; bottom: number };
const parts = (host: Host) =>
  host.evaluate((root) => {
    const rect = (el: Element) => {
      const { left, right, top, bottom } = el.getBoundingClientRect();
      return { left, right, top, bottom };
    };
    const island = root.querySelector(".kozmos-dynamic-island")!;
    const found: Record<string, Rect> = { island: rect(island) };
    for (const el of island.querySelectorAll("[data-part]"))
      found[el.getAttribute("data-part")!] = rect(el);
    const layer = island.querySelector(".kozmos-dynamic-island-layer")!;
    found.layer = rect(layer);
    return found;
  });
const middle = (r: Rect) => (r.top + r.bottom) / 2;
const centre = (r: Rect) => (r.left + r.right) / 2;

for (const leading of ["glyph", "words"] as const)
  test(`compact sits a leading ${leading} ${leading === "glyph" ? "concentric with its round end" : "16 in"}, its trailing end 16 in, both centred down`, async ({
    mount,
  }) => {
    const host = await mount(
      <DynamicIslandLayoutFixture islandState="compact" leading={leading} />,
    );
    const at = await parts(host);
    expect(at.layer).toEqual(at.island);
    expect(at.leading.left - at.island.left).toBeCloseTo(
      leading === "glyph" ? DYNAMIC_ISLAND_COMPACT_GLYPH_INSET : 16,
      1,
    );
    expect(at.island.right - at.trailing.right).toBeCloseTo(16, 1);
    for (const end of [at.leading, at.trailing])
      expect(middle(end)).toBeCloseTo(middle(at.island), 0);
  });

test("expanded lays its regions out 16 inside: leading and trailing at the ends of a top row, center centred 8 under it, bottom across the width 8 under that", async ({
  mount,
}) => {
  const host = await mount(
    <DynamicIslandLayoutFixture islandState="expanded" />,
  );
  const at = await parts(host);
  const inner = {
    left: at.island.left + 16,
    right: at.island.right - 16,
    top: at.island.top + 16,
  };
  expect(at.layer.left).toBeCloseTo(at.island.left, 1);
  expect(at.layer.right).toBeCloseTo(at.island.right, 1);
  expect(at.layer.top).toBeCloseTo(at.island.top, 1);
  expect(at.leading.left).toBeCloseTo(inner.left, 1);
  expect(at.trailing.right).toBeCloseTo(inner.right, 1);
  expect(at.leading.top).toBeCloseTo(inner.top, 1);
  expect(at.trailing.top).toBeCloseTo(inner.top, 1);
  expect(centre(at.center)).toBeCloseTo(centre(at.island), 1);
  expect(at.center.top - at.leading.bottom).toBeCloseTo(8, 1);
  // The bottom region spans the width; its 10-wide part sits at its start.
  expect(at.bottom.left).toBeCloseTo(inner.left, 1);
  expect(at.bottom.top - at.center.bottom).toBeCloseTo(8, 1);
});

test("expanded lays free-form content out 16 inside, at the island's width", async ({
  mount,
}) => {
  const host = await mount(
    <DynamicIslandLayoutFixture islandState="expanded" regions={false} />,
  );
  const at = await parts(host);
  expect(at.layer.left).toBeCloseTo(at.island.left, 1);
  expect(at.layer.right).toBeCloseTo(at.island.right, 1);
  expect(at.content.left).toBeCloseTo(at.island.left + 16, 1);
  expect(at.content.top).toBeCloseTo(at.island.top + 16, 1);
});

test("minimal centres its content", async ({ mount }) => {
  const host = await mount(
    <DynamicIslandLayoutFixture islandState="minimal" />,
  );
  const at = await parts(host);
  expect(at.layer).toEqual(at.island);
  expect(centre(at.minimal)).toBeCloseTo(centre(at.island), 1);
  expect(middle(at.minimal)).toBeCloseTo(middle(at.island), 1);
});
