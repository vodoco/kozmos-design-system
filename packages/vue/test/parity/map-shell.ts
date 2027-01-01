import { vi } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, shallowRef } from "vue";
import { KozmosAdaptiveMapShell, KozmosDensityScope } from "../../src/index";
import { body, mountReact, mountVue, settle } from "./overlays";
import { toReact, toVue, type Drawn } from "./render";

/**
 * The map shell drawn in both, for its specs: React's AdaptiveMapShell and
 * Vue's, given the same props and the same trees in the same slots, mounted
 * one after the other in a page whose sizes the spec says (jsdom lays nothing
 * out), and taken through the same steps. What each drew after every step,
 * and everything each reported, are returned for the spec to compare.
 */
type Child = Drawn | string;

/** A shell's props, and what each slot holds; `null` is an empty slot. */
export interface Shell {
  props?: Record<string, unknown>;
  slots?: Record<string, Child[] | null>;
}

/** A step: new props or slots, as a parent gives them, or something done. */
export type Step = Shell | (() => void | Promise<void>);

export interface Ran {
  /** The page after mounting, and after each step. */
  pages: string[];
  /** Every event, by its Vue name, with what it carried. */
  calls: [string, unknown][];
  /** What the spec read off the page then (`see`), as often. */
  seen: unknown[];
}

const nodes = (children: Child[] | null) =>
  children === null
    ? null
    : children.length === 1
      ? toReact(children[0])
      : React.createElement(React.Fragment, null, ...children.map(toReact));

const merge = (shell: Shell, next: Shell): Shell => ({
  props: { ...shell.props, ...next.props },
  slots: { ...shell.slots, ...next.slots },
});

/** React's event props, and the names Vue gives them. */
const EVENTS = {
  onPanelDetentChange: "update:panelDetent",
  onCollisionInsetsChange: "collisionInsetsChange",
  onLayoutChange: "layoutChange",
};

async function run(
  mountTree: (calls: Ran["calls"]) => Promise<{
    page: string;
    give: (next: Shell) => void;
  }>,
  steps: Step[],
  inReact: boolean,
  see: () => unknown,
): Promise<Ran> {
  const calls: Ran["calls"] = [];
  const { page, give } = await mountTree(calls);
  const pages = [page];
  const seen = [see()];
  for (const step of steps) {
    const take = async () => {
      if (typeof step === "function") await step();
      else give(step);
    };
    if (inReact) await act(take);
    else await take();
    await settle();
    pages.push(body());
    seen.push(see());
  }
  return { pages, calls, seen };
}

/**
 * Both shells through `steps`. `reset` runs before each is mounted; `see`
 * reads the page once it is mounted and after each step; with `model` the
 * parent holds the detent the shell asks for, as `v-model` does; with `kiosk`
 * both stand in a kiosk's scope (decision 279).
 */
export async function shellBoth(
  shell: Shell,
  steps: Step[] = [],
  {
    reset = () => {},
    model = false,
    see = () => null as unknown,
    kiosk = false,
  }: {
    reset?: () => void;
    model?: boolean;
    see?: () => unknown;
    kiosk?: boolean;
  } = {},
): Promise<{ react: Ran; vue: Ran }> {
  reset();
  const react = await run(
    async (calls) => {
      let give!: (next: Shell) => void;
      const Host = () => {
        const [now, setNow] = React.useState(shell);
        give = (next) => setNow((held) => merge(held, next));
        return React.createElement(KozmosReact.AdaptiveMapShell, {
          ...now.props,
          ...Object.fromEntries(
            Object.entries(now.slots ?? {}).map(([name, children]) => [
              name,
              nodes(children),
            ]),
          ),
          ...Object.fromEntries(
            Object.entries(EVENTS).map(([prop, name]) => [
              prop,
              (value: unknown) => {
                calls.push([name, value]);
                if (model && name === "update:panelDetent")
                  give({ props: { panelDetent: value } });
              },
            ]),
          ),
        } as unknown as React.ComponentProps<
          typeof KozmosReact.AdaptiveMapShell
        >);
      };
      const page = await mountReact(() =>
        kiosk
          ? React.createElement(
              KozmosReact.DensityScope,
              { density: "kiosk" } as React.ComponentProps<
                typeof KozmosReact.DensityScope
              >,
              React.createElement(Host),
            )
          : React.createElement(Host),
      );
      return { page, give };
    },
    steps,
    true,
    see,
  );
  reset();
  const vue = await run(
    async (calls) => {
      const now = shallowRef(shell);
      const give = (next: Shell) => {
        now.value = merge(now.value, next);
      };
      const shellNow = () =>
        h(
          KozmosAdaptiveMapShell,
          {
            ...now.value.props,
            ...Object.fromEntries(
              Object.values(EVENTS).map((name) => [
                `on${name[0].toUpperCase()}${name.slice(1)}`,
                (value: unknown) => {
                  calls.push([name, value]);
                  if (model && name === "update:panelDetent")
                    give({ props: { panelDetent: value } });
                },
              ]),
            ),
          },
          Object.fromEntries(
            Object.entries(now.value.slots ?? {}).map(([name, children]) => [
              name,
              () => (children ?? []).map(toVue),
            ]),
          ) as Record<string, () => ReturnType<typeof h>[]> & {
            map: () => ReturnType<typeof h>[];
          },
        );
      const page = await mountVue(() =>
        kiosk
          ? h(KozmosDensityScope, { density: "kiosk" }, shellNow)
          : shellNow(),
      );
      return { page, give };
    },
    steps,
    false,
    see,
  );
  return { react, vue };
}

/** The observers a shell holds: what a leaked one would still be among. */
export const observers = new Set<FakeResizeObserver>();

/** A ResizeObserver a spec sets off by hand: `resized()`. */
export class FakeResizeObserver {
  readonly nodes = new Set<Element>();
  constructor(readonly callback: ResizeObserverCallback) {
    observers.add(this);
  }
  observe(node: Element) {
    this.nodes.add(node);
  }
  unobserve(node: Element) {
    this.nodes.delete(node);
  }
  disconnect() {
    this.nodes.clear();
    observers.delete(this);
  }
}

/** Everything observed is told it changed size. */
export const resized = () =>
  [...observers].forEach((observer) => observer.callback([], observer));

/** A size read off an element, as a browser lays it out. */
export type Sizes = Partial<
  Record<
    | "clientWidth"
    | "clientHeight"
    | "offsetWidth"
    | "offsetHeight"
    | "scrollHeight",
    (node: HTMLElement) => number
  >
>;

/** Says the page's sizes, on every element's own properties, until restored. */
export function layOut(sizes: Sizes) {
  for (const [property, size] of Object.entries(sizes))
    vi.spyOn(
      HTMLElement.prototype,
      property as "clientWidth",
      "get",
    ).mockImplementation(function (this: HTMLElement) {
      return size!(this);
    });
}

const POINTER = {
  bubbles: true,
  cancelable: true,
  button: 0,
  pointerId: 7,
  pointerType: "touch",
};

/**
 * A finger on `target` at `y`, `time` ms into its gesture. No gesture starts
 * at 0, the page's own start: React reads an event's time of 0 as none.
 */
export function finger(
  type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel",
  target: Element,
  {
    x = 100,
    y,
    time,
    ...init
  }: { x?: number; y: number; time: number } & {
    pointerId?: number;
    pointerType?: string;
    button?: number;
  },
) {
  const event = new PointerEvent(type, {
    ...POINTER,
    ...init,
    clientX: x,
    clientY: y,
  });
  Object.defineProperty(event, "timeStamp", { value: 1000 + time });
  target.dispatchEvent(event);
}
