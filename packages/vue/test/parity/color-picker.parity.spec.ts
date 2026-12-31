// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as KozmosReact from "@kozmos-ds/react";
import { createApp, h, nextTick, ref, type App } from "vue";
import {
  KozmosAnalyticsProvider,
  KozmosColorPicker,
  KozmosThemeProvider,
  type KozmosAnalyticsEvent,
} from "../../src/index";
import { keyOn, typeInto } from "./mounted-both";
import {
  alike as asDrawn,
  STEPS_TIMEOUT,
  useOverlayPage,
  wait,
} from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element } from "./slotted";

/**
 * ColorPicker's stories, drawn by hand in React's (each in a w-56, w-64 or
 * w-80 box), drawn in both: Default, Compact, Open, NarrowOpen and Error.
 * Then the edges React's tests cover (ColorPicker.test.tsx), as rendered:
 * a description, the caller's description and invalid flag, each format's
 * value row, presets left out, a caller's own presets, no panel, disabled,
 * read-only, required, a controlled value, opacity and format. Then mounted
 * in both, in an analytics provider: typing a hex colour, the native
 * swatch, the toggle, the colour area by pointer and by arrow keys (Shift
 * for ten), the hue and opacity sliders, the format menu and each format's
 * fields, which keep what is typed until they are left, a drag told to
 * analytics once, an app's own words, the presets, a controlled value that refuses a change, and the
 * models (`v-model`, `v-model:alpha`, `v-model:format`, `v-model:open`)
 * hearing exactly what React's callbacks hear, with `color_changed`
 * reported alike; `change` is the hex field's, once a keystroke, and never
 * a panel control's.
 */
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const both = (tree: Drawn, keepIds: string[] = []) =>
  renderBoth(inTheme(tree), { keepIds });
const picker = (props: Record<string, unknown>): Drawn => {
  const { className, value, ...rest } = props;
  const vueProps: Record<string, unknown> = { ...rest };
  if (className !== undefined) vueProps.class = className;
  if (value !== undefined) vueProps.modelValue = value;
  return {
    react: KozmosReact.ColorPicker,
    vue: KozmosColorPicker,
    props,
    vueProps,
  };
};
const inBox = (width: string, props: Record<string, unknown>) =>
  element("div", { className: width }, [picker(props)]);

describe("KozmosColorPicker draws what React's ColorPicker draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await both(
      inBox("w-80", {
        label: "Brand color",
        helperText: "Use a hex value or choose a preset.",
      }),
    );
    expect(react).toContain('type="color"');
    expect(vue).toBe(react);
  });

  it("Compact: draws what React's story draws", async () => {
    const { react, vue } = await both(
      inBox("w-64", {
        label: "Layer color",
        defaultValue: "#0F766E",
        showPresets: false,
      }),
    );
    expect(react).toContain('value="#0F766E"');
    expect(vue).toBe(react);
  });

  it("Open: draws what React's story draws", async () => {
    const { react, vue } = await both(
      inBox("w-80", {
        defaultOpen: true,
        label: "Brand color",
        helperText: "Choose a color.",
      }),
    );
    expect(react).toContain("Choose saturation and lightness");
    expect(react).toContain('aria-label="Use #C7CAD1"');
    expect(vue).toBe(react);
  });

  it("NarrowOpen: draws what React's story draws", async () => {
    const { react, vue } = await both(
      inBox("w-56", {
        defaultOpen: true,
        label: "Accent",
        defaultValue: "#C2410C",
        helperText: "Panel should stay inside this width.",
      }),
    );
    expect(react).toContain('aria-pressed="true"');
    expect(vue).toBe(react);
  });

  it("Error: draws what React's story draws", async () => {
    const { react, vue } = await both(
      inBox("w-80", {
        label: "Brand color",
        error: "Choose an approved color.",
      }),
    );
    expect(react).toContain('aria-invalid="true"');
    expect(vue).toBe(react);
  });

  it("draws what React's ColorPicker draws", async () => {
    const { react, vue } = await both(picker({ label: "Brand" }));
    expect(vue).toBe(react);
  });

  it.each([
    ["by default", {}],
    ["open, with no label", { defaultOpen: true }],
    ["open, in HEX", { defaultOpen: true, defaultFormat: "hex" }],
    ["open, in RGB", { defaultOpen: true, defaultFormat: "rgb" }],
    ["open, at 40% opacity", { defaultOpen: true, defaultAlpha: 40 }],
    ["open, its opacity past 100", { defaultOpen: true, defaultAlpha: 140 }],
    ["open, without presets", { defaultOpen: true, showPresets: false }],
    [
      "open, its own presets",
      { defaultOpen: true, label: "Theme", presets: ["#135bec", "#0f766e"] },
    ],
    ["open, no presets at all", { defaultOpen: true, presets: [] }],
    ["open, its own palette", { defaultOpen: true, paletteLabel: "Acme" }],
    ["without the panel", { showPickerPanel: false, defaultOpen: true }],
    ["a short hex", { defaultValue: "#abc" }],
    ["a hex it cannot read", { defaultValue: "teal" }],
    ["controlled", { value: "#7c3aed", label: "Theme" }],
    ["controlled, empty", { value: "", label: "Theme" }],
    [
      "controlled open, alpha and format",
      { open: true, alpha: 25, format: "rgb" },
    ],
    ["disabled", { disabled: true, defaultOpen: true, label: "Theme" }],
    ["read-only", { readOnly: true, defaultOpen: true, label: "Theme" }],
    ["required", { required: true, label: "Theme" }],
    ["an error with no words", { error: true, helperText: "Hex" }],
    ["warning", { status: "warning", helperText: "Low contrast" }],
    ["success", { status: "success" }],
    [
      "described by the caller too, and not invalid",
      {
        label: "Color",
        error: "Choose a color",
        "aria-describedby": "hint",
        "aria-invalid": false,
      },
    ],
    ["the caller's invalid flag", { "aria-invalid": true }],
    ["its own id", { id: "brand", label: "Brand" }],
    ["the caller's attributes", { name: "brand", placeholder: "#RRGGBB" }],
    ["an app's classes", { className: "max-w-sm", wrapperClassName: "mt-2" }],
  ] as const)("%s", async (_name, props) => {
    const { react, vue } = await both(
      picker(props as Record<string, unknown>),
      ["hint", "brand"],
    );
    expect(vue).toBe(react);
  });

  it("a description under its label, describing the field", async () => {
    const { react, vue } = await both({
      react: () =>
        React.createElement(KozmosReact.ColorPicker, {
          label: "Brand",
          helperText: "Hex",
          description: "The client's main colour.",
        }),
      vue: () =>
        h(
          KozmosColorPicker,
          { label: "Brand", helperText: "Hex" },
          { description: () => "The client's main colour." },
        ),
    });
    expect(react).toContain("main colour.");
    expect(vue).toBe(react);
  });
});

describe(
  "KozmosColorPicker, mounted, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    useOverlayPage();
    let reactRoot: Root | undefined;
    let vueApp: App | undefined;
    (
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    const capture = HTMLElement.prototype.setPointerCapture;
    const rect = HTMLElement.prototype.getBoundingClientRect;
    beforeEach(() => {
      HTMLElement.prototype.setPointerCapture = () => {};
      // The colour area is 200 × 100 at (10, 20).
      HTMLElement.prototype.getBoundingClientRect = function (
        this: HTMLElement,
      ) {
        return this.getAttribute("aria-label") ===
          "Choose saturation and lightness"
          ? DOMRect.fromRect({ x: 10, y: 20, width: 200, height: 100 })
          : rect.call(this);
      };
    });
    afterEach(() => {
      act(() => reactRoot?.unmount());
      vueApp?.unmount();
      reactRoot = undefined;
      vueApp = undefined;
      document.body.replaceChildren();
      HTMLElement.prototype.setPointerCapture = capture;
      HTMLElement.prototype.getBoundingClientRect = rect;
    });
    const read = (events: KozmosAnalyticsEvent[]) =>
      events.map(({ timestamp: _timestamp, ...event }) => event);
    // Line by line, so a difference reads as one. Its Slider and Select are
    // Radix's in React and Reka's in Vue: what each calls its own is one.
    const snapshot = (root: HTMLElement) =>
      asDrawn(root.innerHTML).replace(/></g, ">\n<").split("\n");
    type Heard = Record<string, unknown[][]> & {
      events: KozmosAnalyticsEvent[];
    };
    const fresh = (): Heard =>
      ({
        value: [],
        alpha: [],
        format: [],
        open: [],
        change: [],
        events: [],
      }) as unknown as Heard;
    const MODELS = [
      // React's prop and callback.
      ["value", "onValueChange"],
      ["alpha", "onAlphaChange"],
      ["format", "onFormatChange"],
      ["open", "onOpenChange"],
    ] as const;

    /**
     * Both, each in an analytics provider. `held` names the models an owner
     * holds, as an app holds them (React's in state, Vue's in refs); `refuse`
     * holds them and never takes a change. Every model's callback and the
     * change are heard either way.
     */
    async function drawBoth(
      props: Record<string, unknown>,
      {
        held = {} as Record<string, unknown>,
        refuse = false,
      }: { held?: Record<string, unknown>; refuse?: boolean } = {},
    ) {
      const heard = { react: fresh(), vue: fresh() };
      let setOwned: (next: Record<string, unknown>) => void = () => {};
      function Owner() {
        const [state, setState] = React.useState(held);
        setOwned = (next) => setState((current) => ({ ...current, ...next }));
        const own: Record<string, unknown> = { ...props, ...state };
        for (const [prop, callback] of MODELS)
          own[callback] = (...args: unknown[]) => {
            heard.react[prop].push(args);
            if (prop in held && !refuse)
              setState((current) => ({ ...current, [prop]: args[0] }));
          };
        own.onChange = (event: { target: HTMLElement }) =>
          heard.react.change.push([event.target.getAttribute("aria-label")]);
        return React.createElement(KozmosReact.ColorPicker, own);
      }
      const reactHost = document.body.appendChild(
        document.createElement("div"),
      );
      reactRoot = createRoot(reactHost);
      await act(async () =>
        reactRoot!.render(
          React.createElement(
            KozmosReact.AnalyticsProvider,
            {
              batchDelayMs: 0,
              onDispatch: (events) => heard.react.events.push(...events),
            },
            React.createElement(Owner),
          ),
        ),
      );
      const state = ref<Record<string, unknown>>(
        Object.fromEntries(
          Object.entries(held).map(([prop, value]) => [
            prop === "value" ? "modelValue" : prop,
            value,
          ]),
        ),
      );
      const vueHost = document.body.appendChild(document.createElement("div"));
      vueApp = createApp({
        render: () =>
          h(
            KozmosAnalyticsProvider,
            {
              batchDelayMs: 0,
              onDispatch: (events: KozmosAnalyticsEvent[]) =>
                heard.vue.events.push(...events),
            },
            () => {
              const { className, ...rest } = props;
              const own: Record<string, unknown> = {
                ...rest,
                ...(className === undefined ? {} : { class: className }),
                ...state.value,
              };
              const model =
                (prop: string, vueProp: string) =>
                (...args: unknown[]) => {
                  heard.vue[prop].push(args);
                  if (prop in held && !refuse)
                    state.value = { ...state.value, [vueProp]: args[0] };
                };
              return [
                h(KozmosColorPicker, {
                  ...own,
                  "onUpdate:modelValue": model("value", "modelValue"),
                  "onUpdate:alpha": model("alpha", "alpha"),
                  "onUpdate:format": model("format", "format"),
                  "onUpdate:open": model("open", "open"),
                  onChange: (event: Event) =>
                    heard.vue.change.push([
                      (event.target as HTMLElement).getAttribute("aria-label"),
                    ]),
                }),
              ];
            },
          ),
      });
      vueApp.mount(vueHost);
      await nextTick();
      /** The owner sets its models itself, as an app's other controls do. */
      const own = async (next: Record<string, unknown>) => {
        await act(async () => setOwned(next));
        state.value = {
          ...state.value,
          ...Object.fromEntries(
            Object.entries(next).map(([prop, value]) => [
              prop === "value" ? "modelValue" : prop,
              value,
            ]),
          ),
        };
        await nextTick();
        await nextTick();
      };
      return { heard, reactHost, vueHost, own };
    }
    type Hosts = Awaited<ReturnType<typeof drawBoth>>;
    const inBoth = async (hosts: Hosts, fn: (root: HTMLElement) => void) => {
      await act(async () => fn(hosts.reactHost));
      fn(hosts.vueHost);
      await nextTick();
      await nextTick();
    };
    const alike = (hosts: Hosts) =>
      expect(snapshot(hosts.vueHost)).toEqual(snapshot(hosts.reactHost));
    const heardAlike = async (hosts: Hosts) => {
      // Each provider's batch is sent in a task of its own.
      await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
      for (const key of ["value", "alpha", "format", "open", "change"])
        expect(hosts.heard.vue[key], key).toEqual(hosts.heard.react[key]);
      expect(read(hosts.heard.vue.events)).toEqual(
        read(hosts.heard.react.events),
      );
    };
    const $ = <E extends Element = HTMLInputElement>(
      root: HTMLElement,
      selector: string,
    ) => root.querySelector<E>(selector)!;
    const field = (root: HTMLElement) => $(root, "input[type=text]");
    const labelled = <E extends Element = HTMLInputElement>(
      root: HTMLElement,
      label: string,
    ) => $<E>(root, `[aria-label="${label}"]`);
    /** A number's value, as typing sets it. */
    const fill = (control: HTMLInputElement, value: string) =>
      typeInto(control, value);
    /** A key pressed on one of the panel's sliders, one press at a time. */
    const press = async (
      hosts: Hosts,
      slider: string,
      key: string,
      times: number,
    ) => {
      for (let index = 0; index < times; index++)
        await inBoth(hosts, (root) => {
          keyOn(labelled(root, slider), key);
        });
    };
    /** Where each one's slider says it is. */
    const at = (hosts: Hosts, slider: string) =>
      [hosts.reactHost, hosts.vueHost].map((root) =>
        labelled(root, slider).getAttribute("aria-valuenow"),
      );
    /** One of the panel's lists opened by the keyboard, and a row of it chosen. */
    const choose = async (hosts: Hosts, list: string, row: string) => {
      // Each step in an `act` of its own: React 18 draws nothing until the
      // one it is in ends, the open list neither.
      const steps = async (
        root: HTMLElement,
        settled: (step: () => void) => Promise<void>,
      ) => {
        const trigger = labelled<HTMLButtonElement>(root, list);
        await settled(() => {
          trigger.focus();
          keyOn(trigger, "Enter");
        });
        const rows = [...document.querySelectorAll("[role=option]")];
        const words = rows.map((option) => option.textContent);
        const chosen = rows.find((option) => option.textContent === row)!;
        await settled(() => {
          keyOn(chosen, "Enter");
        });
        return words;
      };
      const react = await steps(hosts.reactHost, (step) =>
        act(async () => {
          step();
          await wait();
        }),
      );
      const vue = await steps(hosts.vueHost, async (step) => {
        step();
        await wait();
      });
      expect(vue).toEqual(react);
      expect(document.querySelector("[role=option]")).toBeNull();
      return react;
    };
    const pointer = (
      target: Element,
      type: string,
      init: { clientX: number; clientY: number; buttons?: number },
    ) =>
      target.dispatchEvent(
        new MouseEvent(type, { bubbles: true, cancelable: true, ...init }),
      );

    it("typing a hex colour: its text kept as typed, the colour said once whole", async () => {
      const drawn = await drawBoth({ label: "Brand" });
      for (const text of ["#a", "#ab", "#abc", "#abcd", "#ABCDEF", "teal"]) {
        await inBoth(drawn, (root) => typeInto(field(root), text));
        alike(drawn);
      }
      expect(drawn.heard.react.value).toEqual([["#AABBCC"], ["#ABCDEF"]]);
      expect(drawn.heard.react.change).toEqual(
        Array.from({ length: 6 }, () => [null]),
      );
      expect(read(drawn.heard.react.events)).toEqual([
        {
          component: "ColorPicker",
          eventName: "color_changed",
          properties: { value: "#AABBCC" },
        },
        {
          component: "ColorPicker",
          eventName: "color_changed",
          properties: { value: "#ABCDEF" },
        },
      ]);
      await heardAlike(drawn);
      // A change event for the value the field already holds is no change.
      await inBoth(drawn, (root) =>
        field(root).dispatchEvent(new Event("change", { bubbles: true })),
      );
      await heardAlike(drawn);
    });

    it("the native swatch commits its colour, normalised, on input or change", async () => {
      const drawn = await drawBoth({ label: "Brand" });
      await inBoth(drawn, (root) =>
        typeInto(labelled(root, "Brand color"), "#7c3aed"),
      );
      alike(drawn);
      await inBoth(drawn, (root) => {
        // Through the element's own setter, as the browser's picker sets it.
        const swatch = labelled(root, "Brand color");
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        )!.set!.call(swatch, "#0f766e");
        swatch.dispatchEvent(new Event("change", { bubbles: true }));
      });
      alike(drawn);
      expect(drawn.heard.react.value).toEqual([["#7C3AED"], ["#0F766E"]]);
      expect(field(drawn.vueHost).value).toBe("#0F766E");
      await heardAlike(drawn);
    });

    it("the toggle opens and closes the panel, said by its name and aria-expanded", async () => {
      const drawn = await drawBoth({ label: "Brand" });
      const toggle = (root: HTMLElement) => $(root, "button[aria-expanded]");
      await inBoth(drawn, (root) => (toggle(root) as HTMLElement).click());
      expect(toggle(drawn.vueHost).getAttribute("aria-label")).toBe(
        "Hide color picker",
      );
      expect(drawn.vueHost.querySelector("[aria-label=Hue]")).not.toBeNull();
      alike(drawn);
      await inBoth(drawn, (root) => (toggle(root) as HTMLElement).click());
      alike(drawn);
      expect(drawn.heard.react.open).toEqual([[true], [false]]);
      await heardAlike(drawn);
    });

    it("the colour area: a pointer picks, a held drag follows, a hover does not", async () => {
      const drawn = await drawBoth({ label: "Brand", defaultOpen: true });
      const area = (root: HTMLElement) =>
        labelled<HTMLButtonElement>(root, "Choose saturation and lightness");
      await inBoth(drawn, (root) =>
        pointer(area(root), "pointerdown", { clientX: 160, clientY: 45 }),
      );
      alike(drawn);
      await inBoth(drawn, (root) =>
        pointer(area(root), "pointermove", {
          clientX: 60,
          clientY: 95,
          buttons: 1,
        }),
      );
      alike(drawn);
      await inBoth(drawn, (root) =>
        pointer(area(root), "pointermove", {
          clientX: 300,
          clientY: 0,
          buttons: 0,
        }),
      );
      // Past the area's edge, held to it.
      await inBoth(drawn, (root) =>
        pointer(area(root), "pointermove", {
          clientX: 400,
          clientY: -50,
          buttons: 1,
        }),
      );
      alike(drawn);
      expect(drawn.heard.react.value.length).toBe(3);
      await heardAlike(drawn);
    });

    it("the colour area's arrow keys move saturation and lightness, Shift by ten", async () => {
      const drawn = await drawBoth({ label: "Brand", defaultOpen: true });
      const area = (root: HTMLElement) =>
        labelled(root, "Choose saturation and lightness");
      const prevented = { react: [] as boolean[], vue: [] as boolean[] };
      for (const [key, shiftKey] of [
        ["ArrowRight", false],
        ["ArrowLeft", true],
        ["ArrowUp", false],
        ["ArrowDown", true],
        ["Enter", false],
        ["a", false],
      ] as const) {
        await act(async () => {
          prevented.react.push(
            keyOn(area(drawn.reactHost), key, { shiftKey }).defaultPrevented,
          );
        });
        prevented.vue.push(
          keyOn(area(drawn.vueHost), key, { shiftKey }).defaultPrevented,
        );
        await nextTick();
        alike(drawn);
      }
      expect(prevented.react).toEqual([true, true, true, true, false, false]);
      expect(prevented.vue).toEqual(prevented.react);
      await heardAlike(drawn);
    });

    it("the hue and opacity sliders, the format menu and each format's fields", async () => {
      const drawn = await drawBoth({ label: "Brand", defaultOpen: true });
      await press(drawn, "Hue", "PageDown", 10);
      expect(at(drawn, "Hue")).toEqual(["120", "120"]);
      alike(drawn);
      await press(drawn, "Opacity", "PageDown", 3);
      expect(at(drawn, "Opacity")).toEqual(["70", "70"]);
      alike(drawn);
      await inBoth(drawn, (root) => fill(labelled(root, "Hue value"), "300"));
      await inBoth(drawn, (root) =>
        fill(labelled(root, "Saturation value"), "40"),
      );
      await inBoth(drawn, (root) =>
        fill(labelled(root, "Lightness value"), "180"),
      );
      alike(drawn);
      expect(await choose(drawn, "Color format", "RGB")).toEqual([
        "HEX",
        "RGB",
        "HSL",
      ]);
      alike(drawn);
      await inBoth(drawn, (root) => fill(labelled(root, "Red value"), "300"));
      await inBoth(drawn, (root) => fill(labelled(root, "Green value"), "0"));
      await inBoth(drawn, (root) => fill(labelled(root, "Blue value"), ""));
      alike(drawn);
      await inBoth(drawn, (root) =>
        fill(labelled(root, "Opacity value"), "150"),
      );
      alike(drawn);
      await choose(drawn, "Color format", "HEX");
      alike(drawn);
      for (const text of ["#12", "#123", "#123456"]) {
        await inBoth(drawn, (root) =>
          typeInto(labelled(root, "Hex value"), text),
        );
        alike(drawn);
      }
      await choose(drawn, "Color palette", "Kozmos Design System 2.0");
      alike(drawn);
      expect(drawn.heard.react.alpha).toEqual([[90], [80], [70], [100]]);
      expect(drawn.heard.react.format).toEqual([["rgb"], ["hex"]]);
      // The panel's controls are not the field: no change for any of them.
      expect(drawn.heard.react.change).toEqual([]);
      await heardAlike(drawn);
    });

    it("a grey from a preset or a typed hex keeps the hue of the colour before it", async () => {
      const drawn = await drawBoth({
        label: "Brand",
        defaultOpen: true,
        defaultValue: "#0F766E",
        presets: ["#0F766E", "#808080", "#C2410C"],
      });
      const choose = (preset: string) =>
        inBoth(drawn, (root) =>
          labelled<HTMLButtonElement>(root, `Use ${preset}`).click(),
        );
      await choose("#808080");
      expect(at(drawn, "Hue")).toEqual(["175", "175"]);
      alike(drawn);
      await choose("#C2410C");
      for (const text of ["#80", "#8080", "#808080"])
        await inBoth(drawn, (root) => fill(field(root), text));
      expect(at(drawn, "Hue")).toEqual(["17", "17"]);
      alike(drawn);
    });

    it.each([
      ["the hue slider", "Hue"],
      ["the Hue value field", "Hue value"],
    ])(
      "a hue chosen on a grey by %s holds, and colours it once saturation is raised (GAP-319)",
      async (_, control) => {
        const drawn = await drawBoth({
          label: "Brand",
          defaultOpen: true,
          defaultValue: "#747B8B",
        });
        await inBoth(drawn, (root) => {
          const preset = labelled<HTMLButtonElement>(root, "Use #111827");
          preset.click();
        });
        await inBoth(drawn, (root) =>
          fill(labelled(root, "Saturation value"), "0"),
        );
        if (control === "Hue") await press(drawn, "Hue", "ArrowLeft", 21);
        else
          await inBoth(drawn, (root) => fill(labelled(root, control), "200"));
        expect(at(drawn, "Hue")).toEqual(["200", "200"]);
        alike(drawn);
        // Saturation raised by the colour area's keys: a colour of hue 200.
        await inBoth(drawn, (root) =>
          keyOn(
            labelled(root, "Choose saturation and lightness"),
            "ArrowRight",
            { shiftKey: true },
          ),
        );
        const raised = drawn.heard.react.value.at(-1)![0] as string;
        expect(drawn.heard.vue.value.at(-1)![0]).toBe(raised);
        // Its hue, from its hex: 200 give or take a byte's rounding.
        const [r, g, b] = [1, 3, 5].map(
          (at) => parseInt(raised.slice(at, at + 2), 16) / 255,
        );
        const max = Math.max(r, g, b);
        const delta = max - Math.min(r, g, b);
        const sector =
          max === r
            ? ((g - b) / delta) % 6
            : max === g
              ? (b - r) / delta + 2
              : (r - g) / delta + 4;
        const hue = (sector * 60 + 360) % 360;
        expect(Math.abs(hue - 200)).toBeLessThanOrEqual(3);
        alike(drawn);
        await heardAlike(drawn);
      },
    );

    it.each(["#111827", "#747B8B", "#C7CAD1", "#374151"])(
      "each press of an arrow key moves the hue of %s, both ways (GAP-604)",
      async (defaultValue) => {
        const drawn = await drawBoth({
          label: "Brand",
          defaultOpen: true,
          defaultValue,
        });
        const start = Number(at(drawn, "Hue")[0]);
        await press(drawn, "Hue", "ArrowRight", 6);
        expect(at(drawn, "Hue")).toEqual([`${start + 6}`, `${start + 6}`]);
        await press(drawn, "Hue", "ArrowLeft", 12);
        expect(at(drawn, "Hue")).toEqual([`${start - 6}`, `${start - 6}`]);
        alike(drawn);
        await heardAlike(drawn);
      },
    );

    it("a preset is chosen, pressed, and said", async () => {
      const drawn = await drawBoth({
        label: "Theme",
        defaultOpen: true,
        presets: ["#135bec", "#0f766e"],
      });
      await inBoth(drawn, (root) =>
        labelled<HTMLButtonElement>(root, "Use #0F766E").click(),
      );
      alike(drawn);
      expect(
        labelled(drawn.vueHost, "Use #0F766E").getAttribute("aria-pressed"),
      ).toBe("true");
      expect(drawn.heard.react.value).toEqual([["#0F766E"]]);
      await heardAlike(drawn);
    });

    it("disabled and read-only take nothing from the panel", async () => {
      for (const flag of [{ disabled: true }, { readOnly: true }]) {
        const drawn = await drawBoth({ label: "Theme", open: true, ...flag });
        await inBoth(drawn, (root) =>
          labelled<HTMLButtonElement>(root, "Use #0F766E").click(),
        );
        await press(drawn, "Hue", "ArrowRight", 1);
        await press(drawn, "Opacity", "ArrowLeft", 1);
        for (const root of [drawn.reactHost, drawn.vueHost])
          for (const list of ["Color format", "Color palette"])
            expect(labelled<HTMLButtonElement>(root, list).disabled).toBe(true);
        alike(drawn);
        await heardAlike(drawn);
        expect(drawn.heard.react.value).toEqual([]);
        expect(drawn.heard.react.alpha).toEqual([]);
        act(() => reactRoot?.unmount());
        vueApp?.unmount();
        document.body.replaceChildren();
      }
    });

    it("every model hears exactly what React's callback hears, held by its owner", async () => {
      const drawn = await drawBoth(
        { label: "Brand" },
        {
          held: { value: "#135BEC", alpha: 100, format: "hsl", open: false },
        },
      );
      await inBoth(drawn, (root) =>
        ($(root, "button[aria-expanded]") as HTMLElement).click(),
      );
      await press(drawn, "Opacity", "PageDown", 6);
      await choose(drawn, "Color format", "HEX");
      await inBoth(drawn, (root) =>
        typeInto(labelled(root, "Hex value"), "#0f766e"),
      );
      await inBoth(drawn, (root) =>
        labelled<HTMLButtonElement>(root, "Use #B91C1C").click(),
      );
      alike(drawn);
      expect(drawn.heard.react.open).toEqual([[true]]);
      expect(drawn.heard.react.alpha).toEqual([
        [90],
        [80],
        [70],
        [60],
        [50],
        [40],
      ]);
      expect(drawn.heard.react.format).toEqual([["hex"]]);
      expect(drawn.heard.react.value).toEqual([["#0F766E"], ["#B91C1C"]]);
      await heardAlike(drawn);
    });

    it.each(["the field", "Hex value"])(
      "a controlled hex in %s keeps each character typed, and says the colour once whole (GAP-318)",
      async (where) => {
        const drawn = await drawBoth(
          { label: "Brand", defaultOpen: true, defaultFormat: "hex" },
          { held: { value: "#135BEC" } },
        );
        const typedIn = (root: HTMLElement) =>
          where === "the field" ? field(root) : labelled(root, "Hex value");
        const shown = () =>
          [drawn.reactHost, drawn.vueHost].map((root) => typedIn(root).value);
        // One character deleted is kept, though it is no colour yet.
        await inBoth(drawn, (root) => typeInto(typedIn(root), "#135BE"));
        expect(shown()).toEqual(["#135BE", "#135BE"]);
        let typed = "";
        for (const character of "#0F766E") {
          typed += character;
          await inBoth(drawn, (root) => typeInto(typedIn(root), typed));
          expect(shown()).toEqual([typed, typed]);
        }
        alike(drawn);
        // #0F7 is a whole colour on the way, as it is uncontrolled.
        expect(drawn.heard.react.value).toEqual([["#00FF77"], ["#0F766E"]]);
        await heardAlike(drawn);
      },
    );

    it.each([
      ["hex", "Hex value", ["#0", "#0f7"], "#00FF77"],
      ["rgb", "Red value", ["", "9", "500"], "255"],
      ["hsl", "Hue value", ["", "12.6"], "13"],
      ["hsl", "Opacity value", ["", "150"], "100"],
    ])(
      "%s: %s keeps what is typed until it is left, then shows what stands (GAP-622)",
      async (defaultFormat, name, typed, left) => {
        const drawn = await drawBoth({
          label: "Brand",
          defaultOpen: true,
          defaultFormat,
        });
        const shown = () =>
          [drawn.reactHost, drawn.vueHost].map(
            (root) => labelled(root, name).value,
          );
        for (const text of typed) {
          await inBoth(drawn, (root) => fill(labelled(root, name), text));
          expect(shown()).toEqual([text, text]);
          alike(drawn);
        }
        await inBoth(drawn, (root) => {
          labelled(root, name).focus();
          labelled(root, name).blur();
        });
        expect(shown()).toEqual([left, left]);
        alike(drawn);
        await heardAlike(drawn);
      },
    );

    it.each([
      ["the square", "Choose saturation and lightness"],
      ["the hue", "Hue"],
    ])(
      "a drag on %s tells analytics once, as it ends (GAP-625)",
      async (_, name) => {
        const drawn = await drawBoth({ label: "Brand", defaultOpen: true });
        const part = (root: HTMLElement) =>
          labelled<HTMLElement>(root, name).closest<HTMLElement>(
            ".kozmos-slider, button",
          )!;
        const press = (type: string, clientX = 0) =>
          inBoth(drawn, (root) =>
            pointer(part(root), type, { clientX, clientY: 45, buttons: 1 }),
          );
        await press("pointerdown", 60);
        if (name === "Hue")
          await inBoth(drawn, (root) => {
            for (const key of ["ArrowRight", "ArrowRight"])
              keyOn(labelled(root, name), key);
          });
        else {
          await press("pointermove", 80);
          await press("pointermove", 160);
        }
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
        const told = (events: KozmosAnalyticsEvent[]) =>
          read(events)
            .filter(({ component }) => component === "ColorPicker")
            .map(({ properties }) => properties?.value);
        expect(told(drawn.heard.react.events)).toEqual([]);
        await press("lostpointercapture");
        await heardAlike(drawn);
        const last = drawn.heard.react.value.at(-1)![0];
        expect(drawn.heard.react.value.length).toBeGreaterThan(1);
        expect(told(drawn.heard.react.events)).toEqual([last]);
      },
    );

    it.each(["hex", "rgb", "hsl"])(
      "%s: every word is the app's, and one left out stays English (GAP-623)",
      async (defaultFormat) => {
        const labels = {
          swatch: (label?: string) => `Ω swatch ${label}`,
          show: "Ω show",
          hide: "Ω hide",
          area: "Ω area",
          hue: "Ω hue",
          opacity: "Ω opacity",
          format: "Ω format",
          hexValue: "Ω hex",
          redValue: "Ω red",
          greenValue: "Ω green",
          blueValue: "Ω blue",
          hueValue: "Ω hue value",
          saturationValue: "Ω saturation",
          lightnessValue: "Ω lightness",
          opacityValue: "Ω opacity value",
          palette: "Ω palette",
          presets: (label?: string) => `Ω presets ${label}`,
          preset: (color: string) => `Ω ${color}`,
        };
        const drawn = await drawBoth({
          label: "Ω",
          defaultOpen: true,
          defaultFormat,
          labels,
        });
        alike(drawn);
        const names = [
          ...drawn.vueHost.querySelectorAll<HTMLElement>("[aria-label]"),
        ].map((part) => part.getAttribute("aria-label")!);
        expect(names.length).toBeGreaterThan(10);
        expect(names.filter((name) => !name.startsWith("Ω"))).toEqual([]);
        await inBoth(drawn, (root) =>
          labelled<HTMLButtonElement>(root, "Ω hide").click(),
        );
        alike(drawn);
        expect(labelled(drawn.vueHost, "Ω show")).not.toBeNull();
      },
    );

    it("a controlled hex typed and then moved past by its owner is gone, its colour coming back drawn as the colour (GAP-318)", async () => {
      const drawn = await drawBoth(
        { label: "Brand", defaultOpen: true, defaultFormat: "hex" },
        { held: { value: "#135BEC" } },
      );
      const shown = () =>
        [drawn.reactHost, drawn.vueHost].flatMap((root) => [
          field(root).value,
          labelled(root, "Hex value").value,
        ]);
      // The panel's box shows the colour that stands (GAP-622).
      await inBoth(drawn, (root) => typeInto(field(root), "#13"));
      expect(shown()).toEqual(["#13", "#135BEC", "#13", "#135BEC"]);
      await drawn.own({ value: "#7C3AED" });
      expect(shown()).toEqual(["#7C3AED", "#7C3AED", "#7C3AED", "#7C3AED"]);
      await drawn.own({ value: "#135BEC" });
      expect(shown()).toEqual(["#135BEC", "#135BEC", "#135BEC", "#135BEC"]);
      alike(drawn);
      expect(drawn.heard.react.value).toEqual([]);
      await heardAlike(drawn);
    });

    it("a controlled colour refuses what its owner does not take, as React's", async () => {
      const drawn = await drawBoth(
        { label: "Brand", open: true, format: "rgb" },
        { held: { value: "#135BEC" }, refuse: true },
      );
      // A partial hex is kept as typed while the owner's colour stays
      // (GAP-318); a whole one the owner does not take is put back; and a
      // preset: each heard, none taken.
      for (const [text, kept] of [
        ["#13", "#13"],
        ["#0f766e", "#135BEC"],
      ]) {
        await inBoth(drawn, (root) => typeInto(field(root), text));
        expect(field(drawn.reactHost).value).toBe(kept);
        expect(field(drawn.vueHost).value).toBe(kept);
      }
      await inBoth(drawn, (root) => fill(labelled(root, "Red value"), "200"));
      expect(labelled(drawn.vueHost, "Red value").value).toBe(
        labelled(drawn.reactHost, "Red value").value,
      );
      alike(drawn);
      expect(drawn.heard.react.value).toEqual([["#0F766E"], ["#C85BEC"]]);
      await heardAlike(drawn);
    });
  },
);
