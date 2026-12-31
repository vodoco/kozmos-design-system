import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { boxOf } from "./drawn";
import { MarkedControl } from "./Hotspot.fixture";

// GAP-324: where the dot sits, what it draws and when it moves, in a browser.

const THEME_500 = "rgb(19, 91, 236)";
const dot = (page: Page) => page.locator(".kozmos-hotspot-dot");
const control = (page: Page) => page.getByRole("button", { name: /Pressed/ });
const centre = async (page: Page) => {
  const { left, right, top, bottom } = await boxOf(dot(page));
  return { x: (left + right) / 2, y: (top + bottom) / 2 };
};
/** What the dot is drawing now: its circle, and its ripple's timing. */
const drawing = (page: Page) =>
  dot(page).evaluate((mark) => {
    const [circle, ripple] = ["::before", "::after"].map((part) => {
      const { opacity, width, height, backgroundColor } = getComputedStyle(
        mark,
        part,
      );
      return { opacity: Number(opacity), width, height, backgroundColor };
    });
    const running = mark.getAnimations({ subtree: true }).map((animation) => {
      const effect = animation.effect as KeyframeEffect;
      const { duration, iterations } = effect.getTiming();
      return {
        duration,
        iterations,
        frames: effect
          .getKeyframes()
          .map(({ computedOffset, opacity, transform, easing }) => ({
            computedOffset,
            opacity,
            transform,
            // WebKit gives the curve by its CSS name.
            easing:
              easing === "ease-in-out"
                ? "cubic-bezier(0.42, 0, 0.58, 1)"
                : easing,
          })),
      };
    });
    return { circle, ripple, running };
  });
/** Ends the ripple that is running, as its time would. */
const finish = async (page: Page) => {
  await dot(page).evaluate((mark) => {
    for (const animation of mark.getAnimations({ subtree: true }))
      animation.finish();
  });
  await expect(dot(page)).not.toHaveAttribute("data-ripples", /./);
};

for (const dir of ["ltr", "rtl"] as const)
  test(`a dot 8 across, centred on the corner at the line's end, ${dir}`, async ({
    mount,
    page,
  }) => {
    await mount(<MarkedControl dir={dir} />);
    const box = await boxOf(control(page));
    const { x, y } = await centre(page);
    expect(x).toBeCloseTo(dir === "ltr" ? box.right : box.left, 1);
    expect(y).toBeCloseTo(box.top, 1);
    expect(
      await dot(page).evaluate((mark) => {
        const style = getComputedStyle(mark);
        return [
          style.width,
          style.height,
          style.backgroundColor,
          style.borderTopWidth,
          style.outlineStyle,
          style.boxShadow,
        ];
      }),
    ).toEqual(["8px", "8px", THEME_500, "0px", "none", "none"]);
  });

test("three ripples, 8 to 32 and 35 % to none, 1.2 s and 0.4 of rest", async ({
  mount,
  page,
}) => {
  await mount(<MarkedControl />);
  const { circle, ripple, running } = await drawing(page);
  expect(circle.opacity).toBe(0);
  expect([ripple.width, ripple.height]).toEqual(["32px", "32px"]);
  expect(ripple.backgroundColor).toBe(THEME_500);
  expect(running).toEqual([
    {
      duration: 1600,
      iterations: 3,
      frames: [
        {
          computedOffset: 0,
          opacity: "0.35",
          transform: "scale(0.25)",
          easing: "cubic-bezier(0.42, 0, 0.58, 1)",
        },
        expect.objectContaining({ computedOffset: 0.75, opacity: "0" }),
        expect.objectContaining({ computedOffset: 1, opacity: "0" }),
      ],
    },
  ]);
});

test("then a circle 24 across at 25 %, and one ripple more on hover or focus", async ({
  mount,
  page,
}) => {
  await mount(<MarkedControl />);
  await finish(page);
  const still = await drawing(page);
  expect(still.running).toEqual([]);
  expect(still.circle).toEqual({
    opacity: 0.25,
    width: "24px",
    height: "24px",
    backgroundColor: THEME_500,
  });
  expect(still.ripple.opacity).toBe(0);

  for (const ask of [
    () => control(page).hover(),
    () => control(page).focus(),
  ]) {
    await ask();
    const { circle, running } = await drawing(page);
    expect(running.map(({ iterations }) => iterations)).toEqual([1]);
    expect(circle.opacity).toBe(0.25);
    await finish(page);
  }
});

test("a press on the dot is the control's", async ({ mount, page }) => {
  await mount(<MarkedControl dimmed="first" />);
  const { x, y } = await centre(page);
  await page.mouse.click(x - 3, y + 3);
  await expect(control(page)).toHaveText("Pressed 1");
});

for (const dimmed of ["first", "later"] as const)
  test(`over a Backdrop that came ${dimmed}`, async ({ mount, page }) => {
    await mount(<MarkedControl dimmed={dimmed} />);
    if (dimmed === "later")
      await page.getByRole("button", { name: "Dim" }).click();
    await expect(page.locator(".kozmos-backdrop")).toBeVisible();
    // Neither takes the pointer there, so for the moment both do.
    const top = await dot(page).evaluate((mark) => {
      const style = document.createElement("style");
      style.textContent =
        ".kozmos-hotspot,.kozmos-backdrop{pointer-events:auto!important}";
      document.head.append(style);
      const { left, top } = mark.getBoundingClientRect();
      const hit = document.elementFromPoint(left + 4, top + 4);
      style.remove();
      return hit?.className;
    });
    expect(top).toContain("kozmos-hotspot-dot");
  });

test("follows the control as it scrolls, and leaves with it", async ({
  mount,
  page,
}) => {
  await mount(<MarkedControl scrolled />);
  const list = page.getByTestId("list");
  const before = await centre(page);
  const scrollTo = (top: number) =>
    list.evaluate(async (box, to) => {
      box.scrollTop = to;
      await new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      );
    }, top);
  await scrollTo(60);
  expect((await centre(page)).y).toBeCloseTo(before.y - 60, 1);
  await expect(dot(page)).toBeVisible();
  await scrollTo(140);
  await expect(dot(page)).toBeHidden();
  await scrollTo(0);
  await expect(dot(page)).toBeVisible();
  expect((await centre(page)).y).toBeCloseTo(before.y, 1);
});

test("fades out in 0.15 s, and comes back rippling", async ({
  mount,
  page,
}) => {
  await mount(<MarkedControl />);
  await finish(page);
  const layer = page.locator(".kozmos-hotspot");
  const mark = page.getByRole("button", { name: "Mark" });
  // Read in the page, in the frame the press draws.
  const fade = await layer.evaluate(async (box) => {
    const buttons = Array.from(document.querySelectorAll("button"));
    buttons.find((button) => button.textContent === "Mark")!.click();
    await new Promise((done) => requestAnimationFrame(done));
    return box.getAnimations().map((animation) => {
      const effect = animation.effect as KeyframeEffect;
      return [
        effect.getTiming().duration,
        effect.getKeyframes().at(-1)?.opacity,
      ];
    });
  });
  expect(fade).toEqual([[150, "0"]]);
  await expect(layer).toHaveCount(0);
  await mark.click();
  await expect(dot(page)).toHaveAttribute("data-ripples", "3");
});

for (const by of ["the system", "the design config"] as const)
  test(`with motion reduced by ${by}, the dot and the circle, still`, async ({
    mount,
    page,
  }) => {
    if (by === "the system")
      await page.emulateMedia({ reducedMotion: "reduce" });
    await mount(
      <MarkedControl motion={by === "the system" ? "full" : "reduced"} />,
    );
    await control(page).hover();
    const { circle, running } = await drawing(page);
    expect(running).toEqual([]);
    expect(circle.opacity).toBe(0.25);
    // It leaves at once, as every popup does.
    const layer = page.locator(".kozmos-hotspot");
    expect(
      await layer.evaluate((box) => {
        box.setAttribute("data-state", "closed");
        return getComputedStyle(box).animationName;
      }),
    ).toBe("none");
  });

test("scrolls nothing, at the edge of a page 320 wide", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await mount(<MarkedControl />);
  // 200 + 160 is past the window: so is the corner, and the dot with it.
  await expect(dot(page)).toBeHidden();
  const layer = page.locator(".kozmos-hotspot");
  expect(
    await layer.evaluate((box) => [
      box.clientWidth,
      getComputedStyle(box).overflowX,
    ]),
  ).toEqual([320, "hidden"]);
});
