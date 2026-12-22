// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactIcons from "@kozmos-ds/icons";
import * as VueIcons from "@kozmos-ds/icons/vue";
import { h, ref } from "vue";
import type { UserLocationState } from "@kozmos-ds/product-contracts";
import { KozmosMapControlsGroup, KozmosThemeProvider } from "../../src/index";
import type { KozmosAnalyticsEvent } from "../../src/theme/injection";
import {
  body,
  button,
  e,
  mountReact,
  mountVue,
  press,
  read,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";

/**
 * What the stories parity check cannot draw from its args, drawn in both:
 * React's LocationStates, SDKLocationControl and StepFreeDuringWayfinding
 * draw the group by hand. Then what React's tests cover
 * (MapControlsGroup.test.tsx), on a server: each control drawn only while
 * it is listened for (React's: while its callback is given), every location
 * state's mark and name, the product's own mark for a state (Vue's
 * `location-icons` a component or a VNode, React's a node: an exception),
 * the product's words, the compass turned to its bearing, and the
 * step-free control in the location control's place, with its own mark
 * (Vue's `step-free-icon` slot); and, mounted, each press heard as React's
 * callback, with its analytics, `v-model:step-free` hearing what
 * onStepFreeChange hears, and the location control's reveal, which the
 * step-free control arriving never sets off.
 */
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const both = (...children: Drawn[]) => renderBoth(inTheme(...children));
const noop = () => {};

/** The group in both: React's callbacks are Vue's listeners, by name. */
const group = (
  props: Record<string, unknown>,
  slots: Record<string, (Drawn | string)[]> = {},
  vueOnly: Record<string, unknown> = {},
) => {
  const { className, onStepFreeChange, ...rest } = props;
  return slotted(
    KozmosReact.MapControlsGroup,
    KozmosMapControlsGroup,
    props,
    slots,
    {
      ...rest,
      ...(className === undefined ? {} : { class: className }),
      ...(onStepFreeChange === undefined
        ? {}
        : { "onUpdate:stepFree": onStepFreeChange }),
      ...vueOnly,
    },
  );
};

const locationStates: [UserLocationState, string][] = [
  ["off", "Off"],
  ["locating", "Locating"],
  ["following", "On"],
  ["heading", "On"],
  ["heading-paused", "Off"],
  ["stale", "Last known"],
  ["permission-denied", "No access"],
  ["unavailable", "No Location"],
];

useOverlayPage();

describe("KozmosMapControlsGroup draws what React's MapControlsGroup draws", () => {
  it("LocationStates: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element(
        "div",
        { className: "flex flex-wrap items-start gap-4" },
        locationStates.map(([state, stateLabel]) =>
          group({
            label: `Map controls, ${state}`,
            locationLabel: "Focus",
            locationLabelPlacement: "stacked",
            locationPresentation: "labelled",
            locationState: state,
            locationStateLabel: stateLabel,
            onMyLocation: noop,
          }),
        ),
      ),
    );
    expect(react).toContain('data-location-state="heading-paused"');
    expect(vue).toBe(react);
  });

  it("SDKLocationControl: draws what React's story draws", async () => {
    const { react, vue } = await both(
      group({
        locationLabel: "Focus",
        locationLabelPlacement: "stacked",
        locationRevealOnChange: true,
        locationState: "off",
        locationStateLabel: "Off",
        onMyLocation: noop,
        onZoomIn: noop,
        onZoomOut: noop,
      }),
    );
    expect(vue).toBe(react);
  });

  it("StepFreeDuringWayfinding: draws what React's story draws", async () => {
    const { react, vue } = await both(
      group({
        locationLabelPlacement: "stacked",
        locationRevealOnChange: true,
        stepFree: false,
        onMyLocation: noop,
        onStepFreeChange: noop,
        onZoomIn: noop,
        onZoomOut: noop,
      }),
    );
    expect(react).toContain('aria-label="Step-free, Off"');
    expect(vue).toBe(react);
  });

  it.each<[string, Record<string, unknown>]>([
    ["nothing listened for: no controls", {}],
    ["zoom in alone", { onZoomIn: noop }],
    ["zoom out alone", { onZoomOut: noop }],
    [
      "the compass, turned to its bearing",
      { compassBearing: 32, onCompassReset: noop },
    ],
    [
      "every control, in the product's words, its own class and attributes",
      {
        label: "Kartensteuerung",
        zoomInLabel: "Vergrößern",
        zoomOutLabel: "Verkleinern",
        compassResetLabel: "Norden",
        locationLabel: "Fokus",
        locationState: "heading",
        locationStateLabel: "Ein",
        locationHeadingDescription: "Karte dreht sich mit",
        className: "m-2",
        "data-testid": "controls",
        onZoomIn: noop,
        onZoomOut: noop,
        onCompassReset: noop,
        onMyLocation: noop,
      },
    ],
    [
      "a paused heading, in the product's words",
      {
        locationLabel: "Fokus",
        locationState: "heading-paused",
        locationStateLabel: "Aus",
        locationHeadingPausedDescription:
          "Tippen, damit sich die Karte wieder mitdreht",
        onMyLocation: noop,
      },
    ],
    [
      "step-free on, in the product's words",
      {
        stepFree: true,
        stepFreeLabel: "Stufenlos",
        stepFreeOnLabel: "Ein",
        stepFreeOffLabel: "Aus",
        locationPresentation: "labelled",
        onStepFreeChange: noop,
      },
    ],
    ...locationStates.map(
      ([state, stateLabel]): [string, Record<string, unknown>] => [
        `the ${state} mark`,
        {
          locationLabel: "Focus",
          locationState: state,
          locationStateLabel: stateLabel,
          onMyLocation: noop,
        },
      ],
    ),
  ])("%s", async (_name, props) => {
    const { react, vue } = await both(group(props));
    expect(vue).toBe(react);
  });

  it.each<[string, unknown]>([
    ["a component", VueIcons.Compass01],
    ["a VNode", h(VueIcons.Compass01, { "data-testid": "own-heading" })],
  ])(
    "the product's own mark for a state, given as %s, the others the group's",
    async (_name, vueMark) => {
      const props = {
        locationLabel: "Focus",
        locationState: "heading",
        onMyLocation: noop,
      };
      const { react, vue } = await both(
        group(
          {
            ...props,
            locationIcons: {
              heading: e(ReactIcons.Compass01, {
                ...(typeof vueMark === "function"
                  ? {}
                  : { "data-testid": "own-heading" }),
              }),
            },
          },
          {},
          { locationIcons: { heading: vueMark } },
        ),
      );
      expect(vue).toBe(react);
    },
  );

  it("the product's own step-free mark", async () => {
    const { react, vue } = await both(
      group(
        { stepFree: false, onStepFreeChange: noop },
        { stepFreeIcon: [{ react: ReactIcons.Route, vue: VueIcons.Route }] },
      ),
    );
    expect(vue).toBe(react);
  });
});

describe("KozmosMapControlsGroup's presses are heard as React's", () => {
  afterEach(() => vi.useRealTimers());

  it(
    "each control, with its analytics; v-model:step-free hears what onStepFreeChange hears",
    async () => {
      const heard = { react: [] as unknown[], vue: [] as unknown[] };
      const events = {
        react: [] as KozmosAnalyticsEvent[],
        vue: [] as KozmosAnalyticsEvent[],
      };
      const presses = [
        "Zoom in",
        "Zoom out",
        "Reset bearing",
        "Step-free, Off",
        "Step-free, On",
      ];
      const drawn: string[] = [];
      const React_ = () => {
        const [stepFree, setStepFree] = React.useState(false);
        return e(KozmosReact.MapControlsGroup, {
          stepFree,
          onZoomIn: () => heard.react.push(["zoomIn"]),
          onZoomOut: () => heard.react.push(["zoomOut"]),
          onCompassReset: () => heard.react.push(["compassReset"]),
          onStepFreeChange: (next: boolean) => {
            heard.react.push(["stepFreeChange", next]);
            setStepFree(next);
          },
        });
      };
      const stepFree = ref(false);
      for (const side of ["react", "vue"] as const) {
        if (side === "react") await mountReact(() => e(React_), events.react);
        else
          await mountVue(
            () =>
              h(KozmosMapControlsGroup, {
                stepFree: stepFree.value,
                onZoomIn: () => heard.vue.push(["zoomIn"]),
                onZoomOut: () => heard.vue.push(["zoomOut"]),
                onCompassReset: () => heard.vue.push(["compassReset"]),
                "onUpdate:stepFree": (next: boolean) => {
                  heard.vue.push(["update:stepFree", next]);
                  stepFree.value = next;
                },
              }),
            events.vue,
          );
        for (const name of presses) {
          await act(async () => {
            await press(button(name)!);
          });
          await settle();
        }
        drawn.push(body());
      }
      expect(drawn[1]).toBe(drawn[0]);
      expect(heard.react).toEqual([
        ["zoomIn"],
        ["zoomOut"],
        ["compassReset"],
        ["stepFreeChange", true],
        ["stepFreeChange", false],
      ]);
      // The v-model hears each setting onStepFreeChange hears; the rest
      // by React's names.
      expect(heard.vue).toEqual(
        heard.react.map((entry) =>
          (entry as unknown[])[0] === "stepFreeChange"
            ? ["update:stepFree", (entry as unknown[])[1]]
            : entry,
        ),
      );
      expect(read(events.vue)).toEqual(read(events.react));
      // The group's own, beside each Button's button_clicked.
      expect(
        read(events.react)
          .filter((event) => event.component === "MapControls")
          .map((event) => event.eventName),
      ).toEqual([
        "zoom_in",
        "zoom_out",
        "compass_reset",
        "step_free_toggled",
        "step_free_toggled",
      ]);
    },
    STEPS_TIMEOUT,
  );

  it(
    "my location, with its analytics",
    async () => {
      const heard = { react: 0, vue: 0 };
      const events = {
        react: [] as KozmosAnalyticsEvent[],
        vue: [] as KozmosAnalyticsEvent[],
      };
      await mountReact(
        () =>
          e(KozmosReact.MapControlsGroup, {
            onMyLocation: () => (heard.react += 1),
          }),
        events.react,
      );
      await act(async () => {
        await press(button("Focus location")!);
      });
      await settle();
      await mountVue(
        () =>
          h(KozmosMapControlsGroup, { onMyLocation: () => (heard.vue += 1) }),
        events.vue,
      );
      await press(button("Focus location")!);
      await settle();
      expect(heard).toEqual({ react: 1, vue: 1 });
      expect(read(events.vue)).toEqual(read(events.react));
    },
    STEPS_TIMEOUT,
  );

  it(
    "the location control reveals its new mode; the step-free control arriving does not reveal itself",
    async () => {
      const seen: string[][] = [];
      for (const side of ["react", "vue"] as const) {
        let set: (next: {
          state: UserLocationState;
          route: boolean;
        }) => void = () => {};
        const start = { state: "off" as UserLocationState, route: false };
        if (side === "react") {
          const Owner = () => {
            const [now, setNow] = React.useState(start);
            set = setNow;
            return e(KozmosReact.MapControlsGroup, {
              locationLabel: "Focus",
              locationRevealOnChange: true,
              locationState: now.state,
              locationStateLabel: now.state === "off" ? "Off" : "On",
              onMyLocation: noop,
              ...(now.route ? { onStepFreeChange: noop } : {}),
            });
          };
          await mountReact(() => e(Owner));
        } else {
          const now = ref(start);
          set = (next) => (now.value = next);
          await mountVue(() =>
            h(KozmosMapControlsGroup, {
              locationLabel: "Focus",
              locationRevealOnChange: true,
              locationState: now.value.state,
              locationStateLabel: now.value.state === "off" ? "Off" : "On",
              onMyLocation: noop,
              ...(now.value.route ? { "onUpdate:stepFree": noop } : {}),
            }),
          );
        }
        vi.useFakeTimers();
        const marks: string[] = [];
        const look = () => {
          const control = document.querySelector("button[aria-pressed]")!;
          marks.push(
            `${control.getAttribute("aria-label")} ${control.getAttribute("data-presentation")}`,
          );
        };
        const after = async (ms: number) =>
          act(async () => {
            await vi.advanceTimersByTimeAsync(ms);
          });
        look();
        await act(async () => set({ state: "following", route: false }));
        await after(10);
        look();
        await after(2600);
        look();
        await act(async () => set({ state: "following", route: true }));
        await after(10);
        look();
        vi.useRealTimers();
        seen.push(marks);
      }
      expect(seen[0]).toEqual([
        "Focus, Off icon-only",
        "Focus, On labelled",
        "Focus, On icon-only",
        "Step-free, Off icon-only",
      ]);
      expect(seen[1]).toEqual(seen[0]);
    },
    STEPS_TIMEOUT,
  );
});
