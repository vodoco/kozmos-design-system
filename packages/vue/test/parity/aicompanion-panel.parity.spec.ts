// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import {
  createApp,
  createCommentVNode,
  h,
  KeepAlive,
  nextTick,
  onMounted,
  ref,
  Transition,
} from "vue";
import {
  KozmosAICompanionPanel,
  KozmosAIInputBar,
  KozmosAIMessage,
  KozmosAIMessageList,
  KozmosDensityScope,
  KozmosDialog,
  KozmosDialogContent,
  KozmosDialogDescription,
  KozmosDialogTitle,
  KozmosIconButton,
  KozmosThemeProvider,
} from "../../src/index";
import { FRAMEWORKS, mountIn, type Each } from "./in-each";
import { button, e, key, serverBoth, useOverlayPage, wait } from "./overlays";

/**
 * AICompanionPanel in both. What its props draw, on a server
 * (story-renders.parity.spec.ts draws each of React's five stories itself,
 * mounted); then React's own tests (AICompanionPanel.test.tsx), each run in
 * React and in Vue: Escape and the close, where focus goes as it opens and
 * closes (row 60, decision 16), and what it covers, out of reach while it is
 * open (GAP-93). Last, what only Vue has: a leaving Transition and a
 * kept-alive panel. The panel's fill of a real shell's panel is
 * adaptive-map-shell-keys.parity.spec.ts's.
 */
interface Props {
  open?: boolean;
  title?: string;
  titleLevel?: 2 | 3 | 4 | 5 | 6;
  closeLabel?: string;
  headerVariant?: "default" | "panel";
  density?: "touch" | "compact" | "inherit";
  banner?: string;
  /** A button by this name in the header's actions. */
  action?: string;
  onClose?: () => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  /** In the panel: a field, which may focus itself as it mounts. */
  field?: "still" | "takes focus" | "handles Escape";
  className?: string;
  style?: Record<string, string | number>;
  [attribute: string]: unknown;
}
const reactPanel = ({ banner, action, field = "still", ...props }: Props) =>
  e(
    KozmosReact.AICompanionPanel,
    {
      ...(props as object),
      ...(banner ? { banner: e("p", null, banner) } : {}),
      ...(action ? { actions: e("button", null, action) } : {}),
    },
    e("p", { key: "thread" }, "thread"),
    e("input", {
      key: "ask",
      "aria-label": "Ask",
      autoFocus: field === "takes focus",
      ...(field === "handles Escape"
        ? {
            onKeyDown: (event: { key: string; preventDefault(): void }) => {
              if (event.key === "Escape") event.preventDefault();
            },
          }
        : {}),
    }),
  );
/** A field that focuses itself as it mounts, as React's `autoFocus` does. */
const TakesFocus = {
  setup() {
    const input = ref<HTMLInputElement | null>(null);
    onMounted(() => input.value!.focus());
    return () => h("input", { "aria-label": "Ask", ref: input });
  },
};
const vuePanel = ({
  banner,
  action,
  title,
  className,
  onKeyDown,
  field = "still",
  ...props
}: Props) =>
  h(
    KozmosAICompanionPanel,
    {
      ...props,
      ...(className ? { class: className } : {}),
      ...(onKeyDown ? { onKeydown: onKeyDown } : {}),
    } as never,
    {
      default: () => [
        h("p", "thread"),
        field === "takes focus"
          ? h(TakesFocus)
          : h("input", {
              "aria-label": "Ask",
              ...(field === "handles Escape"
                ? {
                    onKeydown: (event: KeyboardEvent) => {
                      if (event.key === "Escape") event.preventDefault();
                    },
                  }
                : {}),
            }),
      ],
      ...(title ? { title: () => title } : {}),
      ...(banner ? { banner: () => h("p", banner) } : {}),
      ...(action ? { actions: () => h("button", action) } : {}),
    } as never,
  );

useOverlayPage();
const noop = () => {};
const region = () => document.querySelector<HTMLElement>('[role="region"]');
const ask = () => document.querySelector<HTMLElement>('[aria-label="Ask"]')!;
const thread = () =>
  [...document.querySelectorAll("p")].find((p) => p.textContent === "thread")!;
/** A control outside the panel, as AISearchButton is in the SDK's sheet. */
const outside = (name: string) => {
  const element = document.body.appendChild(document.createElement("button"));
  element.textContent = name;
  return element;
};
const active = () => document.activeElement;

describe("KozmosAICompanionPanel draws what React's AICompanionPanel draws", () => {
  const drawings: Record<string, [Props, string]> = {
    "a region named by its title, with nothing to close it": [
      {},
      'aria-labelledby="id-1"',
    ],
    "Conversation: a close button, and focus left alone": [
      { open: true, onClose: noop },
      'aria-label="Close assistant"',
    ],
    "the product's words, its heading's level and a banner": [
      {
        title: "Asistente",
        titleLevel: 3,
        closeLabel: "Cerrar",
        onClose: noop,
        banner: "AI results may be incomplete.",
      },
      'data-slot="ai-companion-banner"',
    ],
    "a name the product gives it outright": [
      { title: "Asistente", "aria-label": "Chat" },
      'aria-label="Chat"',
    ],
    "another element's name": [
      { "aria-labelledby": "heading", "aria-label": "Chat" },
      // Every id is numbered in the order it is met: the heading's own is
      // the second.
      'id="id-2"',
    ],
    "an action before its close (GAP-501)": [
      { onClose: noop, action: "New conversation" },
      'data-slot="ai-companion-actions"',
    ],
    "a product side panel's header (GAP-506)": [
      { headerVariant: "panel", onClose: noop, action: "New conversation" },
      "kozmos-text-lg",
    ],
    "compact (GAP-500)": [
      { density: "compact", onClose: noop, action: "New conversation" },
      'data-kozmos-density="compact"',
    ],
    "an action with nothing to close it": [
      { action: "New conversation" },
      'data-slot="ai-companion-actions"',
    ],
    "its class, style and attributes, the region's": [
      {
        className: "absolute inset-0",
        style: { zIndex: 2 },
        "data-map": "north",
      },
      'data-map="north"',
    ],
  };
  for (const [name, [props, holds]] of Object.entries(drawings))
    it(name, async () => {
      const { react, vue } = await serverBoth(reactPanel(props), () =>
        vuePanel(props),
      );
      expect(react).toContain(holds);
      expect(vue).toBe(react);
    });

  it("closed, nothing", async () => {
    const { react, vue } = await serverBoth(reactPanel({ open: false }), () =>
      vuePanel({ open: false }),
    );
    expect(react).not.toContain("region");
    expect(vue).toBe(react);
  });

  it("its own title and no banner for slots that draw nothing, as React's with none", async () => {
    const { react } = await serverBoth(
      e(KozmosReact.AICompanionPanel, {}),
      () => h(KozmosAICompanionPanel),
    );
    const nothing = () => [createCommentVNode("v-if")];
    const { vue } = await serverBoth(e("i"), () =>
      h(KozmosAICompanionPanel, null, {
        title: nothing,
        banner: nothing,
        actions: nothing,
      }),
    );
    expect(react).toContain("Assistant");
    expect(vue).toBe(react);
  });

  it("its close as an outline, neutral IconButton's, whatever that is (decision 73)", async () => {
    const app = await mountIn<Props>(
      "Vue",
      {
        react: reactPanel,
        vue: (props) => [
          vuePanel(props),
          h(KozmosIconButton, {
            "aria-label": "reference",
            emotion: "neutral",
            variant: "outline",
          }),
        ],
      },
      { onClose: noop },
    );
    const classes = (name: string) =>
      [...button(name)!.classList].filter((each) => each !== "shrink-0").sort();
    expect(classes("Close assistant")).toEqual(classes("reference"));
    await app.unmount();
  });
});

describe.each(FRAMEWORKS)("%s's assistant on a page (GAP-500)", (framework) => {
  interface Page {
    page: "touch" | "compact";
    scope?: "touch" | "compact";
    density?: "touch" | "compact" | "inherit";
    bar?: "touch" | "compact" | "inherit";
  }
  /** Each part of the assistant, and what it opens in a portal, at its density. */
  const densities = () =>
    [
      '[role="region"]',
      '[role="log"]',
      '[data-status="complete"]',
      "form",
      '[role="dialog"]',
    ].map((selector) =>
      document
        .querySelector(selector)!
        .closest("[data-kozmos-density]")!
        .getAttribute("data-kozmos-density"),
    );
  const react = ({ page, scope, density, bar }: Page) => {
    const panel = e(
      KozmosReact.AICompanionPanel,
      { key: "panel", density } as never,
      e(
        KozmosReact.AIMessageList,
        { key: "list" },
        e(KozmosReact.AIMessage, null, "Hello"),
      ),
      e(KozmosReact.AIInputBar, {
        key: "bar",
        density: bar,
        onSubmit: noop,
        onValueChange: noop,
        value: "",
      } as never),
      e(
        KozmosReact.Dialog,
        { key: "dialog", open: true },
        e(
          KozmosReact.DialogContent,
          null,
          e(KozmosReact.DialogTitle, null, "History"),
          e(KozmosReact.DialogDescription, null, "Earlier conversations"),
        ),
      ),
    );
    return e(
      KozmosReact.ThemeProvider,
      { density: page, theme: "light" } as never,
      scope
        ? e(KozmosReact.DensityScope, { density: scope } as never, panel)
        : panel,
    );
  };
  const vue = ({ page, scope, density, bar }: Page) => {
    const panel = () =>
      h(KozmosAICompanionPanel, { density }, () => [
        h(KozmosAIMessageList, null, () => h(KozmosAIMessage, () => "Hello")),
        h(KozmosAIInputBar, { density: bar, modelValue: "" }),
        h(KozmosDialog, { open: true }, () =>
          h(KozmosDialogContent, null, () => [
            h(KozmosDialogTitle, () => "History"),
            h(KozmosDialogDescription, () => "Earlier conversations"),
          ]),
        ),
      ]);
    return h(KozmosThemeProvider, { density: page, theme: "light" }, () =>
      scope ? h(KozmosDensityScope, { density: scope }, panel) : panel(),
    );
  };
  const all = (density: string) => Array.from({ length: 5 }, () => density);
  it.each<[string, Page, string[]]>([
    [
      "is touch on a compact page (decision 89)",
      { page: "compact" },
      all("touch"),
    ],
    [
      "is compact all through when asked",
      { page: "touch", density: "compact" },
      all("compact"),
    ],
    [
      "follows a compact page when asked",
      { page: "compact", density: "inherit" },
      all("compact"),
    ],
    [
      "follows a touch page when asked",
      { page: "touch", density: "inherit" },
      all("touch"),
    ],
    [
      "follows the scope it is in when asked",
      { page: "touch", scope: "compact", density: "inherit" },
      all("compact"),
    ],
    [
      "leaves a bar its own",
      { page: "touch", density: "compact", bar: "touch" },
      ["compact", "compact", "compact", "touch", "compact"],
    ],
  ])("%s", async (_, props, expected) => {
    const app = await mountIn<Page>(framework, { react, vue }, props);
    expect(densities()).toEqual(expected);
    await app.unmount();
  });

  it("changes with what it follows, while it is open", async () => {
    const app = await mountIn<Page>(
      framework,
      { react, vue },
      { page: "touch", density: "inherit" },
    );
    expect(densities()).toEqual(all("touch"));
    await app.set({ page: "compact" });
    expect(densities()).toEqual(all("compact"));
    await app.set({ density: "touch" });
    expect(densities()).toEqual(all("touch"));
    await app.unmount();
  });
});

describe.each(FRAMEWORKS)("%s's panel", (framework) => {
  let app: Each<Props>;
  const open = async (props: Props) => {
    app = await mountIn<Props>(
      framework,
      { react: reactPanel, vue: vuePanel },
      props,
    );
  };
  /**
   * The page with a control in it, focused, before the panel is there:
   * mounting empties the page, so the panel is let in after.
   */
  const openAfter = async (props: Props, before: () => void) => {
    app = await mountIn<Props>(
      framework,
      {
        react: ({ there, ...given }) =>
          there ? reactPanel(given as Props) : e("i"),
        vue: ({ there, ...given }) =>
          there ? vuePanel(given as Props) : h("i"),
      },
      { there: false },
    );
    before();
    await app.set({ there: true, ...props });
  };
  const presses = (target: Element, name: string) =>
    app.act(() => void key(target, name));

  describe("closes", () => {
    it("on its close button, drawn only when there is something to close: close is emitted", async () => {
      const onClose = vi.fn();
      await open({});
      expect(button("Close assistant")).toBeUndefined();
      await app.set({ onClose });
      await app.act(() => button("Close assistant")!.click());
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("on Escape from inside it, after the product's own listener, and goes no further", async () => {
      const order: string[] = [];
      const beyond = vi.fn();
      document.addEventListener("keydown", beyond);
      await open({
        onClose: () => order.push("close"),
        onKeyDown: ({ key: name }) => order.push(name),
      });
      for (const name of ["Enter", " ", "a", "Tab"])
        await presses(thread(), name);
      expect(order).toEqual(["Enter", " ", "a", "Tab"]);
      expect(beyond).toHaveBeenCalledTimes(4);
      await presses(thread(), "Escape");
      expect(order.slice(4)).toEqual(["Escape", "close"]);
      expect(beyond, "this panel only").toHaveBeenCalledTimes(4);
      document.removeEventListener("keydown", beyond);
    });

    it("not on an Escape the product or a part inside has handled", async () => {
      const onClose = vi.fn();
      const onKeyDown = vi.fn((event: KeyboardEvent) => event.preventDefault());
      await open({ onClose, onKeyDown });
      await presses(thread(), "Escape");
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      await open({ onClose, field: "handles Escape" });
      await presses(ask(), "Escape");
      expect(onClose).not.toHaveBeenCalled();
    });

    it("and hands Escape on when there is nothing to close", async () => {
      const beyond = vi.fn();
      document.addEventListener("keydown", beyond);
      await open({});
      await presses(thread(), "Escape");
      expect(beyond).toHaveBeenCalledTimes(1);
      document.removeEventListener("keydown", beyond);
    });
  });

  describe("moves focus", () => {
    let opener: HTMLElement;
    const withOpener = (props: Props) =>
      openAfter(props, () => {
        opener = outside("Ask the assistant");
        opener.focus();
      });

    it("not at all when it mounts with open already true (decision 16)", async () => {
      const onOpenAutoFocus = vi.fn();
      await withOpener({ open: true, onOpenAutoFocus });
      expect(region()).not.toBeNull();
      expect(active()).toBe(opener);
      expect(onOpenAutoFocus).not.toHaveBeenCalled();
      // Closed and opened again, it is the visitor's doing.
      await app.set({ open: false });
      expect(active()).toBe(opener);
      await app.set({ open: true });
      expect(onOpenAutoFocus).toHaveBeenCalledTimes(1);
      expect(active()).toBe(region());
    });

    it("into itself as it mounts with no open, openAutoFocus first, and back as it unmounts (B1)", async () => {
      const onOpenAutoFocus = vi.fn(() => expect(active()).toBe(opener));
      const onCloseAutoFocus = vi.fn();
      await withOpener({ onClose: noop, onOpenAutoFocus, onCloseAutoFocus });
      expect(onOpenAutoFocus).toHaveBeenCalledTimes(1);
      expect(active()).toBe(region());
      button("Close assistant")!.focus();
      await app.set({ there: false });
      expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);
      expect(active()).toBe(opener);
    });

    it("into itself when it is opened, and back to each open's own opener", async () => {
      await withOpener({ open: false, onClose: noop });
      expect(active(), "closed").toBe(opener);
      expect(region()).toBeNull();
      await app.set({ open: true });
      expect(active()).toBe(region());
      button("Close assistant")!.focus();
      await app.set({ open: false });
      expect(active()).toBe(opener);
      expect(region()).toBeNull();
      const again = outside("Ask again");
      again.focus();
      await app.set({ open: true });
      expect(active()).toBe(region());
      await app.set({ open: false });
      expect(active()).toBe(again);
    });

    it("not from a part inside that takes it as the panel opens, and still back to the opener", async () => {
      const onOpenAutoFocus = vi.fn();
      await withOpener({ open: false, onOpenAutoFocus, field: "takes focus" });
      await app.set({ open: true });
      expect(active()).toBe(ask());
      expect(onOpenAutoFocus).not.toHaveBeenCalled();
      await app.set({ open: false });
      expect(active()).toBe(opener);
    });

    it("where openAutoFocus and closeAutoFocus put it, each prevented", async () => {
      const events: string[] = [];
      let elsewhere!: HTMLElement;
      await openAfter(
        {
          open: false,
          onOpenAutoFocus: (event) => {
            events.push(event.type);
            event.preventDefault();
            ask().focus();
          },
          onCloseAutoFocus: (event) => {
            events.push(event.type);
            event.preventDefault();
            elsewhere.focus();
          },
        },
        () => {
          elsewhere = outside("Details");
        },
      );
      expect(events).toEqual([]);
      await app.set({ open: true });
      expect(active()).toBe(ask());
      await app.set({ open: false });
      expect(active()).toBe(elsewhere);
      expect(events).toEqual([
        "kozmos.aiCompanionPanel.openAutoFocus",
        "kozmos.aiCompanionPanel.closeAutoFocus",
      ]);
    });

    it("as the handler it has by the close says, not the one it opened with", async () => {
      const first = vi.fn();
      const second = vi.fn();
      await withOpener({ open: false, onCloseAutoFocus: first });
      await app.set({ open: true });
      await app.set({ onCloseAutoFocus: second });
      await app.set({ open: false });
      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledTimes(1);
    });

    it("never back from where the product has already put it", async () => {
      const onCloseAutoFocus = vi.fn();
      await withOpener({ open: false, onCloseAutoFocus });
      const details = outside("Details");
      await app.set({ open: true });
      expect(active()).toBe(region());
      details.focus();
      await app.set({ open: false });
      expect(active()).toBe(details);
      expect(onCloseAutoFocus).not.toHaveBeenCalled();
    });
  });

  describe("makes what it covers inert while it is open (GAP-93)", () => {
    // jsdom lays nothing out, so the layout is stated, as in React's tests:
    // a 360 by 560 frame, and the panel filling it, as `absolute inset-0`
    // does, or not.
    const frameSize = { width: 360, height: 560 };
    const viewport = { width: 1024, height: 768 };
    let layout: {
      width: number;
      height: number;
      left?: number;
      top?: number;
      against?: "page";
    };
    let observers: {
      callback: ResizeObserverCallback;
      targets: Set<Element>;
    }[] = [];
    const find = (id: string) =>
      document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
    beforeEach(() => {
      layout = { ...frameSize };
      const isPanel = (node: HTMLElement) =>
        node.getAttribute("role") === "region";
      const reads = (name: string, read: (this: HTMLElement) => unknown) =>
        vi
          .spyOn(HTMLElement.prototype, name as never, "get" as never)
          .mockImplementation(read as never);
      const size = (axis: "width" | "height") =>
        function (this: HTMLElement) {
          if (isPanel(this)) return layout[axis];
          if (this.dataset.testid === "frame") return frameSize[axis];
          return this === document.documentElement ? viewport[axis] : 0;
        };
      reads("offsetParent", function () {
        return isPanel(this) && layout.against !== "page"
          ? find("frame")
          : null;
      });
      reads("offsetWidth", size("width"));
      reads("offsetHeight", size("height"));
      reads("clientWidth", size("width"));
      reads("clientHeight", size("height"));
      reads("offsetLeft", function () {
        return isPanel(this) ? (layout.left ?? 0) : 0;
      });
      reads("offsetTop", function () {
        return isPanel(this) ? (layout.top ?? 0) : 0;
      });
      observers = [];
      vi.stubGlobal(
        "ResizeObserver",
        class {
          targets = new Set<Element>();
          constructor(public callback: ResizeObserverCallback) {
            observers.push(this);
          }
          observe(target: Element) {
            this.targets.add(target);
          }
          unobserve(target: Element) {
            this.targets.delete(target);
          }
          disconnect() {
            this.targets.clear();
          }
        },
      );
    });
    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    /** A phone's frame: the search beneath, and the assistant over it. */
    const phone = async (props: Props) => {
      const over = ({ position = "absolute", ...given }: Props) => ({
        onClose: noop,
        ...given,
        ...(position === "static"
          ? {}
          : { style: { position: position as string, inset: "0" } }),
      });
      const beneath = ["Shops", "Ask the assistant"];
      app = await mountIn<Props>(
        framework,
        {
          react: (given) =>
            e(
              "div",
              null,
              e("button", null, "Toolbar"),
              e(
                "div",
                { "data-testid": "frame", style: { position: "relative" } },
                e(
                  "div",
                  { "data-testid": "search" },
                  beneath.map((name) => e("button", { key: name }, name)),
                  e("p", { "aria-live": "polite" }, "3 places"),
                ),
                reactPanel(over(given)),
              ),
              e("div", {
                "data-kozmos-portal": "",
                "data-testid": "portal",
              }),
            ),
          vue: (given) =>
            h("div", [
              h("button", "Toolbar"),
              h(
                "div",
                { "data-testid": "frame", style: { position: "relative" } },
                [
                  h("div", { "data-testid": "search" }, [
                    beneath.map((name) => h("button", name)),
                    h("p", { "aria-live": "polite" }, "3 places"),
                  ]),
                  vuePanel(over(given)),
                ],
              ),
              h("div", { "data-kozmos-portal": "", "data-testid": "portal" }),
            ]),
        },
        props,
      );
    };
    const inert = (name: string) => button(name)!.closest("[inert]") !== null;
    const resized = (next: Partial<typeof layout>) =>
      app.act(() => {
        Object.assign(layout, next);
        for (const observer of observers)
          observer.callback([], observer as unknown as ResizeObserver);
      });

    it("the frame it fills, not the page beyond it nor a live region, and gives it back as it closes", async () => {
      await phone({ open: false });
      const opener = button("Ask the assistant")!;
      opener.focus();
      await app.set({ open: true });
      expect(active()).toBe(region());
      expect(inert("Shops")).toBe(true);
      expect(inert("Ask the assistant")).toBe(true);
      expect(region()!.closest("[inert]")).toBeNull();
      expect(
        document.querySelector("[aria-live]")!.closest("[inert]"),
      ).toBeNull();
      expect(inert("Toolbar")).toBe(false);
      await app.set({ open: false });
      expect(document.querySelector("[inert]")).toBeNull();
      expect(active()).toBe(opener);
    });

    it("nothing in flow, or over only part of its frame", async () => {
      await phone({ open: false, position: "static" });
      await app.set({ open: true });
      expect(document.querySelector("[inert]")).toBeNull();
      Object.assign(layout, { width: 180, left: 180 });
      await phone({ open: false });
      await app.set({ open: true });
      expect(document.querySelector("[inert]")).toBeNull();
    });

    it("when it mounts open too, focus left where it was", async () => {
      await phone({ open: true });
      expect(active()).toBe(document.body);
      expect(inert("Shops")).toBe(true);
      await app.unmount();
      expect(document.querySelector("[inert]")).toBeNull();
    });

    it("until just before it hands focus back, so what it covered can take it", async () => {
      const onCloseAutoFocus = vi.fn((event: Event) => {
        expect(inert("Shops")).toBe(false);
        event.preventDefault();
        button("Shops")!.focus();
      });
      await phone({ open: false, onCloseAutoFocus });
      button("Ask the assistant")!.focus();
      await app.set({ open: true });
      expect(inert("Shops")).toBe(true);
      await app.set({ open: false });
      expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);
      expect(active()).toBe(button("Shops"));
    });

    it("the page when it is fixed over the viewport, the page's popups left in reach", async () => {
      layout = { ...viewport, against: "page" };
      await phone({ open: false, position: "fixed" });
      await app.set({ open: true });
      expect(inert("Toolbar")).toBe(true);
      expect(inert("Shops")).toBe(true);
      expect(find("portal").closest("[inert]")).toBeNull();
      await app.set({ open: false });
      expect(document.querySelector("[inert]")).toBeNull();
    });

    it("measured again as the layout changes: what it no longer covers is given back, and taken again", async () => {
      await phone({ open: false });
      button("Ask the assistant")!.focus();
      await app.set({ open: true });
      expect(inert("Shops")).toBe(true);
      expect(
        observers.some(
          ({ targets }) => targets.has(region()!) && targets.has(find("frame")),
        ),
      ).toBe(true);
      await resized({ width: 180, left: 180 });
      expect(document.querySelector("[inert]")).toBeNull();
      await resized({ width: frameSize.width, left: 0 });
      expect(inert("Shops")).toBe(true);
      expect(inert("Toolbar")).toBe(false);
      await app.set({ open: false });
      expect(document.querySelector("[inert]")).toBeNull();
      expect(
        observers.every(({ targets }) => !targets.has(find("frame"))),
        "it watches nothing once closed",
      ).toBe(true);
    });

    it("and takes focus from a control it has just covered, never from its own, a popup's or beyond its frame", async () => {
      Object.assign(layout, { width: 180, left: 180 });
      await phone({ open: false });
      button("Ask the assistant")!.focus();
      await app.set({ open: true });
      button("Shops")!.focus();
      await resized({ width: frameSize.width, left: 0 });
      expect(active()).toBe(region());
      for (const place of ["input", "portal", "status", "beyond"]) {
        await resized({ width: 180, left: 180 });
        let target: HTMLElement =
          place === "input" ? ask() : button("Toolbar")!;
        const host = document.createElement("div");
        if (place === "portal" || place === "status") {
          if (place === "portal") host.setAttribute("data-kozmos-portal", "");
          else host.setAttribute("role", "status");
          target = host.appendChild(document.createElement("button"));
          find("frame").append(host);
        }
        target.focus();
        await resized({ width: frameSize.width, left: 0 });
        expect(inert("Shops")).toBe(true);
        expect(active(), place).toBe(target);
        host.remove();
      }
    });
  });
});

describe("KozmosAICompanionPanel in a Vue app", () => {
  /** A frame with the opener beneath and what `draw` lays over it. */
  const mount = async (draw: () => unknown) => {
    const app = createApp({
      render: () =>
        h("div", { style: { position: "relative" } }, [
          h("button", "Ask the assistant"),
          draw() as never,
        ]),
    });
    app.mount(document.body.appendChild(document.createElement("div")));
    await wait();
    return app;
  };
  /** jsdom lays nothing out: every panel here fills its frame. */
  beforeEach(() => {
    const isPanel = (node: HTMLElement) =>
      node.getAttribute("role") === "region";
    for (const name of [
      "offsetWidth",
      "offsetHeight",
      "clientWidth",
      "clientHeight",
    ])
      vi.spyOn(
        HTMLElement.prototype,
        name as never,
        "get" as never,
      ).mockReturnValue(100 as never);
    vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockImplementation(
      function (this: HTMLElement) {
        return isPanel(this) ? this.parentElement : null;
      },
    );
  });
  afterEach(() => vi.restoreAllMocks());
  const covering = { style: { position: "absolute", inset: 0 } };
  const covered = () => button("Ask the assistant")!.hasAttribute("inert");

  it("as a Transition keeps it drawn while it leaves, gives back what it covered and hands focus on at once", async () => {
    for (const by of ["open", "v-if"] as const) {
      const open = ref(false);
      let left: (() => void) | undefined;
      const app = await mount(() =>
        h(
          Transition,
          {
            css: false,
            onLeave: (_: Element, done: () => void) => {
              left = done;
            },
          },
          () =>
            by === "open"
              ? h(KozmosAICompanionPanel, { ...covering, open: open.value })
              : open.value
                ? h(KozmosAICompanionPanel, covering)
                : null,
        ),
      );
      button("Ask the assistant")!.focus();
      open.value = true;
      await wait();
      expect(active(), by).toBe(region());
      expect(covered()).toBe(true);
      open.value = false;
      await wait();
      expect(region(), `${by}: still drawn as it leaves`).not.toBeNull();
      expect(covered()).toBe(false);
      expect(active()).toBe(button("Ask the assistant"));
      left!();
      await nextTick();
      expect(region()).toBeNull();
      app.unmount();
      document.body.replaceChildren();
    }
  });

  it("kept alive, covers nothing while it is away, and opens as it returns", async () => {
    const there = ref(true);
    const heard: string[] = [];
    const app = await mount(() =>
      h(KeepAlive, () =>
        there.value
          ? h(KozmosAICompanionPanel, {
              ...covering,
              onOpenAutoFocus: (event) => heard.push(event.type),
              onCloseAutoFocus: (event) => heard.push(event.type),
              onClose: () => {
                heard.push("close");
                there.value = false;
              },
            })
          : h("i"),
      ),
    );
    const [opens, closes] = ["open", "close"].map(
      (each) => `kozmos.aiCompanionPanel.${each}AutoFocus`,
    );
    expect(heard).toEqual([opens]);
    expect(covered()).toBe(true);
    button("Close assistant")!.click();
    await wait();
    expect(region()).toBeNull();
    expect(covered()).toBe(false);
    expect(heard).toEqual([opens, "close", closes]);
    button("Ask the assistant")!.focus();
    there.value = true;
    await wait();
    expect(heard.slice(3)).toEqual([opens]);
    expect(active()).toBe(region());
    expect(covered()).toBe(true);
    key(region()!, "Escape");
    await wait();
    expect(heard.slice(4)).toEqual(["close", closes]);
    expect(active()).toBe(button("Ask the assistant"));
    app.unmount();
  });
});
