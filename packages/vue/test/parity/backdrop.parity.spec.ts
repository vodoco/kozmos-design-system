// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import {
  h,
  nextTick,
  ref,
  type ComponentPublicInstance,
  type VNode,
} from "vue";
import {
  KozmosBackdrop,
  KozmosButton,
  KozmosStack,
  KozmosText,
} from "../../src/index";
import {
  body,
  e,
  mountReact,
  mountVue,
  press,
  serverBoth,
  settle,
  useOverlayPage,
} from "./overlays";

/**
 * Backdrop, whose stories React draws by hand, drawn in both from one
 * description: inline and fixed (in the theme's portal), hidden, with
 * children, an app's class and attributes, and lit, a target, a list of
 * them, a rect and one that moves on (GAP-189): the cut-out's clip-path and
 * ring, written by the shared recipe in both. Inside a modal it is drawn in
 * the modal's content (tour-in-modal.parity.spec.ts).
 */
type Instance = ComponentPublicInstance | null;
type Props = Record<string, unknown>;
const asVue = ({ className, ...rest }: Props = {}) => ({
  ...rest,
  ...(className === undefined ? {} : { class: className }),
});

/** A box with two buttons, and a Backdrop lighting `lit` of them. */
function reactLit(lit: "update" | "both" | "none" | "rect", props: Props = {}) {
  function Tree() {
    const discard = React.useRef<HTMLButtonElement>(null);
    const update = React.useRef<HTMLButtonElement>(null);
    const target =
      lit === "update"
        ? update
        : lit === "both"
          ? [discard, update]
          : lit === "rect"
            ? { top: 10, left: 20, width: 30, height: 40 }
            : null;
    return e(
      "div",
      { className: "h-64 w-full relative" },
      e(
        KozmosReact.Stack,
        { className: "p-6", gap: 4 },
        e(KozmosReact.Text, null, "Draft saved 2 minutes ago"),
        e(
          KozmosReact.Stack,
          { direction: "row", gap: 2 },
          e(
            KozmosReact.Button,
            { ref: discard, variant: "outline" },
            "Discard",
          ),
          e(KozmosReact.Button, { ref: update }, "Update"),
        ),
      ),
      e(KozmosReact.Backdrop, { placement: "inline", target, ...props }),
    );
  }
  return e(Tree);
}

function vueLit(
  lit: "update" | "both" | "none" | "rect",
  props: Props = {},
): () => VNode {
  const discard = ref<Instance>(null);
  const update = ref<Instance>(null);
  return () =>
    h("div", { class: "h-64 w-full relative" }, [
      h(KozmosStack, { class: "p-6", gap: 4 }, () => [
        h(KozmosText, null, () => "Draft saved 2 minutes ago"),
        h(KozmosStack, { direction: "row", gap: 2 }, () => [
          h(
            KozmosButton,
            { ref: discard, variant: "outline" },
            () => "Discard",
          ),
          h(KozmosButton, { ref: update }, () => "Update"),
        ]),
      ]),
      h(KozmosBackdrop, {
        placement: "inline",
        target:
          lit === "update"
            ? update.value
            : lit === "both"
              ? [discard.value, update.value]
              : lit === "rect"
                ? { top: 10, left: 20, width: 30, height: 40 }
                : null,
        ...asVue(props),
      }),
    ]);
}

/** Boxes jsdom does not lay out: each button where a browser would put it. */
function layOutButtons() {
  const spy = vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockImplementation(function (this: HTMLElement) {
      const at = (x: number, y: number, width: number, height: number) =>
        ({
          x,
          y,
          left: x,
          top: y,
          width,
          height,
          right: x + width,
          bottom: y + height,
          toJSON: () => ({}),
        }) as DOMRect;
      const words = this.textContent?.trim();
      if (this.tagName === "BUTTON" && words === "Discard")
        return at(24, 60, 90, 44);
      if (this.tagName === "BUTTON" && words === "Update")
        return at(122, 60, 80, 44);
      if (this.classList.contains("kozmos-backdrop-layer"))
        return at(0, 0, 400, 256);
      return at(0, 0, 0, 0);
    });
  return () => spy.mockRestore();
}

useOverlayPage();

describe("KozmosBackdrop draws what React's Backdrop draws", () => {
  it("Default: an inline scrim over its box, drawn on a server as React's", async () => {
    const tree = () =>
      e(
        "div",
        { className: "h-64 w-full relative border" },
        e(
          "div",
          { className: "absolute inset-0 flex items-center justify-center" },
          "Content behind backdrop",
        ),
        e(KozmosReact.Backdrop, { placement: "inline" }),
      );
    const vue = () =>
      h("div", { class: "h-64 w-full relative border" }, [
        h(
          "div",
          { class: "absolute inset-0 flex items-center justify-center" },
          "Content behind backdrop",
        ),
        h(KozmosBackdrop, { placement: "inline" }),
      ]);
    const server = await serverBoth(tree(), vue);
    expect(server.react).toContain("kozmos-backdrop-solid");
    expect(server.vue).toBe(server.react);
    expect(await mountVue(vue)).toBe(await mountReact(tree()));
  });

  it.each<[string, Props]>([
    ["fixed, in the theme's portal", {}],
    ["hidden", { visible: false }],
    ["with children", { children: "Loading the map" }],
    [
      "an app's class and attributes",
      {
        className: "kozmos-test",
        "data-parity": "backdrop",
        role: "presentation",
      },
    ],
  ])("%s: mounted, as React's", async (_name, props) => {
    const { children, ...rest } = props;
    const react = await mountReact(
      e(KozmosReact.Backdrop, rest, children as string | undefined),
    );
    const vue = await mountVue(() =>
      h(
        KozmosBackdrop,
        asVue(rest),
        children === undefined ? undefined : () => children as string,
      ),
    );
    expect(vue).toBe(react);
    if (props.visible === false) expect(react).not.toContain("kozmos-backdrop");
    else expect(react).toContain("kozmos-backdrop-layer");
  });

  it("is drawn in the portal only once the provider's portal exists, as React's", async () => {
    const server = await serverBoth(e(KozmosReact.Backdrop), () =>
      h(KozmosBackdrop),
    );
    expect(server.react).not.toContain("kozmos-backdrop");
    expect(server.vue).toBe(server.react);
  });

  it.each<["update" | "both" | "none" | "rect", string]>([
    ["update", "Target"],
    ["both", "TargetList"],
    ["none", "a target that is not there"],
    ["rect", "a rect"],
  ])("%s (%s): its cut-out and ring, as React's", async (lit) => {
    const restore = layOutButtons();
    try {
      const react = await mountReact(reactLit(lit));
      const vue = await mountVue(vueLit(lit));
      expect(vue).toBe(react);
      expect(react).toContain("kozmos-backdrop-scrim");
      if (lit === "none") expect(react).not.toContain("clip-path");
      else expect(react).toContain("clip-path:path(");
    } finally {
      restore();
    }
  });

  it("its own padding and radius, as React's", async () => {
    const restore = layOutButtons();
    try {
      const props = { targetPadding: 4, targetRadius: 2 };
      const react = await mountReact(reactLit("update", props));
      const vue = await mountVue(vueLit("update", props));
      expect(vue).toBe(react);
      expect(react).toContain("translate(116px, 54px)");
    } finally {
      restore();
    }
  });

  it("MovingTarget: a press on the lit button moves the cut-out to the next one, as React's", async () => {
    const restore = layOutButtons();
    // Motion reduced, so the cut-out moves at once, in both.
    const media = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes("reduce"),
      media: query,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    })) as unknown as typeof window.matchMedia;
    try {
      const names = ["Discard", "Update"];
      const React_ = () => {
        const refs = [
          React.useRef<HTMLButtonElement>(null),
          React.useRef<HTMLButtonElement>(null),
        ];
        const [at, setAt] = React.useState(0);
        return e(
          "div",
          { className: "relative" },
          ...names.map((name, i) =>
            e(
              KozmosReact.Button,
              { key: name, ref: refs[i], onClick: () => setAt((at + 1) % 2) },
              name,
            ),
          ),
          e(KozmosReact.Backdrop, { placement: "inline", target: refs[at] }),
        );
      };
      const steps = [ref<Instance>(null), ref<Instance>(null)];
      const at = ref(0);
      const vueTree = () =>
        h("div", { class: "relative" }, [
          ...names.map((name, i) =>
            h(
              KozmosButton,
              { ref: steps[i], onClick: () => (at.value = (at.value + 1) % 2) },
              () => name,
            ),
          ),
          h(KozmosBackdrop, { placement: "inline", target: steps[at.value] }),
        ]);
      const ring = () =>
        document.querySelector<HTMLElement>(".kozmos-backdrop-ring")!.style
          .transform;
      const pressDiscard = () =>
        press(
          [...document.querySelectorAll("button")].find(
            (b) => b.textContent === "Discard",
          )!,
        );
      await mountReact(e(React_));
      const reactBefore = ring();
      await act(pressDiscard);
      await settle();
      const reactAfter = ring();
      await mountVue(vueTree);
      const vueBefore = ring();
      await pressDiscard();
      await nextTick();
      await settle();
      expect([vueBefore, ring()]).toEqual([reactBefore, reactAfter]);
      expect(reactAfter).not.toBe(reactBefore);
      expect(body()).toContain("Update");
    } finally {
      window.matchMedia = media;
      restore();
    }
  });
});
