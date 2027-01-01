import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { RoutePointsFixture } from "./RoutePoints.fixture";

// A route's points, each a place in a field of its own, with stops (decision
// 345, GAP-653). What a press and a key ask for is in RoutePointFields.test.tsx;
// here is what a browser alone can tell: the drag, the sizes and the room.
test.use({ viewport: { width: 402, height: 780 } });

const STOPS = ["coffee", "library"];
const handle = (page: Page, place: string) =>
  page.getByRole("button", { name: `Move ${place}`, exact: true });
/** Move up and Move down, in the place of a point's buttons. */
const steps = (page: Page) =>
  page.getByRole("button", { name: /^Move (up|down)$/ });
/** The places from the start to the end, as the fields are named. */
const order = (page: Page) =>
  page
    .getByRole("listitem")
    .evaluateAll((rows) =>
      rows.map(
        (row) =>
          row
            .querySelector("button")!
            .getAttribute("aria-label")!
            .split(", ")[1],
      ),
    );
const rowStyles = (page: Page) =>
  page.getByRole("listitem").evaluateAll((rows) =>
    rows.map((row) => {
      const { boxShadow, transform, transitionProperty, transitionDuration } =
        getComputedStyle(row);
      return {
        lifted: boxShadow !== "none",
        by: Math.round(new DOMMatrix(transform).m42),
        glides:
          transitionProperty.includes("transform") &&
          parseFloat(transitionDuration) > 0,
      };
    }),
  );
/** Takes a handle and carries it `by` down the page, without letting go. */
const carry = async (page: Page, place: string, by: number) => {
  const box = (await handle(page, place).boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + by, { steps: 6 });
};
const AT_REST = { lifted: false, by: 0, glides: false };

test("a handle dragged lifts its point and moves it where it is let go", async ({
  mount,
  page,
}) => {
  const moves: unknown[] = [];
  await mount(
    <RoutePointsFixture
      stops={STOPS}
      onMove={(...move: unknown[]) => void moves.push(move)}
    />,
  );
  await carry(page, "Coffee", 50);
  // Its own row is carried; the one it passed makes room, a row and a gap.
  await expect
    .poll(() => rowStyles(page))
    .toEqual([
      { lifted: false, by: 0, glides: true },
      { lifted: true, by: 50, glides: false },
      { lifted: false, by: -64, glides: true },
      { lifted: false, by: 0, glides: true },
    ]);
  expect(moves).toEqual([]);
  await page.mouse.up();
  await expect
    .poll(() => order(page))
    .toEqual(["Door 6", "Library", "Coffee", "Dining Hall"]);
  expect(moves).toEqual([["stop-1", 2]]);
  expect(await rowStyles(page)).toEqual(Array(4).fill(AT_REST));
  await expect(handle(page, "Coffee")).toBeFocused();
  await expect(page.getByText("Coffee moved to 3 of 4")).toBeAttached();
});

test("a handle taken by the mouse has the focus with no ring, until a key is pressed", async ({
  mount,
  page,
}) => {
  await mount(<RoutePointsFixture stops={STOPS} />);
  await carry(page, "Coffee", 10);
  await expect(handle(page, "Coffee")).toBeFocused();
  const ringed = () =>
    handle(page, "Coffee").evaluate((one) => one.matches(":focus-visible"));
  expect(await ringed()).toBe(false);
  await page.mouse.up();
  await page.keyboard.press("ArrowDown");
  expect(await ringed()).toBe(true);
});

test("an end is moved past every stop, and no further than the list", async ({
  mount,
  page,
}) => {
  await mount(<RoutePointsFixture stops={STOPS} />);
  await carry(page, "Dining Hall", -600);
  await expect.poll(async () => (await rowStyles(page))[3].by).toBe(-192);
  await page.mouse.up();
  await expect
    .poll(() => order(page))
    .toEqual(["Dining Hall", "Door 6", "Coffee", "Library"]);
  // The browser ends a drag up the list with a click: it is no press on the handle.
  await expect(handle(page, "Dining Hall")).toBeFocused();
  await expect(steps(page)).toHaveCount(0);
});

test("Escape puts a lifted point back, and a short drag moves nothing", async ({
  mount,
  page,
}) => {
  const moves: unknown[] = [];
  await mount(
    <RoutePointsFixture
      stops={STOPS}
      onMove={(...move: unknown[]) => void moves.push(move)}
    />,
  );
  await carry(page, "Coffee", 70);
  await page.keyboard.press("Escape");
  await expect.poll(() => rowStyles(page)).toEqual(Array(4).fill(AT_REST));
  await page.mouse.up();
  await carry(page, "Coffee", 20);
  await page.mouse.up();
  expect(moves).toEqual([]);
  await expect(steps(page)).toHaveCount(0);
});

test("a press on the handle gives Move up and Move down, which stay while they are pressed", async ({
  mount,
  page,
}) => {
  await mount(<RoutePointsFixture stops={STOPS} />);
  const rows = () =>
    page
      .getByRole("listitem")
      .evaluateAll((all) => all.map((row) => row.getBoundingClientRect().top));
  await expect(handle(page, "Library")).toBeVisible();
  const before = await rows();
  await handle(page, "Library").click();
  await expect(steps(page)).toHaveCount(2);
  const up = page.getByRole("button", { name: "Move up" });
  await expect(up).toBeFocused();
  expect(await up.evaluate((one) => one.matches(":focus-visible"))).toBe(false);
  await up.click();
  await expect
    .poll(() => order(page))
    .toEqual(["Door 6", "Library", "Coffee", "Dining Hall"]);
  await expect(up).toBeFocused();
  await up.click();
  await expect
    .poll(() => order(page))
    .toEqual(["Library", "Door 6", "Coffee", "Dining Hall"]);
  const down = page.getByRole("button", { name: "Move down" });
  await expect(up).toHaveCount(0);
  await expect(down).toBeFocused();
  // They take the room of the buttons they stand for.
  expect(await rows()).toEqual(before);
  await page.getByRole("heading", { name: "Directions" }).click();
  await expect(steps(page)).toHaveCount(0);
  await handle(page, "Library").focus();
  await page.keyboard.press("Enter");
  await expect(down).toBeFocused();
  expect(await down.evaluate((one) => one.matches(":focus-visible"))).toBe(
    true,
  );
  await page.keyboard.press("Enter");
  await expect
    .poll(() => order(page))
    .toEqual(["Door 6", "Library", "Coffee", "Dining Hall"]);
  await expect(down).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(handle(page, "Library")).toBeFocused();
});

test("with less motion the rows do not glide", async ({ mount, page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mount(<RoutePointsFixture stops={STOPS} />);
  await carry(page, "Coffee", 50);
  expect((await rowStyles(page)).map(({ by, glides }) => [by, glides])).toEqual(
    [
      [0, false],
      [50, false],
      [-64, false],
      [0, false],
    ],
  );
  await page.mouse.up();
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a handle is dragged without moving the page, and a tap gives its steps", async ({
    mount,
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "only Chromium takes real touches");
    await mount(<RoutePointsFixture stops={STOPS} />);
    await page.evaluate(() => {
      document.body.style.paddingBottom = "900px";
    });
    const box = (await handle(page, "Coffee").boundingBox())!;
    const [x, y] = [box.x + 22, box.y + 22];
    const touch = await page.context().newCDPSession(page);
    const send = (type: string, at?: number) =>
      touch.send("Input.dispatchTouchEvent", {
        type: type as "touchStart",
        touchPoints: at === undefined ? [] : [{ x, y: at }],
      });
    await send("touchStart", y);
    for (let by = 10; by <= 70; by += 10) await send("touchMove", y + by);
    // At rest before it lifts: Chromium on Linux takes a lift on the move for a
    // fling, and the next tap only stops it.
    await page.waitForTimeout(200);
    await send("touchEnd");
    await expect
      .poll(() => order(page))
      .toEqual(["Door 6", "Library", "Coffee", "Dining Hall"]);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await handle(page, "Library").tap();
    await expect(steps(page)).toHaveCount(2);
    await page.getByRole("button", { name: "Move down" }).tap();
    await expect
      .poll(() => order(page))
      .toEqual(["Door 6", "Coffee", "Library", "Dining Hall"]);
  });
});

/** What is drawn, measured: fields, marks, lines and every button. */
const read = async (page: Page) => {
  await expect(page.getByTestId("sheet")).toBeVisible();
  return page.evaluate(() => {
    const middle = ({ top, height }: DOMRect) => top + height / 2;
    const sheet = document.querySelector('[data-testid="sheet"]')!;
    const rows = [...document.querySelectorAll('[role="listitem"]')].map(
      (row) => {
        const [column, field] = [...row.children];
        const mark = column.querySelector(
          ":scope > svg, :scope > :not([class*=absolute])",
        )!;
        return {
          field: field.getBoundingClientRect(),
          off:
            middle(mark.getBoundingClientRect()) -
            middle(field.getBoundingClientRect()),
        };
      },
    );
    return {
      sheet: sheet.getBoundingClientRect().height,
      // Words past their own box, and boxes past the sheet. A suggestion too
      // long for its row ends in "…", as an option of every Kozmos list does.
      cut: [...sheet.querySelectorAll<HTMLElement>("*")]
        .filter((one) => !one.closest(".sr-only, svg"))
        .filter((one) => {
          const box = one.getBoundingClientRect();
          const room = sheet.getBoundingClientRect();
          const words = [...one.childNodes].some(
            (node) => node.nodeType === 3 && node.textContent?.trim(),
          );
          return (
            box.left < room.left + 19.5 ||
            box.right > room.right - 19.5 ||
            (words &&
              !(
                one.closest(".kozmos-option") &&
                getComputedStyle(one).textOverflow === "ellipsis"
              ) &&
              one.scrollWidth > one.clientWidth + 1 &&
              one.clientWidth)
          );
        })
        .map((one) => one.outerHTML.slice(0, 120)),
      fields: rows.map(({ field }) => Math.round(field.height)),
      off: rows.map(({ off }) => Math.abs(off)),
      /** The room a place's words have. */
      room: Math.min(
        ...[
          ...sheet.querySelectorAll(
            '[role="listitem"] > :last-child > :first-child',
          ),
        ].map(
          (one) =>
            one.clientWidth /
            parseFloat(getComputedStyle(document.documentElement).fontSize),
        ),
      ),
      small: [...sheet.querySelectorAll("button")]
        .map((one) => ({
          name: one.getAttribute("aria-label") ?? one.textContent,
          box: one.getBoundingClientRect(),
        }))
        .filter(({ box }) => box.width < 44 || box.height < 44)
        .map(({ name, box }) => `${name} ${box.width}x${box.height}`),
    };
  });
};

test("two fields of one height fit a phone on its side, with Show route", async ({
  mount,
  page,
}) => {
  await mount(<RoutePointsFixture />);
  const drawn = await read(page);
  expect(drawn.fields).toEqual([56, 56]);
  // 375 tall, less the map shell's 8 over and under its panel.
  expect(drawn.sheet).toBeLessThanOrEqual(359);
  expect(drawn.small).toEqual([]);
  const swap = (await page
    .getByRole("button", { name: "Swap route points" })
    .boundingBox())!;
  const list = (await page.getByRole("list").boundingBox())!;
  expect(swap.y + swap.height / 2).toBeCloseTo(list.y + list.height / 2, 0);
});

for (const [name, props] of [
  ["320 wide", { width: 320 }],
  ["320 wide, right to left", { width: 320, arabic: true }],
  ["320 wide, a name of several lines", { width: 320, long: true }],
  ["320 wide, twice the text", { width: 320, long: true, twice: true }],
  ["402 wide, dark", { width: 402, theme: "dark" }],
] as const)
  for (const adding of [false, true])
    test(`nothing is cut or too small to press: ${name}, ${adding ? "choosing a stop" : "two stops"}`, async ({
      mount,
      page,
    }) => {
      const { twice, ...rest } = { twice: false, ...props };
      await page.setViewportSize({ width: props.width, height: 780 });
      if (twice)
        await page.evaluate(() => {
          document.documentElement.style.fontSize = "200%";
        });
      await mount(
        <RoutePointsFixture {...rest} stops={STOPS} adding={adding} />,
      );
      const drawn = await read(page);
      expect(drawn.cut).toEqual([]);
      expect(drawn.small).toEqual([]);
      // In rem: six letters of a name or more on a line, at any text size.
      expect(drawn.room).toBeGreaterThanOrEqual(6);
      for (const off of drawn.off) expect(off).toBeLessThanOrEqual(0.5);
    });

test("large text leaves a stop's two buttons side by side", async ({
  mount,
  page,
}) => {
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await mount(<RoutePointsFixture stops={["coffee"]} />);
  const both = page.getByRole("button", { name: /^(Move|Remove) Coffee$/ });
  await expect(both).toHaveCount(2);
  const tops = await both.evaluateAll((all) =>
    all.map((one) => one.getBoundingClientRect().top),
  );
  expect(tops[0]).toBe(tops[1]);
});

test("the line, the marks and a lifted row are drawn in forced colours", async ({
  mount,
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit has no forced colours");
  await page.emulateMedia({ forcedColors: "active" });
  await mount(<RoutePointsFixture stops={STOPS} />);
  await expect(handle(page, "Coffee")).toBeVisible();
  const edges = await page.evaluate(() =>
    [
      ...document.querySelectorAll('[role="listitem"] > [aria-hidden] > span'),
    ].map((one) => {
      const { borderTopWidth, borderInlineStartColor } = getComputedStyle(one);
      return [parseFloat(borderTopWidth), borderInlineStartColor];
    }),
  );
  // Three rings and, between four points, six halves of a line.
  expect(edges).toHaveLength(9);
  const canvas = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor,
  );
  for (const [width, colour] of edges) {
    expect(width).toBeGreaterThanOrEqual(1);
    expect(colour).not.toBe(canvas);
  }
});

test("the search has the focus as it opens, and a press anywhere in its field", async ({
  mount,
  page,
}) => {
  await mount(<RoutePointsFixture />);
  await page.getByRole("button", { name: "Add a stop" }).click();
  const field = page.getByRole("combobox", { name: "Stop" });
  await expect(field).toBeFocused();
  // No smaller than 16, or iPhone zooms the page to it.
  await expect(field).toHaveCSS("font-size", "16px");
  await field.evaluate((input) => input.blur());
  const box = (await page.getByRole("listitem").nth(1).boundingBox())!;
  await page.mouse.click(box.x + 60, box.y + 3);
  await expect(field).toBeFocused();
  await expect(page.getByRole("button", { name: "Show route" })).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: /^Stop, Coffee/ }),
  ).toBeFocused();
  await expect(page.getByRole("button", { name: "Show route" })).toBeEnabled();
});
