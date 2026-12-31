import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator, Page } from "@playwright/test";
import React from "react";
import { apart, boxOf, coloursAt } from "./drawn";
import { RouteLook } from "./RouteLooks.fixture";

// How the routes and the assistant look, held to one table: SwiftUI's and
// Compose's tests read the same file. Each row is read in light, in dark right
// to left, and once more with every role it may name in a value of its own, so
// a part that draws the right colour from the wrong token fails too (as
// ListLooks.spec.tsx).

interface Row {
  width?: number | "room";
  /** Of the room it stands in, for a bubble its words fill. */
  share?: number;
  height?: number;
  corner?: number | "round";
  edge?: { width: number; role: string } | 0;
  fill?: string;
  strength?: number;
  tint?: { role: string; strength: number };
  shadow?: string;
  type?: { size: number; line: number; weight: number };
  words?: string;
  mark?: string;
  markSize?: number;
  measures?: Record<string, number>;
}

const { parts } = JSON.parse(
  readFileSync(
    join(__dirname, "../../../scripts/component-looks/routes.json"),
    "utf8",
  ),
) as { parts: Record<string, Record<string, Row>> };

// A phone: a touch screen, 402 wide.
test.use({
  viewport: { width: 402, height: 780 },
  hasTouch: true,
  isMobile: async ({ browserName }, use) => use(browserName !== "firefox"),
});

/**
 * A place to measure from or to: a selector, a bar, and an edge of what it
 * finds. `inner-` is inside its line and `padding-` inside its padding too;
 * `words ` before the selector is the first line of its words, `>> 2` after
 * it the second it finds, and `window` the window.
 */
type Place = `${string} | ${string}`;

/** Where a part draws each thing: a selector. */
interface Where {
  box?: string;
  /** The one side its line is on, for a divider. */
  side?: "Top" | "Bottom";
  words?: string;
  mark?: string;
  /** From one place to another, by the names the row gives them. */
  measures?: Record<string, readonly [Place, Place]>;
}

const all = ":scope > *";

/** From a card's inside edges to a button of its own as wide as the card. */
const foot = (card: string, button: string, before: string) => ({
  start: [`${card} | inner-start`, `${button} | start`],
  end: [`${button} | end`, `${card} | inner-end`],
  over: [`${before} | bottom`, `${button} | top`],
  under: [`${button} | bottom`, `${card} | inner-bottom`],
});

/** From a card's corner to the button in it. */
const corner = (card: string, button: string) =>
  ({
    over: [`${card} | inner-top`, `${button} | top`],
    end: [`${button} | end`, `${card} | inner-end`],
  }) as const;

const estimate = (state: string): Where =>
  state === "navigation"
    ? {
        box: all,
        words: "h2",
        measures: { words: [`${all} | inner-start`, "words h2 | start"] },
      }
    : {
        box: all,
        words: ".text-xl",
        mark:
          state === "no symbol" ? undefined : ".kozmos-direction-symbol svg",
        measures: {
          symbol: [`${all} | inner-start`, "svg | start"],
          words: [`${all} | inner-start`, "words .text-xl | start"],
          level: level("svg", ":has(> .text-xl)"),
        },
      };

const rail = ".kozmos-route-rail";
const track = ".kozmos-route-track";
const level = (part: string, within: string) =>
  [`${within} | middle`, `${part} | middle`] as const;

const itinerary = "[aria-label=Itinerary]";
const card = ".kozmos-manoeuvre-card";
const glyph = ".kozmos-manoeuvre-glyph svg";
const preview = "[data-route-status]";
const place = ".rounded-control.border";
const setup = "[data-presentation]";
const fields = "input";
// A mark's place at the start of its own row, before its field.
const points = `${all} > :first-child > * > :first-child`;
const circle = `${points} > .border-2`;
const pin = `${points} > svg`;
/** Half a line under a mark, half over the next: they meet between the rows. */
const lines = `${points} > .bg-border`;
const island = ".kozmos-dynamic-island";
const bubble = ".rounded-container";
const field = "form > :first-child";
const microphone = "form > button[type=button]";
const assistant = "[role=region]";
const heading = ".kozmos-ai-companion-header";
const log = "[role=log]";
const jump = "button[aria-label='Jump to latest']";
const ask = ".kozmos-ai-search";

const WHERE: Record<string, (state: string) => Where> = {
  RouteSummary: estimate,
  "RouteSummary distance": (state) =>
    state === "navigation"
      ? {
          words: "p.items-baseline > span:nth-child(2)",
          measures: {
            after: [
              "p.items-baseline > span:first-child | end",
              "p.items-baseline > span:nth-child(2) | start",
            ],
          },
        }
      : {
          words: ".kozmos-muted-text",
          measures: {
            under: [".text-xl | bottom", ".kozmos-muted-text | top"],
          },
        },
  "RouteSummary End": (state) => ({
    box: "button",
    words: "button",
    mark: "button svg",
    measures: {
      ...corner(all, "button"),
      under: ["button | bottom", `${all} | inner-bottom`],
      ...(state === "navigation" && { level: level("button", "words h2") }),
    },
  }),
  "RouteSummary Start": () => ({
    box: "button",
    words: "button",
    mark: "button svg",
    measures: {
      ...foot(all, "button", `${all} > :first-child`),
      between: ["button svg | end", "words button | start"],
    },
  }),
  "RouteSummary place": () => ({ words: "p.kozmos-muted-text" }),
  "RouteSummary arrival": () => ({
    words: "p.items-baseline > :last-child",
    measures: {
      end: ["p.items-baseline > :last-child | end", `${all} | inner-end`],
    },
  }),

  RouteProgressRail: () => ({ box: rail }),
  "RouteProgressRail bar": () => ({
    box: `${rail} > :first-child`,
    measures: {
      start: [`${rail} | start`, `${rail} > :first-child | start`],
      end: [`${rail} > :first-child | end`, `${rail} | end`],
      level: level(`${rail} > :first-child`, rail),
    },
  }),
  "RouteProgressRail travelled": () => ({
    box: "[data-testid=route-completed-track]",
    measures: {
      start: [`${rail} | start`, "[data-testid=route-completed-track] | start"],
      level: level("[data-testid=route-completed-track]", rail),
    },
  }),
  "RouteProgressRail start": () => ({
    box: `${rail} > :nth-child(2)`,
    measures: {
      start: [`${rail} | start`, `${rail} > :nth-child(2) | start`],
      level: level(`${rail} > :nth-child(2)`, rail),
    },
  }),
  "RouteProgressRail end": () => ({
    box: `${rail} > :nth-child(3)`,
    measures: {
      end: [`${rail} > :nth-child(3) | end`, `${rail} | end`],
      level: level(`${rail} > :nth-child(3)`, rail),
    },
  }),
  "RouteProgressRail stop": () => ({
    box: "[data-waypoint-id]",
    mark: "[data-waypoint-id] svg",
    measures: { level: level("[data-waypoint-id]", rail) },
  }),
  "RouteProgressRail disc": () => ({
    box: "[data-testid=route-progress-disc]",
    mark: "[data-testid=route-progress-disc] svg",
    measures: { level: level("[data-testid=route-progress-disc]", rail) },
  }),
  "RouteProgressRail route": () => ({ box: rail }),
  "RouteProgressRail route bar": () => ({
    box: ".kozmos-progress-track",
    measures: {
      start: [`${rail} | start`, ".kozmos-progress-track | start"],
      end: [".kozmos-progress-track | end", `${rail} | end`],
      level: level(".kozmos-progress-track", rail),
    },
  }),
  "RouteProgressRail route leg": () => ({
    box: ".kozmos-progress-track-active",
    measures: { level: level(".kozmos-progress-track-active", rail) },
  }),
  "RouteProgressRail route end": () => ({
    box: `${track}-endpoint`,
    measures: { level: level(`${track}-endpoint`, rail) },
  }),
  "RouteProgressRail route point": () => ({
    box: `${track}-point`,
    measures: { level: level(`${track}-point`, rail) },
  }),
  "RouteProgressRail route stop": () => ({
    box: `${track}-waypoint`,
    mark: `${track}-waypoint svg`,
    measures: { level: level(`${track}-waypoint`, rail) },
  }),
  "RouteProgressRail route visitor": () => ({
    box: `${track}-location`,
    mark: `${track}-location svg`,
    measures: { level: level(`${track}-location`, rail) },
  }),

  Itinerary: () => ({
    words: "li:nth-child(2)",
    mark: "li:nth-child(2) svg",
    measures: {
      words: [`${itinerary} | start`, "words li:nth-child(2) | start"],
      between: ["li:nth-child(2) | bottom", "li:nth-child(3) | top"],
      over: ["li:nth-child(2) | top", "li:nth-child(2) svg | top"],
    },
  }),
  "Itinerary current step": () => ({
    words: "[aria-current=step]",
    mark: "[aria-current=step] svg",
    measures: {
      words: [`${itinerary} | start`, "words [aria-current=step] | start"],
    },
  }),
  "Itinerary caption": () => ({
    words: "li:first-child > span",
    measures: {
      words: [`${itinerary} | start`, "words li:first-child > span | start"],
    },
  }),
  "Itinerary origin": () => ({
    words: "li:first-child > span + span",
    measures: {
      words: [
        `${itinerary} | start`,
        "words li:first-child > span + span | start",
      ],
    },
  }),
  "Itinerary destination": () => ({
    words: "li:last-child > span + span",
    measures: {
      words: [
        `${itinerary} | start`,
        "words li:last-child > span + span | start",
      ],
    },
  }),
  "Itinerary distance": () => ({
    words: "li .text-sm.font-normal",
    measures: {
      under: [
        "li:nth-child(2) .flex-col > :first-child | bottom",
        "li .text-sm.font-normal | top",
      ],
    },
  }),
  "Itinerary Change": () => ({
    box: "button",
    words: "button",
    measures: { end: ["button | end", `${itinerary} | end`] },
  }),

  ManoeuvreCard: (state) =>
    state.startsWith("open")
      ? {
          box: card,
          words: "li:nth-child(2)",
          mark: "li:nth-child(2) svg",
          measures: {
            over: [`${card} | inner-top`, "li:first-child | top"],
            start: [`${card} | inner-start`, "li:first-child | start"],
          },
        }
      : {
          box: card,
          words: `${card} .kozmos-manoeuvre-instruction`,
          mark: glyph,
          measures: {
            over: [`${card} | inner-top`, `${glyph} | top`],
            start: [`${card} | inner-start`, `${glyph} | start`],
            between: [
              `${glyph} | end`,
              "words .kozmos-manoeuvre-instruction | start",
            ],
            foot: [".kozmos-manoeuvre-row | bottom", `${card} | inner-bottom`],
          },
        },
  "ManoeuvreCard detail": () => ({
    words: ".kozmos-manoeuvre-detail",
    measures: {
      under: [
        ".kozmos-manoeuvre-instruction | bottom",
        ".kozmos-manoeuvre-detail | top",
      ],
    },
  }),
  "ManoeuvreCard grip": () => ({
    box: ".kozmos-manoeuvre-grip",
    measures: {
      under: [".kozmos-manoeuvre-grip | bottom", `${card} | inner-bottom`],
      offCentre: [`${card} | centre`, ".kozmos-manoeuvre-grip | centre"],
    },
  }),

  DirectionStep: () => ({
    box: all,
    words: "p",
    mark: ".kozmos-direction-symbol svg",
    measures: {
      symbol: [`${all} | inner-start`, "svg | start"],
      words: [`${all} | inner-start`, "words p | start"],
      level: level("svg", all),
    },
  }),
  "DirectionStep distance": () => ({
    words: "p + p",
    measures: { under: ["p | bottom", "p + p | top"] },
  }),

  RouteOptionCard: () => ({
    box: "button",
    words: ".truncate",
    mark: "button svg",
    measures: {
      over: ["button | inner-top", ".truncate | top"],
      start: ["button | inner-start", "button svg | start"],
      between: ["button svg | end", "words .truncate | start"],
    },
  }),
  "RouteOptionCard time": () => ({
    words: "button .text-xl",
    measures: {
      start: ["button | inner-start", "button .text-xl | start"],
      under: ["button .text-xl | bottom", "button | inner-bottom"],
    },
  }),
  "RouteOptionCard distance": () => ({
    words: "button .text-xl + span",
    measures: { end: ["button .text-xl + span | end", "button | inner-end"] },
  }),
  "RouteOptionCard warning": () => ({
    words: "[id$=-warning]",
    measures: {
      over: ["button > :nth-child(2) | bottom", "[id$=-warning] | top"],
      start: ["button | inner-start", "words [id$=-warning] | start"],
      under: ["[id$=-warning] | bottom", "button | inner-bottom"],
    },
  }),

  RoutePreviewPanel: () => ({
    box: preview,
    words: "h2",
    measures: { words: [`${preview} | start`, "words h2 | start"] },
  }),
  "RoutePreviewPanel caption": () => ({
    words: "header p",
    measures: {
      over: [`${preview} | top`, "header p | top"],
      start: [`${preview} | start`, "words header p | start"],
      between: ["header p | bottom", "h2 | top"],
    },
  }),
  "RoutePreviewPanel line": (state) => ({
    box: state === "rest" ? "header" : "footer",
    side: state === "rest" ? "Bottom" : "Top",
    measures: { under: ["h2 | bottom", "header | inner-bottom"] },
  }),
  "RoutePreviewPanel option": () => ({
    box: "li button",
    measures: {
      start: [`${preview} | start`, "li button | start"],
      over: ["header | bottom", "li button | top"],
      between: ["li | end", "li + li | start"],
    },
  }),
  "RoutePreviewPanel count": () => ({
    words: "[role=group] > p",
    measures: {
      start: [`${preview} | start`, "words [role=group] > p | start"],
    },
  }),
  "RoutePreviewPanel notice": () => ({
    box: ".rounded-control.px-3",
    words: ".rounded-control.px-3",
    measures: {
      start: [
        ".rounded-control.px-3 | start",
        "words .rounded-control.px-3 | start",
      ],
      over: ["[role=group] | bottom", ".rounded-control.px-3 | top"],
    },
  }),
  "RoutePreviewPanel status": () => ({
    box: ".border-dashed",
    words: ".border-dashed",
    measures: {
      over: [".border-dashed | inner-top", ".border-dashed | padding-top"],
      offCentre: [".border-dashed | centre", "words .border-dashed | centre"],
    },
  }),
  "RoutePreviewPanel Back": () => ({
    box: "footer button",
    mark: "footer button svg",
    measures: {
      start: [`${preview} | start`, "footer button | start"],
      over: ["footer | inner-top", "footer button | top"],
      under: ["footer button | bottom", "footer | bottom"],
    },
  }),
  "RoutePreviewPanel Continue": () => ({
    box: "footer button:last-child",
    words: "footer button:last-child",
    measures: {
      after: ["footer button | end", "footer button:last-child | start"],
      end: ["footer button:last-child | end", `${preview} | end`],
    },
  }),

  "RouteLocationField label": (state) => ({
    words: "label",
    measures:
      state === "rest"
        ? { under: ["label | bottom", `${fields} | top`] }
        : {
            under: ["label | bottom", `${fields} | top`],
            level: level("words label", "button"),
          },
  }),
  "RouteLocationField field": () => ({ box: fields }),
  "RouteLocationField Clear search": () => ({
    box: "button",
    words: "button",
    measures: {
      end: ["button | end", `${all} | end`],
    },
  }),
  "RouteLocationField message": () => ({ words: "[role=alert]" }),
  "RouteLocationField place": () => ({
    box: place,
    words: `${place} p`,
    measures: { words: [`${place} | inner-start`, `words ${place} p | start`] },
  }),
  "RouteLocationField place label": () => ({
    words: `${place} span`,
    measures: {
      start: [`${place} | inner-start`, `words ${place} span | start`],
    },
  }),
  "RouteLocationField place description": () => ({
    words: `${place} p + p`,
    measures: { under: [`${place} p | bottom`, `${place} p + p | top`] },
  }),
  "RouteLocationField Clear": () => ({
    box: `${place} button`,
    words: `${place} button`,
    measures: {
      ...corner(place, `${place} button`),
      level: level(`${place} button`, `words ${place} span`),
    },
  }),
  "RouteLocationField Change": () => ({
    box: `${place} button`,
    words: `${place} button`,
    measures: {
      end: [`${place} button | end`, `${place} | inner-end`],
      offMiddle: level(`${place} button`, place),
    },
  }),
  "RouteLocationField list action": () => ({
    box: "[role=option]:last-child",
    words: "[role=option]:last-child",
    mark: "[role=option]:last-child svg",
    measures: {
      mark: [
        "[role=option]:last-child | inner-start",
        "[role=option]:last-child svg | start",
      ],
      between: [
        "[role=option]:last-child svg | end",
        "words [role=option]:last-child | start",
      ],
    },
  }),
  "RouteLocationField list line": () => ({
    box: "[role=option]:nth-last-child(2)",
    side: "Top",
  }),

  RouteSetupPanel: () => ({
    box: setup,
    words: "h2",
    measures: { words: [`${setup} | inner-start`, "words h2 | start"] },
  }),
  "RouteSetupPanel description": () => ({
    words: "p",
    measures: { start: [`${setup} | inner-start`, "words p | start"] },
  }),
  "RouteSetupPanel close": () => ({
    box: "header button",
    mark: "header button svg",
    measures: {
      ...corner(setup, "header button"),
      level: level("header button", "words h2"),
    },
  }),
  "RouteSetupPanel Continue": () => ({
    box: `${setup} > :last-child > button`,
    words: `${setup} > :last-child > button`,
    measures: foot(setup, `${setup} > :last-child > button`, `${setup} > div`),
  }),

  ArrivalPanel: () => ({
    box: setup,
    words: "h2",
    measures: {
      over: [`${setup} | inner-top`, "h2 | top"],
      words: [`${setup} | inner-start`, "words h2 | start"],
    },
  }),
  "ArrivalPanel destination": () => ({
    words: ".flex-1 > p",
    measures: { over: ["h2 | bottom", ".flex-1 > p | top"] },
  }),
  "ArrivalPanel place": () => ({
    words: ".flex-1 > p + p",
    measures: { under: [".flex-1 > p | bottom", ".flex-1 > p + p | top"] },
  }),
  "ArrivalPanel message": () => ({
    words: `${setup} > p`,
    measures: { over: [".flex-1 > p + p | bottom", `${setup} > p | top`] },
  }),
  "ArrivalPanel fact label": () => ({
    words: "dt",
    measures: { over: [`${setup} > p | bottom`, "dt | top"] },
  }),
  "ArrivalPanel fact": () => ({
    words: "dd",
    measures: {
      under: ["dt | bottom", "dd | top"],
      between: ["dl > div | end", "dl > div + div | start"],
    },
  }),
  "ArrivalPanel Done": () => ({
    box: "button",
    words: "button",
    measures: foot(setup, "button", "dl"),
  }),

  WayfindingCard: () => ({
    box: all,
    words: "h3",
    measures: {
      over: [`${all} | inner-top`, "h3 | top"],
      words: [`${all} | inner-start`, "words h3 | start"],
    },
  }),
  "WayfindingCard close": () => ({
    box: "[aria-label^=Close]",
    mark: "[aria-label^=Close] svg",
    measures: {
      ...corner(all, "[aria-label^=Close]"),
      level: level("[aria-label^=Close]", "words h3"),
    },
  }),
  "WayfindingCard field": () => ({
    box: fields,
    words: fields,
    measures: {
      end: [`${fields} | end`, `${all} | inner-end`],
      between: [`${fields} | bottom`, "label + label input | top"],
      words: [`${fields} | inner-start`, `${fields} | padding-start`],
    },
  }),
  "WayfindingCard swap": () => ({
    box: "[aria-label^=Swap]",
    mark: "[aria-label^=Swap] svg",
    measures: {
      end: ["[aria-label^=Swap] | end", `${fields} | end`],
      level: level("[aria-label^=Swap]", ":has(> [aria-label^=Swap])"),
    },
  }),
  "WayfindingCard start": () => ({
    box: ".py-3 > :first-child",
    measures: {
      offLine: [".py-3 | centre", ".py-3 > :first-child | centre"],
    },
  }),
  "WayfindingCard line": () => ({
    box: ".py-3 > :nth-child(2)",
    measures: {
      offLine: [".py-3 | centre", ".py-3 > :nth-child(2) | centre"],
    },
  }),
  "WayfindingCard pin": () => ({
    mark: ".py-3 > svg",
    measures: {
      offLine: [".py-3 | centre", ".py-3 > svg | centre"],
      start: [`${all} | inner-start`, ".py-3 > svg | start"],
      between: [".py-3 > svg | end", `${fields} | start`],
    },
  }),

  RoutingInputGroup: () => ({ box: all }),
  "RoutingInputGroup field": () => ({
    box: fields,
    words: fields,
    measures: {
      over: [`${all} | inner-top`, `${fields} | top`],
      after: [`${points} | end`, `${fields} | start`],
      between: [`${fields} | bottom`, "input >> 2 | top"],
      words: [`${fields} | inner-start`, `${fields} | padding-start`],
    },
  }),
  "RoutingInputGroup start": () => ({
    box: circle,
    measures: {
      offLine: [`${points} | centre`, `${circle} | centre`],
      level: level(circle, fields),
    },
  }),
  "RoutingInputGroup stop": () => ({
    box: `${circle} >> 2`,
    measures: {
      offLine: [`${points} | centre`, `${circle} >> 2 | centre`],
      level: level(`${circle} >> 2`, `${fields} >> 2`),
    },
  }),
  "RoutingInputGroup line": (state) => ({
    box: lines,
    measures: {
      over: [`${circle} | bottom`, `${lines} | top`],
      under: [
        `${lines} >> ${state === "three points" ? 4 : 2} | bottom`,
        `${pin} | top`,
      ],
    },
  }),
  "RoutingInputGroup pin": (state) => ({
    mark: pin,
    measures: {
      start: [`${all} | inner-start`, `${pin} | start`],
      level: level(pin, `${fields} >> ${state === "three points" ? 3 : 2}`),
    },
  }),
  "RoutingInputGroup swap": () => ({
    box: "[aria-label^=Swap]",
    mark: "[aria-label^=Swap] svg",
    measures: {
      end: ["[aria-label^=Swap] | end", `${all} | inner-end`],
      offMiddle: [
        `${all} > :first-child | middle`,
        "[aria-label^=Swap] | middle",
      ],
    },
  }),
  "RoutingInputGroup add": () => ({
    box: "[aria-label^=Add]",
    mark: "[aria-label^=Add] svg",
    measures: { end: ["[aria-label^=Add] | end", `${all} | inner-end`] },
  }),
  "RoutingInputGroup remove": () => ({
    box: "[aria-label^=Remove]",
    mark: "[aria-label^=Remove] svg",
    measures: {
      after: ["div:has(> button) input | end", "[aria-label^=Remove] | start"],
      level: level("[aria-label^=Remove]", "div:has(> button) input"),
    },
  }),

  FeedbackCard: () => ({
    box: all,
    words: "h2, h3",
    measures: {
      over: [`${all} | inner-top`, "h2, h3 | top"],
      offCentre: [`${all} | centre`, "words h2, h3 | centre"],
    },
  }),
  "FeedbackCard question": () => ({
    words: ".kozmos-muted-text",
    measures: {
      under: ["h2, h3 | bottom", ".kozmos-muted-text | top"],
      offCentre: [`${all} | centre`, "words .kozmos-muted-text | centre"],
    },
  }),
  "FeedbackCard stars": () => ({
    measures: {
      over: [".kozmos-muted-text | bottom", "[role=radiogroup] | top"],
      under: ["[role=radiogroup] | bottom", "textarea | top"],
      offCentre: [`${all} | centre`, "[role=radiogroup] | centre"],
    },
  }),
  "FeedbackCard comment": () => ({
    box: "textarea",
    words: "textarea",
    measures: {
      start: [`${all} | inner-start`, "textarea | start"],
      end: ["textarea | end", `${all} | inner-end`],
    },
  }),
  "FeedbackCard Submit": () => ({
    box: "button.w-full",
    words: "button.w-full",
    measures: foot(all, "button.w-full", "textarea"),
  }),
  "FeedbackCard thanks": () => ({
    box: all,
    words: "h2, h3",
    measures: { offCentre: [`${all} | centre`, "words h2, h3 | centre"] },
  }),
  "FeedbackCard thanks mark": () => ({
    box: ".rounded-pill",
    mark: ".rounded-pill svg",
    measures: {
      over: [`${all} | inner-top`, ".rounded-pill | top"],
      under: [".rounded-pill | bottom", "h2, h3 | top"],
    },
  }),

  DynamicIsland: (state) => ({
    box: island,
    words: state === "expanded" ? island : `${island} span`,
    measures: {
      start: ["window | start", `${island} | start`],
      end: [`${island} | end`, "window | end"],
    },
  }),

  AIMessage: (state) => ({
    box: bubble,
    words: bubble,
    measures: {
      start: [`${all} | start`, `${bubble} | start`],
      words: [`${bubble} | inner-start`, `words ${bubble} | start`],
      ...(state === "waiting" && {
        dots: [
          `${bubble} | inner-start`,
          ".kozmos-ai-message-dot | start",
        ] as const,
      }),
    },
  }),
  "AIMessage dot": () => ({
    box: ".kozmos-ai-message-dot",
    measures: {
      between: [
        ".kozmos-ai-message-dot | end",
        ".kozmos-ai-message-dot + .kozmos-ai-message-dot | start",
      ],
      last: [
        ".kozmos-ai-message-dot:last-child | end",
        `words ${bubble} | start`,
      ],
    },
  }),
  UserMessage: () => ({
    box: bubble,
    words: bubble,
    measures: {
      end: [`${bubble} | end`, `${all} | end`],
      words: [`${bubble} | start`, `words ${bubble} | start`],
    },
  }),

  AIInputBar: () => ({ box: "form", side: "Top" }),
  "AIInputBar field": (state) => ({
    box: field,
    words: state === "written" ? "input" : "input::placeholder",
    measures: {
      over: ["form | inner-top", `${field} | top`],
      start: ["form | start", `${field} | start`],
      words: [`${field} | inner-start`, "input | padding-start"],
    },
  }),
  "AIInputBar send": () => ({
    box: "[type=submit]",
    mark: "[type=submit] svg",
    measures: {
      after: [`${microphone} | end`, "[type=submit] | start"],
      end: ["[type=submit] | end", "form | end"],
    },
  }),
  "AIInputBar microphone": () => ({
    box: microphone,
    mark: `${microphone} svg`,
    measures: { after: [`${field} | end`, `${microphone} | start`] },
  }),

  AICompanionPanel: () => ({
    box: assistant,
    words: `${heading} h2`,
    measures: {
      over: [`${assistant} | top`, `${heading} button | top`],
      words: [`${assistant} | start`, `words ${heading} h2 | start`],
    },
  }),
  "AICompanionPanel line": (state) =>
    state === "rest"
      ? {
          box: heading,
          side: "Bottom",
          measures: {
            under: [`${heading} button | bottom`, `${heading} | inner-bottom`],
          },
        }
      : {
          box: "[data-slot=ai-companion-banner]",
          side: "Bottom",
          measures: {
            over: [
              `${heading} | bottom`,
              "[data-slot=ai-companion-banner] > * | top",
            ],
            under: [
              "[data-slot=ai-companion-banner] > * | bottom",
              "[data-slot=ai-companion-banner] | inner-bottom",
            ],
          },
        },
  "AICompanionPanel mark": () => ({
    box: `${heading} > span`,
    mark: `${heading} > span svg`,
    measures: {
      start: [`${assistant} | start`, `${heading} > span | start`],
      level: level(`${heading} > span`, `${heading} button`),
    },
  }),
  "AICompanionPanel close": () => ({
    box: `${heading} button`,
    mark: `${heading} button svg`,
    measures: {
      end: [`${heading} button | end`, `${assistant} | end`],
      level: level(`${heading} button`, `words ${heading} h2`),
    },
  }),
  AIMessageList: () => ({
    measures: {
      start: [`${log} | start`, `${log} > div | start`],
      over: [`${log} | top`, `${log} > div | top`],
      between: [`${log} > div | bottom`, `${log} > div + div | top`],
    },
  }),
  "AIMessageList jump": () => ({
    box: jump,
    mark: `${jump} svg`,
    measures: {
      under: [`${jump} | bottom`, `${log} | bottom`],
      offCentre: [`${log} | centre`, `${jump} | centre`],
    },
  }),
  "AIMessageList jump dot": () => ({
    box: `${jump} > [aria-hidden]:not(svg)`,
    measures: {
      over: [`${jump} | top`, `${jump} > [aria-hidden]:not(svg) | top`],
      end: [`${jump} > [aria-hidden]:not(svg) | end`, `${jump} | end`],
    },
  }),

  AISearchButton: () => ({ box: ask, mark: `${ask} svg` }),
  "AISearchButton disc": () => ({ box: `${ask}-disc` }),
  "AISearchButton ring": () => ({ box: `${ask}-ring` }),
};

/** What of a row the part does not draw, in words. */
const unlike = (root: Locator, row: Row, where: Where) =>
  root.evaluate(
    (look, { row, where }) => {
      const wrong: string[] = [];
      const compare = (what: string, got: unknown, want: unknown) => {
        if (got !== want) wrong.push(`${what} ${got}, not ${want}`);
      };
      const near = (what: string, got: number, want: number) => {
        if (!(Math.abs(got - want) <= 0.6))
          wrong.push(`${what} ${Math.round(got * 100) / 100}, not ${want}`);
      };
      const find = (path: string) => {
        const [selector, nth = "1"] = path.split(" >> ");
        const found = look.querySelectorAll(selector)[Number(nth) - 1];
        if (!found) wrong.push(`nothing at ${path}`);
        return found;
      };
      // A role is read where the part is: the island's theme is its own.
      const probe = document.createElement("i");
      (look.querySelector(".kozmos-dynamic-island") ?? look).append(probe);
      const drawn = (value: string) => {
        probe.style.color = value;
        return getComputedStyle(probe).color;
      };
      const role = (name: string) => drawn(`var(--${name})`);
      /** A colour as it is painted, whichever way its style is written. */
      const painted = (colour: string) => {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { willReadFrequently: true })!;
        context.fillStyle = colour;
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data];
      };
      const colour = (
        what: string,
        got: string,
        want: string,
        name: string,
      ) => {
        const [one, other] = [painted(got), painted(want)];
        // Two mixes of one pair may round a step apart.
        if (one.some((value, index) => Math.abs(value - other[index]) > 2))
          wrong.push(`${what} ${got}, not ${name}`);
      };
      const unfaded = (what: string, element: Element) => {
        let opacity = 1;
        for (let at: Element | null = element; at; at = at.parentElement)
          opacity *= Number(getComputedStyle(at).opacity);
        compare(`${what}'s opacity`, opacity, 1);
      };
      /** The shadows an element casts: a ring of none is there, unseen. */
      const shadows = (value: string) =>
        value.split(/,(?![^(]*\))/).map((one) => one.trim());
      const cast = (value: string) =>
        shadows(value)
          .filter(
            (one) =>
              one !== "none" &&
              !one.includes("inset") &&
              !one.startsWith("rgba(0, 0, 0, 0)"),
          )
          .join(", ") || "none";
      /** The first line of an element's words, but those only read aloud. */
      const firstWords = (element: Element) => {
        const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        // Right to left, one line of English is drawn in pieces.
        const pieces: DOMRect[] = [];
        while (text.nextNode()) {
          if (text.currentNode.parentElement!.closest(".sr-only")) continue;
          const range = document.createRange();
          range.selectNodeContents(text.currentNode);
          pieces.push(
            ...[...range.getClientRects()].filter((one) => one.width),
          );
        }
        if (!pieces.length) wrong.push("no words");
        const line = pieces.filter(
          (one) => Math.abs(one.top - pieces[0].top) < pieces[0].height / 2,
        );
        const left = Math.min(...line.map((one) => one.left));
        const right = Math.max(...line.map((one) => one.right));
        return new DOMRect(
          left,
          pieces[0]?.top,
          right - left,
          pieces[0]?.height,
        );
      };
      const forward = getComputedStyle(look).direction === "rtl" ? -1 : 1;
      const at = (spot: string) => {
        const [, words, selector, edge] = spot.match(
          /^(words )?(.*) \| ([a-z-]+)$/,
        )!;
        const page = selector === "window";
        const element = page ? document.documentElement : find(selector);
        if (!element) return NaN;
        const rect = page
          ? new DOMRect(0, 0, window.innerWidth, window.innerHeight)
          : words
            ? firstWords(element)
            : element.getBoundingClientRect();
        const [near, far] =
          forward === 1 ? [rect.left, rect.right] : [-rect.right, -rect.left];
        const style = getComputedStyle(element);
        const [inside, side] = edge.includes("-")
          ? edge.split("-")
          : ["", edge];
        const [css, sign] = {
          start: ["inline-start", 1] as const,
          end: ["inline-end", -1] as const,
          top: ["block-start", 1] as const,
          bottom: ["block-end", -1] as const,
        }[side] ?? ["", 0];
        const read = (property: string) =>
          parseFloat(style.getPropertyValue(property));
        const line = inside ? read(`border-${css}-width`) : 0;
        const room = inside === "padding" ? read(`padding-${css}`) : 0;
        const base = {
          start: near,
          end: far,
          centre: (near + far) / 2,
          top: rect.top,
          bottom: rect.bottom,
          middle: (rect.top + rect.bottom) / 2,
        }[side]!;
        return base + sign * (line + room);
      };

      const box = where.box ? find(where.box) : null;
      if (box) {
        const style = getComputedStyle(box);
        const rect = box.getBoundingClientRect();
        unfaded("the part", box);
        if (row.width === "room" || row.share) {
          const parent = box.parentElement!;
          const round = getComputedStyle(parent);
          near(
            "width",
            rect.width,
            (row.share ?? 1) *
              (parent.getBoundingClientRect().width -
                parseFloat(round.paddingLeft) -
                parseFloat(round.paddingRight)),
          );
        } else if (row.width !== undefined)
          near("width", rect.width, row.width);
        if (row.height !== undefined) near("height", rect.height, row.height);
        if (row.corner !== undefined) {
          const corner = parseFloat(style.borderTopLeftRadius);
          if (row.corner === "round")
            compare(
              "round",
              corner >= Math.min(rect.width, rect.height) / 2,
              true,
            );
          else compare("corner", corner, row.corner);
        }
        if (row.edge !== undefined) {
          const sides = where.side
            ? [where.side]
            : (["Top", "Bottom", "Left", "Right"] as const);
          // A line drawn heavier inside itself, so what is chosen is not moved.
          const inside = shadows(style.boxShadow).flatMap((one) => {
            const [, ink, spread] =
              one.match(/^(.*\)) 0px 0px 0px (\d+)px inset$/) ?? [];
            return ink ? [{ ink, spread: Number(spread) }] : [];
          });
          for (const side of sides) {
            const width = parseFloat(style[`border${side}Width`]);
            const ink = style[`border${side}Color`];
            const more = inside.find((one) => one.ink === ink)?.spread ?? 0;
            const want = row.edge || { width: 0, role: "" };
            compare(`edge ${side}`, width + more, want.width);
            if (want.role)
              colour(`edge ${side}`, ink, role(want.role), want.role);
          }
        }
        if (row.fill) {
          let want = role(row.fill);
          if (row.strength)
            want = drawn(
              `color-mix(in srgb, var(--${row.fill}) ${row.strength * 100}%, transparent)`,
            );
          if (row.tint)
            want = drawn(
              `color-mix(in srgb, var(--${row.tint.role}) ${row.tint.strength * 100}%, var(--${row.fill}))`,
            );
          colour("fill", style.backgroundColor, want, row.fill);
          compare("a picture over the fill", style.backgroundImage, "none");
        }
        if (row.shadow) {
          let want = "none";
          if (row.shadow !== "none") {
            probe.style.boxShadow = `var(--${row.shadow})`;
            want = cast(getComputedStyle(probe).boxShadow);
          }
          compare("shadow", cast(style.boxShadow), want);
        }
      }
      if (where.words && (row.words || row.type)) {
        const [selector, pseudo] = where.words.split("::");
        const words = find(selector);
        if (words) {
          const style = getComputedStyle(words, pseudo && `::${pseudo}`);
          unfaded("the words", words);
          if (row.words)
            colour("words", style.color, role(row.words), row.words);
          if (row.type) {
            compare("size", style.fontSize, `${row.type.size}px`);
            compare("line height", style.lineHeight, `${row.type.line}px`);
            compare("weight", style.fontWeight, String(row.type.weight));
          }
        }
      }
      const mark = where.mark && row.mark ? find(where.mark) : null;
      if (mark) {
        unfaded("the mark", mark);
        colour(
          "mark",
          getComputedStyle(mark).color,
          role(row.mark!),
          row.mark!,
        );
        if (row.markSize)
          near("mark's size", mark.getBoundingClientRect().width, row.markSize);
      }
      for (const [name, want] of Object.entries(row.measures ?? {})) {
        const between = where.measures?.[name];
        if (!between) wrong.push(`${name} is not measured`);
        else near(name, at(between[1]) - at(between[0]), want);
      }
      probe.remove();
      return wrong;
    },
    { row, where },
  );

/** A part that slides or fades in is measured once it stands still. */
const settled = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 2; frame += 1)
      await new Promise(requestAnimationFrame);
    for (const motion of document.getAnimations())
      // A spinner, a streaming dot and the assistant's ring never end.
      if (motion.effect?.getComputedTiming().endTime === Infinity)
        motion.cancel();
      else motion.finish();
  });

/** What a person does to bring a part to a state it does not start in. */
const reach = async (page: Page, part: string, state: string) => {
  if (part.startsWith("FeedbackCard") && state !== "rest") {
    await page.getByRole("radio").nth(3).click();
    if (state === "sent")
      await page.getByRole("button", { name: "Send" }).click();
  }
  if (part.startsWith("RouteLocationField") && state === "open")
    await page.getByRole("combobox").click();
  if (part.startsWith("AIMessageList")) {
    const control = page.getByRole("button", { name: "Jump to latest" });
    await expect(control).toBeVisible();
    if (state === "news")
      await expect(control.locator("> [aria-hidden]:not(svg)")).toBeVisible();
  }
};

// Each role in a value of its own, whatever the theme gives it.
const rows = Object.values(parts).flatMap((states) => Object.values(states));
const named = (names: (string | undefined)[]) =>
  [...new Set(names)].filter((name) => name && name !== "none").sort();
const roleValues = Object.fromEntries([
  ...named(
    rows.flatMap((row) => [
      row.fill,
      row.tint?.role,
      row.words,
      row.mark,
      row.edge ? row.edge.role : undefined,
    ]),
  ).map((name, index) => [`--${name}`, `rgb(200, 40, ${index * 6})`]),
  ...named(rows.map((row) => row.shadow)).map((name, index) => [
    `--${name}`,
    `0 1px 2px rgb(40, 200, ${index * 9})`,
  ]),
]);

test("every part of the routes' table is drawn here", () => {
  expect(Object.keys(WHERE).sort()).toEqual(Object.keys(parts).sort());
});

for (const [part, states] of Object.entries(parts))
  test(`${part} looks as the routes' table says`, async ({ mount, page }) => {
    const found: string[] = [];
    for (const [state, row] of Object.entries(states))
      for (const [name, theme, dir, tokens] of [
        ["light", "light", "ltr", undefined],
        ["dark, right to left", "dark", "rtl", undefined],
        ["by role", "light", "ltr", roleValues],
      ] as const) {
        const mounted = await mount(
          <RouteLook
            part={part}
            state={state}
            theme={theme}
            dir={dir}
            tokens={tokens}
          />,
        );
        await reach(page, part, state);
        await settled(page);
        for (const wrong of await unlike(
          page.getByTestId("look"),
          row,
          WHERE[part](state),
        ))
          found.push(`${state}, ${name}: ${wrong}`);
        await mounted.unmount();
      }
    expect(found).toEqual([]);
  });

// The first command carries the line, and a rounded row bends its ends down.
test("the line over a list's commands is straight to its ends", async ({
  mount,
  page,
}) => {
  await mount(
    <RouteLook
      part="RouteLocationField list line"
      state="open"
      theme="light"
      dir="ltr"
    />,
  );
  await reach(page, "RouteLocationField list line", "open");
  const row = page.locator("[role=option]:nth-last-child(2)");
  await expect(row).toHaveCSS("border-top-width", "1px");
  await expect(row).toHaveCSS("border-top-left-radius", "0px");
  await expect(row).toHaveCSS("border-top-right-radius", "0px");
});

// The rail is drawn in halves, one row's to the next: no gap at any height.
test("a route's marks are joined by whole lines, whatever a row's height", async ({
  mount,
  page,
}) => {
  await mount(
    <RouteLook
      part="RoutingInputGroup"
      state="three points"
      theme="light"
      dir="ltr"
    />,
  );
  await page.addStyleTag({
    content: "input[aria-label=Origin] { height: 61px !important; }",
  });
  const boxes = await page
    .locator(".bg-border")
    .evaluateAll((all) =>
      all.map((one) => one.getBoundingClientRect().toJSON()),
    );
  expect(boxes).toHaveLength(4);
  for (const [above, below] of [
    [boxes[0], boxes[1]],
    [boxes[2], boxes[3]],
  ]) {
    expect(below.top - above.bottom).toBeCloseTo(0, 1);
    expect(below.left).toBe(above.left);
  }
});

// Clear search and Cancel are drawn on the label's line, so the field is where
// it was before a person typed (decision 321); a press reaches 44 all the same.
test("a route's field does not move when Clear search and Cancel appear", async ({
  mount,
  page,
}) => {
  const top = async (state: string) => {
    const mounted = await mount(
      <RouteLook
        part="RouteLocationField field"
        state={state}
        theme="light"
        dir="ltr"
      />,
    );
    const field = page.locator("input");
    const box = (await field.boundingBox())!;
    const look = (await page.getByTestId("look").boundingBox())!;
    const answers: Record<string, number> = {};
    for (const button of await page.locator("label ~ * button").all()) {
      const at = (await button.boundingBox())!;
      const x = at.x + at.width / 2;
      // Every step from well over it to the field's edge that answers a press.
      answers[(await button.innerText()).trim()] = await button.evaluate(
        (one, { x, from, to }) => {
          let answered = 0;
          for (let y = from + 0.5; y < to; y++)
            if (one.contains(document.elementFromPoint(x, y))) answered++;
          return answered;
        },
        { x, from: at.y - 30, to: box.y + 10 },
      );
    }
    const covered = await field.evaluate((one) => {
      const at = one.getBoundingClientRect();
      return !one.contains(
        document.elementFromPoint(at.right - 40, at.top + 1),
      );
    });
    await mounted.unmount();
    return { top: box.y - look.y, answers, covered };
  };
  const rest = await top("rest");
  const query = await top("query, cancel");
  expect(query.top).toBe(rest.top);
  expect(query.covered).toBe(false);
  expect(query.answers).toEqual({ "Clear search": 44, Cancel: 44 });
});

// Forced colours paint every fill in the page's own, so a part that is a fill
// and no line was not there: a rail but for its symbols, a bubble, the island.
test("in forced colours what only a fill draws has a line", async ({
  mount,
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "forced colours are emulated in Chromium",
  );
  await page.emulateMedia({ forcedColors: "active" });
  const unseen: string[] = [];
  for (const [part, state, marks] of [
    ["RouteProgressRail", "done", `${rail} > span`],
    ["RouteProgressRail", "no position", `${rail} > span`],
    ["ManoeuvreCard", "large", card],
    ["WayfindingCard", "rest", fields],
    ["DynamicIsland", "compact", island],
    ["UserMessage", "rest", bubble],
    ["AIMessage", "waiting", ".kozmos-ai-message-dot"],
    ["AISearchButton", "rest", ask],
    ["AISearchButton", "disabled", ask],
  ] as const) {
    const mounted = await mount(
      <RouteLook part={part} state={state} theme="light" dir="ltr" />,
    );
    await settled(page);
    const root = page.locator("body");
    const frame = await boxOf(root);
    for (const mark of await page.locator(marks).all()) {
      const box = await boxOf(mark);
      // Its upper edge, a quarter along: another part may stand over its middle.
      const [drawn, ground] = await coloursAt(root, [
        [
          box.left +
            (box.right - box.left) / (box.right - box.left > 60 ? 4 : 2) -
            frame.left,
          box.top + 0.5 - frame.top,
        ],
        [1, 1],
      ]);
      if (apart(drawn, ground) < 60)
        unseen.push(`${part}, ${state}: ${await mark.getAttribute("class")}`);
    }
    await mounted.unmount();
  }
  expect(unseen).toEqual([]);
});

// Tailwind's outline-none is a see-through line, which forced colours draw: the
// assistant's field and its panel each had a box round them at rest.
test("in forced colours the assistant has no box round what is not focused", async ({
  mount,
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "forced colours are emulated in Chromium",
  );
  await page.emulateMedia({ forcedColors: "active" });
  for (const [part, target] of [
    ["AIInputBar", page.getByRole("textbox")],
    ["AICompanionPanel", page.getByRole("region")],
  ] as const) {
    const mounted = await mount(
      <RouteLook part={part} state="rest" theme="light" dir="ltr" />,
    );
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await expect(target).toHaveCSS("outline-style", "none");
    // From the keyboard, the line is what shows the focus.
    if (part === "AIInputBar") {
      await target.press("Shift");
      await expect(target).toHaveCSS("outline-width", "2px");
      await expect(target).toHaveCSS("outline-style", "solid");
    }
    await mounted.unmount();
  }
});
