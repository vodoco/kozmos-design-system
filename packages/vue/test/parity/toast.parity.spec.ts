// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref, type VNode } from "vue";
import {
  KozmosButton,
  KozmosPopover,
  KozmosPopoverContent,
  KozmosPopoverTrigger,
  KozmosToast,
  KozmosToastAction,
  KozmosToastClose,
  KozmosToastDescription,
  KozmosToaster,
  KozmosToastProvider,
  KozmosToastTitle,
  KozmosToastViewport,
  toast,
} from "../../src/index";
import {
  alike,
  button,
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
import type { KozmosAnalyticsEvent } from "../../src/theme/injection";

/**
 * Toast and its parts, and toast() with its Toaster, drawn in both from one
 * description: each of React's stories (Default, Open, Close always visible,
 * toast() and Toaster, Tones), mounted; and Radix's behaviour, as Vue's
 * draws it by hand: the announcement in the theme's portal (the provider's label and
 * the toast's words, an action's alternative in its place, gone after a
 * second), F8 to the viewport, pausing while the toasts are focused, Escape
 * closing the newest, its close and its action closing it, its time running
 * out, and a swipe toward the provider's direction closing it, a short one
 * cancelled; and the queue: a limit, replacing by id, onDismiss once.
 */
type Props = Record<string, unknown>;
interface Item {
  props?: Props;
  title: string;
  description?: string;
  action?: { altText: string; label: string };
  close?: Props | true;
}
interface Spec {
  provider?: Props;
  viewport?: Props;
  items: Item[];
}
const asVue = ({ className, ...rest }: Props = {}) => ({
  ...rest,
  ...(className === undefined ? {} : { class: className }),
});

function reactTree(spec: Spec, heard: string[] = []) {
  return e(
    KozmosReact.ToastProvider,
    spec.provider ?? null,
    ...spec.items.map((item, i) =>
      e(
        KozmosReact.Toast,
        {
          key: i,
          onOpenChange: (open: boolean) => heard.push(`${i} open ${open}`),
          onPause: () => heard.push(`${i} pause`),
          onResume: () => heard.push(`${i} resume`),
          onEscapeKeyDown: () => heard.push(`${i} escapeKeyDown`),
          onSwipeStart: () => heard.push(`${i} swipeStart`),
          onSwipeMove: () => heard.push(`${i} swipeMove`),
          onSwipeCancel: () => heard.push(`${i} swipeCancel`),
          onSwipeEnd: () => heard.push(`${i} swipeEnd`),
          ...item.props,
        },
        e(
          "div",
          { className: "grid gap-1" },
          e(KozmosReact.ToastTitle, null, item.title),
          item.description
            ? e(KozmosReact.ToastDescription, null, item.description)
            : null,
        ),
        item.action
          ? e(
              KozmosReact.ToastAction,
              { altText: item.action.altText },
              item.action.label,
            )
          : null,
        item.close
          ? e(KozmosReact.ToastClose, item.close === true ? {} : item.close)
          : null,
      ),
    ),
    e(KozmosReact.ToastViewport, spec.viewport ?? null),
  );
}

function vueTree(spec: Spec, heard: string[] = []): () => VNode {
  return () =>
    h(KozmosToastProvider, spec.provider ?? null, () => [
      ...spec.items.map((item, i) =>
        h(
          KozmosToast,
          {
            "onUpdate:open": (open: boolean) => heard.push(`${i} open ${open}`),
            onPause: () => heard.push(`${i} pause`),
            onResume: () => heard.push(`${i} resume`),
            onEscapeKeyDown: () => heard.push(`${i} escapeKeyDown`),
            onSwipeStart: () => heard.push(`${i} swipeStart`),
            onSwipeMove: () => heard.push(`${i} swipeMove`),
            onSwipeCancel: () => heard.push(`${i} swipeCancel`),
            onSwipeEnd: () => heard.push(`${i} swipeEnd`),
            ...asVue(item.props),
          },
          () => [
            h("div", { class: "grid gap-1" }, [
              h(KozmosToastTitle, null, () => item.title),
              item.description
                ? h(KozmosToastDescription, null, () => item.description)
                : null,
            ]),
            item.action
              ? h(
                  KozmosToastAction,
                  { altText: item.action.altText },
                  () => item.action!.label,
                )
              : null,
            item.close
              ? h(KozmosToastClose, item.close === true ? null : item.close)
              : null,
          ],
        ),
      ),
      h(KozmosToastViewport, asVue(spec.viewport)),
    ]);
}

/**
 * The page as it is drawn. Each announcement is a hidden status in the
 * theme's portal, in its ink, as every Kozmos part is drawn: Vue's draws it
 * there, and React's ToastProvider gives Radix's the portal (GAP-302), so
 * both are read in the same place, unmoved.
 */
const page = () => alike(document.body.innerHTML);

/** Where each announcement is drawn: its parent's Kozmos marks. */
const announcedIn = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>(
      'span[role="status"][style*="clip"]',
    ),
    (status) =>
      status.parentElement?.hasAttribute("data-kozmos-portal")
        ? "the theme's portal"
        : (status.parentElement?.tagName.toLowerCase() ?? "nowhere"),
  );

/** Real time passing, for timers and frames, inside React's act when it is drawn. */
const pass = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Both mounted, one at a time, each step's page, focus and what was heard compared. */
async function inBoth(spec: Spec, steps: (() => unknown)[] = []) {
  const seen = { react: [] as unknown[], vue: [] as unknown[] };
  for (const side of ["react", "vue"] as const) {
    const heard: string[] = [];
    if (side === "react") await mountReact(reactTree(spec, heard));
    else await mountVue(vueTree(spec, heard));
    // The announcement's text lands two frames after a toast mounts.
    if (side === "react") await act(() => pass(60));
    else await pass(60);
    await settle();
    const look = () => ({
      page: page(),
      focus: focused(),
      heard: [...heard],
      announcedIn: announcedIn(),
    });
    seen[side].push(look());
    for (const step of steps) {
      if (side === "react") await act(async () => void (await step()));
      else await step();
      await settle();
      seen[side].push(look());
    }
  }
  return seen;
}

const OPEN: Spec = {
  provider: { duration: Infinity },
  items: [
    {
      props: { defaultOpen: true },
      title: "Scheduled: Catch up",
      description: "Friday, February 10, 2023 at 5:57 PM",
      action: { altText: "Goto schedule", label: "Undo" },
    },
  ],
};
const TWO: Spec = {
  provider: { duration: Infinity },
  items: [
    {
      props: { defaultOpen: true },
      title: "Units merged",
      description: "The merge is saved as a draft.",
      close: { visible: "always" },
    },
    {
      props: { defaultOpen: true },
      title: "Scheduled: Catch up",
      description: "Hover it to show its close.",
      close: true,
    },
  ],
};
const li = (n = 0) => document.querySelectorAll<HTMLElement>("ol > li")[n];

useOverlayPage();
// Radix's swipe captures the pointer, which jsdom cannot.
beforeAll(() => {
  Element.prototype.setPointerCapture ??= () => {};
});
afterEach(() => {
  KozmosReact.toast.dismiss();
  toast.dismiss();
});

// Its announcement tests wait out a second of real timers on both sides:
// about 2.7 s each on a Mac, so past vitest's 5 s on CI's runner.
describe(
  "KozmosToast draws what React's Toast draws",
  { timeout: STEPS_TIMEOUT },
  () => {
    it("draws nothing on a server, as React's: the viewport's region only", async () => {
      const { react, vue } = await serverBoth(reactTree(OPEN), vueTree(OPEN));
      expect(react).toContain('role="region"');
      expect(vue).toBe(react);
    });

    it.each<[string, Spec]>([
      ["Open", OPEN],
      ["Close always visible", TWO],
      [
        "each tone, foreground and background, an app's class and attributes",
        {
          provider: { duration: Infinity, label: "Benachrichtigung" },
          viewport: {
            label: "Meldungen ({hotkey})",
            hotkey: ["altKey", "KeyT"],
          },
          items: (
            ["success", "info", "warning", "critical", "neutral"] as const
          ).map((tone, i) => ({
            props: {
              defaultOpen: true,
              tone,
              type: i % 2 ? "background" : "foreground",
              className: "kozmos-toast",
              "data-parity": tone,
            },
            title: `A ${tone} toast`,
          })),
        },
      ],
    ])(
      "%s: mounted, announced, and the announcement gone a second later, as React's",
      async (_name, spec) => {
        const seen = await inBoth(spec, [() => pass(1100)]);
        const [announced, after] = seen.react as {
          page: string;
          announcedIn: string[];
        }[];
        expect(announced.page).toContain('role="status"');
        // GAP-302: in the theme's portal, not the body, as Vue's is.
        expect(announced.announcedIn.length).toBeGreaterThan(0);
        expect(new Set(announced.announcedIn)).toEqual(
          new Set(["the theme's portal"]),
        );
        expect(after.page).not.toContain('role="status"');
        expect(after.announcedIn).toEqual([]);
        expect(seen.vue).toEqual(seen.react);
      },
    );

    it("announces in a product's own box when the provider names one, as React's", async () => {
      const where: string[][] = [];
      for (const side of ["react", "vue"] as const) {
        // A box of the product's, outside the page each mount clears, read
        // where it is: each side its own, so neither removes the other's.
        const own = document.createElement("section");
        own.id = "announcer";
        const spec: Spec = {
          provider: { duration: Infinity, announcerContainer: own },
          items: [{ props: { defaultOpen: true }, title: "Saved" }],
        };
        if (side === "react") {
          await mountReact(reactTree(spec));
          await act(() => pass(60));
        } else {
          await mountVue(vueTree(spec));
          await pass(60);
        }
        await settle();
        where.push(
          Array.from(
            own.querySelectorAll('span[role="status"][style*="clip"]'),
            (status) => `${status.parentElement?.id}: ${status.textContent}`,
          ),
        );
        expect(
          document.querySelectorAll('span[role="status"][style*="clip"]'),
        ).toHaveLength(0);
      }
      expect(where[0]).toEqual(["announcer: Notification Saved"]);
      expect(where[1]).toEqual(where[0]);
    });

    it("Default: closed, and opened by Show Toast; its action closes it, as React's", async () => {
      function ReactDefault() {
        const [open, setOpen] = React.useState(false);
        return e(
          KozmosReact.ToastProvider,
          null,
          e(KozmosReact.Button, { onClick: () => setOpen(true) }, "Show Toast"),
          e(
            KozmosReact.Toast,
            { open, onOpenChange: setOpen },
            e(KozmosReact.ToastTitle, null, "Scheduled: Catch up"),
            e(KozmosReact.ToastAction, { altText: "Goto schedule" }, "Undo"),
          ),
          e(KozmosReact.ToastViewport),
        );
      }
      const open = ref(false);
      const vueDefault = () =>
        h(KozmosToastProvider, null, () => [
          h(
            KozmosButton,
            { onClick: () => (open.value = true) },
            () => "Show Toast",
          ),
          h(
            KozmosToast,
            {
              open: open.value,
              "onUpdate:open": (next: boolean) => (open.value = next),
            },
            () => [
              h(KozmosToastTitle, null, () => "Scheduled: Catch up"),
              h(KozmosToastAction, { altText: "Goto schedule" }, () => "Undo"),
            ],
          ),
          h(KozmosToastViewport),
        ]);
      const steps = [
        () => press(button("Show Toast")!),
        () => pass(60),
        () => press(button("Undo")!),
      ];
      const pages = { react: [] as string[], vue: [] as string[] };
      await mountReact(e(ReactDefault));
      pages.react.push(page());
      for (const step of steps) {
        await act(async () => void (await step()));
        await settle();
        pages.react.push(page());
      }
      await mountVue(vueDefault);
      pages.vue.push(page());
      for (const step of steps) {
        await step();
        await settle();
        pages.vue.push(page());
      }
      expect(pages.react[0]).not.toContain("<li");
      expect(pages.react[2]).toContain("Scheduled: Catch up");
      expect(pages.react[3]).not.toContain("<li");
      expect(pages.vue).toEqual(pages.react);
    });

    it("F8 moves focus to the viewport; Tab goes to the newest toast first; focus there pauses them, and leaving resumes them", async () => {
      const outside = () => document.querySelector<HTMLElement>("ol")!;
      const seen = await inBoth(TWO, [
        () =>
          void document.body.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "F8",
              code: "F8",
              bubbles: true,
            }),
          ),
        () =>
          document.activeElement?.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "Tab",
              bubbles: true,
              cancelable: true,
            }),
          ),
        () => {
          outside().blur();
          document.body.dispatchEvent(
            new FocusEvent("focusin", { bubbles: true }),
          );
        },
      ]);
      const steps = seen.react as { focus: string; heard: string[] }[];
      // The viewport, an <ol> named by nothing, read by its words.
      expect(steps[1].focus).toContain("Units merged");
      expect(steps[2].focus).toContain("Hover it to show its close.");
      expect(steps[2].heard).toEqual(["0 pause", "1 pause"]);
      expect(seen.vue).toEqual(seen.react);
    });

    it("Escape closes the newest toast, then the next; its close closes it, each telling v-model:open", async () => {
      const escape = () => void key(document.body, "Escape");
      const seen = await inBoth(TWO, [escape, escape]);
      expect((seen.react[1] as { heard: string[] }).heard).toEqual([
        "1 escapeKeyDown",
        "1 open false",
      ]);
      expect((seen.react[2] as { heard: string[] }).heard).toEqual([
        "1 escapeKeyDown",
        "1 open false",
        "0 escapeKeyDown",
        "0 open false",
      ]);
      expect(seen.vue).toEqual(seen.react);
      const closed = await inBoth(TWO, [
        () => press(button("Dismiss notification")!),
      ]);
      // The press focuses the close, in the toasts: they pause first.
      expect((closed.react[1] as { heard: string[] }).heard).toEqual([
        "0 pause",
        "1 pause",
        "0 open false",
      ]);
      expect(closed.vue).toEqual(closed.react);
    });

    it("closes on its own once its time runs out", async () => {
      const spec: Spec = {
        items: [
          { props: { defaultOpen: true, duration: 120 }, title: "Saved" },
        ],
      };
      const seen = await inBoth(spec, [() => pass(200)]);
      expect((seen.react[1] as { heard: string[] }).heard).toEqual([
        "0 open false",
      ]);
      expect(seen.vue).toEqual(seen.react);
    });

    it("a swipe toward the inline end closes it; a short one is cancelled; the way is the provider's", async () => {
      const swipe = (to: number) => async () => {
        const toast = li();
        const at = (x: number, type: string) =>
          toast.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              cancelable: true,
              clientX: x,
              clientY: 10,
              button: 0,
              pointerType: "mouse",
            }),
          );
        at(100, "pointerdown");
        at(110, "pointermove");
        at(100 + to, "pointermove");
        at(100 + to, "pointerup");
      };
      const spec: Spec = {
        provider: { duration: Infinity },
        items: [{ props: { defaultOpen: true }, title: "Saved" }],
      };
      const seen = await inBoth(spec, [swipe(20), swipe(90)]);
      // The pointer moving on the toasts pauses them, as it starts.
      expect((seen.react[1] as { heard: string[] }).heard).toEqual([
        "0 swipeStart",
        "0 pause",
        "0 swipeMove",
        "0 swipeCancel",
      ]);
      expect((seen.react[2] as { heard: string[] }).heard).toContain(
        "0 swipeEnd",
      );
      expect((seen.react[2] as { heard: string[] }).heard).toContain(
        "0 open false",
      );
      expect(seen.vue).toEqual(seen.react);
      // Up, as the provider says: a sideways swipe never starts.
      const up = await inBoth(
        { ...spec, provider: { duration: Infinity, swipeDirection: "up" } },
        [swipe(90)],
      );
      expect((up.react[1] as { heard: string[] }).heard).toEqual(["0 pause"]);
      expect(up.vue).toEqual(up.react);
    });

    it("reports toast_shown as React's does, and nothing else", async () => {
      const events = {
        react: [] as KozmosAnalyticsEvent[],
        vue: [] as KozmosAnalyticsEvent[],
      };
      await mountReact(reactTree(OPEN), events.react);
      await act(() => press(button("Undo")!));
      await settle();
      await mountVue(vueTree(OPEN), events.vue);
      await press(button("Undo")!);
      await settle();
      expect(read(events.vue)).toEqual(read(events.react));
      // Each toast once, and none of its words.
      expect(
        events.vue.map(({ component, eventName, properties }) => ({
          component,
          eventName,
          properties,
        })),
      ).toEqual(
        OPEN.items.map(() => ({
          component: "Toast",
          eventName: "toast_shown",
          properties: undefined,
        })),
      );
    });
  },
);

describe("KozmosToaster and toast() draw what React's draw", () => {
  const TONED: [string, Record<string, unknown>][] = [
    ["Route copied", { description: "Paste it into a message." }],
    [
      "Location saved",
      { tone: "success", description: "Find it in your saved places." },
    ],
    [
      "New floor plan",
      { tone: "info", description: "Level 2 was updated today." },
    ],
    [
      "Location is approximate",
      { tone: "warning", description: "Move near a window." },
    ],
    [
      "Could not save",
      {
        tone: "critical",
        description: "Check your connection and try again.",
        action: { label: "Retry", altText: "Save again from the place's card" },
      },
    ],
  ];

  async function inBothToasters(
    toaster: Props,
    steps: ((show: typeof toast) => unknown)[],
  ) {
    const seen = { react: [] as unknown[], vue: [] as unknown[] };
    for (const side of ["react", "vue"] as const) {
      const show = (
        side === "react" ? KozmosReact.toast : toast
      ) as typeof toast;
      if (side === "react") await mountReact(e(KozmosReact.Toaster, toaster));
      else await mountVue(() => h(KozmosToaster, asVue(toaster)));
      for (const step of steps) {
        if (side === "react") await act(async () => void (await step(show)));
        else await step(show);
        if (side === "react") await act(() => pass(60));
        else await pass(60);
        await settle();
        seen[side].push({ page: page(), focus: focused() });
      }
      show.dismiss();
      await settle();
    }
    return seen;
  }

  it("Tones: every tone as the Toaster draws it, in the provider's portal, five at once", async () => {
    const seen = await inBothToasters({ limit: 5 }, [
      (show) =>
        TONED.forEach(([title, options]) =>
          show(title, { ...options, duration: Infinity } as never),
        ),
    ]);
    expect((seen.react[0] as { page: string }).page).toContain(
      "Could not save",
    );
    expect(seen.vue).toEqual(seen.react);
  });

  it("toast() and Toaster: queued past its limit, oldest first; replaced by id; its words, label and close its own", async () => {
    const dismissed: string[] = [];
    const seen = await inBothToasters(
      {
        limit: 2,
        label: "Meldungen ({hotkey})",
        toastLabel: "Meldung",
        closeLabel: "Schließen",
        closeVisible: "always",
      },
      [
        (show) => {
          show("One", {
            duration: Infinity,
            onDismiss: () => dismissed.push("one"),
          });
          show("Two", { duration: Infinity, id: "two" });
          show("Three", { duration: Infinity });
        },
        (show) => show("Two again", { duration: Infinity, id: "two" }),
        (show) => show.dismiss(show.length ? undefined : undefined),
      ],
    );
    const pages = seen.react as { page: string }[];
    expect(pages[0].page).toContain("One");
    expect(pages[0].page).not.toContain("Three");
    expect(pages[1].page).toContain("Two again");
    expect(seen.vue).toEqual(seen.react);
    // onDismiss runs once in each framework.
    expect(dismissed).toEqual(["one", "one"]);
  });

  it(
    "a toast replaced by id runs its own time, not the old toast's (GAP-336)",
    async () => {
      const seen = await inBothToasters({}, [
        (show) => show("Saving", { id: "save", duration: 1000 }),
        () => pass(500),
        (show) => show("Saved", { id: "save", duration: 5000 }),
        // Past the old toast's 1000: the replacement still shows.
        () => pass(900),
      ]);
      const pages = seen.react as { page: string }[];
      expect(pages[2].page).toContain("Saved");
      expect(pages[3].page).toContain("Saved");
      expect(seen.vue).toEqual(seen.react);
      // Real time on both sides, past vitest's 5 s on CI's runner.
    },
    STEPS_TIMEOUT,
  );

  it("its list takes its classes and style, so a product moves it clear of a panel", async () => {
    const seen = await inBothToasters(
      { className: "kozmos-test", style: { insetInlineEnd: 468 } },
      [(show) => show("Moved", { duration: Infinity })],
    );
    expect((seen.react[0] as { page: string }).page).toContain(
      "inset-inline-end:468px",
    );
    expect(seen.vue).toEqual(seen.react);
  });

  // Radix's viewport is a branch of every layer (GAP-300): a press on a toast,
  // and the focus it moves there, is outside no open popover.
  it("a press on a toast is outside no open popover, and a press on the page is", async () => {
    const tell: Record<string, string[]> = { react: [], vue: [] };
    for (const side of ["react", "vue"] as const) {
      const hear = (what: string) => () => void tell[side].push(what);
      if (side === "react")
        await mountReact(
          e(
            React.Fragment,
            null,
            e(KozmosReact.Toaster, { key: "toaster" }),
            e(
              KozmosReact.Popover,
              { key: "popover", onOpenChange: (o) => hear(`open ${o}`)() },
              e(KozmosReact.PopoverTrigger, { key: "t" }, "Filters"),
              e(
                KozmosReact.PopoverContent,
                {
                  key: "c",
                  onPointerDownOutside: hear("press outside"),
                  onFocusOutside: hear("focus outside"),
                  onInteractOutside: hear("outside"),
                },
                "Only step-free",
              ),
            ),
          ),
        );
      else
        await mountVue(() => [
          h(KozmosToaster),
          h(
            KozmosPopover,
            { "onUpdate:open": (o: boolean) => hear(`open ${o}`)() },
            () => [
              h(KozmosPopoverTrigger, null, () => "Filters"),
              h(
                KozmosPopoverContent,
                {
                  onPointerDownOutside: hear("press outside"),
                  onFocusOutside: hear("focus outside"),
                  onInteractOutside: hear("outside"),
                },
                () => "Only step-free",
              ),
            ],
          ),
        ]);
      const step = async (what: () => unknown) => {
        const run = async () => {
          await what();
          await pass(60);
        };
        await (side === "react" ? act(run) : run());
        await settle();
      };
      await step(() => press(button("Filters")!));
      await step(() =>
        (side === "react" ? KozmosReact.toast : toast)("Saved", {
          duration: Infinity,
        }),
      );
      tell[side].push("the toast is pressed");
      await step(() => press(li()));
      await step(() => press(button("Dismiss notification")!));
      expect(document.body.textContent).toContain("Only step-free");
      tell[side].push("the page is pressed");
      await step(() => press(document.body));
      expect(document.body.textContent).not.toContain("Only step-free");
    }
    expect(tell.react.slice(0, 3)).toEqual([
      "open true",
      "the toast is pressed",
      "the page is pressed",
    ]);
    expect(tell.vue).toEqual(tell.react);
  });

  it("a press on a toast's close lets it go and draws the next in its place", async () => {
    const seen = await inBothToasters({ limit: 1 }, [
      (show) => {
        show("First", { duration: Infinity });
        show("Second", { duration: Infinity });
      },
      () => press(button("Dismiss notification")!),
      () => pass(20),
    ]);
    expect((seen.react[0] as { page: string }).page).toContain("First");
    expect((seen.react[2] as { page: string }).page).toContain("Second");
    expect((seen.react[2] as { page: string }).page).not.toContain("First");
    expect(seen.vue).toEqual(seen.react);
  });
});
