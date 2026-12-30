import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator, Page } from "@playwright/test";
import React from "react";
import { apart, boxOf, coloursAt, wordLines } from "./drawn";
import {
  FilledMarks,
  ListLook,
  LongTree,
  MenuInAMenu,
  PageLinks,
  PhoneToasts,
  TabRows,
  Trail,
  TreeWithActions,
} from "./ListLooks.fixture";

// How lists, notices and navigation look, held to one table: SwiftUI's and
// Compose's tests read the same file. Each row is read in both themes, then
// once more with every role it may name in a colour of its own, so a part
// that draws the right grey from the wrong token fails too (as
// ControlLooks.spec.tsx), and its distances right to left too.

interface Row {
  width?: number | "room";
  height?: number;
  corner?: number | "round";
  edge?: { width: number; role: string };
  fill?: string;
  words?: string;
  mark?: string;
  markSize?: number;
  type?: { size: number; line: number; weight: number };
  measures?: Record<string, number>;
}

const { parts } = JSON.parse(
  readFileSync(
    join(__dirname, "../../../scripts/component-looks/lists.json"),
    "utf8",
  ),
) as { parts: Record<string, Record<string, Row>> };

// A phone: a touch screen, under 640 wide.
test.use({
  viewport: { width: 402, height: 780 },
  hasTouch: true,
  isMobile: async ({ browserName }, use) => use(browserName !== "firefox"),
});

/** Where a part draws each thing: a selector, and `::before` for a line. */
interface Where {
  box?: string;
  before?: true;
  words?: string;
  mark?: string;
}

const item = "[data-testid=pages] li";
const WHERE: Record<string, (state: string) => Where> = {
  Alert: () => ({
    words: ".rounded-container > p",
    mark: ".rounded-container > svg",
  }),
  "Alert description": () => ({ words: ".rounded-container > div" }),
  Accordion: () => ({ box: "button", words: "button", mark: "button svg" }),
  "Accordion answer": () => ({ words: "[role=region] > div" }),
  "Pagination page": (state) => {
    const at = `${item} a[href='${state === "current" ? "#2" : "#1"}']`;
    return { box: at, words: at };
  },
  "Pagination previous": () => ({
    box: `${item}:first-child a`,
    words: `${item}:first-child span`,
    mark: `${item}:first-child svg`,
  }),
  "Pagination more pages": () => ({ mark: `${item}:last-child svg` }),
  "Stepper line": (state) => ({
    box: state === "done" ? ".flex-1" : ".flex-1:nth-last-child(2)",
  }),
  Timeline: () => ({}),
  "Timeline dot": () => ({ box: "[data-timeline-dot]" }),
  "Timeline line": () => ({ box: "li", before: true }),
  "Timeline time": () => ({ words: "time" }),
  "Timeline title": () => ({ words: "h3" }),
  "Timeline description": () => ({ words: "li p" }),
  Tabs: () => ({ box: "[role=tablist]" }),
  Toast: () => ({}),
  "Dialog footer": () => ({}),
  "Tree row": () => ({ box: "[role=treeitem]" }),
};

/** What of a row the part does not draw, in words. */
const unlike = (root: Locator, row: Row, where: Where) =>
  root.evaluate(
    (look, { row, where }) => {
      const wrong: string[] = [];
      const probe = document.createElement("i");
      look.append(probe);
      const role = (name: string) => {
        probe.style.color = `var(--${name})`;
        return getComputedStyle(probe).color;
      };
      const find = (selector?: string) => {
        if (!selector) return null;
        const found = look.querySelector(selector);
        if (!found) wrong.push(`nothing at ${selector}`);
        return found;
      };
      const compare = (what: string, got: unknown, want: unknown) => {
        if (got !== want) wrong.push(`${what} ${got}, not ${want}`);
      };
      const near = (what: string, got: number, want: number) => {
        if (!(Math.abs(got - want) <= 0.6))
          wrong.push(`${what} ${Math.round(got * 10) / 10}, not ${want}`);
      };
      const colour = (what: string, got: string, name: string) => {
        if (got !== role(name)) wrong.push(`${what} ${got}, not ${name}`);
      };
      const unfaded = (what: string, element: Element) => {
        let opacity = 1;
        for (let at: Element | null = element; at; at = at.parentElement)
          opacity *= Number(getComputedStyle(at).opacity);
        compare(`${what}'s opacity`, opacity, 1);
      };

      const box = find(where.box);
      if (box) {
        const style = getComputedStyle(box, where.before && "::before");
        const drawn = box.getBoundingClientRect();
        const width = where.before ? parseFloat(style.width) : drawn.width;
        const height = where.before ? parseFloat(style.height) : drawn.height;
        unfaded("the part", box);
        if (row.width === "room") {
          const parent = box.parentElement!;
          near("width", width, parent.getBoundingClientRect().width);
        } else if (row.width !== undefined) near("width", width, row.width);
        if (row.height !== undefined) near("height", height, row.height);
        if (row.corner !== undefined) {
          const corner = parseFloat(style.borderTopLeftRadius);
          if (row.corner === "round")
            compare("round", corner >= Math.min(width, height) / 2, true);
          else compare("corner", corner, row.corner);
        }
        if (row.edge) {
          compare("edge", parseFloat(style.borderTopWidth), row.edge.width);
          colour("edge", style.borderTopColor, row.edge.role);
        }
        if (row.fill) colour("fill", style.backgroundColor, row.fill);
      }
      const words = find(where.words);
      if (words) {
        const style = getComputedStyle(words);
        unfaded("the words", words);
        if (row.words) colour("words", style.color, row.words);
        if (row.type) {
          compare("size", style.fontSize, `${row.type.size}px`);
          compare("line height", style.lineHeight, `${row.type.line}px`);
          compare("weight", style.fontWeight, String(row.type.weight));
          compare("spacing", style.letterSpacing, "normal");
        }
      }
      const mark = find(where.mark);
      if (mark) {
        unfaded("the mark", mark);
        if (row.mark) colour("mark", getComputedStyle(mark).color, row.mark);
        if (row.markSize)
          near("mark's size", mark.getBoundingClientRect().width, row.markSize);
      }
      probe.remove();
      return wrong;
    },
    { row, where },
  );

type Box = Awaited<ReturnType<typeof boxOf>>;
const middle = (box: Pick<Box, "top" | "bottom">) => (box.top + box.bottom) / 2;
const across = (box: Pick<Box, "left" | "right">) => (box.left + box.right) / 2;

/** A part that slides or fades in is measured once it stands still. */
const settled = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 2; frame += 1)
      await new Promise(requestAnimationFrame);
    for (const motion of document.getAnimations())
      // A spinner never ends.
      if (motion.effect?.getComputedTiming().endTime !== Infinity)
        motion.finish();
  });

/** One of `toast()`'s toasts, by its number. */
const toastAt = (page: Page, number: number) =>
  page.locator("li.kozmos-toast", {
    has: page.getByText(`Toast ${number}`, { exact: true }),
  });

/** The distances a part is drawn at, by the names its row gives them. */
const MEASURE: Record<
  string,
  (look: Locator, dir: "ltr" | "rtl") => Promise<Record<string, number>>
> = {
  Alert: async (look, dir) => {
    const icon = await boxOf(look.locator(".rounded-container > svg"));
    const title = look.locator(".rounded-container > p");
    const [line] = await wordLines(title);
    return {
      markToWords:
        dir === "ltr" ? line.left - icon.right : icon.left - line.right,
      between:
        (await boxOf(look.locator(".rounded-container > div"))).top -
        (await boxOf(title)).bottom,
      level: middle(icon) - middle(line),
    };
  },
  "Accordion answer": async (look) => {
    const answer = look.locator("[role=region]");
    const [line] = await wordLines(answer);
    // 20 tall, whatever the letters are.
    return { under: (await boxOf(answer)).bottom - (middle(line) + 10) };
  },
  "Pagination page": async (look) => {
    const pages = look.getByTestId("pages").locator("> li");
    const boxes = await Promise.all((await pages.all()).map(boxOf));
    const gaps = boxes
      .slice(1)
      .map((box, index) =>
        Math.max(box.left - boxes[index].right, boxes[index].left - box.right),
      );
    return {
      apart: Math.max(...gaps),
      offCentre:
        (Math.min(...boxes.map((box) => box.left)) +
          Math.max(...boxes.map((box) => box.right))) /
          2 -
        across(await boxOf(look)),
    };
  },
  "Stepper line": async (look) => {
    const lines = await Promise.all(
      (await look.locator(".flex-1").all()).map(boxOf),
    );
    const circle = middle(await boxOf(look.getByText("2", { exact: true })));
    return {
      level: Math.max(...lines.map((line) => Math.abs(middle(line) - circle))),
    };
  },
  Timeline: async (look, dir) => {
    const read = await look.locator("ol").evaluate((list) => {
      const rect = (element: Element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        return { left, right, top, bottom };
      };
      return {
        list: rect(list),
        events: [...list.children].map((event) => {
          const line = getComputedStyle(event, "::before");
          const box = event.getBoundingClientRect();
          // The line stands in the event's own box, moved by its translate.
          const shift = parseFloat(line.translate.split(" ")[1] ?? "0") || 0;
          const top = box.top + parseFloat(line.top) + shift;
          return {
            box: rect(event),
            dot: rect(event.querySelector("[data-timeline-dot]")!),
            words: [...event.querySelectorAll("time, h3, p")].map(rect),
            line:
              line.content === "none"
                ? null
                : { top, bottom: top + parseFloat(line.height) },
          };
        }),
      };
    });
    const { list, events } = read;
    const [first, second, last] = events;
    const start = (box: { left: number; right: number }) =>
      dir === "ltr" ? box.left - list.left : list.right - box.right;
    if (last.line) throw new Error("the last event draws a line");
    const text = first.words.at(-1)!;
    return {
      dot: start({
        left: (first.dot.left + first.dot.right) / 2,
        right: (first.dot.left + first.dot.right) / 2,
      }),
      words: start(first.words[0]),
      dotOffLine: middle(first.dot) - middle(first.words[0]),
      lineGap: Math.max(
        first.line!.top - first.dot.bottom,
        second.dot.top - first.line!.bottom,
      ),
      between: Math.max(
        ...first.words
          .slice(1)
          .map((line, index) => line.top - first.words[index].bottom),
      ),
      under: second.box.top - text.bottom,
    };
  },
  Tabs: async (look) => {
    const widths = await Promise.all(
      (await look.getByRole("tab").all()).map(async (tab) => {
        const box = await boxOf(tab);
        return box.width;
      }),
    );
    return { widestLessNarrowest: Math.max(...widths) - Math.min(...widths) };
  },
  Toast: async (look, dir) => {
    const page = look.page();
    const box = await boxOf(page.getByTestId("toast"));
    const { width, height } = page.viewportSize()!;
    const [left, right] = [box.left, width - box.right];
    return {
      start: dir === "ltr" ? left : right,
      end: dir === "ltr" ? right : left,
      bottom: height - box.bottom,
    };
  },
  "Dialog footer": async (look, dir) => {
    const footer = look.page().getByTestId("footer");
    const box = await boxOf(footer);
    const buttons = await Promise.all(
      (await footer.getByRole("button").all()).map(boxOf),
    );
    const [keep, main] = buttons;
    const stacked = main.bottom <= keep.top;
    return {
      apart: stacked
        ? keep.top - main.bottom
        : dir === "ltr"
          ? main.left - keep.right
          : keep.left - main.right,
      end: Math.max(
        ...(stacked ? buttons : [main]).map((button) =>
          dir === "ltr" ? box.right - button.right : button.left - box.left,
        ),
      ),
      rows: stacked ? 2 : 1,
    };
  },
};

// Each role in a colour of its own, whatever the theme gives it.
const roles = [
  ...new Set(
    Object.values(parts)
      .flatMap((states) => Object.values(states))
      .flatMap((row) => [row.fill, row.words, row.mark, row.edge?.role])
      .filter((name): name is string => Boolean(name)),
  ),
].sort();
const roleColours = Object.fromEntries(
  roles.map((name, index) => [`--${name}`, `rgb(200, 40, ${index * 9})`]),
);

test("every part of the lists' table is drawn here", () => {
  expect(Object.keys(WHERE).sort()).toEqual(Object.keys(parts).sort());
  expect(Object.keys(MEASURE).sort()).toEqual(
    Object.keys(parts)
      .filter((part) => Object.values(parts[part]).some((row) => row.measures))
      .sort(),
  );
});

for (const [part, states] of Object.entries(parts))
  test(`${part} looks as the lists' table says`, async ({ mount, page }) => {
    const found: string[] = [];
    for (const [state, row] of Object.entries(states))
      for (const [name, theme, dir, tokens] of [
        ["light", "light", "ltr", undefined],
        ["dark, right to left", "dark", "rtl", undefined],
        ["by role", "light", "ltr", roleColours],
      ] as const) {
        const mounted = await mount(
          <ListLook
            part={part}
            state={state}
            theme={theme}
            dir={dir}
            tokens={tokens}
          />,
        );
        const look = page.getByTestId("look");
        await settled(page);
        const wrong = await unlike(look, row, WHERE[part](state));
        const got = row.measures ? await MEASURE[part](look, dir) : {};
        for (const [measure, want] of Object.entries(row.measures ?? {}))
          if (!(Math.abs(got[measure] - want) <= 0.6))
            wrong.push(`${measure} ${got[measure]}, not ${want}`);
        found.push(...wrong.map((one) => `${state}, ${name}: ${one}`));
        await mounted.unmount();
      }
    expect(found).toEqual([]);
  });

// The table's figures are read from styles: this is read from the picture.
for (const dir of ["ltr", "rtl"] as const)
  test(`${dir}: a Timeline's line is drawn between its dots and not under the last`, async ({
    mount,
    page,
  }) => {
    await mount(
      <ListLook part="Timeline" state="rest" theme="light" dir={dir} />,
    );
    const list = page.getByRole("list");
    const frame = await boxOf(list);
    const dots = await Promise.all(
      (await list.locator("[data-timeline-dot]").all()).map(boxOf),
    );
    const x = across(dots[0]) - frame.left;
    const at = (y: number) => [x, y - frame.top] as const;
    const [dot, above, line, below, last] = await coloursAt(list, [
      at(middle(dots[0])),
      at(dots[0].bottom + 2),
      at((dots[0].bottom + dots[1].top) / 2),
      at(dots[1].top - 2),
      at(dots[2].bottom + 8),
    ]);
    const white = [255, 255, 255] as const;
    expect(apart(dot, [16, 81, 232]), "the dot").toBeLessThan(12);
    expect(apart(line, [199, 202, 209]), "the line").toBeLessThan(12);
    for (const clear of [above, below, last])
      expect(apart(clear, [...white]), "clear").toBeLessThan(6);
  });

test("a page is black words, greyed under the pointer, and the current one keeps its blue there", async ({
  mount,
  page,
}) => {
  await mount(<PageLinks />);
  const read = async (link: Locator) => {
    await settled(page);
    return link.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.color, style.backgroundColor, style.borderTopColor];
    });
  };
  const other = page.getByRole("link", { name: "1", exact: true });
  const current = page.getByRole("link", { name: "2", exact: true });
  const [ink, clear] = await read(other);
  expect(clear).toBe("rgba(0, 0, 0, 0)");
  await other.hover();
  const [inkHovered, fill] = await read(other);
  expect(inkHovered).toBe(ink);
  expect(fill).not.toBe(clear);
  const [number, white, edge] = await read(current);
  await current.hover();
  const [numberHovered, grey, edgeHovered] = await read(current);
  expect([numberHovered, edgeHovered]).toEqual([number, edge]);
  expect(grey).not.toBe(white);
});

test("compact pages are 32, with the same look", async ({ mount, page }) => {
  await mount(<PageLinks density="compact" />);
  for (const name of ["1", "2", "Go to previous page"]) {
    const link = page.getByRole("link", { name, exact: true });
    expect((await boxOf(link)).height, name).toBe(32);
  }
});

for (const dir of ["ltr", "rtl"] as const)
  test(`${dir}: under 640 a Tabs list fills its room, and one that does not fit scrolls`, async ({
    mount,
    page,
  }) => {
    await mount(<TabRows dir={dir} />);
    const room = (await boxOf(page.getByTestId("room"))).width - 32;
    const list = async (id: string) => {
      const track = page.getByTestId(id);
      const box = await boxOf(track);
      const tabs = await Promise.all(
        (await track.getByRole("tab").all()).map(boxOf),
      );
      return { box, tabs, track };
    };
    const fits = await list("fits");
    expect(fits.box.width).toBeCloseTo(room, 0);
    // 4 at both ends, the tabs edge to edge.
    const sum = fits.tabs.reduce((all, tab) => all + tab.width, 0);
    expect(sum).toBeCloseTo(room - 8, 0);

    // One width for both would cut the long one: each has its words' width
    // at least, and the list still fills.
    const uneven = await list("uneven");
    expect(uneven.box.width).toBeCloseTo(room, 0);
    await expect(uneven.track).not.toHaveAttribute("data-scrollable");
    const words = await wordLines(uneven.track.getByRole("tab").last());
    expect(words).toHaveLength(1);
    expect(words[0].right - words[0].left).toBeLessThanOrEqual(
      uneven.tabs[1].width - 24 + 0.5,
    );

    const long = await list("long");
    expect(long.box.width).toBeCloseTo(room, 0);
    await expect(long.track).toHaveAttribute("data-scrollable", "");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(402);

    // An app's own grid stays one.
    const grid = await list("grid");
    expect(grid.tabs[2].top).toBeGreaterThan(grid.tabs[0].top + 20);
    expect(grid.tabs[1].width).toBeCloseTo((room - 8) / 2, 0);

    // Beside a control it leaves it its place.
    const beside = await list("beside");
    const row = await boxOf(page.getByTestId("row"));
    const filter = await boxOf(page.getByRole("button", { name: "Filter" }));
    expect(beside.box.width + 8 + filter.width).toBeLessThanOrEqual(
      row.width + 0.5,
    );
  });

test.describe("at 640 and wider", () => {
  test.use({ viewport: { width: 640, height: 780 } });

  test("a Tabs list hugs its words, as it did", async ({ mount, page }) => {
    await mount(<TabRows />);
    expect((await boxOf(page.getByTestId("fits"))).width).toBeLessThan(300);
  });

  test("a toast stands in the bottom end corner, as it did", async ({
    mount,
    page,
  }) => {
    await mount(<PhoneToasts />);
    await settled(page);
    const [first, second] = await Promise.all(
      [1, 2].map((number) => boxOf(toastAt(page, number))),
    );
    expect(780 - second.bottom).toBe(16);
    expect(640 - second.right).toBe(16);
    expect(second.top - first.bottom).toBe(8);
  });
});

for (const over of [undefined, "bar", "sheet"] as const)
  test(`on a phone the newest toast is the lowest, and takes presses${over ? ` over a bottom ${over}` : ""}`, async ({
    mount,
    page,
  }) => {
    await mount(<PhoneToasts over={over} />);
    await settled(page);
    const boxes = await Promise.all(
      [1, 2].map((number) => boxOf(toastAt(page, number))),
    );
    expect(780 - boxes[1].bottom).toBe(16);
    expect(boxes[1].top - boxes[0].bottom).toBe(8);
    for (const number of [1, 2]) {
      const action = await boxOf(
        toastAt(page, number).getByText("Undo", { exact: true }),
      );
      expect(
        await page.evaluate(
          ([x, y]) =>
            document.elementFromPoint(x, y)?.closest("li")?.textContent,
          [across(action), middle(action)],
        ),
      ).toContain(`Toast ${number}`);
    }
    // What shows round the toasts is still under the finger.
    expect(
      await page.evaluate(
        () => document.elementFromPoint(8, 775)?.closest("ol") ?? null,
      ),
    ).toBeNull();
  });

test("more toasts than a phone has room for keep the newest in view", async ({
  mount,
  page,
}) => {
  await mount(<PhoneToasts count={14} />);
  await settled(page);
  const newest = await boxOf(toastAt(page, 14));
  expect(780 - newest.bottom).toBe(16);
});

test("a toast stands over the phone's own bar, and rises from below", async ({
  mount,
  page,
}) => {
  await mount(<PhoneToasts />);
  const { padding, from } = await page
    .locator("ol", { has: toastAt(page, 1) })
    .evaluate((list) => {
      const rules: string[] = [];
      const walk = (all: CSSRuleList) => {
        for (const rule of all) {
          if (rule instanceof CSSStyleRule && /safe-area/.test(rule.cssText)) {
            const selector = rule.selectorText.replaceAll(":scope ", "");
            if (selector.startsWith(".") && list.matches(selector))
              rules.push(rule.cssText);
          }
          const inner = (rule as CSSGroupingRule).cssRules;
          if (inner) walk(inner);
        }
      };
      for (const sheet of document.styleSheets) walk(sheet.cssRules);
      return {
        padding: rules.join("\n"),
        from: getComputedStyle(list.querySelector("li")!)
          .getPropertyValue("--tw-enter-translate-y")
          .trim(),
      };
    });
  expect(padding).toContain("safe-area-inset-bottom");
  expect(from).toBe("100%");
});

for (const density of ["default", "compact"] as const)
  test(`${density}: a long Tree gives the rows it has not drawn their 44`, async ({
    mount,
    page,
  }) => {
    await mount(<LongTree density={density} />);
    const scroller = page.locator(".overflow-y-auto");
    await expect
      .poll(() => scroller.evaluate((element) => element.scrollHeight))
      .toBe(200 * 44);
    // A page of rows is what the 440 holds, less one to keep.
    await page.getByRole("treeitem").first().focus();
    await page.keyboard.press("PageDown");
    await expect(
      page.getByRole("treeitem", { name: "Room 10", exact: true }),
    ).toBeFocused();
  });

/** A row with actions beside one with none, and where its actions stand. */
const readActions = async (page: Page) => {
  const [first, second] = [0, 1].map((at) =>
    page.getByRole("treeitem").nth(at),
  );
  await expect(second).toBeVisible();
  const row = await boxOf(first);
  const [edit, remove] = await Promise.all(
    ["Edit", "Delete"].map((name) =>
      boxOf(page.getByRole("button", { name, exact: true })),
    ),
  );
  const words = await boxOf(first.getByText("Draft", { exact: true }));
  return {
    row: row.height,
    plain: (await boxOf(second)).height,
    // From the end of what stands before them to the first one's middle.
    before: Math.max(across(edit) - words.right, words.left - across(edit)),
    step: Math.abs(across(remove) - across(edit)),
    // From the row's end, whichever side that is.
    end: Math.min(across(remove) - row.left, row.right - across(remove)),
    centred: Math.abs(middle(edit) - middle(row)),
  };
};

for (const dir of ["ltr", "rtl"] as const)
  for (const own of [false, true])
    for (const density of ["default", "compact"] as const)
      test(`${dir}, ${density}: a Tree's row is as tall with ${own ? "an app's own" : "Kozmos's"} actions as without, and a finger finds them 44 apart (GAP-607)`, async ({
        mount,
        page,
      }) => {
        await mount(<TreeWithActions density={density} own={own} dir={dir} />);
        const read = await readActions(page);
        expect(read.row).toBe(read.plain);
        expect(read.row).toBe(44);
        expect(read.centred).toBeLessThan(0.51);
        expect(read.step).toBe(44);
        expect(read.end).toBe(22);
        expect(read.before).toBeCloseTo(22, 0);
      });

test.describe("under a mouse", () => {
  test.use({ hasTouch: false, isMobile: false });

  test("a Tree's row is as tall as its actions at most, and they stand 4 apart (GAP-607)", async ({
    mount,
    page,
  }) => {
    for (const [density, own, row, step] of [
      ["default", false, 44, 48],
      ["default", true, 40, 32],
      ["compact", false, 32, 32],
      ["compact", true, 32, 32],
    ] as const) {
      const mounted = await mount(
        <TreeWithActions
          density={density}
          compactPage={density === "compact"}
          own={own}
        />,
      );
      const read = await readActions(page);
      const at = `${density}, ${own ? "an app's own" : "Kozmos's"}`;
      expect(read.row, at).toBe(row);
      expect(read.plain, at).toBe(density === "compact" ? 32 : 40);
      expect(read.step, at).toBe(step);
      await mounted.unmount();
    }
  });

  test("a compact Tree's rows are 32, as they were", async ({
    mount,
    page,
  }) => {
    await mount(
      <ListLook part="Tree row" state="compact" theme="light" dir="ltr" />,
    );
    expect((await boxOf(page.getByRole("treeitem").first())).height).toBe(32);
  });
});

test("a disabled Accordion's title is not underlined under the pointer", async ({
  mount,
  page,
}) => {
  for (const [state, line] of [
    ["disabled", "none"],
    ["rest", "underline"],
  ]) {
    const mounted = await mount(
      <ListLook part="Accordion" state={state} theme="light" dir="ltr" />,
    );
    const trigger = page.getByRole("button");
    const box = await boxOf(trigger);
    await page.mouse.move(box.left + 20, middle(box));
    await expect(trigger, state).toHaveCSS("text-decoration-line", line);
    await mounted.unmount();
  }
});

test("a disabled row that would open another menu is the disabled grey, as any disabled row", async ({
  mount,
  page,
}) => {
  for (const context of [undefined, true] as const) {
    const mounted = await mount(
      <MenuInAMenu dir="ltr" context={context} disabled />,
    );
    if (context) await page.getByText("Level 1").click({ button: "right" });
    const row = page.getByRole("menuitem");
    await expect(row).toHaveAttribute("data-disabled", "");
    await expect(row).toHaveCSS("color", "rgb(93, 98, 111)");
    await expect(row).toHaveCSS("pointer-events", "none");
    await page.keyboard.press("Escape");
    await mounted.unmount();
  }
});

/** From the end of the words in `row` to its chevron, on the side it is on. */
const clearOfTheWords = (row: Locator) =>
  row.evaluate((element) => {
    const range = document.createRange();
    const words = document
      .createTreeWalker(element, NodeFilter.SHOW_TEXT)
      .nextNode()!;
    range.selectNodeContents(words);
    const word = range.getBoundingClientRect();
    const icon = element.querySelector("svg")!.getBoundingClientRect();
    return Math.max(icon.left - word.right, word.left - icon.right);
  });

for (const dir of ["ltr", "rtl"] as const) {
  test(`${dir}: a trail's names stand 8 from the chevrons, on a phone and wider`, async ({
    mount,
    page,
  }) => {
    await mount(<Trail dir={dir} />);
    for (const width of [402, 800]) {
      await page.setViewportSize({ width, height: 780 });
      const [name, chevron, last] = await Promise.all(
        (await page.locator("ol > li").all()).map(boxOf),
      );
      const [before, after] =
        dir === "ltr"
          ? [chevron.left - name.right, last.left - chevron.right]
          : [name.left - chevron.right, chevron.left - last.right];
      expect(before, `before, at ${width}`).toBeCloseTo(8, 1);
      expect(after, `after, at ${width}`).toBeCloseTo(8, 1);
    }
  });

  test(`${dir}: the chevron of a row that opens another menu stands clear of its words`, async ({
    mount,
    page,
  }) => {
    for (const context of [undefined, true] as const) {
      const mounted = await mount(<MenuInAMenu dir={dir} context={context} />);
      if (context) await page.getByText("Level 1").click({ button: "right" });
      const row = page.getByRole("menuitem");
      await expect(row).toBeVisible();
      // The menu grows as it opens: measured once it has.
      await row.evaluate((element) =>
        Promise.all(
          element
            .closest("[role=menu]")!
            .getAnimations()
            .map((animation) => animation.finished),
        ),
      );
      expect(
        await clearOfTheWords(row),
        context ? "a context menu's" : "a menu's",
      ).toBeCloseTo(8, 1);
      await page.keyboard.press("Escape");
      await mounted.unmount();
    }
  });
}

// Forced colours paint every fill in the page's own: a line or a dot that is
// a fill alone was not there.
test("in forced colours the lines and dots are drawn, and a disabled title is the system's grey", async ({
  mount,
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "forced colours are emulated in Chromium",
  );
  await page.emulateMedia({ forcedColors: "active" });
  const component = await mount(<FilledMarks />);
  for (const [part, marks] of [
    ["stepper", ".flex-1"],
    ["timeline", "[data-timeline-dot]"],
  ] as const) {
    const root = component.getByTestId(part);
    const frame = await boxOf(root);
    for (const mark of await root.locator(marks).all()) {
      const box = await boxOf(mark);
      const [drawn, page] = await coloursAt(root, [
        [across(box) - frame.left, box.top + 0.5 - frame.top],
        [frame.width - 1, frame.height - 1],
      ]);
      expect(apart(drawn, page), marks).toBeGreaterThan(200);
    }
  }
  const root = component.getByTestId("timeline");
  const frame = await boxOf(root);
  const dots = await Promise.all(
    (await root.locator("[data-timeline-dot]").all()).map(boxOf),
  );
  const [line, ground] = await coloursAt(root, [
    [
      across(dots[0]) - frame.left,
      (dots[0].bottom + dots[1].top) / 2 - frame.top,
    ],
    [frame.width - 1, frame.height - 1],
  ]);
  expect(apart(line, ground), "the timeline's line").toBeGreaterThan(200);
  const { ink, grey } = await component
    .getByRole("button")
    .evaluate((button) => {
      const probe = document.createElement("i");
      probe.style.color = "GrayText";
      button.append(probe);
      const grey = getComputedStyle(probe).color;
      probe.remove();
      return { ink: getComputedStyle(button).color, grey };
    });
  expect(ink).toBe(grey);
});
