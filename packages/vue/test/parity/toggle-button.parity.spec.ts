// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { Bold01 as ReactBold } from "@kozmos-ds/icons";
import { Bold01 as VueBold } from "@kozmos-ds/icons/vue";
import { h, ref, type VNode } from "vue";
import {
  KozmosThemeProvider,
  KozmosToggleButton,
  KozmosTooltip,
  KozmosTooltipContent,
  KozmosTooltipProvider,
  KozmosTooltipTrigger,
} from "../../src/index";
import {
  body,
  button,
  e,
  focused,
  mountReact,
  mountVue,
  press,
  read,
  settle,
  useOverlayPage,
} from "./overlays";
import { renderBoth } from "./render";
import type { KozmosAnalyticsEvent } from "../../src/theme/injection";

/**
 * ToggleButton, whose stories draw the bold mark as its label, drawn in
 * both from one description: Default, On and InTooltip (GAP-261: pressed
 * under a tooltip's trigger, its fill read from aria-pressed); each variant
 * and size, disabled, an app's class and attributes, and mixed (decision
 * 190) with its reset. Mounted: a press toggles it, telling v-model:pressed
 * what onPressedChange hears and reporting `toggle_pressed`; a controlled
 * one waits for its owner; a prevented click does nothing; a mixed one
 * turns pressed; the reset gives the toggle focus and asks to be mixed.
 */
type Props = Record<string, unknown>;
const asVue = ({ className, ...rest }: Props = {}) => ({
  ...rest,
  ...(className === undefined ? {} : { class: className }),
});

const reactToggle = (props: Props) =>
  e(KozmosReact.ToggleButton, props, e(ReactBold, { className: "h-4 w-4" }));
const vueToggle = (props: Props) =>
  h(KozmosToggleButton, asVue(props), () => h(VueBold, { class: "h-4 w-4" }));

const serverBoth = async (props: Props) => {
  const { react, vue } = await renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [
      {
        react: () => reactToggle(props),
        vue: { render: () => vueToggle(props) },
      },
    ],
  });
  return { react, vue };
};

useOverlayPage();

describe("KozmosToggleButton draws what React's ToggleButton draws", () => {
  it.each<[string, Props]>([
    ["Default", { "aria-label": "Toggle bold" }],
    ["On", { "aria-label": "Toggle bold", defaultPressed: true }],
    [
      "outline, small",
      { "aria-label": "Bold", variant: "outline", size: "sm" },
    ],
    ["large, pressed", { "aria-label": "Bold", size: "lg", pressed: true }],
    ["disabled", { "aria-label": "Bold", disabled: true }],
    [
      "an app's class and attributes",
      {
        "aria-label": "Bold",
        className: "w-12",
        "data-parity": "toggle",
        id: "bold",
      },
    ],
    ["mixed", { "aria-label": "Bold", mixed: true }],
    [
      "with a reset, not mixed",
      {
        "aria-label": "Bold",
        onResetMixed: () => {},
        resetMixedLabel: "Back to several",
      },
    ],
    [
      "with a reset, disabled",
      { "aria-label": "Bold", onResetMixed: () => {}, disabled: true },
    ],
  ])("%s: on a server, as React's", async (_name, props) => {
    const { react, vue } = await serverBoth(props);
    expect(react).toContain("aria-pressed");
    expect(vue).toBe(react);
  });

  it("InTooltip: pressed under a tooltip's trigger, drawn as React's, closed and open", async () => {
    const tree = (open?: boolean) => ({
      react: e(
        KozmosReact.TooltipProvider,
        null,
        e(
          KozmosReact.Tooltip,
          open ? { open } : null,
          e(
            KozmosReact.TooltipTrigger,
            { asChild: true },
            reactToggle({ "aria-label": "Toggle bold", defaultPressed: true }),
          ),
          e(KozmosReact.TooltipContent, null, "Bold"),
        ),
      ),
      vue: () =>
        h(KozmosTooltipProvider, null, () =>
          h(KozmosTooltip, open ? { open } : null, () => [
            h(KozmosTooltipTrigger, { asChild: true }, () =>
              vueToggle({ "aria-label": "Toggle bold", defaultPressed: true }),
            ),
            h(KozmosTooltipContent, null, () => "Bold"),
          ]),
        ),
    });
    for (const open of [undefined, true]) {
      const { react, vue } = tree(open);
      const reactPage = await mountReact(react);
      const vuePage = await mountVue(vue as () => VNode);
      expect(vuePage).toBe(reactPage);
      // The trigger's state is the tooltip's; pressed is aria-pressed.
      expect(reactPage).toContain('aria-pressed="true"');
    }
  });

  it("a press toggles it, telling v-model:pressed and reporting toggle_pressed, as React's", async () => {
    const heard = { react: [] as boolean[], vue: [] as boolean[] };
    const events = {
      react: [] as KozmosAnalyticsEvent[],
      vue: [] as KozmosAnalyticsEvent[],
    };
    const pages = { react: [] as string[], vue: [] as string[] };
    await mountReact(
      reactToggle({
        "aria-label": "Bold",
        onPressedChange: (next: boolean) => heard.react.push(next),
      }),
      events.react,
    );
    for (let i = 0; i < 2; i++) {
      await act(() => press(button("Bold")!));
      await settle();
      pages.react.push(body());
    }
    await mountVue(
      () =>
        h(
          KozmosToggleButton,
          {
            "aria-label": "Bold",
            "onUpdate:pressed": (next: boolean) => heard.vue.push(next),
          },
          () => h(VueBold, { class: "h-4 w-4" }),
        ),
      events.vue,
    );
    for (let i = 0; i < 2; i++) {
      await press(button("Bold")!);
      await settle();
      pages.vue.push(body());
    }
    expect(heard.react).toEqual([true, false]);
    expect(heard.vue).toEqual(heard.react);
    expect(pages.vue).toEqual(pages.react);
    expect(read(events.react).map((event) => event.properties)).toEqual([
      { pressed: true },
      { pressed: false },
    ]);
    expect(read(events.vue)).toEqual(read(events.react));
  });

  it("controlled, it waits for its owner; a prevented click does nothing", async () => {
    const seen = { react: [] as string[], vue: [] as string[] };
    await mountReact(reactToggle({ "aria-label": "Bold", pressed: false }));
    await act(() => press(button("Bold")!));
    seen.react.push(button("Bold")!.getAttribute("aria-pressed")!);
    await mountReact(
      reactToggle({
        "aria-label": "Bold",
        onClick: (event: React.MouseEvent) => event.preventDefault(),
      }),
    );
    await act(() => press(button("Bold")!));
    seen.react.push(button("Bold")!.getAttribute("aria-pressed")!);
    await mountVue(() => vueToggle({ "aria-label": "Bold", pressed: false }));
    await press(button("Bold")!);
    await settle();
    seen.vue.push(button("Bold")!.getAttribute("aria-pressed")!);
    await mountVue(() =>
      vueToggle({
        "aria-label": "Bold",
        onClick: (event: MouseEvent) => event.preventDefault(),
      }),
    );
    await press(button("Bold")!);
    await settle();
    seen.vue.push(button("Bold")!.getAttribute("aria-pressed")!);
    expect(seen.react).toEqual(["false", "false"]);
    expect(seen.vue).toEqual(seen.react);
  });

  it("mixed, a press turns it pressed; the reset gives the toggle focus and asks to be mixed again", async () => {
    const run = async (side: "react" | "vue") => {
      const heard: string[] = [];
      const pages: string[] = [];
      const mixed = ref(true);
      function ReactMixed() {
        const [isMixed, setMixed] = React.useState(true);
        return reactToggle({
          "aria-label": "Bold",
          mixed: isMixed,
          onPressedChange: (next: boolean) => {
            heard.push(`pressed ${next}`);
            setMixed(false);
          },
          onResetMixed: () => {
            heard.push("reset");
            setMixed(true);
          },
        });
      }
      const vueMixed = () =>
        h(
          KozmosToggleButton,
          {
            "aria-label": "Bold",
            mixed: mixed.value,
            "onUpdate:pressed": (next: boolean) => {
              heard.push(`pressed ${next}`);
              mixed.value = false;
            },
            onResetMixed: () => {
              heard.push("reset");
              mixed.value = true;
            },
          },
          () => h(VueBold, { class: "h-4 w-4" }),
        );
      if (side === "react") await mountReact(e(ReactMixed));
      else await mountVue(vueMixed);
      pages.push(body());
      const steps = [
        () => press(button("Bold")!),
        () => press(button("Reset to multiple values")!),
      ];
      for (const step of steps) {
        if (side === "react") await act(step);
        else await step();
        await settle();
        pages.push(body(), focused());
      }
      return { heard, pages };
    };
    const react = await run("react");
    const vue = await run("vue");
    expect(react.heard).toEqual(["pressed true", "reset"]);
    expect(react.pages.at(-1)).toBe("Bold");
    expect(vue).toEqual(react);
  });
});
