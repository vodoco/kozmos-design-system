import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { boxOf } from "./drawn";
import {
  AssistantDensityFixture,
  BesideAPanelFixture,
  HeaderActionsFixture,
} from "./AssistantHeader.fixture";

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

for (const [width, text] of [
  [320, 1.5],
  [390, 1.5],
  [430, 1.5],
  [320, 2],
  [390, 2],
] as const)
  for (const dir of ["ltr", "rtl"] as const)
    for (const labelled of [false, true])
      test(`at ${text} times the text, inside ${width}, ${dir}, ${labelled ? "actions" : "one action"} leave the title its line (GAP-501)`, async ({
        mount,
        page,
      }) => {
        // Beside the title they left it 94 of 390 at 1.5, and 6 at twice.
        await mount(
          <HeaderActionsFixture
            dir={dir}
            labelled={labelled}
            text={text}
            width={width}
          />,
        );
        const frame = await boxOf(page.getByTestId("frame"));
        const title = await boxOf(page.getByRole("heading"));
        const close = await boxOf(
          page.getByRole("button", { name: "Close assistant" }),
        );
        const last = await boxOf(
          page.getByRole("button", { name: "Start again" }),
        );
        const rem = 16 * text;
        // The title has all that the mark and the close leave, and is whole.
        const room =
          width - rem * 2 - rem * 2 - (close.right - close.left) - rem;
        expect(title.right - title.left).toBeCloseTo(room, 0);
        expect(
          await page
            .getByRole("heading")
            .evaluate((title) => title.scrollWidth - title.clientWidth),
        ).toBe(0);
        // The close keeps the header's end, and the last action stands under it.
        const end =
          dir === "rtl" ? close.left - frame.left : frame.right - close.right;
        expect(end).toBeCloseTo(rem, 0);
        expect(last.top).toBeGreaterThanOrEqual(
          Math.max(title.bottom, close.bottom) + rem / 2 - 0.5,
        );
        expect(
          dir === "rtl" ? last.left - frame.left : frame.right - last.right,
        ).toBeCloseTo(rem, 0);
        expect(
          await page
            .getByRole("region", { name: /^Assistant for/ })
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

for (const [width, dir, density] of [
  [320, "ltr", "touch"],
  [320, "rtl", "touch"],
  [375, "ltr", "touch"],
  [375, "rtl", "touch"],
  [375, "ltr", "compact"],
  [375, "rtl", "compact"],
] as const)
  test(`headerVariant="panel" stands where a product's side panel's header stands, ${width} wide, ${dir}, ${density} (GAP-506)`, async ({
    mount,
  }) => {
    const look = await mount(
      <BesideAPanelFixture density={density} dir={dir} width={width} />,
    );
    /** Where a panel's header draws, from the panel's own reading side and top. */
    const read = (panel: string, action: string) =>
      look.getByTestId(panel).evaluate(
        (box, { action, dir }) => {
          const frame = box.getBoundingClientRect();
          const from = (rect: DOMRect) => ({
            start:
              dir === "rtl" ? frame.right - rect.right : rect.left - frame.left,
            top: rect.top - frame.top,
            width: rect.width,
            height: rect.height,
          });
          const heading = box.querySelector("h1,h2,h3,h4,h5,h6")!;
          // From the reading side, where its first letter stands.
          const words = document.createRange();
          words.selectNodeContents(heading);
          const { start, top, height } = from(words.getBoundingClientRect());
          const { fontSize, fontWeight, lineHeight } =
            getComputedStyle(heading);
          const named = (name: string) =>
            from(
              box
                .querySelector(`[aria-label="${name}"]`)!
                .getBoundingClientRect(),
            );
          return {
            title: { start, top, height },
            type: [fontSize, lineHeight, fontWeight],
            action: named(action),
            last: named("Collapse"),
          };
        },
        { action, dir },
      );
    const product = await read("product", "Add");
    const assistant = await read("assistant", "Start again");
    expect(product.title.start).toBeCloseTo(16, 0);
    expect(product.last.start + product.last.width).toBeCloseTo(width - 16, 0);
    expect(assistant).toEqual(product);
  });

test.describe("the assistant's density (GAP-500)", () => {
  // A finger's: what a control answers to there is what is measured.
  test.use({ hasTouch: true });

  const NAMES = {
    field: "Ask the assistant",
    microphone: "Start voice conversation",
    send: "Send",
    close: "Close assistant",
    pageField: "The page's field",
    pageButton: "The page's button",
  };
  /** Each control's size, and how far from its middle up it still answers. */
  const read = (look: import("@playwright/test").Locator) =>
    look.evaluate((root, names) => {
      const size = (element: Element) => {
        const { width, height } = element.getBoundingClientRect();
        return [width, height];
      };
      const named = (name: string) =>
        root.querySelector(`[aria-label="${name}"]`)!;
      const reach = (element: Element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        const x = left + width / 2;
        const answers = (y: number) => {
          const hit = document.elementFromPoint(x, y);
          return hit === element || element.contains(hit);
        };
        let up = 0;
        while (up < 60 && answers(top + height / 2 - up - 0.5)) up += 0.5;
        return up - height / 2;
      };
      // The field's pill, and the bar with its line on top.
      const pill = named(names.field).parentElement!;
      return {
        bar: size(pill.parentElement!)[1],
        field: size(pill)[1],
        microphone: size(named(names.microphone)),
        send: size(named(names.send)),
        close: size(named(names.close)),
        beyond: {
          microphone: reach(named(names.microphone)),
          send: reach(named(names.send)),
          close: reach(named(names.close)),
          pageButton: reach(named(names.pageButton)),
        },
        pageField: size(named(names.pageField))[1],
        pageButton: size(named(names.pageButton)),
      };
    }, NAMES);

  for (const density of [undefined, "touch"] as const)
    test(`touch on a compact page${density ? ", asked for" : ""}: 44 all along, as on a touch page`, async ({
      mount,
    }) => {
      const compact = await read(
        await mount(
          <AssistantDensityFixture density={density} page="compact" />,
        ),
      );
      expect(compact).toMatchObject({
        bar: 69,
        field: 44,
        microphone: [44, 44],
        send: [44, 44],
        close: [44, 44],
        pageField: 40,
      });
    });

  for (const [page, density] of [
    ["compact", "inherit"],
    ["touch", "compact"],
  ] as const)
    test(`${density} on a ${page} page: the compact page's own sizes in a bar 12 slimmer`, async ({
      mount,
    }) => {
      const look = await mount(
        <AssistantDensityFixture density={density} page={page} />,
      );
      const drawn = await read(look);
      expect(drawn).toMatchObject({
        bar: 57,
        field: 40,
        microphone: [40, 40],
        send: [40, 40],
        close: [32, 32],
      });
      if (page === "compact") {
        expect(drawn.field).toBe(drawn.pageField);
        expect(drawn.close).toEqual(drawn.pageButton);
        // No control answers to less around it than the page's own does.
        for (const own of ["microphone", "send", "close"] as const)
          expect(drawn.beyond[own], own).toBeGreaterThanOrEqual(
            drawn.beyond.pageButton,
          );
      }
    });
});
