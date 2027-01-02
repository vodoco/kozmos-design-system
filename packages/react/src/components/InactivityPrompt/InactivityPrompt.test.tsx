import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InactivityPrompt } from "./InactivityPrompt";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const wait = (seconds: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(seconds * 1000);
  });
const asked = () => screen.queryByRole("dialog");

describe("InactivityPrompt", () => {
  it("asks after a minute without a sign, and counts down to start over", async () => {
    const onStartOver = vi.fn();
    const onKeep = vi.fn();
    render(<InactivityPrompt onStartOver={onStartOver} onKeep={onKeep} />);
    await wait(59.9);
    expect(asked()).toBeNull();
    await wait(0.1);
    expect(asked()).toHaveAccessibleName("Still there?");
    expect(asked()).toHaveAccessibleDescription("Starting over in 20 seconds.");
    await wait(1);
    expect(asked()).toHaveTextContent("Starting over in 19 seconds.");
    await wait(18);
    expect(asked()).toHaveTextContent("Starting over in 1 second.");
    expect(onStartOver).not.toHaveBeenCalled();
    await wait(1);
    expect(onStartOver.mock.calls).toEqual([["timeout"]]);
    expect(onKeep).not.toHaveBeenCalled();
    expect(asked()).toBeNull();
    // The next person has as long.
    await wait(59);
    expect(asked()).toBeNull();
    await wait(1);
    expect(asked()).toHaveTextContent("Starting over in 20 seconds.");
  });

  it.each(["pointerDown", "pointerMove", "keyDown", "wheel"] as const)(
    "waits again from a %s anywhere, one the page keeps to itself too",
    async (sign) => {
      render(
        <>
          <InactivityPrompt onStartOver={() => {}} after={10} />
          <button
            ref={(button) =>
              button?.addEventListener(sign.toLowerCase(), (event) =>
                event.stopPropagation(),
              )
            }
          >
            Map
          </button>
        </>,
      );
      await wait(8);
      fireEvent[sign](screen.getByText("Map"));
      await wait(9.9);
      expect(asked()).toBeNull();
      await wait(0.1);
      expect(asked()).not.toBeNull();
    },
  );

  it("is answered by its button, which has the focus, and waits again", async () => {
    const onKeep = vi.fn();
    const onStartOver = vi.fn();
    render(
      <InactivityPrompt
        after={10}
        onKeep={onKeep}
        onStartOver={onStartOver}
        keepLabel="Keep this route"
      />,
    );
    await wait(15);
    const button = screen.getByRole("button", { name: "Keep this route" });
    expect(button).toHaveFocus();
    fireEvent.click(button);
    expect(onKeep).toHaveBeenCalledTimes(1);
    expect(asked()).toBeNull();
    await wait(9.9);
    expect(asked()).toBeNull();
    await wait(0.1);
    // The seconds start again too.
    expect(asked()).toHaveTextContent("Starting over in 20 seconds.");
    expect(onStartOver).not.toHaveBeenCalled();
  });

  it("is answered by Escape", async () => {
    const onKeep = vi.fn();
    render(
      <InactivityPrompt after={10} onKeep={onKeep} onStartOver={vi.fn()} />,
    );
    await wait(10);
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(onKeep).toHaveBeenCalledTimes(1);
    expect(asked()).toBeNull();
  });

  it("starts over at once when asked to, and says it was asked", async () => {
    const onKeep = vi.fn();
    const onStartOver = vi.fn();
    render(
      <InactivityPrompt after={10} onKeep={onKeep} onStartOver={onStartOver} />,
    );
    await wait(12);
    fireEvent.click(screen.getByRole("button", { name: "Start over" }));
    expect(onStartOver.mock.calls).toEqual([["pressed"]]);
    expect(onKeep).not.toHaveBeenCalled();
    expect(asked()).toBeNull();
    await wait(9);
    expect(onStartOver).toHaveBeenCalledTimes(1);
  });

  it("keeps counting while someone moves and does not answer", async () => {
    const onStartOver = vi.fn();
    render(<InactivityPrompt after={10} onStartOver={onStartOver} />);
    await wait(15);
    fireEvent.pointerMove(document.body);
    await wait(1);
    expect(asked()).toHaveTextContent("Starting over in 14 seconds.");
    await wait(14);
    expect(onStartOver).toHaveBeenCalledTimes(1);
  });

  it("does not ask where there is nothing to lose, and stops if that comes", async () => {
    const onStartOver = vi.fn();
    const drawn = (enabled: boolean) => (
      <InactivityPrompt
        after={10}
        enabled={enabled}
        onStartOver={onStartOver}
      />
    );
    const { rerender, unmount } = render(drawn(false));
    await wait(60);
    expect(asked()).toBeNull();
    rerender(drawn(true));
    await wait(10);
    expect(asked()).not.toBeNull();
    rerender(drawn(false));
    await wait(0);
    expect(asked()).toBeNull();
    await wait(60);
    rerender(drawn(true));
    await wait(9);
    expect(asked()).toBeNull();
    unmount();
    await wait(60);
    expect(onStartOver).not.toHaveBeenCalled();
  });

  it("calls what the app gives it now, and waits no longer for a new one", async () => {
    const calls: string[] = [];
    const drawn = (name: string) => (
      <InactivityPrompt after={10} onStartOver={() => calls.push(name)} />
    );
    const { rerender } = render(drawn("first"));
    await wait(25);
    rerender(drawn("second"));
    await wait(5);
    expect(calls).toEqual(["second"]);
  });

  it("is over at once when the page was asleep past its end", async () => {
    const onStartOver = vi.fn();
    render(<InactivityPrompt after={10} onStartOver={onStartOver} />);
    await wait(11);
    const now = performance.now();
    vi.spyOn(performance, "now").mockReturnValue(now + 3_600_000);
    await wait(1);
    expect(onStartOver.mock.calls).toEqual([["timeout"]]);
    vi.mocked(performance.now).mockRestore();
  });

  it("says it all in the page's language", async () => {
    render(
      <InactivityPrompt
        after={10}
        countdown={30}
        onStartOver={vi.fn()}
        title="Noch da?"
        description={(seconds) => `Neustart in ${seconds} Sekunden.`}
        keepLabel="Weiter"
        startOverLabel="Neu beginnen"
      />,
    );
    await wait(10);
    expect(asked()).toHaveAccessibleName("Noch da?");
    expect(asked()).toHaveAccessibleDescription("Neustart in 30 Sekunden.");
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Weiter", "Neu beginnen"]);
  });
});
