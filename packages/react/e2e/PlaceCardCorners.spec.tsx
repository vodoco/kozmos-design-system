import { expect, test } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import { CASES, type CaseName } from "./PlaceCardCorners.cases";
import { PlaceCardCorners } from "./PlaceCardCorners.fixture";

/**
 * Decision 359: a place card keeps what it says to its four corners. The name
 * is 4 under the corner's tab, or 12 from the top with no tab; the logo is 16
 * from the top and from the end, whatever the tab; every line after the name
 * ends 12 from the foot, and so does the time, at the end. The press is 80
 * tall at least, its tab included.
 */

interface Box {
  top: number;
  bottom: number;
  start: number;
  end: number;
}

/**
 * Everything the press draws, each from the press's own top, start and end:
 * `bottom` is from the foot. The words are the boxes of their text, not their
 * elements', so a line cut or laid over another shows.
 */
const read = (page: Page) =>
  page.locator(".kozmos-poi-result-select").evaluate((press) => {
    const edge = press.getBoundingClientRect();
    const rtl = getComputedStyle(press).direction === "rtl";
    const from = (box: {
      top: number;
      bottom: number;
      left: number;
      right: number;
    }) => ({
      top: box.top - edge.top,
      bottom: edge.bottom - box.bottom,
      start: rtl ? edge.right - box.right : box.left - edge.left,
      end: rtl ? box.left - edge.left : edge.right - box.right,
    });
    const one = (selector: string) => {
      const found = press.querySelector(selector);
      return found ? from(found.getBoundingClientRect()) : null;
    };
    const name = press.querySelector(".kozmos-poi-result-name")!;
    const time = [...press.querySelectorAll("span")].find(
      (element) =>
        !element.childElementCount &&
        /^(More than )?\d+ min$/.test(element.textContent ?? ""),
    );
    const includes = press.querySelector(".kozmos-poi-result-breakdown");
    // Each of the lines after the name: what has words of its own, or a chip.
    const lines = [...press.querySelectorAll("span, li")]
      .filter(
        (element) =>
          name.compareDocumentPosition(element) &
            Node.DOCUMENT_POSITION_FOLLOWING &&
          element !== time &&
          element !== includes &&
          (element.matches("li") ||
            (!element.closest(".kozmos-poi-result-select li") &&
              [...element.childNodes].some(
                (node) => node.nodeType === Node.TEXT_NODE,
              ))),
      )
      .map((element) => from(element.getBoundingClientRect()));
    return {
      height: edge.height,
      width: edge.width,
      overflow: press.scrollWidth - press.clientWidth,
      tab: one("[data-tab]"),
      name: from(name.getBoundingClientRect()),
      logo: one("img"),
      time: time && from(time.getBoundingClientRect()),
      includes: includes && from(includes.getBoundingClientRect()),
      lines,
    };
  });

type Places = Awaited<ReturnType<typeof read>>;

const near = (actual: number, expected: number, what: string) =>
  expect(Math.abs(actual - expected), `${what}: ${actual}`).toBeLessThan(0.6);

/** Two boxes of one press share no point. */
const apart = (at: Places, a: Box, b: Box) =>
  at.height - a.bottom <= b.top + 0.5 ||
  at.height - b.bottom <= a.top + 0.5 ||
  at.width - a.end <= b.start + 0.5 ||
  at.width - b.end <= a.start + 0.5;

/** What holds at every size of text: no measure, only the order of things. */
const nothingMeets = (at: Places) => {
  const all: [string, Box][] = [["name", at.name]];
  for (const what of ["tab", "logo", "time", "includes"] as const)
    if (at[what]) all.push([what, at[what]!]);
  at.lines.forEach((line, index) => all.push([`line ${index + 1}`, line]));
  for (const [index, [what, box]] of all.entries()) {
    for (const side of ["top", "bottom", "start", "end"] as const)
      expect(box[side], `${what} is inside, ${side}`).toBeGreaterThan(-0.5);
    for (const [other, its] of all.slice(index + 1))
      expect(
        apart(at, box, its),
        `${what} and ${other} are apart: ${JSON.stringify([box, its])}`,
      ).toBe(true);
  }
  expect(at.overflow, "nothing runs past the card").toBeLessThan(1);
};

const atTheCorners = (at: Places) => {
  // The tab is flush in its corner, 20 tall on one line, and the name 4
  // under it, so 24 from the top.
  if (at.tab) {
    near(at.tab.top, 0, "the tab's top");
    near(at.name.top - (at.height - at.tab.bottom), 4, "the name's clearance");
  } else near(at.name.top, 12, "the name's top");
  near(at.name.start, 16, "the name's start");

  if (at.logo) {
    near(at.logo.top, 16, "the logo's top");
    near(at.logo.end, 16, "the logo's end");
  }

  const last = at.lines[at.lines.length - 1];
  near(last.bottom, 12, "the last line's foot");
  expect(
    at.lines[0].top - (at.height - at.name.bottom),
    "the first line after the name",
  ).toBeGreaterThan(1.4);
  for (const line of at.lines) near(line.start >= 16 ? 0 : 1, 0, "a line");

  if (at.time) {
    const foot = at.includes ?? at.time;
    near(foot.bottom, 12, "the time's foot");
    near(at.time.end, 16, "the time's end");
    if (at.includes) {
      near(at.includes.end, 16, "what it includes, its end");
      near(
        at.includes.top - (at.height - at.time.bottom),
        2,
        "what it includes, under the time",
      );
    }
    if (at.logo)
      expect(
        at.time.top - (at.height - at.logo.bottom),
        "the time under the logo",
      ).toBeGreaterThan(7.4);
  }
  expect(at.height, "the press's height").toBeGreaterThan(79.5);
};

const names = Object.keys(CASES) as CaseName[];

for (const appearance of ["card", "row"] as const)
  for (const of of names)
    test(`a ${appearance} with ${of} keeps to its four corners`, async ({
      mount,
      page,
    }) => {
      for (const dir of ["ltr", "rtl"] as const) {
        const component = await mount(
          <PlaceCardCorners of={of} dir={dir} appearance={appearance} />,
        );
        const at = await read(page);
        atTheCorners(at);
        nothingMeets(at);
        await component.unmount();
      }
    });

test("the name is 24 from the top under a tab of one line", async ({
  mount,
  page,
}) => {
  await mount(<PlaceCardCorners of="a number and a logo" />);
  near((await read(page)).name.top, 24, "the name's top");
});

// 80 was the row under the tab, so a number made its card 100.
test("80 is the whole press, its tab included", async ({ mount, page }) => {
  let component = await mount(<PlaceCardCorners of="two lines" />);
  near((await read(page)).height, 80, "two lines");
  await component.unmount();
  // 20 of tab, 4, the name's 22.5, 2, the floor's 20 and 12.
  component = await mount(<PlaceCardCorners of="a number" />);
  near((await read(page)).height, 80.5, "a number and two lines");
  await component.unmount();
  // 16, the logo's 48, 8, the time's 20 and 12, with a number or without.
  for (const of of ["a logo", "a number and a logo"] as const) {
    component = await mount(<PlaceCardCorners of={of} />);
    near((await read(page)).height, 104, of);
    await component.unmount();
  }
});

test("a long label wraps in the words' column, and alone has the whole width", async ({
  mount,
  page,
}) => {
  const ends: Record<string, number> = {};
  for (const of of [
    "a long label and a logo",
    "a long label and a time",
    "a long label alone",
  ] as const) {
    const component = await mount(<PlaceCardCorners of={of} width={300} />);
    const at = await read(page);
    nothingMeets(at);
    const beside = at.logo ?? at.time;
    if (beside) {
      expect(at.height - at.tab!.bottom, `${of} wraps`).toBeGreaterThan(30);
      // 12 of the columns' gap between the label and what is at the end.
      expect(beside.start - (at.width - at.tab!.end), of).toBeGreaterThan(11.4);
    }
    ends[of] = at.tab!.end;
    await component.unmount();
  }
  expect(ends["a long label alone"]).toBeLessThan(
    ends["a long label and a time"] - 20,
  );
});

for (const of of names)
  test(`nothing of ${of} meets at 320 and 200 % text`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    for (const dir of ["ltr", "rtl"] as const) {
      const component = await mount(
        <PlaceCardCorners of={of} dir={dir} width={320} theme="dark" />,
      );
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "32px";
      });
      const at = await read(page);
      nothingMeets(at);
      // The corners hold, in the reader's own size of text.
      const last = at.lines[at.lines.length - 1];
      if (at.time)
        near((at.includes ?? at.time).bottom, last.bottom, "one foot");
      if (at.logo) near(at.logo.top, 32, "the logo's top");
      await component.unmount();
    }
  });

test("the older look keeps its places", async ({ mount, page }) => {
  await mount(
    <PlaceCardCorners of="a number and a logo" presentationStyle="legacy" />,
  );
  const at = await read(page);
  // 24 over what is in it and 12 under, the logo and its time together.
  near(at.logo!.top, 24, "the logo's top");
  near(at.time!.top - (at.height - at.logo!.bottom), 8, "the time");
  near(at.time!.bottom, 12, "the time's foot");
  const first = at.name.top;
  const last = at.lines[at.lines.length - 1].bottom;
  near(first - 24, last - 12, "the words are in the middle");
});

test("a summary stops at two lines, its rest said and not drawn", async ({
  mount,
  page,
}) => {
  const long =
    "The calmest of the three lounges, before security, with showers, a quiet room, a children's corner and a view of both runways.";
  for (const presentationStyle of ["sdk", "legacy"] as const) {
    const heights: number[] = [];
    for (const summary of [long, `${long} ${long}`]) {
      const component = await mount(
        <PlaceCardCorners
          of="a number and a logo"
          presentationStyle={presentationStyle}
          summary={summary}
        />,
      );
      const line = page.getByText(summary, { exact: true });
      await expect(line).toBeVisible();
      heights.push((await line.boundingBox())!.height);
      await component.unmount();
    }
    // 14 on 20.
    expect(heights, presentationStyle).toEqual([40, 40]);
  }
});
