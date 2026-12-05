import { afterEach, vi } from "vitest";
import * as React from "react";
import type { VNode } from "vue";
import type { KozmosAnalyticsEvent } from "../../src/index";
import { body, mountReact, mountVue, read, settle } from "./overlays";

/**
 * What the temporal fields' parity specs share (DatePicker,
 * DateRangePicker, TimePicker): an engine's CSS, as each answers whether
 * the browser's picker button can give way (measured in Playwright on 21
 * Oct 2026, as DatePicker.calendar.test.tsx's), and the same steps run on
 * React's part and then on Vue's, each mounted alone in its theme, with
 * every step's result, where focus is, the page after it, what each
 * owner's listeners heard and the analytics each reported.
 */
const ENGINES = {
  chromium: [
    "selector(::-webkit-calendar-picker-indicator)",
    "selector(::-webkit-datetime-edit)",
  ],
  webkit: ["selector(::-webkit-datetime-edit)"],
  firefox: [],
} as const;

export function engine(name: keyof typeof ENGINES) {
  vi.stubGlobal("CSS", {
    supports: (query: string) =>
      (ENGINES[name] as readonly string[]).includes(query),
  });
}

export function useEngines() {
  afterEach(() => vi.unstubAllGlobals());
}

/** What each owner's listeners heard, by name. */
export type Heard = Record<string, unknown[]>;
/** A listener that writes what it hears under its name. */
export const hear =
  (
    heard: Heard,
    name: string,
    read: (...args: unknown[]) => unknown = (v) => v,
  ) =>
  (...args: unknown[]) =>
    (heard[name] ??= []).push(read(...args));

/** Where focus is, by the name a reader hears, or its tag. */
export const focusedName = () => {
  const active = document.activeElement;
  if (!active || active === document.body) return "the page";
  // A range's two buttons share their name: which one, by its place.
  const triggers = [
    ...document.querySelectorAll(".kozmos-date-picker-trigger"),
  ];
  if (triggers.length > 1 && triggers.includes(active))
    return `${active.getAttribute("aria-label")} #${triggers.indexOf(active) + 1}`;
  return (
    active.getAttribute("aria-label") ||
    (active.id &&
      document.querySelector(`label[for="${active.id}"]`)?.textContent) ||
    active.tagName
  );
};

/** A key pressed where focus is, as a keyboard does. */
export async function keyHere(name: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key: name,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  (document.activeElement ?? document.body).dispatchEvent(event);
  await settle();
  return event.defaultPrevented;
}

/** Typing a whole value into a field, as a browser's date or time editor reports it. */
export async function typeValue(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )!.set!.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await settle();
}

/**
 * Escape where focus is. Whether it was prevented is not compared: Radix's
 * layer prevents the Escape it dismisses on, Reka's leaves it (the shared
 * Popover's, before this batch); what it closes is compared.
 */
export async function escape() {
  await keyHere("Escape");
}

export type Step = () => Promise<unknown> | unknown;

/**
 * The page, its fields' values read as the DOM holds them: a default value
 * is React's value attribute, which Vue's property leaves as it was drawn
 * (search.parity.spec.ts), so the attribute is not compared.
 */
const page = () => ({
  values: [...document.querySelectorAll("input")].map((input) => input.value),
  dom: body().replace(/ value(="[^"]*")?/g, ""),
});

/** The same steps on React's tree, then on Vue's. */
export async function inBoth(
  react: (heard: Heard) => React.ReactElement,
  vue: (heard: Heard) => VNode,
  steps: Step[],
) {
  const run = async (framework: "react" | "vue") => {
    const heard: Heard = {};
    const events: KozmosAnalyticsEvent[] = [];
    if (framework === "react") await mountReact(() => react(heard), events);
    else await mountVue(() => vue(heard), events);
    const results: unknown[] = [focusedName(), page()];
    for (const step of steps) {
      results.push(await step());
      await settle();
      results.push(focusedName(), page());
    }
    return { results, heard, events: read(events) };
  };
  const react_ = await run("react");
  const vue_ = await run("vue");
  return { react: react_, vue: vue_ };
}
