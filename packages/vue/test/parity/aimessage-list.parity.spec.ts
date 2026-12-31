// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { createApp, h, ref } from "vue";
import {
  KozmosAIMessage,
  KozmosAIMessageList,
  KozmosThemeProvider,
  KozmosUserMessage,
} from "../../src/index";
import { FRAMEWORKS, mountIn, type Each } from "./in-each";
import { button, e, serverBoth, useOverlayPage, wait } from "./overlays";

/**
 * AIMessageList in both. React's stories, whose turns are built by hand,
 * drawn on a server (story-renders.parity.spec.ts draws each story itself,
 * mounted, scrolled up); then React's own tests (AIMessageList.test.tsx),
 * each run in React and in Vue on the same stand-in layout: how the thread
 * keeps the reader's place (decision 259), reads a question from its top
 * (decision 262) and offers the way back to the end (decision 261). Last, a
 * Vue slot that grows as a reply streams.
 */
type Turn = {
  key: string;
  who: "visitor" | "assistant";
  words: string;
  /** A visitor's message's offset in the thread's content. */
  at?: number;
};
const visitor = (key: string, at: number, words = key): Turn => ({
  key,
  who: "visitor",
  words,
  at,
});
const reply = (key: string, words = key): Turn => ({
  key,
  who: "assistant",
  words,
});
/** The list's own props, and the turns it holds. */
type Props = { turns: Turn[]; motion?: string } & Record<string, unknown>;

const reactThread = ({ turns, motion, ...props }: Props) => {
  const list = e(
    KozmosReact.AIMessageList,
    props as never,
    turns.map((turn) =>
      turn.who === "visitor"
        ? e(
            KozmosReact.UserMessage,
            { "data-at": turn.at, key: turn.key } as never,
            turn.words,
          )
        : e(
            KozmosReact.AIMessage,
            { key: turn.key, status: "streaming" },
            turn.words,
          ),
    ),
  );
  return motion ? e("div", { "data-kozmos-motion": motion }, list) : list;
};
const vueThread = ({ turns, motion, className, tabIndex, ...props }: Props) => {
  const list = h(
    KozmosAIMessageList,
    {
      ...props,
      ...(className ? { class: className } : {}),
      ...(tabIndex === undefined ? {} : { tabindex: tabIndex }),
    } as never,
    () =>
      turns.map((turn) =>
        turn.who === "visitor"
          ? h(
              KozmosUserMessage,
              { "data-at": turn.at, key: turn.key },
              () => turn.words,
            )
          : h(
              KozmosAIMessage,
              { key: turn.key, status: "streaming" },
              () => turn.words,
            ),
      ),
  );
  return motion ? h("div", { "data-kozmos-motion": motion }, [list]) : list;
};

const first = [reply("Hello"), reply("The lift is"), reply("Here")];

useOverlayPage();

describe("KozmosAIMessageList draws what React's AIMessageList draws", () => {
  const drawings: Record<string, [Props, string]> = {
    "Default: the thread React's story draws, a turn of each": [
      {
        className: "h-64 w-80 border border-border rounded-container",
        turns: [
          reply("hello", "Hello! What are you looking for?"),
          visitor("quiet", 0, "Somewhere quiet to work."),
        ],
      },
      "Somewhere quiet to work.",
    ],
    "a polite log, named": [{ turns: first }, 'aria-live="polite"'],
    "its product's name, and quiet while the assistant speaks aloud": [
      { turns: first, label: "Gespräch", "aria-live": "off" },
      'aria-live="off"',
    ],
    "its box's class and style, and the log's attributes": [
      {
        turns: first,
        className: "h-64 flex-none",
        style: { maxWidth: "20rem" },
        id: "thread",
        tabIndex: -1,
      },
      'tabindex="-1"',
    ],
    "no turns yet": [{ turns: [] }, 'role="log"'],
  };
  for (const [name, [props, holds]] of Object.entries(drawings))
    it(name, async () => {
      const { react, vue } = await serverBoth(reactThread(props), () =>
        vueThread(props),
      );
      expect(react).toContain(holds);
      expect(vue).toBe(react);
    });
});

/**
 * jsdom lays nothing out, so the thread's box is this one, as in React's
 * tests: how tall its turns are, the window onto them, and how far it is
 * scrolled, clamped as a browser clamps it.
 */
const box = { content: 0, window: 0, top: 0, width: 0 };
type Report = (entries: Array<{ target: Element }>) => void;
// The boxes ResizeObservers watch: the thread's own, and its turns'.
let watched: Array<{ report: Report; target: Element }> = [];
// What a turn has grown by with nothing changing in its DOM.
let grown = new Map<Element, number>();
const isThread = (element: Element) => element.getAttribute("role") === "log";
const end = () => Math.max(0, box.content - box.window);
const log = () => document.querySelector<HTMLElement>('[role="log"]')!;
const control = () => button("Jump to latest");
/** FloorSelector's dot: the control's one drawing hidden from a reader. */
const dot = () => control()?.querySelector("span[aria-hidden]") ?? null;
/** What a control is described by, read where it points. */
const description = (of = control()) =>
  document.getElementById(of?.getAttribute("aria-describedby") ?? "")
    ?.textContent ?? "";

function layOut() {
  Object.assign(box, { content: 1000, window: 400, top: 0, width: 360 });
  watched = [];
  grown = new Map();
  const reads = <P extends object, K extends keyof P & string>(
    prototype: P,
    name: K,
    read: (this: HTMLElement) => unknown,
  ) =>
    vi
      .spyOn(prototype as never, name as never, "get" as never)
      // The getter is called on the element it is read from.
      .mockImplementation(read as never);
  reads(Element.prototype, "scrollHeight", function () {
    return isThread(this) ? box.content : 0;
  });
  reads(Element.prototype, "clientHeight", function () {
    return isThread(this) ? box.window : 0;
  });
  reads(Element.prototype, "clientWidth", function () {
    return isThread(this) ? box.width : 0;
  });
  // A turn is as tall as its words are long, and what it has grown by.
  reads(HTMLElement.prototype, "offsetHeight", function () {
    return (this.textContent?.length ?? 0) + (grown.get(this) ?? 0);
  });
  reads(Element.prototype, "scrollTop", function () {
    return isThread(this) ? box.top : 0;
  });
  vi.spyOn(Element.prototype, "scrollTop", "set").mockImplementation(function (
    this: Element,
    value: number,
  ) {
    if (isThread(this)) box.top = Math.min(Math.max(0, value), end());
  });
  // Where a visitor's message is (decision 262): `data-at`, its offset in
  // the thread's content, less how far the thread has scrolled.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const at = this.getAttribute("data-at");
      const top = at === null ? 0 : Number(at) - box.top;
      return new DOMRect(0, top, 0, 0);
    },
  );
  vi.stubGlobal(
    "DOMRect",
    class {
      constructor(
        readonly x: number,
        readonly y: number,
        readonly width: number,
        readonly height: number,
      ) {}
      get top() {
        return this.y;
      }
      get bottom() {
        return this.y;
      }
      get left() {
        return this.x;
      }
      get right() {
        return this.x;
      }
    },
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private readonly report: Report) {}
      observe(target: Element) {
        watched.push({ report: this.report, target });
      }
      unobserve(target: Element) {
        watched = watched.filter(
          (one) => one.report !== this.report || one.target !== target,
        );
      }
      disconnect() {
        watched = watched.filter((one) => one.report !== this.report);
      }
    },
  );
}

describe.each(FRAMEWORKS)("%s's thread", (framework) => {
  beforeEach(layOut);
  afterEach(() => {
    delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  let app: Each<Props>;
  const open = async (turns: Turn[], props: Partial<Props> = {}) => {
    app = await mountIn<Props>(
      framework,
      { react: reactThread, vue: vueThread },
      { turns, ...props },
    );
  };
  /** The thread changes, as its app draws it, and its observers run. */
  const grow = (turns: Turn[], content: number, props: Partial<Props> = {}) => {
    box.content = content;
    return app.set({ turns, ...props });
  };
  /** The reader scrolls, as a browser reports it. */
  const scrollTo = (top: number) =>
    app.act(() => {
      box.top = top;
      log().dispatchEvent(new Event("scroll"));
    });
  const scrollEnds = () =>
    app.act(() => log().dispatchEvent(new Event("scrollend")));
  /** The boxes `targets` change size, as their observers are told. */
  const resized = (...targets: Element[]) =>
    app.act(() => {
      for (const report of new Set(watched.map((one) => one.report))) {
        const entries = watched.filter(
          (one) => one.report === report && targets.includes(one.target),
        );
        if (entries.length) report(entries);
      }
    });
  /**
   * The thread's box changes size: a product resizing its panel. A new
   * `width` rewraps every turn, each 10 taller, which resize with it.
   */
  const resize = (window: number, width?: number) => {
    box.window = window;
    box.top = Math.min(box.top, end());
    if (width === undefined) return resized(log());
    box.width = width;
    for (const turn of log().children)
      grown.set(turn, (grown.get(turn) ?? 0) + 10);
    return resized(log(), ...log().children);
  };
  /** A turn (the last, -1) grows with nothing changing in the DOM. */
  const turnResized = (index: number, content: number) => {
    const turn = [...log().children].at(index)!;
    grown.set(turn, (grown.get(turn) ?? 0) + content - box.content);
    box.content = content;
    return resized(turn);
  };
  const jumps = () => app.act(() => control()!.click());

  describe("keeps the reader's place (decision 259)", () => {
    it("opens at its end", async () => {
      await open(first);
      expect(box.top).toBe(600);
    });

    it("at the end, follows a new turn and a reply that grows, even by more than 16 at once", async () => {
      await open(first);
      await grow([...first, reply("Boots")], 1100);
      expect(box.top, "a new turn").toBe(700);
      await grow(
        [...first, reply("Boots", "Boots is on Level 1, ".repeat(9))],
        1500,
      );
      expect(box.top, "a reply that grew by 400").toBe(1100);
    });

    it("leaves a reader who scrolled up exactly where they are, as turns arrive and a reply grows", async () => {
      await open(first);
      await scrollTo(200);
      await grow([...first, reply("Boots")], 1100);
      expect(box.top, "a new turn").toBe(200);
      await grow([...first, reply("Boots", "Boots is on Level 1.")], 1180);
      expect(box.top, "a reply that grew").toBe(200);
    });

    it("counts within 16 of the bottom as the end, so scrolling back resumes following", async () => {
      await open(first);
      await scrollTo(100);
      let turns = [...first, reply("A")];
      await grow(turns, 1100);
      expect(box.top, "scrolled up").toBe(100);
      await scrollTo(end() - 17);
      turns = [...turns, reply("B")];
      await grow(turns, 1200);
      expect(box.top, "17 from the end").toBe(683);
      await scrollTo(end() - 16);
      turns = [...turns, reply("C")];
      await grow(turns, 1300);
      expect(box.top, "16 from the end").toBe(900);
      await grow([...turns, reply("D")], 1400);
      expect(box.top, "and on from there").toBe(1000);
    });

    it("stays at the end when its box shrinks there, and keeps a scrolled-up reader's place", async () => {
      await open(first);
      await resize(250);
      expect(box.top, "at the end").toBe(750);
      await scrollTo(100);
      await resize(200);
      expect(box.top, "scrolled up").toBe(100);
    });

    it("follows without a ResizeObserver, and opens at its end without a MutationObserver", async () => {
      vi.stubGlobal("ResizeObserver", undefined);
      await open(first);
      expect(box.top).toBe(600);
      await grow([...first, reply("B")], 1100);
      expect(box.top).toBe(700);
      vi.stubGlobal("MutationObserver", undefined);
      Object.assign(box, { content: 1000, top: 0 });
      await open(first);
      expect(box.top).toBe(600);
    });

    it("leaves a reader who moved up from the end by 5 where they are as the thread grows by 20", async () => {
      await open(first);
      await scrollTo(595);
      await scrollEnds();
      await grow([...first, reply("B")], 1020);
      expect(box.top, "moved up 5, then 20 more").toBe(595);
      await scrollTo(610);
      await grow([...first, reply("B", "Bee")], 1040);
      expect(box.top, "back at the end").toBe(640);
    });

    it("leaves a reader who moved up before the scroll was reported, as growth lands first", async () => {
      await open(first);
      box.top = 597;
      await grow([...first, reply("B")], 1020);
      expect(box.top).toBe(597);
    });

    it("never scrolls with followLatest off: not as it opens, grows, shrinks, or the visitor sends", async () => {
      await open(first, { followLatest: false });
      expect(box.top, "as it opens").toBe(0);
      const turns = [...first, reply("A", "A long reply. ".repeat(20))];
      await grow(turns, 1400);
      expect(box.top, "as it grows").toBe(0);
      await resize(200);
      expect(box.top, "as its window shrinks").toBe(0);
      await grow([...turns, visitor("Thanks", 1420)], 1460);
      expect(box.top, "as the visitor sends").toBe(0);
    });

    it("goes to its end as followLatest is turned on, and stays put once it is off", async () => {
      await open(first, { followLatest: false });
      await app.set({ followLatest: true });
      expect(box.top, "on").toBe(600);
      await app.set({ followLatest: false });
      await grow([...first, reply("B")], 1100);
      expect(box.top, "off").toBe(600);
    });

    it("brings a reader who scrolled up to the end when the visitor sends, then follows the reply", async () => {
      await open(first);
      await scrollTo(100);
      let turns = [...first, reply("Also")];
      await grow(turns, 1100);
      expect(box.top, "an assistant turn").toBe(100);
      turns = [...turns, visitor("Is it step free?", 1100)];
      await grow(turns, 1160);
      expect(box.top, "the visitor's own message").toBe(760);
      await grow([...turns, reply("Yes")], 1240);
      expect(box.top, "the reply after it").toBe(840);
      await grow([...turns, reply("Yes", "Yes, by the north entrance.")], 1300);
      expect(box.top, "the reply growing").toBe(900);
    });

    it("is never pulled to the end by a visitor's message it already holds", async () => {
      const turns = [
        visitor("Where is the lift?", 16),
        reply("Beside gate 12."),
        visitor("Is it step free?", 500),
        reply("Yes."),
      ];
      await open(turns);
      for (const top of [400, 250, 80, 0, 120]) {
        await scrollTo(top);
        expect(box.top, `scrolled to ${top}`).toBe(top);
      }
      await app.set({ turns: [...turns] });
      expect(box.top, "after the same turns again").toBe(120);
    });

    it("stops as it leaves the page: nothing is watched, and nothing hears a scroll", async () => {
      await open(first);
      const gone = log();
      expect(watched).toHaveLength(4);
      await app.unmount();
      expect(watched).toEqual([]);
      box.top = 100;
      gone.dispatchEvent(new Event("scroll"));
      expect(box.top).toBe(100);
    });
  });

  describe("reads a sent question from the top (decision 262)", () => {
    const sent = [...first, visitor("Is it step free?", 1100)];
    const long = "A long reply. ".repeat(40);

    it("follows a long reply until the question reaches the top, then stops, with no spacer", async () => {
      await open(first);
      await scrollTo(100);
      await grow(sent, 1160);
      expect(box.top, "the send brings the end").toBe(760);
      const growTo = (content: number, words: string) =>
        grow([...sent, reply("Yes", words)], content);
      await growTo(1240, "Yes,");
      expect(box.top, "a short reply follows").toBe(840);
      await growTo(1480, "Yes, by the north entrance.");
      expect(box.top, "the question 20 below the top").toBe(1080);
      await growTo(1600, "Yes, by the north entrance. ".repeat(3));
      expect(box.top, "the question at the top").toBe(1084);
      await growTo(1900, "Yes, by the north entrance. ".repeat(6));
      expect(box.top, "the rest grows below the fold").toBe(1084);
      expect(log().children).toHaveLength(sent.length + 1);
    });

    it("stops at once when a long reply arrives whole, and reads one that arrives with its question from the question", async () => {
      await open(first);
      await grow(sent, 1160);
      expect(box.top).toBe(760);
      await grow([...sent, reply("Yes", long)], 2000);
      expect(box.top, "after it").toBe(1084);
      Object.assign(box, { content: 1000, top: 0 });
      await open(first);
      await grow([...sent, reply("Yes", long)], 2000);
      expect(box.top, "together").toBe(1084);
    });

    it("follows as decision 259 does once the reader has scrolled the question above the top", async () => {
      await open(first);
      await grow(sent, 1160);
      const turns = [...sent, reply("Yes", long)];
      await grow(turns, 1600);
      expect(box.top, "stopped").toBe(1084);
      await scrollTo(end());
      await grow([...turns, reply("More")], 1700);
      expect(box.top, "followed").toBe(1300);
    });

    it("never moves a question already nearer the top than 16, up or down", async () => {
      await open(first);
      await grow(sent, 1160);
      const turns = [...sent, reply("Yes", long)];
      await grow(turns, 1500);
      expect(box.top).toBe(1084);
      await scrollTo(1094);
      await grow([...turns, reply("More")], 1520);
      expect(box.top).toBe(1094);
    });

    it("reads the latest question: a newer one sent moves the stop to it", async () => {
      await open(first);
      await grow(sent, 1160);
      let turns = [...sent, reply("Yes", long)];
      await grow(turns, 1600);
      expect(box.top).toBe(1084);
      turns = [...turns, visitor("Thanks", 1610)];
      await grow(turns, 1660);
      expect(box.top, "the send").toBe(1260);
      await grow([...turns, reply("Welcome", long)], 2200);
      expect(box.top, "stopped at the newer question").toBe(1594);
    });

    it("lands a sent message taller than the window with its top 16 below the top", async () => {
      await open(first);
      await scrollTo(100);
      await grow(
        [...first, visitor("A long question. ".repeat(30), 1100)],
        1700,
      );
      expect(box.top).toBe(1084);
    });

    it("opens where a send would take it: a reopened long reply from its question, a short one at its end", async () => {
      const turns = [
        reply("Hello"),
        visitor("Is it step free?", 300),
        reply("Yes", long),
      ];
      await open(turns);
      expect(box.top, "opened mid-reply").toBe(284);
      box.top = 0;
      await open(turns);
      expect(box.top, "reopened").toBe(284);
      box.top = 0;
      await open([
        reply("Hello"),
        visitor("Is it step free?", 700),
        reply("Yes"),
      ]);
      expect(box.top, "a short reply").toBe(600);
    });

    it("holds a question in view 16 below the top as the box shrinks under it", async () => {
      await open(first);
      await grow(sent, 1200);
      expect(box.top, "the send: the end, the question 300 down").toBe(800);
      await resize(100);
      expect(box.top, "the question 16 below the top").toBe(1084);
    });

    it("is not sent by older history inserted above: a reader at the top reads on from the same turn", async () => {
      await open(first);
      const latest = visitor("Is it step free?", 1000);
      await grow([...first, latest, reply("Yes")], 1100);
      expect(box.top, "the send").toBe(700);
      await scrollTo(0);
      // 300 of older history above: the latest question moves down with it.
      await grow(
        [
          visitor("Where is the pharmacy?", 16),
          reply("Before"),
          ...first,
          { ...latest, at: 1300 },
          reply("Yes"),
        ],
        1400,
      );
      expect(box.top, "down with what they read (GAP-393)").toBe(300);
    });

    it("is not sent by a message mounted again where it was, its key changed", async () => {
      await open(first);
      const local = visitor("Is it step free?", 1000);
      await grow([...first, local, reply("Yes")], 1100);
      expect(box.top, "the send").toBe(700);
      await scrollTo(100);
      await grow([...first, { ...local, key: "server-1" }, reply("Yes")], 1100);
      expect(box.top, "the same message, a new key").toBe(100);
    });

    it("holds the visitor's lowest message, not the one mounted last", async () => {
      await open(first);
      const earlier = visitor("Where is the lift?", 1000);
      let turns = [...first, earlier, reply("Here it is")];
      await grow(turns, 1100);
      turns = [...turns, visitor("Is it step free?", 1100)];
      await grow(turns, 1160);
      expect(box.top, "the send").toBe(760);
      turns = turns.map((turn) =>
        turn === earlier ? { ...earlier, key: "server-1" } : turn,
      );
      await grow(turns, 1160);
      expect(box.top, "not a send").toBe(760);
      await grow([...turns, reply("Yes", long)], 1600);
      expect(box.top, "held at the lowest question").toBe(1084);
    });

    it("forgets a question that has left the thread", async () => {
      await open(first);
      await grow(sent, 1160);
      await grow(first, 1100);
      expect(box.top).toBe(700);
      await grow([...first, reply("Yes", long)], 2000);
      expect(box.top, "nothing is held").toBe(1600);
    });

    it("moves nothing with followLatest off", async () => {
      await open(first, { followLatest: false });
      await scrollTo(100);
      await grow([...sent, reply("Yes", long)], 1600);
      expect(box.top).toBe(100);
    });
  });

  describe("offers a jump to latest (decision 261)", () => {
    /** The browser's own animated scroll: landed at once, or not yet moved. */
    const smoothScroll = (moving = false) => {
      const calls: ScrollToOptions[] = [];
      Object.defineProperty(HTMLElement.prototype, "scrollTo", {
        configurable: true,
        value(this: HTMLElement, options: ScrollToOptions) {
          calls.push(options);
          if (moving) return;
          this.scrollTop = options.top ?? 0;
          this.dispatchEvent(new Event("scroll"));
        },
      });
      return calls;
    };

    it("shows when the reader scrolls up, outside the log, and hides at the end", async () => {
      await open(first);
      expect(control(), "at the end").toBeUndefined();
      await scrollTo(100);
      expect(control(), "scrolled up").toBeDefined();
      expect(log().contains(control()!)).toBe(false);
      await scrollTo(590);
      expect(control(), "within 16 of the end").toBeUndefined();
      await scrollTo(583);
      expect(control(), "17 from the end").toBeDefined();
    });

    it("shows when following stops at a question held at the top (decision 262)", async () => {
      await open(first);
      await grow(
        [
          ...first,
          visitor("Is it step free?", 1000),
          reply("Yes", "A long reply. ".repeat(40)),
        ],
        1800,
      );
      expect(box.top, "held").toBe(984);
      expect(control()).toBeDefined();
    });

    it("carries its dot, and says so, only once something new arrives below", async () => {
      await open(first);
      await scrollTo(100);
      expect(dot(), "scrolled up, nothing new").toBeNull();
      expect(description()).toBe("");
      box.top = 50;
      const said = [...first.slice(0, 2), reply("Here", "Here.")];
      await grow(said, 1000);
      expect(dot(), "a move up, unreported").toBeNull();
      await scrollTo(100);
      // Older history above, the reader's place kept over it as Chromium
      // keeps it: nothing new below.
      box.top = 400;
      const kept = [reply("Before"), ...said];
      await grow(kept, 1300);
      expect(dot(), "older history above").toBeNull();
      await grow([...kept, reply("Boots")], 1400);
      expect(dot(), "a turn below").not.toBeNull();
      expect(description()).toBe("New messages below");
      await scrollTo(1000);
      await scrollTo(300);
      expect(dot(), "the end cleared it").toBeNull();
    });

    it("takes its words from the product", async () => {
      await open(first, {
        jumpToLatestLabel: "Zu den neuesten",
        newActivityLabel: "Neue Nachrichten unten",
      });
      await scrollTo(100);
      await grow([...first, reply("Boots")], 1100);
      expect(description(button("Zu den neuesten"))).toBe(
        "Neue Nachrichten unten",
      );
    });

    it("lands at the end as the browser animates a scroll, the dot cleared, and following resumes", async () => {
      const calls = smoothScroll(true);
      await open(first);
      await scrollTo(100);
      const turns = [...first, reply("Boots")];
      await grow(turns, 1100);
      expect(description()).toBe("New messages below");
      await jumps();
      expect(calls).toEqual([{ top: 700, behavior: "smooth" }]);
      expect(control(), "on its way").toBeDefined();
      expect(dot()).toBeNull();
      expect(description()).toBe("");
      await scrollTo(400);
      expect(dot()).toBeNull();
      await scrollTo(700);
      await scrollEnds();
      expect(control(), "at the end").toBeUndefined();
      await grow([...turns, reply("Open until 22:00")], 1200);
      expect(box.top, "following again").toBe(800);
    });

    it.each([
      ["the system's setting", "system"],
      ["DesignConfigProvider's motion", "config"],
    ])("lands at once under reduced motion: %s", async (_, signal) => {
      const calls = smoothScroll();
      vi.stubGlobal(
        "matchMedia",
        (query: string) =>
          ({
            matches: signal === "system" && query.includes("reduce"),
            media: query,
            addEventListener() {},
            removeEventListener() {},
          }) as unknown as MediaQueryList,
      );
      await open(first, signal === "config" ? { motion: "reduced" } : {});
      await scrollTo(100);
      const turns = [...first, reply("Boots")];
      await grow(turns, 1100);
      await jumps();
      expect(calls, "no animated scroll").toEqual([]);
      expect(box.top).toBe(700);
      await grow([...turns, reply("Open until 22:00")], 1200);
      expect(box.top, "following again").toBe(800);
    });

    it("hands its focus to the thread as it goes", async () => {
      const calls = smoothScroll(true);
      await open(first);
      await scrollTo(100);
      await app.act(() => control()!.focus());
      await jumps();
      expect(calls).toHaveLength(1);
      expect(document.activeElement, "at once").toBe(log());
      await scrollTo(600);
      expect(control(), "landed").toBeUndefined();
      await scrollTo(100);
      await app.act(() => control()!.focus());
      await scrollTo(600);
      expect(control()).toBeUndefined();
      expect(document.activeElement).toBe(log());
    });

    it("draws nothing with jumpToLatest off", async () => {
      await open(first, { jumpToLatest: false });
      await scrollTo(100);
      expect(control()).toBeUndefined();
      expect(document.querySelectorAll("button")).toHaveLength(0);
    });

    it("works whatever followLatest is: off, it shows at the top, and jumps", async () => {
      await open(first, { followLatest: false });
      expect(box.top, "it opens where it is").toBe(0);
      expect(control()).toBeDefined();
      await grow([...first, reply("Boots")], 1100);
      expect(description()).toBe("New messages below");
      await jumps();
      expect(box.top).toBe(700);
      expect(control()).toBeUndefined();
    });

    /** The browser's animated scroll, frame by frame, which a write stops. */
    const animatedScroll = () => {
      const calls: ScrollToOptions[] = [];
      let to: number | null = null;
      Object.defineProperty(HTMLElement.prototype, "scrollTo", {
        configurable: true,
        value(options: ScrollToOptions) {
          calls.push(options);
          to = options.top ?? 0;
        },
      });
      vi.spyOn(Element.prototype, "scrollTop", "set").mockImplementation(
        function (this: Element, value: number) {
          if (!isThread(this)) return;
          box.top = Math.min(Math.max(0, value), end());
          to = null;
        },
      );
      return {
        calls,
        step: async (top: number) => {
          if (to !== null) await scrollTo(top);
        },
        arrive: async () => {
          if (to === null) return;
          const at = Math.min(to, end());
          to = null;
          await scrollTo(at);
          await scrollEnds();
        },
      };
    };

    it("lands at the end when activated as a reply streams under the question it holds", async () => {
      const scroll = animatedScroll();
      await open(first);
      const sent = [...first, visitor("Is it step free?", 1100)];
      await grow(sent, 1160);
      const growTo = (content: number) =>
        grow([...sent, reply("Yes", `Yes ${content}`)], content);
      await growTo(1600);
      expect(box.top, "held at the question").toBe(1084);
      await jumps();
      expect(scroll.calls).toEqual([{ top: 1200, behavior: "smooth" }]);
      await scroll.step(1090);
      await growTo(1700);
      expect(box.top, "not stopped").toBe(1090);
      expect(scroll.calls.at(-1)).toEqual({ top: 1300, behavior: "smooth" });
      // WebKit's scrollend as a scroll is aimed again: no arrival.
      await scrollEnds();
      await scroll.step(1150);
      await growTo(1800);
      expect(scroll.calls.at(-1)).toEqual({ top: 1400, behavior: "smooth" });
      await scroll.step(1390);
      await growTo(1850);
      expect(box.top, "not cut short").toBe(1390);
      expect(scroll.calls.at(-1)).toEqual({ top: 1450, behavior: "smooth" });
      await scroll.arrive();
      expect(box.top).toBe(1450);
      expect(control(), "landed").toBeUndefined();
      await growTo(1950);
      expect(box.top, "following").toBe(1550);
    });

    it("stops a jump on its way when the reader moves up", async () => {
      const scroll = animatedScroll();
      await open(first);
      await scrollTo(100);
      await jumps();
      expect(scroll.calls).toEqual([{ top: 600, behavior: "smooth" }]);
      await scroll.step(300);
      await scrollTo(250);
      await scrollTo(595);
      await grow([...first, reply("More")], 1100);
      expect(box.top, "followed at once, not aimed").toBe(700);
      expect(scroll.calls).toHaveLength(1);
    });

    it("in a browser with no scrollend, arrives within 16 of the end, and follows past the question until the next send", async () => {
      let owner: object = HTMLElement.prototype;
      while (!Object.prototype.hasOwnProperty.call(owner, "onscrollend"))
        owner = Object.getPrototypeOf(owner);
      const descriptor = Object.getOwnPropertyDescriptor(owner, "onscrollend")!;
      delete (owner as { onscrollend?: unknown }).onscrollend;
      try {
        const scroll = animatedScroll();
        await open(first);
        const sent = [...first, visitor("Is it step free?", 1100)];
        await grow(sent, 1160);
        await grow([...sent, reply("Yes", "Yes, by")], 1510);
        expect(box.top, "held at the question").toBe(1084);
        await jumps();
        expect(scroll.calls).toEqual([{ top: 1110, behavior: "smooth" }]);
        await scroll.step(1095);
        expect(control(), "arrived").toBeUndefined();
        let turns = [...sent, reply("Yes", "Yes, by the north")];
        await grow(turns, 1600);
        expect(box.top, "past the question").toBe(1200);
        turns = [...turns, visitor("Thanks", 1610)];
        await grow(turns, 1660);
        expect(box.top, "the send").toBe(1260);
        await grow(
          [...turns, reply("Welcome", "You're welcome. ".repeat(40))],
          2200,
        );
        expect(box.top, "held at the new question").toBe(1594);
      } finally {
        Object.defineProperty(owner, "onscrollend", descriptor);
      }
    });

    it("aims its scroll again on its way as a turn's box grows", async () => {
      const calls = smoothScroll(true);
      await open(first);
      await scrollTo(100);
      await jumps();
      expect(calls).toEqual([{ top: 600, behavior: "smooth" }]);
      await turnResized(-1, 1200);
      expect(box.top, "not stopped").toBe(100);
      expect(calls.at(-1)).toEqual({ top: 800, behavior: "smooth" });
    });

    it("has nothing new below for older history above, a rewrap, or an earlier turn growing", async () => {
      await open(first);
      for (const top of [0, 200]) {
        await scrollTo(top);
        await grow([reply(`Before ${top}`), ...first], 1300);
        expect(dot(), `history over a reader at ${top}`).toBeNull();
        await grow(first, 1000);
      }
      await scrollTo(100);
      box.content = 1200;
      await resize(300, 240);
      expect(control()).toBeDefined();
      expect(dot(), "a rewrap").toBeNull();
      await grow(
        [first[0], reply("The lift is", "The lift is past"), first[2]],
        1300,
      );
      expect(dot(), "an earlier turn growing").toBeNull();
      await turnResized(0, 1400);
      expect(dot(), "an earlier turn's box growing").toBeNull();
    });

    it("has something new below as the last turn grows, in words or in its box, or a turn is added", async () => {
      await open(first);
      await scrollTo(100);
      const more = [...first.slice(0, 2), reply("Here", "Here, past the")];
      await grow(more, 1100);
      expect(dot(), "the last turn growing").not.toBeNull();
      await scrollTo(700);
      await scrollTo(100);
      expect(dot(), "cleared at the end").toBeNull();
      await grow([...more, reply("More")], 1200);
      expect(dot(), "a turn added below").not.toBeNull();
      await scrollTo(800);
      await scrollTo(100);
      await turnResized(-1, 1300);
      expect(box.top).toBe(100);
      expect(dot(), "the last turn's box growing").not.toBeNull();
    });
  });

  describe("follows a turn that grows with no change in the DOM", () => {
    it("from the turns there as it opens to one added after, and stops watching one removed", async () => {
      await open(first);
      await turnResized(-1, 1200);
      expect(box.top, "the last turn").toBe(800);
      await turnResized(0, 1300);
      expect(box.top, "an earlier turn").toBe(900);
      await grow([...first, reply("B")], 1400);
      expect(box.top).toBe(1000);
      await turnResized(-1, 1600);
      expect(box.top, "a turn added after it opened").toBe(1200);
      await grow(first.slice(0, 2), 900);
      expect(watched.map((one) => one.target)).toEqual([
        log(),
        ...log().children,
      ]);
    });

    it("with the visitor's question 16 below the top while it is in view (decision 262)", async () => {
      await open(first);
      await grow(
        [...first, visitor("Is it step free?", 1000), reply("Yes")],
        1100,
      );
      expect(box.top, "the send").toBe(700);
      await turnResized(-1, 1600);
      expect(box.top).toBe(984);
    });
  });
});

describe("a reply that streams into a Vue slot", () => {
  beforeEach(layOut);
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /** An app that holds the words itself: only the slot reads them. */
  const stream = async () => {
    const words = ref("");
    const status = ref<"streaming" | "complete" | "timedOut">("streaming");
    let renders = 0;
    const host = document.body.appendChild(document.createElement("div"));
    const app = createApp({
      render: () => {
        renders++;
        return h(KozmosThemeProvider, null, () =>
          h(KozmosAIMessageList, null, () => [
            h(KozmosUserMessage, { "data-at": 900 }, () => "Is it step free?"),
            h(KozmosAIMessage, { status: status.value }, () => words.value),
          ]),
        );
      },
    });
    app.mount(host);
    await wait();
    return { app, words, status, renders: () => renders };
  };

  it("is said once: each word changes the same text, in the one live region, and the list follows it", async () => {
    const { app, words, status } = await stream();
    const bubble = log().lastElementChild!.querySelector(".rounded-container")!;
    expect(bubble.textContent).toBe(
      "Assistant said Assistant is replying Thinking",
    );
    const changes: { type: string; target: Node; says: string }[] = [];
    const observer = new MutationObserver((records) => {
      for (const { type, target } of records)
        changes.push({ type, target, says: target.textContent! });
    });
    observer.observe(document.body, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    for (const [next, content] of [
      ["Yes,", 1040],
      ["Yes, by the", 1080],
      ["Yes, by the north entrance.", 1100],
    ] as const) {
      box.content = content;
      words.value = next;
      await wait();
      expect(box.top, `followed to ${content}`).toBe(content - 400);
    }
    observer.disconnect();
    // The first word takes the place of what the assistant was doing, and the
    // words after it grow the one text it is in.
    const grown = changes.filter(({ type }) => type === "characterData");
    expect(
      changes.slice(0, -grown.length).every(({ target }) => target === bubble),
    ).toBe(true);
    expect(grown.map(({ says }) => says)).toEqual([
      "Yes, by the",
      "Yes, by the north entrance.",
    ]);
    expect(new Set(grown.map(({ target }) => target)).size).toBe(1);
    expect(
      [...document.querySelectorAll("[aria-live], [role=status]")].filter(
        (region) => region.contains(bubble) || bubble.contains(region),
      ),
    ).toEqual([log()]);
    // Complete, the words read for them go and nothing else moves.
    status.value = "complete";
    await wait();
    expect(bubble.isConnected).toBe(true);
    expect(bubble.textContent).toBe(
      "Assistant said Yes, by the north entrance.",
    );
    app.unmount();
  });

  it("timed out with nothing in it says so, and with words in it keeps them", async () => {
    const { app, words, status } = await stream();
    status.value = "timedOut";
    await wait();
    const bubble = log().lastElementChild!;
    expect(bubble.textContent).toBe(
      "Assistant said The assistant did not reply in time.",
    );
    words.value = "Yes, by";
    await wait();
    expect(bubble.textContent).toBe("Assistant said Yes, by");
    app.unmount();
  });
});

describe("a template ref on KozmosAIMessageList", () => {
  it("has the log as its element, React's ref", async () => {
    const list = ref<{ $el: Element } | null>(null);
    const app = createApp({
      setup: () => () =>
        h(KozmosAIMessageList, { ref: list, class: "h-64" }, () => "A turn"),
    });
    app.mount(document.body.appendChild(document.createElement("div")));
    await wait();
    expect(list.value!.$el).toBe(log());
    app.unmount();
    let element: Element | null = null;
    await mountIn(
      "React",
      {
        react: () =>
          e(
            KozmosReact.AIMessageList,
            { ref: (node: Element | null) => void (element ??= node) } as never,
            "A turn",
          ),
        vue: () => [],
      },
      {},
    );
    expect(element).toBe(log());
  });
});
