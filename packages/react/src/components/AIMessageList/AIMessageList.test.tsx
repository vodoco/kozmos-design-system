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
// its end, within 16px of the bottom, judged from where they were before the
// growth; a reader who scrolled up keeps their place. jsdom lays nothing out,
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

  type Turn = { key: string; who: "visitor" | "assistant"; words: string };
  const visitor = (key: string, words = key): Turn => ({
    key,
    who: "visitor",
    words,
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
            <UserMessage key={turn.key}>{turn.words}</UserMessage>
          ) : (
            <AIMessage key={turn.key} status="streaming">
              {turn.words}
            </AIMessage>
          ),
        )}
      </AIMessageList>
    );
  }

  const first = [reply("Hello"), visitor("Where is the lift?"), reply("Here")];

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

  /** The thread's window changes size: the keyboard, a panel resizing. */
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

  it("stays at the end when its window shrinks there, and keeps a scrolled-up reader's place", () => {
    render(<Thread turns={first} />);
    expect(box.top).toBe(600);
    // The on-screen keyboard opens under the input: 150 less window.
    resize(250);
    expect(box.top, "at the end").toBe(750);

    scrollTo(100);
    resize(200);
    expect(box.top, "scrolled up").toBe(100);
  });

  it("follows without a ResizeObserver, as without a MutationObserver it still opens at its end", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const { rerender } = render(<Thread turns={first} />);
    expect(box.top).toBe(600);
    await grow(rerender, <Thread turns={[...first, reply("B")]} />, 1100);
    expect(box.top).toBe(700);
  });

  it("never scrolls with followLatest off: not as it opens, grows, shrinks, or the visitor sends", async () => {
    const { rerender } = render(<Thread turns={first} followLatest={false} />);
    expect(box.top, "as it opens").toBe(0);
    let turns = [...first, reply("A", "A long reply. ".repeat(20))];
    await grow(rerender, <Thread turns={turns} followLatest={false} />, 1400);
    expect(box.top, "as it grows").toBe(0);
    resize(200);
    expect(box.top, "as its window shrinks").toBe(0);
    turns = [...turns, visitor("Thanks")];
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

    turns = [...turns, visitor("Is it step free?")];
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
      visitor("Where is the lift?"),
      reply("Beside gate 12."),
      visitor("Is it step free?"),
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
});
