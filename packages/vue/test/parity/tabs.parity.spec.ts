// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactIcons from "@kozmos-ds/icons";
import * as VueIcons from "@kozmos-ds/icons/vue";
import { createApp, createSSRApp, defineComponent, h, nextTick } from "vue";
import { renderToString as vueToString } from "vue/server-renderer";
import {
  TabsContent as RekaTabsContent,
  TabsList as RekaTabsList,
  TabsRoot as RekaTabsRoot,
  TabsTrigger as RekaTabsTrigger,
} from "reka-ui";
import {
  KozmosButton,
  KozmosCard,
  KozmosCardContent,
  KozmosCardDescription,
  KozmosCardFooter,
  KozmosCardHeader,
  KozmosCardTitle,
  KozmosInput,
  KozmosLabel,
  KozmosTabs,
  KozmosTabsContent,
  KozmosTabsList,
  KozmosTabsTrigger,
  KozmosThemeProvider,
} from "../../src/index";
import { inBoth, keyOn, standIns, unmountBoth } from "./mounted-both";
import { STEPS_TIMEOUT } from "./overlays";
import { renderBoth, toReact, toVue, type Drawn } from "./render";
import { element, slotted } from "./slotted";

/**
 * React's Tabs stories draw the parts by hand: each is drawn here in both,
 * in a server render. Then the edges React's tests cover (Tabs.test.tsx):
 * a held value and `null`, a disabled tab, vertical and right to left, a
 * panel kept drawn, an icon over a tab's words and inside an `as-child`
 * tab, and an app's attributes on every part. Then, mounted: a press
 * chooses as the pointer goes down (not with Ctrl), `v-model` and
 * `tab_switched` as React's, the arrows, Home and End choosing as focus
 * moves (automatic) or only on Enter and Space (manual), right to left and
 * vertical, a disabled tab passed, and Tab onto the list landing on the
 * chosen tab. Last, why it is not drawn on Reka UI's TabsRoot.
 */
type Child = Drawn | string;

const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const px = (style: unknown) =>
  style === undefined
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
      };
const part =
  (react: React.ElementType, vue: Parameters<typeof h>[0]) =>
  (props: Record<string, unknown>, ...children: Child[]): Drawn => {
    const { className, style, value, htmlFor, tabIndex, ...rest } = props;
    const isRoot = react === KozmosReact.Tabs;
    return {
      react,
      vue: vue as Drawn["vue"],
      props,
      vueProps: {
        ...rest,
        ...(className === undefined ? {} : { class: className }),
        ...(htmlFor === undefined ? {} : { for: htmlFor }),
        ...(tabIndex === undefined ? {} : { tabindex: tabIndex }),
        ...(value === undefined
          ? {}
          : isRoot
            ? { modelValue: value }
            : { value }),
        ...px(style),
      },
      children,
    };
  };
const tabs = part(KozmosReact.Tabs, KozmosTabs);
const list = part(KozmosReact.TabsList, KozmosTabsList);
const content = part(KozmosReact.TabsContent, KozmosTabsContent);
const trigger = (
  props: Record<string, unknown>,
  words: Child[],
  icon?: Drawn,
): Drawn => {
  const { className, ...rest } = props;
  return slotted(
    KozmosReact.TabsTrigger,
    KozmosTabsTrigger,
    props,
    { default: words, ...(icon ? { icon: [icon] } : {}) },
    className === undefined ? rest : { ...rest, class: className },
  );
};
const glyph = (
  name: keyof typeof VueIcons & keyof typeof ReactIcons,
): Drawn => ({
  react: ReactIcons[name] as React.ElementType,
  vue: VueIcons[name] as Drawn["vue"],
});
const of = (
  react: React.ElementType,
  vue: Drawn["vue"],
  props: Record<string, unknown> = {},
  ...children: Child[]
): Drawn => ({
  ...part(react, vue as never)(props, ...children),
});

const both = (tree: Drawn, keepIds: string[] = []) =>
  renderBoth(inTheme(tree), { keepIds });

const field = (id: string, label: string, input: Record<string, unknown>) =>
  element("div", { className: "space-y-1" }, [
    of(KozmosReact.Label, KozmosLabel, { htmlFor: id }, label),
    of(KozmosReact.Input, KozmosInput, { id, ...input }),
  ]);
const card = (
  value: string,
  title: string,
  description: string,
  fields: Drawn[],
  save: string,
) =>
  content(
    { value },
    of(
      KozmosReact.Card,
      KozmosCard,
      {},
      of(
        KozmosReact.CardHeader,
        KozmosCardHeader,
        {},
        of(KozmosReact.CardTitle, KozmosCardTitle, {}, title),
        of(KozmosReact.CardDescription, KozmosCardDescription, {}, description),
      ),
      of(
        KozmosReact.CardContent,
        KozmosCardContent,
        { className: "space-y-2" },
        ...fields,
      ),
      of(
        KozmosReact.CardFooter,
        KozmosCardFooter,
        {},
        of(KozmosReact.Button, KozmosButton, {}, save),
      ),
    ),
  );

const families = [
  { value: "everything", label: "Everything", icon: "LayersThree01" },
  { value: "poi", label: "POI", icon: "MarkerPin01" },
  { value: "interior", label: "Interior asset", icon: "Package" },
  { value: "structural", label: "Structural", icon: "Building01" },
  { value: "virtual", label: "Virtual", icon: "Cube01" },
] as const;
const typeFamilyTabs = (dir?: "rtl", defaultValue = "poi") =>
  element("div", dir ? { dir } : {}, [
    tabs(
      { defaultValue, ...(dir ? { dir } : {}) },
      list(
        { "aria-label": "Type family" },
        ...families.map(({ value, label, icon }) =>
          trigger({ value }, [label], glyph(icon)),
        ),
      ),
      ...families.map(({ value, label }) =>
        content({ value }, "Types in ", label),
      ),
    ),
  ]);

describe("KozmosTabs draws React's Tabs stories", () => {
  it("Default", async () => {
    const { react, vue } = await both(
      tabs(
        { defaultValue: "account", className: "w-mobile" },
        list(
          { className: "grid w-full grid-cols-2" },
          trigger({ value: "account" }, ["Account"]),
          trigger({ value: "password" }, ["Password"]),
        ),
        card(
          "account",
          "Account",
          "Make changes to your account here. Click save when you're done.",
          [
            field("name", "Name", { defaultValue: "Pedro Duarte" }),
            field("username", "Username", { defaultValue: "@peduarte" }),
          ],
          "Save changes",
        ),
        card(
          "password",
          "Password",
          "Change your password here. After saving, you'll be logged out.",
          [
            field("current", "Current password", { type: "password" }),
            field("new", "New password", { type: "password" }),
          ],
          "Save password",
        ),
      ),
      ["name", "username", "current", "new"],
    );
    expect(react).toContain('role="tablist"');
    expect(vue).toBe(react);
  });

  it.each([
    ["Icon over label", typeFamilyTabs()],
    ["Icon over label, right to left", typeFamilyTabs("rtl")],
    [
      "Many tabs, narrow",
      element("div", { className: "w-80" }, [
        typeFamilyTabs(undefined, "structural"),
      ]),
    ],
    [
      "Many tabs, narrow, right to left",
      element("div", { className: "w-80" }, [
        typeFamilyTabs("rtl", "structural"),
      ]),
    ],
  ])("%s", async (_name, tree) => {
    const { react, vue } = await both(tree);
    expect(react).toContain('data-slot="tabs-trigger-icon"');
    expect(vue).toBe(react);
  });
});

describe("KozmosTabs draws what React's Tabs draws", () => {
  const three = (
    rootProps: Record<string, unknown>,
    own: {
      trigger?: Record<string, unknown>;
      list?: Record<string, unknown>;
      content?: Record<string, unknown>;
    } = {},
  ) =>
    tabs(
      rootProps,
      list(
        { "aria-label": "Level", ...own.list },
        trigger({ value: "1", ...own.trigger }, ["Level 1"]),
        trigger({ value: "2", disabled: true }, ["Level 2"]),
        trigger({ value: "3" }, ["Level 3"]),
      ),
      content({ value: "1", ...own.content }, "The first"),
      content({ value: "2" }, "The second"),
      content({ value: "3" }, "The third"),
    );
  it.each([
    ["nothing chosen", {}],
    ["chosen by default", { defaultValue: "3" }],
    ["held", { value: "3" }],
    ["held at none", { value: "" }],
    ["vertical", { defaultValue: "1", orientation: "vertical" }],
    ["right to left", { defaultValue: "1", dir: "rtl" }],
    ["manual", { defaultValue: "1", activationMode: "manual" }],
    [
      "an app's class and attributes",
      {
        defaultValue: "1",
        className: "kozmos-parity p-0",
        id: "levels",
        "data-parity": "root",
      },
    ],
  ] as const)("a root: %s", async (_name, props) => {
    const { react, vue } = await both(three({ ...props }), ["levels"]);
    expect(vue).toBe(react);
  });

  it("a null model is none chosen, as React's empty value is", async () => {
    const { react } = await both(three({ value: "" }));
    const { vue } = await renderBoth(
      inTheme({ ...three({}), vueProps: { modelValue: null } }),
    );
    expect(vue).toBe(react);
  });

  it.each([
    [
      "a list's class, style and attributes",
      {
        list: {
          className: "kozmos-parity h-12",
          style: { marginTop: 1 },
          id: "level-list",
          tabIndex: 3,
          "data-parity": "list",
        },
      },
    ],
    ["a list that does not loop", { list: { loop: false } }],
    [
      "a tab's class and attributes",
      {
        trigger: {
          className: "kozmos-parity px-0",
          id: "first",
          "aria-describedby": "note",
          "data-parity": "trigger",
        },
      },
    ],
    [
      "a panel's class, style and attributes",
      {
        content: {
          className: "kozmos-parity mt-0",
          style: { marginTop: 1 },
          id: "first-panel",
          tabIndex: -1,
          "data-parity": "content",
        },
      },
    ],
    ["a panel kept drawn", { content: { forceMount: true } }],
  ] as const)("%s", async (_name, own) => {
    const { react, vue } = await both(
      three({ defaultValue: "3" }, own as never),
      ["level-list", "first", "note", "first-panel"],
    );
    expect(vue).toBe(react);
  });

  it("an as-child tab, an icon inside it before its words", async () => {
    const asChild = (icon?: Drawn) =>
      tabs(
        { defaultValue: "map" },
        list(
          {},
          trigger(
            { value: "map", asChild: true },
            [element("a", { href: "/map" }, ["Map"])],
            icon,
          ),
          trigger({ value: "list" }, ["List"]),
        ),
        content({ value: "map" }, "The map"),
      );
    for (const tree of [asChild(), asChild(glyph("MarkerPin01"))]) {
      const { react, vue } = await both(tree);
      expect(react).toMatch(/<a [^>]*role="tab"/);
      expect(vue).toBe(react);
    }
  });
});

// Its key walks are many steps, each settled in both: 1.17 to 1.75 s a test on a
// Mac, so past vitest's 5 s on CI's runner.
describe("KozmosTabs, mounted, as React's", { timeout: STEPS_TIMEOUT }, () => {
  beforeAll(standIns);
  afterEach(unmountBoth);

  const ofThree = (options: { disabled?: string } = {}) => {
    const tree = () => [
      list(
        { "aria-label": "Level" },
        ...["1", "2", "3"].map((value) =>
          trigger(
            {
              value,
              ...(options.disabled === value ? { disabled: true } : {}),
            },
            [`Level ${value}`],
          ),
        ),
      ),
      ...["1", "2", "3"].map((value) => content({ value }, `Panel ${value}`)),
    ];
    // Drawn once: a slotted part is a component of its own, and one made
    // again on each drawing would be a new part each time, drawn afresh.
    const nodes = tree();
    return {
      react: (props: Record<string, unknown>) =>
        React.createElement(
          KozmosReact.Tabs,
          props as never,
          ...nodes.map((node) => toReact(node)),
        ),
      vue: defineComponent({
        inheritAttrs: false,
        setup:
          (_, { attrs }) =>
          () =>
            h(KozmosTabs, attrs as never, () =>
              nodes.map((node) => toVue(node)),
            ),
      }),
    };
  };
  const tabsNow = () => [
    ...document.querySelectorAll<HTMLButtonElement>("[role=tab]"),
  ];
  const down =
    (index: number, init: MouseEventInit = {}) =>
    () =>
      tabsNow()[index].dispatchEvent(
        new MouseEvent("mousedown", {
          bubbles: true,
          cancelable: true,
          button: 0,
          ...init,
        }),
      );
  const focusOn = (index: number) => () => tabsNow()[index].focus();
  const key =
    (name: string, init: KeyboardEventInit = {}) =>
    () =>
      keyOn(document.activeElement!, name, init);
  const model = (start: unknown, own = false) => ({
    prop: "value",
    callback: "onValueChange",
    vueProp: "modelValue",
    listener: "onUpdate:modelValue",
    start,
    own,
  });

  it("a press chooses as the pointer goes down; with Ctrl it does not", async () => {
    const { heard, shots } = await inBoth({
      ...ofThree(),
      props: { defaultValue: "1" },
      vueProps: { defaultValue: "1" },
      models: [model(undefined, true)],
      steps: [down(1), down(2, { ctrlKey: true }), down(2), down(2)],
    });
    expect(heard.react.models.value).toEqual([["2"], ["3"]]);
    expect(heard.vue).toEqual(heard.react);
    expect(heard.react.events[0]).toEqual({
      component: "Tabs",
      eventName: "tab_switched",
      properties: { value: "2" },
    });
    expect(shots.vue).toEqual(shots.react);
  });

  it("held by the app: what it hears, and what it draws", async () => {
    const { heard, shots } = await inBoth({
      ...ofThree(),
      props: {},
      vueProps: {},
      models: [model("1")],
      steps: [down(2), down(0)],
    });
    expect(heard.react.models.value).toEqual([["3"], ["1"]]);
    expect(heard.vue).toEqual(heard.react);
    expect(shots.vue).toEqual(shots.react);
  });

  /** Where focus goes, and what is chosen, after each key. */
  async function keys(
    rootProps: Record<string, unknown>,
    pressed: [string, KeyboardEventInit?][],
    options: { disabled?: string } = {},
  ) {
    const path = { react: [] as string[], vue: [] as string[] };
    let side: "react" | "vue" = "react";
    const read = () => {
      const all = tabsNow();
      path[side].push(
        `${all.indexOf(document.activeElement as HTMLButtonElement)}:${all.findIndex((tab) => tab.getAttribute("aria-selected") === "true")}`,
      );
    };
    const { heard, shots } = await inBoth({
      ...ofThree(options),
      props: rootProps,
      vueProps: rootProps,
      models: [model(undefined, true)],
      steps: [
        focusOn(0),
        read,
        ...pressed.flatMap(([name, init]) => [key(name, init), read]),
        () => {
          side = "vue";
        },
      ],
    });
    return { path, heard, shots };
  }

  it("automatic: the arrows, Home and End move focus and choose, looping, past a disabled tab", async () => {
    const { path, heard, shots } = await keys(
      { defaultValue: "1" },
      [["ArrowRight"], ["ArrowRight"], ["ArrowLeft"], ["End"], ["Home"]],
      { disabled: "2" },
    );
    expect(path.react).toEqual(["0:0", "2:2", "0:0", "2:2", "2:2", "0:0"]);
    expect(path.vue).toEqual(path.react);
    expect(heard.vue).toEqual(heard.react);
    expect(shots.vue).toEqual(shots.react);
  });

  it("manual: the arrows move focus only; Enter and Space choose", async () => {
    const { path, heard } = await keys(
      { defaultValue: "1", activationMode: "manual" },
      [["ArrowRight"], ["Enter"], ["ArrowRight"], [" "]],
    );
    expect(path.react).toEqual(["0:0", "1:0", "1:1", "2:1", "2:2"]);
    expect(path.vue).toEqual(path.react);
    expect(heard.vue).toEqual(heard.react);
  });

  it("right to left, the left arrow is next; vertical, the down arrow", async () => {
    const rtl = await keys({ defaultValue: "1", dir: "rtl" }, [
      ["ArrowLeft"],
      ["ArrowRight"],
    ]);
    expect(rtl.path.react).toEqual(["0:0", "1:1", "0:0"]);
    expect(rtl.path.vue).toEqual(rtl.path.react);
    const vertical = await keys(
      { defaultValue: "1", orientation: "vertical" },
      [["ArrowDown"], ["ArrowRight"], ["ArrowUp"]],
    );
    expect(vertical.path.react).toEqual(["0:0", "1:1", "1:1", "0:0"]);
    expect(vertical.path.vue).toEqual(vertical.path.react);
  });

  it("Tab onto the list lands on the chosen tab", async () => {
    const landed = { react: "", vue: "" };
    let side: "react" | "vue" = "react";
    await inBoth({
      ...ofThree(),
      props: { defaultValue: "3" },
      vueProps: { defaultValue: "3" },
      models: [],
      steps: [
        () => document.querySelector<HTMLElement>("[role=tablist]")!.focus(),
        () => {
          landed[side] = document.activeElement?.textContent ?? "";
          side = "vue";
        },
      ],
    });
    expect(landed.react).toBe("Level 3");
    expect(landed.vue).toBe(landed.react);
  });

  it("update:modelValue, heard on the part, is what React's onValueChange hears", async () => {
    const reactHeard: unknown[][] = [];
    const vueHeard: unknown[][] = [];
    const host = () => document.body.appendChild(document.createElement("div"));
    const three = ofThree();
    const reactRoot = createRoot(host());
    await act(async () =>
      reactRoot.render(
        React.createElement(three.react, {
          defaultValue: "1",
          onValueChange: (...args: unknown[]) => reactHeard.push(args),
        }),
      ),
    );
    await act(async () => down(1)());
    act(() => reactRoot.unmount());
    document.body.replaceChildren();
    const app = createApp({
      render: () =>
        h(
          KozmosTabs,
          {
            defaultValue: "1",
            "onUpdate:modelValue": (...args: unknown[]) => vueHeard.push(args),
          },
          () => [
            toVue(
              list(
                {},
                trigger({ value: "1" }, ["Level 1"]),
                trigger({ value: "2" }, ["Level 2"]),
              ),
            ),
          ],
        ),
    });
    app.mount(host());
    await nextTick();
    down(1)();
    await nextTick();
    app.unmount();
    expect(reactHeard).toEqual([["2"]]);
    expect(vueHeard).toEqual(reactHeard);
  });
});

describe("KozmosTabs is drawn as Radix's, not on Reka UI's TabsRoot", () => {
  // What Radix's attributes say, which Reka's TabsRoot (2.x) draws
  // otherwise: the reason the parts are drawn here as Radix draws them.
  // Should Reka come to draw these as Radix does, this fails.
  it("Reka's tabs name no panel, and mark themselves apart from Radix's", async () => {
    const reka = await vueToString(
      createSSRApp({
        render: () =>
          h(RekaTabsRoot, { defaultValue: "a" }, () => [
            h(RekaTabsList, null, () => [
              h(RekaTabsTrigger, { value: "a" }, () => "A"),
            ]),
            h(RekaTabsContent, { value: "a" }, () => "Panel"),
          ]),
      }),
    );
    const radix = renderToString(
      React.createElement(
        KozmosReact.Tabs,
        { defaultValue: "a" },
        React.createElement(
          KozmosReact.TabsList,
          null,
          React.createElement(KozmosReact.TabsTrigger, { value: "a" }, "A"),
        ),
        React.createElement(KozmosReact.TabsContent, { value: "a" }, "Panel"),
      ),
    );
    expect(radix).toMatch(/<button[^>]*aria-controls="[^"]+"/);
    expect(reka).not.toMatch(/<button[^>]*aria-controls/);
    expect(radix).toContain("data-radix-collection-item");
    expect(reka).toContain("data-reka-collection-item");
    expect(reka).toMatch(/<button[^>]*data-active/);
    expect(reka).toMatch(
      /role="tablist"[^>]*dir=|dir="ltr"[^>]*role="tablist"/,
    );
  });
});
