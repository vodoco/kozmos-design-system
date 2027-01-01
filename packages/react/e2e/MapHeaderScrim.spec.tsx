import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { boxOf, coloursAt, type Rgb } from "./drawn";
import { HeaderOnAMap } from "./MapHeaderScrim.fixture";

// GAP-243: what the scrim draws over a map, in a browser. Playwright's WebKit
// draws no backdrop blur in a picture, so what is drawn is read in Chromium.

const scrim = (page: Page) => page.locator(".kozmos-map-header-scrim");
const map = (page: Page) => page.getByTestId("map");
const engine = (page: Page) => page.context().browser()!.browserType().name();
/** Every colour drawn from the top to 99, the scrim's whole part. */
const words = async (page: Page) => {
  const points: [number, number][] = [];
  for (let y = 1; y < 99; y += 7)
    for (let x = 2; x < 390; x += 7) points.push([x, y]);
  return coloursAt(map(page), points);
};
const luminance = (colour: Rgb) => {
  const [r, g, b] = colour
    .map((value) => value / 255)
    .map((value) =>
      value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
    );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (one: Rgb, other: Rgb) => {
  const [a, b] = [luminance(one), luminance(other)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};
/** The colour a role has where the scrim is. */
const role = (page: Page, name: string) =>
  scrim(page).evaluate((layer, name) => {
    const probe = document.createElement("i");
    probe.style.color = `var(${name})`;
    layer.parentElement!.append(probe);
    const drawn = getComputedStyle(probe).color.match(/\d+/g)!.map(Number);
    probe.remove();
    return drawn.slice(0, 3) as [number, number, number];
  }, name);
const least = (colours: Rgb[], ink: Rgb) =>
  Math.min(...colours.map((colour) => contrast(colour, ink)));

test("a layer 180 tall across the map's top, which no press or reader meets", async ({
  mount,
  page,
}) => {
  await mount(<HeaderOnAMap />);
  const box = await boxOf(scrim(page));
  const whole = await boxOf(map(page));
  expect([box.left, box.right, box.top]).toEqual([
    whole.left,
    whole.right,
    whole.top,
  ]);
  expect(box.height).toBe(180);
  await expect(scrim(page)).toHaveAttribute("aria-hidden", "true");
  const { x, y } = (await map(page).boundingBox())!;
  await page.mouse.click(x + 60, y + 130);
  await expect(page.getByRole("button")).toHaveText("Under it, pressed 1");
  expect(
    await scrim(page).evaluate((layer) => {
      const style = getComputedStyle(layer);
      return [
        style.getPropertyValue("backdrop-filter") ||
          style.getPropertyValue("-webkit-backdrop-filter"),
        style.borderTopWidth,
        style.boxShadow,
      ];
    }),
  ).toEqual(["blur(28px) saturate(1.2)", "0px", "none"]);
});

test("blurs the map without a tint, and leaves its foot as it was", async ({
  mount,
  page,
}) => {
  test.skip(engine(page) !== "chromium", "WebKit's picture has no blur");
  await mount(<HeaderOnAMap map="stripes" />);
  for (const [red, green, blue] of await words(page)) {
    // Half black and half white is the grey between them, and nothing else.
    expect(Math.max(red, green, blue) - Math.min(red, green, blue)).toBe(0);
    expect(Math.abs(red - 127)).toBeLessThan(12);
  }
  const foot = await coloursAt(map(page), [
    [2, 178],
    [6, 178],
    [2, 181],
    [6, 181],
  ]);
  expect(foot[0][0]).toBeGreaterThan(248);
  expect(foot[1][0]).toBeLessThan(7);
  expect(foot.slice(2)).toEqual([
    [255, 255, 255],
    [0, 0, 0],
  ]);
});

for (const theme of ["light", "dark"] as const)
  test(`the text ink reads at 4.5:1 or more over a ${theme} map with pins in it`, async ({
    mount,
    page,
  }) => {
    test.skip(engine(page) !== "chromium", "WebKit's picture has no blur");
    await mount(<HeaderOnAMap theme={theme} />);
    const drawn = await words(page);
    const ink = await role(page, "--primitives-colors-foreground-0");
    expect(least(drawn, ink)).toBeGreaterThanOrEqual(4.5);
  });

const everyMeans = {
  "the design config's reduced transparency": {
    accessibility: { reduceMotion: false, reduceTransparency: true },
  },
  "the design config's glass, off": {
    glass: {
      enabled: false,
      refraction: 0,
      frost: 0,
      depth: 0,
      dispersion: 0,
      specular: 0,
      surfaceScale: 0,
    },
  },
  "the system's reduced transparency": {},
};
for (const [means, config] of Object.entries(everyMeans))
  for (const theme of ["light", "dark"] as const)
    test(`a plain fade of surface 0 by ${means}, ${theme}`, async ({
      mount,
      page,
    }) => {
      const system = means.startsWith("the system");
      test.skip(
        system && engine(page) !== "chromium",
        "only Chromium emulates the setting",
      );
      if (system)
        await (
          await page.context().newCDPSession(page)
        ).send("Emulation.setEmulatedMedia", {
          features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
        });
      await mount(<HeaderOnAMap map="stripes" theme={theme} {...config} />);
      const surface = await role(page, "--semantics-surface-0");
      for (const colour of await words(page)) expect(colour).toEqual(surface);
      // The muted ink reads on it too, which it does not on a blur alone.
      expect(
        contrast(
          surface,
          await role(page, "--primitives-colors-foreground-400"),
        ),
      ).toBeGreaterThanOrEqual(4.5);
      const foot = await coloursAt(map(page), [
        [2, 181],
        [6, 181],
      ]);
      expect(foot).toEqual([
        [255, 255, 255],
        [0, 0, 0],
      ]);
    });

test("a browser with no backdrop blur is given the same fade", async ({
  mount,
  page,
}) => {
  await mount(<HeaderOnAMap />);
  const without = await page.evaluate(() => {
    const found: string[] = [];
    const read = (rules: CSSRuleList) => {
      for (const rule of rules) {
        if (
          rule instanceof CSSSupportsRule &&
          rule.conditionText.startsWith("not") &&
          rule.conditionText.includes("backdrop-filter")
        )
          found.push(
            ...[...rule.cssRules]
              .filter((inner) => inner instanceof CSSStyleRule)
              .map(
                (inner) =>
                  `${inner.selectorText} ${inner.style.getPropertyValue("background-color")}`,
              ),
          );
        else if ("cssRules" in rule) read(rule.cssRules as CSSRuleList);
      }
    };
    for (const sheet of document.styleSheets) read(sheet.cssRules);
    return found;
  });
  expect(without).toHaveLength(1);
  expect(without[0]).toContain(".kozmos-map-header-scrim");
  expect(without[0]).toContain("var(--semantics-surface-0)");
});
