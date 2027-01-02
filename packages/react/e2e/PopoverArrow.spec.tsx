import { expect, test } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { PointedPopover } from "./PopoverArrow.fixture";

/** What the browser draws the bubble's border and its pointer's line in. */
const drawn = async (page: Page) => {
  const bubble = page.getByTestId("bubble");
  await expect(bubble).toBeVisible();
  return bubble.evaluate((element) => ({
    border: getComputedStyle(element).borderTopColor,
    line: getComputedStyle(element.querySelector(".kozmos-arrow-edge")!).fill,
  }));
};

test.describe("A popover's pointer", () => {
  test("its line is the colour of the popover's border", async ({
    mount,
    page,
  }) => {
    await mount(<PointedPopover />);
    const { border, line } = await drawn(page);
    expect(line).toBe(border);
  });

  test("an app that gives the popover another border gives the line it too", async ({
    mount,
    page,
  }) => {
    await mount(<PointedPopover edge="rgb(200, 30, 30)" />);
    expect(await drawn(page)).toEqual({
      border: "rgb(200, 30, 30)",
      line: "rgb(200, 30, 30)",
    });
  });
});
