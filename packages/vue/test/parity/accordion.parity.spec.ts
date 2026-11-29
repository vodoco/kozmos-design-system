// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import * as React from "react";
import { renderToString } from "react-dom/server";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactIcons from "@kozmos-ds/icons";
import * as VueIcons from "@kozmos-ds/icons/vue";
import { createApp, createSSRApp, defineComponent, h, nextTick } from "vue";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToString as vueToString } from "vue/server-renderer";
import {
  AccordionContent as RekaAccordionContent,
  AccordionHeader as RekaAccordionHeader,
  AccordionItem as RekaAccordionItem,
  AccordionRoot as RekaAccordionRoot,
  AccordionTrigger as RekaAccordionTrigger,
} from "reka-ui";
import {
  KozmosAccordion,
  KozmosAccordionContent,
  KozmosAccordionItem,
  KozmosAccordionTrigger,
  KozmosBox,
  KozmosButton,
  KozmosDensityScope,
  KozmosInput,
  KozmosStack,
  KozmosThemeProvider,
} from "../../src/index";
import { inBoth, keyOn, standIns, unmountBoth } from "./mounted-both";
import { STEPS_TIMEOUT } from "./overlays";
import { renderBoth, toReact, toVue, type Drawn } from "./render";
import { slotted } from "./slotted";

/**
 * React's Accordion stories draw the parts by hand: each is drawn here in
 * both, in a server render. Then the edges React's tests cover
 * (Accordion.test.tsx): single and multiple, collapsible or not, a held
 * value and `null`, a disabled accordion and item, both orientations and
 * right to left, heading levels from the root and the trigger, loading in
 * both forms, force-mount, and an app's attributes on every part. Then,
 * mounted: a press opens and closes, `v-model` and `accordion_toggled` as
 * React's, the arrows, Home and End along the triggers skipping a disabled
 * and a loading one, and the boxed story's Continue. Last, why it is not
 * drawn on Reka UI's AccordionRoot: what Reka draws that Radix does not.
 */
type Child = Drawn | string;

const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});

/** Vue's spelling of React's props: `className` is `class`, `value` the model. */
const vueSpelling = (props: Record<string, unknown>) => {
  const { className, value, ...rest } = props;
  return {
    ...rest,
    ...(className !== undefined ? { class: className } : {}),
    ...(value !== undefined ? { modelValue: value } : {}),
  };
};
const accordion = (
  props: Record<string, unknown>,
  ...children: Drawn[]
): Drawn => ({
  react: KozmosReact.Accordion,
  vue: KozmosAccordion,
  props,
  vueProps: vueSpelling(props),
  children,
});
const part =
  (react: React.ElementType, vue: Parameters<typeof h>[0]) =>
  (props: Record<string, unknown>, ...children: Child[]): Drawn => {
    const { className, style, ...rest } = props;
    return {
      react,
      vue: vue as Drawn["vue"],
      props,
      vueProps: {
        ...rest,
        ...(className === undefined ? {} : { class: className }),
        // React writes a number as pixels; Vue is given them.
        ...(style === undefined
          ? {}
          : {
              style: Object.fromEntries(
                Object.entries(style as Record<string, unknown>).map(
                  ([name, value]) => [
                    name,
                    typeof value === "number" ? `${value}px` : value,
                  ],
                ),
              ),
            }),
      },
      children,
    };
  };
const item = part(KozmosReact.AccordionItem, KozmosAccordionItem);
const content = part(KozmosReact.AccordionContent, KozmosAccordionContent);
const icon = (
  name: keyof typeof VueIcons & keyof typeof ReactIcons,
): Drawn => ({
  react: ReactIcons[name] as React.ElementType,
  vue: VueIcons[name] as Drawn["vue"],
});
/** A trigger, its `icon` and `label` React's node props and Vue's slots. */
const trigger = (
  props: Record<string, unknown>,
  title: string,
  { mark, label }: { mark?: Drawn; label?: string } = {},
): Drawn => {
  const { className, ...rest } = props;
  return slotted(
    KozmosReact.AccordionTrigger,
    KozmosAccordionTrigger,
    props,
    {
      default: [title],
      ...(mark ? { icon: [mark] } : {}),
      ...(label !== undefined ? { label: [label] } : {}),
    },
    className === undefined ? rest : { ...rest, class: className },
  );
};
const section = (
  value: string,
  title: string,
  body: Child[],
  {
    itemProps = {},
    triggerProps = {},
    contentProps = {},
    mark,
    label,
  }: {
    itemProps?: Record<string, unknown>;
    triggerProps?: Record<string, unknown>;
    contentProps?: Record<string, unknown>;
    mark?: Drawn;
    label?: string;
  } = {},
) =>
  item(
    { value, ...itemProps },
    trigger(triggerProps, title, { mark, label }),
    content(contentProps, ...body),
  );

const panel = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.Box,
  vue: KozmosBox,
  props: { style: { width: 408, maxWidth: "100%" } },
  vueProps: { style: { width: "408px", maxWidth: "100%" } },
  children,
});
const compact = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.DensityScope,
  vue: KozmosDensityScope,
  props: { density: "compact" },
  children,
});

const both = (tree: Drawn, keepIds: string[] = []) =>
  renderBoth(inTheme(tree), { keepIds });

const faq = () => [
  section("item-1", "Is it accessible?", [
    "Yes. It adheres to the WAI-ARIA design pattern.",
  ]),
  section("item-2", "Is it styled?", [
    "Yes. It comes with default styles that matches the other components' aesthetic.",
  ]),
  section("item-3", "Is it animated?", [
    "Yes. It's animated by default, but you can disable it if you prefer.",
  ]),
];
const sections = [
  { value: "details", icon: "Building02", title: "Building details" },
  { value: "location", icon: "Map01", title: "Location" },
  { value: "levels", icon: "LayersTwo01", title: "Levels" },
  { value: "plans", icon: "LayersThree01", title: "Floor plans" },
  { value: "review", icon: "Grid01", title: "Review" },
] as const;

describe("KozmosAccordion draws React's Accordion stories", () => {
  it("Default", async () => {
    const { react, vue } = await both(
      accordion(
        { type: "single", collapsible: true, className: "w-full" },
        ...faq(),
      ),
    );
    expect(react).toContain('data-orientation="vertical"');
    expect(vue).toBe(react);
  });

  it("Boxed: the first section open, the later ones disabled", async () => {
    const { react, vue } = await both(
      compact(
        panel(
          accordion(
            { type: "single", variant: "boxed", value: "details" },
            ...sections.map(({ value, icon: name, title }, index) =>
              section(
                value,
                title,
                [
                  {
                    react: KozmosReact.Stack,
                    vue: KozmosStack,
                    props: { gap: 3 },
                    children: [
                      {
                        react: KozmosReact.Input,
                        vue: KozmosInput,
                        props: {
                          "aria-label": `${title} name`,
                          placeholder: "Name",
                        },
                      },
                      {
                        react: KozmosReact.Button,
                        vue: KozmosButton,
                        children: ["Continue"],
                      },
                    ],
                  },
                ],
                {
                  itemProps: { disabled: index > 0 },
                  mark: icon(name),
                  label: `Step ${index + 1}/5`,
                },
              ),
            ),
          ),
        ),
      ),
    );
    expect(react).toContain("kozmos-accordion-boxed");
    expect(vue).toBe(react);
  });

  it("BoxedLoading", async () => {
    const { react, vue } = await both(
      compact(
        panel(
          accordion(
            {
              type: "single",
              variant: "boxed",
              collapsible: true,
              defaultValue: "details",
            },
            ...sections.map(({ value, icon: name, title }, index) =>
              section(value, title, ["The form for ", title, "."], {
                triggerProps: {
                  loading: value === "levels" || value === "plans",
                },
                mark: icon(name),
                label: `Step ${index + 1}/5`,
              }),
            ),
          ),
        ),
      ),
    );
    expect(react).toContain('aria-busy="true"');
    expect(vue).toBe(react);
  });

  it("BoxedStates", async () => {
    const mark = icon("Building02");
    const { react, vue } = await both(
      panel(
        accordion(
          {
            type: "single",
            variant: "boxed",
            collapsible: true,
            defaultValue: "open",
          },
          section("closed", "Building details", ["The form."], {
            mark,
            label: "Closed",
          }),
          section(
            "open",
            "Building details",
            ["The form, in the panel's flow."],
            {
              mark,
              label: "Open",
            },
          ),
          section("disabled", "Building details", ["The form."], {
            itemProps: { disabled: true },
            mark,
            label: "Disabled",
          }),
          section("loading", "Building details", ["The form."], {
            triggerProps: { loading: true },
            mark,
            label: "Loading",
          }),
          section("plain", "No icon and no label", ["The form."]),
        ),
      ),
    );
    expect(vue).toBe(react);
  });
});

describe("KozmosAccordion draws what React's Accordion draws", () => {
  const two = (options: Parameters<typeof section>[3] = {}) => [
    section("a", "Opening hours", ["9 to 5"], options),
    section("b", "Parking", ["Level -1"]),
  ];
  it.each([
    ["single, nothing open", { type: "single" }],
    ["single, open by default", { type: "single", defaultValue: "a" }],
    [
      "single, open and not collapsible: aria-disabled",
      { type: "single", defaultValue: "a", collapsible: false },
    ],
    [
      "single, collapsible",
      { type: "single", defaultValue: "a", collapsible: true },
    ],
    ["single, held", { type: "single", value: "b" }],
    ["single, held at none", { type: "single", value: "" }],
    ["multiple, nothing open", { type: "multiple" }],
    ["multiple, two open", { type: "multiple", defaultValue: ["a", "b"] }],
    ["multiple, held", { type: "multiple", value: ["b"] }],
    ["disabled", { type: "single", defaultValue: "a", disabled: true }],
    ["horizontal", { type: "single", orientation: "horizontal" }],
    ["right to left", { type: "single", dir: "rtl", defaultValue: "a" }],
    ["headings at level 2", { type: "single", headingLevel: 2 }],
    ["boxed", { type: "single", variant: "boxed", defaultValue: "b" }],
    [
      "boxed, an app's class",
      { type: "single", variant: "boxed", className: "kozmos-parity p-0" },
    ],
    ["an app's class", { type: "single", className: "kozmos-parity p-0" }],
    [
      "an app's id and attributes",
      { type: "single", id: "faq", "data-parity": "root", role: "list" },
    ],
  ] as const)("%s", async (_name, props) => {
    const { react, vue } = await both(accordion({ ...props }, ...two()), [
      "faq",
    ]);
    expect(vue).toBe(react);
  });

  it("a null model is none open, as React's empty value is", async () => {
    const { react } = await both(
      accordion({ type: "single", value: "" }, ...two()),
    );
    const { vue } = await renderBoth(
      inTheme({
        ...accordion({ type: "single" }, ...two()),
        vueProps: { type: "single", modelValue: null },
      }),
    );
    expect(vue).toBe(react);
  });

  it.each([
    ["a disabled item", { itemProps: { disabled: true } }],
    ["an item's class", { itemProps: { className: "kozmos-parity p-0" } }],
    [
      "an item's attributes",
      { itemProps: { id: "hours", "data-parity": "item", "data-state": "x" } },
    ],
    ["a trigger's level, 5", { triggerProps: { headingLevel: 5 } }],
    ["loading", { triggerProps: { loading: true } }],
    [
      "loading, with the app's disabled=false",
      { triggerProps: { loading: true, disabled: false } },
    ],
    [
      "a trigger's class and attributes",
      {
        triggerProps: {
          className: "kozmos-parity p-0",
          id: "hours-trigger",
          "aria-describedby": "note",
          "data-parity": "trigger",
        },
      },
    ],
    [
      "a content's class, style and attributes",
      {
        contentProps: {
          className: "kozmos-parity p-0",
          id: "hours-content",
          style: { marginTop: 1 },
          "data-parity": "content",
        },
      },
    ],
    ["a content kept drawn closed", { contentProps: { forceMount: true } }],
  ] as const)("%s", async (_name, options) => {
    const { react, vue } = await both(
      accordion(
        { type: "single", defaultValue: "b" },
        ...two(options as Parameters<typeof section>[3]),
      ),
      ["hours", "hours-trigger", "hours-content", "note"],
    );
    expect(vue).toBe(react);
  });

  it("an open item's content, loading: the content is left alone", async () => {
    const { react, vue } = await both(
      accordion(
        { type: "single", defaultValue: "a" },
        ...two({ triggerProps: { loading: true } }),
      ),
    );
    expect(react).toContain('aria-busy="true"');
    expect(vue).toBe(react);
  });

  it("a boxed trigger with no label still keeps the space between its lines", async () => {
    const { react, vue } = await both(
      accordion(
        { type: "single", variant: "boxed" },
        section("a", "Opening hours", ["9 to 5"], { mark: icon("Building02") }),
      ),
    );
    expect(vue).toBe(react);
  });
});

// Its key walks are many steps, each settled in both: up to 1.66 s a test on a
// Mac, so past vitest's 5 s on CI's runner.
describe(
  "KozmosAccordion, mounted, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    beforeAll(standIns);
    afterEach(unmountBoth);

    /** An accordion of three sections, its model held as an app holds it. */
    const ofThree = (
      rootProps: Record<string, unknown>,
      options: { disabled?: string; loading?: string } = {},
    ) => {
      // Drawn once: a slotted trigger is a component of its own, and one made
      // again on each drawing would be a new part each time, drawn afresh.
      const sections = ["a", "b", "c"].map((value) =>
        section(value, `Section ${value}`, [`Body ${value}`], {
          itemProps: options.disabled === value ? { disabled: true } : {},
          triggerProps: options.loading === value ? { loading: true } : {},
        }),
      );
      const reactPart = (props: Record<string, unknown>) =>
        React.createElement(
          KozmosReact.Accordion,
          props as never,
          ...sections.map((node) => toReact(node)),
        );
      const vuePart = defineComponent({
        inheritAttrs: false,
        setup:
          (_, { attrs }) =>
          () =>
            h(KozmosAccordion, attrs as never, () =>
              sections.map((node) => toVue(node)),
            ),
      });
      return { react: reactPart, vue: vuePart, props: rootProps };
    };

    const triggers = () => [
      ...document.querySelectorAll<HTMLButtonElement>("[aria-expanded]"),
    ];
    const press = (index: number) => () => triggers()[index].click();
    const focusOn = (index: number) => () => triggers()[index].focus();
    const key =
      (name: string, init: KeyboardEventInit = {}) =>
      () =>
        keyOn(document.activeElement!, name, init);
    const focusedIndex = () => () =>
      triggers().indexOf(document.activeElement as HTMLButtonElement);

    it("single, collapsible: a press opens, another closes, each reported", async () => {
      const own = ofThree({ type: "single", collapsible: true });
      const { heard, shots } = await inBoth({
        ...own,
        vueProps: { type: "single", collapsible: true },
        models: [
          {
            prop: "value",
            callback: "onValueChange",
            vueProp: "modelValue",
            listener: "onUpdate:modelValue",
            start: "",
          },
        ],
        steps: [press(0), press(0), press(1), press(2)],
      });
      expect(heard.react.models.value).toEqual([["a"], [""], ["b"], ["c"]]);
      expect(heard.vue).toEqual(heard.react);
      expect(heard.react.events[0]).toEqual({
        component: "Accordion",
        eventName: "accordion_toggled",
        properties: { value: "a" },
      });
      expect(shots.vue).toEqual(shots.react);
    });

    it("single, not collapsible: pressing the open item keeps it open, unreported", async () => {
      const own = ofThree({ type: "single" });
      const { heard, shots } = await inBoth({
        ...own,
        vueProps: { type: "single" },
        models: [
          {
            prop: "value",
            callback: "onValueChange",
            vueProp: "modelValue",
            listener: "onUpdate:modelValue",
            start: "a",
          },
        ],
        steps: [press(0), press(1)],
      });
      expect(heard.react.models.value).toEqual([["b"]]);
      expect(heard.vue).toEqual(heard.react);
      expect(shots.vue).toEqual(shots.react);
    });

    it("multiple, held by the app: each press adds or takes away", async () => {
      const own = ofThree({ type: "multiple" });
      const { heard, shots } = await inBoth({
        ...own,
        vueProps: { type: "multiple" },
        models: [
          {
            prop: "value",
            callback: "onValueChange",
            vueProp: "modelValue",
            listener: "onUpdate:modelValue",
            start: [],
          },
        ],
        steps: [press(0), press(2), press(0)],
      });
      expect(heard.react.models.value).toEqual([
        [["a"]],
        [["a", "c"]],
        [["c"]],
      ]);
      expect(heard.vue).toEqual(heard.react);
      expect(shots.vue).toEqual(shots.react);
    });

    it("multiple, its own: opens from default-value and reports each change", async () => {
      const own = ofThree({ type: "multiple", defaultValue: ["b"] });
      const { heard, shots } = await inBoth({
        ...own,
        vueProps: { type: "multiple", defaultValue: ["b"] },
        models: [
          {
            prop: "value",
            callback: "onValueChange",
            vueProp: "modelValue",
            listener: "onUpdate:modelValue",
            start: undefined,
            own: true,
          },
        ],
        steps: [press(1), press(0)],
      });
      expect(heard.react.models.value).toEqual([[[]], [["a"]]]);
      expect(heard.vue).toEqual(heard.react);
      expect(shots.vue).toEqual(shots.react);
    });

    it("update:modelValue, heard on the part, is what React's onValueChange hears", async () => {
      const reactHeard: unknown[][] = [];
      const vueHeard: unknown[][] = [];
      const host = () =>
        document.body.appendChild(document.createElement("div"));
      const reactRoot = createRoot(host());
      await act(async () =>
        reactRoot.render(
          React.createElement(
            KozmosReact.Accordion,
            {
              type: "multiple",
              onValueChange: (...args: unknown[]) => reactHeard.push(args),
            },
            toReact(section("a", "Section a", ["Body a"])),
          ),
        ),
      );
      await act(async () => triggers()[0].click());
      act(() => reactRoot.unmount());
      document.body.replaceChildren();
      const app = createApp({
        render: () =>
          h(
            KozmosAccordion,
            {
              type: "multiple",
              "onUpdate:modelValue": (...args: unknown[]) =>
                vueHeard.push(args),
            },
            () => [toVue(section("a", "Section a", ["Body a"]))],
          ),
      });
      app.mount(host());
      await nextTick();
      triggers()[0].click();
      await nextTick();
      app.unmount();
      expect(reactHeard).toEqual([[["a"]]]);
      expect(vueHeard).toEqual(reactHeard);
    });

    /** Where focus goes after each key, read in both. */
    async function focusPath(
      rootProps: Record<string, unknown>,
      keys: [string, KeyboardEventInit?][],
      options: { disabled?: string; loading?: string } = {},
    ) {
      const own = ofThree(rootProps, options);
      const path = { react: [] as number[], vue: [] as number[] };
      let side: "react" | "vue" = "react";
      const read = () => {
        path[side].push(focusedIndex()());
      };
      await inBoth({
        ...own,
        vueProps: rootProps,
        models: [],
        steps: [
          focusOn(0),
          ...keys.flatMap(([name, init]) => [key(name, init), read]),
          () => {
            side = "vue";
          },
        ],
      });
      return path;
    }

    it("the arrows, Home and End move along the triggers, looping, skipping a disabled one", async () => {
      const path = await focusPath(
        { type: "single" },
        [
          ["ArrowDown"],
          ["ArrowDown"],
          ["ArrowDown"],
          ["ArrowUp"],
          ["End"],
          ["Home"],
          ["ArrowRight"],
        ],
        { disabled: "b" },
      );
      expect(path.react).toEqual([2, 0, 2, 0, 2, 0, 0]);
      expect(path.vue).toEqual(path.react);
    });

    it("a loading trigger is passed by the arrows, and takes no press", async () => {
      const path = await focusPath(
        { type: "single" },
        [["ArrowDown"], ["ArrowUp"]],
        { loading: "b" },
      );
      expect(path.react).toEqual([2, 0]);
      expect(path.vue).toEqual(path.react);
      const own = ofThree(
        { type: "single", collapsible: true },
        { loading: "b" },
      );
      const { heard } = await inBoth({
        ...own,
        vueProps: { type: "single", collapsible: true },
        models: [
          {
            prop: "value",
            callback: "onValueChange",
            vueProp: "modelValue",
            listener: "onUpdate:modelValue",
            start: "",
          },
        ],
        steps: [press(1)],
      });
      expect(heard.react.models.value).toEqual([]);
      expect(heard.vue).toEqual(heard.react);
    });

    it("horizontal, right to left: the left arrow is next; up and down move nothing", async () => {
      const path = await focusPath(
        { type: "single", orientation: "horizontal", dir: "rtl" },
        [["ArrowLeft"], ["ArrowLeft"], ["ArrowRight"], ["ArrowDown"]],
      );
      expect(path.react).toEqual([1, 2, 1, 1]);
      expect(path.vue).toEqual(path.react);
    });

    it("a disabled accordion moves no focus", async () => {
      const path = await focusPath({ type: "single", disabled: true }, [
        ["ArrowDown"],
      ]);
      expect(path.vue).toEqual(path.react);
    });

    it("a key with the app's listener preventing it moves nothing", async () => {
      const prevent = (event: Event) => event.preventDefault();
      const own = ofThree({ type: "single", onKeyDown: prevent });
      const path = { react: [] as number[], vue: [] as number[] };
      let side: "react" | "vue" = "react";
      await inBoth({
        ...own,
        vueProps: { type: "single", onKeydown: prevent },
        models: [],
        steps: [
          focusOn(0),
          key("ArrowDown"),
          () => path[side].push(focusedIndex()()),
          () => {
            side = "vue";
          },
        ],
      });
      expect(path.react).toEqual([0]);
      expect(path.vue).toEqual(path.react);
    });
  },
);

describe("KozmosAccordion is drawn as Radix's, not on Reka UI's AccordionRoot", () => {
  // What React's stylesheet and Radix's attributes need, which Reka's
  // AccordionRoot (2.x) draws otherwise: the reason the parts are drawn
  // here as Radix draws them. Should Reka come to draw these as Radix
  // does, this fails, and the parts can be drawn on it.
  it("Reka names its sizes and its collection apart from Radix's", async () => {
    const reka = await vueToString(
      createSSRApp({
        render: () =>
          h(RekaAccordionRoot, { type: "single", defaultValue: "a" }, () => [
            h(RekaAccordionItem, { value: "a" }, () => [
              h(RekaAccordionHeader, null, () =>
                h(RekaAccordionTrigger, null, () => "A"),
              ),
              h(RekaAccordionContent, null, () => "Body"),
            ]),
          ]),
      }),
    );
    const radix = renderToString(
      React.createElement(
        KozmosReact.Accordion,
        { type: "single", defaultValue: "a" },
        React.createElement(
          KozmosReact.AccordionItem,
          { value: "a" },
          React.createElement(KozmosReact.AccordionTrigger, null, "A"),
          React.createElement(KozmosReact.AccordionContent, null, "Body"),
        ),
      ),
    );
    expect(radix).toContain("--radix-accordion-content-height");
    expect(reka).not.toContain("--radix-accordion-content-height");
    expect(reka).toContain("--reka-accordion-content-height");
    expect(radix).toContain("data-radix-collection-item");
    expect(reka).toContain("data-reka-collection-item");
    // The root's orientation, and the trigger's content named in a server render.
    expect(radix).toMatch(/^<div data-orientation="vertical"/);
    expect(reka).not.toMatch(/^<div[^>]*data-orientation/);
    expect(reka).toMatch(/aria-controls(=""|\s|>)/);
  });
});
