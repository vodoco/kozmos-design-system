// @vitest-environment jsdom
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h, type Component } from "vue";
import { compileTemplate } from "vue/compiler-sfc";
import React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { KozmosButton } from "../index";
import * as Bridge from "./index";
// React's Search, SaveLocationCard and RouteOptionCard through the bridge's
// adapter, as the bridge mounted them before their native ports: the specs'
// text field, their card with a boolean of its own and their button
// (test/bridged-parts.ts).
import {
  HTML_BOOLEANS,
  OWN_TAKES,
  ownParts,
  KozmosRouteOptionCard,
  KozmosSaveLocationCard,
  KozmosSearch,
  KozmosToggleButton,
} from "../../test/bridged-parts";
import { ADAPTER_BOOLEANS, PART_BOOLEANS } from "./part-takes";
import {
  bridgeOf,
  createVueWrapper,
  withBooleans,
  type Booleans,
} from "./react-adapter";
import {
  REPOSITORY,
  computeTakes,
  hyphenate,
  importedParts,
  spellingsOf,
} from "../../scripts/bridge-takes.mjs";
import {
  $,
  bridgedParts,
  bridgeIndexParts,
  eventually,
  mount,
  settle,
  unmount,
} from "../../test/react-bridge-harness";

// Boolean props through the React bridge (react-adapter.ts). A bare
// attribute in a template (`<KozmosRouteOptionCard disabled>`) reaches the
// wrapper as `disabled: ""`, and React reads "" as false: the part was not
// disabled. A boolean prop now follows Vue's rule for a declared Boolean
// prop: absent, React is not given it, so React's default applies; bare, or
// with its own name as its value (`disabled="disabled"`), it is true; bound
// (`:disabled="false"`), React is given the value as it is. A prop boolean
// in a union with literals only (`aria-hidden`, `aria-pressed`) is
// read as Vue reads a `[Boolean, String]` prop, Boolean first: bare or by
// its name it is true. One in a union with free text (`error: boolean |
// string`) is read String first: "" and its name are its strings. A model whose React
// prop is a boolean is read the same way, by its own name. Which props are
// boolean is read from React's types (part-takes.ts,
// scripts/bridge-takes.mjs).

const fruit = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
];
const option = {
  id: "quickest",
  label: "Quickest",
  durationSeconds: 240,
  durationLabel: "4 min",
  distanceMetres: 150,
  distanceLabel: "150 m",
  preference: "quickest",
  selected: false,
  available: true,
};
const noop = () => {};

const page = (template: string, own: Record<string, Component> = {}) =>
  defineComponent({
    components: {
      ...(Bridge as Record<string, Component>),
      KozmosButton,
      KozmosRouteOptionCard,
      KozmosSaveLocationCard,
      KozmosSearch,
      ...own,
    },
    setup: () => ({ option, fruit }),
    template,
  });

/** What React was last given as the props of `part`, while `run` drew it. */
async function propsOf(part: unknown, run: () => void) {
  const created = vi.spyOn(React, "createElement");
  const last = () => {
    const calls = created.mock.calls.filter(([type]) => type === part);
    const props = calls.at(-1)?.[1] as Record<string, unknown> | undefined;
    if (!props) throw new Error("the part was never drawn");
    return props;
  };
  try {
    run();
    await eventually(last);
    // A fixed wait once it is drawn: the last draw is what React was given.
    await settle();
    return last();
  } finally {
    created.mockRestore();
  }
}

// --------------------------------------------------------------------------
// A sample of parts, drawn: what each attribute makes of the part.
// --------------------------------------------------------------------------

interface Case {
  /** The wrapper, and the React part it mounts. */
  name: string;
  part: unknown;
  /** React's prop, and the attribute a template writes for it. */
  prop: string;
  attribute: string;
  /** The template, with the attribute in it. */
  template: (attribute: string) => string;
  /** Whether the part drew the prop as true. */
  drawn: () => boolean;
  /** React's own default for it: what an absent attribute leaves. */
  byDefault: boolean;
  /** A string its type takes, which reaches React as it is. */
  text?: string;
}

const CASES: Case[] = [
  // A button, the specs' own since RouteOptionCard's port (Vue SDK S6): the
  // bridge has none left.
  {
    name: "KozmosRouteOptionCard",
    part: KozmosReact.RouteOptionCard,
    prop: "disabled",
    attribute: "disabled",
    template: (a) => `<KozmosRouteOptionCard :option="option" ${a} />`,
    drawn: () => $<HTMLButtonElement>("button")!.disabled,
    byDefault: false,
  },
  // A card's own boolean: MapControlButton's pressed was the example until
  // its port (Vue SDK S2), and no bridged part draws one of its own since
  // SaveLocationCard's (Vue SDK S3), which the specs mount themselves.
  {
    name: "KozmosSaveLocationCard",
    part: KozmosReact.SaveLocationCard,
    prop: "isSaved",
    attribute: "is-saved",
    template: (a) => `<KozmosSaveLocationCard ${a} />`,
    drawn: () => !!document.body.textContent?.includes("Remove Location"),
    byDefault: false,
  },
  {
    name: "KozmosSearch",
    part: KozmosReact.Search,
    prop: "required",
    attribute: "required",
    template: (a) => `<KozmosSearch aria-label="Gate" ${a} />`,
    drawn: () => $<HTMLInputElement>("input")!.required,
    byDefault: false,
  },
  {
    name: "KozmosSearch",
    part: KozmosReact.Search,
    prop: "readOnly",
    attribute: "read-only",
    template: (a) => `<KozmosSearch aria-label="Gate" ${a} />`,
    drawn: () => $<HTMLInputElement>("input")!.readOnly,
    byDefault: false,
  },
];

describe("a boolean prop's attribute, as Vue reads a declared Boolean prop", () => {
  it.each(CASES.map((c) => [`${c.name} ${c.attribute}`, c] as const))(
    '%s: bare is true, absent is React\'s default and not given, :x="false" is false, its name is true',
    async (_, c) => {
      const draw = async (attribute: string) => {
        const given = await propsOf(c.part, () =>
          mount(page(c.template(attribute))),
        );
        const drawn = c.drawn();
        const text = document.body.textContent;
        unmount();
        return { given, drawn, text };
      };

      const bare = await draw(c.attribute);
      expect(bare.given[c.prop]).toBe(true);
      expect(bare.drawn).toBe(true);

      // Never false: React's own default decides.
      const absent = await draw("");
      expect(c.prop in absent.given).toBe(false);
      expect(absent.drawn).toBe(c.byDefault);

      const off = await draw(`:${c.attribute}="false"`);
      expect(off.given[c.prop]).toBe(false);
      expect(off.drawn).toBe(false);

      const on = await draw(`:${c.attribute}="true"`);
      expect(on.given[c.prop]).toBe(true);

      const named = await draw(`${c.attribute}="${hyphenate(c.prop)}"`);
      // A union's too: Boolean first, as Vue reads `[Boolean, String]`.
      expect(named.given[c.prop]).toBe(true);
      expect(named.drawn).toBe(true);

      if (c.text) {
        const text = await draw(`${c.attribute}="${c.text}"`);
        expect(text.given[c.prop]).toBe(c.text);
        expect(text.drawn).toBe(true);
        expect(text.text).toContain(c.text);
      }
      // No spelling of the prop but React's reaches React.
      for (const { given } of [bare, off, named])
        expect(
          Object.keys(given).filter(
            (key) => key !== c.prop && spellingsOf(c.prop).includes(key),
          ),
        ).toEqual([]);
    },
  );
});

describe("a boolean prop's attribute, in any spelling a template gives it", () => {
  // Vue keeps an attribute as the template spells it: an SFC's `readOnly`,
  // a kebab-case `read-only`, and an in-DOM template's `readonly`, which the
  // browser writes in small letters. Each is React's `readOnly`.
  // A bridged field: Combobox was the example until its port (wave V2).
  it.each(["readOnly", "read-only", "readonly"])(
    "KozmosSearch %s is React's readOnly",
    async (attribute) => {
      const given = await propsOf(KozmosReact.Search, () =>
        mount(page(`<KozmosSearch aria-label="Gate" ${attribute} />`)),
      );
      expect(given.readOnly).toBe(true);
      expect(
        Object.keys(given).filter((key) => /^read-?only$/i.test(key)),
      ).toEqual(["readOnly"]);
      await eventually(() =>
        expect($<HTMLInputElement>("input")?.readOnly).toBe(true),
      );
    },
  );

  it("React's own spelling wins over another given beside it", async () => {
    const given = await propsOf(KozmosReact.Search, () =>
      mount(() =>
        h(KozmosSearch, {
          "aria-label": "Gate",
          "read-only": "",
          readOnly: false,
        }),
      ),
    );
    expect(given.readOnly).toBe(false);
    expect("read-only" in given).toBe(false);
  });

  it("of two spellings neither of which is React's, the last given wins", () => {
    const input = bridgeOf(KozmosSearch)!.booleans!;
    expect(withBooleans({ readonly: "", "read-only": false }, input)).toEqual({
      readOnly: false,
    });
    expect(withBooleans({ "read-only": false, readonly: "" }, input)).toEqual({
      readOnly: true,
    });
  });
});

describe("Button", () => {
  // A part of a consumer's own has no types at runtime: its wrapper names
  // its boolean props, and reads each as Vue's own KozmosButton, which
  // declares them as Boolean props, does.
  const MyButton = createVueWrapper(
    KozmosReact.Button,
    {},
    { booleans: { flags: ["disabled", "isLoading"] } },
  );
  const drawn = () => ({
    disabled: $<HTMLButtonElement>("button")!.disabled,
    loading: $(".kozmos-button-loader") !== null,
  });

  it("a consumer's createVueWrapper(Button) that names its booleans draws each as Vue's KozmosButton does; one that names none passes them on as Vue gives them", async () => {
    for (const [attribute, expected] of [
      ["disabled", { disabled: true }],
      ["", {}],
      [':disabled="false"', { disabled: false }],
      ['disabled="disabled"', { disabled: true }],
      ["is-loading", { isLoading: true }],
      ['is-loading="is-loading"', { isLoading: true }],
      [':is-loading="false"', { isLoading: false }],
    ] as const) {
      mount(page(`<KozmosButton ${attribute}>Go</KozmosButton>`));
      await settle();
      const vue = drawn();
      unmount();
      const given = await propsOf(KozmosReact.Button, () =>
        mount(
          defineComponent({
            components: { MyButton },
            template: `<MyButton ${attribute}>Go</MyButton>`,
          }),
        ),
      );
      expect(
        Object.fromEntries(
          Object.entries(given).filter(([key]) =>
            /^(disabled|is-?loading)$/i.test(key),
          ),
        ),
        attribute,
      ).toEqual(expected);
      expect(drawn(), attribute).toEqual(vue);
      unmount();
    }

    const Plain = createVueWrapper(KozmosReact.Button);
    const given = await propsOf(KozmosReact.Button, () =>
      mount(() => h(Plain, { disabled: "" }, () => "Go")),
    );
    expect(given.disabled).toBe("");
    expect(bridgeOf(Plain)!.booleans).toEqual({
      flags: [],
      unions: [],
      texts: [],
    });
    expect(bridgeOf(MyButton)!.booleans).toEqual({
      flags: ["disabled", "isLoading"],
      unions: [],
      texts: [],
    });
  });
});

describe("a model whose React prop is a boolean", () => {
  // Each wrapper's declared models whose React prop is a boolean, and
  // `open` and `checked` (RADIX_MODELS), which arrive as attributes: each is
  // read as a boolean attribute is, by the model's own name.
  const booleanModels = () =>
    [...bridgedParts(), ...ownParts()].flatMap(({ name, bridge }) =>
      Object.entries(bridge!.models)
        .filter(([, binding]) =>
          [
            ...bridge!.booleans.flags,
            ...bridge!.booleans.unions,
            ...bridge!.booleans.texts,
          ].includes(binding.prop),
        )
        .map(([model, binding]) => `${name} ${model} → ${binding.prop}`),
    );

  // The specs' own ToggleButton has one, and no bridged part since
  // MapControlsGroup's port (Vue SDK S2): beside it, a consumer's own wrapper
  // of React's part, which names its model and its booleans, is the example,
  // as it is Button's above.
  const MyControls = createVueWrapper(
    KozmosReact.MapControlsGroup,
    {
      stepFree: {
        prop: "stepFree",
        callback: "onStepFreeChange",
        empty: false,
      },
    },
    { booleans: { flags: ["locationRevealOnChange", "stepFree"] } },
  );

  it("the declared ones, each bound with its listener: React is given the model's value", async () => {
    expect(booleanModels()).toEqual(["KozmosToggleButton pressed → pressed"]);
    for (const [name, model, component] of [
      ["MyControls", "stepFree", MyControls as Component],
      ["KozmosToggleButton", "pressed", KozmosToggleButton as Component],
    ] as const)
      for (const value of [false, true]) {
        const bridge = bridgeOf(component)!;
        const given = await propsOf(bridge.part, () =>
          mount(() =>
            h(component, {
              "aria-label": "Part",
              [model]: value,
              [`onUpdate:${model}`]: noop,
            }),
          ),
        );
        expect(given[bridge.models[model].prop], `${name} ${model}`).toBe(
          value,
        );
        unmount();
      }
  });

  const MODELS: {
    name: string;
    part: unknown;
    attribute: string;
    prop: string;
    template: (attribute: string) => string;
    drawn?: () => boolean;
  }[] = [
    {
      name: "MyControls",
      part: KozmosReact.MapControlsGroup,
      attribute: "step-free",
      prop: "stepFree",
      template: (a) => `<MyControls label="Map controls" ${a} />`,
    },
  ];

  it.each(MODELS.map((m) => [`${m.name} ${m.attribute}`, m] as const))(
    '%s without v-model: bare or by its name is true, absent is not given, :x="false" is false, :x="true" true',
    async (_, m) => {
      for (const [attribute, expected] of [
        [m.attribute, true],
        [`${m.attribute}="${m.attribute}"`, true],
        ["", undefined],
        [`:${m.attribute}="false"`, false],
        [`:${m.attribute}="true"`, true],
      ] as const) {
        const given = await propsOf(m.part, () =>
          mount(page(m.template(attribute), { MyControls })),
        );
        expect(given[m.prop], attribute || "absent").toBe(expected);
        if (expected === undefined)
          expect(m.prop in given, "absent").toBe(false);
        if (m.drawn) expect(m.drawn(), attribute || "absent").toBe(!!expected);
        unmount();
      }
    },
  );
});

describe("a union, read Boolean first as Vue reads a [Boolean, String] prop", () => {
  it.each([
    ['aria-hidden="aria-hidden"', true, "true"],
    ["aria-hidden", true, "true"],
    ['aria-hidden="false"', "false", "false"],
  ] as const)(
    // A button, the specs' own since its port (Vue SDK S6).
    "KozmosRouteOptionCard %s: React is given %s, the DOM aria-hidden=%s",
    async (attribute, expected, dom) => {
      const given = await propsOf(KozmosReact.RouteOptionCard, () =>
        mount(page(`<KozmosRouteOptionCard :option="option" ${attribute} />`)),
      );
      expect(given["aria-hidden"]).toBe(expected);
      expect($("button")!.getAttribute("aria-hidden")).toBe(dom);
    },
  );
});

describe("a union with free text, read String first as Vue reads a [String, Boolean] prop", () => {
  // `error: boolean | string`: "" and its own name are its strings. A
  // bound empty message (`:error="msg"` while msg is "") sets no error, as
  // on main; `:error="true"` sets one with no message.
  it.each([
    [`:error="''"`, "", false, ""],
    ["error", "", false, ""],
    [':error="true"', true, true, ""],
    [`:error="'Required'"`, "Required", true, "Required"],
    ['error="Required"', "Required", true, "Required"],
    ['error="error"', "error", true, "error"],
    [':error="false"', false, false, ""],
  ] as const)(
    "KozmosSearch %s: React is given %j, aria-invalid is %s",
    async (attribute, expected, invalid, message) => {
      const given = await propsOf(KozmosReact.Search, () =>
        mount(page(`<KozmosSearch aria-label="Gate" ${attribute} />`)),
      );
      expect(given.error).toBe(expected);
      expect($("input")!.getAttribute("aria-invalid") === "true").toBe(invalid);
      if (message) expect(document.body.textContent).toContain(message);
    },
  );

  // DynamicIsland's framer-motion props were the bridge's own free-text and
  // union booleans until GAP-293 (30 Nov) took framer-motion out; Search's
  // `error` is the free text the bridged parts read now, and this part is
  // described as DynamicIsland was.
  it('a free-text boolean: animate="animate" and a bare animate are its strings', () => {
    const island = { flags: [], unions: ["drag"], texts: ["animate"] };
    expect(withBooleans({ animate: "animate" }, island)).toEqual({
      animate: "animate",
    });
    expect(withBooleans({ animate: "" }, island)).toEqual({ animate: "" });
    expect(withBooleans({ drag: "" }, island)).toEqual({ drag: true });
    expect(withBooleans({ drag: "x" }, island)).toEqual({ drag: "x" });
    // Vue compiles a bound string literal to what the attribute gives, so
    // the two are read alike.
    const props = (template: string) =>
      /_createBlock\(_component_X, (\{[^}]*\})/.exec(
        compileTemplate({ source: template, id: "x", filename: "x.vue" }).code,
      )?.[1];
    expect(props(`<X :animate="'animate'" />`)?.replace(/'/g, '"')).toBe(
      props(`<X animate="animate" />`),
    );
  });
});

// --------------------------------------------------------------------------
// The table: part-takes.ts's booleans, generated from React's built
// declarations by scripts/bridge-takes.mjs.
// --------------------------------------------------------------------------

describe("which props of each part are booleans", () => {
  // The parts the bridge's index imports, none since every part has its Vue
  // port, and the specs' own (test/bridged-parts.ts), as Listeners.spec.ts
  // reads them.
  const imported = importedParts();
  const table = computeTakes(REPOSITORY, {
    parts: [...imported, ...Object.keys(OWN_TAKES)],
  });
  const sorted = ({ flags, unions, texts }: Booleans) => ({
    texts: [...texts].sort(),
    flags: [...flags].sort(),
    unions: [...unions].sort(),
  });
  /** What a part is described by: part-takes.ts's entry, or the specs' own. */
  const describedAs = (name: string) =>
    PART_BOOLEANS.get(KozmosReact[name as keyof typeof KozmosReact]) ??
    OWN_TAKES[name]?.booleans;
  /** That, for each React export the computed table names, sorted. */
  const byName = () =>
    Object.fromEntries(
      Object.keys(table.booleans.parts).map((name) => {
        const entry = describedAs(name);
        return [name, entry && sorted(entry)];
      }),
    );
  /** Every description there is: the bridge's, its adapters' and the specs'. */
  const every = () => [
    ...PART_BOOLEANS.values(),
    ...Object.values(ADAPTER_BOOLEANS),
    ...Object.values(OWN_TAKES).map(({ booleans }) => booleans),
  ];

  it("part-takes.ts's booleans, and the specs' own parts', are what React's types say (else run pnpm --filter @kozmos-ds/vue bridge:takes)", () => {
    // It read exactly the bridge's parts, as its index declares them, and
    // the specs' own: none missed, and not nothing.
    expect(Object.keys(table.booleans.parts).sort()).toEqual(
      [...bridgeIndexParts().react, ...Object.keys(OWN_TAKES)].sort(),
    );
    expect(byName()).toEqual(table.booleans.parts);
    // part-takes.ts lists the parts the index imports, and no other.
    expect([...PART_BOOLEANS.keys()]).toEqual(
      imported.map((name) => KozmosReact[name as keyof typeof KozmosReact]),
    );
    expect(
      Object.fromEntries(
        Object.entries(ADAPTER_BOOLEANS).map(([name, entry]) => [
          name,
          sorted(entry),
        ]),
      ),
    ).toEqual(table.booleans.adapters);
    // Nothing is listed twice, nor as both kinds.
    for (const entry of every()) {
      const all = [...entry.flags, ...entry.unions, ...entry.texts];
      expect(new Set(all).size).toBe(all.length);
    }
  }, 60_000);

  it("is exact both ways: every spelling of each boolean is it, bare or by its name true, and an attribute that spells none is passed on as it is", () => {
    const wrong: string[] = [];
    const entries: [string, Booleans, Booleans][] = [
      ...Object.entries(table.booleans.parts).map(
        ([name, computed]) =>
          [name, computed, describedAs(name)] as [string, Booleans, Booleans],
      ),
      ...Object.entries(table.booleans.adapters).map(
        ([name, computed]) =>
          [name, computed, ADAPTER_BOOLEANS[name]] as [
            string,
            Booleans,
            Booleans,
          ],
      ),
    ];
    const names = new Set(
      entries.flatMap(([, { flags, unions, texts }]) => [
        ...flags,
        ...unions,
        ...texts,
      ]),
    );
    for (const name of ["value", "label", "children", "variant", "class"])
      names.add(name);
    for (const [name, computed, runtime] of entries) {
      const kinds = new Map<string, [string, boolean]>();
      for (const [props, cast] of [
        [computed.flags, true],
        [computed.unions, true],
        [computed.texts, false],
      ] as const)
        for (const prop of props)
          for (const spelling of spellingsOf(prop))
            kinds.set(spelling, [prop, cast]);
      const check = (key: string, value: unknown, expected: object) => {
        const read = withBooleans({ [key]: value }, runtime);
        if (JSON.stringify(read) !== JSON.stringify(expected))
          wrong.push(
            `${name} ${key}=${JSON.stringify(value)}: ${JSON.stringify(read)}`,
          );
      };
      for (const prop of names)
        for (const key of spellingsOf(prop)) {
          const kind = kinds.get(key);
          if (!kind) {
            check(key, "", { [key]: "" });
            continue;
          }
          const [boolean, cast] = kind;
          check(key, "", { [boolean]: cast ? true : "" });
          check(key, false, { [boolean]: false });
          check(key, true, { [boolean]: true });
          check(key, hyphenate(boolean), {
            [boolean]: cast ? true : hyphenate(boolean),
          });
          check(key, boolean.toLowerCase(), {
            [boolean]: cast ? true : boolean.toLowerCase(),
          });
          check(key, "maybe", { [boolean]: "maybe" });
        }
    }
    // It read exactly the bridge's parts, as its index declares them, and
    // the specs' own: none missed, and not nothing.
    expect(
      entries
        .map(([name]) => name)
        .filter((name) => !(name in table.booleans.adapters))
        .sort(),
    ).toEqual([...bridgeIndexParts().react, ...Object.keys(OWN_TAKES)].sort());
    expect(wrong).toEqual([]);
  }, 60_000);

  it("describes every Kozmos* export's part, and the specs' own", () => {
    const parts = bridgedParts();
    // It read exactly the bridge's parts, as its index declares them.
    expect(parts.map((part) => part.name).sort()).toEqual(
      bridgeIndexParts().vue,
    );
    const undescribed = [...parts, ...ownParts()]
      .filter(({ bridge, react }) => {
        const part = bridge?.part as { name?: string } | undefined;
        return (
          !bridge ||
          (bridge.booleans !== PART_BOOLEANS.get(part) &&
            bridge.booleans !== OWN_TAKES[react ?? ""]?.booleans &&
            bridge.booleans !== ADAPTER_BOOLEANS[part?.name ?? ""])
        );
      })
      .map(({ name }) => name);
    expect(undescribed).toEqual([]);
  });

  it("no spelling of a boolean is a listener's key, which would never reach it", () => {
    const listeners = every()
      .flatMap(({ flags, unions, texts }) => [...flags, ...unions, ...texts])
      .flatMap(spellingsOf)
      .filter((key) => /^on[^a-z]/.test(key));
    expect(listeners).toEqual([]);
  });

  // React's types decide, however a part writes its props: a union of
  // props types, an Omit<>, an intersection, a forwardRef. A slot (a prop
  // that takes any ReactNode) and a prop that takes `false` but never `true`
  // are not booleans; two props one attribute would name fail generation.
  const FIXTURE = path.join(
    REPOSITORY,
    "packages/react/dist/bridge-booleans.fixture.d.ts",
  );
  const fixture = `import type * as React from "react";
interface RowProps { kind: "row"; multiple: true; dense?: boolean; onPick?: () => void }
interface ListProps { kind: "list"; multiple?: false; caption?: string }
export declare const Rows: (props: RowProps | ListProps) => React.ReactElement | null;
interface BaseProps { loading?: boolean; error?: boolean | string; label?: React.ReactNode; tone?: "calm" | "loud"; constraints?: false | { top: number }; forceMount?: true; fill?: boolean | "auto"; count?: boolean | number }
export declare const Trimmed: (props: Omit<BaseProps, "loading"> & { open?: boolean }) => React.ReactElement | null;
export declare const Forwarded: React.ForwardRefExoticComponent<BaseProps & React.RefAttributes<HTMLButtonElement>>;
export declare const Clash: (props: { readOnly?: boolean; readonly?: string }) => React.ReactElement | null;
`;
  const fromFixture = (parts: string[]) =>
    computeTakes(REPOSITORY, {
      declarations: FIXTURE,
      virtual: new Map([[FIXTURE, fixture]]),
      parts,
      adapters: {},
    }).booleans.parts;

  it("reads a union of props types, an Omit<>, an intersection and a forwardRef from their types", () => {
    expect(fromFixture(["Rows", "Trimmed", "Forwarded"])).toEqual({
      // `multiple: true` beside `multiple?: false` is a boolean.
      Rows: { flags: ["dense", "multiple"], unions: [], texts: [] },
      // A literal `"auto"` beside the boolean is a union; free text or a
      // number, a text.
      Trimmed: {
        flags: ["forceMount", "open"],
        unions: ["fill"],
        texts: ["count", "error"],
      },
      Forwarded: {
        flags: ["forceMount", "loading"],
        unions: ["fill"],
        texts: ["count", "error"],
      },
    });
  }, 60_000);

  it("fails generation when one attribute would name two props, naming the part", () => {
    expect(() => fromFixture(["Clash"])).toThrow(
      /^Clash: the attribute readonly would be its boolean readOnly and its prop readonly\./,
    );
  }, 60_000);

  it("React's HTMLAttributes' booleans are those the specs' own parts are described with, and the unions among them those listed", () => {
    // Listed in the pull request that brought them: what a bare attribute
    // of each now gives React.
    expect(table.booleans.html).toEqual(HTML_BOOLEANS);
  });
});
