import * as React from "react";
import { act } from "react";
import { shallowRef, type VNode } from "vue";
import type {
  POIPresentation,
  POIResultPresentation,
} from "@kozmos-ds/product-contracts";
import type { KozmosAnalyticsEvent } from "../../src/index";
import {
  body,
  mountReact,
  mountVue,
  read,
  settle,
  unmountAll,
} from "./overlays";

/**
 * What the POI results parity specs share (POIResultCard, POIResultGroup,
 * POIResultList and POIMediaGallery, wave S4): their places, a click as a
 * browser stamps it, a state both frameworks read and a step sets, and a
 * run that mounts a tree in each framework in turn, takes the same steps in
 * each, and reads the page, the listeners and the analytics after each.
 */

export const place = (
  id: string,
  name: string,
  more: Partial<POIPresentation> = {},
): POIPresentation => ({
  id,
  name,
  categoryLabel: "Dining",
  floorId: "1",
  floorLabel: "First floor",
  buildingLabel: "Building A",
  media: [],
  availability: "open",
  availabilityLabel: "Open",
  actions: ["navigate"],
  ...more,
});

export const resultOf = (
  poi: POIPresentation,
  more: Partial<POIResultPresentation> = {},
): POIResultPresentation => ({
  poiId: poi.id,
  resultIndex: 1,
  selected: false,
  featured: false,
  floorId: poi.floorId,
  travelEstimate: { durationSeconds: 180, durationLabel: "3 min" },
  ...more,
});

/** A click with its own count and time, as a browser stamps them. */
export const clickAt = (target: Element, detail: number, timeStamp = 0) => {
  const event = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    detail,
  });
  if (timeStamp)
    Object.defineProperty(event, "timeStamp", { value: timeStamp });
  target.dispatchEvent(event);
};

/**
 * One state both frameworks draw from: React reads it through
 * useSyncExternalStore, Vue through a shallow ref, and a step sets it.
 * `reset` puts it back before the next framework's run.
 */
export function shared<T extends object>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const vue = shallowRef(initial);
  const write = (next: T) => {
    value = next;
    vue.value = next;
    for (const listener of listeners) listener();
  };
  return {
    set: (next: Partial<T>) => write({ ...value, ...next }),
    reset: () => write(initial),
    useReact: () =>
      React.useSyncExternalStore(
        (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        () => value,
      ),
    vue: () => vue.value,
  };
}

/** What a run heard in one framework. */
export interface Heard {
  /** Each listener's call, by the event's name, with its arguments. */
  calls: unknown[][];
  events: Omit<KozmosAnalyticsEvent, "timestamp">[];
  /** The page after mounting, then after each step. */
  pages: string[];
}

export type Listen = (name: string) => (...args: unknown[]) => void;
export type Step = () => void | Promise<void>;

/**
 * The tree each framework draws, mounted alone in the page in turn with
 * the listeners `on` makes; each step taken (inside act for React), and the
 * page read after it. `before` runs ahead of each framework's mount (a
 * state put back, a stand-in reset), once the tree before is gone.
 */
export async function run(
  draw: {
    react: (on: Listen) => () => React.ReactElement;
    vue: (on: Listen) => () => VNode;
  },
  steps: Step[] = [],
  before: () => void = () => {},
) {
  const once = async (framework: "react" | "vue") => {
    unmountAll();
    before();
    const heard: Heard = { calls: [], events: [], pages: [] };
    const events: KozmosAnalyticsEvent[] = [];
    const on: Listen =
      (name) =>
      (...args) =>
        void heard.calls.push([name, ...args]);
    heard.pages.push(
      framework === "react"
        ? await mountReact(draw.react(on), events)
        : await mountVue(draw.vue(on), events),
    );
    for (const step of steps) {
      if (framework === "react") await act(async () => step());
      else await step();
      await settle();
      heard.pages.push(body());
    }
    heard.events = read(events);
    return heard;
  };
  const react = await once("react");
  const vue = await once("vue");
  return { react, vue };
}

/** The first element matching `selector`, which the step expects. */
export const $ = <E extends Element = HTMLElement>(selector: string) => {
  const found = document.querySelector<E>(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
};

/** The button whose name (its label, or its words) starts with `name`. */
export const buttonNamed = (name: string) => {
  const found = [
    ...document.querySelectorAll<HTMLButtonElement>("button"),
  ].find((button) =>
    (button.getAttribute("aria-label") ?? button.textContent ?? "")
      .trim()
      .startsWith(name),
  );
  if (!found) throw new Error(`No button named ${name}`);
  return found;
};

/** The select button of the card for `poiId`. */
export const selectOf = (poiId: string) =>
  $<HTMLButtonElement>(`[data-poi-id="${poiId}"] > .kozmos-poi-result-select`);
