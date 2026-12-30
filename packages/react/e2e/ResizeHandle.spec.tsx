import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { boxOf } from "./drawn";
import { ResizablePanel } from "./ResizeHandle.fixture";

// GAP-530: a panel's edge, dragged by a mouse and a finger, worked by keys,
// and what it draws: a line 1 wide that a finger finds 44 round.

const separator = (page: Page) => page.getByRole("separator");
const widthOf = async (page: Page, id = "panel") => {
  const { left, right } = await boxOf(page.getByTestId(id));
  return right - left;
};
const middle = async (page: Page) => {
  const { left, right, top, bottom } = await boxOf(separator(page));
  return { x: (left + right) / 2, y: (top + bottom) / 2 };
};
/** What a span of the handle is drawn with: 0 the line, 1 the grip. */
const drawn = (page: Page, at: 0 | 1) =>
  separator(page)
    .locator("span")
    .nth(at)
    .evaluate((span) => {
      const { opacity, backgroundColor, outlineStyle } = getComputedStyle(span);
      return { opacity, backgroundColor, outlineStyle };
    });
const THEME_600 = "rgb(16, 81, 232)";
/**
 * How far from (x, y) a press still lands on the handle, each way, to the
 * pixel an engine rounds a point to.
 */
const reach = (page: Page, x: number, y: number) =>
  separator(page).evaluate(
    (handle, [atX, atY]) => {
      const on = (px: number, py: number) => {
        const hit = document.elementFromPoint(px, py);
        return hit !== null && handle.contains(hit);
      };
      const far = (dx: number, dy: number) => {
        let by = 0;
        while (by < 200 && on(atX + dx * (by + 1), atY + dy * (by + 1))) by++;
        return by;
      };
      return {
        left: far(-1, 0),
        right: far(1, 0),
        up: far(0, -1),
        down: far(0, 1),
      };
    },
    [x, y] as const,
  );

for (const [name, props, grows] of [
  ["a panel at the start", {}, 1],
  ["a panel at the end", { panelPlacement: "end" }, -1],
  ["a panel at the start, rtl", { dir: "rtl" }, -1],
  ["a panel at the end, rtl", { dir: "rtl", panelPlacement: "end" }, 1],
] as const)
  test(`a mouse drags ${name} and stays on its edge (GAP-530)`, async ({
    mount,
    page,
  }) => {
    await mount(<ResizablePanel {...props} />);
    const { x, y } = await middle(page);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 50 * grows, y, { steps: 5 });
    expect(await widthOf(page)).toBe(250);
    expect((await middle(page)).x).toBeCloseTo(x + 50 * grows, 0);
    // Off the handle and the row: the drag holds, at the most it can be.
    await page.mouse.move(x + 300 * grows, y + 400, { steps: 5 });
    expect(await widthOf(page)).toBe(400);
    await expect(page.getByTestId("kept")).toHaveText("");
    await page.mouse.up();
    await expect(page.getByTestId("kept")).toHaveText("400");
    await page.mouse.move(x, y);
    expect(await widthOf(page)).toBe(400);
    // The keys go the way the handle is seen to move.
    await separator(page).focus();
    await page.keyboard.press(grows === 1 ? "ArrowLeft" : "ArrowRight");
    expect(await widthOf(page)).toBe(384);
  });

test("a mouse finds it 13 wide, and drawn 1 wide until it does (GAP-530)", async ({
  mount,
  page,
}) => {
  await mount(<ResizablePanel />);
  const { left, right, top } = await boxOf(separator(page));
  expect(right - left).toBe(1);
  const { x, y } = await middle(page);
  const strip = await reach(page, x, top + 20);
  expect(Math.abs(strip.left + strip.right + 1 - 13)).toBeLessThan(2);
  expect((await drawn(page, 0)).opacity).toBe("0");
  expect((await drawn(page, 1)).opacity).toBe("0");
  await page.mouse.move(x + 5, y);
  await expect.poll(async () => (await drawn(page, 1)).opacity).toBe("1");
  expect(await drawn(page, 0)).toMatchObject({
    opacity: "1",
    backgroundColor: THEME_600,
  });
  await expect(separator(page)).toHaveCSS("cursor", "col-resize");
});

test("Tab shows where the focus is, a press does not (GAP-530)", async ({
  mount,
  page,
}) => {
  await mount(<ResizablePanel />);
  await page.getByTestId("panel").focus();
  await page.keyboard.press("Tab");
  await expect(separator(page)).toBeFocused();
  await expect.poll(async () => (await drawn(page, 1)).opacity).toBe("1");
  expect((await drawn(page, 1)).outlineStyle).toBe("solid");
  await page.keyboard.press("End");
  expect(await widthOf(page)).toBe(400);
  await page.keyboard.press("Home");
  expect(await widthOf(page)).toBe(160);
  await page.getByTestId("page").focus();
  const { x, y } = await middle(page);
  await page.mouse.click(x, y);
  expect((await drawn(page, 1)).outlineStyle).toBe("none");
});

for (const panelPlacement of ["start", "end"] as const)
  test(`put away, it stands inside the page's ${panelPlacement} edge (GAP-530)`, async ({
    mount,
    page,
  }) => {
    await mount(<ResizablePanel collapsible panelPlacement={panelPlacement} />);
    const { x, y } = await middle(page);
    await page.mouse.click(x, y);
    await expect(page.getByTestId("panel")).toBeHidden();
    await page.mouse.move(300, 280);
    const row = await boxOf(page.getByTestId("row"));
    const grip = await boxOf(separator(page).locator("span").nth(1));
    expect(grip.right - grip.left).toBe(6);
    if (panelPlacement === "start") expect(grip.left).toBe(row.left);
    else expect(grip.right).toBe(row.right);
    // It stays, or nothing would say that a panel is there.
    await expect.poll(async () => (await drawn(page, 1)).opacity).toBe("1");
    const at = await middle(page);
    await page.mouse.click(at.x, at.y);
    expect(await widthOf(page)).toBe(200);
    await expect(page.getByTestId("kept")).toHaveText("0 200");
  });

test("nothing moves by itself under reduced motion (GAP-530)", async ({
  mount,
  page,
}) => {
  await mount(<ResizablePanel />);
  const line = separator(page).locator("span").first();
  await expect(line).toHaveCSS("transition-property", "opacity");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(line).toHaveCSS("transition-duration", "0s");
});

test("forced colours draw the edge, the line and the grip (GAP-530)", async ({
  browserName,
  mount,
  page,
}) => {
  test.skip(
    browserName === "webkit",
    "Playwright emulates forced colours in Chromium alone",
  );
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await mount(<ResizablePanel />);
  const system = (name: string) =>
    page.evaluate((color) => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.cssText = `forced-color-adjust: none; color: ${color}`;
      const read = getComputedStyle(probe).color;
      probe.remove();
      return read;
    }, name);
  await expect(separator(page)).toHaveCSS(
    "background-color",
    await system("CanvasText"),
  );
  await separator(page).focus();
  await page.keyboard.press("ArrowRight");
  for (const at of [0, 1] as const)
    expect(await drawn(page, at)).toMatchObject({
      opacity: "1",
      backgroundColor: await system("Highlight"),
    });
});

test.describe("on touch", () => {
  test.use({ hasTouch: true });

  test("a finger finds the grip 44 round, and the line stays thin (GAP-530)", async ({
    mount,
    page,
  }) => {
    await mount(<ResizablePanel collapsible />);
    const { left, right, top } = await boxOf(separator(page));
    expect(right - left).toBe(1);
    // The grip is seen without a pointer over it.
    expect((await drawn(page, 1)).opacity).toBe("1");
    expect((await drawn(page, 0)).opacity).toBe("0");
    const { x, y } = await middle(page);
    const grip = await reach(page, x, y);
    expect(grip.left + grip.right + 1).toBeGreaterThanOrEqual(44);
    // Past the grip the strip is thin, so the panel keeps its presses.
    const strip = await reach(page, x, top + 20);
    expect(Math.abs(strip.left + strip.right + 1 - 13)).toBeLessThan(2);
    // Put away, the 44 is all on the page's side.
    await page.touchscreen.tap(x, y);
    await expect(page.getByTestId("panel")).toBeHidden();
    const row = await boxOf(page.getByTestId("row"));
    const away = await reach(page, row.left + 1, y);
    expect(away.right).toBeGreaterThanOrEqual(42);
    await page.touchscreen.tap(row.left + 30, y);
    expect(await widthOf(page)).toBe(200);
  });

  test("a finger drags it, the page does not scroll, and a second is ignored (GAP-530)", async ({
    browserName,
    mount,
    page,
  }) => {
    await mount(<ResizablePanel />);
    await expect(separator(page)).toHaveCSS("touch-action", "none");
    test.skip(
      browserName === "webkit",
      "Playwright drives a finger's moves through Chromium's protocol alone",
    );
    const { x, y } = await middle(page);
    const client = await page.context().newCDPSession(page);
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      ...points: { x: number; id: number }[]
    ) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map((point) => ({ ...point, y })),
      });
    // 15 to the side of the line, which only the grip's 44 reaches.
    await touch("touchStart", { x: x + 15, id: 1 });
    await touch("touchMove", { x: x + 40, id: 1 });
    await touch("touchMove", { x: x + 75, id: 1 });
    await expect.poll(() => widthOf(page)).toBe(260);
    await touch("touchStart", { x: x + 75, id: 1 }, { x: x + 50, id: 2 });
    await touch("touchMove", { x: x + 75, id: 1 }, { x: x - 40, id: 2 });
    expect(await widthOf(page)).toBe(260);
    await touch("touchMove", { x: x + 95, id: 1 }, { x: x - 40, id: 2 });
    await expect.poll(() => widthOf(page)).toBe(280);
    await touch("touchEnd");
    await expect(page.getByTestId("kept")).toHaveText("280");
  });
});
