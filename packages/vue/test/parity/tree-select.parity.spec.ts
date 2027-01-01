// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref, type VNode } from "vue";
import { KozmosThemeProvider, KozmosTreeSelect } from "../../src/index";
import {
  body,
  e,
  focused,
  key,
  mountReact,
  mountVue,
  press,
  read,
  serverBoth,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";

/**
 * TreeSelect's stories drawn in both (GAP-322), on the server and mounted, as
 * its list is drawn in the theme's portal; then choosing by a press and by
 * the keyboard, a parent that only opens, the app's value, a locked field and
 * a form, the same steps in both.
 */
useOverlayPage();

type Props = Record<string, unknown>;
const DATA = [
  { id: "aviation", name: "Aviation" },
  {
    id: "healthcare",
    name: "Healthcare",
    children: [
      { id: "clinic", name: "Clinic" },
      { id: "hospital", name: "Hospital" },
    ],
  },
  { id: "retail", name: "Retail", children: [{ id: "mall", name: "Mall" }] },
];
const field = () =>
  document.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
const tree = () => document.querySelector<HTMLElement>('[role="tree"]');
const row = (id: string) =>
  document.querySelector<HTMLElement>(`[data-tree-id="${id}"]`)!;
const arrow = (id: string) =>
  row(id).querySelector<HTMLElement>("[data-tree-disclosure]")!;
const words = () => field().textContent;
const state = () => ({
  words: words(),
  rows:
    tree() &&
    [...tree()!.querySelectorAll("[role=treeitem]")].map(
      (item) => item.textContent,
    ),
  focus: focused(),
});
type Heard = unknown[];
type Change = (next: Props) => void;

/** React's props as Vue's: `value` is `v-model`, `description` a slot. */
const vueProps = ({ value, ...props }: Props) => ({
  ...props,
  ...(value === undefined ? {} : { modelValue: value }),
});

/** Each step's page, words, rows and focus, and what the app heard, in both. */
async function inBoth(
  props: Props,
  steps: ((change: Change) => void)[] = [],
  {
    dir,
    form,
    description,
  }: { dir?: "rtl"; form?: boolean; description?: string } = {},
) {
  const seen: Record<"react" | "vue", unknown[]> = { react: [], vue: [] };
  const base = {
    label: "Client type",
    placeholder: "Choose a type",
    data: DATA,
    ...props,
  };
  for (const side of ["react", "vue"] as const) {
    const heard: Heard = [];
    const events: never[] = [];
    let change: Change = () => {};
    if (side === "react") {
      const Tree = () => {
        const [now, setNow] = React.useState<Props>(base);
        change = (next) => setNow((was) => ({ ...was, ...next }));
        const part = e(KozmosReact.TreeSelect, {
          ...(now as { data: typeof DATA }),
          description,
          onValueChange: (id, item) => heard.push(["value", id, item]),
          onOpenChange: (open) => heard.push(["open", open]),
        });
        const held = form ? e("form", null, part) : part;
        return dir ? e(KozmosReact.ThemeProvider, { dir }, held) : held;
      };
      await mountReact(e(Tree), events);
    } else {
      const now = ref<Props>(base);
      change = (next) => (now.value = { ...now.value, ...next });
      const part = () =>
        h(
          KozmosTreeSelect,
          {
            ...vueProps(now.value),
            data: now.value.data as typeof DATA,
            "onUpdate:modelValue": (id: string, item: unknown) =>
              heard.push(["value", id, item]),
            "onUpdate:open": (open: boolean) => heard.push(["open", open]),
          },
          description ? { description: () => [description] } : {},
        );
      const held = () => (form ? h("form", [part()]) : part());
      await mountVue(
        (): VNode => (dir ? h(KozmosThemeProvider, { dir }, held) : held()),
        events,
      );
    }
    const look = () =>
      seen[side].push({
        // Right to left, Radix's popper grows a panel aligned to its start
        // from the left, and Reka's from the right, for every popover.
        page: dir
          ? body().replace(/(popper-transform-origin):(0|100)% /g, "$1:")
          : body(),
        ...state(),
      });
    look();
    for (const step of steps) {
      if (side === "react") await React.act(async () => step(change));
      else step(change);
      await settle();
      look();
    }
    seen[side].push(heard, read(events));
  }
  expect(seen.vue).toEqual(seen.react);
  const all = seen.vue as unknown[];
  return {
    looks: all.slice(0, -2) as (ReturnType<typeof state> & { page: string })[],
    heard: all.at(-2) as Heard,
    events: all.at(-1) as { eventName: string }[],
  };
}

const openIt = () => press(field());
const at = (name: string) => () => key(document.activeElement!, name);

describe("KozmosTreeSelect draws what React's TreeSelect draws", () => {
  it("Default, WithValue, LongPath and LeavesOnly, on the server", async () => {
    for (const props of [
      {},
      { defaultValue: "clinic" },
      { leavesOnly: true },
      { name: "type", required: true, defaultValue: "mall" },
    ] as Props[]) {
      const { react, vue } = await serverBoth(
        e(KozmosReact.TreeSelect, {
          label: "Client type",
          data: DATA,
          description: "Choose the closest match.",
          ...props,
        }),
        () =>
          h(
            KozmosTreeSelect,
            { label: "Client type", data: DATA, ...props } as never,
            { description: () => ["Choose the closest match."] },
          ),
      );
      expect(vue).toBe(react);
      expect(vue).toContain('aria-haspopup="tree"');
    }
  });

  it("States: required, an error, read only and disabled, mounted", async () => {
    for (const props of [
      { required: true },
      { error: "Choose the client's type" },
      { error: true },
      { readOnly: true, defaultValue: "hospital" },
      { disabled: true, defaultValue: "hospital" },
      { id: "type", "aria-describedby": "more", "data-testid": "field" },
      { name: "type", value: "gone" },
    ] as Props[]) {
      const { looks } = await inBoth(props, [], { description: "Help" });
      // Read only, the read-only grey; disabled, the disabled one.
      expect(looks[0].page.includes("bg-muted")).toBe(!!props.readOnly);
    }
    const both = await inBoth({ readOnly: true, disabled: true });
    expect(both.looks[0].page).not.toContain("bg-muted");
  });

  it("checks the chosen row at its end, after its meta, and keeps the place on every row", async () => {
    const { looks } = await inBoth(
      {
        value: "clinic",
        open: true,
        data: [
          { id: "aviation", name: "Aviation", meta: "12 sites" },
          {
            id: "healthcare",
            name: "Healthcare",
            children: [
              {
                id: "clinic",
                name: "Clinic",
                meta: ({ selected }: { selected: boolean }) =>
                  selected ? "Chosen" : "3 sites",
              },
            ],
          },
        ],
      },
      [
        () => {
          const places = [
            ...tree()!.querySelectorAll('[data-slot="tree-select-check"]'),
          ];
          expect(places).toHaveLength(3);
          expect(places.map((place) => place.nextElementSibling)).toEqual([
            null,
            null,
            null,
          ]);
          expect(places.map((place) => !!place.querySelector("svg"))).toEqual([
            false,
            false,
            true,
          ]);
        },
        (change) => change({ value: "aviation" }),
      ],
    );
    expect(looks[0].rows).toEqual([
      "Aviation12 sites",
      "Healthcare",
      "ClinicChosen",
    ]);
    expect(looks[2].rows).toEqual([
      "Aviation12 sites",
      "Healthcare",
      "Clinic3 sites",
    ]);
    for (const { page } of looks)
      expect(page.split("kozmos-option-check")).toHaveLength(2);
  });

  it("gives its list's rows the corner that fits its panel, by the panel's own class", async () => {
    const { looks } = await inBoth({ defaultOpen: true });
    expect(looks[0].page).toContain("kozmos-tree-select-list");
  });

  it("Open: at the choice, its branch open, in the theme's portal", async () => {
    const { looks } = await inBoth({
      defaultValue: "clinic",
      defaultOpen: true,
    });
    expect(looks[0].rows).toEqual([
      "Aviation",
      "Healthcare",
      "Clinic",
      "Hospital",
      "Retail",
    ]);
    expect(looks[0].words).toBe("Healthcare › Clinic");
    expect(looks[0].page).toContain('aria-selected="true"');
  });

  it("RightToLeft: the path's box runs the other way", async () => {
    const { looks } = await inBoth({ defaultValue: "clinic" }, [openIt], {
      dir: "rtl",
    });
    expect(looks[0].page).toContain('<bdi class="truncate" dir="ltr">');
    expect(looks[1].rows).toHaveLength(5);
  });
});

describe("and does what it does", () => {
  it(
    "chooses by a press: a parent too, which its arrow alone opens",
    async () => {
      const { looks, heard, events } = await inBoth({}, [
        openIt,
        () => press(arrow("healthcare")),
        () => press(row("healthcare")),
        openIt,
        () => press(row("healthcare")),
      ]);
      expect(looks[1].rows).toEqual(["Aviation", "Healthcare", "Retail"]);
      expect(looks[2].rows).toHaveLength(5);
      // The page behind the list is out of reach, and given back.
      expect(looks.map((look) => look.page.includes("inert"))).toEqual([
        false,
        true,
        true,
        false,
        true,
        false,
      ]);
      expect(looks[3]).toMatchObject({ words: "Healthcare", rows: null });
      expect(heard).toEqual([
        ["open", true],
        ["value", "healthcare", DATA[1]],
        ["open", false],
        ["open", true],
        // The choice it has already: closed, and nothing said.
        ["open", false],
      ]);
      expect(events.map((event) => event.eventName)).toEqual([
        "option_selected",
      ]);
    },
    STEPS_TIMEOUT,
  );

  it(
    "with leavesOnly, a parent only opens and closes",
    async () => {
      const { looks, heard } = await inBoth({ leavesOnly: true }, [
        openIt,
        () => press(row("healthcare")),
        () => press(row("healthcare")),
        () => press(row("retail")),
        () => press(row("mall")),
      ]);
      expect(looks.map((look) => look.rows?.length)).toEqual([
        undefined,
        3,
        5,
        3,
        4,
        undefined,
      ]);
      expect(looks.at(-1)!.words).toBe("Retail › Mall");
      expect(heard.filter(([what]: never) => what === "value")).toHaveLength(1);
    },
    STEPS_TIMEOUT,
  );

  it(
    "by the keyboard: opens, moves, opens a branch, chooses, and Escape",
    async () => {
      const { looks } = await inBoth({}, [
        () => field().focus(),
        at("ArrowDown"),
        at("End"),
        at("ArrowRight"),
        at("ArrowRight"),
        at("Enter"),
        at("ArrowUp"),
        at("Home"),
        at("h"),
        at("Escape"),
      ]);
      expect(looks[2].rows).toEqual(["Aviation", "Healthcare", "Retail"]);
      expect(looks[4].rows).toContain("Mall");
      expect(looks[6]).toMatchObject({ words: "Retail › Mall", rows: null });
      expect(looks[1].focus).toBe("Choose a type");
      expect(looks[6].focus).toBe("Retail › Mall");
      expect(looks[10]).toMatchObject({ words: "Retail › Mall", rows: null });
      expect(looks[10].focus).toBe("Retail › Mall");
    },
    STEPS_TIMEOUT,
  );

  it(
    "shows the app's value and open, and closes as it is locked",
    async () => {
      const { looks, heard } = await inBoth({ value: "aviation" }, [
        openIt,
        () => press(row("retail")),
        (change) => change({ value: "mall" }),
        (change) => change({ value: "" }),
        (change) => change({ open: true }),
        (change) => change({ open: false }),
        (change) => change({ open: undefined }),
        openIt,
        (change) => change({ readOnly: true }),
        openIt,
        (change) => change({ readOnly: false }),
      ]);
      expect(looks.map((look) => look.words)).toEqual([
        "Aviation",
        "Aviation",
        "Aviation",
        "Retail › Mall",
        ...Array(8).fill("Choose a type"),
      ]);
      expect(looks.map((look) => look.rows !== null)).toEqual([
        false,
        true,
        false,
        false,
        false,
        true,
        false,
        false,
        true,
        false,
        false,
        false,
      ]);
      expect(heard[1]).toEqual(["value", "retail", DATA[2]]);
    },
    STEPS_TIMEOUT,
  );

  it(
    "is a form's field, and required holds the form back",
    async () => {
      const sent: unknown[] = [];
      const form = () => document.querySelector("form")!;
      const say = () =>
        sent.push([new FormData(form()).get("type"), form().checkValidity()]);
      await inBoth(
        { name: "type", required: true },
        [
          say,
          () => form().querySelector("select")!.focus(),
          openIt,
          () => press(row("aviation")),
          say,
        ],
        { form: true },
      );
      const once = [
        ["", false],
        ["aviation", true],
      ];
      expect(sent).toEqual([...once, ...once]);
    },
    STEPS_TIMEOUT,
  );

  it("calls the app's keydown first, which can keep it shut", async () => {
    const onKeyDown = vi.fn((event: { preventDefault(): void }) =>
      event.preventDefault(),
    );
    await mountVue(() =>
      h(KozmosTreeSelect, {
        "aria-label": "Type",
        data: DATA,
        onKeydown: onKeyDown,
      }),
    );
    field().focus();
    key(field(), "ArrowDown");
    await settle();
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(tree()).toBeNull();
  });
});
