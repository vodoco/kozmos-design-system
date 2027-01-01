import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator, Page } from "@playwright/test";
import React from "react";
import { apart, boxOf, coloursAt, wordLines, type Rgb } from "./drawn";
import {
  Contrasts,
  PinOnGround,
  PlaceEnd,
  PlaceLook,
  PlaceSections,
  SheetTop,
  type LastThing,
  type SheetPart,
} from "./PlaceLooks.fixture";

// How places and the map look, held to one table: SwiftUI's and Compose's
// tests read the same file. Each row is read in both themes, then once more
// with every role it may name in a colour of its own, so a part that draws the
// right grey from the wrong token fails too (as ControlLooks.spec.tsx), and
// its distances right to left too.

interface Row {
  width?: number | "room";
  height?: number;
  corner?: number | "round";
  edge?: { width: number; role: string; sides?: string };
  fill?: string;
  words?: string;
  mark?: string;
  markSize?: number;
  type?: { size: number; line: number; weight: number };
  measures?: Record<string, number>;
}

const { parts } = JSON.parse(
  readFileSync(
    join(__dirname, "../../../scripts/component-looks/places.json"),
    "utf8",
  ),
) as { parts: Record<string, Record<string, Row>> };

// A phone: a touch screen, under 640 wide.
test.use({
  viewport: { width: 402, height: 780 },
  hasTouch: true,
  isMobile: async ({ browserName }, use) => use(browserName !== "firefox"),
});

/** Where a part draws each thing. */
interface Where {
  box?: string;
  words?: string;
  mark?: string;
}

const tile = ".kozmos-category-tile";
const banner = ".kozmos-client-app-banner";
const listed = (state: string) =>
  `[role=group] button${
    state === "rest"
      ? ":first-of-type"
      : state === "chosen"
        ? "[aria-pressed=true]"
        : ":disabled"
  }`;
const levelsCount = "[role=group] button > .rounded-pill";
const column = (state: string) =>
  `.kozmos-floor-selector-list button${
    state === "rest"
      ? ":not([aria-pressed=true]):not(:disabled)"
      : state === "chosen"
        ? "[aria-pressed=true]"
        : ":disabled"
  }`;
const outlined = ".kozmos-button-emotion-outline";
const quick = (state: string) =>
  `.kozmos-poi-header-actions > button:first-child${
    state === "pressed" ? "[aria-pressed=true]" : ""
  }`;
const panel = "[data-slot=map-shell-panel]";
const map = ".kozmos-map-control";
const select = ".kozmos-poi-result-select";
// A result's name, with what is said before it: the other lines follow it.
const heading = "span:has(> .kozmos-poi-result-name)";
const pill = ".kozmos-location-pin-pill";
const pinTile = ".kozmos-location-pin-tile";
const fact = ".kozmos-poi-summary-item:first-child";
const same = (words: string, mark?: string) => (): Where => ({
  box: words,
  words,
  mark,
});

const WHERE: Record<string, (state: string) => Where> = {
  CategoryTile: () => ({
    box: `${tile}-square`,
    words: `${tile} > span:last-child`,
    mark: `${tile}-square > svg`,
  }),
  "CategoryTile count": same(`${tile}-count`),
  CategoryField: () => ({
    box: ".kozmos-category-field",
    words: ".kozmos-category-field > span:nth-child(2)",
    mark: ".kozmos-category-field > span:first-child svg",
  }),
  "CategoryField count": same(".kozmos-category-field [data-slot=counter]"),
  "BrowseCategoriesPanel header": () => ({
    box: ".kozmos-browse-categories-first-row",
  }),
  ClientAppBanner: () => ({
    box: banner,
    words: `${banner}-text > :nth-child(2)`,
  }),
  "FloorSelector list": () => ({ box: "[role=group]" }),
  "FloorSelector level": (state) => same(listed(state))(),
  "FloorSelector count": same(levelsCount),
  "FloorSelector tile": () => ({
    box: map,
    words: ".kozmos-floor-selector-short-label",
  }),
  "FloorSelector column level": (state) => same(column(state))(),
  LanguageSwitcher: () => ({ words: ".kozmos-select-trigger > span" }),
  LocationPin: same(pill),
  "LocationPin featured": () => ({ box: pinTile }),
  "LocationPin place": () => ({ mark: ".kozmos-location-pin-teardrop > path" }),
  "LocationPin name": () => ({ words: ".kozmos-location-pin-label" }),
  "MapAttribution credit": () => ({ words: "li:first-child bdi" }),
  "MapAttribution linked credit": () => ({ words: "li a bdi" }),
  MapControlButton: () => ({ box: map, mark: `${map}-mark > svg` }),
  MapControlsGroup: () => ({}),
  MapInfoPanel: () => ({ box: ".kozmos-map-info-panel", words: "h2" }),
  "MapInfoPanel close": () => ({ box: ".kozmos-map-info-close button" }),
  "MapInfoPanel heading": () => ({ words: ".kozmos-map-info-faq > h3" }),
  "MapInfoPanel question": (state) =>
    state === "open"
      ? {
          box: ".kozmos-map-info-faq > div > div:first-child",
          words: ".kozmos-accordion-content > div",
        }
      : { words: ".kozmos-map-info-faq button" },
  "MapInfoPanel link": () => ({ words: ".kozmos-map-info-footer a" }),
  "MapInfoPanel credit": () => ({}),
  MapOverlay: () => ({}),
  MapStatusPill: (state) => ({
    box: ".kozmos-map-status-pill",
    words: ".kozmos-map-status-pill-words",
    mark: state === "rest" ? undefined : ".kozmos-map-status-pill-mark",
  }),
  MapView: () => ({ box: "[role=region]" }),
  MetaStrip: () => ({ box: ".kozmos-meta-strip", words: ".kozmos-meta-value" }),
  POICard: () => ({ box: ".kozmos-card", words: ".kozmos-card h3" }),
  "POICard subtitle": () => ({ words: ".kozmos-card h3 + p" }),
  "POICard description": () => ({ words: ".kozmos-card .leading-relaxed" }),
  "POICard action": same(`.kozmos-poi-card-actions ${outlined}`),
  POIDetailPanel: () => ({ box: "article", words: ".kozmos-poi-title" }),
  "POIDetailPanel quick action": (state) => ({
    box: quick(state),
    mark: `${quick(state)} > svg`,
  }),
  "POIDetailPanel level": () => ({ words: ".kozmos-poi-location > p" }),
  "POIDetailPanel availability": () => ({ words: ".kozmos-poi-availability" }),
  "POIDetailPanel description": () => ({ words: ".kozmos-poi-intro" }),
  "POIDetailPanel Go": same(
    ".kozmos-poi-action-primary",
    ".kozmos-poi-action-primary > svg",
  ),
  "POIDetailPanel action": same(`.kozmos-poi-actions ${outlined}`),
  "POIDetailPanel message": same(".kozmos-poi-action-message"),
  "POIDetailPanel restriction": same(".kozmos-poi-restrictions"),
  "POIDetailPanel logo": () => ({ box: ".kozmos-poi-logo" }),
  "POIDetailPanel foot": () => ({}),
  "POIDetailPanel summary": () => ({
    box: ".kozmos-poi-summary",
    words: `${fact} .kozmos-poi-summary-value`,
    mark: `${fact} .kozmos-meta-icon > svg`,
  }),
  "POIDetailPanel section": () => ({ words: ".kozmos-poi-section-heading" }),
  "POIDetailPanel chip": () => ({
    box: ".kozmos-poi-chips > li",
    words: ".kozmos-poi-chips > li > span",
  }),
  "POIDetailPanel hours": () => ({
    box: ".kozmos-poi-hours",
    words: ".kozmos-poi-hours > summary > span",
    mark: ".kozmos-poi-hours > summary > svg",
  }),
  "POIDetailPanel Read more": same(".kozmos-poi-description-more"),
  "POIMediaGallery arrow": (state) => {
    const arrow = `.kozmos-poi-gallery-controls > button${state === "disabled" ? ":disabled" : ":enabled"}`;
    return { box: arrow, mark: `${arrow} > svg` };
  },
  POIResultCard: () => ({ box: "article", words: ".kozmos-poi-result-name" }),
  "POIResultCard category": () => ({ words: `${heading} + span` }),
  "POIResultCard place": () => ({
    words: `${heading} + span + span > span`,
  }),
  "POIResultCard status": () => ({ words: `${select} .text-xs` }),
  "POIResultCard chip": () => ({
    box: `${select} li`,
    words: `${select} li > span`,
  }),
  "POIResultCard logo": () => ({ box: `${select} img` }),
  "POIResultCard action": same(`.kozmos-poi-result-actions ${outlined}`),
  POIResultGroup: () => ({ box: ".kozmos-poi-result-group" }),
  "POIResultGroup more": () => ({
    box: ".kozmos-poi-result-group > button",
    words: ".kozmos-poi-result-group > button > span",
    mark: ".kozmos-poi-result-group-chevron",
  }),
  POIResultList: () => ({}),
  "POIResultList empty": () => ({
    box: ".kozmos-poi-result-list > .kozmos-muted-text",
  }),
  SaveLocationCard: () => ({
    box: ".kozmos-corner-card",
    words: ".kozmos-corner-title",
  }),
  "SaveLocationCard disc": () => ({
    box: ".kozmos-corner-row > div:first-child",
    mark: ".kozmos-corner-row > div:first-child > svg",
  }),
  UserLocationMarker: () => ({ box: "[role=img] > div:last-child" }),
  "AdaptiveMapShell sheet": () => ({ box: panel }),
  "AdaptiveMapShell side panel": () => ({ box: panel }),
  "AdaptiveMapShell top bar": () => ({}),
  "RouteSetupPanel close": () => ({ box: ".kozmos-corner-end" }),
  "RouteSummary End": () => ({ box: ".kozmos-corner-end" }),
};

/** What of a row the part does not draw, in words. */
const unlike = (root: Locator, row: Row, where: Where) =>
  root.evaluate(
    (look, { row, where }) => {
      const wrong: string[] = [];
      const probe = document.createElement("i");
      look.append(probe);
      /** A role's colour, or a part of its strength: "theme-600 5%". */
      const role = (name: string) => {
        const [token, share] = name.split(" ");
        probe.style.color = share
          ? `color-mix(in srgb, var(--${token}) ${share}, transparent)`
          : `var(--${token})`;
        return getComputedStyle(probe).color;
      };
      const find = (selector?: string) => {
        if (!selector) return null;
        // The level column is drawn in the page, not in its part.
        const found =
          look.querySelector(selector) ?? document.querySelector(selector);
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
        const style = getComputedStyle(box);
        const { width, height } = box.getBoundingClientRect();
        unfaded("the part", box);
        if (row.width === "room")
          near(
            "width",
            width,
            box.parentElement!.clientWidth -
              parseFloat(getComputedStyle(box.parentElement!).paddingLeft) * 2,
          );
        else if (row.width !== undefined) near("width", width, row.width);
        if (row.height !== undefined) near("height", height, row.height);
        if (row.corner !== undefined) {
          const corner = parseFloat(style.borderStartStartRadius);
          if (row.corner === "round")
            compare("round", corner >= Math.min(width, height) / 2, true);
          else compare("corner", corner, row.corner);
        }
        if (row.edge)
          for (const side of ["top", "right", "bottom", "left"]) {
            const drawn = !row.edge.sides || row.edge.sides.includes(side);
            compare(
              `${side} edge`,
              parseFloat(style.getPropertyValue(`border-${side}-width`)),
              drawn ? row.edge.width : 0,
            );
            if (drawn)
              colour(
                `${side} edge`,
                style.getPropertyValue(`border-${side}-color`),
                row.edge.role,
              );
          }
        if (row.fill) colour("fill", style.backgroundColor, row.fill);
      }
      const words = find(where.words);
      if (words) {
        const style = getComputedStyle(words);
        unfaded("the words", words);
        if (row.words) colour("words", style.color, row.words);
        if (row.type) {
          near("size", parseFloat(style.fontSize), row.type.size);
          near("line height", parseFloat(style.lineHeight), row.type.line);
          compare("weight", style.fontWeight, String(row.type.weight));
          compare("spacing", style.letterSpacing, "normal");
        }
      }
      const mark = find(where.mark);
      if (mark) {
        const style = getComputedStyle(mark);
        unfaded("the mark", mark);
        if (row.mark)
          colour(
            "mark",
            mark instanceof SVGPathElement ? style.fill : style.color,
            row.mark,
          );
        if (row.markSize)
          near("mark's size", mark.getBoundingClientRect().width, row.markSize);
      }
      probe.remove();
      return wrong;
    },
    { row, where },
  );

type Dir = "ltr" | "rtl";
type Box = Awaited<ReturnType<typeof boxOf>>;
type Edges = Pick<Box, "left" | "right" | "top" | "bottom">;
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

/** A box inside its own edge, which a button's distance is read from. */
const within = async (target: Locator): Promise<Edges> => {
  const box = await boxOf(target);
  const [top, right, bottom, left] = await target.evaluate((element) => {
    const style = getComputedStyle(element);
    return [
      style.borderTopWidth,
      style.borderRightWidth,
      style.borderBottomWidth,
      style.borderLeftWidth,
    ].map(parseFloat);
  });
  return {
    top: box.top + top,
    right: box.right - right,
    bottom: box.bottom - bottom,
    left: box.left + left,
  };
};

/** How far a thing is from each side of what holds it. */
const insets = (outer: Edges, inner: Edges, dir: Dir) => {
  const [left, right] = [inner.left - outer.left, outer.right - inner.right];
  return {
    top: inner.top - outer.top,
    bottom: outer.bottom - inner.bottom,
    start: dir === "ltr" ? left : right,
    end: dir === "ltr" ? right : left,
  };
};
/** From one thing to the next along a line, or down a column. */
const next = (one: Edges, other: Edges) =>
  Math.max(other.left - one.right, one.left - other.right);
const below = (one: Edges, other: Edges) => other.top - one.bottom;
const boxes = async (all: Locator) => Promise.all((await all.all()).map(boxOf));
/** The words' own box: their first line, as wide as it is. */
const line = async (target: Locator): Promise<Edges> =>
  (await wordLines(target))[0];
/** The greatest and the least step from each thing to the next, if they agree. */
const steps = (all: Box[], step: (one: Box, other: Box) => number) => {
  const each = all.slice(1).map((box, index) => step(all[index], box));
  const [least, most] = [Math.min(...each), Math.max(...each)];
  return most - least <= 0.6 ? most : NaN;
};
/** The widest ring a box's shadow draws, for one that is not an edge. */
const ringOf = (target: Locator) =>
  target.evaluate((element) =>
    Math.max(
      0,
      ...[
        ...getComputedStyle(element).boxShadow.matchAll(
          /0px 0px 0px ([\d.]+)px/g,
        ),
      ].map((match) => Number(match[1])),
    ),
  );

/** Where the last thing a place's card draws ends: its words or its box. */
const foot = (look: Locator) =>
  look.locator("article").evaluate((card) => {
    const range = document.createRange();
    let end = 0;
    for (const part of card.querySelectorAll("*")) {
      if (part.closest(".kozmos-poi-action-wait")) continue;
      const style = getComputedStyle(part);
      const box = part.getBoundingClientRect();
      const drawn =
        part.matches("img, button") ||
        style.backgroundColor !== "rgba(0, 0, 0, 0)" ||
        parseFloat(style.borderBottomWidth) > 0;
      if (drawn && box.height > 0) end = Math.max(end, box.bottom);
      // A line's box, as tall as its line height: the letters stand inside it.
      for (const words of part.childNodes) {
        if (words.nodeType !== Node.TEXT_NODE || !words.textContent?.trim())
          continue;
        range.selectNodeContents(words);
        const lines = range.getBoundingClientRect();
        if (lines.height === 0) continue;
        const lead = (parseFloat(style.lineHeight) - lines.height) / 2;
        end = Math.max(end, lines.bottom + (lead > 0 ? lead : 0));
      }
    }
    return end;
  });

/** From a button in a panel's corner to that corner. */
const cornerOf = async (look: Locator, button: Locator, dir: Dir) => {
  const shell = look.locator(panel);
  const host = (await shell.count())
    ? shell
    : look.locator("article, .kozmos-corner-card").first();
  const { top, end } = insets(await within(host), await boxOf(button), dir);
  return { top, end };
};

/** The distances a part is drawn at, by the names its row gives them. */
const MEASURE: Record<
  string,
  (look: Locator, dir: Dir, state: string) => Promise<Record<string, number>>
> = {
  CategoryTile: async (look) => {
    const square = look.locator(`${tile}-square`);
    const words = await boxOf(look.locator(`${tile} > span`).last());
    return {
      label: below(await boxOf(square), words),
      ring: await ringOf(square),
    };
  },
  "CategoryTile count": async (look, dir) => {
    const { top, end } = insets(
      await boxOf(look.locator(`${tile}-square`)),
      await boxOf(look.locator(`${tile}-count`)),
      dir,
    );
    return { over: -top, past: -end };
  },
  CategoryField: async (look, dir) => {
    const field = look.locator(".kozmos-category-field");
    const mark = await boxOf(field.locator("svg").first());
    return {
      start: insets(await within(field), mark, dir).start,
      markToWords: next(mark, await line(field.getByText("Food"))),
    };
  },
  "BrowseCategoriesPanel header": async (look, dir) => {
    const row = await within(
      look.locator(".kozmos-browse-categories-first-row"),
    );
    const search = await boxOf(look.getByRole("search"));
    const { top, start } = insets(row, search, dir);
    const { bottom, end } = insets(
      row,
      await boxOf(look.getByRole("button", { name: "View all" })),
      dir,
    );
    return { top, start, bottom, end };
  },
  ClientAppBanner: async (look, dir) => {
    const icon = await boxOf(look.locator(`${banner}-icon`));
    const lines = await boxes(look.locator(`${banner}-text > *`));
    const { top, start } = insets(
      await within(look.locator(banner)),
      icon,
      dir,
    );
    return {
      top,
      start,
      icon: icon.width,
      iconToWords: next(icon, lines[0]),
      between: steps(lines, below),
    };
  },
  "FloorSelector list": async (look, dir, state) => {
    const list = await within(look.getByRole("group"));
    const all = await boxes(look.getByRole("button"));
    const { top, start } = insets(list, all[0], dir);
    if (Math.abs(top - start) > 0.6) throw new Error(`${top} is not ${start}`);
    return {
      inset: top,
      apart: steps(all, state === "vertical" ? below : next),
    };
  },
  "FloorSelector count": async (look, dir) => {
    const { top, end } = insets(
      await boxOf(look.getByRole("button", { name: "Level 2" })),
      await boxOf(look.locator(levelsCount)),
      dir,
    );
    return { top, end };
  },
  "FloorSelector tile": async (look) => ({
    moved:
      (await boxOf(look.locator(map))).top -
      (await boxOf(look.getByRole("group"))).top,
  }),
  "FloorSelector column level": async (look, dir) => {
    const list = look.page().locator(".kozmos-floor-selector-list");
    const all = await boxes(list.getByRole("button"));
    return {
      inset: insets(await within(list), all[0], dir).start,
      apart: steps(all, below),
    };
  },
  "LocationPin place": async (look) => ({
    across: (await boxOf(look.locator(".kozmos-location-pin-teardrop"))).width,
  }),
  "LocationPin name": async (look, _, state) => {
    const name = look.locator(".kozmos-location-pin-label");
    const pin = await boxOf(look.locator(".kozmos-location-pin-body"));
    const box = await boxOf(name);
    return {
      gap: state === "at the side" ? next(pin, box) : below(pin, box),
      outline: await name.evaluate((element) => {
        const style = getComputedStyle(element);
        // A box round the words is not an outline round the letters.
        if (
          style.backgroundColor !== "rgba(0, 0, 0, 0)" ||
          style.borderTopWidth !== "0px" ||
          style.boxShadow !== "none"
        )
          return NaN;
        const offsets = [
          ...style.textShadow.matchAll(/(-?[\d.]+)px (-?[\d.]+)px 0px/g),
        ].map((match) => `${match[1]} ${match[2]}`);
        // Drawn on all eight sides of a letter, each no farther than 1.
        return new Set(offsets).size === 8
          ? Math.max(...offsets.join(" ").split(" ").map(Number).map(Math.abs))
          : 0;
      }),
    };
  },
  MapControlsGroup: async (look, dir) => {
    const group = look.locator(".kozmos-map-controls-group");
    const outer = await boxOf(group);
    const all = await boxes(group.locator("> *"));
    return {
      apart: steps(all, below),
      offEnd: Math.max(...all.map((box) => insets(outer, box, dir).end)),
    };
  },
  MapInfoPanel: async (look, dir) => ({
    start: insets(
      await boxOf(look.locator(".kozmos-map-info-panel")),
      await boxOf(look.locator("h2")),
      dir,
    ).start,
  }),
  "MapInfoPanel close": async (look, dir) =>
    insets(
      await boxOf(look.locator(".kozmos-map-info-panel")),
      await boxOf(look.locator(".kozmos-map-info-close button")),
      dir,
    ),
  "MapInfoPanel question": async (look, dir, state) => ({
    start: insets(
      await boxOf(look.locator(".kozmos-map-info-panel")),
      await line(
        look
          .locator(
            state === "open"
              ? ".kozmos-accordion-content > div"
              : ".kozmos-map-info-faq button",
          )
          .first(),
      ),
      dir,
    ).start,
  }),
  "MapInfoPanel link": async (look) => {
    const links = await boxes(look.locator(".kozmos-map-info-footer a"));
    return {
      apart: steps(links, next),
      rows: new Set(links.map((link) => Math.round(link.top))).size,
    };
  },
  "MapInfoPanel credit": async (look) => ({
    apart: steps(
      await boxes(look.locator(".kozmos-map-info-footer h3 + ul > li")),
      below,
    ),
  }),
  MapOverlay: async (look, dir) => {
    const outer = await boxOf(look.getByTestId("map"));
    // Its positions are the map's own left and right, in either direction.
    const at = async (id: string) =>
      insets(outer, await boxOf(look.getByTestId(id)), "ltr");
    const [topLeft, topRight, bottomLeft, bottomRight] = await Promise.all(
      ["top-left", "top-right", "bottom-left", "bottom-right"].map(at),
    );
    const agree = (one: number, other: number) =>
      Math.abs(one - other) <= 0.6 ? one : NaN;
    const [left, right] = [
      agree(topLeft.start, bottomLeft.start),
      agree(topRight.end, bottomRight.end),
    ];
    return {
      top: agree(topLeft.top, topRight.top),
      bottom: agree(bottomLeft.bottom, bottomRight.bottom),
      start: dir === "ltr" ? left : right,
      end: dir === "ltr" ? right : left,
    };
  },
  MetaStrip: async (look) => ({
    between: below(
      await boxOf(look.locator(".kozmos-meta-value").first()),
      await boxOf(look.locator(".kozmos-meta-label").first()),
    ),
  }),
  POICard: async (look, dir, state) => {
    const outer = await within(look.locator(".kozmos-card"));
    const title = await boxOf(look.locator("h3"));
    const subtitle = await boxOf(look.locator("h3 + p"));
    const { start, top } = insets(outer, title, dir);
    const read = { start, between: below(title, subtitle) };
    if (state === "words alone")
      return { ...read, top, bottom: insets(outer, subtitle, dir).bottom };
    const image = await boxOf(look.locator("img"));
    const actions = await boxes(look.getByRole("button"));
    return {
      ...read,
      image: image.height,
      top: below(image, title),
      under: below(subtitle, actions[0]),
      apart: steps(actions, next),
      bottom: insets(outer, actions[0], dir).bottom,
    };
  },
  POIDetailPanel: async (look, dir) => {
    const { start, top } = insets(
      await within(look.locator("article")),
      await boxOf(look.locator(".kozmos-poi-title")),
      dir,
    );
    return { start, top };
  },
  "POIDetailPanel quick action": async (look, dir) => {
    const buttons = look.locator(".kozmos-poi-header-actions > button");
    return {
      ...(await cornerOf(look, buttons.last(), dir)),
      apart: steps(await boxes(buttons), next),
    };
  },
  "POIDetailPanel availability": async (look, dir) => ({
    end: insets(
      await within(look.locator("article")),
      await boxOf(look.locator(".kozmos-poi-availability")),
      dir,
    ).end,
  }),
  "POIDetailPanel description": async (look, dir) => {
    const text = await line(look.locator(".kozmos-poi-intro"));
    const level = await boxOf(look.locator(".kozmos-poi-location"));
    return {
      start: insets(await within(look.locator("article")), text, dir).start,
      // From line to line, 20 tall whatever its letters are.
      under: middle(text) - 10 - level.bottom,
    };
  },
  "POIDetailPanel action": async (look) => {
    const actions = look.locator(`.kozmos-poi-actions ${outlined}`);
    const [first] = await boxes(actions);
    const words = await line(actions.first());
    return {
      side: words.left - first.left - 1,
      apart: steps(await boxes(look.locator(".kozmos-poi-action")), next),
    };
  },
  "POIDetailPanel message": async (look, dir) => ({
    start: insets(
      await within(look.locator("article")),
      await boxOf(look.locator(".kozmos-poi-action-message")),
      dir,
    ).start,
  }),
  "POIDetailPanel restriction": async (look, dir) => ({
    start: insets(
      await within(look.locator("article")),
      await boxOf(look.locator(".kozmos-poi-restrictions")),
      dir,
    ).start,
  }),
  "POIDetailPanel logo": async (look) => ({
    toName: next(
      await boxOf(look.locator(".kozmos-poi-logo")),
      await boxOf(look.locator(".kozmos-poi-title")),
    ),
  }),
  "POIDetailPanel summary": async (look, dir) => {
    const strip = await boxOf(look.locator(".kozmos-poi-summary"));
    return {
      markToWords: next(
        await boxOf(look.locator(`${fact} .kozmos-meta-icon`)),
        await boxOf(look.locator(`${fact} .kozmos-poi-summary-text`)),
      ),
      under: insets(await within(look.locator("article")), strip, dir).bottom,
    };
  },
  "POIDetailPanel section": async (look, dir) => {
    const heading = await boxOf(look.locator(".kozmos-poi-section-heading"));
    const go = await boxOf(look.locator(".kozmos-poi-action-primary"));
    return {
      start: insets(await within(look.locator("article")), heading, dir).start,
      under: below(heading, await boxOf(look.locator(".kozmos-poi-chips"))),
      over: below(go, heading),
    };
  },
  "POIDetailPanel chip": async (look) => ({
    apart: steps(await boxes(look.locator(".kozmos-poi-chips > li")), next),
  }),
  "POIDetailPanel hours": async (look, dir) => {
    const outer = await within(look.locator(".kozmos-poi-hours"));
    const row = look.locator(".kozmos-poi-hours > summary");
    const words = await line(row.locator("span"));
    const mark = await boxOf(row.locator("svg"));
    return {
      start: insets(outer, words, dir).start,
      end: insets(outer, mark, dir).end,
      level: middle(mark) - middle(words),
    };
  },
  "POIDetailPanel Read more": async (look, dir) => {
    const words = await boxOf(look.locator(".kozmos-poi-description"));
    const more = await line(look.locator(".kozmos-poi-description-more"));
    // From the description's line to the link's own, of 20.
    return {
      start: insets(words, more, dir).start,
      under: middle(more) - 10 - words.bottom,
    };
  },
  "POIDetailPanel foot": async (look) => ({
    under: (await within(look.locator("article"))).bottom - (await foot(look)),
  }),
  "POIMediaGallery arrow": async (look) => ({
    apart: steps(
      await boxes(look.locator(".kozmos-poi-gallery-controls > button")),
      next,
    ),
  }),
  POIResultCard: async (look, dir) => {
    const outer = await within(look.locator("article"));
    const name = await boxOf(look.locator(".kozmos-poi-result-name"));
    const { start, top } = insets(outer, name, dir);
    return {
      start,
      top,
      edgeInside: await look
        .locator("article")
        .evaluate((element) =>
          Math.max(
            0,
            ...[
              ...getComputedStyle(element).boxShadow.matchAll(
                /0px 0px 0px ([\d.]+)px inset/g,
              ),
            ].map((match) => Number(match[1])),
          ),
        ),
    };
  },
  "POIResultCard place": async (look) => ({
    parts: (
      await look.locator(`${heading} + span + span > span`).innerText()
    ).split(" · ").length,
  }),
  "POIResultCard status": async (look) => ({
    over: below(
      await boxOf(
        look.locator(`${select} .text-xs`).locator("xpath=../span[last()-1]"),
      ),
      await boxOf(look.locator(`${select} .text-xs`)),
    ),
  }),
  "POIResultCard chip": async (look) => ({
    apart: steps(await boxes(look.locator(`${select} li`)), next),
  }),
  "POIResultCard action": async (look, dir) => {
    const row = await within(
      look.locator(".kozmos-poi-result-actions > [role=group]"),
    );
    const actions = await boxes(
      look.locator(".kozmos-poi-result-actions button"),
    );
    const { top, bottom } = insets(row, actions[0], dir);
    return { over: top, under: bottom, apart: steps(actions, next) };
  },
  POIResultGroup: async (look) => {
    // Between two results, one line of the subtle edge, 1 tall.
    const rows = look.locator(".kozmos-poi-result-group > ul > li");
    const widths = await rows.evaluateAll((all) =>
      all.map((row) => parseFloat(getComputedStyle(row).borderTopWidth)),
    );
    return {
      lines: widths[0] === 0 && widths[1] === widths[2] ? widths[1] : NaN,
    };
  },
  POIResultList: async (look, dir) => {
    const cards = await boxes(look.locator("article"));
    return {
      over: insets(await boxOf(look.locator("section")), cards[0], dir).top,
      apart: steps(cards, below),
    };
  },
  "POIResultList empty": async (look, dir) => ({
    over: insets(
      await boxOf(look.locator("section")),
      await boxOf(look.locator("section > .kozmos-muted-text")),
      dir,
    ).top,
  }),
  SaveLocationCard: async (look, dir) => {
    const outer = await within(look.locator(".kozmos-corner-card"));
    const row = await boxOf(look.locator(".kozmos-corner-row"));
    const actions = await boxes(
      look.locator(".kozmos-corner-row ~ div button"),
    );
    return {
      start: insets(outer, row, dir).start,
      toActions: below(row, actions[0]),
      bottom: insets(outer, actions[0], dir).bottom,
      rows: new Set(actions.map((action) => Math.round(action.top))).size,
    };
  },
  "SaveLocationCard disc": async (look) => ({
    ring: await ringOf(look.locator(".kozmos-corner-row > div").first()),
  }),
  "AdaptiveMapShell sheet": async (look, dir) => {
    const shell = await boxOf(look.locator(panel).locator("xpath=.."));
    const { start, end, top } = insets(
      shell,
      await boxOf(look.locator(panel)),
      dir,
    );
    const sheet = await within(look.locator(panel));
    const logo = look.locator(".kozmos-map-attribution");
    return {
      start,
      end,
      overLogo: (await logo.count()) ? top - (await boxOf(logo)).height : 0,
      taller:
        sheet.bottom -
        sheet.top -
        (await boxOf(look.locator("article"))).height,
    };
  },
  "AdaptiveMapShell side panel": async (look, dir) => {
    const { start, top } = insets(
      await boxOf(look.locator(panel).locator("xpath=..")),
      await boxOf(look.locator(panel)),
      dir,
    );
    return { start, top };
  },
  "AdaptiveMapShell top bar": async (look, dir) => {
    const shell = await boxOf(look.locator(panel).locator("xpath=.."));
    const { start, end } = insets(
      shell,
      await boxOf(look.getByTestId("bar")),
      dir,
    );
    return { start, end };
  },
  "RouteSetupPanel close": (look, dir) =>
    cornerOf(look, look.locator(".kozmos-corner-end"), dir),
  "RouteSummary End": (look, dir) =>
    cornerOf(look, look.locator(".kozmos-corner-end"), dir),
};

/** What a state needs a press for before it is drawn. */
const press = async (look: Locator, part: string, state: string) => {
  if (part === "FloorSelector column level")
    await look.getByRole("button").first().click();
  if (part === "POIDetailPanel hours" && state === "open")
    await look.locator(".kozmos-poi-hours > summary").click();
};

// Each role in a colour of its own, whatever the theme gives it.
const roles = [
  ...new Set(
    Object.values(parts)
      .flatMap((states) => Object.values(states))
      .flatMap((row) => [row.fill, row.words, row.mark, row.edge?.role])
      .filter((name): name is string => Boolean(name))
      .map((name) => name.split(" ")[0]),
  ),
].sort();
const roleColours = Object.fromEntries(
  roles.map((name, index) => [`--${name}`, `rgb(200, 40, ${index * 7})`]),
);

test("every part of the places' table is drawn here", () => {
  expect(Object.keys(WHERE).sort()).toEqual(Object.keys(parts).sort());
  expect(Object.keys(MEASURE).sort()).toEqual(
    Object.keys(parts)
      .filter((part) => Object.values(parts[part]).some((row) => row.measures))
      .sort(),
  );
});

for (const [part, states] of Object.entries(parts))
  test(`${part} looks as the places' table says`, async ({ mount, page }) => {
    const found: string[] = [];
    for (const [state, row] of Object.entries(states))
      for (const [name, theme, dir, tokens] of [
        ["light", "light", "ltr", undefined],
        ["dark, right to left", "dark", "rtl", undefined],
        ["by role", "light", "ltr", roleColours],
      ] as const) {
        const mounted = await mount(
          <PlaceLook
            part={part}
            state={state}
            theme={theme}
            dir={dir}
            tokens={tokens}
          />,
        );
        const look = page.getByTestId("look");
        await press(look, part, state);
        await settled(page);
        const wrong = await unlike(look, row, WHERE[part](state));
        const got = row.measures ? await MEASURE[part](look, dir, state) : {};
        for (const [measure, want] of Object.entries(row.measures ?? {}))
          if (!(Math.abs(got[measure] - want) <= 0.6))
            wrong.push(`${measure} ${got[measure]}, not ${want}`);
        found.push(...wrong.map((one) => `${state}, ${name}: ${one}`));
        await mounted.unmount();
      }
    expect(found).toEqual([]);
  });

// The table's figures are read from styles; what follows is read from the
// picture, from a press or in forced colours.

const LONG = "Quay Bakery and Reading Room by the harbour";
const NAMED: Record<SheetPart, string> = {
  one: "Close details",
  two: "Close details",
  three: "Close details",
  setup: "Close route setup",
  summary: "End",
};

/** The panel, its grip's middle and the button in its corner. */
async function top(page: Page, part: SheetPart) {
  await settled(page);
  const shell = page.locator(panel);
  const grip = page.locator(".kozmos-map-sheet-handle");
  const button = page.getByRole("button", { name: NAMED[part] });
  return {
    sheet: await within(shell),
    grip: await boxOf(grip.locator("> *").first()),
    button: await boxOf(button),
    /** The button or the grip that a press at a point would reach. */
    at: (x: number, y: number) =>
      page.evaluate(
        ([x, y]) => {
          const hit = document.elementFromPoint(x, y);
          const button = hit?.closest("button");
          return hit?.closest(".kozmos-map-sheet-handle")
            ? "grip"
            : (button?.getAttribute("aria-label") ??
                button?.textContent ??
                null);
        },
        [x, y] as const,
      ),
  };
}

for (const dir of ["ltr", "rtl"] as const)
  for (const part of Object.keys(NAMED) as SheetPart[])
    test(`${dir}, ${part}: beside a sheet's grip the button and the grip each keep their whole target`, async ({
      mount,
      page,
    }) => {
      const pressed: string[] = [];
      await mount(
        <SheetTop
          dir={dir}
          onPress={(name) => pressed.push(name)}
          part={part}
        />,
      );
      const { sheet, grip, button, at } = await top(page, part);
      expect.soft(button.top - sheet.top, "over the button").toBeCloseTo(8, 0);
      expect
        .soft(
          dir === "ltr" ? sheet.right - button.right : button.left - sheet.left,
          "beside the button",
        )
        .toBeCloseTo(8, 0);
      // Every edge of the button takes its own press, a pixel in.
      for (const [x, y] of [
        [button.left + 1, middle(button)],
        [button.right - 1, middle(button)],
        [across(button), button.top + 1],
        [across(button), button.bottom - 1],
      ])
        expect
          .soft(await at(x, y), `the button at ${x}, ${y}`)
          .toBe(NAMED[part]);
      await page.mouse.click(button.left + 2, button.top + 14);
      await expect.poll(() => pressed).toEqual([NAMED[part]]);
      // 44 across, on the grip's middle, from the sheet's own top.
      for (const x of [across(grip) - 21, across(grip), across(grip) + 21])
        for (const y of [sheet.top + 1, sheet.top + 18])
          expect.soft(await at(x, y), `the grip at ${x}, ${y}`).toBe("grip");
    });

for (const part of ["three", "setup", "summary"] as const)
  test(`${part}: a long name wraps beside the buttons of a sheet and never meets them or its grip`, async ({
    mount,
    page,
  }) => {
    await mount(<SheetTop name={LONG} part={part} />);
    const { grip, sheet } = await top(page, part);
    const lines = await wordLines(page.getByText(LONG).first());
    expect(lines.length).toBeGreaterThan(1);
    for (const words of lines) {
      expect(words.top, "under the grip").toBeGreaterThan(grip.bottom);
      expect(words.right).toBeLessThanOrEqual(sheet.right - 16);
    }
    const buttons =
      part === "three"
        ? page.locator(".kozmos-poi-header-actions > button")
        : page.getByRole("button", { name: NAMED[part] });
    for (const button of await boxes(buttons))
      for (const words of lines)
        expect(
          words.right <= button.left - 8 ||
            words.top >= button.bottom ||
            words.bottom <= button.top,
          `a line ends at ${words.right} before ${button.left}`,
        ).toBe(true);
  });

// A narrow card has no room for its buttons beside the grip: they stand under
// it, in the card's 16, and the grip's target is still whole.
for (const [part, width, beside] of [
  ["three", 354, true],
  ["three", 350, false],
  ["two", 254, true],
  ["two", 250, false],
] as const)
  test(`${part} buttons in a sheet of ${width} are ${beside ? "beside" : "under"} the grip`, async ({
    mount,
    page,
  }) => {
    await mount(<SheetTop part={part} width={width} />);
    const { sheet, grip, button, at } = await top(page, part);
    const [first] = await boxes(
      page.locator(".kozmos-poi-header-actions > button"),
    );
    const [over, side] = [button.top - sheet.top, sheet.right - button.right];
    if (beside) {
      expect.soft(over).toBeCloseTo(8, 0);
      expect.soft(side).toBeCloseTo(8, 0);
      expect(first.left - across(grip)).toBeGreaterThanOrEqual(22);
    } else {
      expect.soft(over).toBeCloseTo(20, 0);
      expect.soft(side).toBeCloseTo(16, 0);
      expect(first.top).toBeGreaterThan(grip.bottom);
    }
    expect(await at(across(grip) + 21, sheet.top + 10)).toBe("grip");
    // Either way its first line is on the buttons' middle (decision 313).
    const name = await line(page.locator(".kozmos-poi-title"));
    expect(Math.abs(middle(name) - middle(button))).toBeLessThan(1);
  });

// Under a panel header, or under anything else the product puts first, the
// corner is not the part's: its button keeps to the contents' own 16.
for (const under of ["header", "line"] as const)
  for (const part of ["one", "setup", "summary"] as const)
    test(`${part}: under a ${under} the button is in the contents' 16, and the grip keeps its row`, async ({
      mount,
      page,
    }) => {
      await mount(<SheetTop part={part} under={under} />);
      const { sheet, grip, button } = await top(page, part);
      expect(sheet.right - button.right).toBeCloseTo(16, 0);
      const first = page
        .locator(under === "header" ? ".kozmos-category-field" : `${panel} p`)
        .first();
      expect((await boxOf(first)).top).toBeGreaterThanOrEqual(grip.bottom + 4);
      expect(button.top).toBeGreaterThanOrEqual((await boxOf(first)).bottom);
    });

const INK: Record<"light" | "dark", Rgb> = {
  light: [0, 0, 0],
  dark: [255, 255, 255],
};
// A name on a ground of its own colour is read by its outline alone.
for (const theme of ["light", "dark"] as const)
  test(`${theme}: a pin's name is outlined, so it stands off a ground of its own colour`, async ({
    mount,
    page,
  }) => {
    await mount(
      <PinOnGround ground={`rgb(${INK[theme].join(", ")})`} theme={theme} />,
    );
    const ground = page.getByTestId("ground");
    const name = page.locator(".kozmos-location-pin-label");
    const frame = await boxOf(ground);
    const [words] = await wordLines(name);
    // Along the middle of the letters, half a pixel at a time.
    const row = await coloursAt(
      ground,
      Array.from(
        { length: Math.floor((words.right - words.left) * 2) },
        (_, step) =>
          [
            words.left - frame.left + step / 2,
            middle(words) - frame.top,
          ] as const,
      ),
    );
    const off = row.filter((colour) => apart(colour, INK[theme]) > 380);
    // Between six letters there is an outline on each side of each.
    expect(off.length, "drawn off the ground").toBeGreaterThan(8);
    const [far] = await coloursAt(ground, [
      [words.left - frame.left - 6, middle(words) - frame.top],
    ]);
    expect(apart(far, INK[theme]), "no box round the words").toBeLessThan(12);
  });

for (const dir of ["ltr", "rtl"] as const)
  test(`${dir}: in a narrow corner a labelled control stays in its group and shortens its words`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 140, height: 400 });
    await mount(
      <PlaceLook
        part="MapControlsGroup"
        state="with a labelled control"
        theme="light"
        dir={dir}
      />,
    );
    const group = page.locator(".kozmos-map-controls-group");
    const room = await boxOf(group);
    for (const control of await boxes(group.locator("> *"))) {
      expect(control.left).toBeGreaterThanOrEqual(room.left - 0.5);
      expect(control.right).toBeLessThanOrEqual(room.right + 0.5);
    }
  });

test("opening hours turn their chevron as they open, and rest it when motion is reduced", async ({
  mount,
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await mount(
    <PlaceLook
      part="POIDetailPanel hours"
      state="rest"
      theme="light"
      dir="ltr"
    />,
  );
  const chevron = page.locator(".kozmos-poi-hours > summary > svg");
  const read = () =>
    chevron.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.transform, style.transitionDuration];
    });
  const [still, slow] = await read();
  expect(still).toBe("none");
  expect(parseFloat(slow)).toBeGreaterThan(0);
  // The browser's own triangle is not drawn beside it.
  await expect(page.locator(".kozmos-poi-hours > summary")).toHaveCSS(
    "display",
    "flex",
  );
  await page.locator(".kozmos-poi-hours > summary").click();
  await settled(page);
  expect((await read())[0]).toMatch(/^matrix\(-1, /);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(parseFloat((await read())[1])).toBe(0);
});

// A list's level answered the pointer by its words alone, from blue to a
// darker blue, so black words left it with no answer. The open column's own
// answer is the board's: a pale outline and the theme's words.
test("a list's level keeps its words' colour under the pointer, and its fill answers", async ({
  mount,
  page,
}) => {
  await mount(
    <PlaceLook
      part="FloorSelector level"
      state="rest"
      theme="light"
      dir="ltr"
    />,
  );
  const drawn = async (state: string, over: boolean) => {
    const button = page.locator(listed(state)).first();
    const box = await boxOf(button);
    await page.mouse.move(
      over ? across(box) : 1,
      over ? middle(box) : box.bottom + 200,
    );
    await settled(page);
    return button.evaluate((element) => {
      const probe = document.createElement("i");
      probe.style.color = "var(--semantics-hover-fill)";
      element.append(probe);
      const answer = getComputedStyle(probe).color;
      probe.remove();
      const { color, backgroundColor } = getComputedStyle(element);
      return { words: color, fill: backgroundColor, answer };
    });
  };
  for (const state of ["rest", "chosen", "disabled"]) {
    const rest = await drawn(state, false);
    const over = await drawn(state, true);
    expect.soft(over.words, `${state}: its words`).toBe(rest.words);
    if (state === "disabled")
      expect.soft(over.fill, `${state}: its fill`).toBe(rest.fill);
    else expect.soft(over.fill, `${state}: its fill`).not.toBe(rest.fill);
    if (state === "rest") expect.soft(over.fill).toBe(over.answer);
  }
});

// The card's own 16 is all there is under what it ends with (GAP-546), and a
// panel that fits it ends there too.
const UNDER: Record<LastThing, number> = {
  "its level": 16,
  "a description": 16,
  actions: 16,
  "a note on the way": 16,
  "a message": 16,
  "an error": 16,
  "an app's own action's message": 16,
  facts: 16,
  "a restriction": 16,
  pictures: 16,
  services: 16,
  hours: 16,
  words: 16,
  tags: 16,
  "an app's own words": 16,
};
for (const where of ["inline", "panel", "a sheet", "a side panel"] as const)
  test(`a place's card in ${where} leaves 16 under whatever is last`, async ({
    mount,
    page,
  }) => {
    const found: Record<string, number> = {};
    for (const last of Object.keys(UNDER) as LastThing[]) {
      const mounted = await mount(<PlaceEnd last={last} where={where} />);
      await settled(page);
      const outer = await within(
        where.startsWith("a ") ? page.locator(panel) : page.locator("article"),
      );
      const under = outer.bottom - (await foot(mounted));
      // Letters stand up to half a pixel off their line's middle.
      found[last] =
        Math.abs(under - UNDER[last]) <= 0.6 ? UNDER[last] : Math.round(under);
      await mounted.unmount();
    }
    expect(found).toEqual(UNDER);
  });

test("pictures in a place's card are as far from what follows as its sections are", async ({
  mount,
  page,
}) => {
  await mount(<PlaceSections />);
  await settled(page);
  const picture = await boxOf(page.locator("article img"));
  const [services, hours] = await boxes(
    page.locator(".kozmos-poi-body section[aria-label]:has(> h3)"),
  );
  expect(below(picture, services)).toBeCloseTo(20, 0);
  expect(below(services, hours)).toBeCloseTo(20, 0);
});

// Read by role: each role's colour is given a value of its own.
for (const [part, state, name] of [
  ["RouteSetupPanel close", "in a sheet", "Close route setup"],
  ["SaveLocationCard", "saved", "Remove Location"],
] as const)
  test(`${name} is black in the pale edge, as a place's other buttons are`, async ({
    mount,
    page,
  }) => {
    const black = "rgb(1, 2, 3)";
    const pale = "rgb(4, 5, 6)";
    for (const theme of ["light", "dark"] as const) {
      const mounted = await mount(
        <PlaceLook
          part={part}
          state={state}
          theme={theme}
          tokens={{
            "--primitives-colors-foreground-0": black,
            "--semantics-border-subtle": pale,
          }}
        />,
      );
      await settled(page);
      const button = page.getByTestId("look").getByRole("button", { name });
      await expect(button).toHaveCSS("color", black);
      await expect(button).toHaveCSS("border-top-color", pale);
      await mounted.unmount();
    }
  });

test("the X of a route's setup is as large as the X of a place's card", async ({
  mount,
  page,
}) => {
  const sizeOf = async (part: SheetPart) => {
    const mounted = await mount(<SheetTop part={part} />);
    await settled(page);
    const { width, height } = await boxOf(
      page.getByRole("button", { name: NAMED[part] }).locator("svg"),
    );
    await mounted.unmount();
    return [width, height];
  };
  expect(await sizeOf("one")).toEqual([20, 20]);
  expect(await sizeOf("setup")).toEqual([20, 20]);
});

// Forced colours take fills and the letters' outline away: an edge, the
// system's highlight or its grey is what is left to tell one from another.
test("in forced colours a place's buttons keep their edges, and a pin's name its ground", async ({
  mount,
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "forced colours are emulated in Chromium",
  );
  await page.emulateMedia({ forcedColors: "active" });
  const component = await mount(<Contrasts />);
  const system = (name: string, property: "color" | "backgroundColor") =>
    component.evaluate(
      (element, { name, property }) => {
        const probe = document.createElement("i");
        probe.style[property] = name;
        element.append(probe);
        const colour = getComputedStyle(probe)[property];
        probe.remove();
        return colour;
      },
      { name, property },
    );
  const place = component.getByTestId("place");
  for (const button of await place.locator(outlined).all()) {
    const width = await button.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.borderTopWidth, style.borderTopStyle].join(" ");
    });
    expect(width, `${await button.getAttribute("aria-label")}`).toBe(
      "1px solid",
    );
  }
  await expect(place.getByRole("button", { name: "Share" })).toHaveCSS(
    "color",
    await system("GrayText", "color"),
  );
  const name = component.locator(".kozmos-location-pin-label");
  await expect(name).toHaveCSS("color", await system("GrayText", "color"));
  await expect(name).toHaveCSS(
    "background-color",
    await system("Canvas", "backgroundColor"),
  );
});
