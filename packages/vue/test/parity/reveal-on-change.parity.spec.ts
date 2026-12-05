// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useRevealOnChange as useReactReveal } from "@kozmos-ds/react";
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  reactive,
  type App,
} from "vue";
import {
  useRevealOnChange,
  type UseRevealOnChangeOptions,
} from "../../src/components/shared/useRevealOnChange";

/**
 * Vue's `useRevealOnChange` held to React's hook: each scenario is a list of
 * steps — new inputs, or time passing — run on a part using React's hook and
 * on one using Vue's composable, with what each shows after every step
 * compared. Each scenario also states what React shows, so the two cannot
 * agree on something wrong.
 */
interface Inputs extends UseRevealOnChangeOptions {
  value: unknown;
}
type Step = { set: Partial<Inputs> } | { wait: number };

let reactRoot: Root | undefined;
let vueApp: App | undefined;
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  act(() => reactRoot?.unmount());
  vueApp?.unmount();
  reactRoot = vueApp = undefined;
  document.body.innerHTML = "";
  vi.useRealTimers();
});

const host = () => document.body.appendChild(document.createElement("div"));
const shown = (element: Element) =>
  element.querySelector("span")!.getAttribute("data-revealed") === "true";

function ReactPart({ value, ...options }: Inputs) {
  const revealed = useReactReveal(value, options);
  return React.createElement("span", { "data-revealed": String(revealed) });
}

async function runReact(start: Inputs, steps: Step[]) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const element = host();
  reactRoot = createRoot(element);
  let inputs = { ...start };
  await act(async () =>
    reactRoot!.render(React.createElement(ReactPart, inputs)),
  );
  const seen = [shown(element)];
  for (const step of steps) {
    if ("set" in step) {
      inputs = { ...inputs, ...step.set };
      await act(async () =>
        reactRoot!.render(React.createElement(ReactPart, inputs)),
      );
    } else await act(async () => vi.advanceTimersByTime(step.wait));
    seen.push(shown(element));
  }
  act(() => reactRoot!.unmount());
  reactRoot = undefined;
  vi.useRealTimers();
  return seen;
}

async function runVue(start: Inputs, steps: Step[]) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const element = host();
  const inputs = reactive<Inputs>({ ...start });
  const VuePart = defineComponent({
    setup() {
      const revealed = useRevealOnChange(
        () => inputs.value,
        () => ({
          duration: inputs.duration,
          delay: inputs.delay,
          enabled: inputs.enabled,
        }),
      );
      return () => h("span", { "data-revealed": String(revealed.value) });
    },
  });
  vueApp = createApp(VuePart);
  vueApp.mount(element);
  await nextTick();
  const seen = [shown(element)];
  for (const step of steps) {
    if ("set" in step) Object.assign(inputs, step.set);
    else vi.advanceTimersByTime(step.wait);
    await nextTick();
    seen.push(shown(element));
  }
  vueApp.unmount();
  vueApp = undefined;
  vi.useRealTimers();
  return seen;
}

const scenarios: [string, Inputs, Step[], boolean[]][] = [
  [
    "never reveals the first value",
    { value: "a" },
    [{ wait: 5000 }],
    [false, false],
  ],
  [
    "reveals a change for the default 2500 ms",
    { value: "a" },
    [{ set: { value: "b" } }, { wait: 0 }, { wait: 2499 }, { wait: 1 }],
    [false, false, true, true, false],
  ],
  [
    "waits the delay before revealing",
    { value: 1, delay: 500, duration: 1000 },
    [
      { set: { value: 2 } },
      { wait: 499 },
      { wait: 1 },
      { wait: 999 },
      { wait: 1 },
    ],
    [false, false, false, true, true, false],
  ],
  [
    "starts again on a change while open, staying open through the new delay",
    { value: "a", delay: 100, duration: 1000 },
    [
      { set: { value: "b" } },
      { wait: 100 },
      { wait: 800 },
      { set: { value: "c" } },
      { wait: 100 },
      { wait: 999 },
      { wait: 1 },
    ],
    [false, false, true, true, true, true, true, false],
  ],
  [
    "keeps the timing a window opened with",
    { value: "a", duration: 1000 },
    [
      { set: { value: "b" } },
      { wait: 0 },
      { set: { duration: 5000 } },
      { wait: 1000 },
      { set: { value: "c" } },
      { wait: 0 },
      { wait: 4999 },
      { wait: 1 },
    ],
    [false, false, true, true, false, false, true, true, false],
  ],
  [
    "closes an open reveal when disabled, and reveals nothing while disabled",
    { value: "a" },
    [
      { set: { value: "b" } },
      { wait: 0 },
      { set: { enabled: false } },
      { set: { value: "c" } },
      { wait: 3000 },
      { set: { enabled: true } },
      { wait: 3000 },
    ],
    [false, false, true, false, false, false, false, false],
  ],
  [
    "stops a pending reveal when disabled",
    { value: "a", delay: 1000 },
    [
      { set: { value: "b" } },
      { wait: 500 },
      { set: { enabled: false } },
      { wait: 2000 },
    ],
    [false, false, false, false, false],
  ],
  [
    "compares with Object.is: NaN to NaN is no change, 0 to -0 is one",
    { value: Number.NaN },
    [
      { set: { value: Number.NaN } },
      { wait: 0 },
      { set: { value: 0 } },
      { wait: 0 },
      { set: { value: -0 } },
      { wait: 0 },
    ],
    [false, false, false, false, true, true, true],
  ],
];

describe("useRevealOnChange in Vue, as React's", () => {
  it.each(scenarios)("%s", async (_name, start, steps, expected) => {
    const react = await runReact(start, steps);
    expect(react).toEqual(expected);
    expect(await runVue(start, steps)).toEqual(react);
  });

  it("stops its timers when the part unmounts", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const inputs = reactive<Inputs>({ value: "a" });
    vueApp = createApp(
      defineComponent({
        setup() {
          useRevealOnChange(() => inputs.value);
          return () => h("span");
        },
      }),
    );
    vueApp.mount(host());
    inputs.value = "b";
    await nextTick();
    expect(vi.getTimerCount()).toBe(1);
    vueApp.unmount();
    vueApp = undefined;
    expect(vi.getTimerCount()).toBe(0);
  });
});
