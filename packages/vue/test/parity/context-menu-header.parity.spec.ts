// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref } from "vue";
import {
  KozmosCombobox,
  KozmosContextMenu,
  KozmosContextMenuContent,
  KozmosContextMenuItem,
  KozmosContextMenuTrigger,
  KozmosSelect,
  KozmosSelectContent,
  KozmosSelectItem,
  KozmosSelectTrigger,
  KozmosSelectValue,
  KozmosText,
} from "../../src/index";
import { useLog, type Step } from "./menus";
import {
  body,
  button,
  byRole,
  e,
  key,
  mountReact,
  mountVue,
  press,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";

/**
 * ContextMenuContent's `header` (GAP-499), the picker of what the menu acts
 * on, mounted in both: the same presses and keys on React's and on Vue's,
 * with a Combobox and with a Select, modal and not, leave the same focus,
 * lists, names and words said.
 */
useOverlayPage();

const FEATURES = ["Gate A12", "Gate A14", "Desk 3"];
const OPTIONS = FEATURES.map((label) => ({ label, value: label }));
type Picker = "combobox" | "select" | "words" | "none";

const react = (
  picker: Picker,
  modal: boolean,
  hear: (name: string) => (payload?: unknown) => void,
) =>
  function Tree() {
    const [feature, setFeature] = React.useState("Gate A12");
    const header = {
      none: undefined,
      words: e(KozmosReact.Text, null, feature),
      combobox: e(KozmosReact.Combobox, {
        "aria-label": "Map feature",
        clearable: false,
        options: OPTIONS,
        value: feature,
        onValueChange: setFeature,
      }),
      select: e(
        KozmosReact.Select,
        { value: feature, onValueChange: setFeature } as never,
        e(
          KozmosReact.SelectTrigger,
          { "aria-label": "Map feature" },
          e(KozmosReact.SelectValue),
        ),
        e(
          KozmosReact.SelectContent,
          null,
          FEATURES.map((value) =>
            e(KozmosReact.SelectItem, { key: value, value } as never, value),
          ),
        ),
      ),
    }[picker];
    return e(
      KozmosReact.ContextMenu,
      { modal, onOpenChange: hear("openChange") } as never,
      e(KozmosReact.ContextMenuTrigger, null, "The map"),
      e(
        KozmosReact.ContextMenuContent,
        { "aria-label": `Actions for ${feature}`, header } as never,
        e(KozmosReact.ContextMenuItem, { disabled: true } as never, "Paste"),
        e(
          KozmosReact.ContextMenuItem,
          { onSelect: () => hear("copy")(feature) } as never,
          "Copy",
        ),
        e(KozmosReact.ContextMenuItem, null, "Move"),
      ),
    );
  };

const vue = (
  picker: Picker,
  modal: boolean,
  hear: (name: string) => (payload?: unknown) => void,
) => {
  const feature = ref("Gate A12");
  const pick = {
    modelValue: () => feature.value,
    "onUpdate:modelValue": (value: unknown) => {
      feature.value = value as string;
    },
  };
  const header = {
    none: undefined,
    words: () => [h(KozmosText, null, () => feature.value)],
    combobox: () => [
      h(KozmosCombobox, {
        "aria-label": "Map feature",
        clearable: false,
        options: OPTIONS,
        modelValue: pick.modelValue(),
        "onUpdate:modelValue": pick["onUpdate:modelValue"],
      }),
    ],
    select: () => [
      h(
        KozmosSelect,
        {
          modelValue: pick.modelValue(),
          "onUpdate:modelValue": pick["onUpdate:modelValue"],
        },
        () => [
          h(KozmosSelectTrigger, { "aria-label": "Map feature" }, () =>
            h(KozmosSelectValue),
          ),
          h(KozmosSelectContent, null, () =>
            FEATURES.map((value) =>
              h(KozmosSelectItem, { key: value, value }, () => value),
            ),
          ),
        ],
      ),
    ],
  }[picker];
  return () =>
    h(KozmosContextMenu, { modal, "onUpdate:open": hear("openChange") }, () => [
      h(KozmosContextMenuTrigger, null, () => "The map"),
      h(
        KozmosContextMenuContent,
        { "aria-label": `Actions for ${feature.value}` },
        {
          ...(header ? { header } : {}),
          default: () => [
            h(KozmosContextMenuItem, { disabled: true }, () => "Paste"),
            h(
              KozmosContextMenuItem,
              { onSelect: () => hear("copy")(feature.value) },
              () => "Copy",
            ),
            h(KozmosContextMenuItem, null, () => "Move"),
          ],
        },
      ),
    ]);
};

const panel = () =>
  document.querySelector<HTMLElement>(
    "[data-radix-menu-content], [data-reka-menu-content]",
  );
const field = () =>
  document.querySelector<HTMLInputElement>('[aria-label="Map feature"]')!;
const named = (role: string, words: string) =>
  byRole(role).find((element) => element.textContent?.trim() === words)!;

const open: Step = {
  name: "right click",
  act: () =>
    [...document.querySelectorAll("span")]
      .find((span) => span.textContent === "The map")!
      .dispatchEvent(
        new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          clientX: 30,
          clientY: 40,
        }),
      ),
};
const keys = (...names: string[]): Step[] =>
  names.map((name) => ({
    name,
    act: () =>
      name === "Shift+Tab"
        ? document.activeElement!.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "Tab",
              shiftKey: true,
              bubbles: true,
              cancelable: true,
            }),
          )
        : key(document.activeElement ?? document.body, name),
  }));
const write = (words: string): Step => ({
  name: `write "${words}"`,
  act: () => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(field(), words);
    field().dispatchEvent(new Event("input", { bubbles: true }));
  },
});
const pressOn = (name: string, target: () => Element): Step => ({
  name: `press ${name}`,
  act: () => press(target()),
});
const pointer = (name: string, type: string, target: () => Element): Step => ({
  name,
  act: () =>
    target().dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerType: "mouse",
      }),
    ),
});

/** What each step leaves. */
const state = (log: string[]) => {
  const active = document.activeElement as HTMLElement;
  const menu = document.querySelector('[role="menu"]');
  return {
    focus:
      active === document.body
        ? "the page"
        : active === panel()
          ? "the panel"
          : (active.getAttribute("aria-label") ?? active.textContent?.trim()),
    menu: menu?.getAttribute("aria-label"),
    list: byRole("option").map((option) => option.textContent?.trim()),
    listInReach: byRole("option").every((option) => !option.closest("[inert]")),
    expanded: panel()
      ?.querySelector('[role="combobox"]')
      ?.getAttribute("aria-expanded"),
    chosen: field()?.value || field()?.textContent?.trim(),
    said: panel()?.querySelector(':scope > [role="status"]')?.textContent,
    log: [...log],
  };
};

async function inBoth(
  picker: Picker,
  modal: boolean,
  steps: Step[],
  after?: () => unknown,
) {
  const seen = { react: [] as unknown[], vue: [] as unknown[] };
  for (const side of ["react", "vue"] as const) {
    const { log, hear } = useLog();
    if (side === "react") await mountReact(e(react(picker, modal, hear)));
    else await mountVue(vue(picker, modal, hear) as never);
    for (const step of steps) {
      if (side === "react") await act(async () => void (await step.act()));
      else await step.act();
      await settle();
      await settle();
      seen[side].push({ step: step.name, ...state(log) });
    }
    if (after) seen[side].push(await after());
  }
  return seen;
}
/** The last thing each step left, by its place in the steps. */
const at = (seen: unknown[], index: number) =>
  seen.at(index) as ReturnType<typeof state>;

describe(
  "ContextMenuContent's header, in both (GAP-499)",
  { timeout: STEPS_TIMEOUT },
  () => {
    for (const modal of [true, false]) {
      const kind = modal ? "modal" : "not modal";

      it(`stands outside the menu, which holds the rows and the name, ${kind}`, async () => {
        const seen = await inBoth("combobox", modal, [open], () => ({
          panel: ["role", "aria-label", "aria-orientation"].map((name) =>
            panel()!.getAttribute(name),
          ),
          children: [...panel()!.children].map((child) => [
            child.getAttribute("role"),
            child.className,
            child.contains(field()),
            !!child.querySelector('[role="menuitem"]'),
          ]),
        }));
        expect(seen.vue).toEqual(seen.react);
        expect(at(seen.vue, 0)).toMatchObject({
          focus: "Map feature",
          expanded: "false",
          menu: "Actions for Gate A12",
          said: "",
        });
        expect(seen.vue.at(-1)).toMatchObject({
          panel: [null, null, null],
          children: [
            [null, "kozmos-menu-header", true, false],
            ["menu", "p-1 pt-2", false, true],
            ["status", "sr-only", false, false],
          ],
        });
      });

      it(`Down goes to the first item, Up from it back, Tab through the header, ${kind}`, async () => {
        const seen = await inBoth("combobox", modal, [
          open,
          ...keys("ArrowDown", "ArrowDown", "ArrowUp", "ArrowUp"),
          ...keys("Tab", "Tab", "Shift+Tab", "Shift+Tab", "End", "Shift+Tab"),
        ]);
        expect(seen.vue).toEqual(seen.react);
        expect(
          (seen.vue as ReturnType<typeof state>[]).map(({ focus }) => focus),
        ).toEqual([
          "Map feature",
          "Copy",
          "Move",
          "Copy",
          "Map feature",
          // A key made by a script moves no focus of its own on Tab.
          "Map feature",
          "Map feature",
          "Map feature",
          "Map feature",
          "Map feature",
          "Map feature",
        ]);
        expect(
          (seen.vue as ReturnType<typeof state>[]).every(
            ({ expanded }) => expanded === "false",
          ),
        ).toBe(true);
      });

      it(`keeps what is typed; Escape shuts the list, then the menu, ${kind}`, async () => {
        const seen = await inBoth("combobox", modal, [
          open,
          ...keys("m"),
          write("gate"),
          ...keys("ArrowDown", "Escape", "Escape"),
        ]);
        expect(seen.vue).toEqual(seen.react);
        expect(at(seen.vue, 1).focus).toBe("Map feature");
        expect(at(seen.vue, 2)).toMatchObject({
          list: ["Gate A12", "Gate A14"],
          listInReach: true,
        });
        expect(at(seen.vue, 4)).toMatchObject({
          focus: "Map feature",
          expanded: "false",
          menu: "Actions for Gate A12",
        });
        expect(at(seen.vue, 5).menu).toBeUndefined();
      });

      it(`choosing by the pointer keeps the menu open, says the new one once, and the items act on it, ${kind}`, async () => {
        const seen = await inBoth("combobox", modal, [
          open,
          pressOn("the field", field),
          write(""),
          pressOn("Desk 3", () => named("option", "Desk 3")),
          ...keys("ArrowDown", "Enter"),
        ]);
        expect(seen.vue).toEqual(seen.react);
        expect(at(seen.vue, 1).expanded).toBe("true");
        expect(at(seen.vue, 3)).toMatchObject({
          focus: "Map feature",
          chosen: "Desk 3",
          menu: "Actions for Desk 3",
          said: "Actions for Desk 3",
          list: [],
          log: ["openChange true"],
        });
        expect(at(seen.vue, 5).log).toEqual([
          "openChange true",
          'copy "Desk 3"',
          "openChange false",
        ]);
      });

      it(`a Select in it takes the focus back with its new value, and no more is said, ${kind}`, async () => {
        const seen = await inBoth("select", modal, [
          open,
          ...keys("ArrowDown", "ArrowUp", "Enter"),
          ...keys("ArrowDown", "Enter", "ArrowDown", "Enter"),
        ]);
        expect(seen.vue).toEqual(seen.react);
        expect(at(seen.vue, 0).focus).toBe("Map feature");
        expect(at(seen.vue, 1).focus).toBe("Copy");
        expect(at(seen.vue, 2).focus).toBe("Map feature");
        expect(at(seen.vue, 3).list).toEqual(FEATURES);
        expect(at(seen.vue, 5)).toMatchObject({
          focus: "Map feature",
          chosen: "Gate A14",
          menu: "Actions for Gate A14",
          said: "",
          log: ["openChange true"],
        });
        expect(at(seen.vue, 7).log).toEqual([
          "openChange true",
          'copy "Gate A14"',
          "openChange false",
        ]);
      });
    }

    it("a row takes the focus from the field as the pointer goes over it, and gives it back as it leaves", async () => {
      const seen = await inBoth("combobox", true, [
        open,
        pointer("over Move", "pointermove", () => named("menuitem", "Move")),
        pointer("off Move", "pointerout", () => named("menuitem", "Move")),
        pointer("over Paste", "pointermove", () => named("menuitem", "Paste")),
      ]);
      expect(at(seen.react, 1).focus).toBe("Move");
      expect(at(seen.vue, 1).focus).toBe("Move");
    });

    it("the field's button is Tab's second stop, and the first item its third", async () => {
      const seen = await inBoth("combobox", true, [
        open,
        {
          name: "to the button",
          act: () => button("Open options")!.focus(),
        },
        ...keys("Tab", "Shift+Tab"),
      ]);
      expect(seen.vue).toEqual(seen.react);
      expect(at(seen.vue, 2).focus).toBe("Copy");
      expect(at(seen.vue, 3).focus).toBe("Map feature");
    });

    it("a header with nothing to focus leaves the focus on the panel, and Down goes to the first item", async () => {
      const seen = await inBoth("words", true, [open, ...keys("ArrowDown")]);
      expect(seen.vue).toEqual(seen.react);
      expect(at(seen.vue, 0).focus).toBe("the panel");
      expect(at(seen.vue, 1).focus).toBe("Copy");
    });

    it("with none the panel is the menu, as it was", async () => {
      const seen = await inBoth("none", true, [open], () => body());
      expect(seen.vue.at(0)).toEqual(seen.react.at(0));
      for (const html of [seen.react.at(-1), seen.vue.at(-1)]) {
        expect(html).not.toContain("kozmos-menu-header");
        expect(html).not.toContain('role="status"');
      }
      expect(panel()!.getAttribute("role")).toBe("menu");
      expect(panel()!.getAttribute("aria-label")).toBe("Actions for Gate A12");
    });
  },
);
