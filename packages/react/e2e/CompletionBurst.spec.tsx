import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { apart, boxOf, coloursAt } from "./drawn";
import { Done } from "./CompletionBurst.fixture";

// GAP-244: what a burst draws, when it moves and when it does not.

const burst = (page: Page) => page.getByTestId("burst");
const sparks = (page: Page) => burst(page).locator(":scope > svg");
type Played = {
  on: string;
  delay: number;
  duration: number;
  iterations: number;
  from: [string, number];
};
/** Writes down every animation that starts in the page, however slow it is to
 *  be read: its time, how often it runs and where it begins. */
const listen = (page: Page) =>
  page.evaluate(() => {
    const played: Played[] = [];
    Object.assign(window, { played });
    addEventListener("animationstart", ({ target }) => {
      for (const animation of (target as Element).getAnimations()) {
        const effect = animation.effect as KeyframeEffect;
        const { delay, duration, iterations } = effect.getTiming();
        const [from] = effect.getKeyframes();
        const { a } = new DOMMatrix(String(from.transform));
        played.push({
          on: (target as Element).localName,
          delay: delay!,
          duration: duration as number,
          iterations: iterations!,
          from: [String(from.opacity), Math.round(a * 1000) / 1000],
        });
      }
    });
  });
const played = (page: Page) =>
  page.evaluate(() => (window as unknown as { played: Played[] }).played);
const running = (page: Page) =>
  burst(page).evaluate((root) => root.getAnimations({ subtree: true }).length);
const rest = (page: Page) =>
  sparks(page).evaluate((svg) => {
    const { opacity, transform } = getComputedStyle(svg);
    return [opacity, transform];
  });

test("the sparks fly out once in 0.46 s, then rest, and again by a new key", async ({
  mount,
  page,
}) => {
  await mount(<Done />);
  await expect.poll(() => running(page)).toBe(0);
  await listen(page);
  const once: Played = {
    on: "svg",
    delay: 0,
    duration: 460,
    iterations: 1,
    from: ["0", 0.55],
  };
  for (const times of [1, 2]) {
    await page.getByRole("button").click();
    await expect.poll(() => played(page)).toEqual(Array(times).fill(once));
    await expect.poll(() => running(page)).toBe(0);
    expect(await rest(page)).toEqual(["1", "none"]);
  }
});

test("still from the start with motion reduced, by the system", async ({
  mount,
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mount(<Done />);
  await listen(page);
  await page.getByRole("button").click();
  expect(await rest(page)).toEqual(["1", "none"]);
  await page.waitForTimeout(100);
  expect(await played(page)).toEqual([]);
});

test("still from the start with motion reduced, by the design config", async ({
  mount,
  page,
}) => {
  await mount(<Done motion="reduced" />);
  await listen(page);
  await page.getByRole("button").click();
  await expect.poll(() => rest(page)).toEqual(["1", "none"]);
  // Less than a frame: the config cuts every time to a thousandth.
  for (const { duration } of await played(page))
    expect(duration).toBeLessThan(1);
});

for (const theme of ["light", "dark"] as const)
  test(`a disc 96 across with an icon of 32, its sparks inside the box, ${theme}`, async ({
    mount,
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await mount(<Done theme={theme} />);
    const box = await boxOf(burst(page));
    const disc = await boxOf(page.locator(".kozmos-completion-burst-disc"));
    const icon = await boxOf(
      page.locator(".kozmos-completion-burst-disc > svg"),
    );
    expect([box.width, box.height]).toEqual([260, 168]);
    expect([disc.width, disc.height]).toEqual([96, 96]);
    expect([icon.width, icon.height]).toEqual([32, 32]);
    const middle = (part: typeof disc) => [
      (part.left + part.right) / 2,
      (part.top + part.bottom) / 2,
    ];
    expect(middle(icon)).toEqual(middle(disc));
    expect(middle(disc)).toEqual([box.left + 130, box.top + 120]);
    const drawn = await sparks(page).evaluate((svg) =>
      [...svg.querySelectorAll("path")].map((path) => {
        const { x, y, width, height } = path.getBBox();
        const reach = Number(path.getAttribute("stroke-width")) / 2;
        return [x - reach, y - reach, x + width + reach, y + height + reach];
      }),
    );
    for (const [left, top, right, bottom] of drawn) {
      expect(left).toBeGreaterThanOrEqual(-130);
      expect(top).toBeGreaterThanOrEqual(-120);
      expect(right).toBeLessThanOrEqual(130);
      expect(bottom).toBeLessThanOrEqual(48);
    }
    // The sparks are painted, each in its own colour, and the mark in its.
    const colour = (name: string) =>
      burst(page).evaluate((root, name) => {
        const probe = document.createElement("i");
        probe.style.color = `var(${name})`;
        root.append(probe);
        const read = getComputedStyle(probe).color.match(/\d+/g)!.map(Number);
        probe.remove();
        return read as [number, number, number];
      }, name);
    const [line, themed, dot, surface] = await coloursAt(burst(page), [
      [130 - 94, 120],
      [130 + 103, 120 - 9],
      [130, 120 - 114],
      [130 - 40, 120],
    ]);
    const success = await colour("--semantics-emotion-success-text");
    expect(apart(line, success)).toBeLessThan(12);
    expect(apart(dot, success)).toBeLessThan(12);
    expect(
      apart(themed, await colour("--semantics-emotion-themed-text")),
    ).toBeLessThan(60);
    expect(
      apart(surface, await colour("--semantics-emotion-success-surface")),
    ).toBeLessThan(6);
  });

test("a reader hears the app's words and nothing of the burst", async ({
  mount,
  page,
}) => {
  await mount(<Done />);
  await expect(page.locator("#root")).toMatchAriaSnapshot(`
    - paragraph: All done
    - button "Again"
  `);
});

test("fits a phone 320 wide with 16 at its sides", async ({ mount, page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await mount(<Done />);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
