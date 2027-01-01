import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { encodeQR, type QRErrorCorrection } from "../src/recipes/qr-code";
import { Code } from "./QRCode.fixture";

// GAP-126: what a browser paints of a code, pixel by pixel, and what it reads.

const ROUTE = "https://example.com/r/4x9k2";
const code = (page: Page) =>
  page.getByRole("img", { name: "Opens the route on your phone" });

/** The tile as it is painted: a row of the screen's pixels to a string, black
 *  `#`, white `.`, and anything else `?`. */
async function painted(page: Page): Promise<string[]> {
  const png = (await code(page).screenshot()).toString("base64");
  return page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    return Array.from({ length: image.height }, (_, y) =>
      Array.from({ length: image.width }, (_, x) => {
        const at = (y * image.width + x) * 4;
        const light = data[at] + data[at + 1] + data[at + 2];
        return light === 0 ? "#" : light === 765 ? "." : "?";
      }).join(""),
    );
  }, png);
}

/** Every pixel the code should have: each of the encoder's squares as
 *  `square` by `square` of them. */
function wanted(square: number, level?: QRErrorCorrection): string[] {
  const { size, modules } = encodeQR(ROUTE, level);
  return Array.from({ length: size * square }, (_, y) =>
    Array.from({ length: size * square }, (_, x) =>
      modules[Math.floor(y / square) * size + Math.floor(x / square)]
        ? "#"
        : ".",
    ).join(""),
  );
}

/** The painted code inside its light edge, and how wide that edge is. */
function inside(tile: string[]) {
  const rows = tile.flatMap((row, y) => (row.includes("#") ? [y] : []));
  const [top, bottom] = [rows[0], rows[rows.length - 1]];
  const left = Math.min(...rows.map((y) => tile[y].indexOf("#")));
  const right = Math.max(...rows.map((y) => tile[y].lastIndexOf("#")));
  return {
    squares: tile
      .slice(top, bottom + 1)
      .map((row) => row.slice(left, right + 1)),
    edges: [top, left, tile.length - 1 - bottom, tile[0].length - 1 - right],
  };
}

for (const [scale, square] of [
  [1, 3],
  [2, 7],
  [3, 10],
] as const)
  test.describe(`at ${scale}x`, () => {
    test.use({ deviceScaleFactor: scale });
    for (const [name, props] of Object.entries({
      light: {},
      dark: { theme: "dark" },
      "right to left": { dir: "rtl" },
      "dark, right to left": { theme: "dark", dir: "rtl" },
    } as const))
      test(`every pixel is the encoder's, in squares of ${square} by ${square}, ${name}`, async ({
        mount,
        page,
      }) => {
        await mount(<Code {...props} />);
        // The pixels are the screen's once the page has asked for them.
        await expect
          .poll(async () => (await painted(page)).length)
          .toBe(132 * scale);
        const { squares, edges } = inside(await painted(page));
        expect(squares).toEqual(wanted(square));
        for (const edge of edges)
          expect(edge).toBeGreaterThanOrEqual(4 * square);
      });
  });

test.describe("the tile", () => {
  test.use({ deviceScaleFactor: 2 });

  test("is white to its edges in dark, but for its corners", async ({
    mount,
    page,
  }) => {
    await mount(<Code theme="dark" />);
    expect(
      await code(page).evaluate(
        (svg) => getComputedStyle(svg.parentElement!).backgroundColor,
      ),
      "what it stands on is dark",
    ).toBe("rgb(12, 13, 14)");
    const tile = await painted(page);
    expect(Math.min(...inside(tile).edges)).toBe(30);
    // A corner of 8: the dark at its very tip, and white 3 in from both edges.
    expect(tile[0][0]).toBe("?");
    expect(tile[6][6]).toBe(".");
    expect(tile[0].slice(16, -16)).toBe(".".repeat(264 - 32));
    expect(tile.slice(16, -16).map((row) => row[0] + row[263])).toEqual(
      Array(264 - 32).fill(".."),
    );
  });

  test("is black on white in forced colours too", async ({ mount, page }) => {
    test.skip(
      page.context().browser()!.browserType().name() !== "chromium",
      "only Chromium emulates forced colours",
    );
    await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
    await mount(<Code />);
    const tile = await painted(page);
    expect(inside(tile.slice(16, -16)).squares).toEqual(wanted(7));
    expect(tile[132].slice(0, 30)).toBe(".".repeat(30));
  });

  test("keeps its squares whole where it stands on part of a pixel", async ({
    mount,
    page,
  }) => {
    await mount(<Code at={0.3} />);
    expect(inside(await painted(page)).squares).toEqual(wanted(7));
  });

  test("takes its size and its error correction", async ({ mount, page }) => {
    await mount(<Code errorCorrection="high" size={164} />);
    const { size } = encodeQR(ROUTE, "high");
    const square = Math.floor(328 / (size + 8));
    expect(inside(await painted(page)).squares).toEqual(wanted(square, "high"));
  });
});

test("finds the screen's pixels again when they change", async ({
  mount,
  page,
}) => {
  test.skip(
    page.context().browser()!.browserType().name() !== "chromium",
    "only Chromium changes a page's density in place",
  );
  await mount(<Code />);
  await expect(code(page)).toHaveAttribute("viewBox", "0 0 132 132");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1000,
    height: 700,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await expect(code(page)).toHaveAttribute("viewBox", "0 0 264 264");
});

test("a reader finds one image with the name, and nothing in it", async ({
  mount,
  page,
}) => {
  await mount(<Code />);
  await expect(page.locator("#root")).toMatchAriaSnapshot(`
    - img "Opens the route on your phone"
  `);
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement!.tagName)).toBe(
    "BODY",
  );
  if (page.context().browser()!.browserType().name() !== "chromium") return;
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = (await cdp.send("Accessibility.getFullAXTree")) as {
    nodes: {
      ignored: boolean;
      role?: { value: string };
      name?: { value: string };
    }[];
  };
  const read = nodes
    .filter(({ ignored }) => !ignored)
    .map(({ role, name }) => [role?.value, name?.value])
    .filter(([role]) => role !== "RootWebArea" && role !== "generic");
  expect(read).toEqual([["image", "Opens the route on your phone"]]);
});
