// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref, type ComponentPublicInstance, type VNode } from "vue";
import {
  KozmosButton,
  KozmosDensityScope,
  KozmosThemeProvider,
  KozmosTourStep,
} from "../../src/index";
import {
  alike,
  body,
  button,
  e,
  focused,
  key,
  mountReact,
  mountVue,
  press,
  serverBoth,
  settle,
  useOverlayPage,
} from "./overlays";

/**
 * TourStep, whose stories React draws by hand, drawn in both from one
 * description: each story's step (Default's three, Welcome, Step, DoStep,
 * LastStep, Warning, NoTarget, Ending, WithContent's content, Coachmark,
 * RightToLeft), mounted beside a target, with its card, arrow, cut-out,
 * live region and footer; and what React's tests cover: focus on Next or
 * on the card, Escape and Close, no Close without @close, a press outside
 * kept open and told, each button's event, the position's words, a step
 * past the last, a rect target, and a step drawn anew for each `step`.
 */
type Props = Record<string, unknown>;
type Slots = {
  tourLabel?: string;
  title: string;
  body?: string;
  instruction?: string;
  children?: string;
};
interface Spec {
  props?: Props;
  slots: Slots;
  /** The events listened to, by React's callback name. */
  on?: ("onBack" | "onNext" | "onSecondary" | "onDismiss" | "onClose")[];
  /** No target: the card is in the middle of the window. */
  noTarget?: boolean;
  /** A rect in place of the button. */
  rect?: boolean;
  density?: "compact";
  dir?: "rtl";
}
type Instance = ComponentPublicInstance | null;

const asVue = ({ className, ...rest }: Props = {}) => ({
  ...rest,
  ...(className === undefined ? {} : { class: className }),
});
const RECT = { top: 40, left: 60, width: 80, height: 32 };

/** Where each part sits, as a browser would lay out the button. */
function layOut() {
  const spy = vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockImplementation(function (this: HTMLElement) {
      const words = this.textContent?.trim();
      const box =
        this.tagName === "BUTTON" && words === "Settings"
          ? { x: 100, y: 120, width: 80, height: 40 }
          : { x: 0, y: 0, width: 0, height: 0 };
      return DOMRect.fromRect(box);
    });
  return () => spy.mockRestore();
}

function reactTree(spec: Spec, heard: string[]) {
  function Tree() {
    const target = React.useRef<HTMLButtonElement>(null);
    const handlers = Object.fromEntries(
      (spec.on ?? []).map((name) => [name, () => heard.push(name)]),
    );
    const { children, title, body, instruction, tourLabel } = spec.slots;
    const step = e(
      KozmosReact.TourStep,
      {
        target: spec.noTarget ? undefined : spec.rect ? RECT : target,
        title,
        body,
        instruction,
        tourLabel,
        onInteractOutside: () => heard.push("onInteractOutside"),
        ...handlers,
        ...spec.props,
      },
      children,
    );
    const tree = e(
      "div",
      null,
      e(KozmosReact.Button, { ref: target, variant: "ghost" }, "Settings"),
      step,
    );
    const scoped = spec.density
      ? e(KozmosReact.DensityScope, { density: spec.density }, tree)
      : tree;
    return spec.dir
      ? e(KozmosReact.ThemeProvider, { dir: spec.dir, theme: "light" }, scoped)
      : scoped;
  }
  return e(Tree);
}

function vueTree(spec: Spec, heard: string[]): () => VNode {
  const target = ref<Instance>(null);
  return () => {
    const handlers = Object.fromEntries(
      (spec.on ?? []).map((name) => [name, () => heard.push(name)]),
    );
    const { children, title, body, instruction, tourLabel } = spec.slots;
    const step = h(
      KozmosTourStep,
      {
        target: spec.noTarget ? undefined : spec.rect ? RECT : target.value,
        onInteractOutside: () => heard.push("onInteractOutside"),
        ...handlers,
        ...asVue(spec.props),
      },
      {
        title: () => title,
        ...(body === undefined ? {} : { body: () => body }),
        ...(instruction === undefined
          ? {}
          : { instruction: () => instruction }),
        ...(tourLabel === undefined ? {} : { tourLabel: () => tourLabel }),
        ...(children === undefined ? {} : { default: () => children }),
      },
    );
    const tree = h("div", null, [
      h(KozmosButton, { ref: target, variant: "ghost" }, () => "Settings"),
      step,
    ]);
    const scoped = spec.density
      ? h(KozmosDensityScope, { density: spec.density }, () => tree)
      : tree;
    return spec.dir
      ? h(KozmosThemeProvider, { dir: spec.dir, theme: "light" }, () => scoped)
      : scoped;
  };
}

/**
 * The page, its ids named in one order in both: Reka writes the card's own
 * id after the app's aria-labelledby and aria-describedby, Radix before
 * them, which no one reads but the normaliser, which names ids as it meets
 * them. Each element's attributes are put in name order first.
 */
function page() {
  const copy = document.body.cloneNode(true) as HTMLElement;
  for (const element of [copy, ...copy.querySelectorAll("*")]) {
    const attributes = [...element.attributes].map(({ name, value }) => [
      name,
      value,
    ]);
    for (const [name] of attributes) element.removeAttribute(name);
    for (const [name, value] of attributes.sort(([a], [b]) => (a < b ? -1 : 1)))
      element.setAttribute(name, value);
  }
  // Right to left, Reka writes `dir` on the card's popper, which jsdom reads
  // as its direction, where Radix's inherits it from the provider, which
  // jsdom does not compute: Floating UI places a cramped card at the other
  // end in Vue alone. In a browser both read rtl from the provider.
  if (copy.querySelector('[dir="rtl"]'))
    for (const card of copy.querySelectorAll(".kozmos-tour-step"))
      card.removeAttribute("data-align");
  return alike(copy.innerHTML);
}

/** Both mounted, one at a time: the page each draws, focus, what was heard. */
async function inBoth(spec: Spec, steps: (() => void | Promise<void>)[] = []) {
  const restore = layOut();
  const seen = { react: [] as unknown[], vue: [] as unknown[] };
  try {
    for (const side of ["react", "vue"] as const) {
      const heard: string[] = [];
      if (side === "react") await mountReact(reactTree(spec, heard));
      else await mountVue(vueTree(spec, heard));
      await settle();
      const look = () => ({
        page: page(),
        focus: focused(),
        heard: [...heard],
      });
      seen[side].push(look());
      for (const step of steps) {
        if (side === "react") await act(async () => void (await step()));
        else await step();
        await settle();
        seen[side].push(look());
      }
    }
  } finally {
    restore();
  }
  return seen;
}

const STEP: Spec = {
  props: {
    side: "bottom",
    align: "end",
    step: 1,
    stepCount: 4,
    closeLabel: "Close tour",
  },
  slots: {
    tourLabel: "Add users and assign permissions",
    title: "Open User Management in Settings",
    body: "User Management is where you give people access to Pointr Cloud. It is in Settings.",
    instruction:
      "Open Settings, then User Management, or select Next to go there.",
  },
  on: ["onNext", "onClose"],
  density: "compact",
};

const ADD_USER: Spec = {
  props: {
    side: "top",
    align: "center",
    step: 4,
    stepCount: 4,
    secondaryLabel: "Finish without adding",
    closeLabel: "Close tour",
  },
  slots: {
    tourLabel: "Add users and assign permissions",
    title: "Add the user",
    body: "The user has access as soon as they are saved: you do not need to publish any site first.",
    instruction:
      "Select Add User; the tour finishes when the user is added, or select Finish without adding.",
  },
  on: ["onBack", "onSecondary", "onClose"],
  density: "compact",
};

/** Each of React's stories' steps, by story. */
const STORIES: [string, Spec][] = [
  [
    "Default (its first step)",
    {
      props: { side: "bottom", align: "start", step: 1, stepCount: 3 },
      slots: {
        tourLabel: "Add a room",
        title: "Choose a floor",
        body: "Every floor of the building has its own map.",
        instruction: "Choose a floor, or select Next to open the first one.",
      },
      on: ["onNext", "onClose"],
    },
  ],
  [
    "Default (its last step, Back and Done)",
    {
      props: {
        side: "bottom",
        align: "start",
        step: 3,
        stepCount: 3,
        nextLabel: "Done",
      },
      slots: {
        tourLabel: "Add a room",
        title: "Publish",
        body: "Apps show the new room once the site is published.",
        instruction: "Select Publish, or Done to finish the tour.",
      },
      on: ["onBack", "onNext", "onClose"],
    },
  ],
  [
    "Welcome",
    {
      props: { side: "bottom", align: "end", nextLabel: "Show me the tours" },
      slots: {
        tourLabel: "Welcome",
        title: "Welcome to Pointr Cloud",
        body: "Learn the basics in your own maps.",
      },
      on: ["onDismiss", "onSecondary", "onNext"],
      density: "compact",
    },
  ],
  ["Step", STEP],
  [
    "DoStep",
    {
      props: {
        side: "top",
        align: "center",
        step: 5,
        stepCount: 5,
        nextDisabled: true,
        closeLabel: "Close tour",
      },
      slots: {
        tourLabel: "Add an office desk",
        title: "Draw the desk's outline",
        body: "Polygon draws a closed shape on the map.",
        instruction: "Select Polygon and draw the outline.",
      },
      on: ["onBack", "onNext", "onClose"],
      density: "compact",
    },
  ],
  ["LastStep", ADD_USER],
  [
    "Warning",
    { ...ADD_USER, props: { ...ADD_USER.props, instructionTone: "warning" } },
  ],
  [
    "NoTarget",
    {
      props: {
        step: 1,
        stepCount: 4,
        instructionTone: "warning",
        secondaryLabel: "Close tour",
        closeLabel: "Close tour",
      },
      slots: {
        tourLabel: "Add users and assign permissions",
        title: "Open User Management in Settings",
        body: "User Management is where you give people access to Pointr Cloud.",
        instruction:
          "This step can't be shown on this version of the Dashboard.",
      },
      on: ["onSecondary", "onNext", "onClose"],
      noTarget: true,
      density: "compact",
    },
  ],
  [
    "Ending",
    {
      props: {
        secondaryLabel: "Start Level indexes",
        nextLabel: "Done",
        closeLabel: "Close tour",
      },
      slots: {
        tourLabel: "How Pointr Cloud is organised · completed",
        title: "Changes go live when you publish",
        body: "Any changes you make here don't change the apps immediately.",
      },
      on: ["onSecondary", "onNext", "onClose"],
      noTarget: true,
      density: "compact",
    },
  ],
  [
    "WithContent",
    {
      props: {
        side: "bottom",
        align: "start",
        step: 3,
        stepCount: 3,
        nextLabel: "Done",
      },
      slots: {
        tourLabel: "Level indexes",
        title: "Index orders levels; names are what people see",
        body: "The index is the level’s place in the building’s stack.",
        instruction:
          "Plan indexes the same way across the buildings of a site.",
        children: "Client, Site, Building, Level",
      },
      on: ["onBack", "onNext", "onClose"],
    },
  ],
  [
    "Coachmark",
    {
      props: { side: "bottom", closeLabel: "Dismiss" },
      slots: {
        title: "Draw rooms here",
        body: "Pick the room tool, then click each corner of the room.",
      },
      on: ["onClose"],
    },
  ],
  [
    "RightToLeft",
    {
      props: {
        side: "bottom",
        align: "start",
        step: 2,
        stepCount: 5,
        positionLabel: "{step} من {count}",
        progressLabel: "تقدّم الجولة",
        backLabel: "رجوع",
        nextLabel: "التالي",
        closeLabel: "إغلاق",
      },
      slots: {
        tourLabel: "كيف تنظم Pointr Cloud",
        title: "افتح موقعًا",
        body: "كل مواقع هذا العميل مدرجة هنا.",
        instruction: "افتح موقعًا، أو اختر التالي لفتح أولها.",
      },
      on: ["onBack", "onNext", "onClose"],
      dir: "rtl",
    },
  ],
  ["a rect target", { ...STEP, rect: true }],
  [
    "an app's class and attributes",
    {
      ...STEP,
      props: { ...STEP.props, className: "max-w-sm", "data-parity": "step" },
    },
  ],
  [
    "a position from a function, past its last step",
    {
      ...STEP,
      props: {
        ...STEP.props,
        step: 9,
        positionLabel: (at: number, count: number) => `${at}/${count}`,
      },
    },
  ],
];

useOverlayPage();
// Floating UI watches an element anchor's layout shifts with an
// IntersectionObserver (Reka's, with the card placed every frame), which
// jsdom lacks: a stand-in that never reports.
beforeAll(() => {
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
});

describe("KozmosTourStep draws what React's TourStep draws", () => {
  it("draws nothing on a server, as React's: its card and cut-out wait for the provider's portal", async () => {
    const { react, vue } = await serverBoth(
      e(KozmosReact.TourStep, { title: "Open a site" }),
      () => h(KozmosTourStep, null, { title: () => "Open a site" }),
    );
    expect(react).not.toContain("kozmos-tour-step");
    expect(vue).toBe(react);
  });

  it.each(STORIES)("%s: mounted, as React's", async (_name, spec) => {
    const seen = await inBoth(spec);
    expect(seen.react[0]).toMatchObject({
      page: expect.stringContaining('role="dialog"'),
    });
    expect(seen.vue).toEqual(seen.react);
  });

  it("closed (open false): its card and cut-out are gone, as React's", async () => {
    const seen = await inBoth({
      ...STEP,
      props: { ...STEP.props, open: false },
    });
    expect((seen.react[0] as { page: string }).page).not.toContain(
      "kozmos-tour-step",
    );
    expect(seen.vue).toEqual(seen.react);
  });

  it("takes focus on Next as it opens, on the card when Next is disabled or missing", async () => {
    const next = await inBoth(STEP);
    expect(next.react[0]).toMatchObject({ focus: "Next" });
    expect(next.vue).toEqual(next.react);
    const disabled = await inBoth({
      ...STEP,
      props: { ...STEP.props, nextDisabled: true },
    });
    expect((disabled.react[0] as { focus: string }).focus).toContain(
      "Open User Management in Settings",
    );
    expect(disabled.vue).toEqual(disabled.react);
    const none = await inBoth({ ...STEP, on: ["onClose"] });
    expect((none.react[0] as { focus: string }).focus).toContain(
      "Open User Management in Settings",
    );
    expect(none.vue).toEqual(none.react);
  });

  it("Escape and Close tell @close; with no @close there is no Close, and Escape leaves it", async () => {
    const escape = () =>
      void key(document.activeElement ?? document.body, "Escape");
    const close = () => press(button("Close tour")!);
    const seen = await inBoth(STEP, [escape, close]);
    expect(seen.react.map((s) => (s as { heard: string[] }).heard)).toEqual([
      [],
      ["onClose"],
      ["onClose", "onClose"],
    ]);
    expect(seen.vue).toEqual(seen.react);
    const welcome = await inBoth(STORIES[2][1], [escape]);
    expect((welcome.react[1] as { page: string }).page).toContain(
      'role="dialog"',
    );
    expect((welcome.react[1] as { heard: string[] }).heard).toEqual([]);
    expect(welcome.vue).toEqual(welcome.react);
  });

  it("each button tells its event: @back, @next, @secondary, @dismiss", async () => {
    const spec: Spec = {
      ...ADD_USER,
      props: { ...ADD_USER.props, step: 2 },
      on: ["onBack", "onNext", "onSecondary", "onDismiss", "onClose"],
    };
    const seen = await inBoth(spec, [
      () => press(button("Back")!),
      () => press(button("Finish without adding")!),
      () => press(button("Next")!),
      () => press(button("Don't show again")!),
    ]);
    expect((seen.react.at(-1) as { heard: string[] }).heard).toEqual([
      "onBack",
      "onSecondary",
      "onNext",
      "onDismiss",
    ]);
    expect(seen.vue).toEqual(seen.react);
  });

  it("hears each of its events where React calls each callback", async () => {
    const restore = layOut();
    try {
      const reactHeard: string[] = [];
      const vueHeard: string[] = [];
      const presses = async () => {
        for (const name of [
          "Back",
          "Not now",
          "Next",
          "Don't show again",
          "Close",
        ])
          await press(button(name)!);
        await press(document.querySelector(".kozmos-backdrop-scrim")!);
      };
      await mountReact(
        e(KozmosReact.TourStep, {
          target: RECT,
          step: 2,
          stepCount: 3,
          title: "Open a site",
          onBack: () => reactHeard.push("back"),
          onNext: () => reactHeard.push("next"),
          onSecondary: () => reactHeard.push("secondary"),
          onDismiss: () => reactHeard.push("dismiss"),
          onClose: () => reactHeard.push("close"),
          onInteractOutside: (event: Event) =>
            reactHeard.push(`interactOutside ${event.type}`),
        }),
      );
      await act(presses);
      await mountVue(() =>
        h(
          KozmosTourStep,
          {
            target: RECT,
            step: 2,
            stepCount: 3,
            onBack: () => vueHeard.push("back"),
            onNext: () => vueHeard.push("next"),
            onSecondary: () => vueHeard.push("secondary"),
            onDismiss: () => vueHeard.push("dismiss"),
            onClose: () => vueHeard.push("close"),
            onInteractOutside: (event: Event) =>
              vueHeard.push(`interactOutside ${event.type}`),
          },
          { title: () => "Open a site" },
        ),
      );
      await presses();
      expect(reactHeard).toEqual([
        "back",
        "secondary",
        "next",
        "dismiss",
        "close",
        "interactOutside dismissableLayer.pointerDownOutside",
      ]);
      expect(vueHeard).toEqual(reactHeard);
    } finally {
      restore();
    }
  });

  it("stays open on a press outside it, on the dim or on its target, and tells @interact-outside", async () => {
    const seen = await inBoth(STEP, [
      () => press(document.querySelector(".kozmos-backdrop-scrim")!),
      () => press(button("Settings")!),
    ]);
    const last = seen.react.at(-1) as { page: string; heard: string[] };
    expect(last.page).toContain('role="dialog"');
    expect(last.heard).toContain("onInteractOutside");
    expect(last.heard).not.toContain("onClose");
    expect(seen.vue).toEqual(seen.react);
  });

  it("is drawn anew for each step, with focus on the new step's Next", async () => {
    // The step moves on with each press on Next, as a product holds it.
    function ReactTour() {
      const [at, setAt] = React.useState(1);
      return e(KozmosReact.TourStep, {
        step: at,
        stepCount: 3,
        title: `Step ${at}`,
        onNext: () => setAt(at + 1),
      });
    }
    const at = ref(1);
    const restore = layOut();
    try {
      await mountReact(e(ReactTour));
      await act(() => press(button("Next")!));
      await settle();
      const react = { page: page(), focus: focused() };
      await mountVue(() =>
        h(
          KozmosTourStep,
          { step: at.value, stepCount: 3, onNext: () => (at.value += 1) },
          { title: () => `Step ${at.value}` },
        ),
      );
      await press(button("Next")!);
      await settle();
      expect({ page: page(), focus: focused() }).toEqual(react);
      expect(react.page).toContain("Step 2");
      expect(react.focus).toBe("Next");
    } finally {
      restore();
    }
  });
});
