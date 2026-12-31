import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { apart, boxOf, coloursAt, type Rgb } from "./drawn";
import {
  BannerInitial,
  FilledParts,
  LinkHovers,
  LinkLines,
  SkeletonBand,
  SmallPartLook,
  SplitLooks,
  ToggleSizes,
} from "./SmallPartLooks.fixture";

// How the small parts look, held to one table: SwiftUI's and Compose's tests
// read the same file. Each row is read in both themes, then once more with
// every role it may name in a value of its own, so a part that draws the
// right colour from the wrong token fails too (as ControlLooks.spec.tsx).

interface Row {
  width?: number | "room";
  height?: number | "room";
  corner?: number | "round";
  side?: number;
  end?: number;
  gap?: number;
  rows?: number;
  edge?: { width: number; role?: string };
  fill?: string;
  words?: string;
  mark?: string;
  markSize?: number;
  type?: { size: number | "text"; line?: number | "text"; weight: number };
  underline?: boolean;
  shadow?: string;
  line?: { width: number; role: string; strength: number };
  band?: { role: string; seconds: number };
}

const { parts } = JSON.parse(
  readFileSync(
    join(__dirname, "../../../scripts/component-looks/small-parts.json"),
    "utf8",
  ),
) as { parts: Record<string, Record<string, Row>> };

/** Where a part draws each thing: a selector. */
interface Where {
  box: string;
  /** What casts its shadow, where that is not its box. */
  casts?: string;
  words?: string;
  mark?: string;
}

const WHERE: Record<string, Where> = {
  Badge: { box: ":scope > *", words: ":scope > *" },
  "Badge counter": {
    box: "[data-slot=badge-counter]",
    words: "[data-slot=badge-counter]",
  },
  Counter: { box: ":scope > *", words: ":scope > *" },
  Link: { box: "a", words: "a", mark: "a svg" },
  Avatar: { box: ".rounded-pill > *", words: ".rounded-pill > *" },
  Separator: { box: "[data-orientation]" },
  ToggleButton: { box: "button", words: "button", mark: "button svg" },
  SplitButton: { box: "button", casts: ":scope > *", words: "button" },
  "SplitButton menu half": {
    box: "button:last-child",
    mark: "button:last-child svg",
  },
  "SplitButton line": { box: "button" },
  Chip: { box: ".rounded-pill.border", words: ".truncate", mark: "svg" },
  ChipGroup: { box: ".kozmos-chip-group" },
  SegmentedControl: {
    box: ".rounded-\\[16px\\]",
    words: "[data-state=off]",
  },
  "SegmentedControl chosen": {
    box: "[data-state=on]",
    words: "[data-state=on]",
  },
  "Progress bar": { box: "[role=progressbar]" },
  "Progress done": { box: "[role=progressbar] > *" },
  Skeleton: { box: ".kozmos-skeleton" },
  FloatingActionButton: { box: "button", mark: "button svg" },
  IconButton: { box: "button", mark: "button svg" },
};

/** What of a row the part does not draw, in words. */
const unlike = (root: Locator, row: Row, where: Where) =>
  root.evaluate(
    (look, { row, where }) => {
      const wrong: string[] = [];
      const probe = document.createElement("i");
      look.append(probe);
      const drawn = (value: string) => {
        probe.style.color = value;
        return getComputedStyle(probe).color;
      };
      const role = (name: string) => drawn(`var(--${name})`);
      const compare = (what: string, got: unknown, want: unknown) => {
        if (got !== want) wrong.push(`${what} ${got}, not ${want}`);
      };
      const near = (what: string, got: number, want: number) => {
        if (Math.abs(got - want) > 0.6)
          wrong.push(`${what} ${Math.round(got * 10) / 10}, not ${want}`);
      };
      const colour = (what: string, got: string, name: string) => {
        if (got !== role(name)) wrong.push(`${what} ${got}, not ${name}`);
      };
      const find = (selector: string) => {
        const found = look.querySelector(selector);
        if (!found) wrong.push(`nothing at ${selector}`);
        return found;
      };
      /** The shadows an element draws: Tailwind's rings are there, unseen. */
      const shadows = (value: string) =>
        value
          .split(/,(?![^(]*\))/)
          .map((one) => one.trim())
          .filter(
            (one) => one !== "none" && !one.startsWith("rgba(0, 0, 0, 0)"),
          )
          .join(", ") || "none";
      /** Where the first of the words is drawn. */
      const firstWords = (element: Element) => {
        const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        while (text.nextNode()) {
          const range = document.createRange();
          range.selectNodeContents(text.currentNode);
          const rect = range.getBoundingClientRect();
          if (rect.width) return rect;
        }
        return element.getBoundingClientRect();
      };

      const box = find(where.box);
      const words = where.words ? find(where.words) : null;
      const mark = row.mark && where.mark ? find(where.mark) : null;
      if (box) {
        const style = getComputedStyle(box);
        const rect = box.getBoundingClientRect();
        // The room its parent gives it, inside the parent's own padding.
        const parent = box.parentElement!;
        const round = getComputedStyle(parent);
        const [wide, tall] = [
          parent.clientWidth -
            parseFloat(round.paddingLeft) -
            parseFloat(round.paddingRight),
          parent.clientHeight -
            parseFloat(round.paddingTop) -
            parseFloat(round.paddingBottom),
        ];
        if (row.width !== undefined)
          near("width", rect.width, row.width === "room" ? wide : row.width);
        if (row.height !== undefined)
          near(
            "height",
            rect.height,
            row.height === "room" ? tall : row.height,
          );
        if (row.rows !== undefined) {
          const [first, second, ...rest] = [...box.children].map((one) =>
            one.getBoundingClientRect(),
          );
          near("gap", second.left - first.right, row.gap!);
          const next = rest.find((one) => one.top > first.top + 1);
          if (next) near("rows", next.top - first.bottom, row.rows);
          else wrong.push("one row");
        }
        if (row.corner !== undefined) {
          // The end's: a part that meets another at its start is square there.
          const corner = parseFloat(style.borderTopRightRadius);
          const start = parseFloat(style.borderTopLeftRadius);
          if (row.corner === "round")
            compare("round", corner >= rect.height / 2, true);
          else compare("corner", Math.max(corner, start), row.corner);
        }
        if (row.edge) {
          compare("edge", parseFloat(style.borderTopWidth), row.edge.width);
          if (row.edge.role)
            colour("edge", style.borderTopColor, row.edge.role);
        }
        if (row.fill) {
          let at: Element | null = box;
          while (
            at &&
            getComputedStyle(at).backgroundColor === "rgba(0, 0, 0, 0)"
          )
            at = at.parentElement;
          colour(
            "fill",
            at ? getComputedStyle(at).backgroundColor : "none",
            row.fill,
          );
        }
        if (row.shadow) {
          let want = "none";
          if (row.shadow !== "none") {
            probe.style.boxShadow = `var(--${row.shadow})`;
            want = shadows(getComputedStyle(probe).boxShadow);
          }
          compare(
            "shadow",
            shadows(
              getComputedStyle(where.casts ? find(where.casts)! : box)
                .boxShadow,
            ),
            want,
          );
        }
        if (row.line) {
          compare("line", parseFloat(style.borderRightWidth), row.line.width);
          compare(
            "line's colour",
            style.borderRightColor,
            drawn(
              `color-mix(in srgb, var(--${row.line.role}) ${row.line.strength * 100}%, transparent)`,
            ),
          );
          const next = getComputedStyle(box.nextElementSibling!);
          compare("a second line", parseFloat(next.borderLeftWidth), 0);
        }
        if (row.band) {
          const [motion] = box.getAnimations();
          compare("moves", Boolean(motion), true);
          const timing = motion?.effect?.getComputedTiming();
          compare(
            "band's seconds",
            Number(timing?.duration) / 1000,
            row.band.seconds,
          );
          compare(
            "band's colour",
            style.backgroundImage.includes(role(row.band.role)),
            true,
          );
        }
        if (row.side !== undefined && (mark || words))
          near(
            "side",
            (mark?.getBoundingClientRect() ?? firstWords(words!)).left -
              rect.left -
              parseFloat(style.borderLeftWidth),
            row.side,
          );
        if (row.end !== undefined && words)
          near(
            "end",
            rect.right -
              parseFloat(style.borderRightWidth) -
              firstWords(words).right,
            row.end,
          );
      }
      if (words) {
        const style = getComputedStyle(words);
        if (row.words) colour("words", style.color, row.words);
        if (row.type) {
          const round = getComputedStyle(words.parentElement!);
          const { size, line, weight } = row.type;
          compare(
            "size",
            style.fontSize,
            size === "text" ? round.fontSize : `${size}px`,
          );
          if (line)
            compare(
              "line height",
              style.lineHeight,
              line === "text" ? round.lineHeight : `${line}px`,
            );
          compare("weight", style.fontWeight, String(weight));
        }
        if (row.underline !== undefined)
          compare(
            "underlined",
            style.textDecorationLine === "underline",
            row.underline,
          );
        if (row.gap !== undefined && mark)
          near(
            "gap",
            firstWords(words).left - mark.getBoundingClientRect().right,
            row.gap,
          );
      }
      if (mark && row.mark) {
        colour("mark", getComputedStyle(mark).color, row.mark);
        if (row.markSize)
          near("mark's size", mark.getBoundingClientRect().width, row.markSize);
      }
      probe.remove();
      return wrong;
    },
    { row, where },
  );

// Each role in a value of its own, whatever the theme gives it.
const rows = Object.values(parts).flatMap((states) => Object.values(states));
const named = (names: (string | undefined)[]) =>
  [...new Set(names)].filter((name) => name && name !== "none").sort();
const roleValues = Object.fromEntries([
  ...named(
    rows.flatMap((row) => [
      row.fill,
      row.words,
      row.mark,
      row.edge?.role,
      row.line?.role,
      row.band?.role,
    ]),
  ).map((name, index) => [`--${name}`, `rgb(200, 40, ${index * 9})`]),
  ...named(rows.map((row) => row.shadow)).map((name, index) => [
    `--${name}`,
    `0 1px 2px rgb(40, 200, ${index * 9})`,
  ]),
]);

test("every small part of the table is drawn here", () => {
  expect(Object.keys(WHERE).sort()).toEqual(Object.keys(parts).sort());
});

const holds = (part: string, states: Record<string, Row>) =>
  test(`${part} looks as the small parts' table says`, async ({
    mount,
    page,
  }) => {
    const found: string[] = [];
    for (const [state, row] of Object.entries(states))
      for (const [name, theme, tokens] of [
        ["light", "light", undefined],
        ["dark", "dark", undefined],
        ["by role", "light", roleValues],
      ] as const) {
        const look = await mount(
          <SmallPartLook
            part={part}
            state={state}
            theme={theme}
            tokens={tokens}
          />,
        );
        for (const wrong of await unlike(
          page.getByTestId("look"),
          row,
          WHERE[part],
        ))
          found.push(`${state}, ${name}: ${wrong}`);
        await look.unmount();
      }
    expect(found).toEqual([]);
  });

const { ChipGroup: chipGroup, ...others } = parts;
for (const [part, states] of Object.entries(others)) holds(part, states);

// Under a mouse a group's rows are 8 apart: only a finger needs the 16.
test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true });
  holds("ChipGroup", chipGroup);
});

// A ToggleButton was 36 beside a Button's 44 on touch, and 8 or 12 from its
// sides at every size.
for (const density of ["touch", "compact"] as const)
  test(`${density}: a ToggleButton is as tall as a Button of its size`, async ({
    mount,
  }) => {
    const component = await mount(<ToggleSizes density={density} />);
    for (const size of ["sm", "default", "lg"] as const) {
      const button = await boxOf(component.getByTestId(`button-${size}`));
      const toggle = await boxOf(component.getByTestId(`toggle-${size}`));
      expect(toggle.height, size).toBe(button.height);
      // A caller's own height still wins.
      const own = await boxOf(component.getByTestId(`own-${size}`));
      expect(own.height, `${size}: a caller's`).toBe(56);
    }
  });

// SplitButton's line was the page's colour at a fifth on a filled variant and
// the pressed fill on a subtle one; Figma draws the words' colour at .32 on
// every one, in one line. Its menu half was 32 wide, half a touch target.
for (const dir of ["ltr", "rtl"] as const)
  for (const theme of ["light", "dark"] as const)
    test(`${theme}, ${dir}: SplitButton draws one line on the fill in every variant`, async ({
      mount,
    }) => {
      const component = await mount(<SplitLooks theme={theme} dir={dir} />);
      for (const variant of [
        "default",
        "secondary",
        "subtle",
        "outline",
        "ghost",
        "destructive",
      ]) {
        const split = component.getByTestId(variant);
        const box = await boxOf(split);
        const menu = await boxOf(split.locator("button").last());
        expect(menu.width, `${variant}: menu half`).toBe(44);
        // The line is the main half's last pixel, beside the menu half.
        const seam = (dir === "ltr" ? menu.left : menu.right) - box.left;
        const step = dir === "ltr" ? 1 : -1;
        const at = (offset: number) => [seam + step * offset, 22] as const;
        const [line, main, half] = await coloursAt(split, [
          at(-0.5),
          at(-3),
          at(3),
        ]);
        expect(apart(main, half), `${variant}: one fill`).toBeLessThan(3);
        expect(apart(line, main), `${variant}: its line`).toBeGreaterThan(90);
      }
    });

// Disabled, the outline's line was in the full disabled grey, as its edge is,
// and the two halves read as two buttons (GAP-595).
for (const dir of ["ltr", "rtl"] as const)
  for (const theme of ["light", "dark"] as const)
    test(`${theme}, ${dir}: a disabled SplitButton's line is its words' colour at 32 % in every variant (GAP-595)`, async ({
      mount,
    }) => {
      const component = await mount(
        <SplitLooks theme={theme} dir={dir} disabled />,
      );
      const lines: Record<string, number> = {};
      for (const variant of [
        "default",
        "secondary",
        "subtle",
        "outline",
        "ghost",
        "destructive",
      ]) {
        const split = component.getByTestId(variant);
        const main = split.locator("button").first();
        const { width } = await boxOf(main);
        const at = (fromEnd: number) =>
          [dir === "ltr" ? width - fromEnd : fromEnd, 22] as const;
        const [line, fill] = await coloursAt(main, [at(0.5), at(3)]);
        const words = await main.evaluate((button) =>
          getComputedStyle(button).color.match(/\d+/g)!.map(Number),
        );
        // How far from the fill to the words the line is, in hundredths.
        const far = (colour: number[]) =>
          colour.reduce(
            (sum, value, i) => sum + Math.abs(value - fill![i]!),
            0,
          );
        lines[variant] = Math.round((far(line!) / far(words)) * 100);
      }
      for (const [variant, strength] of Object.entries(lines))
        expect(
          Math.abs(strength - 32),
          `${variant}, in ${JSON.stringify(lines)}`,
        ).toBeLessThanOrEqual(3);
    });

// Ghost and link have no fill and no edge, so the line between their halves
// stood alone on the page: one thin pale edge goes round the pair (decision
// 327). It takes no room, and a disabled ghost has the disabled fill instead.
for (const dir of ["ltr", "rtl"] as const)
  for (const theme of ["light", "dark"] as const)
    test(`${theme}, ${dir}: a SplitButton with no fill has one pale edge round the pair (decision 327)`, async ({
      mount,
    }) => {
      const found: string[] = [];
      for (const disabled of [false, true]) {
        const component = await mount(
          <SplitLooks theme={theme} dir={dir} disabled={disabled} />,
        );
        for (const variant of [
          "default",
          "secondary",
          "subtle",
          "outline",
          "ghost",
          "link",
          "destructive",
        ]) {
          const split = component.getByTestId(variant);
          const { width, height } = await boxOf(split);
          const menu = await boxOf(split.locator("button").last());
          const box = await boxOf(split);
          const pale = await split.evaluate((element) => {
            const probe = document.createElement("i");
            probe.style.color = "var(--semantics-border-subtle)";
            element.append(probe);
            const colour = getComputedStyle(probe).color;
            probe.remove();
            return colour.match(/\d+/g)!.slice(0, 3).map(Number) as Rgb;
          });
          const seam = (dir === "ltr" ? menu.left : menu.right) - box.left;
          const edges = {
            "the left": [0.5, height / 2],
            "the right": [width - 0.5, height / 2],
            "over the words": [dir === "ltr" ? 40 : width - 40, 0.5],
            "under the words": [dir === "ltr" ? 40 : width - 40, height - 0.5],
            "over the caret": [seam + (dir === "ltr" ? 22 : -22), 0.5],
            "under the caret": [
              seam + (dir === "ltr" ? 22 : -22),
              height - 0.5,
            ],
          } as const;
          const [fill, ...drawn] = await coloursAt(split, [
            [dir === "ltr" ? 8 : width - 8, height / 2],
            ...Object.values(edges),
          ]);
          const edged =
            variant === "link" || (variant === "ghost" && !disabled);
          Object.keys(edges).forEach((where, i) => {
            // The secondary's own fill is that grey in light: no edge shows.
            const isPale =
              apart(drawn[i]!, pale) < 6 && apart(fill!, pale) >= 6;
            if (isPale !== edged)
              found.push(
                `${variant}${disabled ? ", disabled" : ""}: ${where} is ${drawn[i]}`,
              );
          });
          // The edge takes no room: the pair is its two halves, 44 tall.
          const main = await boxOf(split.locator("button").first());
          expect(width, `${variant}: wide`).toBeCloseTo(
            main.width + menu.width,
            1,
          );
          expect(height, `${variant}: tall`).toBe(44);
        }
        await component.unmount();
      }
      expect(found).toEqual([]);
    });

// The outline's own edge made its menu half 33 wide in compact: 8 of room on
// each side of the caret and the edge's 1 were more than the 32.
test("compact: SplitButton's menu half is 32 wide in every variant", async ({
  mount,
}) => {
  const component = await mount(<SplitLooks theme="light" density="compact" />);
  const widths: Record<string, number> = {};
  for (const variant of [
    "default",
    "secondary",
    "subtle",
    "outline",
    "ghost",
    "link",
    "destructive",
  ]) {
    const menu = component.getByTestId(variant).locator("button").last();
    widths[variant] = (await boxOf(menu)).width;
  }
  expect(widths).toEqual({
    default: 32,
    secondary: 32,
    subtle: 32,
    outline: 32,
    ghost: 32,
    link: 32,
    destructive: 32,
  });
});

test("compact: SplitButton's menu half is 32 wide at every size, and its halves one height", async ({
  mount,
}) => {
  const component = await mount(<SplitLooks theme="light" density="compact" />);
  for (const [id, height] of [
    ["sm", 32],
    ["default", 40],
    ["lg", 48],
  ] as const) {
    const halves = component.getByTestId(id).locator("button");
    const main = await boxOf(halves.first());
    const menu = await boxOf(halves.last());
    expect([main.height, menu.height, menu.width], id).toEqual([
      height,
      height,
      32,
    ]);
  }
});

// A link in a sentence was told from the words round it by its colour alone.
for (const [dir, font] of [
  ["ltr", ""],
  ["rtl", ""],
  // Its space is over twice as wide, and the line ran on under it.
  ["ltr", "monospace"],
  ["rtl", "monospace"],
] as const)
  test(`${dir}${font && `, ${font}`}: a Link is underlined at the size of the text round it, and not up to its icon`, async ({
    mount,
    page,
  }) => {
    const component = await mount(<LinkLines theme="light" dir={dir} />);
    if (font)
      await page.addStyleTag({
        // Named twice: named alone, it is drawn smaller.
        content: `* { font-family: ${font}, ${font} !important; }`,
      });
    for (const [id, size] of [
      ["small", "14px"],
      ["large", "18px"],
      ["external", "18px"],
    ] as const) {
      const link = component.getByTestId(id);
      await expect(link, id).toHaveCSS("text-decoration-line", "underline");
      await expect(link, id).toHaveCSS("font-size", size);
      await expect(link, id).toHaveCSS("font-weight", "500");
    }
    // The line under the words, from their first letter to their last, and none
    // on to the icon. It is drawn below the link's own box, and breaks round a
    // tail where the font has one: so it is what the paragraph's picture loses
    // when the line is taken away, read column by column.
    const link = component.getByTestId("external");
    const paragraph = link.locator("..");
    const at = await link.evaluate((element) => {
      const name = document
        .createTreeWalker(element, NodeFilter.SHOW_TEXT)
        .nextNode()!;
      const range = document.createRange();
      range.setStart(name, 0);
      range.setEnd(name, name.textContent!.trimEnd().length);
      const words = range.getBoundingClientRect();
      const own = element.getBoundingClientRect();
      const round = element.parentElement!.getBoundingClientRect();
      return {
        left: own.left - round.left,
        right: own.right - round.left,
        height: round.height,
        words: [words.left - round.left, words.right - round.left],
      };
    });
    const columns = Array.from(
      { length: Math.floor(at.right - at.left) },
      (_, x) => at.left + x + 0.5,
    );
    const rows = Math.floor(at.height);
    const picture = () =>
      coloursAt(
        paragraph,
        columns.flatMap((x) =>
          Array.from({ length: rows }, (_, y) => [x, y + 0.5] as const),
        ),
      );
    const lined = await picture();
    await link.evaluate((element) => {
      element.style.textDecorationLine = "none";
    });
    const bare = await picture();
    const line = columns.filter((_, x) =>
      Array.from({ length: rows }, (_, y) => x * rows + y).some(
        (point) => apart(lined[point], bare[point]) > 120,
      ),
    );
    expect(line.length, "columns with a line").toBeGreaterThan(20);
    expect(Math.abs(line[0] - at.words[0]), "its start").toBeLessThan(3);
    expect(Math.abs(line.at(-1)! - at.words[1]), "its end").toBeLessThan(3);
    // What joins the icon to the words makes their line no taller.
    const plain = component.getByTestId("large").locator("..");
    expect(at.height, "the line's height").toBe((await boxOf(plain)).height);
  });

// The line was the default Link's hover until it showed at rest.
test("a Link answers the pointer where it stands: a heavier line, or a subtle one's darker words", async ({
  mount,
  page,
}) => {
  const component = await mount(<LinkHovers />);
  const look = (link: Locator) =>
    link.evaluate((element) => {
      const style = getComputedStyle(element);
      return { line: style.textDecorationThickness, words: style.color };
    });
  const credit = component.getByTestId("credits").getByRole("link");
  const links = {
    default: component.getByTestId("default"),
    subtle: component.getByTestId("subtle"),
    credit,
  };
  const seen: Record<string, unknown> = {};
  for (const [id, link] of Object.entries(links)) {
    await page.mouse.move(0, 0);
    const rest = { ...(await look(link)), box: await boxOf(link) };
    await link.hover();
    const hovered = { ...(await look(link)), box: await boxOf(link) };
    seen[id] = {
      line: [rest.line, hovered.line],
      words: rest.words === hovered.words ? "the same" : "changed",
      place: JSON.stringify(rest.box) === JSON.stringify(hovered.box),
    };
  }
  expect(seen).toEqual({
    default: { line: ["auto", "2px"], words: "the same", place: true },
    subtle: { line: ["auto", "auto"], words: "changed", place: true },
    // Its credits' box cuts what hangs lower than the line it has.
    credit: { line: ["auto", "auto"], words: "the same", place: true },
  });
});

// A Skeleton pulsed where the phones pass a band of light across it.
for (const [theme, inside] of [
  ["light", undefined],
  ["dark", undefined],
  ["dark", "light"],
  ["light", "dark"],
] as const)
  test(`${theme}${inside ? ` inside ${inside}` : ""}: a band of light passes across a Skeleton, and none of it shows at rest`, async ({
    mount,
  }) => {
    const component = await mount(
      <SkeletonBand theme={theme} inside={inside} />,
    );
    const skeleton = component.getByTestId("skeleton");
    /** The skeleton as it is a share of the way through. */
    const at = async (share: number) => {
      await skeleton.evaluate((element, share) => {
        const [motion] = element.getAnimations();
        motion.pause();
        motion.currentTime =
          Number(motion.effect!.getComputedTiming().duration) * share;
      }, share);
      return coloursAt(
        skeleton,
        [4, 50, 100, 150, 196].map((x) => [x, 20] as const),
      );
    };
    const grey = theme === "light" ? [199, 202, 209] : [46, 49, 56];
    const light = theme === "light" ? [222, 226, 230] : [70, 74, 83];
    const [start, , middle, , end] = await at(0.5);
    expect(apart(middle, light as never), "its middle").toBeLessThan(6);
    expect(apart(start, grey as never), "its start").toBeLessThan(8);
    expect(apart(end, grey as never), "its end").toBeLessThan(8);
    // It comes from the left and leaves at the right.
    const early = await at(0.25);
    const late = await at(0.75);
    expect(apart(early[0], light as never)).toBeLessThan(
      apart(early[2], light as never),
    );
    expect(apart(late[4], light as never)).toBeLessThan(
      apart(late[2], light as never),
    );
    for (const colour of await at(0))
      expect(apart(colour, grey as never), "at rest").toBeLessThan(3);
  });

test("a Skeleton is still, in its own grey, while motion is reduced", async ({
  mount,
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const component = await mount(<SkeletonBand theme="light" />);
  const skeleton = component.getByTestId("skeleton");
  expect(
    await skeleton.evaluate((element) => element.getAnimations().length),
  ).toBe(0);
  for (const colour of await coloursAt(
    skeleton,
    [4, 100, 196].map((x) => [x, 20] as const),
  ))
    expect(colour).toEqual([199, 202, 209]);
});

// Windows' high contrast repaints every fill in the page's own colour: a
// ToggleButton at rest, a Skeleton and a Progress bar vanished there, and a
// pressed toggle, a chosen chip and a chosen segment looked as the rest do.
for (const theme of ["light", "dark"] as const)
  test(`${theme}: in forced colours what a fill draws is still seen, and what is chosen shows`, async ({
    mount,
    page,
    browserName,
  }) => {
    test.skip(
      browserName !== "chromium",
      "forced colours are emulated in Chromium",
    );
    await page.emulateMedia({ forcedColors: "active", colorScheme: theme });
    const component = await mount(<FilledParts theme={theme} />);
    // The system's colours as they show on its page: the emulated Highlight
    // is see-through.
    const system = await component.evaluate((root) => {
      const probe = document.createElement("i");
      root.append(probe);
      const read = (name: string) => {
        probe.style.color = name;
        const [r, g, b, a = 1] = getComputedStyle(probe)
          .color.match(/[\d.]+/g)!
          .map(Number);
        return { rgb: [r, g, b], a };
      };
      const page = read("Canvas").rgb;
      const drawn = ["Canvas", "CanvasText", "GrayText", "Highlight"].map(
        (name) => {
          const { rgb, a } = read(name);
          return [name, rgb.map((c, i) => c * a + page[i] * (1 - a))] as const;
        },
      );
      probe.remove();
      return Object.fromEntries(drawn) as Record<
        string,
        [number, number, number]
      >;
    });
    const nearest = (colour: [number, number, number]) =>
      Object.keys(system).sort(
        (a, b) => apart(colour, system[a]) - apart(colour, system[b]),
      )[0];
    // Each part's edge, a pixel further in, and its fill beside its words.
    const drawn: Record<string, string> = {};
    const look = async (what: string, target: Locator, y: number) => {
      const at = await coloursAt(target, [
        [0.5, y],
        [1.5, y],
        [6, y],
      ]);
      drawn[what] = at.map(nearest).join(", ");
    };
    for (const id of ["toggle", "toggle-off", "toggle-off-on"])
      await look(id, component.getByTestId(id), 22);
    for (const id of ["chip", "chip-off", "chip-off-on"])
      await look(id, component.getByTestId(id), 16);
    await look("skeleton", component.getByTestId("skeleton"), 20);
    expect.soft(drawn).toEqual({
      toggle: "CanvasText, Canvas, Canvas",
      "toggle-off": "GrayText, Canvas, Canvas",
      "toggle-off-on": "GrayText, GrayText, Canvas",
      chip: "CanvasText, Canvas, Canvas",
      "chip-off": "GrayText, Canvas, Canvas",
      "chip-off-on": "GrayText, GrayText, Canvas",
      skeleton: "GrayText, Canvas, Canvas",
    });
    // What is chosen has another fill, and a bar's share done another than
    // the rest of it.
    const fill = async (target: Locator, x: number, y: number) =>
      nearest((await coloursAt(target, [[x, y]]))[0]);
    const segment = (state: string) =>
      component.locator(`.rounded-\\[12px\\][data-state=${state}]`);
    const bar = component.getByTestId("progress");
    expect
      .soft({
        toggle: await fill(component.getByTestId("toggle-on"), 6, 22),
        chip: await fill(component.getByTestId("chip-on"), 6, 16),
        segment: await fill(segment("on"), 6, 22),
        "another segment": await fill(segment("off"), 6, 22),
        "left of a bar": await fill(bar, 160, 4),
      })
      .toEqual({
        toggle: "Highlight",
        chip: "Highlight",
        segment: "Highlight",
        "another segment": "Canvas",
        "left of a bar": "GrayText",
      });
    const [done, left] = await coloursAt(bar, [
      [40, 4],
      [160, 4],
    ]);
    expect(apart(done, left), "a bar's share done").toBeGreaterThan(60);
    expect(apart(done, system.Canvas), "on the page").toBeGreaterThan(200);
  });

for (const theme of ["light", "dark"] as const) {
  test(`an app's initial in its banner is on the muted fill, inside its edge, in ${theme}`, async ({
    mount,
  }) => {
    // It is an Avatar's, whose own ground is the edge's grey: on that the
    // edge was lost.
    const component = await mount(<BannerInitial theme={theme} />);
    const drawn = await component
      .locator(".kozmos-client-app-banner-initial")
      .evaluate((initial) => {
        const probe = initial.ownerDocument.createElement("i");
        initial.append(probe);
        const role = (name: string) => {
          probe.style.color = `var(--${name})`;
          return getComputedStyle(probe).color;
        };
        const own = getComputedStyle(initial);
        const said = {
          fill: role("primitives-colors-background-100"),
          words: role("primitives-colors-foreground-0"),
          edge: role("semantics-border-subtle"),
        };
        return {
          said,
          got: {
            fill: own.backgroundColor,
            words: own.color,
            edge: getComputedStyle(initial.parentElement!).borderTopColor,
          },
        };
      });
    expect(drawn.got).toEqual(drawn.said);
    expect(drawn.got.fill).not.toBe(drawn.got.edge);
  });
}
