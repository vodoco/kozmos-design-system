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

  test(`a desktop: the turn, the summary and the steps in one panel (decision 338), ${dir}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 1300, height: 640 });
    const shell = await mount(
      <WalkedRoute width={1280} height={600} dir={dir} opens={false} />,
    );
    const [card, panel] = [turnOf(shell), panelOf(shell)];
    const [turn, whole, end] = [
      await box(card),
      await box(panel),
      await box(panel.getByRole("button", { name: "End" })),
    ];
    expect([turn.left, turn.top, turn.right]).toEqual([
      whole.left,
      whole.top,
      whole.right,
    ]);
    await expect(card.getByRole("button")).toHaveCount(0);
    expect(end.top - turn.bottom - EDGE).toBeCloseTo(16, 0);
    // The steps scroll under the summary, which stays.
    await panel.getByText("Walk past shop 14").scrollIntoViewIfNeeded();
    await expect(panel.getByText("Walk past shop 14")).toBeInViewport();
    expect((await box(panel.getByRole("button", { name: "End" }))).top).toBe(
      end.top,
    );
    expect((await box(card)).top).toBe(turn.top);
  });
}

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
  const shell = await mount(
    <WalkedRoute width={1280} height={600} opens={false} />,
  );
  const panel = panelOf(shell);
  const steps = panel.getByRole("group", { name: "Directions" });
  await panel.getByRole("button", { name: "End" }).focus();
  await page.keyboard.press("Tab");
  await expect(steps).toBeFocused();
  await page.keyboard.press("End");
  await expect(panel.getByText("Walk past shop 14")).toBeInViewport();
  await shell.update(<WalkedRoute width={1280} height={980} opens={false} />);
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
