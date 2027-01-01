import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { FittedSheet, WalkedRoute } from "./RouteByScreen.fixture";

const box = async (part: Locator) => {
  const { x, y, width, height } = (await part.boundingBox())!;
  return { left: x, top: y, right: x + width, bottom: y + height, width };
};
/** The line the panel draws round itself. */
const EDGE = 1;
const turnOf = (shell: Locator) =>
  shell.getByRole("region", { name: "Current manoeuvre" });
const panelOf = (shell: Locator) =>
  shell.getByRole("complementary", { name: "Directions" });

for (const dir of ["ltr", "rtl"] as const) {
  test(`a phone on its side: the turn over a sheet 353 wide, which covers it pulled up (decision 336), ${dir}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 420 });
    const shell = await mount(
      <WalkedRoute width={874} height={402} dir={dir} />,
    );
    const turn = turnOf(shell);
    const panel = panelOf(shell);
    const [map, card, sheet] = [
      await box(page.locator("[data-map-screen]")),
      await box(turn),
      await box(panel),
    ];
    expect(sheet.width).toBeCloseTo(353, 0);
    expect(
      dir === "ltr" ? sheet.left - map.left : map.right - sheet.right,
    ).toBeCloseTo(48, 0);
    expect(sheet.bottom).toBeCloseTo(map.bottom, 0);
    expect([card.left, card.right]).toEqual([sheet.left, sheet.right]);
    expect(card.bottom).toBeLessThanOrEqual(sheet.top);

    await turn.getByRole("button", { name: "Turn right" }).focus();
    await page.keyboard.press("Enter");
    await expect(turn).toBeHidden();
    // What had the focus is gone: the grip that brings it back has it.
    await expect(panel.getByRole("slider")).toBeFocused();
    await page.keyboard.press("Home");
    await expect(turn).toBeVisible();
  });

  for (const [width, height] of [
    [874, 402],
    [667, 375],
  ] as const)
    test(`a phone on its side, ${width} by ${height}: the logo is in the middle of the map beside the sheet, clear of the buttons (decision 349), ${dir}`, async ({
      mount,
      page,
    }) => {
      await page.setViewportSize({ width: 900, height: 420 });
      const shell = await mount(
        <WalkedRoute width={width} height={height} dir={dir} corners />,
      );
      const logo = shell.getByRole("img", { name: "Pointr" });
      await expect(logo).toBeVisible();
      const [map, sheet, rests] = [
        await box(page.locator("[data-map-screen]")),
        await box(panelOf(shell)),
        await box(logo),
      ];
      const [from, to] =
        dir === "ltr" ? [sheet.right, map.right] : [map.left, sheet.left];
      expect((rests.left + rests.right) / 2).toBeCloseTo((from + to) / 2, 0);
      for (const name of ["Step-free", "Location"]) {
        const button = await box(shell.getByRole("button", { name }));
        expect(
          Math.max(rests.left - button.right, button.left - rests.right),
          `between the logo and ${name}`,
        ).toBeGreaterThan(0);
      }
      // Pulled up, the sheet leaves it where it is.
      await turnOf(shell).getByRole("button", { name: "Turn right" }).focus();
      await page.keyboard.press("Enter");
      await expect(turnOf(shell)).toBeHidden();
      expect(await box(logo)).toEqual(rests);
    });

  test(`a tablet: the turn and the sheet 402 wide, in the middle (decision 337), ${dir}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 860, height: 1220 });
    const shell = await mount(
      <WalkedRoute width={834} height={1194} dir={dir} />,
    );
    const map = await box(page.locator("[data-map-screen]"));
    for (const part of [turnOf(shell), panelOf(shell)]) {
      const at = await box(part);
      expect(at.width).toBeCloseTo(402, 0);
      expect(at.left + at.right).toBeCloseTo(map.left + map.right, 0);
    }
  });

  test(`a desktop: no turn, and the steps in the panel under the summary (decisions 338 and 351), ${dir}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 1300, height: 640 });
    const shell = await mount(
      <WalkedRoute width={1280} height={600} dir={dir} corners />,
    );
    const panel = panelOf(shell);
    const close = panel.getByRole("button", { name: "Close directions" });
    await expect(close).toBeVisible();
    // Given to the shell, and neither drawn nor in the accessibility tree.
    await expect(shell.locator(".kozmos-manoeuvre-card")).toHaveCount(1);
    await expect(shell.locator(".kozmos-manoeuvre-card")).toBeHidden();
    await expect(turnOf(shell)).toHaveCount(0);
    await expect(shell.getByText("Turn right")).toBeHidden();
    const [map, whole, at] = [
      await box(page.locator("[data-map-screen]")),
      await box(panel),
      await box(close),
    ];
    expect(whole.top - map.top).toBeCloseTo(16, 0);
    expect(
      dir === "ltr" ? whole.left - map.left : map.right - whole.right,
    ).toBeCloseTo(16, 0);
    // The close is 8 from the panel's own corner: nothing is over it.
    expect(at.top - whole.top - EDGE).toBeCloseTo(8, 0);
    expect(
      await page
        .locator("[data-map-screen]")
        .evaluate((node) =>
          getComputedStyle(node).getPropertyValue("--kozmos-map-inset-top"),
        ),
    ).toBe("0px");
    // The steps scroll under the summary, which stays.
    await panel.getByText("Walk past shop 14").scrollIntoViewIfNeeded();
    await expect(panel.getByText("Walk past shop 14")).toBeInViewport();
    expect((await box(close)).top).toBe(at.top);
  });

  test(`a desktop's information: over the map's end at its full height, and the route, step-free and the logo where they were, ${dir}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 860 });
    const shell = await mount(
      <WalkedRoute width={1440} height={860} dir={dir} corners />,
    );
    const [map, location] = [
      page.locator("[data-map-screen]"),
      shell.getByRole("button", { name: "Location" }),
    ];
    const stay = [
      panelOf(shell),
      shell.getByRole("button", { name: "Step-free" }),
      page.locator("[data-kozmos-attribution]").getByRole("img"),
    ];
    const [whole, under, ...before] = await Promise.all(
      [map, location, ...stay].map(box),
    );
    await shell.getByRole("button", { name: "Information" }).click();
    const information = page.getByRole("dialog", { name: "About this map" });
    await expect(information).toBeVisible();
    await expect
      .poll(async () => {
        const at = await box(information);
        return dir === "ltr" ? whole.right - at.right : at.left - whole.left;
      })
      .toBeCloseTo(0, 0);
    const over = await box(information);
    expect([over.top, over.bottom]).toEqual([whole.top, whole.bottom]);
    // The buttons at that end are under it, and nothing else is.
    expect(over.left).toBeLessThanOrEqual(under.left);
    expect(over.right).toBeGreaterThanOrEqual(under.right);
    expect(await Promise.all([map, ...stay].map(box))).toEqual([
      whole,
      ...before,
    ]);
    for (const at of before)
      expect(at.right <= over.left || at.left >= over.right).toBe(true);
  });
}

test.describe("where the main pointer is a finger", () => {
  test.use({ hasTouch: true });
  for (const dir of ["ltr", "rtl"] as const)
    test(`a tablet on its side, 1210 by 834: the turn over the sheet, both in the middle (decision 337), ${dir}`, async ({
      mount,
      page,
    }) => {
      await page.setViewportSize({ width: 1240, height: 860 });
      const shell = await mount(
        <WalkedRoute width={1210} height={834} dir={dir} corners />,
      );
      const root = page.locator("[data-map-screen]");
      await expect(root).toHaveAttribute("data-map-screen", "tablet");
      const map = await box(root);
      const [turn, sheet] = [
        await box(turnOf(shell)),
        await box(panelOf(shell)),
      ];
      for (const at of [turn, sheet]) {
        expect(at.width).toBeCloseTo(402, 0);
        expect(at.left + at.right).toBeCloseTo(map.left + map.right, 0);
      }
      expect(turn.top - map.top).toBeCloseTo(16, 0);
      expect(sheet.bottom).toBeCloseTo(map.bottom, 0);
      expect(turn.bottom).toBeLessThan(sheet.top);
    });

  test("1600 wide is a desktop all the same", async ({ mount, page }) => {
    await page.setViewportSize({ width: 1620, height: 920 });
    const shell = await mount(<WalkedRoute width={1600} height={900} />);
    await expect(page.locator("[data-map-screen]")).toHaveAttribute(
      "data-map-screen",
      "desktop",
    );
    await expect(turnOf(shell)).toHaveCount(0);
    expect((await box(panelOf(shell))).width).toBeCloseTo(416, 0);
  });
});

for (const [width, height] of [
  [1210, 834],
  [1200, 400],
] as const)
  test(`${width} by ${height} with a mouse is a desktop: the panel at its side`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 1240, height: 860 });
    const shell = await mount(<WalkedRoute width={width} height={height} />);
    const root = page.locator("[data-map-screen]");
    await expect(root).toHaveAttribute("data-map-screen", "desktop");
    const [map, panel] = [await box(root), await box(panelOf(shell))];
    expect(panel.width).toBeCloseTo(416, 0);
    expect(panel.left - map.left).toBeCloseTo(16, 0);
    await expect(turnOf(shell)).toHaveCount(0);
  });

test("a summary in the panel draws no card of its own (GAP-654), and End is 8 from the sheet's corner", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 860, height: 1220 });
  const shell = await mount(<WalkedRoute width={834} height={1194} />);
  const panel = panelOf(shell);
  const summary = panel.locator("[data-presentation]").first();
  await expect(summary).toHaveAttribute("data-presentation", "hosted");
  const drawn = await summary.evaluate((node) => {
    const { backgroundColor, backgroundImage, borderTopWidth, boxShadow } =
      getComputedStyle(node);
    return { backgroundColor, backgroundImage, borderTopWidth, boxShadow };
  });
  expect(drawn).toEqual({
    backgroundColor: "rgba(0, 0, 0, 0)",
    backgroundImage: "none",
    borderTopWidth: "0px",
    boxShadow: "none",
  });
  const [end, sheet] = [
    await box(panel.getByRole("button", { name: "End" })),
    await box(panel),
  ];
  expect(sheet.right - end.right - EDGE).toBeCloseTo(8, 0);
});

test("the steps are a stop for a keyboard where they scroll, and only there", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 1300, height: 1000 });
  const shell = await mount(<WalkedRoute width={1280} height={600} />);
  const panel = panelOf(shell);
  const steps = panel.getByRole("group", { name: "Directions" });
  await panel.getByRole("button", { name: "Close directions" }).focus();
  await page.keyboard.press("Tab");
  await expect(steps).toBeFocused();
  await page.keyboard.press("End");
  await expect(panel.getByText("Walk past shop 14")).toBeInViewport();
  await shell.update(<WalkedRoute width={1280} height={980} />);
  await expect(steps).toHaveCount(0);
  // A phone on its side: the sheet put down scrolls nothing.
  await shell.update(<WalkedRoute width={874} height={402} />);
  await expect(steps).toHaveCount(0);
  await panel.getByRole("slider").focus();
  await page.keyboard.press("End");
  await expect(steps).toHaveCount(1);
});

for (const detents of [undefined, ["collapsed", "content"]] as const) {
  test(`a tablet's fitted sheet is as tall as what it holds, as that grows and shrinks, ${detents ? "with detents of its own" : "by panelSizing"}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 834, height: 1194 });
    const sheetOf = (holds: number) => (
      <FittedSheet
        width={834}
        height={1194}
        holds={holds}
        detents={detents && [...detents]}
      />
    );
    const shell = await mount(sheetOf(140));
    const panel = panelOf(shell);
    const grip = panel.getByRole("slider");
    const tall = async () => (await panel.boundingBox())!.height;
    // 16 over what it holds and 16 under it, and the panel's line over and under it.
    await expect.poll(tall).toBeCloseTo(140 + 32 + 2 * EDGE, 0);
    await expect(grip).toHaveCount(0);
    await shell.update(sheetOf(400));
    await expect(grip).toBeVisible();
    await expect.poll(tall).toBeGreaterThan(400);
    await shell.update(sheetOf(180));
    await expect(grip).toHaveCount(0);
    await expect.poll(tall).toBeCloseTo(180 + 32 + 2 * EDGE, 0);
    await shell.update(sheetOf(140));
    await expect.poll(tall).toBeCloseTo(140 + 32 + 2 * EDGE, 0);
  });
}
