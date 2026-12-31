// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import * as KozmosReact from "@kozmos-ds/react";
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type Component,
  type VNode,
} from "vue";
import * as ReactStories from "../../../react/src/components/Tree/Tree.stories";
import {
  KozmosTree,
  KozmosTreeChildItemRow,
  KozmosTreeItemRow,
  KozmosTreeParentItemRow,
  KozmosTreeSectionRow,
  type KozmosTreeItem,
} from "../../src/index";
import * as VueStories from "../../src/components/Tree/Tree.stories";
import {
  inBoth,
  keyOn,
  standIns,
  unmountBoth,
  type Model,
} from "./mounted-both";
import { serverBoth, STEPS_TIMEOUT } from "./overlays";

/**
 * React's Tree stories draw it from data with nodes, or compose its rows by
 * hand: each is drawn here in both, from the stories themselves, in a
 * server render. Then the edges React's tests cover (Tree.test.tsx,
 * Tree.checkable.test.tsx, Tree.mixed-band.test.tsx,
 * Tree.range-sections-meta.test.tsx): density, indent, divided and band
 * fills, meta below, the disclosure at the end, checks and mixed parents,
 * sections and their counts in a locale, render slots, and composed rows
 * with an app's role, attributes and state. Then, mounted, each of React's
 * scenarios run step by step in both, the document, focus and what each
 * heard compared after every step: pointer, keyboard (arrows, Home, End,
 * PageUp, PageDown, `*`, Enter, Space, type-ahead), single, multiple and
 * checkable selection, the context menu, the tab stop as rows go, a
 * controlled tree, and a virtualised one.
 */
const e = React.createElement;

type StoryModule = Record<
  string,
  {
    args?: Record<string, unknown>;
    render?: (args: Record<string, unknown>, context: object) => unknown;
  }
>;

const STORIES = [
  "Default",
  "WithRowActions",
  "ActionsAlways",
  "Composed",
  "RowPrimitive",
  "Divided",
  "BandRows",
  "SectionsAndRanges",
  "MetaBelow",
  "Virtualized",
  "VirtualizedInPanel",
  "Checkable",
  "CheckDisabled",
];

describe("KozmosTree draws React's Tree stories", () => {
  // GAP-329: the selected band of a divided tree, and only that.
  it("marks BandRows' one selected row, and none of Divided's", async () => {
    const drawn = async (name: string) =>
      (
        await serverBoth(e("div"), () =>
          h(
            defineComponent(
              (VueStories as unknown as StoryModule)[name].render!(
                {},
                {},
              ) as object,
            ),
          ),
        )
      ).vue;
    expect((await drawn("BandRows")).match(/kozmos-tree-marked/g)).toHaveLength(
      1,
    );
    expect(await drawn("Divided")).not.toContain("kozmos-tree-marked");
  });
  for (const name of STORIES)
    it(name, async () => {
      const reactStory = (ReactStories as unknown as StoryModule)[name];
      const vueStory = (VueStories as unknown as StoryModule)[name];
      const Story = () => reactStory.render!({}, {}) as React.ReactElement;
      const { react, vue } = await serverBoth(e(Story), () =>
        h(defineComponent(vueStory.render!({}, {}) as object)),
      );
      expect(react).toContain('role="tree"');
      expect(vue).toBe(react);
    });
});

// ---- Server renders ---------------------------------------------------------

const files: KozmosTreeItem[] = [
  {
    id: "1",
    name: "src",
    children: [
      {
        id: "2",
        name: "components",
        children: [
          { id: "3", name: "Button.tsx" },
          { id: "4", name: "Input.tsx", disabled: true },
        ],
      },
      { id: "5", name: "App.tsx", className: "kozmos-parity" },
      { id: "6", name: "index.tsx" },
    ],
  },
  { id: "7", name: "package.json", meta: "2 KB", count: 1204 },
];

const sections: KozmosTreeItem[] = [
  {
    id: "level-1",
    name: "Level 1",
    count: 6,
    children: [
      {
        id: "poi",
        name: "POI",
        section: true,
        count: 3257,
        children: [
          { id: "cafe", name: "Café", meta: "Changes awaiting publish" },
          { id: "gate", name: "Gate A12" },
        ],
      },
      {
        id: "interior",
        name: "Interior asset",
        section: true,
        count: "twelve",
        children: [
          { id: "desk", name: "Information desk" },
          { id: "kiosk", name: "Kiosk", disabled: true },
        ],
      },
    ],
  },
  { id: "level-2", name: "Level 2", count: 0 },
];

const scopes: KozmosTreeItem[] = [
  {
    id: "acme",
    name: "Acme Airports",
    icon: null,
    children: [
      { id: "acme-ist", name: "Istanbul Terminal 1", icon: null },
      { id: "acme-saw", name: "Sabiha Gökçen", icon: null },
      { id: "acme-esb", name: "Esenboğa", icon: null, disabled: true },
    ],
  },
  {
    id: "northwind",
    name: "Northwind Health",
    icon: null,
    children: [{ id: "northwind-main", name: "Main campus", icon: null }],
  },
  { id: "contoso", name: "Contoso Retail", icon: null },
];

/** GAP-533: a client and a leaf whose check is off. */
const scopesWithOneOff: KozmosTreeItem[] = [
  { ...scopes[0], checkDisabled: true },
  scopes[1],
  { ...scopes[2], checkDisabled: true },
];

const tree = (props: Record<string, unknown>) =>
  serverBoth(e(KozmosReact.Tree, props as never), () => h(KozmosTree, props));

describe("KozmosTree draws what React's Tree draws", () => {
  it.each([
    [
      "from data, with a disabled row, a class, a meta and a count",
      { data: files, defaultExpandedIds: ["1", "2"] },
    ],
    [
      "compact, with its own indent and name",
      {
        data: files,
        density: "compact",
        indent: 12,
        ariaLabel: "Dateien",
        defaultExpandedIds: ["1"],
      },
    ],
    [
      "divided, bled, with a selected row",
      {
        data: files,
        divided: true,
        bleed: 16,
        defaultExpandedIds: ["1"],
        defaultSelectedId: "5",
      },
    ],
    [
      "a band, bled as text",
      {
        data: files,
        rowFill: "band",
        bleed: "1rem",
        defaultExpandedIds: ["1"],
        defaultSelectedId: "6",
      },
    ],
    [
      "meta below, the disclosure at the end",
      { data: files, metaPlacement: "below", disclosurePosition: "end" },
    ],
    [
      "sections, multiple, with counts as numbers and words",
      {
        data: sections,
        defaultExpandedIds: ["level-1"],
        selectionMode: "multiple",
        defaultSelectedIds: ["gate", "desk"],
      },
    ],
    [
      "sections' counts in the tree's locale",
      { data: sections, defaultExpandedIds: ["level-1"], locale: "de-DE" },
    ],
    [
      "checkable, exclusive",
      {
        data: scopes,
        checkable: true,
        defaultSelectedIds: ["acme-saw", "contoso"],
        defaultExpandedIds: ["acme"],
      },
    ],
    [
      "checkable, independent, a mixed parent closed and open",
      {
        data: scopes,
        checkable: true,
        checkRule: "independent",
        defaultSelectedIds: ["acme-saw", "northwind-main"],
        defaultExpandedIds: ["acme"],
      },
    ],
    [
      "checkable, a check that is off on a parent and a leaf, virtualized (GAP-533)",
      {
        data: scopesWithOneOff,
        checkable: true,
        checkRule: "independent",
        defaultSelectedIds: ["acme-ist", "contoso"],
        defaultExpandedIds: ["acme"],
        virtualized: true,
      },
    ],
    [
      "toggle only, nothing selected",
      { data: files, activationMode: "toggle" },
    ],
    [
      "virtualized, with an app's style",
      {
        data: sections,
        defaultExpandedIds: ["level-1"],
        virtualized: true,
        overscan: 1,
        style: { height: "200px" },
      },
    ],
    [
      "virtualized, divided and bled",
      {
        data: sections,
        defaultExpandedIds: ["level-1"],
        virtualized: true,
        divided: true,
        bleed: 16,
      },
    ],
    [
      "an app's attributes on the tree",
      { data: files, id: "files", "data-parity": "tree", className: undefined },
    ],
  ])("%s", async (_name, props) => {
    const { react, vue } = await tree(props as Record<string, unknown>);
    expect(vue).toBe(react);
  });

  it("virtualized: its scroller is no Tab stop, and the group its rows sit in (GAP-312)", async () => {
    const { react, vue } = await tree({
      data: sections,
      defaultExpandedIds: ["level-1"],
      virtualized: true,
    });
    expect(react).toMatch(
      /data-tree-scroller[^>]*role="group"[^>]*tabindex="-1"/,
    );
    expect(vue).toBe(react);
  });

  it("an item's slots, given the row's context", async () => {
    const withSlots: KozmosTreeItem[] = [
      {
        id: "a",
        name: "Alpha",
        children: [{ id: "b", name: "Beta" }],
        icon: (context) => (context.expanded ? "open" : "shut"),
        count: (context) => context.depth + 3,
        meta: (context) => (context.selected ? "chosen" : "not chosen"),
        actions: (context) => `${context.hasChildren}`,
      },
    ];
    const { react, vue } = await tree({
      data: withSlots,
      defaultExpandedIds: ["a"],
      defaultSelectedId: "a",
    });
    expect(react).toContain("chosen");
    expect(vue).toBe(react);
  });

  it("the render slots, as React's render props", async () => {
    const context = (c: {
      item: { id: string };
      depth: number;
      selected: boolean;
    }) => `${c.item.id}:${c.depth}:${c.selected}`;
    const { react, vue } = await serverBoth(
      e(KozmosReact.Tree, {
        data: files,
        defaultExpandedIds: ["1"],
        defaultSelectedId: "6",
        renderIcon: (c) => (c.depth > 0 ? `icon ${context(c)}` : null),
        renderMeta: (c) => `meta ${context(c)}`,
        renderActions: (c) => (c.hasChildren ? null : `act ${context(c)}`),
      }),
      () =>
        h(
          KozmosTree,
          { data: files, defaultExpandedIds: ["1"], defaultSelectedId: "6" },
          {
            renderIcon: (c: Parameters<typeof context>[0]) =>
              c.depth > 0 ? [`icon ${context(c)}`] : [],
            renderMeta: (c: Parameters<typeof context>[0]) => [
              `meta ${context(c)}`,
            ],
            renderActions: (
              c: Parameters<typeof context>[0] & { hasChildren: boolean },
            ) => (c.hasChildren ? [] : [`act ${context(c)}`]),
          },
        ),
    );
    expect(react).toContain("icon 2:1:false");
    expect(vue).toBe(react);
  });

  it("composed rows, from the tree or their own props, with an app's role and attributes", async () => {
    const reactRows = e(
      KozmosReact.Tree,
      {
        ariaLabel: "Map content",
        divided: true,
        rowFill: "band",
        metaPlacement: "below",
        disclosurePosition: "end",
      },
      e(KozmosReact.TreeParentItemRow, {
        name: "Outdoor",
        count: 23,
        expanded: true,
        icon: "F",
        meta: "m",
        actions: "a",
        actionsVisibility: "always",
      }),
      e(
        "div",
        { role: "group" },
        e(KozmosReact.TreeItemRow, {
          name: "Item",
          hasChildren: true,
          depth: 1,
          checked: "mixed",
          focusVisible: true,
          divided: false,
          rowFill: "inset",
          metaPlacement: "inline",
          disclosurePosition: "start",
          meta: "inline",
        }),
        e(KozmosReact.TreeChildItemRow, {
          name: "Child",
          depth: 2,
          selected: true,
          disabled: true,
          checked: true,
          icon: null,
          count: 13031,
        }),
        e(KozmosReact.TreeChildItemRow, {
          name: "Own",
          role: "none",
          "aria-level": 9,
          id: "own",
          className: "kozmos-parity",
          style: { color: "red" },
        }),
      ),
      e(KozmosReact.TreeSectionRow, {
        name: "POI",
        count: 3257,
        depth: 1,
        density: "compact",
        indent: 10,
        className: "kozmos-parity",
        "data-parity": "s",
      }),
    );
    const { react, vue } = await serverBoth(reactRows, () =>
      h(
        KozmosTree,
        {
          ariaLabel: "Map content",
          divided: true,
          rowFill: "band",
          metaPlacement: "below",
          disclosurePosition: "end",
        },
        () => [
          h(
            KozmosTreeParentItemRow,
            { expanded: true, actionsVisibility: "always" },
            {
              name: () => "Outdoor",
              count: () => 23,
              icon: () => "F",
              meta: () => "m",
              actions: () => "a",
            },
          ),
          h("div", { role: "group" }, [
            h(
              KozmosTreeItemRow,
              {
                hasChildren: true,
                depth: 1,
                checked: "mixed",
                focusVisible: true,
                divided: false,
                rowFill: "inset",
                metaPlacement: "inline",
                disclosurePosition: "start",
              },
              {
                name: () => "Item",
                meta: () => "inline",
              },
            ),
            h(
              KozmosTreeChildItemRow,
              { depth: 2, selected: true, disabled: true, checked: true },
              {
                name: () => "Child",
                icon: () => [],
                count: () => 13031,
              },
            ),
            h(
              KozmosTreeChildItemRow,
              {
                role: "none",
                "aria-level": 9,
                id: "own",
                class: "kozmos-parity",
                style: { color: "red" },
              },
              {
                name: () => "Own",
              },
            ),
          ]),
          h(
            KozmosTreeSectionRow,
            {
              depth: 1,
              density: "compact",
              indent: 10,
              class: "kozmos-parity",
              "data-parity": "s",
            },
            {
              name: () => "POI",
              count: () => 3257,
            },
          ),
        ],
      ),
    );
    expect(react).toContain("13,031");
    expect(vue).toBe(react);
  });

  it.each([undefined, "auto", "always"] as const)(
    "a tree's rows with their actions %s, drawn from data and composed (GAP-608)",
    async (actionsVisibility) => {
      const data = [{ id: "1", name: "Outdoor", actions: "a" }];
      const own = actionsVisibility === "always" ? "auto" : "always";
      const { react, vue } = await serverBoth(
        e(
          React.Fragment,
          null,
          e(KozmosReact.Tree, { data, actionsVisibility }),
          e(
            KozmosReact.Tree,
            { actionsVisibility },
            e(KozmosReact.TreeItemRow, { name: "Taken", actions: "a" }),
            e(KozmosReact.TreeItemRow, {
              name: "Its own",
              actions: "a",
              actionsVisibility: own,
            }),
          ),
        ),
        () => [
          h(KozmosTree, { data, actionsVisibility }),
          h(KozmosTree, { actionsVisibility }, () => [
            h(
              KozmosTreeItemRow,
              {},
              { name: () => "Taken", actions: () => "a" },
            ),
            h(
              KozmosTreeItemRow,
              { actionsVisibility: own },
              { name: () => "Its own", actions: () => "a" },
            ),
          ]),
        ],
      );
      // What the rows drawn from data, the row composed and the one with its
      // own say: hidden until a pointer or the focus comes, or not.
      const hidden = [...vue.matchAll(/kozmos-tree-actions[^"]*/g)].map(
        ([classes]) => classes.includes("opacity-0"),
      );
      expect(hidden).toEqual(
        actionsVisibility === "always"
          ? [false, false, true]
          : [true, true, false],
      );
      expect(vue).toBe(react);
    },
  );

  it.each([
    { checked: true, checkDisabled: true },
    { checked: false, checkDisabled: true, hasChildren: true },
    { checked: "mixed", checkDisabled: true, hasChildren: true },
    { checkDisabled: true },
  ])("a composed row whose check is off: %o (GAP-533)", async (props) => {
    const { react, vue } = await serverBoth(
      e(KozmosReact.TreeItemRow, { name: "Acme", ...props } as never),
      () => h(KozmosTreeItemRow, props as never, { name: () => "Acme" }),
    );
    expect(react.includes("aria-disabled")).toBe("checked" in props);
    expect(vue).toBe(react);
  });

  it("a composed row outside a Tree: en-US, inset, ring outside", async () => {
    const { react, vue } = await serverBoth(
      e(KozmosReact.TreeItemRow, {
        name: "Alone",
        count: 1204,
        focusVisible: true,
        selected: true,
      }),
      () =>
        h(
          KozmosTreeItemRow,
          { focusVisible: true, selected: true },
          { name: () => "Alone", count: () => 1204 },
        ),
    );
    expect(react).toContain("1,204");
    expect(vue).toBe(react);
  });
});

// ---- Mounted ----------------------------------------------------------------

describe("KozmosTree, mounted, as React's", { timeout: STEPS_TIMEOUT }, () => {
  beforeAll(standIns);
  afterEach(() => {
    unmountBoth();
    document.documentElement.removeAttribute("lang");
  });

  const ReactTree = (props: Record<string, unknown>) =>
    e(KozmosReact.Tree, props as never);
  const rowOf = (name: string) =>
    [...document.querySelectorAll<HTMLElement>("[role=treeitem]")].find(
      (row) => row.querySelector(".truncate")?.textContent === name,
    )!;
  const focus = (name: string) => () => rowOf(name).focus();
  const key =
    (name: string, init: KeyboardEventInit = {}) =>
    () =>
      keyOn(document.activeElement!, name, init);
  const click =
    (name: string, init: MouseEventInit = {}) =>
    () =>
      rowOf(name).dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, ...init }),
      );
  const disclosure = (name: string) => () =>
    rowOf(name)
      .querySelector<HTMLElement>("[data-tree-disclosure]")!
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
  const contextMenu = (name: string) => () =>
    rowOf(name).dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, cancelable: true }),
    );

  const selectedIds = (start?: string[]): Model => ({
    prop: "selectedIds",
    callback: "onSelectedIdsChange",
    vueProp: "selectedIds",
    listener: "onUpdate:selectedIds",
    start,
    own: start === undefined,
  });
  const expanded = (start?: string[]): Model => ({
    prop: "expandedIds",
    callback: "onExpandedChange",
    vueProp: "expandedIds",
    listener: "onExpandedChange",
    start,
    own: start === undefined,
  });
  // The item chosen, heard and never held: the prop is its id.
  const chosen: Model = {
    prop: "selectedId",
    callback: "onSelectionChange",
    vueProp: "selectedId",
    listener: "onSelectionChange",
    start: undefined,
    own: true,
  };

  /**
   * React's steps, then Vue's, each followed by where focus is: the
   * documents, the focus and what each heard, equal.
   */
  async function steps(
    props: Record<string, unknown>,
    actions: (() => unknown)[],
    models: Model[] = [chosen, expanded()],
    setLater: Parameters<typeof inBoth>[0]["setLater"] = {},
  ) {
    const path = { react: [] as string[], vue: [] as string[] };
    let side: "react" | "vue" = "react";
    const read = () => {
      const active = document.activeElement as HTMLElement | null;
      path[side].push(
        active?.getAttribute("data-tree-id") ?? active?.tagName ?? "none",
      );
    };
    const all = actions.flatMap((action) => [action, read]);
    // setLater is by step: each action is two steps here.
    const later = Object.fromEntries(
      Object.entries(setLater).map(([index, value]) => [
        Number(index) * 2 + 1,
        value,
      ]),
    );
    const { heard, shots } = await inBoth({
      react: ReactTree,
      vue: KozmosTree as Component,
      props,
      vueProps: props,
      models,
      steps: [
        ...all,
        () => {
          side = "vue";
        },
      ],
      setLater: later,
    });
    expect(path.vue).toEqual(path.react);
    expect(heard.vue).toEqual(heard.react);
    expect(shots.vue).toEqual(shots.react);
    return { path: path.react, heard: heard.react, shots: shots.react };
  }

  it("a click opens, closes and selects; activation modes; the disclosure only opens", async () => {
    const { heard } = await steps({ data: files }, [
      click("src"),
      click("components"),
      click("Button.tsx"),
      click("src"),
      disclosure("src"),
      disclosure("App.tsx"),
    ]);
    expect(heard.models.expandedIds.length).toBe(4);
    await steps({ data: files, activationMode: "select" }, [
      click("src"),
      disclosure("src"),
    ]);
    await steps({ data: files, activationMode: "toggle" }, [
      click("src"),
      click("App.tsx"),
    ]);
  });

  it("the arrows, Home, End, Enter and Space move, open, close and choose", async () => {
    const { path } = await steps({ data: files, defaultExpandedIds: ["1"] }, [
      focus("src"),
      key("ArrowDown"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowDown"),
      key("ArrowLeft"),
      key("ArrowLeft"),
      key("ArrowLeft"),
      key("End"),
      key("Home"),
      key("ArrowUp"),
      key("Enter"),
      key(" "),
      key("ArrowLeft"),
    ]);
    expect(path).toContain("3");
  });

  it("* opens a row's siblings; PageDown and PageUp move a page", async () => {
    const many: KozmosTreeItem[] = Array.from({ length: 40 }, (_, i) => ({
      id: `r${i}`,
      name: `Row ${i}`,
      children:
        i % 10 === 0 ? [{ id: `c${i}`, name: `Child ${i}` }] : undefined,
    }));
    await steps({ data: many }, [
      focus("Row 0"),
      key("*"),
      key("PageDown"),
      key("PageDown"),
      key("PageUp"),
    ]);
    await steps(
      {
        data: many,
        selectionMode: "multiple",
        divided: true,
        density: "compact",
      },
      [focus("Row 0"), key("PageDown", { shiftKey: true })],
      [selectedIds()],
    );
  });

  it("types ahead: the next row, letters kept together, a letter again cycles, a Space in a word", async () => {
    const words: KozmosTreeItem[] = [
      { id: "a", name: "Apple" },
      { id: "b", name: "Banana" },
      { id: "c", name: "Blueberry" },
      { id: "d", name: "Blue whale", textValue: "Blue whale" },
      { id: "e", name: "Cherry" },
    ];
    const { path } = await steps({ data: words }, [
      focus("Apple"),
      key("b"),
      key("b"),
      key("b"),
      key("+"),
    ]);
    expect(path.slice(0, 4)).toEqual(["a", "b", "c", "d"]);
    await steps({ data: words }, [
      focus("Apple"),
      key("b"),
      key("l"),
      key("u"),
      key("e"),
      key(" "),
      key("w"),
    ]);
  });

  it("multiple: a click, Ctrl, Shift past a disabled row, Shift with the arrows, Space and Ctrl+A", async () => {
    const { heard } = await steps(
      {
        data: files,
        defaultExpandedIds: ["1", "2"],
        selectionMode: "multiple",
        activationMode: "select",
      },
      [
        click("src"),
        click("Button.tsx", { ctrlKey: true }),
        click("App.tsx", { shiftKey: true }),
        click("index.tsx", { metaKey: true }),
        focus("src"),
        key("ArrowDown", { shiftKey: true }),
        key("End", { shiftKey: true }),
        key("Home"),
        key(" "),
        key(" ", { shiftKey: true }),
        key("a", { ctrlKey: true }),
      ],
      [selectedIds(), chosen, expanded()],
    );
    expect(heard.models.selectedIds.at(-1)).toEqual([
      ["1", "2", "3", "5", "6", "7"],
    ]);
  });

  it("multiple: a collapse lets go of the rows it hides; a click that selects and closes keeps the parent", async () => {
    await steps(
      {
        data: files,
        defaultExpandedIds: ["1", "2"],
        selectionMode: "multiple",
        defaultSelectedIds: ["3", "5"],
      },
      [focus("components"), key("ArrowLeft"), click("src")],
      [selectedIds(), chosen, expanded()],
    );
  });

  it("a controlled tree that refuses the collapse keeps the selection, then lets go once it takes effect", async () => {
    await steps(
      { data: files, selectionMode: "multiple", defaultSelectedIds: ["3"] },
      [focus("components"), key("ArrowLeft"), () => {}],
      [selectedIds(), expanded(["1", "2"]), chosen],
      {
        0: {
          react: { expandedIds: ["1", "2"] },
          vue: { expandedIds: ["1", "2"] },
        },
        2: { react: { expandedIds: ["1"] }, vue: { expandedIds: ["1"] } },
      },
    );
  });

  it("a single tree keeps its row when its parent closes; controlled, it draws what it is given", async () => {
    await steps(
      { data: files, defaultExpandedIds: ["1"], defaultSelectedId: "5" },
      [focus("src"), key("ArrowLeft")],
    );
    await steps({ data: files, defaultExpandedIds: ["1"], selectedId: "6" }, [
      click("App.tsx"),
    ]);
  });

  it("sections: passed over by keyboard and in a range, never selected, named with their counts", async () => {
    await steps(
      {
        data: sections,
        defaultExpandedIds: ["level-1"],
        selectionMode: "multiple",
      },
      [
        focus("Level 1"),
        key("ArrowRight"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown", { shiftKey: true }),
        key("End", { shiftKey: true }),
      ],
      [selectedIds(), chosen, expanded()],
    );
  });

  it("checkable, exclusive: a click checks or clears, Space and Enter too, the disclosure opens, no ranges", async () => {
    const { heard } = await steps(
      { data: scopes, checkable: true, defaultSelectedIds: ["acme-saw"] },
      [
        disclosure("Acme Airports"),
        click("Acme Airports"),
        click("Sabiha Gökçen"),
        focus("Istanbul Terminal 1"),
        key(" "),
        key("Enter"),
        key("ArrowDown"),
        key("ArrowDown", { shiftKey: true }),
        key("a", { ctrlKey: true }),
        click("Esenboğa"),
        key("ArrowLeft"),
        key("ArrowLeft"),
      ],
      [selectedIds(), chosen, expanded()],
    );
    // Checking a client clears its site.
    expect(heard.models.selectedIds[0]).toEqual([["acme"]]);
  });

  it("checkable, independent: a mixed parent checks all, a checked one clears all, one not mixed checks alone", async () => {
    await steps(
      {
        data: scopes,
        checkable: true,
        checkRule: "independent",
        defaultSelectedIds: ["acme-saw"],
        defaultExpandedIds: ["acme"],
      },
      [
        click("Acme Airports"),
        click("Acme Airports"),
        click("Northwind Health"),
        click("Acme Airports"),
      ],
      [selectedIds(), chosen, expanded()],
    );
  });

  it("checkable, a check that is off: the keys reach and open it, nothing checks it, and the exclusive rule leaves it (GAP-533)", async () => {
    const { heard } = await steps(
      {
        data: scopesWithOneOff,
        checkable: true,
        defaultSelectedIds: ["acme"],
      },
      [
        focus("Acme Airports"),
        key("ArrowRight"),
        key(" "),
        key("Enter"),
        click("Acme Airports"),
        disclosure("Acme Airports"),
        key("ArrowDown"),
        key(" "),
        click("Sabiha Gökçen"),
        click("Contoso Retail"),
        focus("Contoso Retail"),
        key("Home"),
      ],
      [selectedIds(), chosen, expanded()],
    );
    // Its own check stayed while its sites were checked; no press on it, nor
    // on the leaf that is off, was a change.
    expect(heard.models.selectedIds).toEqual([
      [["acme", "acme-ist"]],
      [["acme", "acme-ist", "acme-saw"]],
    ]);
  });

  it("checkable, independent: a check that is off is not counted in a parent's mix, nor checked with it (GAP-533)", async () => {
    const { heard } = await steps(
      {
        data: [
          {
            id: "acme",
            name: "Acme Airports",
            children: [
              { id: "acme-ist", name: "Istanbul Terminal 1" },
              { id: "acme-saw", name: "Sabiha Gökçen" },
              { id: "acme-esb", name: "Esenboğa", checkDisabled: true },
            ],
          },
        ],
        checkable: true,
        checkRule: "independent",
        defaultSelectedIds: ["acme-ist"],
        defaultExpandedIds: ["acme"],
      },
      // Mixed: checks the two that can be; then clears them.
      [click("Acme Airports"), click("Acme Airports")],
      [selectedIds(), chosen, expanded()],
    );
    expect(heard.models.selectedIds).toEqual([
      [["acme-ist", "acme", "acme-saw"]],
      [[]],
    ]);
  });

  it("checkable, controlled: the app's checks are drawn, and the first checked row is the tab stop", async () => {
    await steps(
      { data: scopes, checkable: true, defaultExpandedIds: ["acme"] },
      [click("Istanbul Terminal 1"), click("Contoso Retail")],
      [selectedIds(["acme-saw"]), chosen, expanded()],
    );
  });

  it("the context menu focuses and selects the row unless it is selected; a checkable tree's keeps its checks", async () => {
    let reactHeard: string[] = [];
    let vueHeard: string[] = [];
    await steps(
      {
        data: files,
        defaultExpandedIds: ["1"],
        selectionMode: "multiple",
        defaultSelectedIds: ["5", "6"],
      },
      [contextMenu("App.tsx"), contextMenu("src")],
      [selectedIds(), chosen, expanded()],
    );
    // By name, on each part: what it heard of the item.
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    await act(async () =>
      root.render(
        e(KozmosReact.Tree, {
          data: scopes,
          checkable: true,
          onItemContextMenu: (item) => reactHeard.push(item.id),
        }),
      ),
    );
    await act(async () => contextMenu("Contoso Retail")());
    act(() => root.unmount());
    host.remove();
    const app = createApp({
      render: () =>
        h(KozmosTree, {
          data: scopes,
          checkable: true,
          onItemContextMenu: (item: KozmosTreeItem, event: MouseEvent) =>
            vueHeard.push(`${item.id}`, event.type),
        }),
    });
    const vueHost = document.body.appendChild(document.createElement("div"));
    app.mount(vueHost);
    contextMenu("Contoso Retail")();
    await nextTick();
    app.unmount();
    vueHost.remove();
    expect(reactHeard).toEqual(["contoso"]);
    expect(vueHeard).toEqual(["contoso", "contextmenu"]);
    reactHeard = [];
    vueHeard = [];
  });

  it("v-model:selected-id and v-model:expanded-ids, held by an app, hear what onSelectionChange and onExpandedChange hear", async () => {
    // React's app holds the chosen row's id from onSelectionChange's row;
    // Vue's holds what update:selectedId carries.
    const Picking = ({ onPick, ...props }: Record<string, unknown>) =>
      e(KozmosReact.Tree, {
        ...props,
        onSelectionChange: (item: { id: string }) =>
          (onPick as (id: string) => void)(item.id),
      } as never);
    const picked: Model = {
      prop: "selectedId",
      callback: "onPick",
      vueProp: "selectedId",
      listener: "onUpdate:selectedId",
      start: "7",
    };
    const opened: Model = {
      prop: "expandedIds",
      callback: "onExpandedChange",
      vueProp: "expandedIds",
      listener: "onUpdate:expandedIds",
      start: ["1"],
    };
    const { heard, shots } = await inBoth({
      react: Picking,
      vue: KozmosTree as Component,
      props: { data: files },
      vueProps: { data: files },
      models: [picked, opened],
      steps: [
        click("App.tsx"),
        click("src"),
        () => rowOf("src").focus(),
        key("ArrowRight"),
        key("ArrowDown"),
        key("ArrowRight"),
        key("Enter"),
      ],
    });
    expect(heard.react.models.selectedId).toEqual([["5"], ["1"], ["2"]]);
    expect(heard.react.models.expandedIds).toEqual([
      [[]],
      [["1"]],
      [["1", "2"]],
      [["1"]],
    ]);
    expect(heard.vue).toEqual(heard.react);
    expect(shots.vue).toEqual(shots.react);
  });

  it("the tab stop moves off a row that goes, or is disabled, in the update that says so (GAP-231)", async () => {
    const without = files.map((item) =>
      item.id === "7" ? { ...item, disabled: true } : item,
    );
    await steps(
      { data: files, defaultSelectedId: "7" },
      [() => {}, () => {}],
      [chosen, expanded()],
      {
        0: { react: { data: without }, vue: { data: without } },
        1: { react: { data: [files[0]] }, vue: { data: [files[0]] } },
      },
    );
  });

  it("writes a section's count as a server would until it mounts, then in the page's language", async () => {
    document.documentElement.lang = "de-DE";
    const { shots } = await steps(
      { data: sections, defaultExpandedIds: ["level-1"] },
      [],
    );
    expect(shots[0]).toContain("POI, 3.257");
  });

  it("virtualized: draws the rows in view of 13,031, reaches one out of view by End and type-ahead, and scrolls", async () => {
    const large: KozmosTreeItem[] = [
      {
        id: "level-1",
        name: "Level 1",
        count: 13031,
        children: (
          [
            ["POI", 9000],
            ["Virtual", 31],
          ] as const
        ).map(([section, size]) => ({
          id: section,
          name: section,
          section: true,
          count: size,
          children: Array.from({ length: size }, (_, index) => ({
            id: `${section}-${index + 1}`,
            name: `${section} ${index + 1}`,
          })),
        })),
      },
    ];
    const scroll = (top: number) => () => {
      const scroller = document.querySelector<HTMLElement>(
        "[data-tree-scroller]",
      )!;
      scroller.scrollTop = top;
      scroller.dispatchEvent(new Event("scroll"));
    };
    const { path } = await steps(
      {
        data: large,
        defaultExpandedIds: ["level-1"],
        virtualized: true,
        selectionMode: "multiple",
        divided: true,
      },
      [
        focus("Level 1"),
        key("End"),
        key("p"),
        scroll(4000),
        key("Home", { shiftKey: true }),
        scroll(0),
      ],
      [selectedIds(), chosen, expanded()],
    );
    expect(path[1]).toBe("Virtual-31");
  });

  it("hands a virtualized tree's scroller to scrollerRef", async () => {
    const reactRef = React.createRef<HTMLDivElement>();
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    await act(async () =>
      root.render(
        e(KozmosReact.Tree, {
          data: files,
          virtualized: true,
          scrollerRef: reactRef,
        }),
      ),
    );
    const reactScroller = host.querySelector("[data-tree-scroller]");
    expect(reactRef.current).toBe(reactScroller);
    act(() => root.unmount());
    host.remove();
    const vueRef = ref<HTMLDivElement | null>(null);
    const seen: (HTMLDivElement | null)[] = [];
    const app = createApp({
      render: () => [
        h(KozmosTree, { data: files, virtualized: true, scrollerRef: vueRef }),
        h(KozmosTree, {
          data: files,
          virtualized: true,
          scrollerRef: (el: HTMLDivElement | null) => seen.push(el),
        }),
      ],
    });
    const vueHost = document.body.appendChild(document.createElement("div"));
    app.mount(vueHost);
    await nextTick();
    const scrollers = vueHost.querySelectorAll("[data-tree-scroller]");
    expect(vueRef.value).toBe(scrollers[0]);
    expect(seen.at(-1)).toBe(scrollers[1]);
    app.unmount();
    vueHost.remove();
  });

  it("each event, by name on each part, as React's callback", async () => {
    const heard = { react: [] as unknown[], vue: [] as unknown[] };
    const order: string[] = [];
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    await act(async () =>
      root.render(
        e(
          React.Fragment,
          null,
          e(KozmosReact.Tree, {
            data: files,
            selectionMode: "multiple",
            onSelectedIdsChange: (ids) => heard.react.push(ids),
            onExpandedChange: (ids) => heard.react.push(ids),
            onSelectionChange: (item) => heard.react.push(item.id),
            onItemContextMenu: (item) => heard.react.push(`menu ${item.id}`),
          }),
          e(
            KozmosReact.Tree,
            { ariaLabel: "Composed" },
            e(KozmosReact.TreeItemRow, {
              name: "Item",
              hasChildren: true,
              onDisclosureClick: () => heard.react.push("item"),
            }),
            e(KozmosReact.TreeParentItemRow, {
              name: "Parent",
              onDisclosureClick: () => heard.react.push("parent"),
            }),
            e(KozmosReact.TreeChildItemRow, {
              name: "Child",
              onDisclosureClick: () => heard.react.push("child"),
            }),
          ),
        ),
      ),
    );
    const act1 = async () => {
      click("src")();
      contextMenu("package.json")();
      disclosure("Item")();
      disclosure("Parent")();
      disclosure("Child")();
    };
    await act(act1);
    act(() => root.unmount());
    host.remove();
    const app = createApp({
      render: () => [
        h(KozmosTree, {
          data: files,
          selectionMode: "multiple",
          "onUpdate:selectedIds": (ids: string[]) => heard.vue.push(ids),
          onExpandedChange: (ids: string[]) => {
            heard.vue.push(ids);
            order.push(`expandedChange ${ids}`);
          },
          onSelectionChange: (item: KozmosTreeItem) => {
            heard.vue.push(item.id);
            order.push(`selectionChange ${item.id}`);
          },
          "onUpdate:selectedId": (id: string) =>
            order.push(`update:selectedId ${id}`),
          "onUpdate:expandedIds": (ids: string[]) =>
            order.push(`update:expandedIds ${ids}`),
          onItemContextMenu: (item: KozmosTreeItem) =>
            heard.vue.push(`menu ${item.id}`),
        }),
        h(KozmosTree, { ariaLabel: "Composed" }, () => [
          h(
            KozmosTreeItemRow,
            {
              hasChildren: true,
              onDisclosureClick: () => heard.vue.push("item"),
            },
            { name: () => "Item" },
          ),
          h(
            KozmosTreeParentItemRow,
            { onDisclosureClick: () => heard.vue.push("parent") },
            { name: () => "Parent" },
          ),
          h(
            KozmosTreeChildItemRow,
            { onDisclosureClick: () => heard.vue.push("child") },
            { name: () => "Child" },
          ),
        ]),
      ],
    });
    const vueHost = document.body.appendChild(document.createElement("div"));
    app.mount(vueHost);
    await nextTick();
    await act1();
    await nextTick();
    app.unmount();
    vueHost.remove();
    expect(heard.react).toEqual([
      ["1"],
      "1",
      ["1"],
      ["7"],
      "7",
      "menu 7",
      "item",
      "parent",
      "child",
    ]);
    expect(heard.vue).toEqual(heard.react);
    // Each v-model's update comes just before its React-named event.
    expect(order).toEqual([
      "update:selectedId 1",
      "selectionChange 1",
      "update:expandedIds 1",
      "expandedChange 1",
      "update:selectedId 7",
      "selectionChange 7",
    ]);
  });

  it("composed rows' slots are their nodes; a count is grouped only when it is a number, as React's", async () => {
    // A slot drawing nothing is React's null: no icon box. A count the slot
    // returns as a number is grouped; words, a numeral among them, are not.
    const nodes = (vnodes: VNode[]) => vnodes;
    const { react, vue } = await serverBoth(
      e(
        React.Fragment,
        null,
        e(KozmosReact.TreeChildItemRow, {
          name: "N",
          icon: null,
          count: 2048,
          meta: null,
        }),
        e(KozmosReact.TreeChildItemRow, { name: "W", count: "2048" }),
        e(KozmosReact.TreeSectionRow, { name: "S", count: 3257 }),
        e(KozmosReact.TreeSectionRow, { name: "T", count: "3257" }),
      ),
      () => [
        h(KozmosTreeChildItemRow, null, {
          name: () => "N",
          icon: () => nodes([]),
          count: () => 2048,
          meta: () => [],
        }),
        h(KozmosTreeChildItemRow, null, {
          name: () => "W",
          count: () => "2048",
        }),
        h(KozmosTreeSectionRow, null, { name: () => "S", count: () => 3257 }),
        h(KozmosTreeSectionRow, null, { name: () => "T", count: () => "3257" }),
      ],
    );
    expect(react).toContain("2,048");
    // The words stay as written: one grouped count of each, not two.
    expect(react.split("2,048").length).toBe(2);
    expect(react.split("3,257").length).toBe(2);
    expect(vue).toBe(react);
  });
});
