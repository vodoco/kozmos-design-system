import React from "react";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import { FeatureMenu } from "./ContextMenuHeader.fixture";

/**
 * What only a browser shows of a context menu with a header (GAP-499): real
 * focus and keys, the list drawn over the items, a finger, 320 wide.
 */
test.use({ viewport: { width: 320, height: 640 } });

const parts = (page: Page) => ({
  field: page.getByRole("combobox", { name: "Map feature" }),
  item: (name: string) => page.getByRole("menuitem", { name }),
  log: page.getByTestId("log"),
  map: page.getByTestId("map"),
  menu: page.getByRole("menu", { name: /^Actions for/ }),
  option: (name: string) => page.getByRole("option", { name }),
  panel: page.getByTestId("panel"),
});
const openAt = (page: Page) =>
  parts(page).map.click({ button: "right", position: { x: 40, y: 20 } });

for (const modal of [true, false]) {
  const kind = modal ? "modal" : "not modal";

  test(`by the keyboard: the field, the items and back, a choice that keeps it open, ${kind} (GAP-499)`, async ({
    mount,
    page,
  }) => {
    await mount(<FeatureMenu modal={modal} />);
    const { field, item, log, map, menu, option } = parts(page);
    await map.focus();
    await page.keyboard.press("Shift+F10");
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("ArrowDown");
    await expect(item("Edit")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(item("Copy")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(item("Edit")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute("aria-expanded", "false");
    // The text is selected, so what is typed replaces it.
    await page.keyboard.type("d");
    await expect(field).toHaveValue("d");
    await expect(field).toBeFocused();
    await expect(option("Security desk")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(field).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeVisible();
    await page.keyboard.press("Alt+ArrowDown");
    await expect(field).toHaveAttribute("aria-expanded", "true");
    await field.fill("desk");
    await page.keyboard.press("Enter");
    await expect(menu).toHaveAccessibleName("Actions for Security desk");
    await expect(field).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(log).toHaveText("open, Edit Security desk, shut");
    await expect(map).toBeFocused();
  });

  test(`by the mouse: the list over the items, the choice, then an item, ${kind} (GAP-499)`, async ({
    mount,
    page,
  }) => {
    await mount(<FeatureMenu modal={modal} />);
    const { field, item, log, menu, option } = parts(page);
    await openAt(page);
    await expect(field).toBeFocused();
    await field.click();
    await expect(field).toHaveAttribute("aria-expanded", "true");
    await field.fill("");
    await option("Lift 4").hover();
    await expect(field).toBeFocused();
    await option("Lift 4").click();
    await expect(menu).toHaveAccessibleName("Actions for Lift 4");
    await expect(field).toHaveAttribute("aria-expanded", "false");
    await item("Copy").hover();
    await expect(item("Copy")).toBeFocused();
    await item("Copy").click();
    await expect(log).toHaveText("open, Copy Lift 4, shut");
  });
}

for (const picker of ["combobox", "select"] as const) {
  test(`a press beside the open list, on an item under it, shuts the list and chooses nothing; the next one chooses, ${picker} (GAP-499)`, async ({
    mount,
    page,
  }) => {
    await mount(<FeatureMenu few picker={picker} />);
    const { field, item, log, menu, panel } = parts(page);
    await openAt(page);
    await panel.evaluate((element) =>
      Promise.all(element.getAnimations().map((a) => a.finished)),
    );
    const last = (await item("Delete").boundingBox())!;
    const [x, y] = [last.x + last.width / 2, last.y + last.height / 2];
    await field.click();
    await expect(page.getByRole("option").last()).toBeVisible();
    await page.mouse.move(x, y);
    // The list is short enough to leave the last item in view.
    const list = (await page.getByRole("listbox").boundingBox())!;
    expect(list.y + list.height).toBeLessThan(y);
    await page.mouse.down();
    await page.waitForTimeout(80);
    await page.mouse.up();
    await expect(field).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeVisible();
    await expect(log).toHaveText("open");
    await item("Delete").click();
    await expect(log).toHaveText("open, Delete Gate A12, shut");
  });
}

test("a Select in it: its list over the menu, the focus back on it, a choice that keeps it open (GAP-499)", async ({
  mount,
  page,
}) => {
  await mount(<FeatureMenu picker="select" />);
  const { field, item, log, menu, option } = parts(page);
  await openAt(page);
  await expect(field).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(item("Edit")).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(field).toBeFocused();
  await field.click();
  await option("Gate A14").click();
  await expect(field).toBeFocused();
  await expect(menu).toHaveAccessibleName("Actions for Gate A14");
  await page.keyboard.press("Enter");
  await expect(option("Lift 4")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(option("Lift 4")).toHaveCount(0);
  await expect(menu).toBeVisible();
  await expect(field).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(log).toHaveText("open, Edit Gate A14, shut");
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`a submenu keeps its own keys, and the header takes none of them, ${dir} (GAP-499)`, async ({
    mount,
    page,
  }) => {
    await mount(<FeatureMenu dir={dir} />);
    const { field, item, log } = parts(page);
    const [into, back] =
      dir === "ltr" ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
    await openAt(page);
    await expect(field).toBeFocused();
    for (const name of ["Edit", "Copy", "Move to level"]) {
      await page.keyboard.press("ArrowDown");
      await expect(item(name)).toBeFocused();
    }
    await page.keyboard.press(into);
    await expect(item("Level 1")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(item("Level 1")).toBeFocused();
    await page.keyboard.press(back);
    await expect(item("Move to level")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(field).toBeFocused();
    // In the field these move the caret.
    await page.keyboard.press(into);
    await expect(field).toBeFocused();
    await expect(log).toHaveText("open");
  });

  for (const theme of ["light", "dark"] as const) {
    test(`it fits 320, the field in line with the items' edge, and axe finds nothing, ${theme} ${dir} (GAP-499)`, async ({
      mount,
      page,
    }) => {
      await mount(<FeatureMenu dir={dir} theme={theme} />);
      const { field, menu, panel } = parts(page);
      await openAt(page);
      await expect(field).toBeFocused();
      // As it stands once it has opened.
      await panel.evaluate((element) =>
        Promise.all(element.getAnimations().map((a) => a.finished)),
      );
      const box = (await panel.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
      expect(box.width).toBeGreaterThanOrEqual(256);
      const read = await panel.evaluate((element) => {
        const frame = element.querySelector("input")!;
        let shell: Element = frame;
        while (
          getComputedStyle(shell).borderTopWidth === "0px" &&
          shell !== element
        )
          shell = shell.parentElement!;
        const outer = element.getBoundingClientRect();
        const inner = shell.getBoundingClientRect();
        return {
          panel: parseFloat(getComputedStyle(element).borderTopLeftRadius),
          field: parseFloat(getComputedStyle(shell).borderTopLeftRadius),
          top: inner.top - outer.top,
          left: inner.left - outer.left,
          right: outer.right - inner.right,
        };
      });
      // The corner rule: the space around the field is the corners' difference.
      expect(read.panel - read.field).toBeCloseTo(8, 0);
      // 8 inside the panel's 1 edge.
      for (const gap of [read.top, read.left, read.right])
        expect(gap).toBeCloseTo(9, 0);
      await expect(menu).toBeVisible();
      const { violations } = await new AxeBuilder({ page })
        .include("[data-testid=panel]")
        .analyze();
      expect(violations.map(({ id }) => id)).toEqual([]);
      await field.click();
      await expect(field).toHaveAttribute("aria-expanded", "true");
      const list = (await page.getByRole("listbox").boundingBox())!;
      expect(list.x).toBeGreaterThanOrEqual(0);
      expect(list.x + list.width).toBeLessThanOrEqual(320);
    });
  }
}

test.describe("by a finger", () => {
  test.use({ hasTouch: true });
  test("the list opens on a tap, a tap chooses, and an item acts on it (GAP-499)", async ({
    mount,
    page,
  }) => {
    await mount(<FeatureMenu />);
    const { field, item, log, map, menu, option } = parts(page);
    await map.focus();
    await page.keyboard.press("Shift+F10");
    await expect(field).toBeFocused();
    expect((await field.boundingBox())!.height).toBeGreaterThan(20);
    await field.tap();
    await expect(field).toHaveAttribute("aria-expanded", "true");
    await field.fill("stairs");
    await option("Stairs 2").tap();
    await expect(menu).toHaveAccessibleName("Actions for Stairs 2");
    await item("Copy").tap();
    await expect(log).toHaveText("open, Copy Stairs 2, shut");
  });
});
