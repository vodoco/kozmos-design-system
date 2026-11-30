import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { DynamicIslandMotionFixture } from "./DynamicIslandMotion.fixture";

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

const SIZE = {
  compact: { width: 240, height: 44, radius: "100px" },
  minimal: { width: 56, height: 56, radius: "100px" },
  expanded: { width: 360, height: 160, radius: "32px" },
} as const;

test("the island moves its size and corner in the standard duration, on the emphasised easing", async ({
  mount,
}) => {
  const host = await mount(<DynamicIslandMotionFixture />);
  const first = await read(host);
  expect(first.transition).toEqual({
    property: "width, height, border-radius",
    duration: "0.28s, 0.28s, 0.28s",
    timing: `${EMPHASISED}, ${EMPHASISED}, ${EMPHASISED}`,
  });
  // The first state is drawn still: nothing runs on mount.
  expect(first).toMatchObject({ ...SIZE.compact, island: [] });
  expect(first.layers).toEqual([
    expect.objectContaining({
      layer: "compact",
      state: "open",
      animation: "none",
      running: 0,
    }),
  ]);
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
    // Every move changes the width and height; the corner too, to or from
    // expanded.
    expect(moving.island).toEqual(
      from === "expanded" || to === "expanded"
        ? ["border-radius", "height", "width"]
        : ["height", "width"],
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
