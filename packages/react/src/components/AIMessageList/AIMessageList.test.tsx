import type { ReactElement } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AIMessage } from "../AIMessage";
import { UserMessage } from "../UserMessage";
import { AIMessageList } from "./AIMessageList";

describe("AIMessageList", () => {
  it("announces the thread politely, as a log", () => {
    // Story 5 AC2 and Story 10: turns arrive over time and must be heard
    // without taking the visitor's place. Assertive would interrupt.
    render(<AIMessageList>a turn</AIMessageList>);
    const log = screen.getByRole("log");
    expect(log).toHaveAttribute("aria-live", "polite");
    expect(log).toHaveAccessibleName("Assistant conversation");
  });

  it("lets a product quiet the thread while the assistant speaks aloud", () => {
    // Decision 22: in a spoken conversation the thread's turns are what the
    // assistant is already saying, and a screen reader reading them too talks
    // over it. AICompanionPanel's docs tell a product to pass
    // aria-live="off" while the conversation is live; this keeps that
    // working. It passes on the code it was written against: a pin, not a
    // fix.
    const { rerender } = render(
      <AIMessageList aria-live="off">a turn</AIMessageList>,
    );
    const log = screen.getByRole("log");
    expect(log).toHaveAttribute("aria-live", "off");
    rerender(<AIMessageList aria-live="polite">a turn</AIMessageList>);
    expect(log).toHaveAttribute("aria-live", "polite");
  });
});

// Decision 259: the thread follows its growth only while the reader is at
// its end, within 16px of the bottom; a reader who scrolled up, by any
// amount, keeps their place until they scroll back down. jsdom lays nothing out,
// so the thread's box is this one: how tall its turns are, the window onto
// them, and how far it is scrolled, clamped as a browser clamps it.
describe("AIMessageList keeps the reader's place (decision 259)", () => {
  const box = { content: 0, window: 0, top: 0 };
  let resized: Array<() => void> = [];
  const isThread = (element: Element) => element.getAttribute("role") === "log";
  const end = () => Math.max(0, box.content - box.window);

  beforeEach(() => {
    Object.assign(box, { content: 1000, window: 400, top: 0 });
    resized = [];
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(
      function (this: Element) {
        return isThread(this) ? box.content : 0;
      },
    );
    vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(
      function (this: Element) {
        return isThread(this) ? box.window : 0;
      },
    );
    vi.spyOn(Element.prototype, "scrollTop", "get").mockImplementation(
      function (this: Element) {
        return isThread(this) ? box.top : 0;
      },
    );
    vi.spyOn(Element.prototype, "scrollTop", "set").mockImplementation(
      function (this: Element, value: number) {
        if (isThread(this)) box.top = Math.min(Math.max(0, value), end());
      },
    );
    // Where a visitor's message is (decision 262): `data-at`, its offset in
    // the thread's content, less how far the thread has scrolled. The
    // thread's own box is at the top of the page.
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        const at = this.getAttribute("data-at");
        const top = at === null ? 0 : Number(at) - box.top;
        return {
          top,
          bottom: top,
          left: 0,
          right: 0,
          x: 0,
          y: top,
          width: 0,
          height: 0,
          toJSON: () => ({}),
        } as DOMRect;
      },
    );
    // The thread's own box, as a ResizeObserver reports it.
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private readonly callback: () => void) {}
        observe() {
          resized.push(this.callback);
        }
        unobserve() {}
        disconnect() {
          resized = resized.filter((callback) => callback !== this.callback);
        }
      },
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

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

  function Thread({
    turns,
    followLatest,
  }: {
    turns: Turn[];
    followLatest?: boolean;
  }) {
    return (
      <AIMessageList followLatest={followLatest}>
        {turns.map((turn) =>
          turn.who === "visitor" ? (
            <UserMessage data-at={turn.at} key={turn.key}>
              {turn.words}
            </UserMessage>
          ) : (
            <AIMessage key={turn.key} status="streaming">
              {turn.words}
            </AIMessage>
          ),
        )}
      </AIMessageList>
    );
  }

  // The assistant's turns only: decision 259's tests follow with no
  // visitor's message in view, which decision 262 would hold at the top.
  const first = [reply("Hello"), reply("The lift is"), reply("Here")];

  /** The thread changes, as React commits it, and its observers run. */
  async function grow(
    rerender: (ui: ReactElement) => void,
    ui: ReactElement,
    content: number,
  ) {
    box.content = content;
    await act(async () => {
      rerender(ui);
      await Promise.resolve();
    });
  }

  /** The reader scrolls, as a browser reports it. */
  function scrollTo(top: number) {
    box.top = top;
    fireEvent.scroll(screen.getByRole("log"));
  }

  /** The thread's box changes size: a product resizing its panel. */
  function resize(window: number) {
    box.window = window;
    box.top = Math.min(box.top, end());
    act(() => resized.forEach((callback) => callback()));
  }

  it("opens at its end", () => {
    render(<Thread turns={first} />);
    expect(box.top).toBe(600);
  });

  it("at the end, follows a new turn and a reply that grows, even by more than 16 at once", async () => {
    const { rerender } = render(<Thread turns={first} />);
    expect(box.top).toBe(600);

    const more = [...first, reply("Boots")];
    await grow(rerender, <Thread turns={more} />, 1100);
    expect(box.top, "a new turn").toBe(700);

    // 400 more at once: after it, the reader is 400 from the end. They were
    // at it before it, and that is what counts.
    const longer = [
      ...first,
      reply("Boots", "Boots is on Level 1, ".repeat(9)),
    ];
    await grow(rerender, <Thread turns={longer} />, 1500);
    expect(box.top, "a reply that grew by 400").toBe(1100);
  });

  it("leaves a reader who scrolled up exactly where they are, as turns arrive and a reply grows", async () => {
    const { rerender } = render(<Thread turns={first} />);
    scrollTo(200);

    const more = [...first, reply("Boots")];
    await grow(rerender, <Thread turns={more} />, 1100);
    expect(box.top, "a new turn").toBe(200);

    const longer = [...first, reply("Boots", "Boots is on Level 1.")];
    await grow(rerender, <Thread turns={longer} />, 1180);
    expect(box.top, "a reply that grew").toBe(200);
  });

  it("counts within 16 of the bottom as the end, so scrolling back resumes following", async () => {
    const { rerender } = render(<Thread turns={first} />);
    scrollTo(100);
    let turns = [...first, reply("A")];
    await grow(rerender, <Thread turns={turns} />, 1100);
    expect(box.top, "scrolled up").toBe(100);

    // 17 short of the end is not the end.
    scrollTo(end() - 17);
    turns = [...turns, reply("B")];
    await grow(rerender, <Thread turns={turns} />, 1200);
    expect(box.top, "17 from the end").toBe(683);

    // 16 short is: the thread's own bottom padding, the last turn in view.
    scrollTo(end() - 16);
    turns = [...turns, reply("C")];
    await grow(rerender, <Thread turns={turns} />, 1300);
    expect(box.top, "16 from the end").toBe(900);

    turns = [...turns, reply("D")];
    await grow(rerender, <Thread turns={turns} />, 1400);
    expect(box.top, "and on from there").toBe(1000);
  });

  it("stays at the end when its box shrinks there, and keeps a scrolled-up reader's place", () => {
    render(<Thread turns={first} />);
    expect(box.top).toBe(600);
    // A product's panel loses 150.
    resize(250);
    expect(box.top, "at the end").toBe(750);

    scrollTo(100);
    resize(200);
    expect(box.top, "scrolled up").toBe(100);
  });

  it("follows without a ResizeObserver", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const { rerender } = render(<Thread turns={first} />);
    expect(box.top).toBe(600);
    await grow(rerender, <Thread turns={[...first, reply("B")]} />, 1100);
    expect(box.top).toBe(700);
  });

  it("opens at its end without a MutationObserver", () => {
    vi.stubGlobal("MutationObserver", undefined);
    render(<Thread turns={first} />);
    expect(box.top).toBe(600);
  });

  // Review round 1, fix 2: leaving the end is any move up. A slow drag or a
  // trackpad's first few pixels up from the end is the reader leaving it,
  // not 16px of slack to be pulled back from.
  it("leaves a reader who moved up from the end by 5 where they are as the thread grows by 20", async () => {
    const { rerender } = render(<Thread turns={first} />);
    expect(box.top).toBe(600);
    scrollTo(595);
    await grow(rerender, <Thread turns={[...first, reply("B")]} />, 1020);
    expect(box.top, "moved up 5, then 20 more").toBe(595);
    // Back down within 16 of the end: they rejoin it.
    scrollTo(610);
    await grow(
      rerender,
      <Thread turns={[...first, reply("B", "Bee")]} />,
      1040,
    );
    expect(box.top, "back at the end").toBe(640);
  });

  it("leaves a reader who moved up before the scroll was reported, as growth lands first", async () => {
    const { rerender } = render(<Thread turns={first} />);
    // The reader's move and the growth reach the thread in one task: the
    // observer runs before the scroll event.
    box.top = 597;
    await grow(rerender, <Thread turns={[...first, reply("B")]} />, 1020);
    expect(box.top).toBe(597);
  });

  it("never scrolls with followLatest off: not as it opens, grows, shrinks, or the visitor sends", async () => {
    const { rerender } = render(<Thread turns={first} followLatest={false} />);
    expect(box.top, "as it opens").toBe(0);
    let turns = [...first, reply("A", "A long reply. ".repeat(20))];
    await grow(rerender, <Thread turns={turns} followLatest={false} />, 1400);
    expect(box.top, "as it grows").toBe(0);
    resize(200);
    expect(box.top, "as its window shrinks").toBe(0);
    turns = [...turns, visitor("Thanks", 1420)];
    await grow(rerender, <Thread turns={turns} followLatest={false} />, 1460);
    expect(box.top, "as the visitor sends").toBe(0);
  });

  // Answered by the owner, 17 Dec: a message the visitor sends brings the
  // thread to its end. UserMessage tells the thread it was added; nothing
  // else does, and no child is sniffed.
  it("brings a reader who scrolled up to the end when the visitor sends, then follows the reply", async () => {
    const { rerender } = render(<Thread turns={first} />);
    scrollTo(100);

    // A reply that is not the visitor's leaves them where they are.
    let turns = [...first, reply("Also")];
    await grow(rerender, <Thread turns={turns} />, 1100);
    expect(box.top, "an assistant turn").toBe(100);

    turns = [...turns, visitor("Is it step free?", 1100)];
    await grow(rerender, <Thread turns={turns} />, 1160);
    expect(box.top, "the visitor's own message").toBe(760);

    turns = [...turns, reply("Yes")];
    await grow(rerender, <Thread turns={turns} />, 1240);
    expect(box.top, "the reply after it").toBe(840);
    turns = [
      ...turns.slice(0, -1),
      reply("Yes", "Yes, by the north entrance."),
    ];
    await grow(rerender, <Thread turns={turns} />, 1300);
    expect(box.top, "the reply growing").toBe(900);
  });

  it("is never pulled to the end by a visitor's message it already holds: not by scrolling past it, nor by a render of the same turns", async () => {
    const turns = [
      visitor("Where is the lift?", 16),
      reply("Beside gate 12."),
      visitor("Is it step free?", 500),
      reply("Yes."),
    ];
    const { rerender } = render(<Thread turns={turns} />);
    for (const top of [400, 250, 80, 0, 120]) {
      scrollTo(top);
      expect(box.top, `scrolled to ${top}`).toBe(top);
    }
    // The parent renders again with the same keyed turns, in a fresh array:
    // no turn is added, so no visitor's message says it was.
    await act(async () => {
      rerender(<Thread turns={[...turns]} />);
      await Promise.resolve();
    });
    expect(box.top, "after the same turns again").toBe(120);
  });
  // Decision 262 (closes GAP-064): following never moves the visitor's
  // latest message from in view to above the top, less the thread's top
  // padding, 16. The window is 400; the question is sent at 1100, its top.
  describe("a sent question is read from the top (decision 262)", () => {
    async function sendAt(
      rerender: (ui: ReactElement) => void,
      content: number,
    ) {
      const turns = [...first, visitor("Is it step free?", 1100)];
      await grow(rerender, <Thread turns={turns} />, content);
      return turns;
    }

    it("follows a long reply until the question reaches the top, then stops, with no spacer", async () => {
      const { rerender } = render(<Thread turns={first} />);
      scrollTo(100);
      let turns = await sendAt(rerender, 1160);
      expect(box.top, "the send brings the end").toBe(760);

      const growTo = async (content: number, words: string) => {
        turns = [...turns.slice(0, 4), reply("Yes", words)];
        await grow(rerender, <Thread turns={turns} />, content);
      };
      await growTo(1240, "Yes,");
      expect(box.top, "a short reply follows").toBe(840);
      await growTo(1480, "Yes, by the north entrance.");
      expect(box.top, "the question 20 below the top").toBe(1080);
      // The end is at 1200 now: following would put the question 100 above
      // the top. It stops with the question 16 below it.
      await growTo(1600, "Yes, by the north entrance. ".repeat(3));
      expect(box.top, "the question at the top").toBe(1084);
      // The reader is 116 from the end: no longer at it (decision 259).
      await growTo(1900, "Yes, by the north entrance. ".repeat(6));
      expect(box.top, "the rest grows below the fold").toBe(1084);
      // No blank spacer: the thread holds the turns and nothing else.
      expect(screen.getByRole("log").children).toHaveLength(turns.length);
    });

    it("stops at once when a long reply arrives whole", async () => {
      const { rerender } = render(<Thread turns={first} />);
      const turns = await sendAt(rerender, 1160);
      expect(box.top).toBe(760);
      await grow(
        rerender,
        <Thread
          turns={[...turns, reply("Yes", "A long reply. ".repeat(40))]}
        />,
        2000,
      );
      expect(box.top).toBe(1084);
    });

    it("follows as decision 259 does once the reader has scrolled the question above the top", async () => {
      const { rerender } = render(<Thread turns={first} />);
      let turns = await sendAt(rerender, 1160);
      turns = [...turns, reply("Yes", "A long reply. ".repeat(40))];
      await grow(rerender, <Thread turns={turns} />, 1600);
      expect(box.top, "stopped").toBe(1084);
      // The reader reads on, to the end: the question is above the top now.
      scrollTo(end());
      expect(box.top).toBe(1200);
      turns = [...turns, reply("More")];
      await grow(rerender, <Thread turns={turns} />, 1700);
      expect(box.top, "followed").toBe(1300);
    });

    it("never moves a question already nearer the top than 16, up or down", async () => {
      const { rerender } = render(<Thread turns={first} />);
      let turns = await sendAt(rerender, 1160);
      turns = [...turns, reply("Yes", "A long reply. ".repeat(40))];
      await grow(rerender, <Thread turns={turns} />, 1500);
      expect(box.top, "the end, 1100, puts the question at the very top").toBe(
        1084,
      );
      // The reader scrolls 10 down, at the end: the question is 6 below the
      // top, still in view.
      scrollTo(1094);
      turns = [...turns, reply("More")];
      await grow(rerender, <Thread turns={turns} />, 1520);
      expect(box.top).toBe(1094);
    });

    it("reads the latest question: a newer one sent moves the stop to it", async () => {
      const { rerender } = render(<Thread turns={first} />);
      let turns = await sendAt(rerender, 1160);
      turns = [...turns, reply("Yes", "A long reply. ".repeat(40))];
      await grow(rerender, <Thread turns={turns} />, 1600);
      expect(box.top).toBe(1084);
      turns = [...turns, visitor("Thanks", 1610)];
      await grow(rerender, <Thread turns={turns} />, 1660);
      expect(box.top, "the send").toBe(1260);
      turns = [...turns, reply("Welcome", "You're welcome. ".repeat(40))];
      await grow(rerender, <Thread turns={turns} />, 2200);
      expect(box.top, "stopped at the newer question").toBe(1594);
    });

    // Review round 1, fix 3: a send is held by decision 262 too.
    it("reads a question and its whole answer that arrive together from the question", async () => {
      const { rerender } = render(<Thread turns={first} />);
      expect(box.top).toBe(600);
      const turns = [
        ...first,
        visitor("Is it step free?", 1100),
        reply("Yes", "A long reply. ".repeat(40)),
      ];
      await grow(rerender, <Thread turns={turns} />, 2000);
      expect(box.top, "the question 16 below the top").toBe(1084);
    });

    it("lands a sent message taller than the window with its top 16 below the top", async () => {
      const { rerender } = render(<Thread turns={first} />);
      scrollTo(100);
      const turns = [...first, visitor("A long question. ".repeat(30), 1100)];
      await grow(rerender, <Thread turns={turns} />, 1700);
      expect(box.top).toBe(1084);
    });

    it("opens where a send would take it: a reopened long reply is read from its question", () => {
      const long = [
        reply("Hello"),
        visitor("Is it step free?", 300),
        reply("Yes", "A long reply. ".repeat(40)),
      ];
      const { unmount } = render(<Thread turns={long} />);
      expect(box.top, "opened mid-reply").toBe(284);
      unmount();
      box.top = 0;
      render(<Thread turns={long} />);
      expect(box.top, "reopened").toBe(284);
    });

    it("opens at its end when the reply after the visitor's message is short", () => {
      render(
        <Thread
          turns={[
            reply("Hello"),
            visitor("Is it step free?", 700),
            reply("Yes"),
          ]}
        />,
      );
      expect(box.top).toBe(600);
    });

    // Review round 1, fix 4: a box shrinking yields to decision 262.
    it("holds a question in view 16 below the top as the box shrinks under it", async () => {
      const { rerender } = render(<Thread turns={first} />);
      await sendAt(rerender, 1200);
      expect(box.top, "the send: the end, the question 300 down").toBe(800);
      resize(100);
      expect(box.top, "the question 16 below the top").toBe(1084);
    });

    // Review round 1, fix 5: only a message added below the turns is sent.
    it("is not sent by older history inserted above: a reader at the top stays there", async () => {
      const { rerender } = render(<Thread turns={first} />);
      const latest = visitor("Is it step free?", 1000);
      let turns = [...first, latest, reply("Yes")];
      await grow(rerender, <Thread turns={turns} />, 1100);
      expect(box.top, "the send").toBe(700);
      scrollTo(0);
      // 300 of older history above: the latest question moves down with it.
      turns = [
        visitor("Where is the pharmacy?", 16),
        reply("Before"),
        ...first,
        { ...latest, at: 1300 },
        reply("Yes"),
      ];
      await grow(rerender, <Thread turns={turns} />, 1400);
      expect(box.top).toBe(0);
    });

    it("is not sent by a message mounted again where it was, its key changed", async () => {
      const { rerender } = render(<Thread turns={first} />);
      const local = visitor("Is it step free?", 1000);
      const turns = [...first, local, reply("Yes")];
      await grow(rerender, <Thread turns={turns} />, 1100);
      expect(box.top, "the send").toBe(700);
      scrollTo(100);
      const rekeyed = [...first, { ...local, key: "server-1" }, reply("Yes")];
      await grow(rerender, <Thread turns={rekeyed} />, 1100);
      expect(box.top, "the same message, a new key").toBe(100);
    });

    it("holds the visitor's lowest message, not the one mounted last", async () => {
      const { rerender } = render(<Thread turns={first} />);
      const earlier = visitor("Where is the lift?", 1000);
      let turns = [...first, earlier, reply("Here")];
      await grow(rerender, <Thread turns={turns} />, 1100);
      turns = [...turns, visitor("Is it step free?", 1100)];
      await grow(rerender, <Thread turns={turns} />, 1160);
      expect(box.top, "the send").toBe(760);
      // The earlier message is mounted again, its key changed.
      turns = [
        ...first,
        { ...earlier, key: "server-1" },
        ...turns.slice(first.length + 1),
      ];
      await grow(rerender, <Thread turns={turns} />, 1160);
      expect(box.top, "not a send").toBe(760);
      turns = [...turns, reply("Yes", "A long reply. ".repeat(40))];
      await grow(rerender, <Thread turns={turns} />, 1600);
      expect(box.top, "held at the lowest question").toBe(1084);
    });

    it("moves nothing with followLatest off", async () => {
      const { rerender } = render(
        <Thread turns={first} followLatest={false} />,
      );
      scrollTo(100);
      const turns = [
        ...first,
        visitor("Is it step free?", 1100),
        reply("Yes", "A long reply. ".repeat(40)),
      ];
      await grow(rerender, <Thread turns={turns} followLatest={false} />, 1600);
      expect(box.top).toBe(100);
    });
  });
});
