import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { boxOf, wordLines } from "./drawn";
import { MessageListFixture, NumbersFixture } from "./TextLists.fixture";

// Lists of words as a browser draws them (GAP-502): where their marks stand,
// which no element carries, what a screen reader is given, and where the
// words are in a reply.

/**
 * Where a mark's ink starts and ends beside an item, from the item's own
 * start edge outwards: read from the picture, as a mark has no box.
 */
async function marks(
  look: import("@playwright/test").Locator,
  numbers: number[],
) {
  const png = (await look.screenshot({ scale: "device" })).toString("base64");
  return look.evaluate(
    async (element, { png, numbers }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const all = element.getBoundingClientRect();
      const scale = image.width / all.width;
      const rtl = getComputedStyle(element).direction === "rtl";
      return numbers.map((number) => {
        const item = element
          .querySelector(`[data-number="${number}"]`)!
          .getBoundingClientRect();
        // The room before the item, one line tall.
        const from = rtl ? item.right - all.left : 0;
        const width = rtl ? all.right - item.right : item.left - all.left;
        const { data } = context.getImageData(
          Math.round(from * scale),
          Math.round((item.top - all.top) * scale),
          Math.round(width * scale),
          Math.round(20 * scale),
        );
        const columns = Math.round(width * scale);
        const inked: number[] = [];
        for (let x = 0; x < columns; x++)
          for (let y = 0; y < Math.round(20 * scale); y++)
            if (data[(y * columns + x) * 4] < 128) {
              inked.push(x / scale);
              break;
            }
        const [first, last] = [inked[0], inked.at(-1)!];
        // From the item: how far off the dot stands, and how far the number
        // reaches back into the room.
        return rtl
          ? { dot: first, reach: last, room: width }
          : { dot: width - last, reach: width - first, room: width };
      });
    },
    { png, numbers },
  );
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`numbers stand dot under dot to 99, in room of their own, ${dir}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 2600 });
    const look = await mount(<NumbersFixture dir={dir} />);
    const drawn = await marks(look.getByTestId("numbers"), [8, 9, 10, 42, 99]);
    for (const mark of drawn) {
      expect(Math.abs(mark.dot - drawn[0].dot)).toBeLessThanOrEqual(1);
      // WebKit leaves more after the dot, and a runner's font may be wide: a
      // pixel or two past the room is still well inside a bubble's 16.
      expect(mark.reach).toBeLessThanOrEqual(mark.room + 3);
      expect(mark.dot).toBeGreaterThan(1);
    }
    // Two figures reach further back than one: what stands there is read.
    expect(drawn[2].reach).toBeGreaterThan(drawn[0].reach + 4);
  });

  test(`a wrapped line hangs under its words, ${dir}`, async ({ mount }) => {
    const look = await mount(<NumbersFixture dir={dir} />);
    const item = look.locator('[data-number="9"]');
    const box = await boxOf(item);
    const lines = await wordLines(item);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines)
      expect(
        Math.abs(dir === "rtl" ? box.right - line.right : line.left - box.left),
      ).toBeLessThan(1);
  });
}

test("a screen reader is given a list of so many, each with its number", async ({
  mount,
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "The tree is read over CDP");
  await mount(<MessageListFixture />);
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = (await cdp.send("Accessibility.getFullAXTree")) as {
    nodes: {
      nodeId: string;
      ignored?: boolean;
      role?: { value: string };
      name?: { value: string };
      childIds?: string[];
    }[];
  };
  const byId = new Map(nodes.map((node) => [node.nodeId, node]));
  const items = (list: (typeof nodes)[number]) =>
    list.childIds!.map((id) => byId.get(id)!).filter((node) => !node.ignored);
  const outer = nodes.find((node) => node.role?.value === "list")!;
  expect(items(outer).map((node) => node.role!.value)).toEqual([
    "listitem",
    "listitem",
    "listitem",
  ]);
  // The second step's own list, inside it.
  const inner = items(items(outer)[1]).find(
    (node) => node.role?.value === "list",
  )!;
  expect(items(inner)).toHaveLength(2);
  const markers = items(outer).map(
    (item) =>
      items(item).find((node) => node.role?.value === "ListMarker")?.name
        ?.value,
  );
  expect(markers).toEqual(["1. ", "2. ", "3. "]);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`a reply's list stands 8 from its words and 12 from its bubble, ${dir}`, async ({
    mount,
  }) => {
    const look = await mount(<MessageListFixture dir={dir} />);
    const bubble = (id: string) =>
      look.getByTestId(id).locator(".kozmos-ai-message-bubble");
    const inside = async (id: string) => {
      const box = await boxOf(bubble(id));
      return { top: box.top + 1, bottom: box.bottom - 1 };
    };
    const lines = await wordLines(bubble("around"));
    const list = await boxOf(bubble("around").locator("ol").first());
    const [intro, outro] = [lines[0], lines.at(-1)!];
    // A line is 20 tall and its glyphs' box less: the two are centred.
    const half = (line: { top: number; bottom: number }) =>
      (line.top + line.bottom) / 2;
    // Within 1: an engine rounds a glyph's box to its own side of the middle.
    const near = (distance: number, expected: number) =>
      expect(Math.abs(distance - expected), `${distance}`).toBeLessThanOrEqual(
        1,
      );
    near(list.top - half(intro), 10 + 8);
    near(half(outro) - list.bottom, 10 + 8);
    const around = await inside("around");
    near(half(intro) - around.top, 10 + 12);
    near(around.bottom - half(outro), 10 + 12);
    // With no words, the list keeps the inset the words have.
    const alone = await boxOf(bubble("alone").locator("ol").first());
    const box = await inside("alone");
    expect(alone.top - box.top).toBe(12);
    expect(box.bottom - alone.bottom).toBe(12);
    // A reply with no list is as it was: 20 of words, 12 and a line each side.
    const words = await boxOf(bubble("words"));
    expect(words.height).toBe(20 + 24 + 2);
    // The list reads as the words around it.
    const style = (selector: string) =>
      bubble("around")
        .locator(selector)
        .first()
        .evaluate((element) => {
          const { color, fontSize, lineHeight } = getComputedStyle(element);
          return { color, fontSize, lineHeight };
        });
    expect(await style("li")).toEqual(
      await bubble("around").evaluate((element) => {
        const { color, fontSize, lineHeight } = getComputedStyle(element);
        return { color, fontSize, lineHeight };
      }),
    );
  });
}

test("a list that arrives line by line moves nothing already there", async ({
  mount,
}) => {
  const look = await mount(<MessageListFixture lines={1} status="streaming" />);
  const words = look.getByTestId("around").locator(".kozmos-ai-message-bubble");
  const tops = async () => {
    const box = await boxOf(words);
    return (await wordLines(words)).map((line) => [
      Math.round(line.left - box.left),
      Math.round(line.top - box.top),
    ]);
  };
  const seen = [await tops()];
  for (const lines of [2, 3, 4]) {
    await look.update(<MessageListFixture lines={lines} status="streaming" />);
    seen.push(await tops());
  }
  for (const [i, now] of seen.slice(1).entries()) {
    const before = seen[i].slice(0, -1);
    expect(now.length).toBeGreaterThan(seen[i].length);
    expect(now.slice(0, before.length)).toEqual(before);
  }
});
