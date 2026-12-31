import * as React from "react";
import { act } from "react";
import { nextTick, shallowRef, type VNode } from "vue";
import { mountReact, mountVue, unmountAll } from "./overlays";

/**
 * One tree drawn from an app's props, mounted in either framework and given
 * new props as the app changes, for a spec that runs React's own tests in
 * both (the assistant's: SDK S8). `describe.each(FRAMEWORKS)` runs a test in
 * React, whose answer it states, then in Vue.
 */
export const FRAMEWORKS = ["React", "Vue"] as const;
export type Framework = (typeof FRAMEWORKS)[number];

export interface Each<P> {
  /** The app's change, drawn, and what observes the page told of it. */
  set: (next: Partial<P>) => Promise<void>;
  /** Anything a visitor does, with what it changes drawn. */
  act: (step: () => void) => Promise<void>;
  /** The tree out of the page. */
  unmount: () => Promise<void>;
}

/** Vue's own turn of the queue, then what a MutationObserver reports. */
const drawn = async () => {
  await nextTick();
  await nextTick();
};

export async function mountIn<P extends object>(
  framework: Framework,
  draw: {
    react: (props: P) => React.ReactElement;
    vue: (props: P) => VNode | VNode[];
  },
  initial: P,
): Promise<Each<P>> {
  if (framework === "React") {
    let set: (next: Partial<P>) => void = () => {};
    let gone: () => void = () => {};
    function App() {
      const [props, setProps] = React.useState(initial);
      const [there, setThere] = React.useState(true);
      set = (next) => setProps((now) => ({ ...now, ...next }));
      gone = () => setThere(false);
      return there ? draw.react(props) : null;
    }
    await mountReact(React.createElement(App));
    const run = (step: () => void) =>
      act(async () => {
        step();
        await Promise.resolve();
      });
    return {
      set: (next) => run(() => set(next)),
      act: run,
      unmount: () => run(gone),
    };
  }
  const props = shallowRef(initial);
  const there = shallowRef(true);
  await mountVue(() => (there.value ? draw.vue(props.value) : []));
  const run = async (step: () => void) => {
    step();
    await drawn();
  };
  return {
    set: (next) =>
      run(() => {
        props.value = { ...props.value, ...next };
      }),
    act: run,
    unmount: () =>
      run(() => {
        there.value = false;
      }),
  };
}

export { unmountAll };
