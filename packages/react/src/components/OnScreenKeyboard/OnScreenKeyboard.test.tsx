import * as React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ON_SCREEN_KEYBOARD_ARABIC,
  ON_SCREEN_KEYBOARD_ENGLISH,
  ON_SCREEN_KEYBOARD_FRENCH,
  ON_SCREEN_KEYBOARD_GERMAN,
  ON_SCREEN_KEYBOARD_RUSSIAN,
  ON_SCREEN_KEYBOARD_SPANISH,
  ON_SCREEN_KEYBOARD_TURKISH,
  OnScreenKeyboard,
  type OnScreenKeyboardProps,
} from "./OnScreenKeyboard";
import { SearchBar } from "../SearchBar/SearchBar";

// Decision 354 (GAP-652). What it draws, the focus that stays in the field and
// two fingers are e2e/OnScreenKeyboard.spec.tsx's.

const key = (name: string) => screen.getByRole("button", { name });
/** A finger on a key: it types as it lands. */
const tap = (name: string) => {
  const on = key(name);
  fireEvent.pointerDown(on, { button: 0 });
  fireEvent.pointerUp(on, { button: 0 });
  fireEvent.click(on);
};

function Field({
  value: start = "",
  refuse,
  onKeyDown,
  onSubmit,
  textarea,
  input,
  ...props
}: Partial<OnScreenKeyboardProps> & {
  value?: string;
  refuse?: RegExp;
  onKeyDown?: React.KeyboardEventHandler;
  onSubmit?: () => void;
  textarea?: boolean;
  input?: React.InputHTMLAttributes<HTMLInputElement>;
}) {
  const field = React.useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [value, setValue] = React.useState(start);
  const shared = {
    ref: field,
    "aria-label": "Search",
    value,
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
      if (!refuse?.test(event.target.value)) setValue(event.target.value);
    },
    onKeyDown,
  };
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
    >
      {textarea ? <textarea {...shared} /> : <input {...shared} {...input} />}
      <OnScreenKeyboard target={field} {...props} />
    </form>
  );
}
const field = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "Search" });

afterEach(() => vi.useRealTimers());

describe("OnScreenKeyboard", () => {
  it("types at the caret, and over what is selected, as the app's own value", () => {
    render(<Field value="gte 4" />);
    field().setSelectionRange(1, 1);
    tap("a");
    expect(field()).toHaveValue("gate 4");
    expect(field().selectionStart).toBe(2);
    tap("Space");
    expect(field()).toHaveValue("ga te 4");
    field().setSelectionRange(0, 7);
    tap("l");
    expect(field()).toHaveValue("l");
  });

  it("deletes what is selected, else the character before the caret, whole", () => {
    render(<Field value="café 👍🏽a" />);
    tap("Delete");
    expect(field()).toHaveValue("café 👍🏽");
    field().setSelectionRange(0, 4);
    tap("Delete");
    expect(field()).toHaveValue(" 👍🏽");
    field().setSelectionRange(0, 0);
    tap("Delete");
    expect(field()).toHaveValue(" 👍🏽");
  });

  it("goes on deleting while Delete is held, and stops as it is let go", () => {
    vi.useFakeTimers();
    render(<Field value="departures" />);
    fireEvent.pointerDown(key("Delete"), { button: 0 });
    expect(field()).toHaveValue("departure");
    act(() => vi.advanceTimersByTime(499));
    expect(field()).toHaveValue("departure");
    act(() => vi.advanceTimersByTime(1 + 80 * 2));
    expect(field()).toHaveValue("depart");
    fireEvent.pointerUp(key("Delete"), { button: 0 });
    fireEvent.click(key("Delete"));
    act(() => vi.advanceTimersByTime(2000));
    expect(field()).toHaveValue("depart");
  });

  it("leaves a field that refuses, is full, disabled or read only as it is", () => {
    const { rerender } = render(<Field value="12" refuse={/[a-z]/} />);
    tap("a");
    expect(field()).toHaveValue("12");
    rerender(<Field key="full" value="12" input={{ maxLength: 2 }} />);
    tap("a");
    expect(field()).toHaveValue("12");
    tap("Delete");
    tap("a");
    expect(field()).toHaveValue("1a");
    rerender(<Field key="disabled" value="12" input={{ disabled: true }} />);
    tap("a");
    expect(field()).toHaveValue("12");
    rerender(<Field key="readOnly" value="12" input={{ readOnly: true }} />);
    tap("Delete");
    expect(field()).toHaveValue("12");
  });

  it("types in a field that keeps no caret at its end", () => {
    render(<Field input={{ type: "email" }} value="a" />);
    tap("b");
    tap("Numbers and signs");
    tap("@");
    expect(field()).toHaveValue("ab@");
    tap("Delete");
    expect(field()).toHaveValue("ab");
  });

  it("sends the form on Enter, unless the app's keydown prevents it", () => {
    const sent = vi.fn();
    const heard = vi.fn();
    const { rerender } = render(<Field onSubmit={sent} onKeyDown={heard} />);
    tap("Search");
    expect(heard.mock.calls.map(([event]) => event.key)).toEqual(["Enter"]);
    expect(sent).toHaveBeenCalledTimes(1);
    rerender(<Field onSubmit={sent} onKeyDown={(e) => e.preventDefault()} />);
    tap("Search");
    expect(sent).toHaveBeenCalledTimes(1);
  });

  it("goes to the next line of a text area on Enter", () => {
    const sent = vi.fn();
    render(
      <Field textarea value="ab" onSubmit={sent} enterLabel="Next line" />,
    );
    field().setSelectionRange(1, 1);
    tap("Next line");
    expect(field()).toHaveValue("a\nb");
    expect(sent).not.toHaveBeenCalled();
  });

  it("is SearchBar's keyboard: Enter is the search it reports", () => {
    const pressed = vi.fn();
    function Search() {
      const bar = React.useRef<HTMLInputElement>(null);
      const [query, setQuery] = React.useState("");
      return (
        <>
          <SearchBar
            ref={bar}
            value={query}
            onChange={setQuery}
            onKeyDown={(event) => pressed(event.key, query)}
          />
          <OnScreenKeyboard target={bar} />
        </>
      );
    }
    render(<Search />);
    for (const letter of "wc") tap(letter);
    expect(screen.getByRole("searchbox")).toHaveValue("wc");
    tap("Search");
    expect(pressed).toHaveBeenLastCalledWith("Enter", "wc");
  });

  it("turns to numbers and signs, and back, its key staying the same button", () => {
    render(<Field />);
    const turn = key("Numbers and signs");
    turn.focus();
    fireEvent.click(turn);
    expect(screen.queryByRole("button", { name: "q" })).toBeNull();
    tap("7");
    expect(field()).toHaveValue("7");
    expect(key("Letters")).toBe(turn);
    expect(turn).toHaveFocus();
    expect(turn).toHaveTextContent("ABC");
    fireEvent.click(turn);
    expect(key("q")).toBeInTheDocument();
  });

  it("goes through its alphabets, each named by the key before it", () => {
    const told = vi.fn();
    render(
      <Field
        layouts={[
          ON_SCREEN_KEYBOARD_ENGLISH,
          ON_SCREEN_KEYBOARD_TURKISH,
          ON_SCREEN_KEYBOARD_ARABIC,
        ]}
        defaultLayout="tr"
        onLayoutChange={told}
      />,
    );
    expect(key("ş")).toHaveAttribute("lang", "tr");
    tap("Keyboard language, next: العربية");
    tap("ش");
    expect(field()).toHaveValue("ش");
    tap("Keyboard language, next: English");
    expect(key("q")).toHaveAttribute("lang", "en");
    expect(told.mock.calls).toEqual([["ar"], ["en"]]);
  });

  it("shows the alphabet the app keeps until the app changes it", () => {
    const told = vi.fn();
    const layouts = [ON_SCREEN_KEYBOARD_ENGLISH, ON_SCREEN_KEYBOARD_GERMAN];
    const { rerender } = render(
      <Field layouts={layouts} layout="en" onLayoutChange={told} />,
    );
    tap("Keyboard language, next: Deutsch");
    expect(told).toHaveBeenCalledWith("de");
    expect(screen.queryByRole("button", { name: "ß" })).toBeNull();
    rerender(<Field layouts={layouts} layout="de" onLayoutChange={told} />);
    expect(key("ß")).toBeInTheDocument();
  });

  it("is one stop for Tab, and arrows go from key to key", () => {
    render(<Field />);
    const stops = () =>
      screen
        .getAllByRole("button")
        .filter((button) => button.tabIndex === 0)
        .map((button) => button.textContent || button.ariaLabel);
    expect(stops()).toEqual(["q"]);
    act(() => key("q").focus());
    const arrow = (name: string) =>
      fireEvent.keyDown(document.activeElement!, { key: name });
    arrow("ArrowRight");
    expect(key("w")).toHaveFocus();
    expect(stops()).toEqual(["w"]);
    arrow("End");
    expect(key("p")).toHaveFocus();
    arrow("ArrowRight");
    expect(key("p")).toHaveFocus();
    arrow("Home");
    expect(key("q")).toHaveFocus();
    fireEvent.click(key("q"));
    expect(field()).toHaveValue("q");
  });

  it("draws each alphabet whole, no letter twice", () => {
    const letters = ({ rows }: { rows: readonly string[] }) =>
      rows.join(" ").split(" ");
    for (const [layout, needs] of [
      [ON_SCREEN_KEYBOARD_ENGLISH, "abcdefghijklmnopqrstuvwxyz"],
      [ON_SCREEN_KEYBOARD_GERMAN, "abcdefghijklmnopqrstuvwxyzäöüß"],
      [ON_SCREEN_KEYBOARD_FRENCH, "abcdefghijklmnopqrstuvwxyzéèà"],
      [ON_SCREEN_KEYBOARD_SPANISH, "abcdefghijklmnopqrstuvwxyzñ"],
      [ON_SCREEN_KEYBOARD_TURKISH, "abcçdefgğhıijklmnoöpqrsştuüvwxyz"],
      [ON_SCREEN_KEYBOARD_RUSSIAN, "абвгдежзийклмнопрстуфхцчшщъыьэюя"],
      [ON_SCREEN_KEYBOARD_ARABIC, "ابتثجحخدذرزسشصضطظعغفقكلمنهويءئؤةى"],
    ] as const) {
      const drawn = letters(layout);
      expect(drawn.sort(), layout.id).toEqual([...needs].sort());
    }
  });
});
