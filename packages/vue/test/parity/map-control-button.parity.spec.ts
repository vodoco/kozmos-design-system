// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactIcons from "@kozmos-ds/icons";
import * as VueIcons from "@kozmos-ds/icons/vue";
import { h, ref } from "vue";
import { KozmosMapControlButton, KozmosThemeProvider } from "../../src/index";
import {
  e,
  mountReact,
  mountVue,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { slotted } from "./slotted";

/**
 * What the stories parity check cannot draw from its args, drawn in both:
 * every story of React's gives a JSX icon (Vue's `icon` slot), and its
 * RevealsOnChange and RevealsAfterWork draw a toggle of their own. Then
 * what React's tests cover (MapControlButton.test.tsx), on a server: the
 * name with its state and what the words leave out, each presentation,
 * placement and emphasis, the state alone, and the Button props it passes
 * on; and, mounted with the clock in the test's hands, `reveal-on-change`:
 * icon-only at rest, mounting no change, labelled for its duration after a
 * change, after its delay when it has one, and no change when `pressed`
 * only goes from unset to false.
 */
type Icon =
  | "InfoCircle"
  | "NavigationPointer01"
  | "NavigationPointerOff01"
  | "Accessibility";

const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const both = (...children: Drawn[]) => renderBoth(inTheme(...children));
const noop = () => {};

/** The control in both, its icon in Vue's `icon` slot. */
const control = (
  props: Record<string, unknown>,
  icon: Icon,
  iconProps: Record<string, unknown> = {},
) => {
  const { className, ...rest } = props;
  return slotted(
    KozmosReact.MapControlButton,
    KozmosMapControlButton,
    { onClick: noop, ...props },
    {
      icon: [
        { react: ReactIcons[icon], vue: VueIcons[icon], props: iconProps },
      ],
    },
    {
      onClick: noop,
      ...(className === undefined ? rest : { ...rest, class: className }),
    },
  );
};

useOverlayPage();

describe("KozmosMapControlButton draws what React's MapControlButton draws", () => {
  it.each<[string, Record<string, unknown>, Icon, Record<string, unknown>?]>([
    ["IconOnly", { label: "Map information" }, "InfoCircle"],
    [
      "LabelledState",
      {
        label: "Focus",
        presentation: "labelled",
        pressed: false,
        stateLabel: "Off",
      },
      "NavigationPointer01",
    ],
    [
      "StackedState",
      {
        label: "Focus",
        labelPlacement: "stacked",
        presentation: "labelled",
        pressed: true,
        stateLabel: "On",
      },
      "NavigationPointer01",
    ],
    [
      "StateAlone",
      {
        label: "Focus",
        labelPlacement: "stacked",
        presentation: "labelled",
        pressed: false,
        showLabel: false,
        stateLabel: "No Location",
      },
      "NavigationPointerOff01",
    ],
    [
      "FilledEmphasis",
      {
        emphasis: "filled",
        label: "Focus",
        presentation: "labelled",
        pressed: true,
        stateLabel: "On",
      },
      "NavigationPointer01",
    ],
    [
      "RevealsOnChange",
      {
        label: "Focus",
        labelPlacement: "stacked",
        revealOnChange: true,
        pressed: false,
        stateLabel: "Off",
      },
      "NavigationPointer01",
    ],
    [
      "RevealsAfterWork",
      {
        label: "Step-free",
        labelPlacement: "stacked",
        revealDelay: 1400,
        revealDuration: 3000,
        revealOnChange: true,
        pressed: false,
        stateLabel: "Off",
      },
      "Accessibility",
      { size: 24 },
    ],
  ])(
    "%s: draws what React's story draws",
    async (_name, props, icon, iconProps) => {
      const { react, vue } = await both(control(props, icon, iconProps));
      expect(react).toContain("kozmos-map-control");
      expect(vue).toBe(react);
    },
  );

  it.each<[string, Record<string, unknown>]>([
    [
      "what the words leave out, said after them",
      {
        label: "Focus",
        stateLabel: "On",
        stateDescription: "map turns with you",
        presentation: "labelled",
        pressed: true,
      },
    ],
    [
      "a label with no state, drawn though told not to",
      { label: "Focus", presentation: "labelled", showLabel: false },
    ],
    [
      "the Button props it passes on, an app's class and attributes",
      {
        label: "Zoom in",
        size: "lg",
        variant: "outline",
        emotion: "danger",
        isLoading: true,
        disabled: true,
        className: "m-2",
        "data-testid": "zoom",
      },
    ],
  ])("%s", async (_name, props) => {
    const { react, vue } = await both(control(props, "InfoCircle"));
    expect(vue).toBe(react);
  });
});

describe("KozmosMapControlButton reveals on a change as React's does", () => {
  afterEach(() => vi.useRealTimers());

  /**
   * Each side mounted with a state the test sets, then, with the clock in
   * the test's hands, the presentation and name read at each moment.
   */
  async function reveal(
    props: Record<string, unknown>,
    start: { pressed?: boolean; stateLabel: string },
    next: { pressed?: boolean; stateLabel: string },
    moments: number[],
  ) {
    const seen: string[][] = [];
    for (const side of ["react", "vue"] as const) {
      let set: (value: typeof start) => void = () => {};
      if (side === "react") {
        const Owner = () => {
          const [state, setState] = React.useState(start);
          set = setState;
          return e(KozmosReact.MapControlButton, {
            ...props,
            ...state,
            label: "Focus",
            icon: e(ReactIcons.NavigationPointer01),
            onClick: noop,
          } as never);
        };
        await mountReact(() => e(Owner));
      } else {
        const state = ref(start);
        set = (value) => (state.value = value);
        await mountVue(() =>
          h(
            KozmosMapControlButton,
            {
              ...props,
              ...state.value,
              label: "Focus",
              onClick: noop,
            } as never,
            { icon: () => [h(VueIcons.NavigationPointer01)] },
          ),
        );
      }
      vi.useFakeTimers();
      const read = () => {
        const control = document.querySelector("button.kozmos-map-control")!;
        return `${control.getAttribute("aria-label")} ${control.getAttribute("data-presentation")}`;
      };
      const marks = [read()];
      await act(async () => set(next));
      let at = 0;
      for (const moment of moments) {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(moment - at);
        });
        at = moment;
        marks.push(read());
      }
      vi.useRealTimers();
      seen.push(marks);
    }
    expect(seen[1]).toEqual(seen[0]);
    return seen[0];
  }

  it(
    "icon-only at rest, labelled for its duration after a change, then icon-only, still on",
    async () => {
      expect(
        await reveal(
          { revealOnChange: true },
          { stateLabel: "Off" },
          { pressed: true, stateLabel: "On" },
          [10, 2600],
        ),
      ).toEqual([
        "Focus, Off icon-only",
        "Focus, On labelled",
        "Focus, On icon-only",
      ]);
    },
    STEPS_TIMEOUT,
  );

  it(
    "after its delay, for its own duration",
    async () => {
      expect(
        await reveal(
          { revealOnChange: true, revealDelay: 1400, revealDuration: 3000 },
          { pressed: false, stateLabel: "Off" },
          { pressed: true, stateLabel: "On" },
          [10, 1410, 4300, 4410],
        ),
      ).toEqual([
        "Focus, Off icon-only",
        "Focus, On icon-only",
        "Focus, On labelled",
        "Focus, On labelled",
        "Focus, On icon-only",
      ]);
    },
    STEPS_TIMEOUT,
  );

  it(
    "no change when pressed only goes from unset to false",
    async () => {
      expect(
        await reveal(
          { revealOnChange: true },
          { stateLabel: "Off" },
          { pressed: false, stateLabel: "Off" },
          [10],
        ),
      ).toEqual(["Focus, Off icon-only", "Focus, Off icon-only"]);
    },
    STEPS_TIMEOUT,
  );
});
