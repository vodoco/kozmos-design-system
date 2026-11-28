// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as KozmosReact from "@kozmos-ds/react";
import { createApp, h, nextTick, type App, type Component } from "vue";
import * as ReactStories from "../../../react/src/components/Stepper/Stepper.stories";
import * as VueStories from "../../src/components/Stepper/Stepper.stories";
import { KozmosStepper, KozmosThemeProvider } from "../../src/index";
import { normalizeHtml } from "./normalize-html";
import { renderBoth, type Drawn } from "./render";

/**
 * React's Stepper stories draw the part with arrays and functions the
 * stories reader cannot read: each is drawn here in both, in a server
 * render. Then the edges React's tests cover (Stepper.test.tsx): the step
 * before the first, every step done, past the end and not a number; the
 * dots with no steps, at either end, a template and a function for the
 * position; an app's class and attributes in both variants. Then, mounted:
 * the interactive stories' Previous, Back and Next, step after step.
 */
const steps = ["Details", "Shipping", "Payment", "Confirmation"];
const tour = [
  "Choose a floor",
  "Draw a room",
  "Name it",
  "Check the route",
  "Publish",
];

const stepper = (
  props: Record<string, unknown>,
  ...children: string[]
): Drawn => {
  const { className, ...rest } = props;
  return {
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [
      {
        react: KozmosReact.Stepper,
        vue: KozmosStepper,
        props,
        vueProps:
          className === undefined ? rest : { ...rest, class: className },
        children,
      },
    ],
  };
};

describe("KozmosStepper draws React's Stepper stories", () => {
  it.each([
    [
      "Default",
      { steps: ["Step 1", "Step 2", "Step 3", "Step 4"], currentStep: 1 },
    ],
    ["Interactive, at its first step", { steps, currentStep: 0 }],
    ["Dots", { variant: "dots", steps: tour, currentStep: 1 }],
    [
      "DotsInteractive, at its first step",
      {
        variant: "dots",
        steps: tour,
        currentStep: 0,
        positionLabel: (step: number, count: number) =>
          `Step ${step} of ${count} of the tour`,
      },
    ],
  ])("%s", async (_name, props) => {
    const { react, vue } = await renderBoth(stepper(props));
    expect(react).toContain("aria-current");
    expect(vue).toBe(react);
  });
});

describe("KozmosStepper draws what React's Stepper draws", () => {
  it.each([
    ["numbered, before the first", { steps, currentStep: -1 }],
    ["numbered, every step done", { steps, currentStep: 4 }],
    ["numbered, past the end", { steps, currentStep: 9 }],
    ["numbered, not a number", { steps, currentStep: Number.NaN }],
    ["numbered, no steps", { steps: [], currentStep: 0 }],
    ["numbered, one step", { steps: ["Only"], currentStep: 0 }],
    [
      "numbered, an app's class and attributes",
      {
        steps,
        currentStep: 2,
        className: "kozmos-parity w-auto",
        id: "checkout",
        "aria-label": "Checkout",
        "data-parity": "stepper",
      },
    ],
    ["dots, every step done", { variant: "dots", steps: tour, currentStep: 5 }],
    [
      "dots, before the first",
      { variant: "dots", steps: tour, currentStep: -3 },
    ],
    [
      "dots, not a number",
      { variant: "dots", steps: tour, currentStep: Number.NaN },
    ],
    ["dots, a fraction", { variant: "dots", steps: tour, currentStep: 1.5 }],
    [
      "dots, a template",
      {
        variant: "dots",
        steps: tour,
        currentStep: 2,
        positionLabel: "{step}/{count}: {step}",
      },
    ],
    [
      "dots, an app's class and attributes, its name over the position",
      {
        variant: "dots",
        steps: tour,
        currentStep: 2,
        className: "kozmos-parity",
        id: "tour",
        "aria-label": "Tour",
      },
    ],
  ])("%s", async (_name, props) => {
    const { react, vue } = await renderBoth(stepper(props), {
      keepIds: ["checkout", "tour"],
    });
    expect(vue).toBe(react);
  });

  it("dots with no steps: the root alone, with what it is given", async () => {
    for (const children of [[], ["No tour yet"]]) {
      const { react, vue } = await renderBoth(
        stepper({ variant: "dots", steps: [], currentStep: 0 }, ...children),
      );
      expect(react).toContain("kozmos-stepper-dots");
      expect(vue).toBe(react);
    }
  });
});

describe("KozmosStepper, mounted, as React's", () => {
  let reactRoot: Root | undefined;
  let vueApp: App | undefined;
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  afterEach(() => {
    act(() => reactRoot?.unmount());
    vueApp?.unmount();
    reactRoot = undefined;
    vueApp = undefined;
    document.body.replaceChildren();
  });
  const press = (host: HTMLElement, name: string) =>
    [...host.querySelectorAll("button")]
      .find((button) => button.textContent === name)!
      .click();

  type Render = { render: (...args: never[]) => unknown };
  it.each([
    ["Interactive", ["Next", "Next", "Next", "Next", "Previous", "Previous"]],
    ["DotsInteractive", ["Next", "Next", "Back", "Next", "Next", "Next"]],
  ] as const)(
    "%s: each press moves the step, as React's",
    async (name, presses) => {
      const reactStory = (ReactStories as unknown as Record<string, Render>)[
        name
      ];
      const vueStory = (VueStories as unknown as Record<string, Render>)[name];
      const reactHost = document.body.appendChild(
        document.createElement("div"),
      );
      const Story = () => reactStory.render() as React.ReactElement;
      reactRoot = createRoot(reactHost);
      await act(async () =>
        reactRoot!.render(
          React.createElement(
            KozmosReact.ThemeProvider,
            null,
            React.createElement(Story),
          ),
        ),
      );
      const vueHost = document.body.appendChild(document.createElement("div"));
      const component = vueStory.render() as Component;
      vueApp = createApp({
        render: () => h(KozmosThemeProvider, null, () => h(component)),
      });
      vueApp.mount(vueHost);
      await nextTick();
      const drawn = (host: HTMLElement) => normalizeHtml(host.innerHTML);
      expect(drawn(vueHost)).toBe(drawn(reactHost));
      for (const button of presses) {
        await act(async () => press(reactHost, button));
        press(vueHost, button);
        await nextTick();
        expect(drawn(vueHost)).toBe(drawn(reactHost));
      }
      expect(reactHost.querySelector("[aria-current=step]")).not.toBeNull();
    },
  );
});
