// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref } from "vue";
import * as React from "react";
import {
  KozmosButton,
  KozmosInactivityPrompt,
  KozmosStack,
  KozmosText,
  KozmosThemeProvider,
} from "../../src/index";
import {
  button,
  e,
  focused,
  key,
  press,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { stepsBoth } from "./steps-both";

/**
 * InactivityPrompt in both (decision 354): a screen left alone asks, and each
 * answer is heard and closes it. Its waits are short here. The minute and the
 * twenty seconds are React's own unit tests', over the recipe both read.
 */
useOverlayPage();

type Props = Record<string, unknown>;

const minutes = (seconds: number) =>
  `This route closes in ${Math.ceil(seconds / 60)} minutes.`;

/** The stories' screen: left alone from the button's press on, or at once. */
const screen = (left: boolean, given: Props) => ({
  react: (hear: (what: string) => void) =>
    function Tree() {
      const [alone, setAlone] = React.useState(left);
      const say = (what: string) => {
        hear(what);
        setAlone(false);
      };
      return e(
        KozmosReact.ThemeProvider,
        null,
        e(
          KozmosReact.Stack,
          { gap: 4, align: "start" },
          e(KozmosReact.Text, null, "Touch nothing."),
          e(
            KozmosReact.Button,
            { variant: "outline", onClick: () => setAlone(true) },
            "Leave the screen alone",
          ),
          e(KozmosReact.InactivityPrompt, {
            ...given,
            enabled: alone,
            onKeep: () => say("keep"),
            onStartOver: (reason: string) => say(`start over: ${reason}`),
          }),
        ),
      );
    },
  vue: (hear: (what: string) => void) => {
    const alone = ref(left);
    const say = (what: string) => {
      hear(what);
      alone.value = false;
    };
    return () =>
      h(KozmosThemeProvider, null, () =>
        h(KozmosStack, { gap: 4, align: "start" }, () => [
          h(KozmosText, () => "Touch nothing."),
          h(
            KozmosButton,
            { variant: "outline", onClick: () => (alone.value = true) },
            () => "Leave the screen alone",
          ),
          h(KozmosInactivityPrompt, {
            ...given,
            enabled: alone.value,
            onKeep: () => say("keep"),
            onStartOver: (reason: string) => say(`start over: ${reason}`),
          }),
        ]),
      );
  },
});

const ask = () => press(button("Leave the screen alone")!);
const later = (seconds: number) =>
  new Promise((resolve) => setTimeout(resolve, seconds * 1000));
const seconds = () =>
  Number(
    document
      .querySelector("[role=dialog]")!
      .textContent!.match(/in (\d+) seconds/)![1],
  );

describe("KozmosInactivityPrompt is React's InactivityPrompt", () => {
  it(
    "Default: asks, and hears the button, Escape and the other button",
    async () => {
      const focus: (string | null)[] = [];
      const look = () => void focus.push(focused());
      const { react, vue } = await stepsBoth({
        ...screen(false, { after: 0.02 }),
        steps: [
          ask,
          look,
          () => press(button("Continue")!),
          look,
          ask,
          () => key(document.activeElement!, "Escape"),
          look,
          ask,
          () => press(button("Start over")!),
          look,
        ],
      });
      expect(vue).toEqual(react);
      expect(vue.heard).toEqual(["keep", "keep", "start over: pressed"]);
      expect(vue.drawn[0]).not.toContain("Still there?");
      expect(vue.drawn[1]).toContain("Still there?");
      expect(vue.drawn[1]).toContain("Starting over in 20 seconds.");
      expect(vue.drawn[3]).not.toContain("Still there?");
      // On the button that keeps the screen; then back where it was, unless
      // the screen starts over.
      expect(focus.slice(4)).toEqual(focus.slice(0, 4));
      expect(focus[0]).toContain("Continue");
      expect(focus[1]).toContain("Leave the screen alone");
      expect(focus[2]).toBe(focus[1]);
      expect(focus[3]).not.toContain("Leave the screen alone");
    },
    STEPS_TIMEOUT,
  );

  it(
    "OnARoute: asks in the app's words, and starts over when nobody answers",
    async () => {
      const own = {
        after: 0,
        description: minutes,
        title: "Still on your way?",
        keepLabel: "Keep this route",
        startOverLabel: "Close it",
      };
      const { react, vue } = await stepsBoth({
        ...screen(true, { ...own, countdown: 300 }),
        steps: [() => press(button("Close it")!)],
      });
      expect(vue).toEqual(react);
      expect(vue.drawn[0]).toContain("This route closes in 5 minutes.");
      expect(vue.drawn[0]).toContain("Still on your way?");
      expect(vue.drawn[0]).toContain("Keep this route");

      const left = await stepsBoth({
        ...screen(true, { ...own, countdown: 1 }),
        steps: [() => later(1)],
      });
      expect(left.vue).toEqual(left.react);
      expect(left.vue.heard).toEqual(["start over: timeout"]);
      expect(left.vue.drawn[1]).not.toContain("Still on your way?");
    },
    STEPS_TIMEOUT,
  );

  it(
    "counts the seconds down in its words, and a turned-off one never asks",
    async () => {
      const shown: number[] = [];
      const { react, vue } = await stepsBoth({
        ...screen(true, { after: 0, countdown: 20 }),
        steps: [
          () => later(1.1),
          () => void shown.push(seconds()),
          () => later(1.1),
          () => void shown.push(seconds()),
        ],
      });
      expect(vue.heard).toEqual(react.heard);
      // React's two, then Vue's. A busy machine may be a second late.
      for (const [first, second] of [shown.slice(0, 2), shown.slice(2)]) {
        expect(first).toBeLessThan(20);
        expect(second).toBeLessThan(first);
      }

      const off = await stepsBoth({
        ...screen(false, { after: 0 }),
        steps: [() => later(0.1)],
      });
      expect(off.vue).toEqual(off.react);
      expect(off.vue.drawn[1]).not.toContain("Still there?");
    },
    STEPS_TIMEOUT,
  );
});
