import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { NoticeOnAMap } from "./MapNotice.fixture";

/** Sixty characters, the most a notice should say (GAP-338). */
const NOTICE = "Phone Pod 2.14 might be unavailable now. You can keep going.";

// A notice kept a phone's 256 at every width, so on a tablet's map it broke
// into two and three lines with the map empty on both sides of it.
for (const [screen, width, height, lines] of [
  ["a phone, upright", 390, 760, 3],
  ["a folding phone, open and upright", 669, 951, 1],
  ["a small phone on its side", 667, 375, 1],
  ["a phone on its side", 874, 402, 1],
  ["a tablet, upright", 834, 1210, 1],
  ["a tablet on its side", 1210, 834, 1],
] as const)
  test(`a notice of sixty characters takes ${lines === 1 ? "one line" : `${lines} lines`} on ${screen}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 1280 });
    const component = await mount(
      <NoticeOnAMap width={width} height={height} words={NOTICE} />,
    );
    const words = component.locator(".kozmos-map-status-pill-words");
    await expect
      .poll(() => words.evaluate((node) => Math.round(node.clientHeight / 15)))
      .toBe(lines);
    const box = async (part: Locator) => {
      await expect(part).toBeVisible();
      return (await part.boundingBox())!;
    };
    const notice = await box(component.getByTestId("notice"));
    const start = await box(component.getByTestId("start"));
    const end = await box(component.getByTestId("end"));
    const shell = await box(page.locator("[data-map-screen]"));
    // Between the bottom corners, 16 clear of each, and centred on the map.
    expect(notice.x).toBeGreaterThanOrEqual(start.x + start.width + 16);
    expect(notice.x + notice.width).toBeLessThanOrEqual(end.x - 16);
    expect(notice.x + notice.width / 2).toBeCloseTo(
      shell.x + shell.width / 2,
      0,
    );
  });

test("a longer notice breaks at 416 on a wide map, and is never wider", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const component = await mount(
    <NoticeOnAMap
      width={1210}
      height={834}
      words="Le téléphone 2.14 pourrait ne pas être disponible pour le moment. Vous pouvez continuer votre chemin."
    />,
  );
  const words = component.locator(".kozmos-map-status-pill-words");
  await expect
    .poll(() => words.evaluate((node) => Math.round(node.clientHeight / 15)))
    .toBe(2);
  const notice = (await component.getByTestId("notice").boundingBox())!;
  expect(notice.width).toBeLessThanOrEqual(416);
  expect(notice.width).toBeGreaterThan(380);
});
