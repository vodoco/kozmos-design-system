import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { boxOf, wordLines } from "./drawn";
import { Fields, OpenDialog } from "./TextSizes.fixture";

// The same text is the same size on every platform, Figma's (decision 300,
// 24 Dec 2026). These two were the web's own: a dialog's title 20 where a
// drawer's is 18, and the map's search field 15 where every field is 14.

const type = (part: Locator) =>
  part.evaluate((el) => {
    const s = getComputedStyle(el);
    return [s.fontSize, s.lineHeight, s.fontWeight].join(" ");
  });

test("a dialog's title is 18 on 24 semibold, level with its close", async ({
  mount,
  page,
}) => {
  await mount(<OpenDialog />);
  const title = page.getByRole("heading", { name: "Delete this level?" });
  expect(await type(title)).toBe("18px 24px 600");
  const [words] = await wordLines(title);
  const close = await boxOf(page.getByRole("button", { name: "Close" }));
  expect(
    Math.abs((words.top + words.bottom) / 2 - (close.top + close.bottom) / 2),
  ).toBeLessThanOrEqual(1);
});

test("the map's search field is 14 on 20, as every field", async ({
  mount,
  page,
}) => {
  await mount(<Fields />);
  const field = await type(page.getByLabel("Name"));
  expect(field).toBe("14px 20px 400");
  expect(await type(page.locator(".kozmos-searchbar-input"))).toBe(field);
});
