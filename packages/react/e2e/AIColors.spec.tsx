import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { apart, boxOf, coloursAt, type Rgb } from "./drawn";
import {
  AIButtonFamilyFixture,
  AIButtonFixture,
  AINavigationFixture,
  type Mark,
} from "./AIColors.fixture";

// The assistant's colours on other parts, as a browser paints them (GAP-532).

const style = (target: Locator, name: string, pseudo?: string) =>
  target.evaluate(
    (element, [name, pseudo]) =>
      getComputedStyle(element, pseudo || null).getPropertyValue(name!),
    [name, pseudo] as const,
  );

/** The least contrast an icon's gradient has with a ground, all along it. */
const leastContrast = async (gradient: Locator, ground: Locator) =>
  gradient.evaluate(
    (element, ground) => {
      const canvas = document.createElement("canvas").getContext("2d", {
        willReadFrequently: true,
      })!;
      const rgb = (colour: string) => {
        canvas.fillStyle = colour;
        canvas.fillRect(0, 0, 1, 1);
        return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
      };
      const light = (colour: number[]) => {
        const [r, g, b] = colour.map((value) =>
          value / 255 <= 0.03928
            ? value / 255 / 12.92
            : ((value / 255 + 0.055) / 1.055) ** 2.4,
        );
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const stops = [...element.querySelectorAll("stop")].map((stop) =>
        rgb(getComputedStyle(stop).stopColor),
      );
      const under = light(rgb(getComputedStyle(ground!).backgroundColor));
      let least = 21;
      for (let i = 0; i < stops.length - 1; i += 1)
        for (let step = 0; step <= 10; step += 1) {
          const on = light(
            stops[i]!.map(
              (value, k) => value + ((stops[i + 1]![k]! - value) * step) / 10,
            ),
          );
          least = Math.min(
            least,
            (Math.max(on, under) + 0.05) / (Math.min(on, under) + 0.05),
          );
        }
      return { least, stops: stops.map(String) };
    },
    await ground.elementHandle(),
  );

for (const density of ["touch", "compact"] as const)
  for (const size of ["default", "sm", "lg", "icon"] as const)
    test(`an AI Button is a ghost's size, ${density}, ${size}: its edge takes no room (GAP-532)`, async ({
      mount,
    }) => {
      const look = await mount(
        <AIButtonFixture density={density} size={size} />,
      );
      const [ai, ghost] = await Promise.all(
        ["ai", "ghost"].map((id) => boxOf(look.getByTestId(id))),
      );
      expect([ai!.width, ai!.height]).toEqual([ghost!.width, ghost!.height]);
      const mark = await boxOf(look.getByTestId("ai").getByTestId("mark"));
      const other = await boxOf(look.getByTestId("ghost").getByTestId("mark"));
      expect([mark.left - ai!.left, mark.width]).toEqual([
        other.left - ghost!.left,
        other.width,
      ]);
    });

for (const theme of ["light", "dark"] as const) {
  test(`its edge is the assistant's ring, still and on no fill, ${theme} (GAP-532)`, async ({
    mount,
  }) => {
    const look = await mount(<AIButtonFixture theme={theme} />);
    const button = look.getByTestId("ai");
    const ring = look.locator(".kozmos-ai-search-ring");
    const colours = await style(button, "background-image", "::before");
    expect(colours).toContain("conic-gradient");
    expect(colours).toBe(await style(ring, "background-image"));
    expect(await style(button, "animation-name", "::before")).toBe("none");
    expect(await style(ring, "animation-name")).toBe("kozmos-ai-search-spin");
    expect(await style(button, "background-color")).toBe("rgba(0, 0, 0, 0)");
    // The ordinary ink, the page's own.
    expect(await style(button, "color")).toBe(
      await style(look.getByTestId("page"), "color"),
    );
    // Painted: red at the right and green at the left, two pixels wide on
    // every side, and the page inside it. A width with a half in it is drawn
    // 2 on one side and 1 on the other.
    const { width, height } = await boxOf(button);
    const [page] = await coloursAt(look.getByTestId("page"), [[12, 12]]);
    const [right, left] = await coloursAt(button, [
      [width - 0.5, height / 2],
      [0.5, height / 2],
    ]);
    expect(right![0]).toBeGreaterThan(right![1] + 60);
    expect(left![1]).toBeGreaterThan(left![0] + 40);
    for (const [side, at] of Object.entries({
      top: (deep: number) => [width / 3, deep] as const,
      right: (deep: number) => [width - deep, height / 2] as const,
      bottom: (deep: number) => [width / 3, height - deep] as const,
      left: (deep: number) => [deep, height / 2] as const,
    })) {
      const drawn = await coloursAt(button, [0.5, 1.5, 2.5, 3.5].map(at));
      expect(
        drawn.map((colour) => apart(colour, page!) > 60),
        side,
      ).toEqual([true, true, false, false]);
    }
  });

  test(`every colour along its icon reads 3 to 1 on every ground it stands on, ${theme} (GAP-532)`, async ({
    mount,
  }) => {
    const look = await mount(<AIButtonFixture theme={theme} />);
    const gradient = look.getByTestId("ai").locator("linearGradient");
    for (const ground of ["page", "muted", "hover-fill", "tint"]) {
      const { least, stops } = await leastContrast(
        gradient,
        look.getByTestId(ground),
      );
      expect(new Set(stops).size).toBe(6);
      expect(least, ground).toBeGreaterThanOrEqual(3);
    }
  });
}

/** The icon's colours a little in from its bottom left and top right corners. */
const corners = async (mark: Locator): Promise<[Rgb, Rgb]> => {
  const [first, last] = await coloursAt(mark, [
    [3.5, 16.5],
    [16.5, 3.5],
  ]);
  return [first!, last!];
};

for (const mark of ["fills", "wide", "inside"] as Mark[])
  test(`an icon of ${mark} takes the colours, red at its bottom left and purple at its top right (GAP-532)`, async ({
    mount,
  }) => {
    const look = await mount(<AIButtonFixture mark={mark} />);
    const target = look.getByTestId("ai").locator("svg[viewBox]");
    const [first, last] = await corners(target);
    expect(first[0]).toBeGreaterThan(first[2] + 100);
    expect(last[2]).toBeGreaterThan(last[1] + 100);
  });

test("an icon of lines takes them on its lines, and is not filled (GAP-532)", async ({
  mount,
}) => {
  const look = await mount(<AIButtonFixture mark="lines" />);
  const mark = look.getByTestId("ai").getByTestId("mark");
  expect(await style(mark, "stroke")).toContain("#kozmos-ai-paint-");
  expect(await style(mark, "fill")).toBe("none");
});

for (const mark of ["own", "image"] as Mark[])
  test(`${mark === "own" ? "an icon with a colour of its own" : "an image"} keeps it (GAP-532)`, async ({
    mount,
  }) => {
    const look = await mount(<AIButtonFixture mark={mark} />);
    const drawn = await corners(look.getByTestId("ai").getByTestId("mark"));
    for (const colour of drawn)
      expect(apart(colour, [0x12, 0x34, 0x56])).toBeLessThan(6);
  });

test("disabled, it is the one grey, edge and icon too; loading, its arc is the words' (GAP-532)", async ({
  mount,
}) => {
  const look = await mount(<AIButtonFixture disabled />);
  const ai = look.getByTestId("ai");
  const ghost = look.getByTestId("ghost");
  for (const name of ["background-color", "color"])
    expect(await style(ai, name)).toBe(await style(ghost, name));
  expect(await style(ai.getByTestId("mark"), "stroke")).toBe(
    await style(ghost, "color"),
  );
  expect(await style(ai, "display", "::before")).toBe("none");
  await look.unmount();

  const loading = await mount(<AIButtonFixture isLoading />);
  const busy = loading.getByTestId("ai");
  expect(
    await style(busy.locator(".kozmos-button-loader path"), "stroke"),
  ).toBe(await style(busy, "color"));
  expect(await style(busy, "background-image", "::before")).toContain("conic");
});

test("on paper and in forced colours it is one plain colour (GAP-532)", async ({
  browserName,
  mount,
  page,
}) => {
  const look = await mount(<AIButtonFixture />);
  const ai = look.getByTestId("ai");
  const plain = async () => {
    const words = await style(ai, "color");
    expect(await style(ai.getByTestId("mark"), "stroke")).toBe(words);
    expect(await style(ai, "background-image", "::before")).toBe("none");
    expect(await style(ai, "border-top-color", "::before")).toBe(words);
    expect(await style(ai, "border-top-style", "::before")).toBe("solid");
  };
  await page.emulateMedia({ media: "print" });
  await plain();
  await page.emulateMedia({ media: "screen" });
  expect(await style(ai, "background-image", "::before")).toContain("conic");
  if (browserName !== "chromium") return;
  await page.emulateMedia({ forcedColors: "active" });
  await plain();
});

test("an icon button wears it as a Button does, and a split button wears one edge round its two halves (GAP-532)", async ({
  mount,
}) => {
  const look = await mount(<AIButtonFamilyFixture />);
  const icon = look.getByRole("button", { name: "Ask" });
  expect(await style(icon, "background-image", "::before")).toContain("conic");
  expect(await style(icon.locator("svg[viewBox]"), "stroke")).toContain(
    "#kozmos-ai-paint-",
  );
  const pair = look.getByTestId("split");
  expect(await style(pair, "background-image", "::before")).toContain("conic");
  for (const half of await pair.getByRole("button").all())
    expect(await style(half, "display", "::before")).toBe("none");
});

for (const theme of ["light", "dark"] as const)
  for (const placement of ["rail", "side"] as const)
    for (const selected of [false, true])
      test(`an AI item differs from a plain one in its icon${placement === "rail" && selected ? " and its bar" : ""} alone, ${placement}, ${selected ? "selected" : "at rest"}, ${theme} (GAP-529)`, async ({
        mount,
      }) => {
        const look = await mount(
          <AINavigationFixture
            placement={placement}
            selected={selected}
            theme={theme}
          />,
        );
        const ai = look.getByTestId("ai");
        const plain = look.getByTestId("plain");
        const [one, other] = [await boxOf(ai), await boxOf(plain)];
        expect([one.width, one.height]).toEqual([other.width, other.height]);
        // The item, its words and its badge: the same ink on the same ground.
        for (const part of [
          (item: Locator) => item,
          (item: Locator) => item.getByText("AI Assistant"),
          (item: Locator) => item.getByText("3", { exact: true }).first(),
        ])
          for (const name of ["color", "background-color"])
            expect(await style(part(ai), name), name).toBe(
              await style(part(plain), name),
            );
        const icon = (item: Locator) => item.locator("svg[viewBox]");
        expect(await style(icon(ai), "stroke")).toContain("#kozmos-ai-paint-");
        expect(await style(icon(plain), "stroke")).toBe(
          await style(plain, "color"),
        );
        const { least } = await leastContrast(ai.locator("linearGradient"), ai);
        // At rest the item has no fill of its own: the page is under it.
        if (selected) expect(least).toBeGreaterThanOrEqual(3);
        const bar = ai.locator('[data-slot="navigation-item-indicator"]');
        await expect(bar).toHaveCount(placement === "rail" && selected ? 1 : 0);
        if (await bar.count()) {
          const { height } = await boxOf(bar);
          const [top, bottom] = await coloursAt(bar, [
            [1, 2],
            [1, height - 2],
          ]);
          expect(top![2]).toBeGreaterThan(top![1] + 60);
          expect(bottom![0]).toBeGreaterThan(bottom![2] + 60);
        }
      });

test("an AI item's bar keeps its side in right to left, and on paper is a plain item's (GAP-529)", async ({
  mount,
  page,
}) => {
  const look = await mount(
    <AINavigationFixture dir="rtl" placement="rail" selected />,
  );
  const ai = look.getByTestId("ai");
  const bar = ai.locator('[data-slot="navigation-item-indicator"]');
  const [item, drawn] = [await boxOf(ai), await boxOf(bar)];
  expect([drawn.left, drawn.width]).toEqual([item.left, 2]);
  expect(await style(bar, "background-image")).toContain("linear-gradient");
  await page.emulateMedia({ media: "print" });
  expect(await style(bar, "background-image")).toBe("none");
  expect(await style(ai.locator("svg[viewBox]"), "stroke")).toBe(
    await style(ai, "color"),
  );
});
