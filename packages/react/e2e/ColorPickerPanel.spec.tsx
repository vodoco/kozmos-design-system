import { expect, test } from "@playwright/experimental-ct-react";
import type { Locator, Page } from "@playwright/test";
import { ColorPickerPanelFixture } from "./ColorPickerPanel.fixture";

const said = (page: Page, what: "value" | "heard" | "events") =>
  page.getByTestId(what);
const box = (page: Page, name: string) =>
  page.getByLabel(name, { exact: true });
const middle = async (part: Locator) => {
  const at = (await part.boundingBox())!;
  return { x: at.x + at.width / 2, y: at.y + at.height / 2 };
};

for (const [format, name] of [
  ["hsl", "Hue value"],
  ["hex", "Hex value"],
] as const)
  test(`${name}: its focus ring is a field's, not the browser's (GAP-622)`, async ({
    mount,
    page,
  }) => {
    await mount(<ColorPickerPanelFixture format={format} />);
    const ring = (field: Locator) =>
      field.evaluate((element) => {
        const { boxShadow, outlineStyle, outlineColor } =
          getComputedStyle(element);
        return { boxShadow, outlineStyle, outlineColor };
      });
    const plain = page.getByRole("textbox", { name: "Plain" });
    await plain.press("a");
    const wanted = await ring(plain);
    expect(wanted.boxShadow).not.toBe("none");
    await box(page, name).press("ArrowUp");
    await expect(box(page, name)).toBeFocused();
    await expect.poll(() => ring(box(page, name))).toEqual(wanted);
  });

test("half a hex stays in its box until it is left, and changes nothing else (GAP-622)", async ({
  mount,
  page,
}) => {
  await mount(<ColorPickerPanelFixture format="hex" />);
  const hex = box(page, "Hex value");
  const field = page.getByRole("textbox", { name: "Accent", exact: true });
  await hex.fill("");
  await hex.pressSequentially("#0F");
  await expect(hex).toHaveValue("#0F");
  await expect(field).toHaveValue("#135BEC");
  await expect(said(page, "heard")).toHaveText("");
  await hex.blur();
  await expect(hex).toHaveValue("#135BEC");
  // A whole one is the colour with its last letter, three as six once left.
  await hex.fill("#0f7");
  await expect(hex).toHaveValue("#0f7");
  await expect(field).toHaveValue("#00FF77");
  await hex.blur();
  await expect(hex).toHaveValue("#00FF77");
  await expect(said(page, "heard")).toHaveText("#00FF77");
});

test("a number's box can be emptied and typed again: the colour waits for a number (GAP-622)", async ({
  mount,
  page,
}) => {
  await mount(<ColorPickerPanelFixture format="rgb" />);
  const red = box(page, "Red value");
  await red.focus();
  await red.press("ControlOrMeta+a");
  await red.press("Backspace");
  await expect(red).toHaveValue("");
  await expect(said(page, "heard")).toHaveText("");
  await red.press("9");
  await expect(red).toHaveValue("9");
  await expect(said(page, "value")).toHaveText("#095BEC");
  // Past its end, what was typed stays and the colour takes the end.
  await red.fill("500");
  await expect(red).toHaveValue("500");
  await expect(said(page, "value")).toHaveText("#FF5BEC");
  await red.blur();
  await expect(red).toHaveValue("255");
  await red.fill("");
  await red.blur();
  await expect(red).toHaveValue("255");
  await expect(said(page, "value")).toHaveText("#FF5BEC");
});

test("a finger that moves on the square chooses, and the page stands still", async ({
  mount,
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium sends a finger");
  await mount(<ColorPickerPanelFixture format="hsl" />);
  const square = page.getByRole("button", {
    name: "Choose saturation and lightness",
  });
  const from = await middle(square);
  const cdp = await page.context().newCDPSession(page);
  const finger = (y: number) => [
    { x: from.x, y, radiusX: 12, radiusY: 12, id: 1 },
  ];
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: finger(from.y),
  });
  for (let step = 1; step <= 10; step += 1) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: finger(from.y - step * 5),
    });
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(200);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await cdp.detach();
  // 50 up a square of 144, from its middle.
  await expect
    .poll(async () => Number(await box(page, "Lightness value").inputValue()))
    .toBeGreaterThan(80);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

for (const [part, name] of [
  ["the square", "Choose saturation and lightness"],
  ["the hue", "Hue"],
] as const)
  test(`analytics hears of a drag on ${part} once, as it ends, and the owner all along`, async ({
    mount,
    page,
  }) => {
    await mount(<ColorPickerPanelFixture format="hsl" />);
    const from = await middle(
      page.getByRole(part === "the hue" ? "slider" : "button", {
        name,
        exact: true,
      }),
    );
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let step = 1; step <= 5; step += 1)
      await page.mouse.move(from.x - step * 8, from.y);
    await expect
      .poll(
        async () => (await said(page, "heard").innerText()).split(" ").length,
      )
      .toBeGreaterThan(3);
    await expect(said(page, "events")).toHaveText("");
    await page.mouse.up();
    const value = await said(page, "value").innerText();
    await expect(said(page, "events")).toHaveText(`color_changed ${value}`);
    // A key after it is a choice of its own, told at once.
    await page
      .getByRole(part === "the hue" ? "slider" : "button", {
        name,
        exact: true,
      })
      .press("ArrowRight");
    const next = await said(page, "value").innerText();
    await expect(said(page, "events")).toHaveText(
      `color_changed ${value}|color_changed ${next}`,
    );
  });
