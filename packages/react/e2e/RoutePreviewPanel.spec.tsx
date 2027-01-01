import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import {
  RoutePreviewInDirection,
  RoutePreviewOfTwo,
  RoutePreviewWithOptions,
} from "./RoutePreviewPanel.fixture";

// Back points to the start edge: left, left to right, and right, right to
// left. The arrow is drawn pointing left, so right to left it is mirrored,
// as SwiftUI's arrow.backward and Compose's AutoMirrored ArrowBack are. The
// rule scales by 1 - 2 * --kozmos-rtl, so left to right it is the identity,
// not none.
for (const dir of ["ltr", "rtl"] as const) {
  test(`the back arrow points to the start edge, ${dir}`, async ({ mount }) => {
    const component = await mount(<RoutePreviewInDirection dir={dir} />);
    const arrow = component
      .getByRole("button", { name: "Back" })
      .locator("svg");
    await expect(arrow).toHaveCSS(
      "transform",
      dir === "rtl" ? "matrix(-1, 0, 0, 1, 0, 0)" : "matrix(1, 0, 0, 1, 0, 0)",
    );
  });
}

/** Which options stand whole in the list, and which is at its start. */
const optionsIn = (list: Locator) =>
  list.evaluate((ul) => {
    const box = ul.getBoundingClientRect();
    const rtl = getComputedStyle(ul).direction === "rtl";
    const ways = [...ul.children].map((item) => item.getBoundingClientRect());
    return {
      whole: ways.flatMap(({ left, right }, index) =>
        left >= box.left - 1 && right <= box.right + 1 ? [index + 1] : [],
      ),
      start:
        ways.findIndex(({ left, right }) =>
          rtl
            ? Math.abs(box.right - right) <= 1
            : Math.abs(left - box.left) <= 1,
        ) + 1,
    };
  });

for (const dir of ["ltr", "rtl"] as const) {
  test(`Tab onto an option that shows in part brings it whole into view, ${dir} (GAP-587)`, async ({
    mount,
    page,
  }) => {
    const component = await mount(<RoutePreviewWithOptions dir={dir} />);
    const list = component.getByRole("list");
    expect(await optionsIn(list)).toEqual({ whole: [1], start: 1 });
    // On from the panel's start, over each option, and back over them.
    const ways = [1, 2, 3, 4, 3, 2, 1];
    for (const [index, way] of ways.entries()) {
      await page.keyboard.press(index > 3 ? "Shift+Tab" : "Tab");
      const option = component.getByRole("button", { name: `Way ${way}` });
      await expect(option).toBeFocused();
      await expect
        .poll(async () => (await optionsIn(list)).whole, {
          message: `press ${index + 1}, Way ${way}`,
        })
        .toContain(way);
    }
    expect((await optionsIn(list)).start).toBe(1);
  });

  // The card under a press stays under it, or the press is lost.
  test(`a press on an option that shows in part chooses it where it stands, ${dir} (GAP-587)`, async ({
    mount,
    page,
  }) => {
    const component = await mount(<RoutePreviewWithOptions dir={dir} />);
    const list = component.getByRole("list");
    const option = component.getByRole("button", { name: "Way 2" });
    const [box, own] = [
      (await list.boundingBox())!,
      (await option.boundingBox())!,
    ];
    const x = dir === "rtl" ? box.x + 10 : box.x + box.width - 10;
    await page.mouse.move(x, own.y + own.height / 2);
    await page.mouse.down();
    expect((await optionsIn(list)).start).toBe(1);
    await page.mouse.up();
    await expect(option).toHaveAttribute("aria-pressed", "true");
    expect((await optionsIn(list)).start).toBe(1);
  });

  test(`turned round from ${dir}, the options stand at their new start (GAP-587)`, async ({
    mount,
  }) => {
    const component = await mount(<RoutePreviewWithOptions dir={dir} />);
    const list = component.getByRole("list");
    expect((await optionsIn(list)).start).toBe(1);
    const turn = (to: string) =>
      list.evaluate((ul, to) => {
        ul.closest("[data-testid=turned]")!.setAttribute("dir", to);
      }, to);
    const [other, back] = dir === "ltr" ? ["rtl", "ltr"] : ["ltr", "rtl"];
    for (const to of [other, back]) {
      await turn(to);
      await expect(list).toHaveCSS("direction", to);
      // WebKit would snap it away a frame or two after the turn.
      await list.evaluate(
        () =>
          new Promise<void>((resolve) => {
            let frames = 10;
            const next = () =>
              frames-- ? requestAnimationFrame(next) : resolve();
            next();
          }),
      );
      expect(await optionsIn(list), `turned to ${to}`).toEqual({
        whole: [1],
        start: 1,
      });
    }
  });
}

// A phone 393 wide leaves the panel 353, where the second of two was cut at
// 97 of its 224 with nothing after it (GAP-653). At 402 each is 224, the width
// the phones hold it to (scripts/component-looks/routes.json).
for (const width of [353, 380])
  test(`two ways share the row in a panel ${width} wide, nothing in them cut (GAP-653)`, async ({
    mount,
  }) => {
    const component = await mount(<RoutePreviewOfTwo width={width} />);
    const list = component.getByRole("list");
    expect((await optionsIn(list)).whole).toEqual([1, 2]);
    expect(
      await list.evaluate((ul) =>
        [...ul.querySelectorAll("*")]
          .filter((one) => !one.closest("svg"))
          .filter((one) => one.scrollWidth > one.clientWidth + 1)
          .filter((one) => one.clientWidth > 0)
          .map((one) => one.textContent),
      ),
    ).toEqual([]);
  });

for (const width of [300, 402])
  test(`two ways in a panel ${width} wide keep a width to read, and scroll`, async ({
    mount,
  }) => {
    const component = await mount(<RoutePreviewOfTwo width={width} />);
    const list = component.getByRole("list");
    const ways = await list
      .getByRole("button")
      .evaluateAll((all) =>
        all.map((one) => one.getBoundingClientRect().width),
      );
    const own = width === 402 ? 224 : 136;
    expect(ways).toEqual([own, own]);
    expect((await optionsIn(list)).whole).toEqual([1]);
  });
