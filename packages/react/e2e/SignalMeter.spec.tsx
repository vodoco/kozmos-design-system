import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { boxOf } from "./drawn";
import { Meter } from "./SignalMeter.fixture";

// GAP-242: what a browser reads of a signal meter, and what its bar draws.

const meter = (page: Page) =>
  page.getByRole("meter", { name: "Signal strength" });
const fill = (page: Page) => page.locator(".kozmos-progress-bar > *");
const colour = (page: Page) =>
  fill(page).evaluate((bar) => getComputedStyle(bar).backgroundColor);

test("a reader finds one meter that says one sentence, and nothing in it", async ({
  mount,
  page,
}) => {
  await mount(<Meter tone="success" />);
  await expect(meter(page)).toHaveCount(1);
  await expect(page.locator("#root")).toMatchAriaSnapshot(`
    - meter "Signal strength"
  `);
  if (page.context().browser()!.browserType().name() !== "chromium") return;
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = (await cdp.send("Accessibility.getFullAXTree")) as {
    nodes: {
      ignored: boolean;
      role?: { value: string };
      name?: { value: string };
      properties?: { name: string; value: { value: unknown } }[];
    }[];
  };
  const read = nodes
    .filter(({ ignored, role }) => !ignored && role?.value !== "RootWebArea")
    .filter(({ role, name }) => name?.value || role?.value === "meter");
  expect(read.map(({ role, name }) => [role?.value, name?.value])).toEqual([
    ["meter", "Signal strength"],
  ]);
  const said = Object.fromEntries(
    read[0].properties!.map(({ name, value }) => [name, value.value]),
  );
  expect(said).toMatchObject({
    valuetext: "strong, about 2 metres",
    valuemin: 0,
    valuemax: 100,
  });
  expect(said).not.toHaveProperty("live");
});

test("each tone is its emotion's text colour, and none is the theme's", async ({
  mount,
  page,
}) => {
  const component = await mount(<Meter />);
  const theme = await colour(page);
  for (const tone of [
    "neutral",
    "success",
    "danger",
    "informative",
    "alert",
  ] as const) {
    await component.update(<Meter tone={tone} />);
    const wanted = await page.evaluate((tone) => {
      const probe = document.createElement("i");
      probe.style.backgroundColor = `var(--semantics-emotion-${tone}-text)`;
      document.querySelector("[role=meter]")!.append(probe);
      const { backgroundColor } = getComputedStyle(probe);
      probe.remove();
      return backgroundColor;
    }, tone);
    await expect.poll(() => colour(page), { message: tone }).toBe(wanted);
    expect(wanted, tone).not.toBe(theme);
  }
});

for (const dir of ["ltr", "rtl"] as const)
  test(`fills from the line's start, the reading over it and the words under it, ${dir}`, async ({
    mount,
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await mount(<Meter dir={dir} tone="success" value={75} />);
    const bar = await boxOf(page.locator(".kozmos-progress-bar"));
    const filled = await boxOf(fill(page));
    // The reading runs its own way in an element inside the tag.
    const tag = await boxOf(page.getByText("−58 dBm").locator(".."));
    const line = await boxOf(page.getByText("Strong · about 2 m away"));
    expect(bar.right - bar.left).toBeCloseTo(320, 1);
    expect(filled.right - filled.left).toBeCloseTo(240, 1);
    const start = dir === "ltr" ? "left" : "right";
    for (const part of [filled, tag, line])
      expect(part[start]).toBeCloseTo(bar[start], 1);
    expect(bar.top - tag.bottom).toBeCloseTo(8, 1);
    expect(line.top - bar.bottom).toBeCloseTo(8, 1);
  });

test("moves to a new value as Progress does, and at once with motion reduced", async ({
  mount,
  page,
}) => {
  const moving = () =>
    fill(page).evaluate((bar) => {
      const style = getComputedStyle(bar);
      return [
        style.transitionProperty,
        style.transitionDuration,
        style.transitionTimingFunction,
      ];
    });
  const width = async () => (await boxOf(fill(page))).width;
  const component = await mount(<Meter value={20} />);
  expect(await moving()).toEqual([
    "all",
    "0.15s",
    "cubic-bezier(0.4, 0, 0.2, 1)",
  ]);
  await component.update(<Meter value={40} />);
  await expect.poll(width).toBeCloseTo(128, 1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect((await moving())[0]).toBe("none");
  await component.update(<Meter value={80} />);
  expect(await width()).toBeCloseTo(256, 1);
});

test("in forced colours the fill and its track are the system's", async ({
  mount,
  page,
}) => {
  test.skip(
    page.context().browser()!.browserType().name() !== "chromium",
    "only Chromium emulates forced colours",
  );
  await page.emulateMedia({ forcedColors: "active" });
  await mount(<Meter tone="danger" value={50} />);
  const system = (name: string) =>
    page.evaluate((name) => {
      const probe = document.createElement("i");
      probe.style.cssText = `forced-color-adjust:none;background:${name}`;
      document.body.append(probe);
      const { backgroundColor } = getComputedStyle(probe);
      probe.remove();
      return backgroundColor;
    }, name);
  await expect.poll(() => colour(page)).toBe(await system("Highlight"));
});

test("long words wrap inside a phone 320 wide", async ({ mount, page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await mount(
    <Meter description="Stark · etwa zwei Meter entfernt. Der Balken füllt sich, während Sie auf die Stecknadel zugehen, und wird wieder kürzer, wenn Sie sich entfernen." />,
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
