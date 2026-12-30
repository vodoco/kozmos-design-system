import "@testing-library/jest-dom/vitest";
import * as React from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Combobox } from "./Combobox";

const options = [
  { value: "overview", label: "Overview" },
  { value: "details", label: "Details" },
  { value: "activity", label: "Activity" },
];

// The host's layout effect reads the DOM of each commit it makes, after React
// has written it and before any effect of the field's own can correct it.
const useCommitEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;
const strictModes = [
  ["outside StrictMode", undefined],
  ["under StrictMode", React.StrictMode],
] as const;

describe("Combobox: a prop change shows in the commit it arrives in", () => {
  describe.each(strictModes)("%s", (_, wrapper) => {
    it("shows the chosen option's label in the commit that chooses or renames it", () => {
      const commits: { value: string; label?: string; shown?: string }[] = [];
      function Host({
        list = options,
        value,
      }: {
        list?: typeof options;
        value: string;
      }) {
        const input = React.useRef<HTMLInputElement>(null);
        useCommitEffect(() => {
          commits.push({
            value,
            label: list.find((option) => option.value === value)?.label ?? "",
            shown: input.current?.value,
          });
        });
        return <Combobox ref={input} options={list} value={value} />;
      }
      const { rerender } = render(<Host value="overview" />, { wrapper });
      rerender(<Host value="details" />);
      rerender(
        <Host
          list={options.map((option) =>
            option.value === "details"
              ? { ...option, label: "Details (renamed)" }
              : option,
          )}
          value="details"
        />,
      );
      rerender(<Host value="" />);

      expect(commits.map(({ value }) => value)).toEqual(
        expect.arrayContaining(["overview", "details", ""]),
      );
      expect(commits.map(({ label }) => label)).toContain("Details (renamed)");
      for (const commit of commits)
        expect(commit.shown, `the commit for "${commit.value}"`).toBe(
          commit.label,
        );
    });

    it("writes no label into its own text while the product holds inputValue, nor when it lets go", () => {
      // A choice made while the product holds the text is not copied into
      // the field's own text: letting go after `value` has moved shows the
      // field's own text, not the new choice's label.
      const { rerender } = render(
        <Combobox options={options} value="overview" inputValue="Overview" />,
        { wrapper },
      );
      const input = screen.getByRole("combobox");
      rerender(
        <Combobox options={options} value="details" inputValue="Overview" />,
      );
      expect(input).toHaveValue("Overview");
      rerender(<Combobox options={options} value="details" />);
      expect(input).toHaveValue("Overview");
    });

    it.each(["disabled", "readOnly"] as const)(
      "draws no popup in the commit that makes it %s",
      async (lock) => {
        const user = userEvent.setup();
        const commits: { popup: boolean; expanded: string | null }[] = [];
        function Host({ locked }: { locked: boolean }) {
          const input = React.useRef<HTMLInputElement>(null);
          useCommitEffect(() => {
            commits.push({
              popup: document.querySelector("[data-combobox-popup]") !== null,
              expanded: input.current?.getAttribute("aria-expanded") ?? null,
            });
          });
          return (
            <Combobox
              ref={input}
              label="View"
              options={options}
              {...{ [lock]: locked }}
            />
          );
        }
        const { rerender } = render(<Host locked={false} />, { wrapper });
        await user.click(screen.getByRole("combobox", { name: "View" }));
        expect(screen.getByRole("listbox")).toBeVisible();

        commits.length = 0;
        rerender(<Host locked />);
        expect(commits.length).toBeGreaterThan(0);
        for (const commit of commits)
          expect(commit).toEqual({ popup: false, expanded: "false" });
        expect(screen.queryByRole("listbox")).toBeNull();
      },
    );

    it.each(["disabled", "readOnly"] as const)(
      "stays closed when it is no longer %s, until the visitor opens it",
      async (lock) => {
        const user = userEvent.setup();
        const Host = ({ locked }: { locked: boolean }) => (
          <Combobox label="View" options={options} {...{ [lock]: locked }} />
        );
        const { rerender } = render(<Host locked={false} />, { wrapper });
        const input = screen.getByRole("combobox", { name: "View" });
        await user.click(input);
        expect(screen.getByRole("listbox")).toBeVisible();

        rerender(<Host locked />);
        rerender(<Host locked={false} />);
        expect(input).toHaveAttribute("aria-expanded", "false");
        expect(screen.queryByRole("listbox")).toBeNull();

        await user.click(screen.getByRole("button", { name: "Open options" }));
        expect(screen.getByRole("listbox")).toBeVisible();
      },
    );
  });
});

describe("Combobox: the visitor's typed text is kept (GAP-232)", () => {
  // Replaces the field's whole text, as a visitor who selects it and types.
  const replacing = (input: HTMLInputElement) => ({
    initialSelectionStart: 0,
    initialSelectionEnd: input.value.length,
  });

  describe.each(strictModes)("%s", (_, wrapper) => {
    it("keeps every character typed while an async search drops the chosen option", async () => {
      const user = userEvent.setup();
      // A server search: each query brings only the options that match it,
      // so the chosen "Overview" leaves `options` as "Act" is typed.
      function AsyncSearch() {
        const [list, setList] = React.useState(options);
        return (
          <Combobox
            label="View"
            options={list}
            defaultValue="overview"
            filterOption={() => true}
            onInputValueChange={(query) =>
              setList(
                options.filter((option) =>
                  option.label.toLowerCase().includes(query.toLowerCase()),
                ),
              )
            }
          />
        );
      }
      render(<AsyncSearch />, { wrapper });
      const input = screen.getByRole<HTMLInputElement>("combobox", {
        name: "View",
      });
      expect(input).toHaveValue("Overview");

      await user.type(input, "Act", replacing(input));
      expect(input).toHaveValue("Act");
      expect(
        screen.getAllByRole("option").map((option) => option.textContent),
      ).toEqual(["Activity"]);
    });

    it("keeps every character typed when the product clears value in onInputValueChange", async () => {
      const user = userEvent.setup();
      const changes: string[] = [];
      // "Typing clears the choice": the text no longer names the option.
      function ClearsOnType() {
        const [value, setValue] = React.useState("overview");
        return (
          <Combobox
            label="View"
            options={options}
            value={value}
            onValueChange={setValue}
            onInputValueChange={(text) => {
              changes.push(text);
              setValue("");
            }}
          />
        );
      }
      render(<ClearsOnType />, { wrapper });
      const input = screen.getByRole<HTMLInputElement>("combobox", {
        name: "View",
      });
      expect(input).toHaveValue("Overview");

      await user.type(input, "Det", replacing(input));
      expect(input).toHaveValue("Det");
      expect(changes).toEqual(["D", "De", "Det"]);

      // A choice made after typing still shows its label.
      await user.click(screen.getByRole("option", { name: "Details" }));
      expect(input).toHaveValue("Details");
    });

    it("shows a new value's label when the host sets it, even over typed text", async () => {
      const user = userEvent.setup();
      const { rerender } = render(
        <Combobox label="View" options={options} value="overview" />,
        { wrapper },
      );
      const input = screen.getByRole<HTMLInputElement>("combobox", {
        name: "View",
      });
      await user.type(input, "Ac", replacing(input));
      expect(input).toHaveValue("Ac");

      rerender(<Combobox label="View" options={options} value="details" />);
      expect(input).toHaveValue("Details");
    });

    it("keeps typed text when the chosen option is renamed, and follows a rename while it shows the label", async () => {
      const user = userEvent.setup();
      const renamed = (label: string) =>
        options.map((option) =>
          option.value === "overview" ? { ...option, label } : option,
        );
      const { rerender } = render(
        <Combobox label="View" options={options} defaultValue="overview" />,
        { wrapper },
      );
      const input = screen.getByRole<HTMLInputElement>("combobox", {
        name: "View",
      });
      rerender(
        <Combobox
          label="View"
          options={renamed("Summary")}
          defaultValue="overview"
        />,
      );
      expect(input).toHaveValue("Summary");

      await user.type(input, "Su", replacing(input));
      rerender(
        <Combobox
          label="View"
          options={renamed("Synopsis")}
          defaultValue="overview"
        />,
      );
      expect(input).toHaveValue("Su");
    });

    it("keeps nothing typed when an async search brings the chosen option back after the visitor erased their text", async () => {
      const user = userEvent.setup();
      function AsyncSearch() {
        const [list, setList] = React.useState(options);
        return (
          <Combobox
            label="View"
            options={list}
            defaultValue="overview"
            filterOption={() => true}
            onInputValueChange={(query) =>
              setList(
                options.filter((option) =>
                  option.label.toLowerCase().includes(query.toLowerCase()),
                ),
              )
            }
          />
        );
      }
      render(<AsyncSearch />, { wrapper });
      const input = screen.getByRole<HTMLInputElement>("combobox", {
        name: "View",
      });
      await user.type(input, "x", replacing(input));
      expect(input).toHaveValue("x");
      // Erased, the query is empty and the search brings "Overview" back.
      await user.type(input, "{Backspace}");
      expect(screen.getByRole("option", { name: "Overview" })).toBeVisible();
      expect(input).toHaveValue("");
    });

    it("empties the label it kept when the host clears the choice later", () => {
      const { rerender } = render(
        <Combobox label="View" options={options} value="overview" />,
        { wrapper },
      );
      const input = screen.getByRole("combobox", { name: "View" });
      rerender(
        <Combobox label="View" options={options.slice(1)} value="overview" />,
      );
      expect(input).toHaveValue("Overview");
      // A later render, as a dependent field reset by the product.
      rerender(<Combobox label="View" options={options.slice(1)} value="" />);
      expect(input).toHaveValue("");
    });

    it.each([
      ["value", { value: "details" }],
      ["defaultValue", { defaultValue: "details" }],
    ] as const)(
      "shows the label when options arrive after %s",
      (_name, choice) => {
        const { rerender } = render(
          <Combobox label="View" options={[]} {...choice} />,
          { wrapper },
        );
        const input = screen.getByRole("combobox", { name: "View" });
        expect(input).toHaveValue("");
        rerender(<Combobox label="View" options={options} {...choice} />);
        expect(input).toHaveValue("Details");
      },
    );

    it("follows a rename again once the visitor chooses the same option they typed over", async () => {
      const user = userEvent.setup();
      const renamed = options.map((option) =>
        option.value === "overview" ? { ...option, label: "Summary" } : option,
      );
      const { rerender } = render(
        <Combobox label="View" options={options} defaultValue="overview" />,
        { wrapper },
      );
      const input = screen.getByRole<HTMLInputElement>("combobox", {
        name: "View",
      });
      await user.type(input, "Ov", replacing(input));
      await user.click(screen.getByRole("option", { name: "Overview" }));
      expect(input).toHaveValue("Overview");
      rerender(
        <Combobox label="View" options={renamed} defaultValue="overview" />,
      );
      expect(input).toHaveValue("Summary");
    });

    it("keeps a defaultInputValue draft when options arrive after the first render", () => {
      const { rerender } = render(
        <Combobox
          label="View"
          options={[]}
          defaultValue="overview"
          defaultInputValue="Ov"
        />,
        { wrapper },
      );
      const input = screen.getByRole("combobox", { name: "View" });
      rerender(
        <Combobox
          label="View"
          options={options}
          defaultValue="overview"
          defaultInputValue="Ov"
        />,
      );
      expect(input).toHaveValue("Ov");
    });

    it('shows a late label when defaultInputValue is "", which is no draft', () => {
      const { rerender } = render(
        <Combobox
          label="View"
          options={[]}
          value="overview"
          defaultInputValue=""
        />,
        { wrapper },
      );
      const input = screen.getByRole("combobox", { name: "View" });
      expect(input).toHaveValue("");
      rerender(
        <Combobox
          label="View"
          options={options}
          value="overview"
          defaultInputValue=""
        />,
      );
      expect(input).toHaveValue("Overview");
    });

    it("follows a rename after the product lets go of inputValue it held while the visitor typed", async () => {
      const user = userEvent.setup();
      function Host({ held, list }: { held: boolean; list: typeof options }) {
        const [text, setText] = React.useState("Overview");
        return (
          <Combobox
            label="View"
            options={list}
            value="overview"
            inputValue={held ? text : undefined}
            onInputValueChange={setText}
          />
        );
      }
      const { rerender } = render(<Host held list={options} />, { wrapper });
      const input = screen.getByRole<HTMLInputElement>("combobox", {
        name: "View",
      });
      await user.type(input, "Ov", replacing(input));
      expect(input).toHaveValue("Ov");
      rerender(<Host held={false} list={options} />);
      expect(input).toHaveValue("Overview");
      rerender(
        <Host
          held={false}
          list={options.map((option) =>
            option.value === "overview"
              ? { ...option, label: "Summary" }
              : option,
          )}
        />,
      );
      expect(input).toHaveValue("Summary");
    });

    it("shows a late label for a value the host sets after the visitor typed and pressed Clear", async () => {
      const user = userEvent.setup();
      const later = [...options, { value: "later", label: "Later" }];
      const { rerender } = render(
        <Combobox label="View" options={options} value="overview" />,
        { wrapper },
      );
      const input = screen.getByRole<HTMLInputElement>("combobox", {
        name: "View",
      });
      await user.type(input, "Ov", replacing(input));
      await user.click(screen.getByRole("button", { name: "Clear selection" }));
      expect(input).toHaveValue("");
      rerender(<Combobox label="View" options={options} value="" />);
      // The host chooses before its options hold the choice.
      rerender(<Combobox label="View" options={options} value="later" />);
      rerender(<Combobox label="View" options={later} value="later" />);
      expect(input).toHaveValue("Later");
    });

    it("keeps the chosen label shown when its option leaves options, the choice unchanged", () => {
      const { rerender } = render(
        <Combobox label="View" options={options} value="overview" />,
        { wrapper },
      );
      const input = screen.getByRole("combobox", { name: "View" });
      rerender(
        <Combobox label="View" options={options.slice(1)} value="overview" />,
      );
      expect(input).toHaveValue("Overview");
    });
  });
});

// What `aria-activedescendant` names in a commit, read by a Profiler as React
// commits it: every commit, the field's own included, not just the last.
function activeOptionNow() {
  const id = document
    .querySelector('[role="combobox"]')
    ?.getAttribute("aria-activedescendant");
  if (!id) return null;
  const option = document.getElementById(id);
  if (!option) return `undrawn ${id}`;
  const disabled = option.getAttribute("aria-disabled") === "true";
  return `${option.textContent?.trim()}${disabled ? " (disabled)" : ""}`;
}

// The text of a chosen option is its name, not a search: it hid every other
// choice, so a visitor had to empty the field to change their mind.
describe("Combobox: a chosen option's text searches for nothing (GAP-588)", () => {
  const all = ["Overview", "Details", "Activity"];
  const field = () => screen.getByRole("combobox") as HTMLInputElement;
  const drawn = () =>
    screen.queryAllByRole("option").map((option) => option.textContent);
  const active = () =>
    document.getElementById(field().getAttribute("aria-activedescendant") ?? "")
      ?.textContent;
  const marked = () =>
    screen
      .queryAllByRole("option", { selected: true })
      .map((option) => option.textContent);

  it("opened by a click, shows every option, the chosen one marked and active; the first letter typed filters", async () => {
    const user = userEvent.setup();
    render(<Combobox label="View" options={options} defaultValue="activity" />);
    await user.click(field());
    expect(drawn()).toEqual(all);
    expect(marked()).toEqual(["Activity"]);
    expect(active()).toBe("Activity");
    await user.keyboard("{ArrowUp}");
    expect(active()).toBe("Details");
    // The letter takes the place of the text, as after a Tab into the field.
    await user.keyboard("o");
    expect(drawn()).toEqual(["Overview"]);
    expect(active()).toBe("Overview");
    await user.keyboard("{Enter}");
    expect(field()).toHaveValue("Overview");
  });

  it.each(["{ArrowDown}", "{ArrowUp}"])(
    "opened by %s, shows every option and starts on the chosen one",
    async (key) => {
      const user = userEvent.setup();
      render(
        <Combobox label="View" options={options} defaultValue="details" />,
      );
      await user.tab();
      await user.keyboard("{Escape}");
      expect(drawn()).toEqual([]);
      await user.keyboard(key);
      expect(drawn()).toEqual(all);
      expect(active()).toBe("Details");
      await user.keyboard("{ArrowDown}");
      expect(active()).toBe("Activity");
    },
  );

  it("opened by typing, or again on what was typed, filters by it", async () => {
    const user = userEvent.setup();
    render(<Combobox label="View" options={options} defaultValue="activity" />);
    await user.tab();
    await user.keyboard("{Escape}");
    await user.keyboard("det");
    expect(drawn()).toEqual(["Details"]);
    await user.keyboard("{Escape}{ArrowDown}");
    expect(drawn()).toEqual(["Details"]);
    // Typed in full, the chosen option's name is a search too, until the
    // list closes on it.
    await user.clear(field());
    await user.keyboard("Activity");
    expect(drawn()).toEqual(["Activity"]);
    await user.keyboard("{Escape}{ArrowDown}");
    expect(drawn()).toEqual(all);
  });

  it("asks the product's filterOption for no text until some is typed", async () => {
    const user = userEvent.setup();
    const asked: string[] = [];
    render(
      <Combobox
        label="View"
        options={options}
        defaultValue="details"
        filterOption={(option, text) => {
          asked.push(text);
          return option.label.startsWith(text);
        }}
      />,
    );
    await user.tab();
    expect(drawn()).toEqual(all);
    expect(new Set(asked)).toEqual(new Set([""]));
    await user.keyboard("A");
    expect(drawn()).toEqual(["Activity"]);
    expect(asked.at(-1)).toBe("A");
  });

  it("keeps commands after every option, none of them active", async () => {
    const user = userEvent.setup();
    render(
      <Combobox
        label="View"
        options={options}
        defaultValue="details"
        popupActions={[{ id: "new", label: "New view", onAction: () => {} }]}
      />,
    );
    await user.click(field());
    expect(drawn()).toEqual([...all, "New view"]);
    expect(active()).toBe("Details");
  });

  it("marks a chosen option that is disabled, and starts on the next that is not", async () => {
    const user = userEvent.setup();
    const list = options.map((option) => ({
      ...option,
      disabled: option.value === "details",
    }));
    const { unmount } = render(
      <Combobox label="View" options={list} defaultValue="details" />,
    );
    await user.click(field());
    expect(drawn()).toEqual(all);
    expect(marked()).toEqual(["Details"]);
    expect(active()).toBe("Activity");
    unmount();
    render(
      <Combobox
        label="View"
        options={list.slice(0, 2)}
        defaultValue="details"
      />,
    );
    await user.click(field());
    expect(active()).toBe("Overview");
  });

  it("shows every option for a value that is not one of them", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <Combobox label="View" options={options} defaultValue="gone" />,
    );
    await user.click(field());
    expect(drawn()).toEqual(all);
    expect(marked()).toEqual([]);
    expect(active()).toBe("Overview");
    unmount();
    // The product holds the text too, of an option it no longer lists.
    render(
      <Combobox
        label="View"
        options={options}
        value="gone"
        inputValue="Gone"
      />,
    );
    await user.click(field());
    expect(drawn()).toEqual(all);
  });

  it("shows every option when the product holds the value and the text", async () => {
    const user = userEvent.setup();
    function Host() {
      const [value, setValue] = React.useState("details");
      const [text, setText] = React.useState("Details");
      return (
        <Combobox
          label="View"
          options={options}
          value={value}
          onValueChange={setValue}
          inputValue={text}
          onInputValueChange={setText}
        />
      );
    }
    render(<Host />);
    await user.tab();
    expect(drawn()).toEqual(all);
    await user.keyboard("act");
    expect(drawn()).toEqual(["Activity"]);
    await user.keyboard("{Enter}");
    expect(drawn()).toEqual([]);
    await user.keyboard("{ArrowDown}");
    expect(drawn()).toEqual(all);
    expect(active()).toBe("Activity");
  });

  it("without a value, still filters by the text it opens with", async () => {
    const user = userEvent.setup();
    render(<Combobox label="View" options={options} defaultInputValue="det" />);
    await user.click(field());
    expect(drawn()).toEqual(["Details"]);
  });
});

describe("Combobox: the active option moves in the commit that changes it (GAP-231)", () => {
  describe.each(strictModes)("%s", (_, wrapper) => {
    it("names the first matching option in every commit after typing", async () => {
      const user = userEvent.setup();
      const commits: (string | null)[] = [];
      render(
        <React.Profiler
          id="field"
          onRender={() => commits.push(activeOptionNow())}
        >
          <Combobox label="View" options={options} />
        </React.Profiler>,
        { wrapper },
      );
      const input = screen.getByRole("combobox", { name: "View" });
      await user.click(input);
      await user.keyboard("{ArrowDown}{ArrowDown}");
      expect(activeOptionNow()).toBe("Activity");

      // "t" keeps Activity drawn, but new text starts at the first match.
      commits.length = 0;
      await user.keyboard("t");
      expect(commits.length).toBeGreaterThan(0);
      for (const commit of commits) expect(commit).toBe("Details");
    });

    it("names the first enabled option in every commit after its options change", async () => {
      const user = userEvent.setup();
      const commits: (string | null)[] = [];
      const Host = ({ list }: { list: typeof options }) => (
        <React.Profiler
          id="field"
          onRender={() => commits.push(activeOptionNow())}
        >
          <Combobox label="View" options={list} />
        </React.Profiler>
      );
      const { rerender } = render(<Host list={options} />, { wrapper });
      await user.click(screen.getByRole("combobox", { name: "View" }));
      await user.keyboard("{ArrowDown}");
      expect(activeOptionNow()).toBe("Details");

      // Details is still drawn, but no longer enabled.
      commits.length = 0;
      rerender(
        <Host
          list={options.map((option) =>
            option.value === "details" ? { ...option, disabled: true } : option,
          )}
        />,
      );
      expect(commits.length).toBeGreaterThan(0);
      for (const commit of commits) expect(commit).toBe("Overview");
    });
  });
});

describe("Combobox: opening names no option until it is drawn (GAP-231)", () => {
  describe.each(strictModes)("%s", (_, wrapper) => {
    it.each(["the pointer", "ArrowDown"] as const)(
      "names a drawn option, or none, in every commit of opening with %s",
      async (how) => {
        const user = userEvent.setup();
        const commits: (string | null)[] = [];
        render(
          <React.Profiler
            id="field"
            onRender={() => commits.push(activeOptionNow())}
          >
            <Combobox label="View" options={options} />
          </React.Profiler>,
          { wrapper },
        );
        const input = screen.getByRole("combobox", { name: "View" });
        if (how === "ArrowDown") {
          input.focus();
          await user.keyboard("{Escape}");
        }
        commits.length = 0;
        if (how === "ArrowDown") await user.keyboard("{ArrowDown}");
        else await user.click(input);
        expect(screen.getByRole("listbox")).toBeVisible();
        expect(commits.length).toBeGreaterThan(0);
        // Drawn and enabled, or none: never an option still to be drawn.
        for (const commit of commits)
          expect(commit ?? "none").not.toMatch(/undrawn|\(disabled\)/);
        expect(commits.at(-1)).not.toBeNull();
      },
    );
  });
});

describe("Combobox", () => {
  it("omits every ambiguous or blank command without confusing a same-ID value", async () => {
    const user = userEvent.setup();
    const invalid = vi.fn(),
      valid = vi.fn(),
      select = vi.fn();
    render(
      <Combobox
        options={[{ value: "map", label: "Map room" }]}
        onValueChange={select}
        popupActions={[
          { id: " ", label: "Blank", onAction: invalid },
          { id: "map", label: "First map", onAction: invalid },
          { id: "map", label: "Second map", onAction: invalid },
          { id: "position", label: "Current position", onAction: valid },
        ]}
      />,
    );
    const input = screen.getByRole("combobox");
    await user.click(input);
    expect(
      screen.getAllByRole("option").map((node) => node.textContent),
    ).toEqual(["Map room", "Current position"]);
    await user.keyboard("{End}{Enter}");
    expect(valid).toHaveBeenCalledOnce();
    expect(invalid).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
  });

  it.each([false, true])(
    "renders matching status once with commands=%s and keeps its description",
    async (commands) => {
      const user = userEvent.setup();
      const { container } = render(
        <Combobox
          label="Origin"
          options={[]}
          helperText="Locations unavailable"
          status="error"
          emptyText="Locations unavailable"
          popupActions={
            commands ? [{ id: "map", label: "Map", onAction: vi.fn() }] : []
          }
        />,
      );
      const input = screen.getByRole("combobox");
      await user.click(input);
      expect(screen.getAllByText("Locations unavailable")).toHaveLength(1);
      expect(input).toHaveAccessibleDescription("Locations unavailable");
      if (commands)
        expect(screen.getByRole("option", { name: "Map" })).toBeVisible();
      // With nothing in it the popup is not drawn at all (no empty box, and
      // no layer to swallow a parent's Escape).
      else expect(container.querySelector("[data-combobox-popup]")).toBeNull();
      await user.keyboard("{Escape}");
      expect(input).toHaveAttribute("aria-expanded", "false");
    },
  );

  it("deduplicates the rendered error, not a superseded helper", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <Combobox
        options={[]}
        error="Error"
        helperText="Help"
        emptyText="Error"
      />,
    );
    await user.click(screen.getByRole("combobox"));
    expect(screen.getAllByText("Error")).toHaveLength(1);
    rerender(
      <Combobox
        options={[]}
        error="Error"
        helperText="Help"
        emptyText="Help"
      />,
    );
    expect(screen.getByText("Error")).toBeVisible();
    // The popup draws the superseded helper's words, and the field's status
    // says them (field-popup-status.test.tsx).
    // In the theme's portal, outside the render's container.
    const popup = document.querySelector<HTMLElement>("[data-combobox-popup]");
    expect(within(popup!).getByText("Help")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("Help");
  });

  it("retains the keyboard choice across host rerenders and uses the latest action", async () => {
    const user = userEvent.setup();
    const oldAction = vi.fn(),
      nextAction = vi.fn();
    const { rerender } = render(
      <Combobox
        options={options}
        popupActions={[
          { id: "map", label: "Select from map", onAction: oldAction },
        ]}
      />,
    );
    const input = screen.getByRole("combobox");
    await user.click(input);
    await user.keyboard("{End}");
    rerender(
      <Combobox
        options={options.map((option) => ({ ...option }))}
        popupActions={[
          { id: "map", label: "Select from map", onAction: nextAction },
        ]}
      />,
    );
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Select from map" }).id,
    );
    await user.keyboard("{Enter}");
    expect(nextAction).toHaveBeenCalledOnce();
    expect(oldAction).not.toHaveBeenCalled();
  });

  it("never runs a command for Enter on text that matches nothing", async () => {
    // Commands are picked, never chosen for the visitor: Enter after typing
    // a place that matches nothing ran the first command ("Current
    // position", "Select from map") in its place.
    const user = userEvent.setup();
    const onAction = vi.fn();
    const onValueChange = vi.fn();
    render(
      <Combobox
        options={options}
        onValueChange={onValueChange}
        popupActions={[{ id: "map", label: "Select from map", onAction }]}
      />,
    );
    const input = screen.getByRole("combobox");
    await user.click(input);
    await user.type(input, "Gate 99");
    expect(input).not.toHaveAttribute("aria-activedescendant");
    await user.keyboard("{Enter}");
    expect(onAction).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    // A command is still reached by moving to it.
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onAction).toHaveBeenCalledOnce();
  });

  it("makes the first matching option active as the query changes, not a command", async () => {
    const user = userEvent.setup();
    render(
      <Combobox
        options={options}
        popupActions={[
          { id: "map", label: "Select from map", onAction: vi.fn() },
        ]}
      />,
    );
    const input = screen.getByRole("combobox");
    await user.click(input);
    await user.type(input, "Det");
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Details" }).id,
    );
  });

  it("does not choose on the Enter that commits an IME composition in Safari", async () => {
    // Safari reports that Enter with isComposing false but keyCode 229.
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Combobox options={options} onValueChange={onValueChange} />);
    const input = screen.getByRole("combobox");
    await user.click(input);
    await user.type(input, "Det");
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it("keeps an active value by identity on reorder and falls back when disabled or filtered", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Combobox options={options} />);
    const input = screen.getByRole("combobox");
    await user.click(input);
    await user.keyboard("{ArrowDown}");
    rerender(<Combobox options={[options[1], options[0], options[2]]} />);
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Details" }).id,
    );
    rerender(
      <Combobox
        options={[{ ...options[1], disabled: true }, options[0], options[2]]}
      />,
    );
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Overview" }).id,
    );
    await user.type(input, "act");
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Activity" }).id,
    );
  });

  it("does not let the wrapper dismiss an IME or caller-handled Escape", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Combobox options={options} />);
    const input = screen.getByRole("combobox");
    await user.click(input);
    fireEvent.keyDown(input, { key: "Escape", isComposing: true });
    expect(input).toHaveAttribute("aria-expanded", "true");
    rerender(
      <Combobox
        options={options}
        onKeyDown={(event) => event.preventDefault()}
      />,
    );
    await user.keyboard("{Escape}");
    expect(input).toHaveAttribute("aria-expanded", "true");
  });
  it("keeps action IDs separate from values and skips unavailable actions", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const unavailable = vi.fn();
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Combobox
        label="Place"
        options={[{ value: "map", label: "Map room" }]}
        onValueChange={onValueChange}
        popupActions={[
          { id: "map", label: "Select from map", onAction },
          {
            id: "disabled",
            label: "Unavailable",
            disabled: true,
            onAction: unavailable,
          },
        ]}
      />,
    );
    const input = screen.getByRole("combobox");
    await user.click(input);
    await user.keyboard("{End}{Enter}");
    expect(onAction).toHaveBeenCalledOnce();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(unavailable).not.toHaveBeenCalled();
    rerender(<Combobox label="Place" options={[]} popupActions={[]} />);
    await user.click(screen.getByRole("button", { name: "Open options" }));
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    expect(input).not.toHaveAttribute("aria-activedescendant");
  });
  it("keeps popup commands separate from values and keyboard accessible without search matches", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();
    render(
      <Combobox
        label="Place"
        options={[]}
        inputValue="no match"
        clearable={false}
        onValueChange={onValueChange}
        onInputValueChange={onInputValueChange}
        popupActions={[{ id: "map", label: "Select from the map", onAction }]}
      />,
    );
    const input = screen.getByRole("combobox");
    await user.click(input);
    expect(input).toHaveAttribute("aria-expanded", "true");
    const action = screen.getByRole("option", { name: "Select from the map" });
    expect(action.closest('[role="listbox"]')).not.toBeNull();
    await user.keyboard("{ArrowDown}");
    expect(input).toHaveAttribute("aria-activedescendant", action.id);
    await user.keyboard("{Enter}");
    expect(onAction).toHaveBeenCalledOnce();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onInputValueChange).not.toHaveBeenCalled();
    expect(input).toHaveFocus();
    expect(
      screen.queryByRole("option", { name: "Select from the map" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open options" }));
    await user.keyboard("{Escape}");
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("aria-expanded", "false");
  });
  it("keeps an initial search query until the selected identity changes", () => {
    const { rerender } = render(
      <Combobox options={options} value="" defaultInputValue="draft" />,
    );
    expect(screen.getByRole("combobox")).toHaveValue("draft");
    rerender(
      <Combobox options={options} value="overview" defaultInputValue="draft" />,
    );
    expect(screen.getByRole("combobox")).toHaveValue("Overview");
    rerender(<Combobox options={options} value="" defaultInputValue="draft" />);
    expect(screen.getByRole("combobox")).toHaveValue("");
  });
  it("localizes disclosure and clearing controls", async () => {
    const user = userEvent.setup();
    render(
      <Combobox
        options={options}
        inputValue="Overview"
        clearLabel="Effacer"
        openLabel="Ouvrir"
        closeLabel="Fermer"
      />,
    );
    expect(screen.getByRole("button", { name: "Effacer" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ouvrir" }));
    expect(screen.getByRole("button", { name: "Fermer" })).toBeInTheDocument();
  });
  it("selects an option with keyboard navigation", async () => {
    const user = userEvent.setup();
    const handleValueChange = vi.fn();

    render(
      <Combobox
        label="View"
        options={options}
        onValueChange={handleValueChange}
      />,
    );

    const input = screen.getByRole("combobox", { name: "View" });
    await user.click(input);
    await user.keyboard("{ArrowDown}{Enter}");

    expect(input).toHaveValue("Details");
    expect(handleValueChange).toHaveBeenCalledWith("details", options[1]);
  });

  it("filters options from typed input", async () => {
    const user = userEvent.setup();

    render(<Combobox options={options} />);

    const input = screen.getByRole("combobox");
    await user.type(input, "act");

    expect(
      screen.getByRole("option", { name: "Activity" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Details" }),
    ).not.toBeInTheDocument();
  });

  it("links error text through aria-describedby", () => {
    render(<Combobox options={options} error="Choose a view" />);

    const input = screen.getByRole("combobox");
    const error = screen.getByText("Choose a view");

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-describedby", error.id);
  });

  it("uses stable active option ids independent of option values", async () => {
    const user = userEvent.setup();

    render(
      <Combobox
        id="view-combobox"
        options={[{ value: "activity stream", label: "Activity stream" }]}
      />,
    );

    const input = screen.getByRole("combobox");
    await user.click(input);

    expect(input).toHaveAttribute(
      "aria-activedescendant",
      "view-combobox-option-0",
    );
    expect(screen.getByRole("option")).toHaveAttribute(
      "id",
      "view-combobox-option-0",
    );
  });
});

describe("an option's media and trailing slot (decision 215, GAP-260, GAP-282)", () => {
  it("draws each option's Avatar before its label and its trailing words at its end, the label still its name", async () => {
    const user = userEvent.setup();
    render(
      <Combobox
        label="Switch client"
        options={[
          {
            value: "acme",
            label: "Acme Airport",
            media: { initials: "AA" },
            trailing: "Live",
          },
          { value: "pointr", label: "Pointr Cloud", media: {} },
        ]}
      />,
    );
    await user.click(screen.getByRole("combobox", { name: "Switch client" }));
    const pointr = screen.getByRole("option", { name: "Pointr Cloud" });
    expect(pointr.firstElementChild).toHaveClass("kozmos-option-media");
    expect(pointr.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(pointr.firstElementChild).toHaveTextContent("PC");
    const acme = screen.getByRole("option", {
      name: "Acme Airport",
      description: "Live",
    });
    expect(within(acme).getByText("Live")).toHaveClass(
      "kozmos-option-trailing",
    );
    // A choice types the label alone into the field.
    await user.click(acme);
    expect(screen.getByRole("combobox", { name: "Switch client" })).toHaveValue(
      "Acme Airport",
    );
  });
});

describe("Combobox: the click that brings the focus selects the chosen name (GAP-593)", () => {
  const field = () => screen.getByRole("combobox") as HTMLInputElement;
  const selected = () =>
    field().value.slice(field().selectionStart!, field().selectionEnd!);

  it("so the first letter typed replaces it; a second click puts the caret", async () => {
    const user = userEvent.setup();
    render(<Combobox label="View" options={options} defaultValue="activity" />);
    await user.click(field());
    expect(selected()).toBe("Activity");
    await user.pointer({ keys: "[MouseLeft]", target: field(), offset: 3 });
    expect(selected()).toBe("");
    expect(field().selectionStart).toBe(3);
    await user.tab();
    await user.click(field());
    await user.keyboard("d");
    expect(field()).toHaveValue("d");
  });

  it("by its label too, and by a click once Tab has been in the field and left", async () => {
    const user = userEvent.setup();
    render(<Combobox label="View" options={options} defaultValue="activity" />);
    await user.click(screen.getByText("View"));
    expect(selected()).toBe("Activity");
    await user.tab();
    await user.tab({ shift: true });
    field().setSelectionRange(2, 2);
    // Already in the field, however the focus came: the caret.
    await user.pointer({ keys: "[MouseLeft]", target: field(), offset: 5 });
    expect(selected()).toBe("");
  });

  it("keeps what a drag selected", async () => {
    const user = userEvent.setup();
    render(<Combobox label="View" options={options} defaultValue="activity" />);
    await user.pointer([
      { keys: "[MouseLeft>]", target: field(), offset: 0 },
      { target: field(), offset: 3 },
      { keys: "[/MouseLeft]", target: field(), offset: 3 },
    ]);
    expect(selected()).toBe("Act");
  });

  it.each([
    ["part of a name", "act"],
    ["the chosen name, typed in full", "Activity"],
  ])("never selects what the visitor typed: %s", async (_, text) => {
    const user = userEvent.setup();
    // The field's own text and choice, then ones the product holds.
    function Held() {
      const [value, setValue] = React.useState("activity");
      const [inputValue, setInputValue] = React.useState("Activity");
      return (
        <Combobox
          label="View"
          options={options}
          value={value}
          onValueChange={setValue}
          inputValue={inputValue}
          onInputValueChange={setInputValue}
        />
      );
    }
    const Own = () => (
      <Combobox label="View" options={options} defaultValue="activity" />
    );
    for (const One of [Own, Held]) {
      const { unmount } = render(<One />);
      await user.tab();
      await user.keyboard(text);
      expect(field()).toHaveValue(text);
      act(() => field().blur());
      await user.click(field());
      expect(selected()).toBe("");
      expect(field()).toHaveValue(text);
      // Once an option is chosen, the text is its name again, not typed.
      await user.clear(field());
      await user.keyboard("over{Enter}");
      act(() => field().blur());
      await user.click(field());
      expect(selected()).toBe("Overview");
      unmount();
    }
  });

  it("leaves an empty and a read-only field, and a click the product keeps, as they are", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Combobox label="View" options={options} />);
    await user.click(field());
    expect(selected()).toBe("");
    await user.tab();
    rerender(
      <Combobox label="View" options={options} value="activity" readOnly />,
    );
    await user.click(field());
    expect(selected()).toBe("");
    await user.tab();
    const heard: string[] = [];
    rerender(
      <Combobox
        label="View"
        options={options}
        value="activity"
        onMouseDown={() => heard.push("down")}
        onFocus={() => heard.push("focus")}
        onClick={(event) => {
          heard.push("click");
          event.preventDefault();
        }}
      />,
    );
    await user.click(field());
    expect(heard).toEqual(["down", "focus", "click"]);
    expect(selected()).toBe("");
  });
});
