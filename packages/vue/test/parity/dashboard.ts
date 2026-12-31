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
  /**
   * React's node props, which are Vue's slots (PropertyField's `info`):
   * words, or `Inside` where each framework draws its own part there.
   */
  nodes?: string[];
  /** A prop whose value holds each framework's own parts (an item's icon). */
  values?: Record<
    string,
    { react: (value: never) => unknown; vue: (value: never) => unknown }
  >;
  /** The document read alike where each framework makes an id of its own. */
  read?: (html: string) => string;
}

/** React's names for a controlled pair, and its class, as Vue's contract has them. */
const VUE_NAMES: Record<string, string> = {
  value: "modelValue",
  onValueChange: "onUpdate:modelValue",
  onChange: "onUpdate:modelValue",
  onOpenChange: "onUpdate:open",
  className: "class",
};

/** React's props as Vue says them: the contract's names (`v-model`, slots). */
export function asVue(props: Props, pair: Partial<Pair> = {}) {
  const said: Props = {};
  const slots: Record<string, () => VNode | VNode[] | string> = {};
  for (const [name, value] of Object.entries(props))
    if (pair.nodes?.includes(name))
      slots[name] =
        typeof value === "object" ? (value as Inside).vue : () => String(value);
    else
      said[VUE_NAMES[name] ?? name] =
        pair.values?.[name]?.vue(value as never) ?? value;
  return { props: said, slots };
}

/** React's props with each node and each value as React holds it. */
function asReact(props: Props, pair: Pair) {
  const said: Props = {};
  for (const [name, value] of Object.entries(props))
    said[name] =
      pair.nodes?.includes(name) && typeof value === "object"
        ? (value as Inside).react()
        : (pair.values?.[name]?.react(value as never) ?? value);
  return said;
}

/** A stories file, React's or Vue's, as Storybook reads it. */
export type Stories = Record<string, unknown> & { default: Story };
interface Story {
  args?: Props;
  render?: (args: Props, context: never) => unknown;
}

/**
 * A story as each Storybook draws it, less its decorators, to draw in both.
 * One that is its args alone is drawn with the pair's part, the built one,
 * as the page's provider is: a popup finds its portal by that provider.
 */
export function storyIn(
  pair: Pair,
  react: Stories,
  vue: Stories,
  name: string,
) {
  const [ofReact, ofVue] = [react, vue].map((module) => {
    const story = module[name] as Story;
    return {
      args: { ...module.default.args, ...story.args },
      render: story.render ?? module.default.render,
    };
  });
  const Drawn = () =>
    (ofReact.render?.(ofReact.args, {} as never) ??
      e(pair.react, ofReact.args)) as React.ReactElement;
  return {
    args: { react: ofReact.args, vue: ofVue.args },
    react: () => e(Drawn),
    vue: () => h(ofVue.render!(ofVue.args, {} as never) as Component),
  };
}

/** The names of a stories file's stories. */
export const storyNames = (module: Stories) =>
  Object.keys(module).filter((name) => name !== "default");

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
  const shot = () => void shots.push(pair.read?.(body()) ?? body());
  return {
    side,
    async mount(first = {}, inside, around) {
      if (side === "React") {
        const Host = () => {
          const [props, set] = React.useState(first);
          setProps = (next) => act(() => set(next));
          const part = e(
            pair.react,
            asReact(props, pair),
            ...(inside ? [inside.react()] : []),
          );
          return around ? e(around.tag, around.props ?? null, part) : part;
        };
        await mountReact(() => e(Host));
      } else {
        const props = shallowRef(first);
        setProps = (next) => void (props.value = next);
        await mountVue(() => {
          const said = asVue(props.value, pair);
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
  application: '[role="application"]',
  button: 'button:not([role]), [role="button"]',
  combobox: '[role="combobox"]',
  dialog: '[role="dialog"]',
  group: '[role="group"]',
  input: "input",
  listbox: '[role="listbox"]',
  listitem: "li",
  menuitem: '[role="menuitem"]',
  menuitemcheckbox: '[role="menuitemcheckbox"]',
  option: '[role="option"]',
  radio: '[role="radio"]',
  radiogroup: '[role="radiogroup"]',
  separator: '[role="separator"]',
  slider: '[role="slider"]',
  status: '[role="status"]',
  switch: '[role="switch"]',
  tab: '[role="tab"]',
  toolbar: '[role="toolbar"]',
  tooltip: '[role="tooltip"]',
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
