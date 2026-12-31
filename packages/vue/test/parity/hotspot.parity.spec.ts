// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref, type ComponentPublicInstance, type VNode } from "vue";
import {
  KozmosBackdrop,
  KozmosButton,
  KozmosDialog,
  KozmosDialogContent,
  KozmosDialogTitle,
  KozmosHotspot,
  KozmosStack,
  KozmosThemeProvider,
} from "../../src/index";
import {
  body,
  button,
  e,
  mountReact,
  mountVue,
  settle,
  useOverlayPage,
} from "./overlays";

/**
 * Hotspot's stories drawn in both (GAP-324), mounted, as it is drawn in the
 * theme's portal, with boxes jsdom does not lay out; then its ripples, what
 * it marks, a control that moves, its leaving and a modal, the same steps in
 * both. A step's card beside it is tour-step.parity.spec.ts's.
 */
useOverlayPage();

type Instance = ComponentPublicInstance | null;
type Props = Record<string, unknown>;

/** "Draw a room" is 120 by 44 at `left`, 40; the rest is the window. */
let left = 100;
beforeEach(() => {
  left = 100;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      return this.textContent === "Draw a room" && this.matches("button")
        ? new DOMRect(left, 40, 120, 44)
        : new DOMRect(0, 0, 1024, 768);
    },
  );
});
afterEach(() => vi.restoreAllMocks());

const dot = () => document.querySelector<HTMLElement>(".kozmos-hotspot-dot");
const state = () =>
  dot() && {
    at: dot()!.style.transform,
    seen: dot()!.style.visibility,
    ripples: dot()!.getAttribute("data-ripples"),
  };

/** The controls and the hotspot; `props` can change, as an app's do. */
function reactTree(props: Props = {}, dir?: "rtl") {
  let change: (next: Props) => void = () => {};
  function Tree() {
    const room = React.useRef<HTMLButtonElement>(null);
    const [now, setNow] = React.useState(props);
    change = (next) => setNow((was) => ({ ...was, ...next }));
    const tools = e(
      KozmosReact.Stack,
      { direction: "row", gap: 2, wrap: "wrap", className: "p-6" },
      e(KozmosReact.Button, { variant: "outline" }, "Select"),
      e(KozmosReact.Button, { ref: room, variant: "outline" }, "Draw a room"),
      e(KozmosReact.Button, { variant: "outline" }, "Publish"),
      e(KozmosReact.Hotspot, { target: room, ...now }),
    );
    return dir ? e(KozmosReact.ThemeProvider, { dir }, tools) : tools;
  }
  return { tree: e(Tree), change: (next: Props) => change(next) };
}
function vueTree(props: Props = {}, dir?: "rtl") {
  const room = ref<Instance>(null);
  const now = ref(props);
  const tools = () =>
    h(
      KozmosStack,
      { direction: "row", gap: 2, wrap: "wrap", class: "p-6" },
      () => [
        h(KozmosButton, { variant: "outline" }, () => "Select"),
        h(KozmosButton, { ref: room, variant: "outline" }, () => "Draw a room"),
        h(KozmosButton, { variant: "outline" }, () => "Publish"),
        h(KozmosHotspot, { target: room.value, ...now.value } as never),
      ],
    );
  return {
    tree: (): VNode => (dir ? h(KozmosThemeProvider, { dir }, tools) : tools()),
    change: (next: Props) => {
      now.value = { ...now.value, ...next };
    },
  };
}

/** Each step's page and dot, in both. */
async function inBoth(
  props: Props | undefined,
  steps: ((change: (next: Props) => void) => void)[],
  dir?: "rtl",
) {
  const seen: Record<"react" | "vue", unknown[]> = { react: [], vue: [] };
  for (const side of ["react", "vue"] as const) {
    left = 100;
    const { className, ...rest } = props ?? {};
    const { tree, change } =
      side === "react"
        ? reactTree(props, dir)
        : vueTree({ ...rest, ...(className ? { class: className } : {}) }, dir);
    if (side === "react") await mountReact(tree as React.ReactElement);
    else await mountVue(tree as () => VNode);
    const look = () => seen[side].push({ page: body(), dot: state() });
    look();
    for (const step of steps) {
      if (side === "react") await React.act(async () => step(change));
      else step(change);
      await settle();
      look();
    }
  }
  expect(seen.vue).toEqual(seen.react);
  return seen.vue as { page: string; dot: ReturnType<typeof state> }[];
}
const ended = () => dot()!.dispatchEvent(new Event("animationend"));
const over = () =>
  button("Draw a room")!.dispatchEvent(new PointerEvent("pointerenter"));

describe("KozmosHotspot draws what React's Hotspot draws", () => {
  it("Default: marks the control's top right corner, rippling", async () => {
    const [first] = await inBoth(undefined, []);
    expect(first.page).toContain('class="kozmos-hotspot');
    expect(first.page).toContain('aria-hidden="true"');
    expect(first.dot).toEqual({
      at: "translate(220px, 40px)",
      seen: "visible",
      ripples: "3",
    });
  });

  it("RightToLeft: is drawn in that provider's portal", async () => {
    const [first] = await inBoth(undefined, [], "rtl");
    expect(first.page).toContain('dir="rtl"');
    expect(first.dot).toMatchObject({ seen: "visible", ripples: "3" });
  });

  it("InATour: over a Backdrop lighting the same control", async () => {
    const both: string[] = [];
    const Tour = () => {
      const room = React.useRef<HTMLButtonElement>(null);
      return e(
        React.Fragment,
        null,
        e(KozmosReact.Button, { ref: room }, "Draw a room"),
        e(KozmosReact.Hotspot, { target: room }),
        e(KozmosReact.Backdrop, { target: room }),
      );
    };
    both.push(await mountReact(e(Tour)));
    const room = ref<Instance>(null);
    both.push(
      await mountVue(() => [
        h(KozmosButton, { ref: room }, () => "Draw a room"),
        h(KozmosHotspot, { target: room.value }),
        h(KozmosBackdrop, { target: room.value }),
      ]),
    );
    expect(both[1]).toBe(both[0]);
    expect(both[1].indexOf("kozmos-hotspot")).toBeLessThan(
      both[1].indexOf("kozmos-backdrop-layer"),
    );
  });

  it("ripples three times, and once more when hovered", async () => {
    const seen = await inBoth(undefined, [over, ended, over, ended]);
    expect(seen.map((each) => each.dot?.ripples)).toEqual([
      "3",
      "3",
      null,
      "1",
      null,
    ]);
  });

  it("takes an app's class, attributes and a rect, and follows a control", async () => {
    const seen = await inBoth({ className: "mine", id: "hint" }, [
      () => {
        left = 300;
      },
      (change) =>
        change({ target: { top: 5, left: 10, width: 20, height: 9 } }),
    ]);
    expect(seen[0].page).toContain("mine");
    expect(seen.map((each) => each.dot?.at)).toEqual([
      "translate(220px, 40px)",
      "translate(420px, 40px)",
      "translate(30px, 5px)",
    ]);
  });

  it("leaves when it is not visible, and comes back rippling", async () => {
    const seen = await inBoth({ visible: false }, [
      (change) => change({ visible: true }),
      ended,
      (change) => change({ visible: false }),
      (change) => change({ visible: true }),
    ]);
    expect(seen.map((each) => each.dot?.ripples ?? each.dot)).toEqual([
      null,
      "3",
      // Drawn, and at rest.
      expect.objectContaining({ ripples: null }),
      null,
      "3",
    ]);
  });

  it("is drawn in a modal's own content", async () => {
    await mountReact(
      e(
        KozmosReact.Dialog,
        { open: true },
        e(
          KozmosReact.DialogContent,
          { "aria-describedby": undefined },
          e(KozmosReact.DialogTitle, null, "Add a room"),
          e(KozmosReact.Hotspot, {
            target: { top: 5, left: 10, width: 20, height: 9 },
          }),
        ),
      ),
    );
    const inside = () =>
      document.querySelector('[role="dialog"] > .kozmos-hotspot')?.outerHTML;
    const react = inside();
    expect(react).toContain("kozmos-hotspot-dot");
    await mountVue(() =>
      h(KozmosDialog, { open: true }, () =>
        h(KozmosDialogContent, null, () => [
          h(KozmosDialogTitle, null, () => "Add a room"),
          h(KozmosHotspot, {
            target: { top: 5, left: 10, width: 20, height: 9 },
          }),
        ]),
      ),
    );
    expect(inside()).toBeDefined();
    expect(dot()!.style.transform).toBe("translate(30px, 5px)");
  });
});
