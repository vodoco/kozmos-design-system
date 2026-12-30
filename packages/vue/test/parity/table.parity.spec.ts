// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { defineComponent, h, type Component } from "vue";
import * as ReactStories from "../../../react/src/components/Table/Table.stories";
import {
  KozmosTable,
  KozmosTableBody,
  KozmosTableCaption,
  KozmosTableCell,
  KozmosTableFooter,
  KozmosTableHead,
  KozmosTableHeader,
  KozmosTableRow,
  KozmosTableRowSelect,
  KozmosTableSelectAll,
  KozmosThemeProvider,
} from "../../src/index";
import * as VueStories from "../../src/components/Table/Table.stories";
import { inBoth, keyOn, standIns, unmountBoth } from "./mounted-both";
import { serverBoth, STEPS_TIMEOUT } from "./overlays";
import { renderBoth, type Drawn } from "./render";

/**
 * React's Table stories compose the parts by hand: each is drawn here in
 * both, from the stories themselves, in a server render. Then the edges
 * React's tests cover (Table.test.tsx, Table.selection.test.tsx,
 * Table.sort.test.tsx, Table.highlight.test.tsx): framed and not, a row's
 * highlight, numeric and sortable headers in every direction, the selection
 * parts outside a selectable table, and an app's class and attributes on
 * every part. Then, mounted: the selection by pointer and by Space, the
 * header's box unchecked, mixed and checked, the status's words, controlled
 * and from defaults, a row leaving, and a sortable header's press.
 */
type Child = Drawn | string;
const part =
  (react: React.ElementType, vue: Component) =>
  (props: Record<string, unknown> = {}, ...children: Child[]): Drawn => {
    const { className, ...rest } = props;
    return {
      react,
      vue,
      props,
      vueProps: className === undefined ? rest : { ...rest, class: className },
      children,
    };
  };
const table = part(KozmosReact.Table, KozmosTable);
const header = part(KozmosReact.TableHeader, KozmosTableHeader);
const body = part(KozmosReact.TableBody, KozmosTableBody);
const footer = part(KozmosReact.TableFooter, KozmosTableFooter);
const row = part(KozmosReact.TableRow, KozmosTableRow);
const head = part(KozmosReact.TableHead, KozmosTableHead);
const cell = part(KozmosReact.TableCell, KozmosTableCell);
const caption = part(KozmosReact.TableCaption, KozmosTableCaption);
const selectAll = part(KozmosReact.TableSelectAll, KozmosTableSelectAll);
const rowSelect = part(KozmosReact.TableRowSelect, KozmosTableRowSelect);

const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const both = (tree: Drawn, keepIds: string[] = []) =>
  renderBoth(inTheme(tree), { keepIds });

type StoryModule = Record<
  string,
  {
    args?: Record<string, unknown>;
    render?: (args: Record<string, unknown>, context: object) => unknown;
  }
>;

describe("KozmosTable draws React's Table stories", () => {
  for (const name of [
    "Default",
    "Framed",
    "Selectable",
    "Compact",
    "SortableNumeric",
  ])
    it(name, async () => {
      const reactStory = (ReactStories as unknown as StoryModule)[name];
      const vueStory = (VueStories as unknown as StoryModule)[name];
      const args = reactStory.args ?? {};
      const Story = () => reactStory.render!(args, {}) as React.ReactElement;
      const { react, vue } = await serverBoth(React.createElement(Story), () =>
        h(defineComponent(vueStory.render!(args, {}) as object)),
      );
      expect(react).toContain("<table");
      expect(vue).toBe(react);
    });
});

describe("KozmosTable draws what React's Table draws", () => {
  const rows = (...ids: string[]) =>
    body(
      {},
      ...ids.map((id) =>
        row({ rowId: id }, cell({}, rowSelect({ label: `Select ${id}` })), id),
      ),
    );
  it.each([
    [
      "every part, with an app's class and attributes",
      table(
        { className: "kozmos-parity mt-0", id: "places", "data-parity": "t" },
        caption({ className: "kozmos-parity", "data-parity": "c" }, "Places"),
        header(
          { className: "kozmos-parity", "data-parity": "h" },
          row(
            { className: "kozmos-parity", "data-parity": "r" },
            head(
              { className: "w-24", scope: "col", "aria-sort": "other" },
              "N",
            ),
          ),
        ),
        body(
          { className: "kozmos-parity", "data-parity": "b" },
          row({}, cell({ className: "font-medium", colSpan: 2 }, "Reception")),
        ),
        footer(
          { className: "kozmos-parity", "data-parity": "f" },
          row({}, cell({}, "Total")),
        ),
      ),
    ],
    ["framed", table({ framed: true }, caption({}, "Framed"))],
    [
      "a row's highlight, and an app's data-state on a table not selectable",
      table(
        {},
        body(
          {},
          row({ highlight: "new" }, cell({}, "New")),
          row({ "data-state": "selected" }, cell({}, "Chosen")),
        ),
      ),
    ],
    [
      "numeric headers and cells",
      table(
        {},
        header({}, row({}, head({ numeric: true }, "POIs"))),
        body({}, row({}, cell({ numeric: true }, "1,204"))),
      ),
    ],
    ...(["ascending", "descending", "none", undefined] as const).map(
      (direction) =>
        [
          `a sortable header, ${direction ?? "with no direction"}`,
          table(
            {},
            header(
              {},
              row(
                {},
                head({ onSort: () => {}, sortDirection: direction }, "Name"),
                head(
                  { numeric: true, onSort: () => {}, sortDirection: direction },
                  "POIs",
                ),
              ),
            ),
          ),
        ] as [string, Drawn],
    ),
    [
      "the selection parts outside a selectable table draw nothing",
      table({}, header({}, row({}, head({}, selectAll()))), rows("ada")),
    ],
    [
      "a selectable table, its status and boxes in the product's words, before its rows mount",
      table(
        {
          selectable: true,
          defaultSelectedIds: ["ada"],
          selectionAnnouncement: (count: number, total: number) =>
            `${count} von ${total}`,
        },
        header(
          {},
          row(
            {},
            head({}, selectAll({ label: "Alle", className: "kozmos-parity" })),
          ),
        ),
        rows("ada", "grace"),
      ),
    ],
    [
      "a row select outside a row with an id draws nothing",
      table({ selectable: true }, body({}, row({}, cell({}, rowSelect())))),
    ],
    [
      "the selection parts take no app attribute, as React's pass none on",
      table(
        { selectable: true },
        header(
          {},
          row({}, head({}, selectAll({ id: "all", "data-parity": "a" }))),
        ),
        body(
          {},
          row(
            { rowId: "ada" },
            cell({}, rowSelect({ id: "one", disabled: true })),
          ),
        ),
      ),
    ],
  ])("%s", async (_name, tree) => {
    const { react, vue } = await both(tree, ["places", "all", "one"]);
    expect(vue).toBe(react);
  });
});

describe("KozmosTable, mounted, as React's", { timeout: STEPS_TIMEOUT }, () => {
  beforeAll(standIns);
  afterEach(unmountBoth);

  const users = ["ada", "grace", "katherine"];
  /** A selectable table of `ids`, each row with its box. */
  const selectable = (ids: string[]) => {
    const reactRows = (list: string[]) =>
      React.createElement(
        React.Fragment,
        null,
        React.createElement(
          KozmosReact.TableHeader,
          null,
          React.createElement(
            KozmosReact.TableRow,
            null,
            React.createElement(
              KozmosReact.TableHead,
              null,
              React.createElement(KozmosReact.TableSelectAll),
            ),
            React.createElement(KozmosReact.TableHead, null, "Name"),
          ),
        ),
        React.createElement(
          KozmosReact.TableBody,
          null,
          ...list.map((id) =>
            React.createElement(
              KozmosReact.TableRow,
              { key: id, rowId: id },
              React.createElement(
                KozmosReact.TableCell,
                null,
                React.createElement(KozmosReact.TableRowSelect, {
                  label: `Select ${id}`,
                }),
              ),
              React.createElement(KozmosReact.TableCell, null, id),
            ),
          ),
        ),
      );
    const vueRows = (list: string[]) => [
      h(KozmosTableHeader, null, () =>
        h(KozmosTableRow, null, () => [
          h(KozmosTableHead, null, () => h(KozmosTableSelectAll)),
          h(KozmosTableHead, null, () => "Name"),
        ]),
      ),
      h(KozmosTableBody, null, () =>
        list.map((id) =>
          h(KozmosTableRow, { key: id, rowId: id }, () => [
            h(KozmosTableCell, null, () =>
              h(KozmosTableRowSelect, { label: `Select ${id}` }),
            ),
            h(KozmosTableCell, null, () => id),
          ]),
        ),
      ),
    ];
    return {
      react: ({ rows = ids, ...props }: Record<string, unknown>) =>
        React.createElement(
          KozmosReact.Table,
          { selectable: true, ...props },
          reactRows(rows as string[]),
        ),
      vue: defineComponent({
        inheritAttrs: false,
        setup:
          (_, { attrs }) =>
          () => {
            const { rows = ids, ...rest } = attrs as Record<string, unknown>;
            return h(KozmosTable, { selectable: true, ...rest }, () =>
              vueRows(rows as string[]),
            );
          },
      }),
    };
  };
  const box = (name: string) =>
    document.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)!;
  const click = (name: string) => () => box(name).click();
  const space = (name: string) => () => {
    box(name).focus();
    keyOn(box(name), " ");
    box(name).dispatchEvent(
      new KeyboardEvent("keyup", { key: " ", bubbles: true }),
    );
    box(name).click();
  };
  const model = (start: unknown, own = false) => ({
    prop: "selectedIds",
    callback: "onSelectedIdsChange",
    vueProp: "selectedIds",
    listener: "onUpdate:selectedIds",
    start,
    own,
  });

  it("selects by its boxes and Space; the header's box is mixed, then checked, then clears", async () => {
    const { heard, shots } = await inBoth({
      ...selectable(users),
      props: { defaultSelectedIds: ["grace"] },
      vueProps: { defaultSelectedIds: ["grace"] },
      models: [model(undefined, true)],
      steps: [
        click("Select ada"),
        space("Select katherine"),
        click("Select ada"),
        click("Select all rows"),
        click("Select all rows"),
      ],
    });
    expect(heard.react.models.selectedIds).toEqual([
      [["grace", "ada"]],
      [["grace", "ada", "katherine"]],
      [["grace", "katherine"]],
      [["grace", "katherine", "ada"]],
      [[]],
    ]);
    expect(heard.vue).toEqual(heard.react);
    expect(shots.react[1]).toContain("2 rows selected");
    expect(shots.vue).toEqual(shots.react);
  });

  it("is held by the app, and a row that leaves leaves the total", async () => {
    const { heard, shots } = await inBoth({
      ...selectable(users),
      props: {},
      vueProps: {},
      models: [model(["ada"])],
      steps: [click("Select grace"), () => {}, click("Select all rows")],
      setLater: {
        1: { react: { rows: ["ada"] }, vue: { rows: ["ada"] } },
      },
    });
    expect(heard.react.models.selectedIds).toEqual([
      [["ada", "grace"]],
      // Grace, no longer drawn, stays selected.
      [["grace"]],
    ]);
    expect(heard.vue).toEqual(heard.react);
    expect(shots.vue).toEqual(shots.react);
  });

  it("an app that refuses the change keeps what it holds", async () => {
    const { heard, shots } = await inBoth({
      ...selectable(users),
      props: { selectedIds: [] },
      vueProps: { selectedIds: [] },
      models: [model(undefined, true)],
      steps: [click("Select ada"), click("Select all rows")],
    });
    expect(heard.react.models.selectedIds).toEqual([
      [["ada"]],
      [["ada", "grace", "katherine"]],
    ]);
    expect(heard.vue).toEqual(heard.react);
    expect(shots.vue).toEqual(shots.react);
  });

  it("v-model:selected-ids on the root: each change, as React's onSelectedIdsChange", async () => {
    const heard: string[][] = [];
    const { shots } = await inBoth({
      react: () =>
        React.createElement(
          KozmosReact.Table,
          { selectable: true },
          React.createElement(
            KozmosReact.TableBody,
            null,
            React.createElement(
              KozmosReact.TableRow,
              { rowId: "ada" },
              React.createElement(
                KozmosReact.TableCell,
                null,
                React.createElement(KozmosReact.TableRowSelect, {
                  label: "Select ada",
                }),
              ),
            ),
          ),
        ),
      vue: defineComponent({
        setup: () => () =>
          h(
            KozmosTable,
            {
              selectable: true,
              "onUpdate:selectedIds": (ids: string[]) => heard.push(ids),
            },
            () =>
              h(KozmosTableBody, null, () =>
                h(KozmosTableRow, { rowId: "ada" }, () =>
                  h(KozmosTableCell, null, () =>
                    h(KozmosTableRowSelect, { label: "Select ada" }),
                  ),
                ),
              ),
          ),
      }),
      props: {},
      vueProps: {},
      models: [],
      steps: [click("Select ada")],
    });
    expect(heard).toEqual([["ada"]]);
    expect(shots.vue).toEqual(shots.react);
  });

  it("a sortable header's press asks to sort, and the app's direction is drawn", async () => {
    let reactSorts = 0;
    let vueSorts = 0;
    const { shots } = await inBoth({
      react: ({ direction }: Record<string, unknown>) =>
        React.createElement(
          KozmosReact.Table,
          null,
          React.createElement(
            KozmosReact.TableHeader,
            null,
            React.createElement(
              KozmosReact.TableRow,
              null,
              React.createElement(
                KozmosReact.TableHead,
                {
                  numeric: true,
                  sortDirection: direction as never,
                  onSort: () => (reactSorts += 1),
                },
                "POIs",
              ),
            ),
          ),
        ),
      vue: defineComponent({
        inheritAttrs: false,
        setup:
          (_, { attrs }) =>
          () =>
            h(KozmosTable, null, () =>
              h(KozmosTableHeader, null, () =>
                h(KozmosTableRow, null, () =>
                  h(
                    KozmosTableHead,
                    {
                      numeric: true,
                      sortDirection: attrs.direction as never,
                      onSort: () => (vueSorts += 1),
                    },
                    () => "POIs",
                  ),
                ),
              ),
            ),
      }),
      props: {},
      vueProps: {},
      models: [],
      steps: [
        () => document.querySelector("button")!.click(),
        () => document.querySelector("button")!.click(),
      ],
      setLater: {
        0: {
          react: { direction: "ascending" },
          vue: { direction: "ascending" },
        },
        1: {
          react: { direction: "descending" },
          vue: { direction: "descending" },
        },
      },
    });
    expect(reactSorts).toBe(2);
    expect(vueSorts).toBe(reactSorts);
    expect(shots.react[1]).toContain('aria-sort="ascending"');
    expect(shots.vue).toEqual(shots.react);
  });

  it("the scroller scrolls sideways by its arrows, as React's", async () => {
    const scrolled = { react: [] as number[], vue: [] as number[] };
    let side: "react" | "vue" = "react";
    const scroller = () =>
      document.querySelector<HTMLDivElement>("div[tabindex='0']")!;
    const lay = () => {
      const box = scroller();
      Object.defineProperty(box, "scrollWidth", { value: 800 });
      Object.defineProperty(box, "clientWidth", { value: 400 });
      box.scrollBy = ((options: ScrollToOptions) =>
        scrolled[side].push(options.left ?? 0)) as never;
    };
    await inBoth({
      react: () =>
        React.createElement(
          KozmosReact.Table,
          null,
          React.createElement(KozmosReact.TableCaption, null, "Wide"),
        ),
      vue: defineComponent({
        setup: () => () =>
          h(KozmosTable, null, () => h(KozmosTableCaption, null, () => "Wide")),
      }),
      props: {},
      vueProps: {},
      models: [],
      steps: [
        lay,
        () => keyOn(scroller(), "ArrowRight"),
        () => keyOn(scroller(), "ArrowLeft"),
        () => {
          side = "vue";
        },
      ],
    });
    expect(scrolled.react).toEqual([40, -40]);
    expect(scrolled.vue).toEqual(scrolled.react);
  });
});
