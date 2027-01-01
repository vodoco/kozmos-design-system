import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { NoticeOnAMap } from "./MapNotice.fixture";

/** Sixty characters, the most a notice should say (GAP-338). */
const NOTICE = "Phone Pod 2.14 might be unavailable now. You can keep going.";

// A notice kept a phone's 256 at every width, so on a tablet's map it broke
// into two and three lines with the map empty on both sides of it. On a phone
// on its side it has what the sheet leaves, 401 from the map's start, and on a
// small one that is too little between the corners: it stands over them.
for (const [screen, width, height, lines, beside] of [
  ["a phone, upright", 390, 760, 3, 0],
  ["a folding phone, open and upright", 669, 951, 1, 0],
  ["a small phone on its side", 667, 375, 3, 401],
  ["a phone on its side", 874, 402, 2, 401],
  ["a tablet, upright", 834, 1210, 1, 0],
  ["a tablet on its side", 1210, 834, 1, 0],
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
    if (width === 667)
      expect(start.y - notice.y - notice.height).toBeCloseTo(16, 0);
    else {
      // Between the bottom corners, 16 clear of each.
      expect(notice.x).toBeGreaterThanOrEqual(start.x + start.width + 16);
      expect(notice.x + notice.width).toBeLessThanOrEqual(end.x - 16);
    }
    // Centred on the map, or on what the sheet leaves of it.
    expect(notice.x + notice.width / 2).toBeCloseTo(
      shell.x + beside + (shell.width - beside) / 2,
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
