import * as React from "react";
import { act } from "react";
import { h, shallowRef, type Component, type VNode } from "vue";
import { expect } from "vitest";
import { body, e, mountReact, mountVue, settle, unmountAll } from "./overlays";

/**
 * What the Dashboard modules' parity specs share: a module mounted alone in
 * the page, in its framework's theme provider, its props set as an app sets
 * them, and one test run on React's, then on Vue's. Each step's document is
 * kept, and Vue's must be React's at every one (`inBoth`), so a test asks
 * of both what React's own test asks, and compares the rest.
 */
type Props = Record<string, unknown>;

/** What the module's slots hold, in each: React's `children`, Vue's default. */
export interface Inside {
  react: () => React.ReactNode;
  vue: () => VNode | VNode[] | string;
}

export interface Pair {
  react: React.ElementType;
  vue: Component;
  /** React's node props, which are Vue's slots (PropertyField's `info`). */
  nodes?: string[];
}

/** React's props as Vue says them: the contract's names (`v-model`, slots). */
export function asVue(props: Props, nodes: string[] = []) {
  const said: Props = {};
  const slots: Record<string, () => string> = {};
  for (const [name, value] of Object.entries(props))
    if (nodes.includes(name)) slots[name] = () => String(value);
    else if (name === "value") said.modelValue = value;
    else if (name === "onValueChange") said["onUpdate:modelValue"] = value;
    else if (name === "className") said.class = value;
    else said[name] = value;
  return { props: said, slots };
}

export interface Page {
  side: "React" | "Vue";
  /** Mounts the module with React's props, said in each framework's way. */
  mount(props?: Props, inside?: Inside, around?: Around): Promise<void>;
  /** Gives it other props, as React's rerender does: these alone. */
  set(props: Props): Promise<void>;
  /** Does something to the page, and waits for both the page and its timers. */
  step(run: () => unknown): Promise<void>;
  unmount(): void;
}

/** What the module is drawn in: a form, a page of the app's. */
export interface Around {
  tag: string;
  props?: Props;
}

function pageOf(side: Page["side"], pair: Pair, shots: string[]): Page {
  let setProps: (next: Props) => void = () => {};
  const shot = () => void shots.push(body());
  return {
    side,
    async mount(first = {}, inside, around) {
      if (side === "React") {
        const Host = () => {
          const [props, set] = React.useState(first);
          setProps = (next) => act(() => set(next));
          const part = e(
            pair.react,
            props,
            ...(inside ? [inside.react()] : []),
          );
          return around ? e(around.tag, around.props ?? null, part) : part;
        };
        await mountReact(() => e(Host));
      } else {
        const props = shallowRef(first);
        setProps = (next) => void (props.value = next);
        await mountVue(() => {
          const said = asVue(props.value, pair.nodes);
          const part = h(pair.vue, said.props, {
            ...said.slots,
            ...(inside ? { default: inside.vue } : {}),
          });
          return around ? h(around.tag, around.props ?? null, [part]) : part;
        });
      }
      shot();
    },
    async set(next) {
      setProps(next);
      await settle();
      shot();
    },
    async step(run) {
      await run();
      await settle();
      shot();
    },
    unmount: unmountAll,
  };
}

/**
 * Runs `test` on React's module, then on Vue's, each alone in the page, and
 * expects Vue's document to be React's after every step.
 */
export async function inBoth(pair: Pair, test: (page: Page) => Promise<void>) {
  const shots = { React: [] as string[], Vue: [] as string[] };
  for (const side of ["React", "Vue"] as const) {
    try {
      await test(pageOf(side, pair, shots[side]));
    } catch (error) {
      if (error instanceof Error) error.message = `${side}: ${error.message}`;
      throw error;
    } finally {
      unmountAll();
    }
  }
  expect(shots.React.length).toBeGreaterThan(0);
  expect(shots.Vue).toEqual(shots.React);
}

/** An element's accessible name, by the ways the modules name theirs. */
export function nameOf(element: Element): string {
  const by = element.getAttribute("aria-labelledby");
  if (by)
    return by
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ")
      .trim();
  const label = element.getAttribute("aria-label");
  if (label) return label;
  const field = element as HTMLInputElement;
  if (field.labels?.length) return field.labels[0].textContent!.trim();
  return element.textContent!.trim();
}

const ROLES: Record<string, string> = {
  button: 'button:not([role]), [role="button"]',
  combobox: '[role="combobox"]',
  group: '[role="group"]',
  input: "input",
  listbox: '[role="listbox"]',
  option: '[role="option"]',
  radio: '[role="radio"]',
  radiogroup: '[role="radiogroup"]',
  status: '[role="status"]',
  switch: '[role="switch"]',
};

/** The elements of a role (or every `input`), with that name when given. */
export const all = <T extends HTMLElement = HTMLElement>(
  role: string,
  name?: string | RegExp,
  within: ParentNode = document,
) =>
  [...within.querySelectorAll<T>(ROLES[role])].filter(
    (element) =>
      name === undefined ||
      (typeof name === "string"
        ? nameOf(element) === name
        : name.test(nameOf(element))),
  );

/** The one element of a role with that name: none, or two, is an error. */
export function one<T extends HTMLElement = HTMLElement>(
  role: string,
  name?: string | RegExp,
  within: ParentNode = document,
): T {
  const found = all<T>(role, name, within);
  if (found.length !== 1)
    throw new Error(`${found.length} ${role}s named ${name}, not one`);
  return found[0];
}

export const input = (name: string | RegExp) =>
  one<HTMLInputElement>("input", name);

/** What an element is described by, in words. */
export const describedBy = (element: Element) =>
  (element.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ")
    .trim();

/** The elements whose own words are these. */
export const withText = (
  words: string | RegExp,
  within: ParentNode = document,
) =>
  [...within.querySelectorAll<HTMLElement>("*")].filter((element) => {
    const own = [...element.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent)
      .join("")
      .trim();
    return typeof words === "string" ? own === words : words.test(own);
  });

/** The page's tab stops, in order, as Tab reaches them. */
export const tabStops = () =>
  [
    ...document.body.querySelectorAll<HTMLElement>(
      "a[href], button, input, select, textarea, [tabindex]",
    ),
  ].filter(
    (element) =>
      element.tabIndex >= 0 &&
      !(element as HTMLButtonElement).disabled &&
      !element.closest('[aria-hidden="true"]') &&
      !element.hasAttribute("data-radix-focus-guard"),
  );

/**
 * A key pressed where focus is, as a keyboard presses it: Enter and Space on
 * a button click it, unless its keydown is taken.
 */
export function keyboard(name: string, init: KeyboardEventInit = {}) {
  const target = document.activeElement ?? document.body;
  const event = new KeyboardEvent("keydown", {
    key: name,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  target.dispatchEvent(event);
  if (
    !event.defaultPrevented &&
    (name === "Enter" || name === " ") &&
    target instanceof HTMLButtonElement
  )
    target.click();
  return event;
}
