import { expect, test } from "@playwright/experimental-ct-react";
import type { Locator, Page } from "@playwright/test";
import { KioskPopups } from "./KioskPopups.fixture";

/**
 * A kiosk is drawn with `zoom: 1.8`, and a part that places something, or
 * follows a finger, reckons in two kinds of pixel: the page's, which a box and
 * a pointer are given in, and its own. Each is held against the same part at
 * the touch size, which has one kind.
 */

const ZOOM = { touch: 1, kiosk: 1.8 } as const;

const box = async (of: Locator) => {
  const at = (await of.boundingBox())!;
  return { ...at, right: at.x + at.width, middle: at.x + at.width / 2 };
};

/** A page whose browser zooms `rem`: Safari's has since 26.4. */
const zoomsRem = (page: Page) =>
  page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("div"));
    probe.style.cssText = "zoom: 2; width: 1rem; position: absolute";
    const { width } = probe.getBoundingClientRect();
    probe.remove();
    return width === 32;
  });

for (const density of ["touch", "kiosk"] as const)
  for (const dir of ["ltr", "rtl"] as const)
    test(`${density}, ${dir}: lists, arrows and drags keep to what they belong to`, async ({
      mount,
      page,
    }) => {
      test.skip(!(await zoomsRem(page)), "not a browser for a kiosk");
      await page.setViewportSize({ width: 960, height: 1100 });
      await mount(<KioskPopups density={density} dir={dir} />);
      const zoom = ZOOM[density];
      const near = (got: number, want: number, what: string) =>
        expect(
          Math.abs(got - want),
          `${what}: ${got}, not ${want}`,
          // A list's own edge is 1 on each side of its field.
        ).toBeLessThanOrEqual(zoom);
      /** Once it has come to rest: an opening part is placed, then grows. */
      const sameMiddle = (one: Locator, other: Locator, what: string) =>
        expect(async () =>
          near((await box(one)).middle, (await box(other)).middle, what),
        ).toPass({ timeout: 3000 });

      await test.step("a Select's list is as wide as its field", async () => {
        // An open list hides the page round it from assistive technology.
        const field = page.getByRole("combobox", {
          name: "Floor",
          includeHidden: true,
        });
        near((await box(field)).width, 200 * zoom, "the field");
        await field.click();
        const list = page.getByRole("listbox");
        await expect(list).toBeVisible();
        await sameMiddle(list, field, "the list");
        await expect
          .poll(async () => Math.round((await box(list)).width / zoom))
          .toBe(200);
        await page.keyboard.press("Escape");
        await expect(list).toHaveCount(0);
      });

      await test.step("a long list follows the keyboard", async () => {
        const field = page.getByRole("combobox", { name: "Door" });
        await field.click();
        const list = page.getByRole("listbox");
        await expect(list).toBeVisible();
        await sameMiddle(list, field, "the list");
        for (let i = 0; i < 20; i += 1) await page.keyboard.press("ArrowDown");
        const row = page.locator(
          `#${await field.getAttribute("aria-activedescendant")}`,
        );
        await expect(async () => {
          const [within, at] = [await box(list), await box(row)];
          expect(at.y).toBeGreaterThanOrEqual(within.y - 1);
          expect(at.y + at.height).toBeLessThanOrEqual(
            within.y + within.height + 1,
          );
        }).toPass();
        await page.keyboard.press("Escape");
        await expect(list).toHaveCount(0);
      });

      await test.step("a popover's arrow points at its button", async () => {
        const button = page.getByRole("button", { name: "Hours" });
        await button.click();
        const arrow = page.getByTestId("arrow");
        await expect(arrow).toBeVisible();
        await sameMiddle(arrow, button, "the arrow");
        await page.keyboard.press("Escape");
        await expect(arrow).toHaveCount(0);
      });

      await test.step("a tooltip's arrow points at its button", async () => {
        const button = page.getByRole("button", { name: "About" });
        await button.hover();
        const arrow = page.locator(
          ".kozmos-tooltip > span[style*='absolute'] > svg",
        );
        await sameMiddle(arrow, button, "the arrow");
        // Away and on: the words wait for a pointer on its way to them.
        await page.mouse.move(2, 2, { steps: 3 });
        await expect(arrow).toHaveCount(0);
      });

      await test.step("a slider's thumb is under the finger", async () => {
        const thumb = page.getByRole("slider", { name: "Zoom" });
        const from = await box(thumb);
        const way = dir === "rtl" ? -1 : 1;
        const to = from.middle + way * 60 * zoom;
        await page.mouse.move(from.middle, from.y + from.height / 2);
        await page.mouse.down();
        await page.mouse.move(to, from.y + from.height / 2, { steps: 6 });
        await page.mouse.up();
        // A step is 2 wide or less, and the thumb is drawn on a step.
        expect(Math.abs((await box(thumb)).middle - to)).toBeLessThan(3 * zoom);
      });

      await test.step("a panel's edge follows the finger", async () => {
        const handle = page.getByRole("separator", {
          name: "Resize the panel",
        });
        const panel = page.getByTestId("panel");
        near((await box(panel)).width, 100 * zoom, "the panel");
        const from = await box(handle);
        const way = dir === "rtl" ? -1 : 1;
        await page.mouse.move(from.middle, from.y + from.height / 2);
        await page.mouse.down();
        await page.mouse.move(
          from.middle + way * 50 * zoom,
          from.y + from.height / 2,
          { steps: 6 },
        );
        await page.mouse.up();
        near((await box(panel)).width, 150 * zoom, "the panel, dragged");
      });
    });
