import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { boxOf } from "./drawn";
import { HeaderActionsFixture } from "./AssistantHeader.fixture";

// The assistant panel's header as a browser lays it out.

for (const width of [320, 375])
  for (const dir of ["ltr", "rtl"] as const)
    for (const labelled of [false, true])
      test(`actions stand between the title and the close, inside ${width}, ${dir}${labelled ? ", one with words" : ""} (GAP-501)`, async ({
        mount,
      }) => {
        const look = await mount(
          <HeaderActionsFixture dir={dir} labelled={labelled} width={width} />,
        );
        const frame = await boxOf(look.getByTestId("frame"));
        /** From the reading side: how far in a box starts and ends. */
        const along = async (
          target: import("@playwright/test").Locator,
        ): Promise<[number, number]> => {
          const box = await boxOf(target);
          return dir === "rtl"
            ? [frame.right - box.right, frame.right - box.left]
            : [box.left - frame.left, box.right - frame.left];
        };
        const title = await along(look.getByRole("heading"));
        const close = await along(
          look.getByRole("button", { name: "Close assistant" }),
        );
        const names = labelled
          ? ["New conversation", "Start again"]
          : ["Start again"];
        const actions = await Promise.all(
          names.map((name) => along(look.getByRole("button", { name }))),
        );
        // The title gives way: it is cut short 8 before the first of them.
        expect(title[1]).toBeLessThanOrEqual(
          Math.min(...actions.map(([start]) => start)) - 8 + 0.5,
        );
        for (const [, end] of actions)
          expect(end).toBeLessThanOrEqual(close[0] - 8 + 0.5);
        expect(close[1]).toBeCloseTo(width - 16, 0);
        // Nothing leaves the panel, or lies over the mark at its start.
        expect(Math.min(...actions.map(([start]) => start))).toBeGreaterThan(
          48,
        );
        expect(
          await look
            .getByRole("region")
            .evaluate((panel) => panel.scrollWidth - panel.clientWidth),
        ).toBe(0);
      });

test("Tab goes through the actions, then the close, then the thread (GAP-501)", async ({
  mount,
  page,
}) => {
  const look = await mount(<HeaderActionsFixture labelled width={375} />);
  await look.getByRole("region").focus();
  const reached: (string | null)[] = [];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Tab");
    reached.push(
      await page.evaluate(
        () =>
          document.activeElement?.getAttribute("aria-label") ??
          document.activeElement?.textContent ??
          null,
      ),
    );
  }
  expect(reached).toEqual([
    "New conversation",
    "Start again",
    "Close assistant",
    "In the thread",
  ]);
});
