// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref } from "vue";
import {
  KozmosResizeHandle,
  KozmosText,
  KozmosThemeProvider,
} from "../../src/index";
import {
  e,
  key,
  mountReact,
  mountVue,
  settle,
  STEPS_TIMEOUT,
  unmountAll,
} from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element } from "./slotted";

/**
 * ResizeHandle's stories drawn in both: a panel at the start of its row, one
 * that can be put away, and one at the end. Then mounted in both, the same
 * keys, drags and presses, left to right and right to left: `v-model` hears
 * what `onValueChange` hears, `valueCommit` what `onValueCommit` does, and
 * each draws the same handle after every step.
 */
const both = (...children: Drawn[]) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children,
  });
const handle = (props: Record<string, unknown>): Drawn => {
  const { value, className, ...rest } = props;
  return {
    react: KozmosReact.ResizeHandle,
    vue: KozmosResizeHandle,
    props,
    vueProps: { ...rest, modelValue: value, class: className },
  };
};
const text = (props: Record<string, unknown>, words: string): Drawn => ({
  react: KozmosReact.Text,
  vue: KozmosText,
  props,
  children: [words],
});

/** What each story draws: the panel at 200, the handle and the page. */
const story = (props: Record<string, unknown> = {}) => {
  const panel: Drawn = {
    ...element("div", {
      id: "panel",
      className: "shrink-0 overflow-hidden",
      style: { width: 200 },
    }),
    vueProps: {
      id: "panel",
      class: "shrink-0 overflow-hidden",
      style: { width: "200px" },
    },
    children: [
      {
        ...element("div", { className: "flex flex-col gap-2 p-4" }),
        children: [
          text({ weight: "semibold" }, "Assistant"),
          text({ size: "sm" }, "Ask about this building."),
        ],
      },
    ],
  };
  const edge = handle({
    label: "Resize the assistant",
    "aria-controls": "panel",
    min: 160,
    max: 240,
    value: 200,
    ...props,
  });
  const page: Drawn = {
    ...element("div", { className: "min-w-0 flex-1 bg-muted p-4" }),
    children: [text({ size: "sm" }, "Terminal A, level 1")],
  };
  return both({
    ...element("div", {
      className: "flex h-72 w-full overflow-hidden rounded-container border",
    }),
    children:
      props.panelPlacement === "end"
        ? [page, edge, panel]
        : [panel, edge, page],
  });
};

describe("KozmosResizeHandle draws what React's ResizeHandle draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await story();
    expect(react).toContain('role="separator"');
    expect(react).toContain('aria-valuemin="160"');
    expect(vue).toBe(react);
  });

  it("Collapsible: draws what React's story draws", async () => {
    const { react, vue } = await story({ collapsible: true });
    expect(react).toContain('aria-valuemin="0"');
    expect(vue).toBe(react);
  });

  it("PanelAtTheEnd: draws what React's story draws", async () => {
    const { react, vue } = await story({
      collapsible: true,
      panelPlacement: "end",
    });
    expect(react).toContain('data-panel="end"');
    expect(vue).toBe(react);
  });

  it.each([
    ["no width given", {}],
    ["a width to start from", { defaultValue: 240 }],
    ["a panel put away", { value: 0, collapsible: true }],
    ["the product's name for it", { label: "Panelin genişliği" }],
    ["an element that names it", { "aria-labelledby": "title" }],
    ["the app's attributes", { className: "mine", "aria-valuetext": "Wide" }],
  ] as const)("%s", async (_name, props) => {
    const { react, vue } = await both(handle({ min: 160, max: 400, ...props }));
    expect(vue).toBe(react);
  });
});

describe(
  "KozmosResizeHandle, mounted, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    Element.prototype.setPointerCapture ??= () => {};
    afterEach(unmountAll);

    type Step = (target: HTMLElement) => void;
    const pointer =
      (type: string, clientX: number, pointerId = 1): Step =>
      (target) =>
        target.dispatchEvent(
          Object.assign(
            new MouseEvent(type, {
              bubbles: true,
              cancelable: true,
              button: 0,
              clientX,
            }),
            { pointerId },
          ),
        );
    const click = (detail: number): Step => {
      return (target) =>
        target.dispatchEvent(
          new MouseEvent("click", { bubbles: true, detail }),
        );
    };
    const keys = (...names: string[]) =>
      names.map(
        (name): Step =>
          (target) =>
            void key(target, name),
      );
    const drag = (from: number, ...to: number[]) => [
      pointer("pointerdown", from),
      ...to.map((x) => pointer("pointermove", x)),
      pointer("pointerup", to[to.length - 1]!),
      click(1),
    ];
    const press = [
      pointer("pointerdown", 200),
      pointer("pointerup", 200),
      click(1),
    ];

    /** The steps on React's, then on Vue's: what was heard and drawn. */
    async function run(
      props: { collapsible?: boolean; panelPlacement?: "start" | "end" },
      steps: Step[],
      { controlled = false, refuse = false, rtl = false } = {},
    ) {
      const style = { direction: rtl ? "rtl" : "ltr" } as const;
      const fixed = { min: 160, max: 400, style, ...props };
      const walk = async (react: boolean) => {
        const drawn: string[] = [];
        for (const step of steps) {
          const target =
            document.querySelector<HTMLElement>("[role=separator]")!;
          if (react) await act(async () => step(target));
          else step(target);
          await settle();
          drawn.push(
            ["aria-valuenow", "data-collapsed", "data-dragging"]
              .map((name) => target.getAttribute(name))
              .join(" "),
          );
        }
        return drawn;
      };
      const heard = { react: [] as unknown[], vue: [] as unknown[] };
      const Owner = () => {
        const [value, setValue] = React.useState(240);
        return e(KozmosReact.ResizeHandle, {
          ...fixed,
          ...(controlled ? { value } : { defaultValue: 240 }),
          onValueChange: (next: number) => {
            heard.react.push(["change", next]);
            if (!refuse) setValue(next);
          },
          onValueCommit: (next: number) => heard.react.push(["commit", next]),
        } as never);
      };
      await mountReact(() => e(Owner));
      const react = await walk(true);
      const value = ref(240);
      await mountVue(() =>
        h(KozmosResizeHandle, {
          ...fixed,
          ...(controlled ? { modelValue: value.value } : { defaultValue: 240 }),
          "onUpdate:modelValue": (next: number) => {
            heard.vue.push(["change", next]);
            if (!refuse) value.value = next;
          },
          onValueCommit: (next: number) => heard.vue.push(["commit", next]),
        }),
      );
      const vue = await walk(false);
      expect(vue).toEqual(react);
      expect(heard.vue).toEqual(heard.react);
      return { drawn: vue, heard: heard.vue };
    }
    const widths = (drawn: string[]) =>
      drawn.map((step) => Number(step.split(" ")[0]));

    it("update:modelValue fires as React's onValueChange", async () => {
      const { drawn, heard } = await run(
        {},
        keys("ArrowRight", "ArrowLeft", "End", "End", "Home", "a"),
      );
      expect(widths(drawn)).toEqual([256, 240, 400, 400, 160, 160]);
      expect(heard).toHaveLength(8);
    });

    it("valueCommit fires as React's onValueCommit: once a drag", async () => {
      const { drawn, heard } = await run({}, drag(240, 241, 300, 900, 20));
      expect(widths(drawn)).toEqual([240, 240, 300, 400, 160, 160, 160]);
      expect(heard).toEqual([
        ["change", 300],
        ["change", 400],
        ["change", 160],
        ["commit", 160],
      ]);
    });

    it("mirrors right to left, and for a panel at the end", async () => {
      const steps = [...keys("ArrowLeft"), ...drag(200, 180)];
      const rtl = await run({}, steps, { rtl: true });
      expect(widths(rtl.drawn)).toEqual([256, 256, 276, 276, 276]);
      const end = await run({ panelPlacement: "end" }, steps);
      expect(end).toEqual(rtl);
    });

    it("collapses by a drag, a press and Enter, and comes back", async () => {
      const { drawn } = await run({ collapsible: true }, [
        ...drag(240, 60),
        ...press,
        ...keys("ArrowRight", "Enter", "Enter"),
        click(0),
        ...keys("ArrowLeft", "ArrowRight"),
      ]);
      expect(widths(drawn)).toEqual([
        240, 0, 0, 0, 0, 0, 240, 256, 0, 256, 0, 0, 160,
      ]);
    });

    it("ignores a second pointer, and ends a drag taken away", async () => {
      const { drawn } = await run({}, [
        pointer("pointerdown", 240),
        pointer("pointerdown", 100, 2),
        pointer("pointermove", 180, 2),
        pointer("pointerup", 180, 2),
        pointer("pointermove", 260),
        pointer("lostpointercapture", 260),
        pointer("pointermove", 300),
      ]);
      expect(widths(drawn)).toEqual([240, 240, 240, 240, 260, 260, 260]);
      expect(drawn[4]).toContain("260  ");
    });

    it("holds a controlled width, taken or refused", async () => {
      const steps = [...keys("ArrowRight"), ...drag(200, 230)];
      const taken = await run({}, steps, { controlled: true });
      expect(widths(taken.drawn)).toEqual([256, 256, 286, 286, 286]);
      const refused = await run({}, steps, { controlled: true, refuse: true });
      expect(new Set(widths(refused.drawn))).toEqual(new Set([240]));
      expect(refused.heard).toContainEqual(["change", 256]);
    });

    it("calls the app's listener first, and stands back if prevented", async () => {
      const heard: string[] = [];
      await mountVue(() =>
        h(KozmosResizeHandle, {
          min: 160,
          max: 400,
          defaultValue: 240,
          onKeydown: (event: KeyboardEvent) => {
            heard.push(event.key);
            event.preventDefault();
          },
        }),
      );
      const target = document.querySelector("[role=separator]")!;
      key(target, "ArrowRight");
      await settle();
      expect(heard).toEqual(["ArrowRight"]);
      expect(target.getAttribute("aria-valuenow")).toBe("240");
    });
  },
);
