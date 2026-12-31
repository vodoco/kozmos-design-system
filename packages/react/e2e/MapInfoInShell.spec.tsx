import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { ExitAndInformation } from "./MapInfoInShell.fixture";

const box = async (part: Locator) => {
  await expect(part).toBeVisible();
  const { x, y, width, height } = (await part.boundingBox())!;
  return { left: x, top: y, right: x + width, bottom: y + height };
};

// MapInfo's button stood over the corner, on whatever the shell held there.
for (const [width, height] of [
  [1210, 834],
  [834, 1210],
] as const)
  for (const dir of ["ltr", "rtl"] as const)
    test(`Exit building stands above Information, and neither covers the other: ${width} by ${height}, ${dir}`, async ({
      mount,
      page,
    }) => {
      await page.setViewportSize({ width: width + 16, height: height + 16 });
      const component = await mount(
        <ExitAndInformation width={width} height={height} dir={dir} />,
      );
      const information = component.getByRole("button", {
        name: "Information",
        exact: true,
      });
      const [exit, info, compass, shell] = [
        await box(component.getByRole("button", { name: "Exit Main Mall" })),
        await box(information),
        await box(component.getByRole("button", { name: "Compass" })),
        await box(page.locator("[data-map-screen]")),
      ];
      expect(info.top - exit.bottom).toBeCloseTo(16, 0);
      expect(compass.top - info.bottom).toBeCloseTo(16, 0);
      // One edge for the three, 16 from the map's end.
      for (const part of [exit, info, compass])
        expect(
          dir === "ltr" ? shell.right - part.right : part.left - shell.left,
        ).toBeCloseTo(16, 0);

      // Opened and closed, the column stands where it stood, and the button
      // has the focus back.
      await information.click();
      const dialog = component.getByRole("dialog", { name: "About this map" });
      await expect(dialog).toBeVisible();
      await expect(information).toBeHidden();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(information).toBeFocused();
      await expect
        .poll(async () => (await box(information)).top)
        .toBeCloseTo(info.top, 0);
    });
