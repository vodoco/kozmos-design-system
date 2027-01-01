import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/experimental-ct-react";
import { TooltipInLandmark, TooltipInPopover } from "./TooltipLayers.fixture";

/** What is drawn on top at each corner and the middle of an element's box. */
const coveredAt = (element: HTMLElement) => {
  const box = element.getBoundingClientRect();
  const inset = 3;
  const points = {
    start: [box.left + inset, box.top + box.height / 2],
    middle: [box.left + box.width / 2, box.top + box.height / 2],
    end: [box.right - inset, box.top + box.height / 2],
    top: [box.left + box.width / 2, box.top + inset],
    bottom: [box.left + box.width / 2, box.bottom - inset],
  } as const;
  return Object.entries(points)
    .filter(([, [x, y]]) => {
      const top = document.elementFromPoint(x, y);
      return !top || !element.contains(top);
    })
    .map(([name]) => name);
};

test.describe("a tooltip opened from inside a popover (GAP-323)", () => {
  const cases = {
    "in a ThemeProvider": {},
    "without one": { themed: false },
    "over a modal popover": { modal: true },
    "over a popover in a container of the page's": { ownPortal: true },
    "over rows that scroll": { scrolls: true },
    "over rows that scroll, without a ThemeProvider": {
      scrolls: true,
      themed: false,
    },
  };
  for (const [name, props] of Object.entries(cases))
    test(name, async ({ mount, page }) => {
      await mount(<TooltipInPopover {...props} />);
      await page.getByRole("button", { name: "Client type" }).click();
      const list = page.getByRole("dialog", { name: "Client types" });
      await expect(list).toBeVisible();
      const mark = page.getByRole("button", { name: "About kiosks" });
      // Brought into view first: a tooltip closes as what holds it scrolls.
      await mark.scrollIntoViewIfNeeded();
      await page.waitForTimeout(100);
      await mark.hover();
      const words = page.getByTestId("words");
      await expect(words).toBeVisible();
      await expect
        .poll(() => words.evaluate(coveredAt), { timeout: 3000 })
        .toEqual([]);
      // It really does lie over the list, or nothing was asked.
      const [over, under] = [
        await words.boundingBox(),
        await list.boundingBox(),
      ];
      expect(over!.x).toBeLessThan(under!.x + under!.width);
      expect(over!.x + over!.width).toBeGreaterThan(under!.x);
    });
});

/**
 * An open tooltip is drawn at the end of the theme, outside the page's
 * landmarks, which axe's `region` rule reports (GAP-330). An app that keeps one
 * open gives it the landmark it belongs to.
 */
test.describe("a tooltip held open", () => {
  for (const inMain of [false, true])
    test(
      inMain
        ? "is in the landmark it is given"
        : "is outside the landmarks when it is given none",
      async ({ mount, page }) => {
        await mount(<TooltipInLandmark inMain={inMain} />);
        const words = page.getByTestId("words");
        await expect(words).toBeVisible();
        const { violations } = await new AxeBuilder({ page })
          .withRules(["region"])
          .analyze();
        const outside = violations.flatMap((v) => v.nodes.map((n) => n.html));
        // The theme's portal, where the words are, or nothing at all.
        expect(outside).toEqual(
          inMain ? [] : [expect.stringContaining("data-kozmos-portal")],
        );
        await expect.poll(() => words.evaluate(coveredAt)).toEqual([]);
        await expect(
          page.getByRole("button", { name: "Adjust" }),
        ).toHaveAccessibleDescription("Keep holding Shift for multi-selection");
      },
    );
});
