import { expect, test } from "@playwright/experimental-ct-react";
import { LeftAlone } from "./InactivityPrompt.fixture";

/**
 * InactivityPrompt in a browser (decision 354): what a touch, the keyboard and
 * the clock do to it, where the focus is, and how it is drawn. The minute and
 * the twenty seconds are its unit tests'; its waits are short here.
 */
const asks = (page: import("@playwright/test").Page) =>
  page.getByRole("dialog", { name: "Still there?" });

test("asks once the screen is left alone, and gives the focus back", async ({
  mount,
  page,
}) => {
  await mount(<LeftAlone after={1} />);
  const field = page.getByLabel("Where to?");
  await field.click();
  await field.press("End");
  // Typing says someone is there, for longer than it waits.
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(300);
    await field.press("x");
    await expect(asks(page)).toHaveCount(0);
  }
  await expect(asks(page)).toBeVisible();
  await expect(asks(page)).toHaveAccessibleDescription(
    /^Starting over in (20|19) seconds\.$/,
  );
  const keep = asks(page).getByRole("button", { name: "Continue" });
  await expect(keep).toBeFocused();
  await keep.press("Enter");
  await expect(asks(page)).toHaveCount(0);
  await expect(page.getByTestId("told")).toHaveText("keep");
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("Harbourxxxxxx");
});

test("a moving finger keeps it away, and answers nothing once it asks", async ({
  mount,
  page,
}) => {
  await mount(<LeftAlone after={1} countdown={2} />);
  for (let i = 0; i < 6; i++) {
    await page.mouse.move(40 + i * 10, 200);
    await page.waitForTimeout(300);
    await expect(asks(page)).toHaveCount(0);
  }
  await expect(asks(page)).toBeVisible();
  // Over the dialog and round it, for the two seconds it gives.
  const since = Date.now();
  while ((await page.getByTestId("told").textContent()) === "") {
    await page.mouse.move(40 + Math.random() * 200, 200);
    await page.waitForTimeout(50);
    expect(Date.now() - since).toBeLessThan(4000);
  }
  await expect(page.getByTestId("told")).toHaveText("timeout");
  await expect(asks(page)).toHaveCount(0);
});

test("Escape and a press outside keep the screen", async ({ mount, page }) => {
  await mount(<LeftAlone after={1} />);
  await expect(asks(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("told")).toHaveText("keep");
  await expect(asks(page)).toHaveCount(0);
  await expect(asks(page)).toBeVisible();
  await page.mouse.click(4, 4);
  await expect(page.getByTestId("told")).toHaveText("keep, keep");
});

test("leaves the focus to a screen that starts over", async ({
  mount,
  page,
}) => {
  await mount(<LeftAlone after={1} />);
  await page.getByLabel("Where to?").click();
  await expect(asks(page)).toBeVisible();
  await asks(page).getByRole("button", { name: "Start over" }).press("Enter");
  await expect(asks(page)).toHaveCount(0);
  await expect(page.getByTestId("told")).toHaveText("pressed");
  await expect(page.locator("body")).toBeFocused();
});

test("its words stand in the middle, over two buttons as wide as it", async ({
  mount,
  page,
}) => {
  await mount(<LeftAlone after={0} countdown={600} />);
  const dialog = asks(page);
  await expect(dialog).toBeVisible();
  // The dialog grows as it opens.
  await dialog.evaluate((box) =>
    Promise.all(box.getAnimations().map(({ finished }) => finished)),
  );
  const at = await dialog.evaluate((box) => {
    const words = (element: Element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const { left, right, height } = range.getBoundingClientRect();
      return { middle: (left + right) / 2, height };
    };
    const rect = box.getBoundingClientRect();
    return {
      middle: rect.left + rect.width / 2,
      width: rect.width,
      words: [...box.querySelectorAll("h2, p")].map(words),
      buttons: [...box.querySelectorAll("button")].map((button) => {
        const { left, right, top, height } = button.getBoundingClientRect();
        return {
          start: left - rect.left,
          end: rect.right - right,
          top,
          height,
        };
      }),
    };
  });
  expect(at.width).toBeLessThanOrEqual(384);
  expect(at.words).toHaveLength(2);
  for (const { middle } of at.words)
    expect(Math.abs(middle - at.middle)).toBeLessThan(1.5);
  expect(at.buttons).toHaveLength(2);
  for (const { start, end, height } of at.buttons) {
    expect(Math.abs(start - end)).toBeLessThan(1);
    expect(height).toBeGreaterThanOrEqual(44);
  }
  expect(at.buttons[1].top).toBeGreaterThan(at.buttons[0].top);
});

test("fits a narrow screen at twice the text, in long words", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await mount(
    <LeftAlone
      after={0}
      countdown={600}
      title="Sind Sie noch da?"
      description={(seconds) =>
        `Diese Streckenführung wird in ${seconds} Sekunden geschlossen.`
      }
      keepLabel="Streckenführung behalten"
      startOverLabel="Von vorne beginnen"
    />,
  );
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const over = await dialog.evaluate((box) => {
    const { left, right } = box.getBoundingClientRect();
    return {
      left,
      right: innerWidth - right,
      inside: box.scrollWidth - box.clientWidth,
    };
  });
  expect(over.left).toBeGreaterThanOrEqual(0);
  expect(over.right).toBeGreaterThanOrEqual(0);
  expect(over.inside).toBeLessThanOrEqual(0);
  const last = dialog.getByRole("button", { name: "Von vorne beginnen" });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 1 });
});
