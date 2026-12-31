import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { SideItems } from "./NavigationItemSide.fixture";

// GAP-602: a side item's words start 8 after its icon, in either direction.
for (const dir of ["ltr", "rtl"] as const)
  test(`${dir}: a side item's words start 8 after its icon (GAP-602)`, async ({
    mount,
    page,
  }) => {
    await mount(<SideItems dir={dir} />);
    for (const words of ["Search", "Messages"]) {
      const gap = await page
        .getByText(words, { exact: true })
        .evaluate((label, rtl) => {
          const icon = label.parentElement!.querySelector("svg")!;
          const range = document.createRange();
          range.selectNodeContents(label);
          const text = range.getBoundingClientRect();
          const mark = icon.getBoundingClientRect();
          return rtl ? mark.left - text.right : text.left - mark.right;
        }, dir === "rtl");
      expect(gap, words).toBeCloseTo(8, 0);
    }
  });
