// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as ReactIcons from "@kozmos-ds/icons";
import * as VueIcons from "@kozmos-ds/icons/vue";
import * as KozmosReactDashboard from "@kozmos-ds/react/dashboard";
import * as React from "react";
import { h, nextTick, shallowRef } from "vue";
import * as ReactStories from "../../../react/src/dashboard/MapEditToolbar/MapEditToolbar.stories";
import {
  KozmosMapEditToolbar,
  mapEditToolbarItem,
  type KozmosMapEditToolbarItem,
} from "../../src/dashboard/index";
import * as VueStories from "../../src/dashboard/MapEditToolbar/MapEditToolbar.stories";
import {
  all,
  describedBy,
  inBoth,
  input,
  keyboard,
  nameOf,
  one,
  storyIn,
  storyNames,
  tabStops,
  type Pair,
  type Stories,
} from "./dashboard";
import {
  alike,
  e,
  mountReact,
  mountVue,
  press,
  serverBoth,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";

/**
 * MapEditToolbar's stories, one for each of Pointr Cloud's toolbars, drawn
 * in both, on the server and mounted, and React's own tests
 * (MapEditToolbar.test.tsx), run on both: tools pressed and let go, actions,
 * a disabled item that says why, the one tab stop and the arrow keys in
 * both directions, a tooltip's words, and what does not fit behind More.
 */
/** An item with its icon by name, each framework's own put in for it. */
type Item = Omit<
  Extract<KozmosMapEditToolbarItem, { id: string }>,
  "icon" | "type"
> & { type: "tool" | "action"; icon: string };
type Items = (Item | { type: "divider" })[];
const withIcons =
  (icons: Record<string, unknown>) =>
  (items: Items): unknown[] =>
    items.map((item) =>
      item.type === "divider" ? item : { ...item, icon: icons[item.icon] },
    );
const PAIR: Pair = {
  react: KozmosReactDashboard.MapEditToolbar,
  vue: KozmosMapEditToolbar,
  nodes: ["field"],
  values: {
    items: {
      react: withIcons(ReactIcons as Record<string, unknown>),
      vue: withIcons(VueIcons as Record<string, unknown>),
    },
  },
};

const item = (
  type: "tool" | "action",
  label: string,
  icon: string,
  more: Partial<Item> = {},
): Item => ({ type, id: label.toLowerCase(), label, icon, ...more });
const LINE = { type: "divider" as const };
// Cloud's create mode: [Polygon, Point, Circle] | [JSON] | [Undo, Redo, Clear].
const CREATE: Items = [
  item("tool", "Polygon", "Hexagon01"),
  item("tool", "Point", "MarkerPin01"),
  item("tool", "Circle", "Circle"),
  LINE,
  item("tool", "JSON", "Code02"),
  LINE,
  item("action", "Undo", "FlipBackward"),
  item("action", "Redo", "FlipForward", { disabled: true }),
  item("action", "Clear", "XSquare"),
];
// Cloud's geometry-set mode.
const GEOMETRY: Items = [
  item("tool", "Adjust", "Transform"),
  LINE,
  item("tool", "Cut-out", "ScissorsCut01"),
  item("tool", "Split", "Divider"),
  LINE,
  item("action", "Undo", "FlipBackward"),
  item("action", "Clear", "XSquare"),
];
const TOOLS = { label: "Geometry tools" };

const button = (name: string) => one("button", name, one("toolbar"));
const buttons = () => all("button", undefined, one("toolbar"));
const names = () => buttons().map(nameOf);
const pressed = () =>
  buttons()
    .filter((each) => each.getAttribute("aria-pressed") === "true")
    .map(nameOf);
/** The words of the tooltip open now, once each. */
const tooltip = () => all("tooltip").map((each) => each.textContent);

describe("KozmosMapEditToolbar draws what React's MapEditToolbar draws", () => {
  useOverlayPage();
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  // React's story draws its own parts, which find no portal in the built
  // provider's page, so the step stands elsewhere in it: each part is read
  // by itself.
  it("TourStepOnAnItem: the toolbar and the step, mounted", async () => {
    const story = storyIn(
      PAIR,
      ReactStories as unknown as Stories,
      VueStories as unknown as Stories,
      "TourStepOnAnItem",
    );
    const parts = () =>
      [".kozmos-map-edit-toolbar-frame", ".kozmos-tour-step-sections"].map(
        (part) => alike(document.querySelector(part)!.outerHTML),
      );
    await mountReact(story.react);
    const drawn = parts();
    await mountVue(story.vue);
    expect(parts()).toEqual(drawn);
    expect(drawn[1]).toContain("Straighten the walls");
  });

  for (const name of storyNames(ReactStories as unknown as Stories).filter(
    (each) => each !== "TourStepOnAnItem",
  ))
    it(`${name}: with React's args, on the server and mounted`, async () => {
      const story = storyIn(
        PAIR,
        ReactStories as unknown as Stories,
        VueStories as unknown as Stories,
        name,
      );
      // React's `field` is Vue's slot; every other arg is the same.
      const { field, ...args } = story.args.react;
      expect(field === undefined).toBe(name !== "Json");
      // Each framework's own icon, which the drawing compares.
      const plain = (value: unknown) =>
        JSON.stringify(value, (key, part) => (key === "icon" ? null : part));
      expect(plain(story.args.vue)).toBe(plain(args));
      const server = await serverBoth(story.react(), story.vue);
      expect(server.react).toContain("kozmos-map-edit-toolbar-item");
      expect(server.vue).toBe(server.react);
      const drawn = await mountReact(story.react);
      expect(await mountVue(story.vue)).toBe(drawn);
    });

  it("is a labelled, horizontal toolbar on a card, in a frame", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ ...TOOLS, items: CREATE, id: "tools" });
      const toolbar = one("toolbar", "Geometry tools");
      expect(toolbar.getAttribute("aria-orientation")).toBe("horizontal");
      expect([...toolbar.classList]).toEqual(
        expect.arrayContaining([
          "kozmos-map-edit-toolbar",
          "kozmos-surface-solid",
        ]),
      );
      // What the app writes is the toolbar's, not its frame's.
      expect(toolbar.id).toBe("tools");
      expect(toolbar.parentElement!.className).toBe(
        "kozmos-map-edit-toolbar-frame",
      );
      expect(names()).toEqual([
        "Polygon",
        "Point",
        "Circle",
        "JSON",
        "Undo",
        "Redo",
        "Clear",
      ]);
      for (const each of buttons()) {
        const icon = each.querySelector("svg")!;
        expect(icon.getAttribute("aria-hidden")).toBe("true");
        expect(icon.classList).toContain("kozmos-map-edit-toolbar-icon");
      }
    }));

  it("draws tools as toggles, actions as plain buttons, and dividers hidden", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ ...TOOLS, items: CREATE, defaultValue: "point" });
      expect(button("Polygon").getAttribute("aria-pressed")).toBe("false");
      expect(button("Point").getAttribute("aria-pressed")).toBe("true");
      expect(button("Point").getAttribute("data-state")).toBe("on");
      expect(button("Undo").hasAttribute("aria-pressed")).toBe(false);
      expect(button("Undo").classList).toContain("kozmos-button-ghost");
      const lines = [
        ...document.querySelectorAll(".kozmos-map-edit-toolbar-divider"),
      ];
      expect(lines.map((line) => line.getAttribute("role"))).toEqual([
        "none",
        "none",
      ]);
      for (const line of lines)
        expect(line.getAttribute("data-orientation")).toBe("vertical");
    }));

  it("chooses the tool pressed, and only that one, and lets it go when it is pressed again", async () => {
    await inBoth(PAIR, async (page) => {
      const onValueChange = vi.fn();
      await page.mount({ ...TOOLS, items: CREATE, onValueChange });
      await page.step(() => press(button("Polygon")));
      expect(pressed()).toEqual(["Polygon"]);
      await page.step(() => press(button("Circle")));
      expect(pressed()).toEqual(["Circle"]);
      await page.step(() => press(button("Circle")));
      expect(pressed()).toEqual([]);
      expect(onValueChange.mock.calls).toEqual([
        ["polygon"],
        ["circle"],
        [null],
      ]);
    });
    // As an app writes it: `v-model`, null for none.
    const chosen = shallowRef<string | null>(null);
    const ran: string[] = [];
    const items = PAIR.values!.items.vue(CREATE as never);
    await mountVue(() =>
      h(KozmosMapEditToolbar, {
        ...TOOLS,
        items: items as KozmosMapEditToolbarItem[],
        modelValue: chosen.value,
        "onUpdate:modelValue": (next) => {
          chosen.value = next;
        },
        onAction: (id) => ran.push(id),
      }),
    );
    await press(button("Point"));
    await nextTick();
    expect([chosen.value, pressed()]).toEqual(["point", ["Point"]]);
    await press(button("Point"));
    await nextTick();
    expect([chosen.value, pressed()]).toEqual([null, []]);
    await press(button("Undo"));
    expect([ran, chosen.value]).toEqual([["undo"], null]);
  });

  it("follows a controlled value, whatever is pressed", () =>
    inBoth(PAIR, async (page) => {
      const onValueChange = vi.fn();
      const held = {
        ...TOOLS,
        items: GEOMETRY,
        defaultValue: "adjust",
        onValueChange,
      };
      await page.mount({ ...held, value: "adjust" });
      await page.step(() => press(button("Split")));
      expect(onValueChange.mock.calls).toEqual([["split"]]);
      expect(pressed()).toEqual(["Adjust"]);
      await page.set({ ...held, value: "split" });
      expect(pressed()).toEqual(["Split"]);
      // Null is a value, none chosen, whatever it started with.
      await page.set({ ...held, value: null });
      expect(pressed()).toEqual([]);
    }));

  it("reports an action by its id, and never a disabled one", () =>
    inBoth(PAIR, async (page) => {
      const onAction = vi.fn();
      const onValueChange = vi.fn();
      await page.mount({ ...TOOLS, items: CREATE, onAction, onValueChange });
      await page.step(() => press(button("Undo")));
      const redo = button("Redo") as HTMLButtonElement;
      expect(redo.disabled).toBe(true);
      await page.step(() => redo.click());
      expect(onAction.mock.calls).toEqual([["undo"]]);
      expect(onValueChange).not.toHaveBeenCalled();
    }));

  // Decision 217 (GAP-284): MAP-619's Merge says why it is unavailable.
  describe("a disabled item with a reason", () => {
    const REASONED: Items = [
      item("tool", "Adjust", "Transform"),
      item("tool", "Merge", "Divider", {
        disabled: true,
        disabledReason: "Select two areas to merge them",
      }),
      item("action", "Clear", "XSquare", {
        disabled: true,
        disabledReason: "Nothing to clear",
        tooltip: "Remove every shape",
      }),
    ];

    it("stays focusable, says it is unavailable, is described by its reason, and does nothing", () =>
      inBoth(PAIR, async (page) => {
        const onAction = vi.fn();
        const onValueChange = vi.fn();
        await page.mount({
          ...TOOLS,
          items: REASONED,
          onAction,
          onValueChange,
        });
        for (const [name, reason] of [
          ["Merge", "Select two areas to merge them"],
          ["Clear", "Nothing to clear"],
        ]) {
          // Its name is its label: the reason is its description alone.
          const each = all<HTMLButtonElement>("button").find(
            (other) =>
              other.querySelector(".kozmos-map-edit-toolbar-label")!
                .textContent === name,
          )!;
          expect(each.disabled).toBe(false);
          expect(each.getAttribute("aria-disabled")).toBe("true");
          expect(describedBy(each)).toBe(reason);
          await page.step(() => press(each));
          each.focus();
          await page.step(() => keyboard("Enter"));
          await page.step(() => keyboard(" "));
        }
        expect(onAction).not.toHaveBeenCalled();
        expect(onValueChange).not.toHaveBeenCalled();
        expect(pressed()).toEqual([]);
      }));

    it("is reached by the arrow keys, and shows its reason, not its tooltip", () =>
      inBoth(PAIR, async (page) => {
        await page.mount({ ...TOOLS, items: REASONED });
        const at = () => document.activeElement!.getAttribute("data-item");
        const [first] = tabStops();
        await page.step(() => first.focus());
        expect(at()).toBe("adjust");
        expect(tooltip()).toEqual([]);
        await page.step(() => keyboard("ArrowRight"));
        expect(at()).toBe("merge");
        expect(tooltip()).toEqual(["Select two areas to merge them"]);
        await page.step(() => keyboard("ArrowRight"));
        expect(at()).toBe("clear");
        expect(tooltip()).toEqual(["Nothing to clear"]);
      }));

    it("without a reason, is disabled and skipped, with no tooltip", () =>
      inBoth(PAIR, async (page) => {
        await page.mount({
          ...TOOLS,
          items: REASONED.map((each) =>
            each.type === "divider"
              ? each
              : { ...each, disabledReason: undefined },
          ),
        });
        const merge = button("Merge") as HTMLButtonElement;
        expect(merge.disabled).toBe(true);
        expect(merge.hasAttribute("aria-disabled")).toBe(false);
        for (const name of ["Merge", "Clear"]) {
          expect(button(name).hasAttribute("aria-describedby")).toBe(false);
          expect(button(name).querySelector("[hidden]")).toBeNull();
        }
        await page.step(() => tabStops()[0].focus());
        await page.step(() => keyboard("ArrowRight"));
        expect(document.activeElement).toBe(button("Adjust"));
      }));
  });

  it("is one tab stop: the chosen tool, else the first item", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ ...TOOLS, items: CREATE });
      expect(tabStops().map(nameOf)).toEqual(["Polygon"]);
      await page.set({ ...TOOLS, items: CREATE, value: "json" });
      expect(tabStops().map(nameOf)).toEqual(["JSON"]);
      // One chosen while it is disabled is no stop: the first is.
      await page.set({
        ...TOOLS,
        items: CREATE.map((each) =>
          "id" in each && each.id === "json"
            ? { ...each, disabled: true }
            : each,
        ),
        value: "json",
      });
      expect(tabStops().map(nameOf)).toEqual(["Polygon"]);
    }));

  it("moves with the arrows, wraps, skips disabled items, and goes to the ends with Home and End", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ ...TOOLS, items: CREATE });
      await page.step(() => tabStops()[0].focus());
      const walk: [string, string][] = [
        ["ArrowRight", "Point"],
        ["ArrowRight", "Circle"],
        ["ArrowRight", "JSON"],
        ["ArrowRight", "Undo"],
        // Redo is disabled: skipped.
        ["ArrowRight", "Clear"],
        ["ArrowRight", "Polygon"],
        ["ArrowLeft", "Clear"],
        ["Home", "Polygon"],
        ["End", "Clear"],
      ];
      for (const [name, to] of walk) {
        let event!: KeyboardEvent;
        await page.step(() => void (event = keyboard(name)));
        expect([name, nameOf(document.activeElement!)]).toEqual([name, to]);
        // The page does not scroll with it.
        expect(event.defaultPrevented).toBe(true);
        expect(tabStops().map(nameOf)).toEqual([to]);
      }
      // A key that is none of these is left alone.
      expect(keyboard("ArrowDown").defaultPrevented).toBe(false);
    }));

  it("moves in the writing direction: ArrowLeft goes forward right to left", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ ...TOOLS, items: GEOMETRY }, undefined, {
        tag: "div",
        props: { dir: "rtl", style: { direction: "rtl" } },
      });
      await page.step(() => button("Adjust").focus());
      await page.step(() => keyboard("ArrowLeft"));
      expect(nameOf(document.activeElement!)).toBe("Cut-out");
      await page.step(() => keyboard("ArrowRight"));
      expect(nameOf(document.activeElement!)).toBe("Adjust");
      await page.step(() => keyboard("End"));
      expect(nameOf(document.activeElement!)).toBe("Clear");
    }));

  it("leaves a field in the card out of the arrows' order", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({
        ...TOOLS,
        items: GEOMETRY.slice(5),
        field: {
          react: () => e("input", { "aria-label": "GeoJSON" }),
          vue: () => h("input", { "aria-label": "GeoJSON" }),
        },
      });
      const field = input("GeoJSON");
      expect(field.closest(".kozmos-map-edit-toolbar-field")).not.toBeNull();
      field.focus();
      await page.step(() => keyboard("ArrowRight"));
      expect(document.activeElement).toBe(field);
      // With none, the card holds no empty box for it.
      await page.set({ ...TOOLS, items: GEOMETRY.slice(5) });
      expect(
        document.querySelector(".kozmos-map-edit-toolbar-field"),
      ).toBeNull();
    }));

  it("describes an item by its tooltip, on the item itself, still pressed while it is open", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({
        ...TOOLS,
        items: [
          item("tool", "Polygon", "Hexagon01", {
            tooltip: "Double click to finish drawing",
          }),
          item("action", "Undo", "FlipBackward", { tooltip: "Ctrl+Z" }),
        ],
        value: "polygon",
      });
      const [polygon, undo] = buttons();
      expect(describedBy(polygon)).toBe("Double click to finish drawing");
      expect(describedBy(undo)).toBe("Ctrl+Z");
      // No box round it: the trigger is the item in the row.
      expect(polygon.parentElement!.className).toBe(
        "kozmos-map-edit-toolbar-items",
      );
      await page.step(() => polygon.focus());
      expect(tooltip()).toEqual(["Double click to finish drawing"]);
      // The trigger writes its data-state over the toggle's "on"; the
      // pressed look reads aria-pressed (GAP-261), which it leaves alone.
      expect(polygon.getAttribute("data-state")).toBe("instant-open");
      expect(polygon.getAttribute("aria-pressed")).toBe("true");
      expect(describedBy(polygon)).toBe("Double click to finish drawing");
      // The words change with the item, on a button that stays.
      await page.step(() => undo.focus());
      expect(tooltip()).toEqual(["Ctrl+Z"]);
    }));

  describe("a tooltip held open (GAP-328)", () => {
    const items = [
      item("tool", "Adjust", "Transform", { tooltip: "Drag a corner" }),
      item("action", "Merge", "Divider", {
        disabled: true,
        disabledReason: "Select two areas to merge them",
      }),
      item("action", "Clear", "XSquare"),
    ];

    it("shows one item's with no pointer or focus, until Escape", () =>
      inBoth(PAIR, async (page) => {
        await page.mount({ ...TOOLS, items, openTooltip: "merge" });
        expect(tooltip()).toEqual(["Select two areas to merge them"]);
        expect(document.activeElement).toBe(document.body);
        await page.step(() => buttons()[2].focus());
        expect(tooltip()).toEqual(["Select two areas to merge them"]);
        await page.step(() => keyboard("Escape"));
        expect(tooltip()).toEqual([]);
      }));

    it("shows none for an item with nothing to say", () =>
      inBoth(PAIR, async (page) => {
        await page.mount({ ...TOOLS, items, openTooltip: "clear" });
        expect(tooltip()).toEqual([]);
      }));

    it("gives a tour step the item, or nothing, as React's does", async () => {
      const read = (at: (id: string) => Element | null) =>
        ["merge", "split"].map((id) => at(id)?.textContent ?? null);
      const icons = (from: Record<string, unknown>) =>
        withIcons(from)(items as Items);
      const held = React.createRef<HTMLDivElement>();
      await mountReact(
        e(KozmosReactDashboard.MapEditToolbar, {
          ref: held,
          label: "Tools",
          items: icons(ReactIcons as Record<string, unknown>),
        } as never),
      );
      const react = read(
        (id) => KozmosReactDashboard.mapEditToolbarItem(held, id).current,
      );
      const drawn = shallowRef<never>();
      const merge = mapEditToolbarItem(drawn, "merge");
      expect(merge.current).toBeNull();
      await mountVue(() =>
        h(KozmosMapEditToolbar, {
          ref: drawn,
          label: "Tools",
          items: icons(VueIcons as Record<string, unknown>) as never,
        }),
      );
      expect(merge.current?.getAttribute("data-item")).toBe("merge");
      // A template hands over the component itself.
      expect(mapEditToolbarItem(drawn.value, "merge").current).toBe(
        merge.current,
      );
      expect(read((id) => mapEditToolbarItem(drawn, id).current)).toEqual(
        react,
      );
      expect(react).toEqual([expect.stringContaining("Merge"), null]);
    });
  });

  describe("on a map too narrow for it", () => {
    // jsdom lays nothing out: every item is 56 wide, a divider 1 with the
    // stylesheet's 4 + 4 inline margins, the field as wide as it is told, and
    // the frame as wide as the map gives it.
    function emulateMap(width: number, fieldWidth = 56) {
      // Once in each framework: from the page's own, not the last one's.
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
      const isLine = (node: Element) =>
        node.classList.contains("kozmos-map-edit-toolbar-divider");
      vi.spyOn(
        HTMLElement.prototype,
        "getBoundingClientRect",
      ).mockImplementation(function (this: HTMLElement) {
        const field = this.classList.contains("kozmos-map-edit-toolbar-field");
        return new DOMRect(
          0,
          0,
          isLine(this) ? 1 : field ? fieldWidth : 56,
          48,
        );
      });
      const computed = window.getComputedStyle.bind(window);
      vi.spyOn(window, "getComputedStyle").mockImplementation(
        (node: Element, pseudo?: string | null) => {
          const style = computed(node, pseudo);
          if (!isLine(node)) return style;
          return new Proxy(style, {
            get(target, key) {
              if (key === "marginLeft" || key === "marginRight") return "4px";
              const value = Reflect.get(target, key);
              return typeof value === "function" ? value.bind(target) : value;
            },
          });
        },
      );
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(
        function (this: HTMLElement) {
          return this.classList.contains("kozmos-map-edit-toolbar-frame")
            ? width
            : 0;
        },
      );
      // What the toolbar watches, by the part of it: its frame, its field.
      const watched = {
        frame: new Map<Element, () => void>(),
        field: new Map<Element, () => void>(),
      };
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(private callback: () => void) {}
          observe(target: Element) {
            for (const part of ["frame", "field"] as const)
              if (target.className === `kozmos-map-edit-toolbar-${part}`)
                watched[part].set(target, this.callback);
          }
          unobserve(target: Element) {
            for (const part of [watched.frame, watched.field])
              if (part.get(target) === this.callback) part.delete(target);
          }
          disconnect() {
            for (const part of [watched.frame, watched.field])
              for (const [target, callback] of part)
                if (callback === this.callback) part.delete(target);
          }
        },
      );
      // An open menu watches its trigger's layout shifts with one (Floating
      // UI's, in Reka), which jsdom lacks: a stand-in that never reports.
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          observe() {}
          unobserve() {}
          disconnect() {}
        },
      );
      return {
        watched,
        resize(next: number) {
          width = next;
          for (const callback of watched.frame.values()) callback();
        },
        resizeField(next: number) {
          fieldWidth = next;
          for (const callback of watched.field.values()) callback();
        },
      };
    }

    it("shows every item when they fit, and no More", () =>
      inBoth(PAIR, async (page) => {
        emulateMap(1000);
        await page.mount({ ...TOOLS, items: CREATE });
        expect(names()).toHaveLength(7);
        expect(names()).not.toContain("More");
      }));

    it(
      "puts what does not fit, from the end, behind More",
      () =>
        inBoth(PAIR, async (page) => {
          // Polygon, Point, Circle and More: 56 × 4 = 224. The divider
          // after Circle, 1 + 4 + 4, would make 233.
          emulateMap(230);
          const onAction = vi.fn();
          const onValueChange = vi.fn();
          await page.mount({
            ...TOOLS,
            items: CREATE,
            onAction,
            onValueChange,
          });
          expect(names()).toEqual(["Polygon", "Point", "Circle", "More"]);
          // No divider is left at the end, before More.
          expect(
            document.querySelector(".kozmos-map-edit-toolbar-divider"),
          ).toBeNull();
          expect(button("More").getAttribute("aria-haspopup")).toBe("menu");
          await page.step(() => press(button("More")));
          expect(
            one("menuitemcheckbox", "JSON").getAttribute("aria-checked"),
          ).toBe("false");
          expect(all("menuitem").map(nameOf)).toEqual([
            "Undo",
            "Redo",
            "Clear",
          ]);
          expect(one("menuitem", "Redo").getAttribute("aria-disabled")).toBe(
            "true",
          );
          // One separator, between the groups: none leads the menu.
          expect(all("separator")).toHaveLength(1);
          await page.step(() => press(one("menuitem", "Clear")));
          expect(onAction.mock.calls).toEqual([["clear"]]);
          await page.step(() => press(button("More")));
          await page.step(() => press(one("menuitemcheckbox", "JSON")));
          expect(onValueChange.mock.calls).toEqual([["json"]]);
          // A tool chosen in the menu is checked there.
          await page.step(() => press(button("More")));
          expect(
            one("menuitemcheckbox", "JSON").getAttribute("aria-checked"),
          ).toBe("true");
        }),
      STEPS_TIMEOUT,
    );

    it("names what More holds, for a tour step to find it (GAP-328)", () =>
      inBoth(PAIR, async (page) => {
        emulateMap(300);
        await page.mount({
          ...TOOLS,
          items: [
            ...["A", "B", "C", "D", "E", "F"].map((name) =>
              item("tool", name, "Hexagon01"),
            ),
          ],
        });
        const more = document.querySelector('[data-item="more"]')!;
        const row = [...document.querySelectorAll("[data-item]")].map((each) =>
          each.getAttribute("data-item"),
        );
        expect(more.getAttribute("data-items")!.split("\n")).toEqual(
          ["a", "b", "c", "d", "e", "f"].filter((id) => !row.includes(id)),
        );
      }));

    it("counts an item's inline margins, and refits as the map is resized", () =>
      inBoth(PAIR, async (page) => {
        // Seven items and two dividers: 56 × 7 + 1 × 2 = 394 by their
        // boxes, 410 with the dividers' margins, so 400 cannot hold them.
        const map = emulateMap(400);
        await page.mount({ ...TOOLS, items: CREATE });
        expect(names()).toContain("More");
        await page.step(() => map.resize(410));
        expect(names()).toHaveLength(7);
        await page.step(() => map.resize(230));
        expect(names()).toEqual(["Polygon", "Point", "Circle", "More"]);
        await page.step(() => map.resize(1000));
        expect(names()).toHaveLength(7);
      }));

    describe("with its field", () => {
      const field = {
        react: () => e("input", { "aria-label": "GeoJSON" }),
        vue: () => h("input", { "aria-label": "GeoJSON" }),
      };

      it("refits when the field appears, and gives the items back when it goes (GAP-576)", () =>
        inBoth(PAIR, async (page) => {
          // Seven items of 56 and two dividers of 9: 410. The field takes 56.
          const map = emulateMap(420);
          await page.mount({ ...TOOLS, items: CREATE });
          expect(names()).toHaveLength(7);
          expect(names()).not.toContain("More");
          await page.set({ ...TOOLS, items: CREATE, field });
          expect(names()).toContain("More");
          expect(names()).not.toContain("Clear");
          await page.set({ ...TOOLS, items: CREATE });
          expect(names()).toHaveLength(7);
          expect(names()).not.toContain("More");
          // The field that went is not watched, the map still is.
          expect(map.watched.field.size).toBe(0);
          expect(map.watched.frame.size).toBe(1);
        }));

      it("refits as the field changes size, there from the first or not (GAP-576)", () =>
        inBoth(PAIR, async (page) => {
          for (const first of [field, undefined]) {
            // The field takes 56, 160 and then 10, of 420; the items 410.
            const map = emulateMap(420);
            await page.mount({
              ...TOOLS,
              items: CREATE,
              ...(first && { field: first }),
            });
            if (!first) await page.set({ ...TOOLS, items: CREATE, field });
            const beside = names().length;
            expect(names()).toContain("More");
            await page.step(() => map.resizeField(160));
            expect(names()).toContain("More");
            expect(names().length).toBeLessThan(beside);
            await page.step(() => map.resizeField(10));
            expect(names()).toHaveLength(7);
            expect(names()).not.toContain("More");
            page.unmount();
            expect(map.watched.field.size).toBe(0);
            expect(map.watched.frame.size).toBe(0);
          }
        }));
    });

    it("keeps More in the arrows' order", () =>
      inBoth(PAIR, async (page) => {
        emulateMap(230);
        await page.mount({ ...TOOLS, items: CREATE, moreLabel: "Mehr" });
        await page.step(() => button("Circle").focus());
        await page.step(() => keyboard("ArrowRight"));
        expect(document.activeElement).toBe(button("Mehr"));
        await page.step(() => keyboard("End"));
        expect(document.activeElement).toBe(button("Mehr"));
        await page.step(() => keyboard("ArrowRight"));
        expect(document.activeElement).toBe(button("Polygon"));
      }));

    it("measures a new set of items, and the same set never twice", () =>
      inBoth(PAIR, async (page) => {
        emulateMap(230);
        await page.mount({ ...TOOLS, items: CREATE });
        expect(names()).toEqual(["Polygon", "Point", "Circle", "More"]);
        const measured = vi.mocked(HTMLElement.prototype.getBoundingClientRect);
        measured.mockClear();
        // A new array of the same items, as a product renders it.
        await page.set({
          ...TOOLS,
          items: CREATE.map((each) => ({ ...each })),
        });
        expect(measured).not.toHaveBeenCalled();
        await page.set({ ...TOOLS, items: GEOMETRY.slice(0, 4) });
        expect(names()).toEqual(["Adjust", "Cut-out", "Split"]);
        expect(measured).toHaveBeenCalled();
      }));

    it("stops watching the map when it goes", () =>
      inBoth(PAIR, async (page) => {
        const map = emulateMap(1000);
        await page.mount({ ...TOOLS, items: CREATE });
        expect(map.watched.frame.size).toBe(1);
        page.unmount();
        expect(map.watched.frame.size).toBe(0);
      }));
  });
});
